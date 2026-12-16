import assert from 'node:assert/strict';
import {GridWorld} from './js/grid-world.js';

const grid = new GridWorld('pt');
const p={x:0,y:0,shield:100,shieldMax:100,hp:100,hpMax:100};
function atOrigin(type) {
    const f={type,x:0,y:0,active:true,charge:0,burst:0};
    grid.features=[f];
    return f;
}

const shrine=atOrigin('shrine');
grid.update(p,[],120);
assert(shrine.active && !shrine.charge);
p.shield=10;
p.hp=25;
grid.update(p,[],89);
assert.equal(shrine.charge,89);
p.x=63;
grid.update(p,[]);
assert.equal(shrine.charge,0);
p.x=62;
for(let i=0;i<45;i++) grid.update(p,[],2);
assert.equal(p.shield,55);
assert.equal(p.hp,40);
assert(!shrine.active);
atOrigin('relic');
assert.equal(grid.update(p,[]).xp,5);
assert.equal(grid.update(p,[]).xp,0);
const crystal=atOrigin('crystal');
const distant={x:341,y:0,hp:100};
grid.update(p,[distant]);
assert(crystal.active);
const enemy={x:100,y:0,hp:200};
grid.update(p,[enemy,distant]);
assert.equal(enemy.hp,56);
assert.equal(distant.hp,100);
assert(!crystal.active && crystal.burst>0);
grid.update(p,[enemy],24);
assert.equal(enemy.hp,56);
assert.equal(crystal.burst,0);
atOrigin('corruption');
p.x=146;
grid.update(p,[],60);
assert.equal(p.shield,55);
p.x=144;
grid.update(p,[],60);
assert.equal(p.shield,53.5);
console.log('Grid OK');
