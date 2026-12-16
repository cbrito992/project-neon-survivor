import {gear,equipped,paths,stages,tier} from './relics.js';
import {archive,bosses,creature} from './living.js';
import {SPRITES} from './assets.js';
const el=id=>document.getElementById(id);
const tabs=['armory','tree','modules','codex'];
let page,last=0;
export function skillBar(p){
    paths[p.shape].forEach(([,name,description],i)=>{
        const btn=el('skill'+i),locked=p.level<stages[i],cd=Math.ceil((p.cool[i]-p.clock)/60);
        const text=(i+1)+' · '+(locked?'Nv '+stages[i]:cd>0?cd+'s':name);
        if(btn.textContent!==text){
            btn.textContent=text;
            btn.disabled=locked||cd>0;
            btn.title=name+' · '+description;
        }
    });
}
export function inventory(p,refresh){
    const list=el('catalog');
    function show(tab){
        page=tab;
        el('skins').hidden=tab!=='armory';
        for(let i=0;i<3;i++){
            const skin=el('skin'+i);
            skin.dataset.active=p.skin===i;
            skin.onclick=()=>{p.skin=i;show(tab);};
        }
        for(const key of tabs) el(key).dataset.active=key===tab;
        const gun=equipped(p.stats);
        el('rankTitle').textContent='NV '+p.level+'  /  '+(paths[p.shape][tier(p)-1]?.[0]||'Piloto');
        el('relicTitle').textContent=gun.name;
        el('relicText').textContent=gun.desc;
        el('powerList').hidden=tab!=='modules';
        el('rig').hidden=el('powerSummary').hidden=tab==='codex';
        list.hidden=tab==='modules';
        list.innerHTML='';
        list.dataset.tab=tab;
        refresh();
        if(tab==='armory')gear.forEach((g,i)=>{
            const b=document.createElement('button');
            b.innerHTML='<img src="'+g.src+'" alt="">'+g.name;
            b.dataset.active=gun===g;
            b.style.color=g.color;
            b.onclick=()=>{p.stats.weapon=i;show(tab);};
            list.appendChild(b);
        });
        if(tab==='tree')list.innerHTML=paths[p.shape].map(([rank,name,text,cd],i)=>
            '<article data-active="'+(p.level>=stages[i])+'"><b>NV '+stages[i]+' · '+rank+' / '+name+
            '</b><small>['+(i+1)+'] · '+cd+' s</small><p>'+text+'</p></article>').join('');
        if(tab==='codex')list.innerHTML=Object.entries({...archive,...bosses}).map(([key,data])=>
            '<article><canvas width="76" height="76" id="file-'+key+'"></canvas><b>'+data[0]+'</b><p>'+data.at(-1)+'</p></article>').join('');
    }
    for(const key of tabs)el(key).onclick=()=>show(key);
    show('armory');
}
export function preview(p,time){
    if(time-last<50)return;
    last=time;
    if(page==='codex'){
        for(const key of Object.keys({...archive,...bosses})){
            const c=el('file-'+key).getContext('2d');
            c.clearRect(0,0,76,76);c.save();c.translate(38,38);
            creature(c,{mass:key==='amalgam'?4:0,generation:1,isBoss:!!bosses[key],shape:key,type:key,sprite:SPRITES.enemies[key],
                age:time*.06+key.length*18,rotation:0,gaze:time*.001},72);
            c.restore();
        }
        return;
    }
    const c=el('model').getContext('2d');
    c.clearRect(0,0,260,260);c.save();c.translate(130,130);c.scale(2.6,2.6);
    const avatar=Object.assign(Object.create(p),{x:0,y:0,rotation:Math.sin(time*.001)*.22,
        scale:1,clock:p.clock+time*.06,trail:[],waves:[],pulse:0,recoil:Math.max(0,10-time*.06%70)});
    avatar.draw(c);
    c.restore();
}
