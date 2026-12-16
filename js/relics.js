// Primary damage per second is normalized separately from secondary area effects.
export const gear=[
    ['lance','Lança votiva','Impacto direto no primeiro alvo. Dano estável.','#64eaff',1,1,0],
    ['twin','Canhão duplo','Dois feixes paralelos. Concentre o fogo.','#ffba42',.84,.58,1],
    ['moon','Foice lunar','Salta para um vizinho a até 180 px por 60%.','#e486ff',.94,.9,0],
    ['prism','Vitral','Laser veloz. Ignora metade da proteção da Couraça.','#859cff',1.32,1.23,0],
    ['hammer','Malho de cinzas','O impacto causa 40% em um raio de 92 px.','#ff7442',1.54,1.4,0],
    ['thorn','Besta de espinhos','Três espinhos em leque. Aproxime-se para concentrar o dano.','#a4fd5f',1.1,.54,2]
].map(([id,name,desc,color,rate,power,extra])=>({id,name,desc,color,rate,power,extra,src:'assets/relic_'+id+'.png'}));
export const equipped=s=>gear[s.weapon||0];
export const count=s=>s.projCount+equipped(s).extra;
export const stages=[20,50,99];
export const tier=p=>stages.filter(n=>p.level>=n).length;
export const xpCost=l=>l>=99?Infinity:6+Math.floor(l/6);
export function promote(p){
    if(p.level>=99)return;
    p.level++;
    p.stats.damageMult+=.006;
    return stages.includes(p.level)?'class':(p.level%4===2||p.level===51)?'card':'level';
}
export function repair(p,dt){
    if(p.clock>=(p.repairAt||0)) p.shield=Math.min(p.shieldMax,p.shield+p.stats.regen*dt/60);
}
export const paths={
    triangle:[
        ['Lanceiro','Estocada','Perfura uma linha até o alvo mais próximo.',22,'line'],
        ['Carrasco','Ceifa','Atinge inimigos próximos, dobrando o dano abaixo de 35% de vida.',38,'reap'],
        ['Arconte','Juízo','Três cortes cruzam a nave em seis direções.',65,'star']],
    square:[
        ['Sentinela','Repulsão','Afasta criaturas próximas. Chefes resistem.',24,'push'],
        ['Guardião','Égide','Reduz o dano recebido em 60% por 4 s.',42,'guard'],
        ['Bastião','Santuário','Dissolve projéteis próximos e causa uma onda de dano.',65,'purge']],
    circle:[
        ['Errante','Dobra','Acelera a nave por 4 s e atinge inimigos próximos.',24,'rush'],
        ['Tecelão','Maré','Puxa criaturas para o alvo mais próximo.',36,'pull'],
        ['Eclipse','Singularidade','Detona um campo no alvo e retarda os sobreviventes por 4 s.',65,'void']]
};
export function invoke(p,i,enemies,shots){
    if(i<0||i>=tier(p)||p.cool[i]>p.clock) return false;
    const [,,,seconds,id]=paths[p.shape][i];
    let target=null,min=Infinity;
    for(const e of enemies){
        const d=Math.hypot(e.x-p.x,e.y-p.y);
        if(e.hp>0&&d<min&&e.inView(p)){target=e;min=d;}
    }
    const remote=id==='void'||id==='pull';
    if(!target&&(remote||id==='line'))return false;
    const {x,y}=remote?target:p, angle=target?Math.atan2(target.y-p.y,target.x-p.x):0;
    const r=[200,265,340][i], beams=id==='line'?1:id==='star'?3:0;
    p.cool[i]=p.clock+seconds*60;
    p.waves.push({x,y,r,beams,angle,start:p.clock,id});
    if(id==='guard'){p.guardUntil=p.clock+240;return true;}
    if(id==='rush')p.rushUntil=p.clock+240;
    if(id==='purge')for(const s of shots) if(s.isEnemy&&Math.hypot(s.x-x,s.y-y)<=r)s.active=false;
    for(const e of enemies){
        const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy);
        if(e.hp<=0||!e.inView(p)) continue;
        if(beams){
            let hit=false;
            for(let j=0;j<beams;j++){
                const a=angle+j*Math.PI/beams;
                if(Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<=25+e.size/2)hit=true;
            }
            if(!hit)continue;
        } else if(d>r)continue;
        if((id==='push'||id==='pull')&&!e.isBoss&&!e.dash){
            const shift=id==='push'?110:-Math.min(d,140);
            e.x+=dx*shift/(d||1);e.y+=dy*shift/(d||1);
        }
        if(id==='void')e.slow=240;
        const mult=id==='reap'&&e.hp<e.maxHp*.35?2:1;
        e.hp-=[55,85,180][i]*p.stats.damageMult*mult*(e.guard?.35:1);
    }
    return true;
}
export function waves(c,p){
    for(const f of p.waves){
        const age=(p.clock-f.start)/32;
        c.save(); c.translate(f.x,f.y); c.rotate(f.angle);
        c.strokeStyle=p.baseColor; c.lineWidth=1+15*(1-age); c.globalAlpha=.9*(1-age);
        c.beginPath();
        if(f.beams)for(let i=0;i<f.beams;i++){
            c.moveTo(-1600,0); c.lineTo(1600,0); c.rotate(Math.PI/f.beams);
        } else c.arc(0,0,f.r*(f.id==='pull'?1-age:Math.sqrt(age)),0,Math.PI*2);
        c.stroke(); c.restore();
    }
}
