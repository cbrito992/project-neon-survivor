// Fading radial sparks, separate from the solid XP diamonds.
export class ParticleSystem {
    constructor() { this.particles=[]; }

    createExplosion(x,y,color,boss=false) {
        const count=boss?32:8;
        for(let i=0;i<count && this.particles.length<160;i++){
            const angle=(i+Math.random()*.5)*Math.PI*2/count;
            const speed=(1+Math.random()*3)*(boss?2:1);
            this.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
                color:i%3?color:'#ffde8c',life:1,decay:boss ? .025 : .055});
        }
    }

    updateAndDraw(ctx,dt=1) {
        ctx.save();
        for(let i=this.particles.length-1;i>=0;i--) {
            const p=this.particles[i];
            p.life-=p.decay*dt;
            if(p.life<=0){this.particles.splice(i,1);continue;}
            p.x+=p.vx*dt; p.y+=p.vy*dt;
            ctx.globalAlpha=p.life;
            ctx.strokeStyle=p.color;
            ctx.lineWidth=2*p.life;
            ctx.beginPath();
            ctx.moveTo(p.x,p.y);
            ctx.lineTo(p.x-p.vx*2,p.y-p.vy*2);
            ctx.stroke();
        }
        ctx.restore();
    }
}
