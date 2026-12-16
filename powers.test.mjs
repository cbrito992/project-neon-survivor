import assert from 'node:assert/strict';
import {playfield,fitCanvas} from './js/viewport.js';
import {range,metric,upgradeText} from './js/powers.js';
import {XPGem} from './js/xp.js';

global.Audio=class {};
global.window={addEventListener(){}};
const {POWER_UPS,CONFIG}=await import('./js/config.js');
const {Player}=await import('./js/player.js');
const {Enemy}=await import('./js/enemy.js');

for(const [width,height] of [[390,844],[844,390],[1920,1080],[2560,1080],[1024,768],[3840,1080]]) {
    const field=playfield(width,height);
    assert(Math.abs(field.width/field.height-width/height)<.003);
    assert(Math.max(field.width,field.height)<=1920);
    const canvas={clientWidth:width,clientHeight:height,getContext:()=>({})};
    assert(fitCanvas(canvas,CONFIG));
    assert(!fitCanvas(canvas,CONFIG));
    const enemy=new Enemy(0,0,'square','fast');
    const player={x:0,y:0};
    assert(!enemy.inView(player));
    for(let i=0;i<30;i++) enemy.update(0,0);
    assert(enemy.inView(player));
}
const player=new Player('triangle');
assert.equal(range(player),68);
assert.equal(new XPGem(67,0).advance(player,1),true);
assert.equal(new XPGem(69,0).advance(player,1),false);
for(const card of POWER_UPS) {
    const before=metric(card.id,player), initial=JSON.stringify(player);
    const text=upgradeText(card,player,key=>key);
    assert.equal(JSON.stringify(player),initial);
    card.effect(player);
    player.ranks[card.id]=1;
    const after=metric(card.id,player);
    assert.notEqual(before,after);
    assert(text.includes(before+' → '+after));
    assert(!text.includes('undefined'));
}
assert.equal(player.shield,120);
assert.equal(range(player),98);
const gem=new XPGem(-95,0);
assert(!gem.advance(player,1));
assert(gem.pulling && gem.x>-95);
let collected=false;
for(let i=0;i<36 && !collected;i++) {
    player.x+=12;
    collected=gem.advance(player,1);
}
assert(collected);
console.log('OK · 6 aspect ratios, enemy entry, 12 power previews and magnetic pickup');
