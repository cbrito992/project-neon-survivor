import {cue} from './sfx.js';
import {Enemy,SPECIES} from './enemy.js';
import {Projectile} from './projectile.js';
import {drawSprite,SPRITES} from './assets.js';
import {GridWorld} from './grid-world.js';
import {drawLinks} from './confluence.js';
import {playfield} from './viewport.js';
import {ParticleSystem} from './particles.js';

const tau=Math.PI*2;
const cyan='#68f6ff',red='#ff567b';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export class Scene{
    constructor(canvas){
        this.canvas=canvas;
        this.c=canvas.getContext('2d');
        this.map=new GridWorld();
        this.particles=new ParticleSystem();
        this.live=true;
        this.last=performance.now();
    }
    accept(state,id){
        const prior=this.state;
        this.state=state;
        this.duration=prior?Math.max(35,Math.min(140,(state.tick-prior.tick)*1000/30)):70;
        this.received=performance.now();
        for(const key of ['players','mobs','shots']){
            const old=new Map(prior?.[key].map(o=>[o.id,o]));
            for(const o of state[key]){
                const from=old.get(o.id);
                o.startX=from?.x??o.x;o.startY=from?.y??o.y;o.endX=o.x;o.endY=o.y;
                if(key==='mobs'){
                    Object.setPrototypeOf(o,Enemy.prototype);
                    o.spec=SPECIES[o.type];o.color=o.mass?'#ff744a':o.spec.color;
                    o.sprite=SPRITES.enemies[o.type];o.gaze=o.rotation-Math.PI/2;
                    if(o.mass&&!from)cue('merge');
                }else if(key==='shots'){
                    o.isEnemy=!o.owner;o.color=o.owner===id?cyan:o.owner?red:'#ffac52';
                    o.size=o.isEnemy?15:6;
                    if(!from)cue(o.owner===id?'lance':'hostile');
                }else if(o.id===id&&from){
                    if(o.hp+o.shield<from.hp+from.shield)cue('impact');
                    if(o.xp!==from.xp)cue('gem');
                }
                old.delete(o.id);
            }
            if(key==='mobs')for(const e of old.values())this.particles.createExplosion(e.x,e.y,e.color);
        }
        const lookup=new Map(state.mobs.map(e=>[e.id,e]));
        for(const e of state.mobs)if(e.links)e.links=e.links.map(id=>lookup.get(id)).filter(Boolean);
        this.me=state.players.find(p=>p.id===id);
        this.map.features=state.sites;
    }
    draw(now){
        if(!this.state)return;
        const {c,canvas,state,me,map}=this;
        const dt=Math.max(0,Math.min(3,(now-this.last)*.06));this.last=now;
        const {width:w,height:h}=playfield(canvas.clientWidth,canvas.clientHeight);
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        const u=Math.max(0,Math.min(1,(now-this.received)/this.duration));
        for(const group of [state.players,state.mobs,state.shots])for(const o of group){
            o.x=o.startX+(o.endX-o.startX)*u;o.y=o.startY+(o.endY-o.startY)*u;
        }
        map.time=state.tick*2+u*4;
        map.drawSky(c,me,canvas,false);
        c.save();c.translate(w/2-me.x,h/2-me.y);
        const r=state.edge;
        c.fillStyle='#3b051caa';c.beginPath();c.rect(me.x-w/2,me.y-h/2,w,h);c.rect(-r,-r,2*r,2*r);c.fill('evenodd');
        c.strokeStyle='#6477b52e';c.beginPath();
        for(let j=-r;j<r;j+=120){c.moveTo(j,-r);c.lineTo(j,r);c.moveTo(-r,j);c.lineTo(r,j);}
        c.stroke();c.strokeStyle=red;c.strokeRect(-r,-r,r*2,r*2);
        for(const f of state.sites)f.near=gap(me,f)<205;
        map.draw(c,me,canvas);
        for(const g of state.gems){
            c.save();c.translate(g.x,g.y);c.rotate(Math.PI/4);c.fillStyle='#ffc451';c.fillRect(-5,-5,10,10);
            c.fillStyle='#fffbd5';c.fillRect(-2,-2,4,4);c.restore();
        }
        this.particles.updateAndDraw(c,dt);
        for(const e of state.mobs){
            e.age=map.time+e.id*13;
            if(e.links)drawLinks(c,e);
            if(e.warning)e.drawWarning(c);
        }
        for(const e of state.mobs)e.draw(c);
        for(const p of state.players){
            if(gap(p,me)>1100)continue;
            const color=p===me?cyan:red;
            c.save();c.translate(p.x,p.y);
            c.save();c.rotate(p.rotation);
            c.fillStyle=color;c.fillRect(-2,13,4,10+Math.sin(now*.022)*4);
            if(!drawSprite(c,SPRITES.players[p.shape],52))c.fillRect(-7,-12,14,24);
            c.restore();
            c.strokeStyle=color;c.lineWidth=2;
            if(p.safe)c.setLineDash([5,4]);
            c.beginPath();c.arc(0,0,29,0,tau);c.stroke();c.setLineDash([]);
            if(p.shield){c.lineWidth=3;c.beginPath();c.arc(0,0,33,-Math.PI/2,-Math.PI/2+tau*p.shield/45);c.stroke();}
            c.fillStyle='#210f26';c.fillRect(-28,-43,56,5);
            c.fillStyle=color;c.fillRect(-28,-43,56*p.hp/100,5);
            c.textAlign='center';c.font='bold 15px monospace';
            c.fillText(p.name+(p.safe?' ◇':''),0,-49);c.restore();
        }
        for(const b of state.shots)Projectile.prototype.draw.call(b,c);
        const aim=[...state.players,...state.mobs].find(o=>o.id===me.target);
        if(aim){
            c.save();c.translate(aim.x,aim.y);c.rotate(now*.001);
            c.strokeStyle=aim.type?'#ffe492':red;c.lineWidth=3;
            for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,aim.size*.55+24,-.24,.24);c.stroke();}
            c.restore();
        }
        c.restore();
        c.save();c.translate(w-102,h-118);
        c.fillStyle='#070b1ee8';c.fillRect(-80,-80,160,160);c.strokeStyle='#586887';c.strokeRect(-80,-80,160,160);
        const mark=(o,color,size)=>{c.fillStyle=color;c.fillRect(o.x*76/r-size/2,o.y*76/r-size/2,size,size);};
        for(const f of state.sites)if(f.active)mark(f,f.type==='shrine'?'#78fca7':'#bd77ff',6);
        for(const e of state.mobs)mark(e,'#ffb154',3);
        for(const p of state.players)mark(p,p===me?cyan:red,7);
        c.restore();
    }
}
