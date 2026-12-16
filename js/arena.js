import {AUDIO} from './config.js';
import {Scene} from './scene.js';
import {cue} from './sfx.js';
import {keys,joystick} from './input.js';

const byId = id=>document.getElementById(id);
const time = s=> Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const local = ()=>{try{return JSON.parse(localStorage.neonRuns||'[]')}catch{return []}};
export function position(rows,seconds) {
    return 1 + rows.filter(r=>r.seconds>seconds).length;
}
export function soloTimes(){return local();}
export function recordSolo(name,seconds) {
    try {localStorage.neonRuns=JSON.stringify([...local(),{name,seconds:Math.floor(seconds)}]
        .sort((a,b)=>b.seconds-a.seconds).slice(0,10));}catch{}
}
async function post(data){
    const res=await fetch('/api/arena',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:AbortSignal.timeout(4000)});
    if(!res.ok)throw Error();
    return res.json();
}

export function setupArena(shape,language){
    const tr=(pt,en,es)=>({pt,en,es})[language()];
    const dialog=byId('arena'), status=byId('match'), canvas=byId('field');
    let session,version=0,selected=null,activeScene;
    canvas.addEventListener('pointerdown',event=>{
        const scene=activeScene;
        if(!scene?.state||!scene.live)return;
        const rect=canvas.getBoundingClientRect();
        const x=scene.me.x+(event.clientX-rect.left)*canvas.width/rect.width-canvas.width/2;
        const y=scene.me.y+(event.clientY-rect.top)*canvas.height/rect.height-canvas.height/2;
        const target=scene.state.players.find(p=>p!==scene.me&&Math.hypot(x-p.x,y-p.y)<45);
        if(target){
            if(!hunt)toggle();
            selected=target.id;
        }
    });
    dialog.onclose=()=>{
        ++version;
        activeScene=null;selected=null;
        AUDIO.bgm.pause();
        AUDIO.introneon.play().catch(()=>{});
        if(session)post({...session,leave:true}).catch(()=>{});
        session=null;
    };
    byId('ranking').onclick=async()=>{
        byId('boards').showModal();
        const list=(id,rows)=>{
            const el=byId(id);
            el.replaceChildren();
            for(const row of rows){
                const li=document.createElement('li');
                li.textContent=row.name+'   '+time(row.seconds)+(row.pvp==null?'':' · PvP '+row.pvp+' · PvE '+row.kills);
                el.append(li);
            }
            if(!rows.length)el.textContent=tr('Sem partidas','No runs','Sin partidas');
        };
        list('soloList',local());
        byId('topList').textContent='…';
        try{
            const rows=await (await fetch('/api/ranking',{signal:AbortSignal.timeout(4000)})).json();
            list('topList',rows);
        }catch{byId('topList').textContent=tr('Servidor indisponível','Server unavailable','Servidor no disponible');}
    };
    const focus=byId('focus');
    let hunt=false;
    function toggle(){
        selected=null;hunt=!hunt;focus.setAttribute('aria-pressed',hunt);
        focus.textContent=hunt?tr('Mira · Pilotos','Aim · Pilots','Mira · Pilotos'):tr('Mira · Próximo','Aim · Nearest','Mira · Cercano');
    }
    focus.onclick=toggle;
    window.addEventListener('keydown',e=>{
        if(dialog.open&&e.code==='KeyP'&&!e.repeat)toggle();
    });
    byId('online').onclick=async()=>{
        dialog.showModal();
        const v=++version;
        canvas.hidden=true;hunt=true;toggle();
        status.textContent=tr('Conectando…','Connecting…','Conectando…');
        const scene=new Scene(canvas);
        activeScene=scene;
        try{
            const me=await post({join:true,name:byId('playerName').value,shape:shape()});
            if(v!==version){await post({...me,leave:true});return;}
            session=me;
            AUDIO.introneon.pause();
            AUDIO.bgm.play().catch(()=>{});
            function animate(now){
                if(v!==version||!scene.live)return;
                scene.draw(now);
                requestAnimationFrame(animate);
            }
            requestAnimationFrame(animate);
            while(v===version){
                const t=performance.now();
                const state=await post({...me,focus:hunt,selected,
                    dx:joystick.active?joystick.x:+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft),
                    dy:joystick.active?joystick.y:+!!(keys.s||keys.arrowdown)-!!(keys.w||keys.arrowup)});
                if(v!==version)return;
                if(state.result){
                    const end=state.result;
                    status.textContent=tr('Eliminado','Eliminated','Eliminado')+' · '+(end.cause||tr('Corrupção','Corruption','Corrupción'))+' · '+time(end.seconds)+' · PvE '+end.kills+' · PvP '+end.pvp;
                    scene.live=false;cue('merge');return;
                }
                const p=state.players.find(o=>o.id===me.id);
                if(selected&&!state.players.some(o=>o.id===selected))selected=null;
                status.textContent=time(state.seconds)+' · '+state.players.length+'/8 · NV '+p.level+' · XP '+(p.level===99?'MAX':p.xp+'/5')+' · PvE '+p.kills+' · PvP '+p.pvp+' · #'+state.rank;
                canvas.hidden=false;
                scene.accept(state,me.id);
                await new Promise(resolve=>setTimeout(resolve,Math.max(0,70-performance.now()+t)));
            }
        }catch{
            scene.live=false;
            if(v===version)status.textContent=tr('Servidor da Grade indisponível','Grid server offline','Servidor de la Red desconectado');
        }
    };
}
