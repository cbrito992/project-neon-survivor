import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
global.Audio=class {};
const {Enemy}=await import('./js/enemy.js');
const {priority,scan}=await import('./js/scanner.js');
const {SPRITES}=await import('./js/assets.js');
const {GridWorld}=await import('./js/grid-world.js');
const p={x:0,y:0,hp:70,hpMax:100,shield:50,shieldMax:100};
function spawn(type) {
    const e=new Enemy(0,0,'triangle',type);
    Object.assign(e,{x:180,y:0,cooldown:0});
    return e;
}
const claw=spawn('normal');
claw.update(0,0);
assert(claw.x<180 && Math.abs(claw.y)>0);
const dart=spawn('fast');
dart.update(0,0);
assert(dart.warning>0);
claw.x=15;
assert.equal(priority([claw,dart],p),dart);
dart.update(0,150,dart.warning);
assert(dart.dash>0);
dart.update(0,150,10);
assert(Math.abs(dart.y)<.01 && dart.x<80);
const tank=spawn('tank');
tank.update(0,0,30);
assert(tank.guard>0);
tank.update(0,0,105);
assert.equal(tank.guard,0);
for(const type of ['ranged','elite']){
    const shots=[],e=spawn(type);
    e.update(0,0,1,shots);
    assert.equal(shots.length,0);
    e.update(0,120,e.warning,shots);
    assert.equal(shots.length,type==='elite'?8:1);
    assert(Math.abs(shots[0].vy)<.001);
    e.x=900;e.cooldown=0;
    e.update(0,0,1,shots);
    assert.equal(e.warning,0);
}
const fields={};
global.document={getElementById:id=>fields[id]??={style:{},dataset:{}}};
const grid=new GridWorld();
grid.features=[{x:0,y:0,type:'shrine',charge:0,active:true}];
grid.update(p,[],45);
scan([dart],grid,p,{saw:60},'pt');
assert.equal(fields.siteIcon.src,SPRITES.sites.shrine);
assert.equal(fields.siteState.textContent,'50%');
assert.equal(fields.threatIcon.src,dart.sprite);
assert.equal(fields.buffs.textContent,'Serra 1 s');
for(const path of [...Object.values(SPRITES.sites),SPRITES.sky]) {
    assert.equal(readFileSync(path).toString('ascii',1,4),'PNG');
}
console.log('Enemy abilities, warnings, HUD and scenery OK');
