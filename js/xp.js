export class XPGem {
    constructor(x,y) { this.x=x; this.y=y; this.size=8; this.phase=Math.random()*6.28; }

    advance(player,dt) {
        this.phase+=dt*.07;
        const dx=player.x-this.x,dy=player.y-this.y;
        const d=Math.hypot(dx,dy);
        if(!this.pulling && d>=player.size*2*player.stats.magnet+this.size) return false;
        if(!player.ranks.gravity_field || d<16) return true;
        this.pulling=true;
        this.speed=Math.min(28,(this.speed||5)+1.6*dt);
        const step=this.speed*dt;
        if(d<=step+12) return true;
        this.prevX=this.x; this.prevY=this.y;
        this.x+=dx*step/d;this.y+=dy*step/d;
        return false;
    }

    draw(ctx) {
        if(this.pulling) {
            ctx.strokeStyle='#bd9bffac';ctx.lineWidth=2;ctx.beginPath();
            ctx.moveTo(this.prevX,this.prevY);ctx.lineTo(this.x,this.y);ctx.stroke();
        }
        const x=Math.round(this.x),y=Math.round(this.y+Math.sin(this.phase)*2);
        ctx.fillStyle='#efa526';
        ctx.fillRect(x-2,y-6,4,12);
        ctx.fillRect(x-3-Math.cos(this.phase),y-3,6+2*Math.cos(this.phase),6);
        ctx.fillStyle='#fff4ae';
        ctx.fillRect(x-1,y-4,2,6);
    }
}

export function drawSaw(ctx,r) {
    ctx.beginPath();
    for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        ctx.lineTo(Math.cos(a+.19)*r*.68,Math.sin(a+.19)*r*.68);
    }
    ctx.closePath();
    ctx.fillStyle='#63ffe9';
    ctx.fill();
    ctx.fillStyle='#083441';
    ctx.beginPath(); ctx.arc(0,0,r*.4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='white';ctx.fillRect(-2,-2,4,4);
}

const tint={saw:'#63ffe9',machinegun:'#bc9aff',bomb:'#ff995e'};
export class Orb {
    constructor(x,y,type) {
        this.life=60*60;
        this.x=x;this.y=y;this.type=type;this.size=20;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x,this.y+3*Math.sin(this.life*.06));
        if(this.life<180)ctx.globalAlpha=.55+.45*Math.cos(this.life*.15);
        const color=tint[this.type];
        ctx.strokeStyle=color;
        ctx.fillStyle='#071429';
        ctx.lineWidth=2;
        ctx.beginPath();
        for(let i=0;i<6;i++) ctx.lineTo(20*Math.cos(Math.PI*i/3),20*Math.sin(Math.PI*i/3));
        ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle=color;
        if(this.type==='saw') {
            ctx.rotate(this.life*-.05);
            drawSaw(ctx,13);
        } else if(this.type==='machinegun') {
            for(const x of [-7,0,7]){
                const y=(x?-5:-10)+Math.sin(this.life*.15+x)*3;
                ctx.fillRect(x-2,y,4,13);
                ctx.fillRect(x-1,y-2,2,2);
            }
        } else {
            ctx.beginPath();ctx.arc(-1,2,8,0,Math.PI*2);ctx.fill();
            ctx.fillRect(-2,-9,4,5);ctx.fillRect(3,-12+Math.sin(this.life*.2)*3,4,3);
            ctx.fillStyle='white';ctx.fillRect(-5,-2,3,3);
        }
        ctx.restore();
    }
}
