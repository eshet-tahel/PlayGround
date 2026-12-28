const {sin,cos,hypot,atan2,PI}=Math;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const radius=108;
export function random(seed=42){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export function ground(x,z){let r=hypot(x,z);return Math.max(-3,Math.min(8,1.6+1.6*sin(x*.042)+1.1*cos(z*.064)+1.3*sin((x+z)*.036)+1.8*Math.exp(-((x+50)**2+(z+43)**2)/650)-Math.max(0,r-91)*.31))}
export const points=[{x:0,z:-33,name:'עיירת נובה'},{x:-46,z:21,name:'יער הקריסטל'},{x:47,z:19,name:'מפרץ השמש'},{x:18,z:61,name:'תחנת הרקיע'},{x:-44,z:-49,name:'פסגת העננים'}];
export function makeWorld(){let rnd=random(299),obstacles=[],loot=[],decoration=[];
 const add=(type,x,z,w,d,h,extra={})=>obstacles.push({type,x,z,w,d,h,...extra});
 for(let i=0;i<points.length;i++){let p=points[i];for(let j=0;j<(i===0?7:3);j++){let x=p.x+(j%3-1)*13,z=p.z+(Math.floor(j/3)-.7)*13;add('house',x,z,8.5,8,4.6+(j%2)*1.1,{style:(j+i)%4});loot.push({type:['pulse','burst','shield','health','wood','ammo'][(j+i)%6],x:x+5.9,z:z+1.5});}}
 for(let i=0;i<128;i++){let a=rnd()*PI*2,r=10+rnd()*85,x=sin(a)*r,z=cos(a)*r;if(points.some(p=>distance(p,{x,z})<14))continue;let type=rnd()<.76?'tree':'rock';add(type,x,z,type==='tree'?1.65:2.7,type==='tree'?1.65:2.7,type==='tree'?5+rnd()*4:1.2+rnd()*2,{style:i%3})}
 for(let i=0;i<30;i++){let a=rnd()*PI*2,r=rnd()*91;let x=sin(a)*r,z=cos(a)*r;if(!obstacles.some(o=>distance(o,{x,z})<4))loot.push({x,z,type:['pulse','burst','shield','health','wood','ammo','chest'][i%7]})}
 for(let i=0;i<380;i++){let x=(rnd()-.5)*190,z=(rnd()-.5)*190;if(hypot(x,z)<94&&!obstacles.some(o=>distance(o,{x,z})<3))decoration.push({x,z,n:rnd()})}
 for(let p of points)loot.push({type:'chest',x:p.x,z:p.z+10})
 return {obstacles,loot,decoration}
}
export const gear={pulse:{name:'פולס',color:'#55dbff',damage:24,rate:.26,range:47,max:18},burst:{name:'נובה',color:'#c78aff',damage:24,rate:.65,range:34,max:8},rapid:{name:'ברק',color:'#ffd15b',damage:24,rate:.12,range:42,max:28}};
export const skins=[{name:'נובה',body:[.09,.66,.9],accent:[.89,.94,1]},{name:'בלייז',body:[.86,.22,.12],accent:[1,.73,.16]},{name:'אוריון',body:[.47,.24,.84],accent:[.77,.99,.42]}];
export class Game{
 constructor(seed=1,skin=0,mode='normal'){this.rnd=random(seed);this.world=makeWorld();this.skin=skin;this.mode=mode;this.start()}
 start(){this.time=0;this.hitUntil=0;this.state='drop';this.message='כוון את המצנח ובחר מקום נחיתה';this.msgTime=6;this.storm=101;this.phase=0;this.stormX=0;this.stormZ=0;this.structures=[];this.loot=this.world.loot.map(o=>({...o}));this.effects=[];this.tags=0;this.feed=[];this.player={x:0,z:54,y:44,vy:0,hp:100,shield:50,wood:80,ammo:150,slot:'pulse',owned:['pulse'],mag:18,cool:0,reload:0,angle:PI,walk:0,alive:true,skin:this.skin,jump:false};this.bots=[];for(let i=0;i<19;i++){let a=this.rnd()*PI*2,r=23+this.rnd()*67,x=sin(a)*r,z=cos(a)*r;if(this.world.obstacles.some(o=>distance(o,{x,z})<5)){x+=7;z+=7}for(let tries=0;tries<60&&(this.solid(x,z,ground(x,z))||this.bots.some(b=>distance(b,{x,z})<9));tries++){
 a=this.rnd()*PI*2;r=20+this.rnd()*68;x=sin(a)*r;z=cos(a)*r}
 this.bots.push({id:i+1,x,z,y:ground(x,z),hp:100,shield:20,angle:a+PI,walk:0,alive:true,cool:1+this.rnd()*4,target:null,seed:this.rnd()*PI*2,skin:i%3});}this.yaw=PI;this.pitch=-.085;this.boom=7.4;this.viewY=null;this.lastDrop=0;this.warning=false;this.paused=false;}
 get alive(){return 1+this.bots.filter(b=>b.alive).length}
 say(s,t=3){this.message=s;this.msgTime=t}
 event(s){this.feed.unshift({s,t:5});this.feed=this.feed.slice(0,4)}
 drop(){if(this.state==='drop'){let p=this.player; for(let i=0;i<12&&this.solid(p.x,p.z,ground(p.x,p.z));i++){p.x+=1.4;p.z+=.8}p.y=ground(p.x,p.z)+.15;this.state='play';this.lastDrop=this.time;this.say('נחתת! אסוף ציוד והישאר בתוך מעגל הסערה',4)}}
 solid(x,z,y=0){const blocks=o=>o.type!=='ramp'&&Math.abs(o.x-x)<o.w/2+.48&&Math.abs(o.z-z)<o.d/2+.48&&y<ground(o.x,o.z)+o.h-.15;return this.world.obstacles.some(blocks)||this.structures.some(blocks)}
 walk(p,dx,dz){let x=p.x+dx,z=p.z+dz;if(hypot(x,z)>radius-2)return;if(!this.solid(x,p.z,p.y))p.x=x;if(!this.solid(p.x,z,p.y))p.z=z}
 floor(p){let y=ground(p.x,p.z);for(let s of this.structures){if(s.type==='ramp'&&Math.abs(p.x-s.x)<s.w/2+.25&&Math.abs(p.z-s.z)<s.d/2+.25){const t=clamp(((p.x-s.x)*sin(s.angle)+(p.z-s.z)*cos(s.angle))/s.d+.5,0,1);y=Math.max(y,ground(s.x,s.z)+t*s.h)}}return y}
 camera(){
 let p=this.player,fx=sin(this.yaw),fz=cos(this.yaw),len=this.boom,k=len/7.4
 let eye=[p.x-fx*len+fz*.95*k,(this.viewY??p.y)+2.35+1.22*k-this.pitch*len,p.z-fz*len-fx*.95*k]
 return {eye,target:[eye[0]+fx,eye[1]+this.pitch,eye[2]+fz]}
 }
 track(dt){
 let p=this.player,fx=sin(this.yaw),fz=cos(this.yaw)
 this.viewY=this.viewY==null?p.y:this.viewY+(p.y-this.viewY)*(1-Math.exp(-dt*14))
 let len=7.4
 for(let d=.5;d<7.5;d+=.25){
 let x=p.x-fx*d+fz*.95*d/7.4,z=p.z-fz*d-fx*.95*d/7.4,y=this.viewY+2.35+d*(1.22/7.4-this.pitch)
 if(this.solid(x,z,y-.3)||ground(x,z)>y-.3){len=Math.max(.4,d-.32);break}}
 this.boom=Math.min(len,this.boom+(len-this.boom)*(1-Math.exp(-dt*7)))
 }
 clear(a,b){let steps=Math.ceil(distance(a,b)/.65)
 for(let n=1;n<steps;n++){let t=n/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+1.35+(b.y-a.y)*t
 if(y<ground(x,z)||this.solid(x,z,y)||this.floor({x,z})>y)return false}return true}
  regenerate(p,dt){
 p.healing=false
 if(!p.alive||p.hp>=100||hypot(p.x,p.z)>this.storm)return
 const elapsed=this.time-(p.lastDamage??0)-10
 if(elapsed<=1e-9)return
 p.hp=Math.min(100,p.hp+5*Math.min(dt,elapsed))
 p.healing=p.hp<100
 }
 hurt(p,damage,by){if(!p.alive)return;p.lastDamage=this.time;p.healing=false;let absorb=Math.min(p.shield,damage);p.shield-=absorb;p.hp=Math.max(0,p.hp-(damage-absorb));p.flash=.24;if(p.hp===0){p.alive=false;if(p===this.player){this.state='lose';this.say('המשחק הסתיים',5)}else{if(by===this.player){this.tags++;this.event('✓ יריב יצא מהמשחק!');this.loot.push({x:p.x,z:p.z,type:'chest'});}else this.event(by?.id?'בוט '+by.id+' הדיח את בוט '+p.id:'בוט '+p.id+' יצא בסערה');if(this.bots.every(b=>!b.alive)&&this.player.alive){this.state='win';this.say('ניצחון רויאל!',10)}}}}
 select(slot){if(this.player.owned.includes(slot)){this.player.slot=slot;this.player.mag=Math.min(this.player.mag,gear[slot].max);this.player.reload=0;this.say(gear[slot].name,1)}}
 reload(){if(this.player.reload<=0&&this.player.ammo>0&&this.player.mag<gear[this.player.slot].max){this.player.reload=1.15;this.say('טוען אנרגיה...',1.25)}}
 shot(){let p=this.player;if(this.state!=='play'||p.cool>0||p.reload>0)return;if(p.mag<1){this.reload();return}let g=gear[p.slot];p.mag--;p.cool=g.rate;let {eye}=this.camera(),a=this.yaw,fx=sin(a),fz=cos(a),candidates=this.bots.filter(b=>b.alive).map(b=>{let d=distance(b,p),side=Math.abs((b.x-p.x)*fz-(b.z-p.z)*fx),front=(b.x-p.x)*fx+(b.z-p.z)*fz;side=Math.abs((b.x-eye[0])*fz-(b.z-eye[2])*fx)
 let dy=Math.abs(b.y+1.25-eye[1]-this.pitch*(front+this.boom))
 return{b,d,side:hypot(side,Math.max(0,dy-.95)),front}}).filter(q=>q.front>0&&q.d<g.range&&q.side<Math.max(1.7,q.d*.069)&&this.clear(p,q.b)).sort((a,b)=>a.side+a.d*.025-b.side-b.d*.025);let hit=candidates[0]?.b;let end=hit?{x:hit.x,y:hit.y+1.3,z:hit.z}:{x:eye[0]+fx*(g.range+this.boom),y:eye[1]+this.pitch*(g.range+this.boom),z:eye[2]+fz*(g.range+this.boom)};this.effects.push({from:{x:p.x+fx*.9,y:p.y+1.6,z:p.z+fz*.9},to:end,t:.18,color:[.28,.88,1]});if(hit){this.hurt(hit,g.damage,p);this.hitUntil=this.time+.65;this.remaining=Math.ceil((hit.hp+hit.shield)/g.damage)}}
 blueprint(type){
 const p=this.player,angle=Math.round(this.yaw/(PI/2))*PI/2,x=p.x+sin(this.yaw)*3.8,z=p.z+cos(this.yaw)*3.8
 const horizontal=Math.abs(sin(angle))>.5
 return {type,x,z,angle,w:type==='ramp'?4.4:horizontal?.55:5,d:type==='ramp'?4.4:horizontal?5:.55,h:type==='ramp'?2.6:3.25}
 }
 obstacle(plan){
 if(this.player.wood<15)return 'אין מספיק חומרים'
 const {x,z}=plan
 const overlaps=o=>Math.abs(o.x-x)<(plan.w+o.w)/2-.04&&Math.abs(o.z-z)<(plan.d+o.d)/2-.04
 if(hypot(x,z)>radius-5||this.world.obstacles.some(overlaps)||this.structures.some(overlaps))return 'המקום חסום'
 return ''
 }
 preview(){
 if(!this.buildType||this.state!=='play')return null
 const plan=this.blueprint(this.buildType)
 this.shown=plan
 return {plan,blocked:this.obstacle(plan)}
 }
 build(type,plan=this.blueprint(type)){
 const p=this.player
 if(this.state!=='play'||!plan||type!==plan.type)return false
 const reason=this.obstacle(plan)
 if(reason){this.say(reason,1.4);return false}
  this.structures.push(plan);p.wood-=15;this.say(type==='ramp'?'מדרון נבנה':'קיר נבנה',1);return true}
 gather(){let p=this.player;if(this.state!=='play')return;let near=this.world.obstacles.find(o=>['tree','rock'].includes(o.type)&&distance(o,p)<4.7);if(near){p.wood=Math.min(300,p.wood+25);this.say('+25 חומרי בנייה',1.2);p.cool=.4}else this.say('התקרב לעץ או לסלע',1.4)}
 pickup(){let p=this.player;for(let i=this.loot.length-1;i>=0;i--){let l=this.loot[i];if(distance(l,p)>2.25||p.y>ground(l.x,l.z)+2.6)continue;let type=l.type;if(type==='chest'){p.wood+=30;p.ammo+=55;p.shield=Math.min(100,p.shield+25);if(!p.owned.includes('rapid'))p.owned.push('rapid');this.say('תיבת אוצר: ברק + מגן + ציוד');}else if(gear[type]){if(!p.owned.includes(type))p.owned.push(type);p.ammo+=25;this.say('ציוד חדש: '+gear[type].name)}else if(type==='shield'){p.shield=Math.min(100,p.shield+35);this.say('+35 מגן')}else if(type==='health'){p.hp=Math.min(100,p.hp+35);this.say('+35 חיים')}else if(type==='wood'){p.wood+=40;this.say('+40 בנייה')}else {p.ammo+=45;this.say('+45 אנרגיה')}this.loot.splice(i,1)}}
 scan(b){
 const near=[this.player,...this.bots].filter(t=>t!==b&&t.alive)
 .map(t=>({t,d:distance(b,t)})).sort((a,c)=>a.d-c.d)
 let best=Infinity,seen=null
 for(const {t,d} of near){
 if(d>43||d>best+4)break
 if(!this.clear(b,t))continue
 const rivals=this.bots.filter(o=>o!==b&&o.alive&&o.target===t).length
 const cost=d+Math.min(12,rivals*5)-(t===b.target?3:0)
 if(cost<best){best=cost;seen=t}
 }
 if(seen){
 b.memory={x:seen.x,z:seen.z,until:this.time+3}
 b.hunt=null
 }else if(!b.hunt||this.time>b.hunt.until||distance(b,b.hunt)<3){
 // Approach a nearby opponent's region on a different flank for each scout.
 const options=near.filter(q=>q.d<=near[0].d+12)
 if(options.length){
 const t=options[b.id%options.length].t,a=b.seed+this.time*.31
 const offset=Math.min(9,distance(b,t)*.22)
 b.hunt={x:t.x+cos(a)*offset,z:t.z+sin(a)*offset,until:this.time+3.5}
 }}
 b.target=seen
 b.think=this.time+.36+b.seed*.04
 }
 steer(b,angle){
 // Select a free corridor ahead and keep the same passing side around corners.
 const side=b.side||((b.id%2)?1:-1)
 for(const turn of [0,.55,-.55,1,-1,1.52,-1.52,2.1,-2.1,PI]){
 const a=angle+turn*side
 let free=true
 for(const d of [.4,1.1,1.85]){
 const x=b.x+sin(a)*d,z=b.z+cos(a)*d
 if(hypot(x,z)>radius-2||this.solid(x,z,ground(x,z))){free=false;break}
 }
 if(free){if(turn)b.side=turn>0?side:-side;return a}
 }
 return angle
 }
 botStep(b,dt){
 if(!b.think||this.time>=b.think||(b.target&&!b.target.alive))this.scan(b)
 const enemy=b.target,d=enemy?distance(b,enemy):Infinity
 const goal=enemy||(b.memory?.until>this.time?b.memory:b.hunt)
 if(!goal)return
 const toward=atan2(goal.x-b.x,goal.z-b.z)
 let angle=toward,v=enemy?4.5:4.1
 if(hypot(b.x,b.z)>this.storm-Math.min(5,this.storm*.23)){
 angle=atan2(-b.x,-b.z)+sin(b.seed)*.35;v=6
 }else if(d<8){angle+=PI*.77;v=2.8}
 else if(d<17){angle+=Math.sign(sin(this.time*1.15+b.seed))*1.35;v=2.6}
 else angle+=sin(this.time*.72+b.seed)*.21
 if(!b.pathTime||this.time>=b.pathTime||Math.abs(sin((angle-b.intent)/2))>.45){
 b.intent=angle;b.heading=this.steer(b,angle);b.pathTime=this.time+.22
 }
 const x=b.x,z=b.z
 this.walk(b,sin(b.heading)*v*dt,cos(b.heading)*v*dt)
 b.y=this.floor(b);b.angle=enemy?toward:b.heading
 const moved=hypot(b.x-x,b.z-z)
 b.walk+=moved*2.1;b.moving=moved>.001
 if(!b.moving)b.pathTime=0
 if(b.cool>0||d>=29||this.time<this.lastDrop+3||!this.clear(b,enemy))return
 b.cool=1.45+this.rnd()*1.65
 const human=enemy===this.player
 const chance=human?(this.mode==='easy'?.22:.43):.46
 const hit=this.rnd()<chance
 this.effects.push({from:{x:b.x,y:b.y+1.4,z:b.z},to:{x:enemy.x+(hit?0:3),y:enemy.y+1.2,z:enemy.z+(hit?0:3)},t:.18,color:[1,.48,.22]})
 if(hit)this.hurt(enemy,human?7:24,b)
 }
 update(dt,input={}){if(this.paused||['win','lose'].includes(this.state))return;dt=Math.min(.075,dt);let p=this.player;this.time+=dt;this.msgTime=Math.max(0,this.msgTime-dt);this.feed.forEach(f=>f.t-=dt);this.feed=this.feed.filter(f=>f.t>0);p.cool=Math.max(0,p.cool-dt);if(p.reload>0){p.reload-=dt;if(p.reload<=0){let n=Math.min(p.ammo,gear[p.slot].max-p.mag);p.ammo-=n;p.mag+=n;}}
 let ix=input.x||0,iz=input.z||0,mag=Math.min(1,hypot(ix,iz)),speed=(input.sprint?11:7.4)*(this.state==='drop'?1.35:1);let fx=sin(this.yaw),fz=cos(this.yaw);let dx=(fx*iz-fz*ix)*speed*dt,dz=(fz*iz+fx*ix)*speed*dt;if(mag>.01){this.walk(p,dx,dz);p.walk+=dt*(input.sprint?12:8)}p.moving=mag>.01;p.angle=this.yaw;
 if(this.state==='drop'){p.y=Math.max(this.floor(p),p.y-5.2*dt);if(p.y<=this.floor(p)+.15||this.time>15)this.drop();return}
 let floor=this.floor(p);if(input.jump&&!p.jump&&p.y<floor+.2)p.vy=6.3;p.jump=!!input.jump;p.vy-=16*dt;p.y+=p.vy*dt;if(p.y<=floor){p.y=floor;p.vy=0}
 this.track(dt);if(this.network){
 this.network.frame(dt,input)
 p.flash=Math.max(0,(p.flash||0)-dt)
 this.effects=this.effects.filter(e=>(e.t-=dt)>0)
 return
 }
 if(input.fire)this.shot();this.pickup();
 let elapsed=Math.max(0,this.time-12);this.phase=Math.min(5,Math.floor(elapsed/42));let radii=[101,77,54,33,17,7],target=radii[this.phase+1]||7,f=clamp((elapsed%42-12)/30,0,1);this.storm=radii[this.phase]+(target-radii[this.phase])*f;this.warning=hypot(p.x,p.z)>this.storm;if(this.warning)this.hurt(p,dt*(3+this.phase*1.6),null);
 if(!p.alive)return;for(let b of this.bots){if(!b.alive)continue;b.flash=Math.max(0,(b.flash||0)-dt);b.cool-=dt;this.botStep(b,dt)
 if(this.state!=='play')break
 if(hypot(b.x,b.z)>this.storm)this.hurt(b,dt*(5+this.phase*2),null)}
 if(this.state==='play'){this.regenerate(p,dt);for(let bot of this.bots)this.regenerate(bot,dt)}
 p.flash=Math.max(0,(p.flash||0)-dt);this.effects.forEach(e=>e.t-=dt);this.effects=this.effects.filter(e=>e.t>0)
 }
}
