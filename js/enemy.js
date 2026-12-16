import {creature} from './living.js';
import {drawNeonShape} from './shapes.js';
import {CONFIG} from './config.js';
import {SPRITES} from './assets.js';
import {Projectile} from './projectile.js';

const TAU=Math.PI*2;
// Durations in 60 Hz simulation frames. The warning locks the direction before impact.
export const SPECIES={
    normal:{color:'#ff475e',size:28,hp:30,speed:2.05},
    fast:{color:'#ffda38',size:18,hp:12,speed:3.15,range:265,warning:34,reload:155},
    ranged:{color:'#bd77ff',size:29,hp:42,speed:1.35,range:465,warning:49,reload:115},
    tank:{color:'#55b6ff',size:60,hp:150,speed:.88,range:420,warning:30,reload:200},
    elite:{color:'#ff51b2',size:50,hp:260,speed:1.42,range:500,warning:55,reload:167}
};

export class Enemy {
    constructor(x,y,shape,type='normal') {
        this.shape=shape;
        this.type=type;
        this.spec=SPECIES[type];
        const {size,hp,speed,color}=this.spec;
        this.size=size;
        this.hp=this.maxHp=hp;
        this.speed=speed;
        this.color=color;
        this.sprite=SPRITES.enemies[type];
        this.isBoss=false;
        this.rotation=0;
        this.lastAttackTime=0;
        this.side=Math.random()<.5?-1:1;
        this.lean=this.side;
        this.phase=Math.random()*TAU;
        this.age=this.phase*33; this.gaze=0;
        this.turnIn=40+Math.random()*100;
        this.pace=.92+Math.random()*.16;
        this.enter(x,y);
    }

    enter(x,y,angle=Math.random()*TAU) {
        const dx=Math.cos(angle),dy=Math.sin(angle);
        const distance=Math.min(CONFIG.canvasWidth/2/Math.abs(dx),CONFIG.canvasHeight/2/Math.abs(dy));
        const margin=this.size*.8+5;
        this.x=x+dx*(distance+margin);
        this.y=y+dy*(distance+margin);
        this.warning=this.dash=this.guard=0;
        this.cooldown=30+Math.random()*35;
    }

    inView(player) {
        return Math.abs(this.x-player.x)<=CONFIG.canvasWidth/2 &&
               Math.abs(this.y-player.y)<=CONFIG.canvasHeight/2;
    }

    fire(shots) {
        const count=this.mass?Math.min(16,8+2*this.generation):this.type==='elite'?8:1;
        for(let i=0;i<count;i++){
            const a=this.aim+i*TAU/count;
            const shot=new Projectile(this.x,this.y,this.x+Math.cos(a),this.y+Math.sin(a),
                this.color,this.mass?9+this.generation:count===1?9:7,true,count===1?'triangle':'hexagon');
            const speed=count===1?8:4;
            shot.vx=speed*Math.cos(a);
            shot.vy=speed*Math.sin(a);
            shots.push(shot);
        }
    }

    update(px,py,dt=1,shots=[]) {
        const dx=px-this.x,dy=py-this.y;
        const dist=Math.hypot(dx,dy);
        if(this.hp<=0) return dist;
        const aim=Math.atan2(dy,dx);
        this.age+=dt; this.gaze=aim; if(this.ritual){this.gaze=this.aim;return dist;}
        const visible=Math.abs(dx)<=CONFIG.canvasWidth/2 && Math.abs(dy)<=CONFIG.canvasHeight/2;
        this.cooldown-=dt;
        this.guard=Math.max(0,this.guard-dt);
        if(!visible) this.warning=0;
        if(!this.isBoss && visible && this.spec.warning && this.cooldown<=0 &&
            dist<=this.spec.range && !this.warning && !this.dash) {
            this.warning=this.spec.warning;
            this.aim=aim;
        }
        if(this.warning>0) {
            this.rotation=this.aim+Math.PI/2;
            this.warning=Math.max(0,this.warning-dt);
            if(!this.warning) {
                this.cooldown=this.spec.reload;
                if(this.type==='fast') this.dash=26;
                else if(this.type==='tank') this.guard=105;
                else this.fire(shots);
            }
            return dist;
        }
        let heading=aim,step=this.speed*dt*(this.slow>0?.48:1);
        if(this.slow>0)this.slow-=dt;
        if(this.dash>0) {
            heading=this.aim;
            step=11*Math.min(this.dash,dt);
            this.dash=Math.max(0,this.dash-dt);
        } else if(!this.isBoss && visible) {
            // Smooth out changes of flank. Commit to the original line once telegraphed.
            this.phase+=dt*.038*this.pace;
            this.turnIn-=dt;
            if(this.turnIn<=0) {
                if(Math.random()<.68) this.side*=-1;
                this.turnIn=50+Math.random()*115;
                this.pace=.92+Math.random()*.16;
            }
            this.lean+=(this.side-this.lean)*(1-Math.exp(-dt/13));
            const sway=Math.sin(this.phase)*.21+Math.sin(this.phase*.43)*.1;
            step*=this.pace;
            if(this.type==='normal') heading+=(this.lean*.7+sway)*Math.min(1,dist/145);
            if(this.type==='fast') heading+=sway*1.7;
            if(this.type==='elite') heading+=this.lean*.48+sway;
            if(this.type==='ranged') {
                if(dist<205) { step*=-.75; heading+=this.lean*.3; }
                else if(dist<330) heading+=this.lean*Math.PI/2+sway;
                else heading+=sway;
            }
            if(this.guard) step*=.45;
        }
        this.x+=Math.cos(heading)*step;
        this.y+=Math.sin(heading)*step;
        this.rotation=(this.type==='ranged'?aim:heading)+Math.PI/2;
        return Math.hypot(px-this.x,py-this.y);
    }

    drawWarning(ctx) {
        if(!this.warning) return;
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(this.aim);
        ctx.strokeStyle=this.color;
        ctx.globalAlpha=1-.5*this.warning/this.spec.warning;
        ctx.lineWidth=2;
        ctx.setLineDash([8,6]);
        ctx.beginPath();
        if(this.type==='tank') ctx.arc(0,0,47,0,TAU);
        else {
            const count=this.mass?Math.min(16,8+2*this.generation):this.type==='elite'?8:1;
            const range=this.type==='fast'?286:900;
            for(let i=0;i<count;i++) {
                ctx.moveTo(18,0);
                ctx.lineTo(range,0);
                ctx.rotate(TAU/count);
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x,this.y);
        const size=this.mass?this.size*1.15:this.isBoss?this.size*1.1:Math.max(34,this.size*1.42);
        if(!this.isBoss && this.hp<this.maxHp) {
            const y=-size/2-5;
            ctx.fillStyle='#263044';
            ctx.fillRect(-14,y,28,3);
            ctx.fillStyle=this.color;
            ctx.fillRect(-14,y,28*Math.max(0,this.hp/this.maxHp),3);
        }
        ctx.rotate(this.rotation);
        if(this.isBoss || this.guard) {
            ctx.save();
            ctx.rotate(this.age/110);
            for(let i=0;i<8;i++) {
                ctx.rotate(TAU/8);
                ctx.beginPath();
                ctx.arc(0,0,size*.56,0,.62);
                ctx.strokeStyle=this.guard?this.color:(i%2?'#ffbd46':'#ff345c');
                ctx.lineWidth=3;
                ctx.stroke();
            }
            ctx.restore();
        }
        if(this.dash) {
            ctx.fillStyle='#ffe44588';
            ctx.fillRect(-3,10,6,38);
        }
        if(!creature(ctx,this,size)) {
            drawNeonShape(ctx,0,0,size,this.shape,this.color);
        }
        ctx.restore();
    }
}
