import assert from 'node:assert/strict';import {Match} from './web/engine.mjs';
let m=new Match({duration:120});m.start();assert.equal(m.players.length,22);assert.equal(m.owned.team,0);let x=m.focus.x;for(let i=0;i<60;i++)m.tick(1/60,{x:1,z:0,sprint:true});assert.ok(m.focus.x>x+5);assert.ok(m.focus.stamina<1);assert.ok(m.action('pass'));assert.equal(m.passes[0],1);assert.equal(m.ball.owner,null);let now=m.elapsed;assert(m.pause());m.tick(.05,{x:1,z:1});assert.equal(m.elapsed,now);assert(m.resume());
m=new Match();m.start();let p=m.players[9];p.x=47;p.z=2.5;p.angle=Math.PI/2;m.setOwner(p);m.players[11].z=-3;m.humanInput.z=0.8;assert(m.action('shot',.65));for(let i=0;i<90&&m.score[0]===0;i++)m.tick(1/60);assert.equal(m.score[0],1);assert.equal(m.state,'stoppage');for(let i=0;i<150;i++)m.tick(1/60);assert.equal(m.state,'playing');
m=new Match({duration:120});m.start();m.elapsed=59.99;m.tick(.05);assert.equal(m.state,'halftime');assert(m.resume());assert.equal(m.dir(0),-1);m.elapsed=59.99;m.tick(.05);assert.equal(m.state,'finished');
m=new Match();m.start();m.ball.owner=null;m.ball.x=0;m.ball.z=33.98;m.ball.vz=25;m.ball.y=.3;m.ball.lock=1;m.tick(.05);assert.equal(m.state,'stoppage');assert.equal(m.restart.team,1);
m=new Match();m.start();let enemy=m.players[20];enemy.x=m.focus.x+.8;enemy.z=m.focus.z;m.setOwner(enemy);assert(m.action('shot'));assert.equal(m.owned.team,0);
m=new Match({practice:true});m.start();assert.ok(m.settings.practice);assert.equal(m.focus.x,31);for(let i=0;i<3600;i++){m.tick(1/60);assert.ok(Number.isFinite(m.ball.x)&&Number.isFinite(m.ball.y)&&Number.isFinite(m.ball.z));}
assert.equal(m.clock,0);
console.log('PASS: movement, stamina, passing, pause/resume, goal, restart, halftime, fulltime, out, tackle, practice and finite physics');
