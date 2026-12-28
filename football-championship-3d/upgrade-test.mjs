import assert from 'node:assert/strict';
import {Match,TEAMS} from './web/engine.mjs';
import {snapshot,applySnapshot,animateGuest,predictLocal} from './web/net.mjs';
import {playerMesh,staticStadium} from './web/render.mjs';
let m=new Match({practice:true,penalty:true,difficulty:1});m.start();assert.equal(m.focus.x,41.5);
let count=0;for(let i=0;i<5;i++){
 assert.equal(m.state,'playing');m.setAim(i%2?2.8:-2.8,.7+i*.2);assert(m.action('shot',.85));
 for(let j=0;j<900&&m.state!=='finished'&&!(m.state==='playing'&&m.owned?.id===9);j++)m.tick(1/90);
 assert.equal(m.shots[0],i+1);count++;
}
assert.equal(count,5);assert.equal(m.state,'finished');assert(m.score[0]>=0&&m.score[0]<=5);
let err=0,success=0;for(let z of [-3.0,-1.5,0,1.5,3])for(let y of [.6,1.15,1.9]){
 const n=new Match({practice:true,penalty:true});n.start();
 n.setAim(z,y);n.players[11].x=-30;n.players[11].z=29;
 const p=n.focus;assert(n.shootPenalty(p,.8));const b=n.ball;const gx=52.75;const dt=1/180;let px=b.x,py=b.y,pz=b.z,vx=b.vx,vy=b.vy,vz=b.vz;
 for(let i=0;i<300;i++){const old=[px,py,pz];px+=vx*dt;py+=vy*dt;pz+=vz*dt;vy-=9.8*dt;const damp=Math.exp(-dt*.075);vx*=damp;vz*=damp;if(px>=gx){const t=(gx-old[0])/(px-old[0]);let yy=old[1]+t*(py-old[1]),zz=old[2]+t*(pz-old[2]);err=Math.max(err,Math.abs(zz-z),Math.abs(yy-y));success++;break;}}
}
assert.equal(success,15);assert(err<.13,'target deviation '+err);
const host=new Match({online:true});host.start();const guest=new Match({online:true});applySnapshot(guest,snapshot(host,0),true);
const base=guest.players[guest.active].x;for(let i=0;i<12;i++)animateGuest(guest,1/60,.2,{x:-1,z:.1,sprint:true});assert(guest.players[guest.active].x<base-.2);assert(guest.players[guest.active].x>=base-1.851);
const detailed=playerMesh(host.players[9],TEAMS[0],true,true,undefined,2),far=playerMesh(host.players[9],TEAMS[0],false,false,undefined,-1);assert(far.length<detailed.length*.65);assert([...far].every(Number.isFinite));assert(staticStadium('classic').length>0);
console.log({penaltyAttempts:count,goalTargetSamples:success,maxDeviationMeters:err,guestPredictedMovement:base-guest.players[guest.active].x,farMeshReduction:1-far.length/detailed.length});
