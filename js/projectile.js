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
        this.x += this.vx * deltaFrames;
        this.y += this.vy * deltaFrames;
        this.life -= deltaFrames;
        if (this.life <= 0) this.active = false;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(Math.atan2(this.vy,this.vx));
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
                ctx.globalAlpha=1;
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
