import assert from 'node:assert/strict';
import {Match,dribble} from './web/engine.mjs';
import {snapshot,applySnapshot,applyRemoteActions,animateGuest} from './web/net.mjs';
import {loadBallSkin,loadKitSkin} from './web/rewards.mjs';
const old={getItem:k=>['footballBallReward.v1','footballKitReward.v1'].includes(k)?'gold':null};
assert.equal(loadBallSkin(old),'gold');assert.equal(loadKitSkin(old),'gold');
const host=new Match({online:true}),guest=new Match({online:true});
host.start();const p=host.players[9];
let ticks=0;
while(p.vx<.9*7.6*.91&&ticks<90){host.tick(1/90,{x:1,z:0});ticks++;}
assert(ticks<=13);
const distance=v=>{const b={};dribble({...p,vx:v,angle:Math.PI/2,phase:0},b);return b.x-p.x;};
assert(distance(9.7)>distance(6)+.15);
host.setOwner(host.players[20]);host.awayInput={x:0,z:1};
const action={id:1,type:'shot',power:.8,aim:{x:0,z:-1}};
const ack=applyRemoteActions(host,[action],0);
assert(host.ball.vz<0);assert.equal(host.awayInput.z,1);
assert(applySnapshot(guest,snapshot(host,ack),true));
host.goal(1);
// Lose stoppage packets, resume after kickoff, then replay the same action.
for(let i=0;i<210;i++)host.tick(1/90);
assert.equal(host.state,'playing');
for(let i=0;i<2;i++){
 assert.equal(applyRemoteActions(host,[action],ack),1);
 assert(applySnapshot(guest,snapshot(host,ack),true));
 animateGuest(guest,.016,.1,{x:1,z:0});
 assert.deepEqual(guest.score,[0,1]);assert.equal(guest.shots[1],1);
 assert.equal(guest.active,host.activeAway);assert.equal(guest.dir(1),-1);
}
console.log('PASS legacy gold, sprint touch, release aim, lost goal packets, duplicate retry, sides. Time to 90% speed:',ticks*1000/90,'ms');
