import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';
import {damage,absorb,interval,draft} from './js/balance.js';
global.Audio=class {};
const {POWER_UPS}=await import('./js/config.js');
const ship={hp:100,shield:2,stats:{armor:2}};
absorb(ship,12);
assert.equal(ship.hp,92);
assert.equal(ship.shield,0);
assert.equal(interval({haste:1,cooldownRed:.5}),200);
assert.equal(damage({damageMult:1,projCount:1,critDmg:1.5},true),22.5);
for(let i=0;i<100;i++){
    const picks=draft(POWER_UPS,{nano_repair:4},3);
    assert.equal(new Set(picks).size,3);
    assert(!picks.some(c=>c.id==='nano_repair'||c.rarity==='legendary'));
}
const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'18952',DB_PATH:':memory:'},stdio:'inherit'});
const url='http://127.0.0.1:18952/api/';
const send=body=>fetch(url+'arena',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json());
try{
    await wait(500);
    const a=await send({join:true,name:'Nova',shape:'triangle'});
    const alone=await send({...a,hp:9000,seconds:99999});
    assert.equal(alone.players.length,1);
    assert.equal(alone.players[0].hp,100);
    assert(alone.mobs.length>0);
    const b=await send({join:true,name:'Vega',shape:'circle'});
    const together=await send(b);
    assert.equal(together.players.length,2);
    assert.equal(together.tick>=alone.tick,true);
    assert.equal(together.players[0].id,a.id);
    const next=await send({...a,dx:1});
    await wait(1200);
    const moved=await send(a);
    assert(moved.players[0].x>next.players[0].x);
    await send({...a,leave:true});
    const survivor=await send(b);
    assert.equal(survivor.players.length,1);
    assert(!survivor.result);
    await send({...b,leave:true});
    const board=await fetch(url+'ranking').then(r=>r.json());
    assert.equal(board.length,2);
    assert(board.every(p=>p.seconds>0 && p.seconds<18));
    console.log('OK',board);
}finally{proc.kill();}
