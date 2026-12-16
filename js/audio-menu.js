import {unlock,mix} from './sfx.js';
const music = new Set(['introneon','bgm','bossbgm']);
const clamp = n => Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : .5;
const storageKey='neon.sound.v1';

export function setupSound(tracks) {
    let saved;
    try { saved=JSON.parse(localStorage.getItem(storageKey)); } catch {}
    const levels={music:clamp(saved?.music),effects:clamp(saved?.effects),muted:saved?.muted===true};
    const enable=()=>{unlock();mix(levels);};
    document.addEventListener('pointerdown',enable,true);
    document.addEventListener('keydown',enable,true);
    const controls = [...document.querySelectorAll('[data-channel]')];
    const muteButtons = [...document.querySelectorAll('[data-mute]')];
    const menus = [...document.querySelectorAll('.sound-menu')];

    function sync() {
        mix(levels);
        for(const [name,track] of Object.entries(tracks)) {
            track.volume=music.has(name)?levels.music:levels.effects;
            track.muted=levels.muted;
        }
        for(const control of controls) {
            control.value=levels[control.dataset.channel];
            const output=control.nextElementSibling;
            if(output) output.textContent=Math.round(control.value*100)+'%';
        }
        for(const button of muteButtons) button.setAttribute('aria-pressed',String(levels.muted));
        for(const menu of menus) menu.classList.toggle('muted',levels.muted);
        try { localStorage.setItem(storageKey,JSON.stringify(levels)); } catch {}
    }
    for(const input of controls) input.addEventListener('input',()=>{
        levels[input.dataset.channel]=clamp(Number(input.value));
        levels.muted=false;
        sync();
    });
    for(const button of muteButtons) button.addEventListener('click',()=>{
        levels.muted=!levels.muted;
        sync();
    });
    function close() { for(const menu of menus) menu.open=false; }
    document.addEventListener('pointerdown',event=>{
        if(!event.target.closest('.sound-menu')) close();
    });
    document.addEventListener('keydown',event=>{
        if(event.key==='Escape' && menus.some(menu=>menu.open)){
            event.preventDefault();
            event.stopPropagation();
            close();
        }
    });
    sync();
    return close;
}
