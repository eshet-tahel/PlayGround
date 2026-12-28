import assert from 'node:assert/strict';import {Game,ground,gear} from './web/engine.mjs';
let g=new Game(42);assert.equal(g.bots.length,19);assert.equal(g.state,'drop');
g.drop();assert.equal(g.state,'play');g.player.x=0;g.player.z=5;g.player.y=ground(0,5);g.yaw=Math.PI;let x=g.player.x;g.update(.05,{x:1});assert.ok(g.player.x>x,'right input moves right');let y=g.player.y;g.update(.05,{jump:true});assert.ok(g.player.y>y,'jump lifts player');
g=new Game(15);g.drop();g.player.x=0;g.player.z=2;g.player.y=ground(0,2);g.yaw=0;g.world.obstacles=[];let b=g.bots[0];b.x=0;b.z=9;b.y=ground(0,9);g.bots.slice(1).forEach(t=>{t.x=45;t.z=60});let shield=b.shield,hp=b.hp;g.shot();assert.ok(b.shield<shield||b.hp<hp);assert.equal(g.player.mag,17);g.player.mag=0;g.reload();for(let i=0;i<31;i++)g.update(.05);assert.ok(g.player.mag>0);
g=new Game(1);g.drop();g.player.x=0;g.player.z=0;g.player.y=ground(0,0);g.world.obstacles=[];let w=g.player.wood;assert.ok(g.build('wall'));assert.equal(g.player.wood,w-15);g.yaw=Math.PI/2;assert.ok(g.build('ramp'));assert.equal(g.structures.length,2);g.player.x=8;g.player.z=8;g.loot=[{type:'chest',x:8,z:8}];g.player.y=ground(8,8);g.pickup();assert.ok(g.player.owned.includes('rapid'));assert.equal(g.loot.length,0);
g=new Game(5);g.drop();g.player.x=100;g.player.z=0;g.time=70;g.update(.05);assert.ok(g.storm<101);assert.ok(g.warning);assert.ok(g.player.shield<50);
g=new Game(6);g.drop();g.bots.forEach(b=>g.hurt(b,1000,g.player));assert.equal(g.state,'win');assert.equal(g.tags,19);g=new Game(7);g.drop();g.hurt(g.player,1000,null);assert.equal(g.state,'lose');console.log('PASS: spawn, movement, jump, energy hits, reload, wall and ramp, chest, storm, win/loss.');
g=new Game(8,1,'easy');g.drop();g.world.obstacles=[]
Object.assign(g.player,{x:0,z:0,y:ground(0,0)})
g.yaw=0
assert.ok(g.build('wall'))
assert.equal(g.build('ramp'),false)
assert.equal(g.player.wood,65)
assert.equal(g.clear(g.player,{x:0,z:8,y:ground(0,8)}),false)
g.yaw=Math.PI;g.track(.05);assert.ok(g.boom<4)
g.structures=[];g.pitch=.35;g.yaw=0
b=g.bots[0];Object.assign(b,{x:0,z:18,y:ground(0,18)})
g.bots=[b];g.shot();assert.equal(b.shield,20)
g.pitch=-.085;g.player.cool=0;g.shot();assert.ok(b.shield<20)
for(let seed=0;seed<5;seed++){
 g=new Game(seed);g.drop()
 for(let i=0;i<3200&&g.state==='play';i++)g.update(.05,{z:.15})
 assert.ok(g.bots.every(b=>Number.isFinite(b.y)));assert.ok(g.alive<20)
}
console.log('PASS: placement, cover, camera collision, vertical aim, five simulated battles')
for(const slot of Object.keys(gear)){
 const match=new Game(9);match.drop();match.world.obstacles=[]
 const target=match.bots[0];match.bots=[target]
 Object.assign(match.player,{x:0,z:0,y:ground(0,0),slot,mag:gear[slot].max})
 Object.assign(target,{x:0,z:14,y:ground(0,14)})
 match.yaw=Math.PI;match.shot();assert.equal(target.hp+target.shield,120);assert.equal(match.hitUntil,0)
 match.yaw=0
 for(let i=1;i<=5;i++){
 match.player.cool=0;match.shot()
 assert.equal(target.hp+target.shield,120-i*24)
 assert.equal(target.alive,i<5);assert.equal(match.remaining,5-i)
 }
 assert.equal(match.tags,1)
 console.log(slot,'miss, four hits alive, fifth out')
}
g=new Game(9);g.drop();g.world.obstacles=[];g.loot=[]
b=g.bots[0];g.bots=[b];b.cool=Infinity
for(let unit of [g.player,b]){unit.shield=0;g.hurt(unit,40,null)}
const advance=n=>{for(let i=0;i<n;i++)g.update(.05)}
const checkHP=n=>{for(let u of [g.player,b])assert.ok(Math.abs(u.hp-n)<1e-6,String(u.hp))}
advance(200);checkHP(60);advance(20);checkHP(65)
for(let unit of [g.player,b]){assert.ok(unit.healing);g.hurt(unit,10,null);assert.ok(!unit.healing)}
advance(200);checkHP(55);advance(10);checkHP(57.5);advance(200);checkHP(100)
for(let u of [g.player,b]){
 u.hp=40;u.x=106;g.regenerate(u,.05);assert.equal(u.hp,40)
 u.x=0;u.alive=false;u.hp=0;g.regenerate(u,.05);assert.equal(u.hp,0)
}
console.log('PASS regen delay, rate, reset, cap, storm and elimination for both')
for(const type of ['wall','ramp']){
 const match=new Game(3);match.drop();match.world.obstacles=[];match.buildType=type
 const initial=match.preview().plan
 match.yaw+=1.5;match.player.z-=2
 const {plan,blocked}=match.preview()
 assert.notDeepEqual(initial,plan);assert.equal(blocked,'');assert.equal(match.player.wood,80)
 match.yaw+=.1
 assert.ok(match.build(type,match.shown));assert.deepEqual(match.structures[0],plan)
 assert.equal(match.player.wood,65)
 assert.equal(match.build(type,plan),false);assert.equal(match.player.wood,65)
 match.player.wood=14;match.player.x+=15
 assert.ok(match.preview().blocked);assert.equal(match.build(type,match.shown),false);assert.equal(match.player.wood,14)
}
console.log('PASS: both previews track movement, exact placement, blocked and insufficient resources')
