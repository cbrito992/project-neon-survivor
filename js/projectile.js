export class Projectile {
    // Adicionado parâmetro 'isCrit' no final
    constructor(startX, startY, targetX, targetY, color, damage, isEnemy = false, shape = 'circle', isCrit = false) {
        this.x = startX;
        this.y = startY;
        this.shape = shape;
        this.isCrit = isCrit;

        this.size = isEnemy ? 15 : 10;
        // Se for crítico, o tiro fica 50% maior
        if (this.isCrit) this.size *= 1.5;

        this.speed = isEnemy ? 6 : 10;
        this.damage = damage;
        this.color = color;
        this.active = true;
        this.life = 150;
        this.isEnemy = isEnemy;


        const dx = targetX - startX;
        const dy = targetY - startY;
        const distance = Math.hypot(dx, dy);

        const safeDistance = distance || 1;

        this.vx = (dx / safeDistance) * this.speed;
        this.vy = (dy / safeDistance) * this.speed;
    }

    update(deltaFrames = 1) {
        this.oldX=this.x;this.oldY=this.y;
        this.x += this.vx * deltaFrames;
        this.y += this.vy * deltaFrames;
        this.life -= deltaFrames;
        if (this.life <= 0) this.active = false;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(Math.atan2(this.vy,this.vx));
        const r0=this.size;
        const length=this.kind==='prism'?Math.min(180,(150-this.life)*18):this.isEnemy?28:46;
        const fade=Math.min(1,this.life/12);
        ctx.fillStyle=this.color;
        for(let k=0;k<5;k++){
            ctx.globalAlpha=fade*(5-k)*.1;
            const width=r0*(5-k)*.096;
            ctx.fillRect(-(k+1)*length/5,-width,length/5+1,2*width);
        }
        ctx.globalAlpha=fade;
        if(this.kind==='prism'){
            ctx.fillStyle='#ecfaff'; ctx.fillRect(-length,-1,length,2);
        }
        if(this.kind==='moon'||this.kind==='hammer'){
            ctx.rotate(this.life*.2);
            ctx.lineWidth=r0*.55;ctx.strokeStyle=this.color;ctx.beginPath();
            ctx.arc(0,0,r0*.86,0,this.kind==='moon'?3.65:6.29);ctx.stroke();
            ctx.fillStyle='white';ctx.fillRect(-2,-4,4,8);
            ctx.restore();return;
        }
        if(this.isEnemy) {
            // A bright circular core with a serrated rim keyed to the attacker.
            const sides={triangle:3,square:4,circle:8,hexagon:6}[this.shape] || 6;
            ctx.fillStyle=this.color;
            ctx.beginPath();
            for(let i=0;i<sides*2;i++){
                const angle=i*Math.PI/sides;
                const r=i%2?10:15;
                ctx.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
            }
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0,0,7,0,Math.PI*2);
            ctx.fillStyle='#ffac3d';ctx.fill();
            ctx.fillStyle='#fffbe0';ctx.fillRect(-3,-3,6,6);
        } else {
            const r=this.size;
            const level=this.core||0;
            if(level || this.forge) {
                ctx.fillStyle=this.forge?'#ff813c':this.color;
                ctx.globalAlpha=.46;
                ctx.fillRect(-r*(2.4+.25*level),-r*.31,r*(2.4+.25*level),r*.62);
                ctx.globalAlpha=fade;
            }
            if(this.chip || this.tachyon) {
                ctx.fillStyle=this.tachyon?'#c9acff':'#66fff2';
                for(let i=0;i<(this.chip||0)+(this.tachyon||0);i++) ctx.fillRect(-r*2-5*i,-3,2,6);
            }
            ctx.fillStyle=this.isCrit?'#ffda47':this.color;
            ctx.beginPath();
            ctx.moveTo(-r*1.8,0);ctx.lineTo(0,-r*.56);
            ctx.lineTo(r,0);ctx.lineTo(0,r*.56);ctx.closePath();ctx.fill();
            ctx.fillStyle='white';
            const coreWidth=.18+.035*level;
            ctx.fillRect(-r*.5,-r*coreWidth,r*1.1,r*coreWidth*2);
            if(this.forge) {
                ctx.fillStyle='#ffbe60';ctx.fillRect(-r,-r*.62,r,2);ctx.fillRect(-r,r*.62,r,2);
            }
        }
        ctx.restore();
    }
}

// Test the full step so fast beams cannot skip a small target at low frame rates.
export function touches(s,e){
    const dx=s.x-s.oldX,dy=s.y-s.oldY;
    const u=Math.max(0,Math.min(1,((e.x-s.oldX)*dx+(e.y-s.oldY)*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(e.x-s.oldX-dx*u,e.y-s.oldY-dy*u)<s.size+e.size/2;
}
export function impact(s,e,enemies){
    if(s.kind==='hammer'){
        for(const other of enemies) if(other!==e&&Math.hypot(e.x-other.x,e.y-other.y)<92)
            other.hp-=s.damage*.4*(other.guard?.35:1);
    }
    if(s.kind==='moon'&&!s.hit){
        const next=enemies.find(o=>o!==e&&o.hp>0&&Math.hypot(o.x-e.x,o.y-e.y)<180);
        if(next){
            const a=Math.atan2(next.y-s.y,next.x-s.x);
            s.vx=Math.cos(a)*12;s.vy=Math.sin(a)*12;s.damage*=.6;s.hit=[e];return;
        }
    }
    s.active=false;
}

// Entry point of the swept projectile against the nearest living body.
export function firstContact(s,enemies){
    const dx=s.x-s.oldX,dy=s.y-s.oldY,span=dx*dx+dy*dy;
    let first,entry=Infinity;
    for(const e of enemies){
        if(e.hp<=0||s.hit?.includes(e))continue;
        const x=e.x-s.oldX,y=e.y-s.oldY,r=s.size+e.size*.5;
        const c=x*x+y*y-r*r;
        let t=0;
        if(c>0){
            const dot=x*dx+y*dy;
            if(dot<=0)continue;
            const disc=dot*dot-span*c;
            if(disc<0)continue;
            t=(dot-Math.sqrt(disc))/span;
        }
        if(t<=1&&t<entry){entry=t;first=e;}
    }
    if(first){s.x=s.oldX+dx*entry;s.y=s.oldY+dy*entry;}
    return first;
}
