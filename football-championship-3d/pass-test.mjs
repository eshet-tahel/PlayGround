import assert from 'node:assert/strict';import {Match} from './web/engine.mjs';
function setup(x,z,vx,vz,defender=false){
 const m=new Match();m.start();for(const p of m.players){if(p.i===0)continue;p.x=p.team===0?-42:42;p.z=p.team===0?30:-30;p.vx=p.vz=0;}
 const source=m.players[9],target=m.players[7];source.x=-12;source.z=0;source.angle=Math.PI/2;target.x=x;target.z=z;target.vx=vx;target.vz=vz;
 m.setOwner(source);m.humanInput={x:1,z:0,sprint:false};
 if(defender){const foe=m.players[17];foe.x=(source.x+x)/2;foe.z=z/2;foe.vx=0;foe.vz=0;}
 return {m,target};
}
function run({x,z,vx,vz,through,held}){
 const {m,target}=setup(x,z,vx,vz);assert(m.action(through?'through':'pass'));assert.equal(m.ball.pass.receiver,target.id);const end=m.ball.pass.expires;
 assert.notEqual(m.ball.pass.x,target.x);assert.equal(m.active,target.id);
 for(let i=0;i<360&&m.simTime<end&&m.ball.owner===null;i++)m.tick(1/120,{x:held?1:0,z:held?1:0,sprint:held});
 assert.equal(m.ball.owner,target.id,'desired running recipient must control the ball');
 assert.equal(m.ball.pass,null);assert.equal(m.active,target.id);
}
for(let i=0;i<30;i++){run({x:-2+i%5*2,z:(i%3-1)*3,vx:4.5,vz:i%2?2.2:-2.2,through:i%2===0,held:i%3===0});}
for(let i=0;i<10;i++){run({x:15,z:i%2?5:-5,vx:6,vz:i%2?-3:3,through:i%2===0,held:true});}
let interceptions=0;for(let i=0;i<15;i++){const {m,target}=setup(0,0,0,0,true);m.action('pass');for(let j=0;j<180&&m.ball.owner===null;j++)m.tick(1/120);if(m.owned?.team===1)interceptions++;}
assert(interceptions>0,'passes must remain interceptable by opposing players');
console.log('PASS: 40 running target passes received, including long through passes and held joystick; '+interceptions+'/15 blocked passes intercepted');
