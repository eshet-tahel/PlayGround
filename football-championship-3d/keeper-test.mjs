import assert from 'node:assert/strict';import {Match} from './web/engine.mjs';
const before=new Match({practice:true,difficulty:1});before.start();const tk=before.players[11];const z0=tk.z;
for(let i=0;i<88;i++)before.tick(1/60,{x:0,z:1,sprint:false});assert.ok(Math.abs(tk.z-z0)>1.0,'keeper moves before a shot');
let goals=0,saves=0,outs=0,dives=0,maxTravel=0;
for(let i=0;i<60;i++){
 const m=new Match({practice:true,difficulty:i%3});m.start();const p=m.players[9],gk=m.players[11];p.x=31+(i%4)*4;p.z=(i%5-2)*2.2;m.setOwner(p);const start=gk.z;
 m.humanInput.z=i%2?1:-1;assert(m.action('shot',.30+(i%6)*.11));
 let moved=0,dove=false;
 for(let j=0;j<180&&m.state==='playing';j++){m.tick(1/120);moved=Math.max(moved,Math.abs(gk.z-start));if(gk.dive>.10)dove=true;}
 maxTravel=Math.max(maxTravel,moved);if(dove)dives++;if(m.score[0])goals++;else if(m.lastEvent?.title.includes('הצלה'))saves++;else outs++;
}
console.log({goals,saves,outs,dives,maxTravel});
assert(goals>0,'goals should remain possible');assert(saves>0,'keeper must actually save some strikes');assert(dives>0,'keeper should visibly dive');assert(maxTravel>0.9,'keeper should move laterally');
