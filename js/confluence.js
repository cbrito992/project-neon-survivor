import {Enemy} from './enemy.js';
import {cue} from './sfx.js';

const duration=144;
const radius=e=>e.size*(e.isBoss?.5:.61);
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<radius(a)+radius(b)+46;

// Dash steps are subdivided by the caller. Heavy bodies move less under pressure.
export function separate(group){
    for(let pass=0;pass<4;pass++){
        let moved=false;
        for(let i=0;i<group.length;i++){
            const a=group[i];
            if(a.hp<=0)continue;
            for(let j=i+1;j<group.length;j++){
                const b=group[j];
                if(b.hp<=0)continue;
                const min=radius(a)+radius(b),dx=b.x-a.x,dy=b.y-a.y;
                if(Math.abs(dx)>=min||Math.abs(dy)>=min)continue;
                const d=Math.sqrt(dx*dx+dy*dy);
                if(d>=min-.01)continue;
                const nx=d?dx/d:1,ny=d?dy/d:0;
                const share=a.isBoss?0:b.isBoss?1:b.size/(a.size+b.size);
                const push=min-d;
                a.x-=nx*push*share;a.y-=ny*push*share;
                b.x+=nx*push*(1-share);b.y+=ny*push*(1-share);
                moved=true;
            }
        }
        if(!moved)break;
    }
}

function fuse(members){
    const sum=fn=>members.reduce((v,e)=>v+fn(e),0);
    const mass=sum(e=>e.mass||1),growth=Math.log2(mass);
    const e=new Enemy(0,0,'hexagon','elite');
    e.x=sum(o=>o.x)/4;e.y=sum(o=>o.y)/4;
    e.mass=mass;
    e.sprite='assets/amalgam.png';
    e.generation=1+Math.max(...members.map(o=>o.generation||0));
    e.hp=e.maxHp=Math.ceil(sum(o=>o.hp)+18*growth);
    e.size=Math.min(115,52+growth*10);
    e.speed=Math.min(3.2,1.7+growth*.16);
    e.color='#ff744a';
    e.cooldown=45;
    return e;
}
export function confluence(group,p,dt,visible=e=>e.inView(p)){
    for(const e of group)if(e.bound&&!group.includes(e.bound))e.bound=null;
    const valid=e=>group.includes(e)&&e.hp>0&&!e.isBoss&&visible(e);
    for(const a of group){
        if(!a.links)continue;
        if(!valid(a)||!a.links.every(b=>valid(b)&&near(a,b))){
            for(const e of a.links)e.bound=null;
            a.links=null;
            continue;
        }
        a.countdown-=dt;
        if(a.countdown>0)continue;
        const members=[a,...a.links],entity=fuse(members);
        for(const e of members)group.splice(group.indexOf(e),1);
        group.push(entity);
        separate(group);
        cue('merge');
        return entity;
    }
    const free=group.filter(e=>!e.bound&&!e.links&&valid(e));
    for(const a of free){
        if(a.bound)continue;
        const links=[];
        for(const b of free){
            if(b!==a&&!b.bound&&!b.links&&near(a,b))links.push(b);
            if(links.length===3)break;
        }
        if(links.length<3)continue;
        a.links=links;a.countdown=duration;
        for(const e of links)e.bound=a;
        cue('link');
    }
}
export function drawLinks(c,a){
    c.save();c.translate(a.x,a.y);
    c.strokeStyle='#ff9257'; c.lineWidth=2;
    c.setLineDash([5,4]);c.lineDashOffset=a.countdown*.6;
    c.beginPath();
    for(const b of a.links){c.moveTo(0,0);c.lineTo(b.x-a.x,b.y-a.y);}
    c.stroke();c.setLineDash([]);
    c.beginPath();c.arc(0,0,radius(a)+5,-Math.PI/2,Math.PI*(1.5-2*a.countdown/duration));c.stroke();
    c.restore();
}
