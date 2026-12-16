import {bosses} from './living.js';
import {SPRITES,drawSprite} from './assets.js';
import {COLORS} from './grid-world.js';

const names={
    pt:{normal:'Garra',fast:'Ferrão',ranged:'Oráculo',tank:'Couraça',elite:'Serafim',
        shrine:'Doca',crystal:'Magma',relic:'Relíquia',corruption:'Vórtice',boss:'Titã',
        attack:['Flanqueando','Investida','Mira fixa','Barreira','Rajada radial'],
        guard:'Bloqueio de 65%',dash:'Avançando',approach:'Em aproximação',bossSkill:'Fogo pesado',saw:'Serra',machinegun:'Rajada'},
    en:{normal:'Claw',fast:'Stinger',ranged:'Oracle',tank:'Bulwark',elite:'Seraph',
        shrine:'Dock',crystal:'Magma',relic:'Relic',corruption:'Vortex',boss:'Titan',
        attack:['Flanking','Dash','Locked aim','Barrier','Radial burst'],
        guard:'65% block',dash:'Dashing',approach:'Closing in',bossSkill:'Heavy fire',saw:'Saw',machinegun:'Rapid fire'},
    es:{normal:'Garra',fast:'Aguijón',ranged:'Oráculo',tank:'Coraza',elite:'Serafín',
        shrine:'Muelle',crystal:'Magma',relic:'Reliquia',corruption:'Vórtice',boss:'Titán',
        attack:['Flanqueo','Embestida','Mira fija','Barrera','Ráfaga radial'],
        guard:'Bloqueo del 65%',dash:'Avanzando',approach:'Acercándose',bossSkill:'Fuego intenso',saw:'Sierra',machinegun:'Ráfaga'}
};
const types=['normal','fast','ranged','tank','elite'];
const byId=id=>document.getElementById(id);

function signal(id,src,color,name,detail) {
    const panel=byId(id);
    panel.hidden=!src;
    if(!src) return;
    const icon=byId(id+'Icon');
    byId(id+"Name").textContent=name;panel.style.color=color;
    if(icon.dataset.path!==src) {
        icon.dataset.path=src;
        icon.src=src;
    }
    byId(id+'State').textContent=detail;
}

export function priority(enemies,player) {
    let best=null,score=Infinity;
    for(const e of enemies) {
        if(e.hp<=0 || !e.inView(player)) continue;
        const rank=e.dash?-1:e.links?e.countdown-145:e.ritual||e.warning?e.ritual||e.warning:100+Math.hypot(e.x-player.x,e.y-player.y);
        if(rank<score) { best=e; score=rank; }
    }
    return best;
}

export function scan(enemies,grid,player,effects,lang) {
    const l=names[lang]||names.en;
    const e=priority(enemies,player);
    if(e) {
        const action=l.attack[types.indexOf(e.type)];
        const state=e.links?'Fusão · '+(e.countdown/60).toFixed(1)+' s':e.isBoss?(e.ritual?bosses[e.shape][1]+' · '+(e.ritual/60).toFixed(1)+' s':l.approach):e.dash?l.dash:e.guard?l.guard:
            e.warning?action+' · '+(e.warning/60).toFixed(1)+' s':e.type==='normal'?action:l.approach;
        signal('threat',e.isBoss?SPRITES.bosses[e.shape]:e.sprite,e.color,e.mass?'Amálgama '+e.generation:e.isBoss?bosses[e.shape][0]:l[e.type],state);
    } else signal('threat');
    const f=grid.features.find(site=>site.active && site.near);
    if(f) signal('site',SPRITES.sites[f.type],COLORS[f.type],l[f.type],f.label);
    else signal('site');
    const buffs=byId('buffs');
    buffs.textContent=['saw','machinegun'].filter(k=>effects[k]>0)
        .map(k=>l[k]+' '+Math.ceil(effects[k]/60)+' s').join('  ·  ');
    buffs.hidden=!buffs.textContent;
}

// Project inside a clipped, player-centered radar. Small sprites reuse the HUD artwork.
export function radar(ctx,canvas,player,grid,enemies) {
    const size=146,scale=Math.min(.098,124/Math.max(canvas.width,canvas.height));
    ctx.save();
    ctx.resetTransform();
    ctx.translate(canvas.width-size/2-20,canvas.height-size/2-20);
    ctx.fillStyle='#070a1bd9';
    ctx.strokeStyle='#586287';
    ctx.lineWidth=1;
    ctx.fillRect(-73,-73,size,size);
    ctx.strokeRect(-73,-73,size,size);
    ctx.strokeStyle='#585d8566';
    ctx.strokeRect(-canvas.width*scale/2,-canvas.height*scale/2,canvas.width*scale,canvas.height*scale);
    function mark(o,path,n,color) {
        let x=(o.x-player.x)*scale,y=(o.y-player.y)*scale;
        const extent=Math.max(Math.abs(x),Math.abs(y));
        if(extent>160 && !o.isBoss) return;
        if(extent>65){
            x*=65/extent;
            y*=65/extent;
            n=9;
        }
        const dist=Math.hypot(x,y);
        if(o!==player && dist>0 && dist<11){
            x*=11/dist;
            y*=11/dist;
        }
        ctx.save();
        ctx.translate(Math.round(x),Math.round(y));
        if(!drawSprite(ctx,path,n)){
            ctx.fillStyle=color;
            ctx.fillRect(-2,-2,4,4);
        }
        ctx.restore();
    }
    for(const f of grid.features) if(f.active) mark(f,SPRITES.sites[f.type],12,COLORS[f.type]);
    for(const e of enemies) mark(e,e.isBoss?SPRITES.bosses[e.shape]:e.sprite,e.isBoss?15:8,e.color);
    mark(player,SPRITES.players[player.shape],13,'white');
    ctx.restore();
}
