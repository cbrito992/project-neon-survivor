import {Enemy} from './enemy.js';
import {Projectile,firstContact} from './projectile.js';
import {separate,confluence} from './confluence.js';

export const edge=1800;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bound=n=>Math.max(-edge,Math.min(edge,n));
const nearest=(origin,items,range=Infinity)=>{
    let best;
    for(const item of items){
        if(item===origin||item.hp<=0)continue;
        const d=distance(origin,item);
        if(d<range){best=item;range=d;}
    }
    return best;
};
const roster=['normal','fast','normal','ranged','normal','tank','fast','elite'];
export function world(){
    return {players:[],mobs:[],shots:[],gems:[],tick:0,seq:0,spawn:0,
        sites:[[-900,900],[900,-900],[-900,-900],[900,900],[0,0]].map(([x,y],i)=>
            ({x,y,type:i<2?'shrine':'corruption',active:true,ready:0}))};
}
export function enter(r,id,name,shape,now){
    const angle=(r.spawn++%8)*Math.PI*.75;
    // Spawn far from existing pilots, even when a slot is reused.
    let x,y,best=-1;
    for(let i=0;i<16;i++){
        const a=angle+i*Math.PI/8;
        const pos={x:960*Math.cos(a),y:960*Math.sin(a)};
        const gap=Math.min(...r.players.map(o=>distance(o,pos)));
        if(gap>best){best=gap;({x,y}=pos);}
        if(gap>=680)break;
    }
    const p={id,name,shape,x,y,hp:100,size:30,shield:45,dx:0,dy:0,rotation:0,
        last:now,start:now,next:0,safe:r.tick+90,contact:0,level:1,xp:0,kills:0,pvp:0};
    r.players.push(p);
    for(let i=0;i<4;i++)spawn(r,p);
    return p;
}
function spawn(r,p){
    if(r.mobs.length>=56)return;
    for(let attempt=0;attempt<10;attempt++){
        const a=Math.random()*Math.PI*2,d=330+Math.random()*200;
        const x=p.x+d*Math.cos(a),y=p.y+d*Math.sin(a);
        if(Math.abs(x)>edge||Math.abs(y)>edge||nearest({x,y},r.players,260))continue;
        const type=roster[Math.floor(Math.random()*Math.min(8,3+Math.floor(r.tick/450)))];
        const e=new Enemy(0,0,'hexagon',type);
        Object.assign(e,{x,y,id:++r.seq});
        r.mobs.push(e);return;
    }
}
export function shoot(r,p){
    if(r.tick<p.next)return;
    const rivals=r.players.filter(o=>o!==p&&r.tick>=o.safe&&o.hp>0);
    const foe=rivals.find(o=>o.id===p.selected&&distance(p,o)<355)||nearest(p,rivals,355);
    const mob=nearest(p,r.mobs,430);
    const target=foe&&r.tick>=p.safe&&(p.focus||!mob||distance(p,foe)<distance(p,mob))?foe:mob;
    p.target=target?.id??null;
    if(!target)return;
    const b=new Projectile(p.x,p.y,target.x,target.y,'#7cffff',(p.shape==='triangle'?17:15)+Math.min(10,p.level-1));
    b.owner=p.id;b.id=++r.seq;b.life=47;b.size=6;b.peace=r.tick<p.safe;
    r.shots.push(b);
    p.next=r.tick+(p.shape==='circle'?14:16);
}
function hit(r,p,damage,owner){
    if(p.safe>r.tick||p.hp<=0)return;
    const value=Math.round(damage*(p.shape==='square'?.85:1));
    p.hp=Math.max(0,p.hp-Math.max(0,value-p.shield));
    p.shield=Math.max(0,p.shield-value);
    if(!p.hp){
        if(owner)owner.pvp++;
        p.cause=owner?.name||null;
    }
}
export function resolve(r){
    const targets=[...r.mobs,...r.players.filter(p=>r.tick>=p.safe)];
    for(const b of r.shots){
        b.update(2);
        const owner=r.players.find(p=>p.id===b.owner);
        if(b.owner&&!owner){b.active=false;continue;}
        const candidates=b.isEnemy?r.players.filter(p=>r.tick>=p.safe):
            b.peace?r.mobs:targets.filter(o=>o!==owner);
        const t=firstContact(b,candidates);
        if(!t)continue;
        b.active=false;
        if(t.type){
            t.hp-=Math.round(b.damage*(t.guard?.35:1));
            if(t.hp<=0){
                owner.kills++;
                r.gems.push({x:t.x,y:t.y,id:++r.seq,value:t.mass?6:t.type==='elite'?4:t.type==='tank'?3:1,until:r.tick+900});
            }
        }else hit(r,t,b.isEnemy?b.damage:b.damage*.74,owner);
    }
    r.mobs=r.mobs.filter(e=>e.hp>0);
    r.shots=r.shots.filter(b=>b.active);
}
export function step(r){
    r.tick++;
    for(const p of r.players){
        const speed=(p.shape==='circle'?8.6:7.5)/Math.max(1,Math.hypot(p.dx,p.dy));
        p.x=bound(p.x+speed*p.dx);p.y=bound(p.y+speed*p.dy);
        if(p.dx||p.dy)p.rotation=Math.atan2(p.dy,p.dx)+Math.PI/2;
        for(const f of r.sites){
            f.active=r.tick>=f.ready;
            if(f.type==='corruption'){
                if(distance(p,f)<145&&r.tick%15===0)p.shield=Math.max(0,p.shield-1);
            }else if(f.active&&distance(p,f)<62&&(p.hp<100||p.shield<45)){
                p.hp=Math.min(100,p.hp+20);p.shield=Math.min(45,p.shield+25);
                f.ready=r.tick+1350;f.active=false;
            }
        }
        shoot(r,p);
    }
    if(r.tick%60===0){
        r.mobs=r.mobs.filter(e=>nearest(e,r.players,1300));
        for(const p of r.players)if(r.mobs.length<10+5*r.players.length)spawn(r,p);
    }
    for(const e of r.mobs){
        const p=nearest(e,r.players);
        if(!p)break;
        const prev=r.shots.length;
        e.update(p.x,p.y,2,r.shots);
        for(let i=prev;i<r.shots.length;i++)r.shots[i].id=++r.seq;
    }
    separate(r.mobs);
    const colony=confluence(r.mobs,null,2,e=>r.players.some(p=>e.inView(p)));
    if(colony)colony.id=++r.seq;
    for(const e of r.mobs){
        e.x=bound(e.x);e.y=bound(e.y);
        for(const p of r.players)if(p.contact<=r.tick&&distance(p,e)<15+e.size/2){
            hit(r,p,e.mass?14:e.dash?11:7);
            p.contact=r.tick+16;
        }
    }
    resolve(r);
    r.gems=r.gems.filter(g=>{
        const p=nearest(g,r.players,68);
        if(!p)return g.until>r.tick;
        p.xp+=g.value;
        while(p.xp>=5&&p.level<99){
            p.level++;p.xp-=5;p.shield=Math.min(45,p.shield+6);
        }
        return false;
    });
}
const round=Math.round;
export function snapshot(r,p,now){
    const local=o=>distance(o,p)<1120;
    return {tick:r.tick,edge,seconds:Math.floor((now-p.start)/1000),sites:r.sites,
        players:r.players.map(({id,name,shape,x,y,hp,shield,rotation,level,xp,kills,pvp,safe,target})=>
            ({id,name,shape,x:round(x),y:round(y),hp,shield,rotation,level,xp,kills,pvp,safe:safe>r.tick,target})),
        mobs:r.mobs.filter(local).map(e=>({id:e.id,type:e.type,x:round(e.x),y:round(e.y),size:e.size,
            hp:e.hp,maxHp:e.maxHp,rotation:e.rotation,warning:e.warning,aim:e.aim,guard:e.guard,dash:e.dash,
            mass:e.mass,generation:e.generation,links:e.links?.map(o=>o.id),countdown:e.countdown})),
        gems:r.gems.filter(local),shots:r.shots.filter(local).map(b=>({id:b.id,x:round(b.x),y:round(b.y),
            vx:b.vx,vy:b.vy,owner:b.owner,life:b.life}))};
}
