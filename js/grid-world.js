import {creature} from './living.js';
import {SPRITES, loadImage, drawSprite} from './assets.js';
export const COLORS = { shrine:'#64ffad', relic:'#c19aff', crystal:'#ffb347', corruption:'#ff467c' };
const LABELS = {
    pt: { shrine:'Fique para reparar', full:'Vida e escudo cheios', done:'Reparo concluído',
        relic:'+5 XP', crystal:'Explosão', empty:'Sem alvos', hit:'Alvos atingidos', corruption:'Drena escudo' },
    en: { shrine:'Hold to repair', full:'Hull and shield full', done:'Repairs complete',
        relic:'+5 XP', crystal:'Blast', empty:'No targets', hit:'Targets hit', corruption:'Shield drain' },
    es: { shrine:'Quédate para reparar', full:'Vida y escudo llenos', done:'Reparación completa',
        relic:'+5 XP', crystal:'Explosión', empty:'Sin objetivos', hit:'Objetivos alcanzados', corruption:'Drena escudo' }
};
const TAU = 2 * Math.PI;
const BLAST = 340;
const CHARGE = 90; // frames at 60 Hz
const radius = f => f.type === 'corruption' ? 145 : 62;
const full = p => p.shield >= p.shieldMax && p.hp >= p.hpMax;

function ring(ctx,r,amount=1) {
    ctx.beginPath();
    ctx.arc(0,0,r,-Math.PI/2,TAU*amount-Math.PI/2);
    ctx.stroke();
}

function icon(ctx,type) {
    ctx.lineWidth=3;
    if(type==='shrine') {
        ctx.fillRect(-5,-16,10,32);
        ctx.fillRect(-16,-5,32,10);
    } else if(type==='relic') {
        ctx.beginPath();
        ctx.moveTo(0,-20); ctx.lineTo(14,0); ctx.lineTo(0,20); ctx.lineTo(-14,0);
        ctx.closePath(); ctx.stroke();
        ctx.fillRect(-3,-7,6,14);
    } else if(type==='crystal') {
        ring(ctx,7);
        for(let i=0;i<8;i++) {
            ctx.fillRect(-2,-21,4,9);
            ctx.rotate(TAU/8);
        }
    } else {
        ctx.beginPath();
        ctx.moveTo(0,-22); ctx.lineTo(22,17); ctx.lineTo(-22,17); ctx.closePath(); ctx.stroke();
        ctx.fillRect(-2,-9,4,12); ctx.fillRect(-2,7,4,4);
    }
}

export class GridWorld {
    constructor(lang='pt') {
        this.labels = LABELS[lang] || LABELS.en;
        this.features = [];
        this.time = 0;
        this.stars = Array.from({length:145},()=>({
            x:Math.random(), y:Math.random(), drift:Math.random()*TAU,
            size:Math.random()<.12?2:1, depth:.15+Math.random()*.25
        }));
        this.meteor=null;
        this.nextMeteor=140+Math.random()*280;
        // Give each station enough space for its trigger area and label.
        const types = ['corruption','relic','crystal','corruption','shrine','corruption','relic','crystal'];
        for(let i=0;i<16;i++) {
            const f = {type:types[i%types.length],active:true,charge:0,burst:0};
            for(let tries=0;tries<60;tries++) {
                const angle=Math.random()*TAU;
                const d=f.type==='corruption' ? 600+Math.random()*2500 : 900+Math.random()*2200;
                f.x=Math.cos(angle)*d;
                f.y=Math.sin(angle)*d;
                if(this.features.every(g=>Math.hypot(f.x-g.x,f.y-g.y)>radius(f)+radius(g)+330)) {
                    this.features.push(f);
                    break;
                }
            }
        }
    }

    update(player,enemies,dt=1) {
        this.time += dt;
        if(this.time>=this.nextMeteor) {
            this.meteor={start:this.time,x:Math.random(),y:Math.random()*.6,side:Math.random()<.5?-1:1};
            this.nextMeteor=this.time+340+Math.random()*610;
        }
        const result={xp:0,message:null};
        const labels=this.labels;
        for(const f of this.features) {
            if(f.burst>0) f.burst=Math.max(0,f.burst-dt);
            if(!f.active) continue;
            const dx=player.x-f.x, dy=player.y-f.y;
            const d2=dx*dx+dy*dy;
            const inside=d2<=radius(f)**2;
            f.inside=inside;
            f.near=d2<=(radius(f)+145)**2;
            f.label=labels[f.type];
            if(f.type==='corruption') {
                if(inside){player.shield=Math.max(0,player.shield-.025*dt); player.repairAt=(player.clock||0)+300;}
                continue;
            }
            if(f.type==='shrine') {
                if(full(player)) f.label=labels.full;
                if(!inside || full(player)) { f.charge=0; continue; }
                f.charge+=dt;
                if(f.charge<CHARGE) {
                    f.label=Math.floor(100*f.charge/CHARGE)+'%';
                    continue;
                }
                player.shield=Math.min(player.shieldMax,player.shield+player.shieldMax*.45);
                player.hp=Math.min(player.hpMax,player.hp+player.hpMax*.15);
                result.message=labels.done;
            } else if(f.type==='relic') {
                if(!inside) continue;
                result.xp+=5;
                result.message=labels.relic;
            } else {
                if(!f.near) continue;
                let count=0;
                for(const e of enemies) {
                    if(e.hp<=0) continue;
                    const d=Math.hypot(e.x-f.x,e.y-f.y);
                    if(d>=BLAST) continue;
                    count++;
                    if(inside) e.hp-=180*(1-d/500);
                }
                f.label=count ? labels.crystal+' ×'+count : labels.empty;
                if(!inside || !count) continue;
                f.burst=24;
                result.message=labels.hit+' ×'+count;
            }
            f.active=false;
            result.color=COLORS[f.type];
        }
        return result;
    }

    changeSector(index){
        this.sectorPath="assets/sector"+((index-1)%4)+".webp";
        this.arrived=this.time;
        loadImage(this.sectorPath);
    }

    drawSky(ctx,player,canvas,boss) {
        ctx.save();
        ctx.fillStyle=boss?'#160812':'#090714';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        const sky=loadImage(this.sectorPath||SPRITES.sky);
        if(sky?.ready) {
            // Cover the viewport without stretching the planet. Focus the portrait crop on it.
            const img=sky.image;
            const scale=1.10*Math.max(canvas.width/img.width,canvas.height/img.height);
            const w=img.width*scale,h=img.height*scale;
            const focus=canvas.width<canvas.height ? (this.sectorPath==='assets/sector1.webp'?.86:.13) : .5;
            const panX=focus+.07*Math.sin(player.x/1500)+.035*Math.sin(this.time*.0009);
            const panY=.42+.18*Math.sin(player.y/1650)+.07*Math.cos(this.time*.0013);
            ctx.drawImage(img,(canvas.width-w)*panX,(canvas.height-h)*panY,w,h);
            if(this.sectorPath){
                ctx.fillStyle="rgba(4,3,19,"+(.34+.5*Math.max(0,1-(this.time-this.arrived)/80))+")";
                ctx.fillRect(0,0,canvas.width,canvas.height);
            }
            if(boss) {
                ctx.fillStyle='#b009292e';
                ctx.fillRect(0,0,canvas.width,canvas.height);
            }
        }
        ctx.fillStyle=boss?'#ff8d8d':'#c9deff';
        for(const s of this.stars) {
            const x=((s.x*canvas.width-player.x*s.depth+this.time*s.depth*.14)%canvas.width+canvas.width)%canvas.width;
            const y=((s.y*canvas.height-player.y*s.depth+this.time*s.depth*.055)%canvas.height+canvas.height)%canvas.height;
            ctx.globalAlpha=.24+s.depth+.13*Math.sin(this.time*.026+s.drift);
            ctx.fillRect(Math.floor(x),Math.floor(y),s.size,s.size);
        }
        if(this.meteor) {
            const m=this.meteor,age=this.time-m.start;
            if(age<62) {
                const x=m.x*canvas.width+age*m.side*6, y=m.y*canvas.height+age*2;
                for(let i=0;i<18;i++) {
                    ctx.globalAlpha=.55*Math.sin(age/62*Math.PI)*(1-i/18);
                    ctx.fillRect(x-i*m.side*3,y-i,3,1.6);
                }
            }
        }
        ctx.restore();
    }

    draw(ctx,player,canvas) {
        for(const f of this.features) {
            if(!f.active && !f.burst) continue;
            const r=radius(f);
            const pad=f.burst?BLAST:r+100;
            if(Math.abs(f.x-player.x)>canvas.width/2+pad || Math.abs(f.y-player.y)>canvas.height/2+pad) continue;
            const color=COLORS[f.type];
            ctx.save();
            ctx.translate(f.x,f.y);
            ctx.strokeStyle=color;
            if(f.burst) {
                ctx.globalAlpha=f.burst/24;
                ctx.lineWidth=6;
                ring(ctx,BLAST*(1-f.burst/24));
                ctx.restore();
                continue;
            }
            const danger=f.type==='corruption';
            const beat=Math.sin(this.time/29+f.x);
            ctx.save();
            if(danger) ctx.rotate(-this.time*.006);
            else if(f.type!=='shrine') ctx.translate(0,beat*3);
            ctx.fillStyle=color;
            const t=this.time+Math.abs(f.x);
            if(f.type==='shrine'||f.type==='crystal'){
                if(!creature(ctx,{sprite:SPRITES.sites[f.type],type:f.type,age:t,warning:f.near},90+beat*3))icon(ctx,f.type);
            } else if(!drawSprite(ctx,SPRITES.sites[f.type],danger ? 268 : 90+beat*3)) icon(ctx,f.type);
            // Broken fragments fall inward at the vortex. The other sites shed sparks.
            const num=danger?15:7;
            for(let j=0;j<num;j++){
                const u=(t*(f.near?.016:.008)+j*.43)%1;
                const a=j*2.4+u*(danger?2:.45);
                const d=danger?125-100*u:30+u*(f.near?42:19);
                ctx.globalAlpha=Math.sin(u*Math.PI)*(f.near?.95:.54);
                ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d,3,3);
            }
            ctx.restore();

            // Keep a precise boundary for hazards. Friendly sites only light up on approach.
            if(danger || f.near) {
                ctx.lineWidth=f.inside?3:1.5;
                ctx.strokeStyle=color+(f.inside?'ff':'99');
                ctx.lineDashOffset=this.time*(danger?.48:-.26);
                ctx.setLineDash(danger?[16,6]:[5,8]);
                ring(ctx,r);
                ctx.setLineDash([]);
            }
            if(f.charge) {
                ctx.strokeStyle='#baffdf';
                ctx.lineWidth=5;
                ring(ctx,r-4,f.charge/CHARGE);
            }
            if(f.type==='crystal' && f.near && f.label!==this.labels.empty) {
                ctx.strokeStyle='#ffb34766';
                ctx.setLineDash([8,12]);
                ring(ctx,BLAST);
            }
            ctx.restore();
        }
    }
}
