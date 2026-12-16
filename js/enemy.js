import { drawNeonShape } from './shapes.js';
import { CONFIG } from './config.js';
import { drawSprite, SPRITES } from './assets.js';

export class Enemy {
    constructor(playerX, playerY, shape, type = 'normal') {
        this.shape = shape;
        this.color = type === 'elite' ? '#ff50da' : '#ff533e';
        this.baseColor = this.color;
        this.type = type;
        this.isBoss = false;
        this.sprite = SPRITES.enemies[type === 'elite' ? 'elite' : shape];

        // Efeitos de Swarm / Física Temporária
        this.rotation = 0;
        this.rotSpeed = 0;
        this.specialTimer = 0; // Timer para voltar ao normal
        this.generation = 1; // Para bolhas
        this.willSplit = false;
        this.lastAttackTime = 0;

        if (type === 'fast') {
            this.size = 15;
            this.speed = 3.5 + Math.random() * 2;
            this.hp = 10;
            this.baseSpeed = this.speed;
        } else if (type === 'tank') {
            this.size = 60;
            this.speed = 0.6 + Math.random() * 0.4;
            this.hp = 150;
            this.baseSpeed = this.speed;
        } else if (type === 'ranged') {
            this.size = 25;
            this.speed = 1.15;
            this.hp = 42;
            this.baseSpeed = this.speed;
        } else if (type === 'elite') {
            this.size = 46;
            this.speed = 1.35;
            this.hp = 260;
            this.baseSpeed = this.speed;
        } else {
            this.size = 28;
            this.speed = 1.5 + Math.random() * 1.5;
            this.hp = 30;
            this.baseSpeed = this.speed;
        }

        this.maxHp = this.hp;

        this.enter(playerX, playerY);
    }

    enter(x, y, angle = Math.random()*Math.PI*2) {
        // Start just beyond the nearest edge of the actual playfield.
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const distance = Math.min(CONFIG.canvasWidth/2/Math.abs(dx), CONFIG.canvasHeight/2/Math.abs(dy));
        const margin = this.size*.8+5;
        this.x = x + dx*(distance+margin);
        this.y = y + dy*(distance+margin);
    }

    inView(player) {
        return Math.abs(this.x-player.x) <= CONFIG.canvasWidth/2 &&
               Math.abs(this.y-player.y) <= CONFIG.canvasHeight/2;
    }

    update(playerX, playerY, deltaFrames = 1) {
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const distance = Math.hypot(dx, dy);

        if (distance > 0) {
            let direction = 1;
            if (this.type === 'ranged') {
                if (distance < 220) direction = -0.65;
                else if (distance < 330) direction = 0;
            }
            this.x += (dx / distance) * this.speed * direction * deltaFrames;
            this.y += (dy / distance) * this.speed * direction * deltaFrames;
            if (this.rotSpeed <= 0) this.rotation = Math.atan2(dy, dx) + Math.PI / 2;
        }

        // Rotação dinâmica
        if (this.rotSpeed > 0) {
            this.rotation += this.rotSpeed * deltaFrames;
        }

        // Lógica de tempo para os efeitos físicos voltarem ao normal
        if (this.specialTimer > 0) {
            this.specialTimer -= deltaFrames;
            if (this.specialTimer <= 0) {
                this.color = this.baseColor;
                this.speed = this.baseSpeed;
                this.rotSpeed = 0;
            }
        }

        return distance;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        const size = this.isBoss ? this.size*1.1 : Math.max(29,this.size*1.32);
        if (!this.isBoss && this.hp < this.maxHp) {
            const y = -size/2 - 5;
            ctx.fillStyle = '#283849';
            ctx.fillRect(-14,y,28,3);
            ctx.fillStyle = this.baseColor;
            ctx.fillRect(-14,y,28 * Math.max(0,this.hp/this.maxHp),3);
        }
        ctx.rotate(this.rotation);

        if (this.isBoss) {
            ctx.save();
            ctx.rotate(performance.now()/1900);
            for (let i=0; i<8; i++) {
                ctx.rotate(Math.PI/4);
                ctx.beginPath();
                ctx.arc(0,0,size*.59,0,.55);
                ctx.strokeStyle=i%2?'#ffbd46':'#ff345c';
                ctx.lineWidth=3;
                ctx.stroke();
            }
            ctx.restore();
        } else if (this.type==='ranged') {
            ctx.fillStyle='#ff79d5';
            ctx.fillRect(-size*.53,-8,3,16);
            ctx.fillRect(size*.53-3,-8,3,16);
        }
        const activeSprite = this.isBoss ? SPRITES.bosses[this.shape] : this.sprite;
        if (!drawSprite(ctx, activeSprite, size)) {
            drawNeonShape(ctx, 0, 0, size, this.shape, this.color);
        }

        ctx.restore();
    }
}
