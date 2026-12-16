import assert from 'node:assert/strict';
import {firstContact,Projectile,impact} from './js/projectile.js';
import {GridWorld} from './js/grid-world.js';
import {unlock,mix,cue} from './js/sfx.js';
import {readFileSync} from 'node:fs';
global.Audio=class {};
global.Image=class{addEventListener(){}};
const {confluence,separate}=await import('./js/confluence.js');
const {Enemy}=await import('./js/enemy.js');
const pilot={x:0,y:0};
const make=(x,y)=>Object.assign(new Enemy(0,0,'circle'),{x,y});
const cluster=()=>[make(0,0),make(40,0),make(-40,0),make(0,40)];
for(const interrupt of ['death','distance','remove']){
    const group=cluster();
    confluence(group,pilot,1);
    assert.equal(group[0].links.length,3);
    if(interrupt==='death')group[1].hp=0;
    if(interrupt==='distance')group[2].x=500;
    if(interrupt==='remove')group.shift();
    assert(!confluence(group,pilot,144));
    assert(group.every(e=>!e.bound&&!e.links));
}
const group=cluster();
for(let i=1;i<=60;i++){
    confluence(group,pilot,1);
    assert(!confluence(group,pilot,143));
    const e=confluence(group,pilot,1);
    assert.equal(group.length,1);
    assert.equal(e.mass,i*3+1);
    assert.equal(e.generation,i);
    assert(e.size<=115);
    e.y=0;
    group.push(make(e.x+80,e.y),make(e.x-80,e.y),make(e.x,e.y+80));
}
const crowd=Array.from({length:45},()=>make(0,0));
for(let i=0;i<150;i++)separate(crowd);
for(const e of crowd)for(const f of crowd)if(e!==f)assert(Math.hypot(e.x-f.x,e.y-f.y)>28);
const a=make(26,0),b=make(48,0);
for(const targets of [[a,b],[b,a]]){
    const s=new Projectile(0,0,100,0,'white',15);
    s.kind='prism';s.update(8);
    assert.equal(firstContact(s,targets),a);
    assert.equal(s.x,2);
    impact(s,a,targets);assert(!s.active);
}
const map=new GridWorld();
for(let i=1;i<=9;i++){
    const old=map.sectorPath;map.changeSector(i);
    assert.notEqual(old,map.sectorPath);
    assert.equal(readFileSync(map.sectorPath).toString('ascii',8,12),'WEBP');
}
let voices=0;
const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}};
global.AudioContext=class{
    currentTime=1;state='running';
    createGain(){return {connect(){},gain:{...param}}}
    createOscillator(){return {frequency:param,start(){voices++},connect(){},stop(){}}}
};
unlock();mix({effects:.5});
for(const id of ['lance','twin','hammer','moon','prism','thorn'])cue(id);
assert.equal(voices,6);
cue('thorn');mix({effects:1,muted:true});cue('merge');assert.equal(voices,6);
console.log('OK · 60 generations, interruptions, crowd separation, hit order, sectors and audio routing');
