// One process owns the simulation. Keep the SQLite file on a persistent volume.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {extname} from 'node:path';

const db = new DatabaseSync(process.env.DB_PATH || 'arena.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS runs(name TEXT, seconds INTEGER, won INTEGER); CREATE INDEX IF NOT EXISTS best ON runs(seconds DESC, won DESC)');
const save = db.prepare('INSERT INTO runs VALUES(?,?,?)');
const ranks = db.prepare('SELECT name,seconds,won FROM runs ORDER BY seconds DESC,won DESC,rowid LIMIT 10');
const rooms = new Set(), sessions = new Map();
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const center = {x:0,y:0};
const alive = r => r.players.filter(p=>p.hp>0);
const clock = () => performance.now();
const clamp = n => Number.isFinite(n) ? Math.min(1,Math.max(-1,n)) : 0;

function join({name,shape}) {
    let room = [...rooms].find(r=>!r.start && r.players.length<8);
    if (!room) {
        room = {sequence:0,players:[],shots:[],radius:320,seconds:0};
        rooms.add(room);
    }
    const token = randomUUID();
    const p = {id:randomUUID().slice(0,8), name:String(name||'Pilot').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,12)||'Pilot',
        shape:['triangle','circle','square'].includes(shape)?shape:'triangle',
        hp:100, x:0,y:0, dx:0,dy:0, last:clock(), next:0};
    room.players.push(p);
    sessions.set(token,{p,room});
    return {token,id:p.id};
}

function finish(p,r,won=false) {
    if (p.result) return;
    p.result = {seconds:Math.floor(r.seconds),won};
    if (r.seconds>=1) save.run(p.name,p.result.seconds,+won);
}

function tick(r,now) {
    for (const p of r.players) {
        if (now-p.last>5000) p.hp=0;
        if (r.start && !p.hp) finish(p,r);
    }
    if (!r.start) {
        r.players = alive(r);
        if (!r.players.length) return rooms.delete(r);
        if (r.players.length<2) {r.deadline=0; return;}
        r.deadline ||= now + 6000;
        if (now<r.deadline) return;
        r.start=now;
        r.board=ranks.all();
        r.players.forEach((p,i)=>{
            const a = 2*Math.PI*i/r.players.length;
            p.x=245*Math.cos(a);
            p.y=245*Math.sin(a);
        });
    }
    r.seconds=(now-r.start)/1000;
    r.radius=Math.max(0,320-4*r.seconds);
    const players=alive(r);
    for (const p of players) {
        const step= (p.shape==='circle'?155:135)/30/Math.max(1,Math.hypot(p.dx,p.dy));
        p.x+=p.dx*step;
        p.y+=p.dy*step;
        const d=distance(p,center);
        if(d>330){p.x*=330/d;p.y*=330/d;}
        if(d>r.radius || !r.radius) p.hp=Math.max(0,p.hp-0.65);
        if(now<p.next || players.length<2) continue;
        const target=players.filter(q=>q!==p).reduce((a,b)=>distance(p,a)<distance(p,b)?a:b);
        const a=Math.atan2(target.y-p.y,target.x-p.x);
        r.shots.push({sequence:++r.sequence,x:p.x,y:p.y,vx:10*Math.cos(a),vy:10*Math.sin(a),owner:p.id,power:p.shape==='triangle'?14:12});
        p.next=now+640;
    }
    r.shots=r.shots.filter(b=>{
        b.x+=b.vx;b.y+=b.vy;
        const hit=players.find(p=>p.id!==b.owner && p.hp>0 && distance(b,p)<17);
        if(hit) hit.hp=Math.max(0,hit.hp-b.power*(hit.shape==='square'?.85:1));
        return !hit && distance(b,center)<350;
    });
    for(const p of players) if(!p.hp) finish(p,r);
    const rest=alive(r);
    if(rest.length<=1) {
        if(rest.length) finish(rest[0],r,true);
        rooms.delete(r);
    }
}

setInterval(()=>{
    const now=clock();
    for(const r of rooms) tick(r,now);
    for(const [key,{p}] of sessions) if(now-p.last>10000) sessions.delete(key);
},1000/30);

const types={'.webp':'image/webp','.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
    const json=(data,status=200)=>{
        res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
        res.end(JSON.stringify(data));
    };
    try {
        const path=req.url.split('?')[0];
        if(path==='/api/ranking') return json(ranks.all());
        if(path==='/api/arena' && req.method==='POST'){
            if(req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site') return json({},403);
            let raw='';
            for await(const part of req){raw+=part;if(raw.length>1024)return json({},413);}
            const data=JSON.parse(raw);
            if(data.join) return sessions.size<128?json(join(data)):json({},503);
            const s=sessions.get(data.token);
            if(!s || (!s.p.hp && !s.p.result))return json({},410);
            const {p,room:r}=s;
            if(data.leave){p.hp=0;sessions.delete(data.token);return json({});}
            p.last=clock();
            p.dx=clamp(data.dx);p.dy=clamp(data.dy);
            return json({rank:1+(r.board||[]).filter(run=>run.seconds>Math.floor(r.seconds)).length,result:p.result,started:!!r.start,countdown:r.deadline?Math.max(0,Math.ceil((r.deadline-p.last)/1000)):null,
                seconds:Math.floor(r.seconds),radius:r.radius,players:alive(r).map(({id,name,shape,x,y,hp})=>({id,name,shape,x,y,hp})),
                shots:r.shots.map(b=>[b.x,b.y,b.owner,b.sequence])});
        }
        const file=path==='/'?'index.html':path.slice(1);
        if(!/^(index\.html|style\.css|(assets|audio|js)\/[\w-]+\.(png|mp3|js|svg|webp))$/.test(file)) return json({},404);
        const bytes=await readFile(new URL(file,import.meta.url));
        res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-cache'});
        res.end(bytes);
    } catch {json({},400);}
}).listen(Number(process.env.PORT||8080));
