import {dribble} from './engine.mjs';
export const EMPTY_INPUT={x:0,z:0,sprint:false};
const round=v=>Math.round(v*1000)/1000;
const keys=['x','z','vx','vz','angle','phase','stamina','act','dive','diveDir'];
export function snapshot(m,ack){
 return {state:m.state,half:m.half,elapsed:round(m.elapsed),simTime:round(m.simTime),score:m.score.slice(),shots:m.shots.slice(),passes:m.passes.slice(),possession:m.possession.map(round),active:m.active,activeAway:m.activeAway,ball:{...m.ball,x:round(m.ball.x),y:round(m.ball.y),z:round(m.ball.z),vx:round(m.ball.vx),vy:round(m.ball.vy),vz:round(m.ball.vz)},players:m.players.map(p=>keys.map(k=>round(p[k]||0))),lastEvent:m.lastEvent,ack};
}
const num=v=>typeof v==='number'&&Number.isFinite(v);
const pair=a=>Array.isArray(a)&&a.length===2&&a.every(v=>num(v)&&v>=0);
export function validSnapshot(s){
 return !!s&&['playing','stoppage','paused','halftime','finished'].includes(s.state)&&[1,2].includes(s.half)&&num(s.elapsed)&&num(s.simTime)&&pair(s.score)&&pair(s.shots)&&pair(s.passes)&&pair(s.possession)&&Array.isArray(s.players)&&s.players.length===22&&s.players.every(p=>Array.isArray(p)&&p.length===keys.length&&p.every(num))&&Number.isInteger(s.activeAway)&&s.activeAway>=11&&s.activeAway<22&&s.ball&&['x','y','z','vx','vy','vz'].every(k=>num(s.ball[k]))&&(s.ball.owner===null||Number.isInteger(s.ball.owner)&&s.ball.owner>=0&&s.ball.owner<22)&&(s.ball.pass==null||[0,1].includes(s.ball.pass.team))&&(!s.lastEvent||num(s.lastEvent.id)&&typeof s.lastEvent.title==='string'&&typeof s.lastEvent.detail==='string'&&typeof s.lastEvent.sound==='string')&&Number.isSafeInteger(s.ack)&&s.ack>=0;
}
export function applySnapshot(m,s,snap=false){
 if(!validSnapshot(s))return false;
 const jump=snap||m.half!==s.half||m.state==='idle'||(m.state==='stoppage'&&s.state==='playing');
 m.state=s.state;m.half=s.half;m.elapsed=s.elapsed;m.simTime=s.simTime;m.score=s.score;m.shots=s.shots;m.passes=s.passes;m.possession=s.possession;m.active=s.activeAway;m.activeAway=s.activeAway;m.lastEvent=s.lastEvent;
 m.netTarget=s;if(jump)m.predicted=null;
 for(let i=0;i<22;i++){const p=m.players[i],row=s.players[i];for(let j=0;j<keys.length;j++){const k=keys[j];if(jump||k!=='x'&&k!=='z'&&k!=='angle')p[k]=row[j];}}
 const old=m.ball; m.ball={...s.ball,x:jump?s.ball.x:old.x,z:jump?s.ball.z:old.z,y:jump?s.ball.y:old.y};
 return true;
}
export function predictLocal(p,row,control,dt,age,ownsBall=false){
 const c=cleanInput(control),mag=Math.hypot(c.x,c.z),speed=(c.sprint&&p.stamina>.09?10.7:7.6)*(ownsBall?.91:1);
 const lead=Math.max(0,Math.min(.22,age));
 // Input anticipation is visual only. Authoritative goal, tackle and ball ownership remain on the host.
 const vx=c.x*speed,vz=c.z*speed,tx=row[0]+vx*lead,tz=row[1]+vz*lead;
 const maxOffset=1.85,f=1-Math.exp(-dt*14);
 const bound=(v,t)=>Math.max(t-maxOffset,Math.min(t+maxOffset,v));
 p.x=bound(p.x+(tx-p.x)*f+vx*dt*.48,row[0]);p.z=bound(p.z+(tz-p.z)*f+vz*dt*.48,row[1]);
 p.x=Math.max(-51.6,Math.min(51.6,p.x));p.z=Math.max(-33.1,Math.min(33.1,p.z));
 if(mag>.04){const a=Math.atan2(c.x,c.z);p.angle+=Math.atan2(Math.sin(a-p.angle),Math.cos(a-p.angle))*Math.min(1,dt*14);}
 p.vx+= (vx-p.vx)*Math.min(1,dt*15);p.vz+=(vz-p.vz)*Math.min(1,dt*15);
}
export function animateGuest(m,dt,age=0,control=null){
 const s=m.netTarget;if(!s)return;
 const lag=Math.min(.11,m.transportLag||0);
 const f=1-Math.exp(-dt*(m.jitter>.05?14:20)),lead=s.state==='playing'?Math.min(.24,Math.max(0,age+lag)):0;
 for(let i=0;i<22;i++){const p=m.players[i],row=s.players[i];if(i===m.active&&s.state==='playing'&&control&&age<1.2&&s.ball.pass?.receiver!==i&&!(p.i!==0&&row[8]>0)){predictLocal(p,row,control,dt,age+lag,s.ball.owner===i);}else{p.x+=(row[0]+row[2]*lead-p.x)*f;p.z+=(row[1]+row[3]*lead-p.z)*f;const da=Math.atan2(Math.sin(row[4]-p.angle),Math.cos(row[4]-p.angle));p.angle+=da*f;}p.phase+=dt*(3+Math.hypot(p.vx,p.vz)*1.5);p.act=Math.max(0,p.act-dt);p.dive=Math.max(0,p.dive-dt);}
 if(s.ball.owner!=null&&s.state==='playing'&&age<.65){
  dribble(m.players[s.ball.owner],m.ball);return;
 }
 m.ball.x+=(s.ball.x+s.ball.vx*lead-m.ball.x)*f;m.ball.z+=(s.ball.z+s.ball.vz*lead-m.ball.z)*f;m.ball.y+=(Math.max(.22,s.ball.y+s.ball.vy*lead-4.9*lead*lead)-m.ball.y)*f;
}
export function cleanInput(v){let x=Number(v?.x)||0,z=Number(v?.z)||0;if(!Number.isFinite(x)||!Number.isFinite(z))return EMPTY_INPUT;const len=Math.max(1,Math.hypot(x,z));return {x:x/len,z:z/len,sprint:v?.sprint===true};}
export function applyRemoteActions(m,queue,ack){
 if(!Array.isArray(queue))return ack;
 for(const a of queue.slice(0,32)){
  if(!Number.isSafeInteger(a?.id)||a.id<=ack||a.id>ack+32)continue;
  if(a.type==='pause'){if(m.state==='playing'||m.state==='stoppage')m.pause();}
  else if(a.type==='resume'){m.resume();}
  else if(['switch','pass','through','shot','slide'].includes(a.type)){
   const current=m.awayInput;
   if(a.aim)m.awayInput=cleanInput(a.aim);
   m.action(a.type,Math.max(.18,Math.min(.96,Number(a.power)||.65)),1);m.awayInput=current;
  }
  ack=a.id;
 }
 return ack;
}
export async function roomRequest(action,body,signal){
 const r=await fetch('/api/rooms/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal,cache:'no-store'});
 let result;try{result=await r.json()}catch{throw Object.assign(new Error('שירות הענן לא זמין כרגע'),{status:r.status});}
 if(!r.ok)throw Object.assign(new Error(result.error||'שגיאת חיבור'),{status:r.status});return result;
}
export class RoomLink{
 constructor(room,callbacks){Object.assign(this,room);this.cb=callbacks;this.seq=0;this.lastSeq=-1;this.closed=false;this.failures=0;this.controller=null;this.timeout=null;this.lastOK=performance.now();this.lastStart=0;this.nudged=false;}
 start(){this.exchange();}
 nudge(){if(this.closed)return;if(this.controller){this.nudged=true;return;}clearTimeout(this.timeout);this.timeout=setTimeout(()=>this.exchange(),Math.max(0,165-(performance.now()-this.lastStart)));}
 async exchange(){
  if(this.closed)return;
  const begin=performance.now();this.lastStart=begin;this.nudged=false;this.controller=new AbortController();const cancel=setTimeout(()=>this.controller?.abort(),2800);
  try{
   const packet=this.cb.packet();if(packet)packet.seq=++this.seq;
   const r=await roomRequest('exchange',{code:this.code,key:this.key,packet},this.controller.signal);
   if(this.closed)return;
   this.failures=0;this.lastOK=performance.now();
   const fresh=r.packet&&r.packet.seq>this.lastSeq;
   if(fresh){this.lastSeq=r.packet.seq;const rtt=(this.lastOK-begin)/1000;
    this.jitter=.8*(this.jitter||0)+.2*Math.abs(rtt-(this.rtt??rtt));
    this.rtt=.75*(this.rtt??rtt)+.25*rtt;
    this.cb.receive(r.packet,Math.max(0,r.peerAge||0)/1000+this.rtt/2,this.jitter);}
   this.cb.status(r,Math.round(performance.now()-begin));
  }catch(e){
   if(this.closed)return;
   if([403,410,404].includes(e.status)){this.cb.end(e.message);return;}
   this.failures++;this.cb.failure(e);
  }finally{clearTimeout(cancel);this.controller=null;}
  if(!this.closed){const delay=this.nudged&&!this.failures?Math.max(0,165-(performance.now()-begin)):this.cb.active()?(this.failures?Math.min(1800,250*2**Math.min(3,this.failures-1)):Math.max(24,185-(performance.now()-begin))):800;this.timeout=setTimeout(()=>this.exchange(),delay);}
 }
 close(notify=true){if(this.closed)return;this.closed=true;clearTimeout(this.timeout);this.controller?.abort();if(notify)fetch('/api/rooms/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:this.code,key:this.key}),keepalive:true}).catch(()=>{});}
}
