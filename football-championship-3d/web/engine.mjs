export function dribble(o,ball){
 const speed=Math.hypot(o.vx,o.vz),stride=Math.min(1,speed/7),burst=Math.max(0,Math.min(1,(speed-7)/3));
 const sa=Math.sin(o.angle),ca=Math.cos(o.angle),step=Math.sin(o.phase);
 const turn=Math.min(1,Math.abs(o.vx*ca-o.vz*sa)/5);
 const touch=.69+stride*.07+burst*.23-turn*.16+(.10+.08*burst)*stride*Math.sin(o.phase*2);
 const side=stride*.125*step;
 ball.x=o.x+sa*touch+ca*side;ball.z=o.z+ca*touch-sa*side;
 ball.y=.235+stride*Math.abs(step)*(.035+.035*burst);
}
export const FIELD={x:52.5,z:34,goal:3.66,height:2.44};
export const TEAMS=[
 {name:'עיר הכחולים',short:'עיר',color:'#1689e9',shirt:[.06,.40,.92],shorts:[.91,.96,1],sock:[.08,.38,.82],accent:'#67caff'},
 {name:'האריות האדומים',short:'אריות',color:'#ef494e',shirt:[.88,.055,.09],shorts:[.10,.10,.15],sock:[.86,.12,.14],accent:'#ff837a'},
 {name:'כוכבי הזהב',short:'זהב',color:'#ffc837',shirt:[.99,.71,.08],shorts:[.11,.18,.31],sock:[.97,.75,.14],accent:'#ffea8c'},
 {name:'סערה ירוקה',short:'סערה',color:'#33c296',shirt:[.04,.64,.33],shorts:[.97,.98,.91],sock:[.03,.48,.30],accent:'#b1fbc7'}
];
const NAMES=['שוער','מגן ימני','בלם','בלם','מגן שמאלי','קשר אחורי','קשר מרכזי','קשר מרכזי','כנף ימני','חלוץ','כנף שמאלי'];
const NUM=[1,2,4,5,3,6,8,10,7,9,11];
const FORM=[[-49,0],[-32,25],[-36,9],[-36,-9],[-32,-25],[-18,0],[-9,14],[-9,-14],[-2,25],[-1,0],[-2,-25]];
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const hypot=Math.hypot;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const rnd=(a,b)=>a+Math.random()*(b-a);
export class Match{
 constructor(settings={}){
  this.settings={duration:240,difficulty:1,practice:false,penalty:false,...settings};this.half=1;this.elapsed=0;this.simTime=0;this.score=[0,0];this.shots=[0,0];this.passes=[0,0];this.possession=[0,0];this.state='idle';this.reason='';this.timer=0;this.lastEvent=null;this.eventSerial=0;this.players=[];this.active=9;this.activeAway=20;this.ball={x:0,y:.22,z:0,vx:0,vy:0,vz:0,owner:null,last:0,lock:0,kicker:null,shot:null,pass:null};this.protectUntil=0;this.aim={z:2.45,y:1.20};this.lastPenalty=null;this.humanInput={x:0,z:0,sprint:false};this.awayInput={x:0,z:0,sprint:false};for(let team=0;team<2;team++)for(let i=0;i<11;i++)this.players.push({team,i,id:team*11+i,name:NAMES[i],number:NUM[i],x:0,z:0,vx:0,vz:0,angle:0,phase:rnd(0,Math.PI*2),stamina:1,skin:i%4,act:0,cooldown:0,think:0,target:null,dive:0,diveDir:0,diveCooldown:0});this.resetPositions(0);this.state='idle';
 }
 dir(team){return (team===0?1:-1)*(this.half===1?1:-1);}
 emit(title,detail='',sound=''){this.lastEvent={title,detail,sound,id:++this.eventSerial};}
 get clock(){return this.settings.practice?0:Math.min(90,(this.half-1)*45+45*this.elapsed/(this.settings.duration/2));}
 get owned(){return this.ball.owner===null?null:this.players[this.ball.owner];}
 get focus(){return this.players[this.active];}
 activeFor(team){return team===0?this.active:this.activeAway;}
 setActive(team,id){if(team===0)this.active=id;else this.activeAway=id;}
 inputFor(team){return team===0?this.humanInput:this.awayInput;}
 resetPositions(kickTeam=0){
  this.players.forEach(p=>{const f=FORM[p.i], d=this.dir(p.team);p.x=f[0]*d;p.z=f[1]*d;p.vx=p.vz=0;p.angle=d>0?Math.PI/2:-Math.PI/2;p.act=0;p.target=null;p.cooldown=0;p.dive=0;p.diveDir=0;p.diveCooldown=0;p.slideCooldown=0;p.slideHit=false;p.think=rnd(.18,.8);});
  const owner=this.players[kickTeam*11+9],d=this.dir(kickTeam);owner.x=-d*.65;owner.z=0;this.setOwner(owner);this.ball.lock=0;this.protectUntil=this.simTime+1.7;this.active=9;this.activeAway=20;
 }
 start(){this.half=1;this.elapsed=0;this.score=[0,0];this.shots=[0,0];this.passes=[0,0];this.possession=[0,0];this.resetPositions(0);this.state='playing';this.timer=0;if(this.settings.practice){const p=this.players[9];p.x=this.settings.penalty?41.5:31;p.z=0;this.lastPenalty=null;this.setOwner(p);for(const a of this.players){if(a.id!==9&&a.i!==0){a.x=-35+a.i*1.5;a.z=(a.i%2?22:-22);}}this.emit(this.settings.penalty?'אתגר פנדלים':'אימון בעיטות',this.settings.penalty?'חמש בעיטות! בחר נקודה בשער':'נסה לכבוש מול השוער','whistle');}else this.emit('שריקת פתיחה','קדימה!','whistle');}
 pause(){if(this.state==='playing'||this.state==='stoppage'){this.resumeState=this.state;this.state='paused';return true}return false;}
 resume(){if(this.state==='paused'){this.state=this.resumeState||'playing';return true}if(this.state==='halftime'){this.half=2;this.elapsed=0;this.resetPositions(1);this.state='playing';this.emit('מחצית שנייה','החלפת צדדים','whistle');return true}return false;}
 nearest(team,where=this.ball,allowGK=false,except=-1){let best=null,bd=Infinity;for(const p of this.players){if(p.team!==team||(!allowGK&&p.i===0)||p.id===except)continue;let d=dist(p,where);if(d<bd){best=p;bd=d}}return best;}
 setOwner(p){let prev=this.ball.owner;const completedPass=this.ball.pass?.receiver===p.id;if(completedPass)this.protectUntil=this.simTime+.48;this.ball.owner=p.id;this.ball.last=p.team;this.ball.vx=this.ball.vz=this.ball.vy=0;this.ball.y=.24;this.ball.x=p.x+Math.sin(p.angle)*.75;this.ball.z=p.z+Math.cos(p.angle)*.75;this.ball.kicker=null;this.ball.lock=0;this.ball.shot=null;this.ball.pass=null;if(this.settings.practice&&this.state==='playing'&&p.team===1){this.state='stoppage';this.timer=1.25;this.restart={type:'place',team:0,x:31,z:0};if(this.settings.penalty)this.lastPenalty='save';this.emit('הצלה של השוער','ניסיון נוסף!','whistle');}if(p.team===0||this.settings.online)this.setActive(p.team,p.id);if(prev!==p.id)p.think=rnd(.22,.62);}
 switchPlayer(team=0){if(this.owned?.team===team){this.setActive(team,this.owned.id);return}const cand=this.nearest(team,this.ball,false,this.activeFor(team));if(cand)this.setActive(team,cand.id);}
 aimDirection(p){const input=this.inputFor(p.team);if(Math.hypot(input.x,input.z)>.25)return [input.x,input.z];return [Math.sin(p.angle),Math.cos(p.angle)];}
 kick(p,dx,dz,speed,lift,kind){if(this.ball.owner!==p.id)return false;const l=hypot(dx,dz)||1;dx/=l;dz/=l;this.ball.owner=null;this.ball.x=p.x+dx*.9;this.ball.z=p.z+dz*.9;this.ball.y=.27;this.ball.vx=dx*speed;this.ball.vz=dz*speed;this.ball.vy=lift;this.ball.last=p.team;this.ball.kicker=p.id;this.ball.lock=.14;this.ball.pass=null;this.ball.shot=kind==='shot'?{team:p.team,at:this.simTime,delay:Math.max(.105,.27-this.settings.difficulty*.045+rnd(-.045,.065)),error:rnd(-.48,.48)*(1.25-this.settings.difficulty*.2)}:null;p.cooldown=.55;p.act=kind==='shot'?.36:.22;return true;}
 // Assist the target run and calculate the rolling-ball travel time.
 pass(p,through=false,user=false){if(this.ball.owner!==p.id)return false;const [ax,az]=user?this.aimDirection(p):[this.dir(p.team),0];let best=null,bestVal=-Infinity;
  for(const q of this.players){
   if(q.team!==p.team||q.id===p.id||q.i===0)continue;
   const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz);if(d<2||d>43)continue;
   const ahead=(dx*ax+dz*az)/(d||1);const opp=this.nearest(1-p.team,q,true);const clear=opp?Math.min(8,dist(opp,q)):8;
   let risk=0;
   if(user)for(const defender of this.players){
    if(defender.team===p.team)continue;
    const t=((defender.x-p.x)*dx+(defender.z-p.z)*dz)/(d*d);
    if(t<.06||t>.95)continue;
    const dt=Math.min(.36,t*d/23);
    const gap=hypot(defender.x+defender.vx*dt-p.x-t*dx,defender.z+defender.vz*dt-p.z-t*dz);
    risk=Math.max(risk,Math.max(0,1-gap/2.4));
   }
   const val=ahead*18-risk*6+clear*.55-Math.abs(d-(through?21:11))*.32+this.dir(p.team)*dx*.06;
   if(val>bestVal){best=q;bestVal=val;}
  }
  if(!best)return false;
  // Rather than pass to the receiver's old position, lead them to a reachable
  // point based on their current speed, direction and the time the ball travels.
  const d0=dist(p,best),leadTime=clamp(.31+d0*.027,.38,1.12);
  let vx=best.vx*leadTime,vz=best.vz*leadTime;
  if(through)vx+=this.dir(p.team)*3.5;
  const leadLen=hypot(vx,vz),maxLead=through?7.0:5.1;
  if(leadLen>maxLead){vx*=maxLead/leadLen;vz*=maxLead/leadLen;}
  const targetX=clamp(best.x+vx,-50.6,50.6),targetZ=clamp(best.z+vz,-32,32);
  const dx=targetX-p.x,dz=targetZ-p.z,travelDist=Math.max(1,hypot(dx,dz)-.9);
  const desiredTime=clamp(.26+travelDist*.044,.38,2);
  const damping=.56;
  const speed=clamp(travelDist*damping/(1-Math.exp(-damping*desiredTime)),9.5,35);
  const flightTime=-Math.log(Math.max(.04,1-travelDist*damping/speed))/damping;
  if(this.kick(p,dx,dz,speed,.10,'pass')){
    this.ball.pass={receiver:best.id,team:p.team,x:targetX,z:targetZ,start:this.simTime,expires:this.simTime+Math.max(.8,flightTime+.70),through};
    this.passes[p.team]++;
    if(p.team===0||this.settings.online)this.setActive(p.team,best.id);
    return true;
  }
  return false;
 }
 setAim(z,y){this.aim={z:clamp(z,-3.45,3.45),y:clamp(y,.28,2.20)};return this.aim;}
 shootPenalty(p,power=.65){
  if(!this.settings.penalty||this.ball.owner!==p.id||this.shots[0]>=5)return false;
  const goalX=this.dir(p.team)*(FIELD.x+.25),dx=goalX-p.x,dz=this.aim.z-p.z,l=hypot(dx,dz);
  const speed=26+clamp(power,.18,.96)*15,travel=Math.max(.2,l-.9);
  const t=-Math.log(Math.max(.01,1-.075*travel/speed))/.075;
  const lift=clamp((this.aim.y-.27+4.9*t*t)/t,.15,6.8);
  if(this.kick(p,dx,dz,speed,lift,'shot')){this.shots[0]++;this.lastPenalty=null;return true;}return false;
 }
 shoot(p,power=.65,user=false){if(this.settings.penalty&&user)return this.shootPenalty(p,power);if(this.ball.owner!==p.id)return false;const d=this.dir(p.team),goalX=d*53.4;let aimZ;
  const gk=this.players[(1-p.team)*11];if(user){const input=this.inputFor(p.team);aimZ=(gk.z>0?-2.65:2.65);const stick=Math.abs(input.z);
  if(stick>.12)aimZ=Math.sign(input.z)*Math.min(3.14,.55+3*(stick-.12));}else aimZ=clamp((gk.z>0?-1:1)*rnd(1.7,3.0)+rnd(-.5,.5),-3.4,3.4);
  const distance=hypot(goalX-p.x,aimZ-p.z);const speed=clamp(26+power*15,26,41);const flight=(distance-.9)/speed;
  let lift=user?clamp(4.9*flight+(.17+power*power*1.62)/Math.max(.3,flight),1.25,6.4):clamp(distance*.107+power,1.7,5.8);
  if(this.kick(p,goalX-p.x,aimZ-p.z,speed,lift,'shot')){this.shots[p.team]++;return true;}return false;
 }
 tackle(p,manual=false){if(p.cooldown>0)return false;const o=this.owned;if(o&&o.team!==p.team&&(manual||this.simTime>=this.protectUntil)&&dist(p,o)<(manual?2.55:1.37)){p.act=.35;p.cooldown=.55;o.cooldown=.55;this.setOwner(p);this.protectUntil=this.simTime+.45;return true}
  if(!o&&dist(p,this.ball)<2.35&&this.ball.y<1.2&&this.ball.lock<=0){this.setOwner(p);p.act=.2;return true}p.act=.25;p.cooldown=.35;return false;
 }
 slide(p){
  if(this.settings.practice||this.state!=='playing'||p.i===0||p.slideCooldown>0||p.dive>0||this.owned?.team===p.team)return false;
  const control=this.inputFor(p.team),mag=hypot(control.x,control.z);
  let dx=mag>.12?control.x:this.ball.x-p.x,dz=mag>.12?control.z:this.ball.z-p.z,l=hypot(dx,dz);
  if(l<.02){dx=Math.sin(p.angle);dz=Math.cos(p.angle);l=1;}
  p.slideX=dx/l;p.slideZ=dz/l;p.angle=Math.atan2(p.slideX,p.slideZ);p.dive=.62;p.slideCooldown=1.55;p.slideHit=false;p.act=0;p.stamina=clamp(p.stamina-.10,.05,1);
  return true;
 }
 slideContact(p,oldX,oldZ){
  if(p.slideHit||p.dive<.12||this.ball.owner!==null&&this.owned?.team===p.team||this.ball.y>1.0)return;
  const ball=this.ball,dx=p.x-oldX,dz=p.z-oldZ;
  const t=clamp(((ball.x-oldX)*dx+(ball.z-oldZ)*dz)/(dx*dx+dz*dz||1),0,1);
  const x=oldX+dx*t,z=oldZ+dz*t,forward=(ball.x-p.x)*p.slideX+(ball.z-p.z)*p.slideZ;
  if(hypot(ball.x-x,ball.z-z)<1.55&&forward>-.50){
   p.slideHit=true;const old=this.owned;if(old)old.cooldown=.60;this.setOwner(p);this.protectUntil=this.simTime+.54;
   this.emit('גליץ׳ מוצלח!',this.settings.online?'חילוץ כדור':'הכדור אצלך','');
  }
 }
 action(type,power=.65,team=0){if(this.state!=='playing'||team===1&&!this.settings.online)return false;let p=this.players[this.activeFor(team)];if(type==='slide')return this.slide(p);if(p.i!==0&&p.dive>0)return false;if(type==='switch'){this.switchPlayer(team);return true}if(type==='shot'){if(this.owned?.team===team){p=this.owned;return this.shoot(p,power,true)}return this.tackle(p,true)}if(type==='pass'||type==='through'){if(this.owned?.team===team)return this.pass(this.owned,type==='through',true);this.switchPlayer(team);return true}return false;}
 goal(team){if(this.settings.penalty)this.lastPenalty='goal';this.score[team]++;this.state='stoppage';this.timer=2.15;this.restart={type:'kickoff',team:1-team};this.ball.owner=null;this.ball.shot=null;this.ball.pass=null;this.ball.vx=this.ball.vz=this.ball.vy=0;this.emit('גווווול!',this.settings.online?'שער לקבוצה '+(team===0?'הבית':'האורחת'):team===0?'שער לקבוצה שלך!':'שער ליריבה','goal');}
 restartOut(last,x,z){if(this.settings.penalty)this.lastPenalty='miss';const goalLine=Math.abs(x)>FIELD.x;let team=1-last, label='כדור חוץ', bx=clamp(x,-50.5,50.5),bz=clamp(z,-33,33);
  if(goalLine){const defending=this.dir(0)*x>0?1:0;if(last===defending){team=1-defending;label='קרן';bx=Math.sign(x)*50.8;bz=Math.sign(z||1)*32.7;}else{team=defending;label='בעיטת שוער';bx=Math.sign(x)*46;bz=0;}}
  this.state='stoppage';this.timer=1.0;this.restart={type:'place',team,x:bx,z:bz,label};this.ball.owner=null;this.ball.shot=null;this.ball.pass=null;this.ball.vx=this.ball.vz=this.ball.vy=0;this.ball.x=bx;this.ball.z=bz;this.ball.y=.24;this.emit(label,this.settings.online?'כדור לקבוצה '+(team===0?'הבית':'האורחת'):team===0?'הכדור שלך':'כדור ליריבה','whistle');
 }
 resumeRestart(){const r=this.restart;if(!r){this.state='playing';return}if(this.settings.practice){if(this.settings.penalty&&this.shots[0]>=5){this.state='finished';this.emit('סיום אתגר פנדלים',this.score[0]+' מתוך 5','whistle');return;}this.resetPositions(0);const p=this.players[9];p.x=this.settings.penalty?41.5:31;p.z=this.settings.penalty?0:rnd(-8,8);this.setOwner(p);for(const a of this.players){if(a.id!==9&&a.i!==0){a.x=-35+a.i*1.5;a.z=a.i%2?22:-22;}}}else if(r.type==='kickoff'){this.resetPositions(r.team);}else{let p=this.nearest(r.team,r,true);p.x=r.x;p.z=r.z;p.angle=this.dir(r.team)>0?Math.PI/2:-Math.PI/2;this.setOwner(p);}this.restart=null;this.state='playing';}
 tick(dt,input={x:0,z:0,sprint:false},away={x:0,z:0,sprint:false}){
  dt=clamp(dt,0,.05);this.humanInput=input;this.awayInput=away;this.simTime+=dt;if(this.state==='stoppage'){for(const p of this.players){p.dive=Math.max(0,p.dive-dt);p.act=Math.max(0,p.act-dt);}this.timer-=dt;if(this.timer<=0)this.resumeRestart();return;}if(this.state!=='playing')return;
  this.elapsed+=dt;if(!this.settings.practice&&this.elapsed>=this.settings.duration/2){this.elapsed=this.settings.duration/2;this.state=this.half===1?'halftime':'finished';this.emit(this.half===1?'מחצית':'סיום המשחק','', 'whistle');return;}
  const owner0=this.owned;if(owner0)this.possession[owner0.team]+=dt;
  const chasers=[this.nearest(0,this.ball),this.nearest(1,this.ball)];
  const ball=this.ball, diff=this.settings.difficulty;if(ball.pass&&this.simTime>ball.pass.expires)ball.pass=null;
  for(const p of this.players){
   p.cooldown=Math.max(0,p.cooldown-dt);p.act=Math.max(0,p.act-dt);p.dive=Math.max(0,p.dive-dt);p.diveCooldown=Math.max(0,p.diveCooldown-dt);p.slideCooldown=Math.max(0,(p.slideCooldown||0)-dt);p.think-=dt;
   const d=this.dir(p.team),has=ball.owner===p.id;
   let tx=p.x,tz=p.z,speed=5.8;
   const user=p.id===this.activeFor(p.team)&&(p.team===0||this.settings.online);const control=this.inputFor(p.team);
   const sliding=p.i!==0&&p.dive>0;const receiving=ball.owner===null&&ball.pass?.receiver===p.id&&this.simTime<=ball.pass.expires;
   if(sliding){speed=4.0+10.0*(p.dive/.62);tx=p.x+p.slideX*7;tz=p.z+p.slideZ*7;}
   else if(receiving){
    // Brief receiving-run assistance is not an AI play mode. It coordinates only
    // the intended recipient with the actual rolling pass, then control is returned.
    const plan=ball.pass,near=dist(p,ball);
    tx=plan.x;tz=plan.z;
    if(near<5.2){const speedBall=hypot(ball.vx,ball.vz);const ahead=clamp(near/(speedBall+6),.035,.17);tx=clamp(ball.x+ball.vx*ahead,-51,51);tz=clamp(ball.z+ball.vz*ahead,-33,33);}
    speed=plan.through?9.2:8.1;if(user&&control.sprint&&p.stamina>.09)speed=10.0;
   }
   else if(user&&this.settings.penalty){speed=0;}
   else if(user){let mag=hypot(control.x,control.z);if(mag>.04){const sprint=control.sprint&&p.stamina>.09;speed=sprint?10.7:7.6;if(has)speed*=.91;p.stamina=clamp(p.stamina+(sprint?-.20:.13)*dt,.05,1);tx=p.x+control.x/Math.max(1,mag)*10;tz=p.z+control.z/Math.max(1,mag)*10;speed*=Math.min(1,mag);}else{p.stamina=clamp(p.stamina+.19*dt,0,1);speed=0;}}
   else if(this.settings.practice&&p.i!==0&&p.id!==9){speed=0;}
   else if(p.i===0){
    // Shuffles left/right with the attack, steps off the line to close angles,
    // then reacts to a shot after a human-like delay. No teleporting.
    const gx=-d*52.5,depth=clamp((ball.x-gx)*d,0,105);
    tx=gx+d*(1.75+clamp(depth*.053,0,2.4));
    tz=clamp(ball.z*.58,-3.10,3.10);speed=4.4+diff*.5;
    const shot=ball.shot, incoming=!has&&ball.owner===null&&shot&&shot.team!==p.team&&ball.vx*d<-.5;
    const eta=incoming?(p.x-ball.x)/ball.vx:Infinity;
    if(incoming&&this.simTime-shot.at>=shot.delay&&eta>-.10&&eta<1.1){
      const guessed=clamp(ball.z+ball.vz*Math.max(eta,0)+shot.error,-3.25,3.25);
      tz=guessed;speed=5.9+diff*.67;
      // Only commit to one dive per shot, and only when within reach.
      if(eta<.32&&eta>-.08&&p.diveCooldown<=0&&Math.abs(guessed-p.z)>.38&&Math.abs(guessed-p.z)<3.65){
        p.dive=.64;p.diveDir=Math.sign(guessed-p.z);p.diveCooldown=1.1;p.act=.42;
      }
    }
    if(p.dive>0){speed=6.7+diff*.45;tz=clamp(p.z+p.diveDir*1.5,-3.55,3.55);}
    if(has&&p.think<0){this.pass(p,false,false);p.think=.45;}
   }
   else if(has){speed=this.settings.online?7.3:p.team===0?7.3:6.7+diff*.45;tx=d*51;tz=clamp(p.z*.64+Math.sin(this.simTime*1.7+p.id)*2.6,-19,19);const opponent=this.nearest(1-p.team,p,true);if(opponent&&dist(opponent,p)<4){tz+=opponent.z>p.z?-5:5;tx=p.x+d*9;}if(p.think<=0){const goald=52.5-d*p.x;if(goald<25&&Math.abs(p.z)<20){this.shoot(p,clamp(.57+diff*.1+rnd(-.15,.12),.35,.91));}else if(opponent&&dist(opponent,p)<2.8||Math.random()<.17){this.pass(p,Math.random()<.3,false);}p.think=rnd(.55,1.1);}}
   else if(p.target&&p.target.t>0){p.target.t-=dt;tx=p.target.x;tz=p.target.z;speed=7.9;}
   else if(chasers[p.team]?.id===p.id&&(!owner0||owner0.team!==p.team)){
    tx=ball.x+(ball.owner===null?ball.vx*.12:0);tz=ball.z+(ball.owner===null?ball.vz*.12:0);speed=this.settings.online?8.2:p.team===0?8.2:7.15+diff*.65;
    if(owner0&&owner0.team!==p.team&&dist(p,owner0)<1.4&&p.cooldown<=0&&p.think<=0){if(Math.random()<(this.settings.online?.55:p.team===1?.38+diff*.16:.55))this.tackle(p,false);p.think=rnd(.28,.58);}
   }
   else{
    const f=FORM[p.i];let push=clamp(ball.x*d*.42,-14,22)+(owner0?.team===p.team?8:0);tx=clamp((f[0]+push)*d,-48,48);tz=clamp(f[1]*d+ball.z*.22,-30,30);if(owner0?.team===p.team&&p.i>=8){tx=clamp(owner0.x+d*(p.i===9?10:6),-46,46);tz=clamp(f[1]*d+owner0.z*.2,-30,30);}speed=5.25+(this.settings.online?0:p.team===1?diff*.29:0);
   }
   let dx=tx-p.x,dz=tz-p.z,len=hypot(dx,dz);let desired=Math.min(speed,len*3);let vx=len>.03?dx/len*desired:0,vz=len>.03?dz/len*desired:0;let inertia=Math.min(1,dt*(sliding?20:receiving?16:user?(speed===0?23:vx*p.vx+vz*p.vz<0?21:16):7));const oldX=p.x,oldZ=p.z;p.vx+=(vx-p.vx)*inertia;p.vz+=(vz-p.vz)*inertia;p.x=clamp(p.x+p.vx*dt,-51.6,51.6);p.z=clamp(p.z+p.vz*dt,-33.1,33.1);let v=hypot(p.vx,p.vz);if(v>.2||p.i===0&&!user){let ang=p.i===0&&!user&&!has?Math.atan2(ball.x-p.x,ball.z-p.z):Math.atan2(p.vx,p.vz);let da=Math.atan2(Math.sin(ang-p.angle),Math.cos(ang-p.angle));p.angle+=da*Math.min(1,dt*(user?19:12));}p.phase+=dt*(3+v*1.5);if(sliding)this.slideContact(p,oldX,oldZ);
  }
  // soft separation keeps athletes distinct, but tackles can still connect
  for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++){let a=this.players[i],b=this.players[j],dx=a.x-b.x,dz=a.z-b.z,l=hypot(dx,dz);if(l>.005&&l<.82){let f=(.82-l)*.18;a.x+=dx/l*f;a.z+=dz/l*f;b.x-=dx/l*f;b.z-=dz/l*f;}}
  let o=this.owned;if(o){dribble(o,ball);ball.last=o.team;return;}
  const prevX=ball.x,prevZ=ball.z,prevY=ball.y;ball.lock=Math.max(0,ball.lock-dt);ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.y+=ball.vy*dt;ball.vy-=9.8*dt;
  if(ball.y<.225){ball.y=.225;if(ball.vy<-1.05){ball.vy=-ball.vy*.42;ball.vx*=.91;ball.vz*=.91;}else ball.vy=0;}
  const drag=Math.exp(-dt*(ball.y<.27?.56:.075));ball.vx*=drag;ball.vz*=drag;
  // Keeper interception checks the segment, not just a single frame.
  const speed=hypot(ball.vx,ball.vz);
  if(ball.lock<=0||ball.shot&&this.simTime-ball.shot.at>.055||ball.pass&&this.simTime-ball.pass.start>.055){
   let pick=null,best=Infinity;
   for(const p of this.players){
    if(p.id===ball.kicker&&p.cooldown>.03)continue;
    const gk=p.i===0,recipient=ball.pass?.receiver===p.id;if(!gk&&!recipient&&ball.lock>0)continue;
    let dd=dist(p,ball),radius=gk?.88+diff*.10:1.0,height=gk?2.04:1.15;
    let contactY=ball.y;
    if(gk){
      const reach=p.dive>0?Math.sin(Math.PI*(1-p.dive/.64))*.85:0;
      const targetZ=p.z+p.diveDir*reach,dx=ball.x-prevX,dz=ball.z-prevZ;
      const t=clamp(((p.x-prevX)*dx+(targetZ-prevZ)*dz)/(dx*dx+dz*dz||1),0,1);
      const sx=prevX+dx*t,sz=prevZ+dz*t;contactY=prevY+(ball.y-prevY)*t;
      // Body or outstretched gloves can intercept only a physically nearby ball.
      dd=Math.min(hypot(sx-p.x,sz-p.z),hypot(sx-p.x,sz-targetZ));
      if(p.dive>0){radius+=.22;height=2.25;}
      if(ball.shot&&ball.shot.team!==p.team&&this.simTime-ball.shot.at<ball.shot.delay)radius*=.73;
      if(speed>33&&!p.dive)radius*=.88;
    }else if(recipient){
      const dx=ball.x-prevX,dz=ball.z-prevZ;
      const t=clamp(((p.x-prevX)*dx+(p.z-prevZ)*dz)/(dx*dx+dz*dz||1),0,1);
      dd=hypot(prevX+dx*t-p.x,prevZ+dz*t-p.z);contactY=prevY+(ball.y-prevY)*t;
      // First-touch control accounts for the receiver's stride; no teleport.
      radius=1.26;height=1.35;
    }else if(speed>26)radius=.76;
    if(dd<radius&&contactY<height&&dd<best){pick=p;best=dd;}
   }
   if(pick){
     if(pick.i===0&&speed>18){
       const originalShot=ball.shot;
       if(pick.dive<=0){pick.dive=.48;pick.diveDir=Math.sign(ball.z-pick.z)||1;pick.diveCooldown=.9;}
       pick.act=.48;
       // Strong or stretch saves may rebound rather than sticking to gloves.
       if(Math.random()<(speed>32?.34:.19)&&!this.settings.practice){
         ball.vx*=-.38;ball.vz+=pick.diveDir*rnd(2,5);ball.vy=1.9;ball.lock=.23;ball.last=pick.team;ball.shot=null;this.emit('הדיפה של השוער','הכדור עדיין במשחק','');return;
       }
       this.setOwner(pick);if(originalShot&&!this.settings.practice)this.emit('הצלה של השוער','השוער תפס את הכדור','');return;
     }
     this.setOwner(pick);return;
   }
  }
  // Interpolated crossing of the end line: the entire ball must pass the plane.
  if(Math.abs(ball.x)>FIELD.x+.21&&Math.abs(prevX)<=FIELD.x+.21){const line=Math.sign(ball.x)*(FIELD.x+.21),a=clamp((line-prevX)/(ball.x-prevX||1),0,1),z=prevZ+(ball.z-prevZ)*a,y=prevY+(ball.y-prevY)*a;if(Math.abs(z)<FIELD.goal-.14&&y<FIELD.height-.15){const team=this.dir(0)*line>0?0:1;this.goal(team);return;}}
  if(Math.abs(ball.x)>FIELD.x+.32||Math.abs(ball.z)>FIELD.z+.27){this.restartOut(ball.last,ball.x,ball.z);return}
  if(speed<.6&&ball.y<.3){ball.vx=ball.vz=0;if(this.settings.practice){if(this.settings.penalty)this.lastPenalty='miss';this.state='stoppage';this.timer=.65;this.restart={type:'place',team:0,x:31,z:0};this.emit('ניסיון נוסף','בעיטה חדשה');}}
 }
}
