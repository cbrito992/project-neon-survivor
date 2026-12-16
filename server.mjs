import {world,enter,step,snapshot} from './js/world.js';
// One process owns the simulation. Keep the SQLite file on a persistent volume.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {extname} from 'node:path';

const db = new DatabaseSync(process.env.DB_PATH || 'arena.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS expeditions(name TEXT, seconds INTEGER, kills INTEGER, pvp INTEGER); CREATE INDEX IF NOT EXISTS longest ON expeditions(seconds DESC,pvp DESC,kills DESC)');
const save=db.prepare('INSERT INTO expeditions VALUES(?,?,?,?)');
const ranks=db.prepare('SELECT name,seconds,kills,pvp FROM expeditions ORDER BY seconds DESC,pvp DESC,kills DESC,rowid LIMIT 10');
const rooms=new Set(), sessions=new Map();
const clock=()=>performance.now();
const clamp=n=>Number.isFinite(n)?Math.min(1,Math.max(-1,n)):0;

function join({name,shape}){
    let room=[...rooms].find(r=>r.players.length<8);
    if(!room){room=world();rooms.add(room);}
    const token=randomUUID();
    const p=enter(room,randomUUID().slice(0,8),
        String(name||'Pilot').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,12)||'Pilot',
        ['triangle','circle','square'].includes(shape)?shape:'triangle',clock());
    sessions.set(token,{p,room});
    return {token,id:p.id};
}
function finish(p,r,now){
    if(p.result)return;
    const seconds=Math.floor((now-p.start)/1000);
    p.result={seconds,kills:p.kills,pvp:p.pvp,cause:p.cause||null};
    if(seconds>=1)save.run(p.name,seconds,p.kills,p.pvp);
    r.players=r.players.filter(o=>o!==p);
    if(!r.players.length)rooms.delete(r);
}
setInterval(()=>{
    const now=clock();
    for(const r of rooms){
        for(const p of r.players)if(now-p.last>5000)finish(p,r,p.last);
        if(!r.players.length)continue;
        step(r);
        for(const p of r.players)if(!p.hp)finish(p,r,now);
    }
    for(const [key,{p}] of sessions)if(now-p.last>10000)sessions.delete(key);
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
            if(data.leave){finish(p,r,clock());sessions.delete(data.token);return json({});}
            if(p.result)return json({result:p.result});
            p.last=clock();
            p.dx=clamp(data.dx);p.dy=clamp(data.dy);p.focus=data.focus===true;
            p.selected=p.focus&&typeof data.selected==='string'?data.selected:null;
            const state=snapshot(r,p,p.last);
            state.rank=1+ranks.all().filter(o=>o.seconds>state.seconds).length;
            return json(state);
        }
        const file=path==='/'?'index.html':path.slice(1);
        if(!/^(index\.html|style\.css|(assets|audio|js)\/[\w-]+\.(png|mp3|js|svg|webp))$/.test(file)) return json({},404);
        const bytes=await readFile(new URL(file,import.meta.url));
        res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-cache'});
        res.end(bytes);
    } catch {json({},400);}
}).listen(Number(process.env.PORT||8080));
