import {count} from './relics.js';
import {damage,interval,dps} from './balance.js';

// The HUD, the selection card and the paused loadout use the same symbols and units.
const icons={
    quantum_core:'M12 2 21 12 12 22 3 12Z M12 8 16 12 12 16 8 12Z',
    digital_thrusters:'M4 18 12 10 20 18 M4 11 12 3 20 11 M12 16V22',
    energy_matrix:'M12 2 21 6V13L17 19 12 22 7 19 3 13V6Z M7 9 12 7 17 9V13L12 17 7 13Z',
    targeting_ai:'M12 2V8 M12 16V22 M2 12H8 M16 12H22 M5 12A7 7 0 1 0 19 12A7 7 0 1 0 5 12',
    overclock_chip:'M5 5H19V19H5Z M9 2V5 M15 2V5 M9 19V22 M15 19V22 M2 9H5 M2 15H5 M19 9H22 M19 15H22 M13 8 10 12H14L11 16',
    nano_repair:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
    plasma_amplifier:'M3 8V3H8 M16 3H21V8 M21 16V21H16 M8 21H3V16 M7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12',
    multi_launcher:'M4 19V9 M1 12 4 9 7 12 M12 21V3 M9 6 12 3 15 6 M20 19V9 M17 12 20 9 23 12',
    gravity_field:'M3 4V13A9 9 0 0 0 21 13V4H16V13A4 4 0 0 1 8 13V4Z M3 9H8 M16 9H21',
    tachyon_processor:'M13 2 4 14H11L10 22 20 9H13Z',
    stellar_forge:'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z',
    omega_protocol:'M3 20H9V17A8 8 0 1 1 15 17V20H21'
};
export const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
const fmt=x=>Math.round(x*100)/100;
export const range=p=>p.size*2*p.stats.magnet+8;
export function metric(id,p) {
    const s=p.stats;
    switch(id){
        case 'energy_matrix':return Math.ceil(p.shieldMax);
        case 'gravity_field':return range(p)+' px';
        case 'quantum_core':return fmt(damage(s,false));
        case 'plasma_amplifier':return fmt(10*s.projSize)+' px';
        case 'multi_launcher':return count(s);
        case 'omega_protocol':return count(s)+' × '+fmt(1000/interval(s))+'/s';
        case 'digital_thrusters':return fmt(s.speedMult*100)+'%';
        case 'targeting_ai':return fmt(s.critChance*100)+'%';
        case 'stellar_forge':return fmt(damage(s,true))+' CRIT';
        case 'nano_repair':return '+'+s.regen+'/s';
        default:return Math.round(interval(s))+' ms';
    }
}

export function upgradeText(choice,p,t) {
    const after={...p,stats:{...p.stats}};
    choice.effect(after);
    const rank=(p.ranks[choice.id]||0)+1;
    const oldDps=fmt(dps(p.stats)),newDps=fmt(dps(after.stats));
    const change=oldDps===newDps?'':` · DPS ${oldDps} → ${newDps}`;
    return icon(choice.id)+`<span class="upgrade-title">${t(choice.nameKey)} · ${rank}</span>
        <span class="upgrade-desc">${t(choice.descKey)}</span>
        <span class="comparison">${metric(choice.id,p)} → ${metric(choice.id,after)}${change}</span>`;
}

export function loadout(p,pool,t) {
    const items=pool.filter(c=>p.ranks[c.id]);
    document.getElementById('powerStrip').innerHTML=items.map(c=>
        `<span class="power rarity-${c.rarity}" title="${t(c.nameKey)}">${icon(c.id)}<b>${p.ranks[c.id]}</b></span>`).join('');
    const list=document.getElementById('powerList');
    list.innerHTML=items.map(c=>`<div>${icon(c.id)}<span>${t(c.nameKey)} · ${p.ranks[c.id]}</span><b>${metric(c.id,p)}</b></div>`).join('');
    document.getElementById('powerSummary').textContent=`DPS ${fmt(dps(p.stats))}   ·   ${Math.round(interval(p.stats))} ms   ·   ${range(p)} px`;
}

export function modules(ctx,p) {
    const r=p.ranks,t=p.clock,angle=t*.02;
    ctx.save();
    ctx.translate(p.x,p.y);
    if(r.gravity_field) {
        const radius=range(p);
        ctx.strokeStyle='#bb9aff';
        ctx.globalAlpha=p.pulse>0 ? .62 : .24;
        ctx.lineWidth=1.5;
        for(let i=0;i<8;i++){
            const a=angle*.2+i*Math.PI/4;
            ctx.beginPath();ctx.arc(0,0,radius,a,a+.09);ctx.stroke();
        }
        ctx.globalAlpha=1;
    }
    if(p.pulse>0) {
        ctx.globalAlpha=p.pulse/42;
        ctx.strokeStyle='#dbfbff';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(0,0,30+(42-p.pulse)*1.5,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=1;
    }
    if(p.shield>0 && r.energy_matrix) {
        const count=5,step=2*Math.PI/count;
        for(let i=0;i<count;i++) {
            const a=i*step+angle*.34;
            ctx.strokeStyle=i<r.energy_matrix?'#7af6ff':'#245369';
            ctx.lineWidth=i<r.energy_matrix?3:1;
            ctx.beginPath();ctx.arc(0,0,42,a,a+step-.13);ctx.stroke();
        }
    }
    if(p.shield<p.shieldMax && r.nano_repair && t>=(p.repairAt||0)) {
        ctx.fillStyle='#64ffad';
        for(let i=0;i<r.nano_repair+1;i++) {
            const a=i*2.4+angle*.7;
            const x=Math.cos(a)*30,y=Math.sin(a)*30-((t+i*13)%40)*.28;
            ctx.fillRect(x-3,y-1,6,2);ctx.fillRect(x-1,y-3,2,6);
        }
    }
    ctx.rotate(p.rotation);
    if(r.digital_thrusters) {
        const len=6+Math.min(1,Math.hypot(p.vx,p.vy)/5)*(10+6*r.digital_thrusters);
        for(const x of [-6,6]){
            ctx.fillStyle=p.baseColor;
            ctx.beginPath();ctx.moveTo(x-3,17);ctx.lineTo(x,19+len+2*Math.sin(t*.45));
            ctx.lineTo(x+3,17);ctx.fill();
            ctx.fillStyle='#fff';ctx.fillRect(x-1,18,2,len*.55);
        }
    }
    if(r.multi_launcher || r.omega_protocol) {
        for(const side of [-1,1]){
            ctx.save();ctx.scale(side,1);
            ctx.fillStyle='#34516e';ctx.fillRect(14,3,16,6);
            ctx.fillStyle=r.omega_protocol?'#ffb552':p.baseColor;
            ctx.fillRect(23,-10,5,23);
            ctx.fillStyle='#fff';ctx.fillRect(24,-12,3,5);
            if(r.multi_launcher>1 || r.omega_protocol)ctx.fillRect(30,-6,2,15);
            ctx.restore();
        }
    }
    if(r.stellar_forge || r.omega_protocol) {
        ctx.strokeStyle=r.omega_protocol?'#ffcc63':'#ff8844';
        ctx.lineWidth=2;
        for(const side of [-1,1]){
            ctx.beginPath();ctx.moveTo(side*19,18);ctx.lineTo(side*34,24);
            ctx.lineTo(side*31,-16);ctx.lineTo(side*19,-24);ctx.stroke();
        }
    }
    ctx.restore();
}

export function reticle(ctx,p,target) {
    if(!target || !p.ranks.targeting_ai) return;
    ctx.save();ctx.translate(target.x,target.y);
    const size=target.size*.65+7;
    ctx.strokeStyle='#ffe27a';ctx.lineWidth=2;
    for(let i=0;i<4;i++){
        ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(size-6,size);ctx.lineTo(size,size);
        ctx.lineTo(size,size-6);ctx.stroke();
    }
    ctx.restore();
}
