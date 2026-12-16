import {equipped,waves,stages} from './relics.js';
import {modules} from './powers.js';
import { absorb } from './balance.js';
import { isPressed, joystick } from './input.js';
import { drawNeonShape } from './shapes.js';
import { FACTIONS } from './config.js';
import { drawSprite, SPRITES } from './assets.js';

export class Player {
    constructor(shape) {
        this.shape = shape;
        this.faction = FACTIONS[shape];
        this.baseColor = this.faction.color;

        this.x = 0;
        this.y = 0;
        this.size = 30;

        this.vx = 0;
        this.vy = 0;
        this.accel = 1.2;
        this.friction = 0.85;

        this.level = 1;
        this.skin=0;
        this.cool=[0,0,0]; this.waves=[]; this.repairAt=0; this.recoil=0;
        this.ranks = {};
        this.clock=0;
        this.pulse=0;
        this.colorPhase = 0;

        this.stats = {
            weapon:0,
            damageMult: 1.0,
            critChance: 0.0,
            critDmg: 1.5,
            speedMult: 1.0,
            maxHpMult: 1.0,
            armor: 0,
            regen: 0,
            haste: 0, cooldownRed: 0,
            projCount: 1,
            projSize: 1.0,
            magnet: 1.0
        };

        if (this.faction.bonus.damageMult) this.stats.damageMult = this.faction.bonus.damageMult;
        if (this.faction.bonus.critChance) this.stats.critChance = this.faction.bonus.critChance;
        if (this.faction.bonus.maxHpMult) this.stats.maxHpMult = this.faction.bonus.maxHpMult;
        if (this.faction.bonus.armor) this.stats.armor = this.faction.bonus.armor;
        if (this.faction.bonus.speedMult) this.stats.speedMult = this.faction.bonus.speedMult;
        if (this.faction.bonus.cooldownRed) this.stats.cooldownRed = this.faction.bonus.cooldownRed;

        this.hpMax = 100 * this.stats.maxHpMult;
        this.hp = this.hpMax;
        this.shieldMax = 100 * this.stats.maxHpMult;
        this.shield = this.shieldMax;

        this.shieldScaleBase = 2.5;
        this.sprite = SPRITES.players[shape];
        this.rotation = 0;
        this.scale = 1;

        this.trail = [];
        this.momentum = 0;
        this.invulnerableUntil = 0;
    }

    getCurrentColor() {
        if (this.colorPhase === 0) return this.baseColor;
        if (this.colorPhase === 1) {
            const mix = (Math.sin(Date.now() / 200) + 1) / 2;
            return mix > 0.5 ? this.baseColor : '#ffffff';
        }
        if (this.colorPhase === 2) {
            const mix = (Math.sin(Date.now() / 150) + 1) / 2;
            return mix > 0.5 ? this.baseColor : '#ff00ff';
        }
        return `hsl(${(Date.now() / 10) % 360}, 100%, 50%)`;
    }

    evolveColor() {
        if (this.colorPhase < 3) this.colorPhase++;
    }

    get shieldRadius() {
        return (this.size * this.shieldScaleBase) / 2;
    }

    update(deltaFrames = 1) {
        this.clock+=deltaFrames;
        this.recoil=Math.max(0,this.recoil-deltaFrames);
        while(this.waves.length && this.clock-this.waves[0].start>=32) this.waves.shift();
        this.pulse=Math.max(0,this.pulse-deltaFrames);
        let ax = 0;
        let dy = 0;
        let isMoving = false;

        if (isPressed('w') || isPressed('arrowup')) { dy -= this.accel; isMoving = true; }
        if (isPressed('s') || isPressed('arrowdown')) { dy += this.accel; isMoving = true; }
        if (isPressed('a') || isPressed('arrowleft')) { ax -= this.accel; isMoving = true; }
        if (isPressed('d') || isPressed('arrowright')) { ax += this.accel; isMoving = true; }

        if (joystick.active) {
            ax += joystick.x * this.accel;
            dy += joystick.y * this.accel;
            isMoving = true;
        }

        if (this.shape === 'circle') {
            if (isMoving) this.momentum = Math.min(this.momentum + (0.005 * deltaFrames), 0.4);
            else this.momentum = 0;
        }

        const finalSpeedMult = (this.stats.speedMult + this.momentum + (this.rushUntil>this.clock?.65:0)) / Math.max(1, Math.hypot(ax,dy) / this.accel);

        this.vx += ax * finalSpeedMult * deltaFrames;
        this.vy += dy * finalSpeedMult * deltaFrames;
        const frameFriction = Math.pow(this.friction, deltaFrames);
        this.vx *= frameFriction;
        this.vy *= frameFriction;

        this.x += this.vx * deltaFrames;
        this.y += this.vy * deltaFrames;

        if (Math.abs(this.vx) > 0.1 || Math.abs(this.vy) > 0.1) {
            this.rotation = Math.atan2(this.vy, this.vx) + Math.PI / 2;
        }

        if (this.scale > 1) this.scale = Math.max(1, this.scale - (0.05 * deltaFrames));

        this.trail.unshift({
            x: this.x, y: this.y, rot: this.rotation,
            hasShield: this.shield > 0, shieldRatio: this.shield / this.shieldMax
        });
        if (this.trail.length > 4) this.trail.pop();
    }

    takeDamage(baseDamage) {
        const now = performance.now();
        if (now < this.invulnerableUntil) return false;
        this.invulnerableUntil = now + 280;
        this.repairAt=this.clock+300;
        let finalDamage = baseDamage*(this.guardUntil>this.clock?.4:1);
        if (this.shape === 'square' && Math.abs(this.vx) < 1 && Math.abs(this.vy) < 1) {
            finalDamage *= 0.85;
        }

        absorb(this, finalDamage);
        return true;
    }

    draw(ctx) {
        let activeColor = this.getCurrentColor();

        this.trail.forEach((t, index) => {
            let alpha = 1 - (index / this.trail.length);
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.rotate(t.rot);
            ctx.globalAlpha = alpha * 0.3;

            if (t.hasShield) {
                const dynamicScale = this.shieldScaleBase * (0.7 + t.shieldRatio * 0.3);
                drawNeonShape(ctx, 0, 0, this.size * dynamicScale, this.skin===1?"hexagon":this.skin===2?"circle":this.shape, activeColor, true);
            } else {
                drawNeonShape(ctx, 0, 0, this.size * (0.6 + alpha * 0.4), this.shape, activeColor);
            }
            ctx.restore();
        });

        if (this.shield > 0) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.globalAlpha = 0.2 + (this.shield / this.shieldMax) * 0.5;
            if(this.skin===2){ctx.setLineDash([15,6]);ctx.lineDashOffset=this.clock*.4;}
            if(this.skin===1)ctx.rotate(this.clock*.009);
            const dynamicScale = this.shieldScaleBase * (0.7 + (this.shield / this.shieldMax) * 0.3);
            drawNeonShape(ctx, 0, 0, this.size * dynamicScale, this.skin===1?"hexagon":this.skin===2?"circle":this.shape, activeColor, true);
            ctx.restore();
        }

        waves(ctx,this);
        modules(ctx,this);
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.scale(this.scale, this.scale);
        if (!drawSprite(ctx, this.sprite, this.size * 1.8)) {
            drawNeonShape(ctx, 0, 0, this.size, this.shape, '#fff');
        }
        const gun=equipped(this.stats);
        for(const side of [-1,1]){
            ctx.save(); ctx.translate(side*16,-3+this.recoil*.52);
            ctx.rotate(side*(.09+.045*Math.sin(this.clock*.05)));
            drawSprite(ctx,gun.src,21);
            if(this.recoil>4){
                ctx.fillStyle=gun.color;ctx.fillRect(-2,-this.recoil*2,4,this.recoil);
            }
            ctx.restore();
        }
        ctx.fillStyle=gun.color;
        for(let i=0;i<3 && this.level>=stages[i];i++){
            const a=this.clock*.035+i*2.094;
            ctx.save();ctx.rotate(a);ctx.fillRect(-2,-34,4,7);ctx.restore();
        }
        if(this.guardUntil>this.clock||this.rushUntil>this.clock){
            ctx.strokeStyle=this.baseColor;ctx.lineWidth=3;ctx.beginPath();
            ctx.arc(0,0,39+Math.sin(this.clock*.25)*3,0,Math.PI*2);ctx.stroke();
        }
        ctx.restore();
    }
}
