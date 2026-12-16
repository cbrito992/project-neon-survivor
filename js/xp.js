export class XPGem {
    constructor(x,y) { this.x=x; this.y=y; this.size=8; }

    draw(ctx) {
        const x=Math.round(this.x),y=Math.round(this.y);
        ctx.fillStyle='#efa526';
        ctx.fillRect(x-2,y-6,4,12);
        ctx.fillRect(x-4,y-3,8,6);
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
        ctx.translate(this.x,this.y);
        const color=tint[this.type];
        ctx.strokeStyle=color;
        ctx.fillStyle='#071429';
        ctx.lineWidth=2;
        ctx.beginPath();
        for(let i=0;i<6;i++) ctx.lineTo(20*Math.cos(Math.PI*i/3),20*Math.sin(Math.PI*i/3));
        ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle=color;
        if(this.type==='saw') {
            ctx.rotate(performance.now()/400);
            drawSaw(ctx,13);
        } else if(this.type==='machinegun') {
            for(const x of [-7,0,7]){
                const y=x?-5:-10;
                ctx.fillRect(x-2,y,4,13);
                ctx.fillRect(x-1,y-2,2,2);
            }
        } else {
            ctx.beginPath();ctx.arc(-1,2,8,0,Math.PI*2);ctx.fill();
            ctx.fillRect(-2,-9,4,5);ctx.fillRect(3,-12,4,3);
            ctx.fillStyle='white';ctx.fillRect(-5,-2,3,3);
        }
        ctx.restore();
    }
}
