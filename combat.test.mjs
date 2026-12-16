import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GridWorld} from './js/grid-world.js';
import {setupSound} from './js/audio-menu.js';
import {SPRITES} from './js/assets.js';

global.Audio=class {};
const {Enemy}=await import('./js/enemy.js');
const {AUDIO}=await import('./js/config.js');
for(const [group,size] of [['enemies',48],['bosses',112]]) {
    for(const path of Object.values(SPRITES[group])) {
        const png=readFileSync(path);
        assert.equal(png.readUInt32BE(16),size);
        assert.equal(png.readUInt32BE(20),size);
        assert(png.includes(Buffer.from('tRNS')));
    }
}
const pilot={x:20,y:-30};
for(const type of ['normal','fast','tank','elite','ranged']){
    for(let angle=0;angle<2*Math.PI;angle+=.15){
        const e=new Enemy(pilot.x,pilot.y,'circle',type);
        e.enter(pilot.x,pilot.y,angle);
        assert(!e.inView(pilot));
        for(let i=0;i<100;i++) e.update(pilot.x,pilot.y);
        assert(e.inView(pilot));
    }
}
for(let i=0;i<100;i++){
    const map=new GridWorld();
    const aids=map.features.filter(f=>f.type!=='corruption');
    assert(aids.length<=10);
    assert(aids.filter(f=>f.type==='shrine').length<=2);
    assert(aids.every(f=>Math.hypot(f.x,f.y)>=899.99));
}

const stub=()=>({addEventListener(key,fn){this[key]=fn},setAttribute(key,value){this[key]=value}});
const sliders=['music','effects','music','effects','music','effects'].map(channel=>({...stub(),dataset:{channel}}));
const buttons=[stub(),stub()];
const menus=[{open:true,classList:{toggle(){}}}];
global.document={...stub(),querySelectorAll:q=>({'[data-channel]':sliders,'[data-mute]':buttons,'.sound-menu':menus})[q]};
const store=new Map();
global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const close=setupSound(AUDIO);
sliders[2].value='.23';sliders[2].input();
sliders[5].value='.74';sliders[5].input();
assert.equal(sliders[0].value,.23);
assert.equal(sliders[1].value,.74);
assert.equal(AUDIO.bossbgm.volume,.23);
assert.equal(AUDIO.explosion.volume,.74);
buttons[0].click();
assert(Object.values(AUDIO).every(t=>t.muted));
assert.equal(buttons[1]['aria-pressed'],'true');
close();
assert(!menus[0].open);
AUDIO.bgm.volume=1;
setupSound(AUDIO);
assert.equal(AUDIO.bgm.volume,.23);
assert.equal(AUDIO.bgm.muted,true);
buttons[1].click();
assert(Object.values(AUDIO).every(t=>!t.muted));
console.log('Combat sprites, visibility, aid density and audio controls OK');
