import assert from 'node:assert/strict';
import {gear,stages,promote,invoke,tier,repair,xpCost} from './js/relics.js';
import {ritual,eyelid,bosses} from './js/living.js';
import {dps,draft} from './js/balance.js';
import {Projectile,impact,touches} from './js/projectile.js';
global.Audio=class{};
global.window={addEventListener(){}};
const {Player}=await import('./js/player.js');
const {POWER_UPS}=await import('./js/config.js');
const {Enemy}=await import('./js/enemy.js');
const p=new Player('square');
for(let i=0;i<4;i++)POWER_UPS.find(c=>c.id==='nano_repair').effect(p);
p.takeDamage(24);
const shield=p.shield;
p.clock=299;repair(p,1);assert.equal(p.shield,shield);
p.clock=360;repair(p,60);assert.equal(p.shield,shield+1.6);
POWER_UPS.find(c=>c.id==='energy_matrix').effect(p);
assert.equal(p.shield,shield+21.6);
assert.equal(eyelid(100,false),0);
assert.equal(eyelid(100,true),1);
for(const shape of ['triangle','square','circle']){
    const pilot=new Player(shape),unlocks=[];
    let cards=0,xp=0;
    assert(!invoke(pilot,0,[],[]));
    while(pilot.level<99){
        xp+=xpCost(pilot.level);
        const event=promote(pilot);
        if(event==='card'){
            const picks=draft(POWER_UPS,pilot.ranks,pilot.level);
            assert.equal(picks.length,3);
            const choice=picks[0];
            choice.effect(pilot);
            pilot.ranks[choice.id]=(pilot.ranks[choice.id]||0)+1;
            cards++;
        }
        if(event==='class'){
            unlocks.push(pilot.level);
            assert.equal(tier(pilot),unlocks.length);
            const i=tier(pilot)-1;
            const target={x:30,y:0,size:25,hp:300,maxHp:300,inView:()=>true};
            assert(invoke(pilot,i,[target],[]));
            assert(!invoke(pilot,i,[target],[]));
            assert(target.hp<300||pilot.guardUntil>0);
        }
    }
    assert.deepEqual(unlocks,stages);
    assert.equal(cards,25);
    assert.equal(xpCost(99),Infinity);
    promote(pilot);assert.equal(pilot.level,99);
    console.log(shape,xp,'XP');
}
for(const shape of Object.keys(bosses)){
    const e=new Enemy(0,0,shape,'tank'),pilot=new Player('circle'),shots=[];
    Object.assign(e,{x:100,y:0,cooldown:0,isBoss:true,gaze:Math.PI});
    ritual(e,pilot,1,shots,Projectile);
    assert.equal(e.ritual,65);
    for(let i=0;i<65;i++)ritual(e,pilot,1,shots,Projectile);
    if(shape==='triangle')assert.equal(e.dash,34);
    else if(shape==='circle')assert.equal(shots.length,15);
    else assert(pilot.shield<100);
}
for(const [weapon,g] of gear.entries()){
    const s={...p.stats,weapon};
    assert(dps(s)<30&&dps(s)>15);
    assert(dps({...s,projCount:2})>dps(s));
    const a={x:23,y:0,size:12,hp:20},b={...a,x:42};
    const shot=new Projectile(0,0,50,0,g.color,10);
    shot.kind=g.id;shot.update(5);assert(touches(shot,a));
    impact(shot,a,[a,b]);
    if(g.id==='hammer')assert.equal(b.hp,16);
    assert.equal(shot.active,['moon','lance','prism'].includes(g.id));
}
console.log('OK · regen, 99 levels, 9 skills, 4 boss rituals, 6 relics');
