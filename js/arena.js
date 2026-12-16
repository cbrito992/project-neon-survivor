import {cue} from './sfx.js';
import {keys,joystick} from './input.js';
import {drawNeonShape} from './shapes.js';
import {drawSprite,SPRITES,loadImage} from './assets.js';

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
    const ctx=canvas.getContext('2d');
    let session,version=0;
    dialog.onclose=()=>{
        ++version;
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
                li.textContent=row.name+(row.won?' ★':'')+'   '+time(row.seconds);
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
    byId('online').onclick=async()=>{
        dialog.showModal();
        const v=++version;
        canvas.hidden=true;
        status.textContent=tr('Conectando…','Connecting…','Conectando…');
        try{
            const me=await post({join:true,name:byId('playerName').value,shape:shape()});
            if(v!==version){await post({...me,leave:true});return;}
            session=me;
            let latestShot=0;
            while(v===version){
                const t=performance.now();
                const state=await post({...me,
                    dx:joystick.active?joystick.x:+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft),
                    dy:joystick.active?joystick.y:+!!(keys.s||keys.arrowdown)-!!(keys.w||keys.arrowup)});
                if(v!==version)return;
                if(state.result){
                    const label=state.result.won?tr('Vitória','Victory','Victoria'):tr('Eliminado','Eliminated','Eliminado');
                    status.textContent=label+'  /  '+time(state.result.seconds);
                    return;
                }
                status.textContent=state.started?time(state.seconds)+'   /   '+state.players.length+' '+tr('vivos','alive','vivos')+'   /   '+(state.rank>10?'10+':'#'+state.rank):
                    state.players.length+'/8   ·   '+(state.countdown||tr('Aguardando outro jogador','Waiting for another player','Esperando otro jugador'));
                canvas.hidden=!state.started;
                if(state.started){
                    for(const [,,owner,sequence] of state.shots){
                        if(sequence>latestShot)cue(owner===me.id?'lance':'hostile');
                        latestShot=Math.max(latestShot,sequence||0);
                    }
                    render(ctx,state,me.id);
                }
                await new Promise(resolve=>setTimeout(resolve,Math.max(0,70-performance.now()+t)));
            }
        }catch{if(v===version)status.textContent=tr('Sem conexão com a arena','Arena offline','Arena sin conexión');}
    };
}

function render(c,state,id){
    if(!state)return;
    const phase=performance.now()*.004;
    c.save();
    c.translate(360,360);
    c.fillStyle='#070619';c.fillRect(-360,-360,720,720);
    const sky=loadImage(SPRITES.sky);
    if(sky?.ready) c.drawImage(sky.image,-360,-360,1280,720);
    c.fillStyle='#6a082574';
    c.beginPath();c.rect(-360,-360,720,720);c.arc(0,0,state.radius,0,Math.PI*2);c.fill('evenodd');
    c.beginPath();c.arc(0,0,state.radius,0,Math.PI*2);
    c.strokeStyle='#ff6387';c.lineWidth=3;c.stroke();
    c.fillStyle='#738ae444';
    for(let x=-320;x<=320;x+=40)for(let y=-320;y<=320;y+=40)c.fillRect(x,y,2,2);
    for(const p of state.players){
        c.save();c.translate(p.x,p.y);
        const color=p.id===id?'#60e7ed':'#ff6387';
        c.fillStyle=color;
        c.fillRect(-1.5,10,3,5+Math.sin(phase*4+p.x)*2);
        if(!drawSprite(c,SPRITES.players[p.shape],32))drawNeonShape(c,0,0,24,p.shape,color);
        c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.arc(0,0,19+Math.sin(phase)*1.2,0,Math.PI*2);c.stroke();
        c.fillStyle=color;c.fillRect(-20,-25,p.hp*.4,3);
        c.font='bold 14px monospace';c.textAlign='center';
        c.fillText(p.name,Math.max(-300,Math.min(300,p.x))-p.x,p.y<-315?36:-31);
        c.restore();
    }
    for(const [x,y,owner] of state.shots){
        c.fillStyle=owner===id?'#60e7ed':'#ff3957';
        c.globalAlpha=.32; c.beginPath();c.arc(x,y,8+Math.sin(phase*3),0,Math.PI*2);c.fill();c.globalAlpha=1;
        c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();
        c.fillStyle='#fff';c.fillRect(x-2,y-2,4,4);
    }
    c.restore();
}
