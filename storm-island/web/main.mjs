import {call,openConnection,inviteURL,inviteCode,validCode} from './connection.mjs';
import {bindTap} from './tap.mjs';
import {Game,ground,points,gear,clamp,skins} from './engine.mjs';import {Renderer,SoftwareRenderer} from './render.mjs';
const $=id=>document.getElementById(id), keys=new Set(),touch={x:0,z:0,fire:false,jump:false,sprint:false};let game=new Game(),renderer,started=false,selected=0,mode='normal',muted=false,ctx,finish=false,last=performance.now(),lastHud=0,lastMap=0,best=0,wins=0;
try{best=Number(localStorage.getItem('stormBest')||0);wins=Number(localStorage.getItem('stormWins')||0)}catch{} $('best').textContent='🏆 ניצחונות: '+wins+' · שיא הדחות: '+best;
try{renderer=new Renderer($('world'))}catch(e){try{let old=$('world'),newCanvas=old.cloneNode();old.replaceWith(newCanvas);renderer=new SoftwareRenderer(newCanvas)}catch(err){$('error').hidden=false;$('error').textContent='לא ניתן להפעיל את המשחק בדפדפן הזה.';throw err}}
function sound(freq=330,dur=.08){if(muted)return;try{ctx ||= new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();let o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(freq,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.55),ctx.currentTime+dur);g.gain.setValueAtTime(.05,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+dur);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+dur)}catch{}}
function start(){if(net){home();openRooms();return}choose(null);game=new Game(Date.now()>>>0,selected,mode);started=true;finish=false;last=performance.now();$('lobby').hidden=true;$('overlay').hidden=true;$('hud').hidden=false;$('shade').classList.add('playing');$('dropGuide').hidden=false;clearInput();updateHUD();sound(650,.13)}
function home(){disconnect();started=false;game.paused=true;$('lobby').hidden=false;$('hud').hidden=true;$('overlay').hidden=true;$('shade').classList.remove('playing');clearInput()}
function pause(){if(!started||finish)return;game.paused=!game.paused;clearInput();$('overlay').hidden=!game.paused;$('resume').hidden=false;$('resultTitle').textContent='המשחק בהשהיה';$('resultBadge').textContent='Ⅱ';$('resultText').textContent=net?'הקרב המקוון ממשיך גם כשהתפריט פתוח':'הסערה נעצרה. אפשר לחזור מתי שרוצים.'}
function complete(){if(finish)return;finish=true;clearInput();let won=game.state==='win';best=Math.max(best,game.tags);if(won)wins++;try{localStorage.setItem('stormBest',best);localStorage.setItem('stormWins',wins)}catch{}$('best').textContent='🏆 ניצחונות: '+wins+' · שיא הדחות: '+best;$('overlay').hidden=false;$('resume').hidden=true;$('resultBadge').textContent=won?'🏆':'◆';$('resultTitle').textContent=won?'ניצחון רויאל!':'המשחק הסתיים';$('resultText').textContent=won?'נשארת אחרון באי! הדחות: '+game.tags:'סיימת במקום '+game.alive+' מתוך 20. הדחות: '+game.tags+'. נסה שוב!';if(net){if(net.draw)$('resultTitle').textContent='תיקו';$('resultText').textContent=net.draw?'תיקו':won?'ניצחת בדו־קרב!':'היריב ניצח בדו־קרב';$('again').textContent='חדר חדש';$('netStatus').hidden=true}
 sound(won?780:130,.28)}
document.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.skin);document.querySelectorAll('[data-skin]').forEach(c=>c.classList.toggle('on',c===b));sound(440)});$('easy').onclick=()=>{mode='easy';$('easy').classList.add('on');$('normal').classList.remove('on')};$('normal').onclick=()=>{mode='normal';$('normal').classList.add('on');$('easy').classList.remove('on')};$('play').onclick=start;$('again').onclick=start;$('home').onclick=home;$('pause').onclick=pause;$('resume').onclick=pause;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'×♬':'♬';if(!muted)sound(500)};$('land').onclick=()=>{game.drop();sound(280)};
function choose(type){
 game.buildType=type;game.shown=null;if(type)game.preview()
 $('confirmBuild').hidden=!type
 for(const id of ['wall','ramp'])$(id).setAttribute('aria-pressed',String(id===type))
}
bindTap($('cancelBuild'),()=>choose(null))
bindTap($('place'),()=>{
 if(!game.buildType||!game.shown||game.paused||finish)return
 const blocked=game.obstacle(game.shown)
 if(blocked){game.say(blocked,1.3);updateHUD();return}
 if(net?net.send({kind:'build',...game.shown}):game.build(game.buildType,game.shown)){choose(null);sound(330,.13)}
 updateHUD()
})
const act=(type)=>{if(!started||game.paused||finish)return;if(type==='wall'||type==='ramp'){if(game.state==='drop')game.say('אפשר לבנות אחרי הנחיתה',1.2)
 else choose(type)
 updateHUD()}if(type==='reload'){net?net.send({kind:'reload'}):game.reload();sound(200)}if(type==='gather'){net?net.send({kind:'gather'}):game.gather();sound(400)}};for(const t of ['wall','ramp'])bindTap($(t),()=>act(t));for(const t of ['reload','gather'])$(t).onclick=()=>act(t);
document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{selectGear(b.dataset.slot);sound(480)});
function hold(id,k){let el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);touch[k]=true});for(let event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,()=>touch[k]=false)}hold('fire','fire');hold('sprint','sprint');hold('jump','jump');
let stickId=null,lookId=null,lx=0,ly=0;let stick=$('stick'),knob=$('knob');function joystick(e){let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY;let max=r.width*.39,l=Math.hypot(x,z),s=l>max?max/l:1;if(l<max*.1)s=0;touch.x=x*s/max;touch.z=z*s/max;knob.style.transform='translate(calc(-50% + '+(touch.x*max)+'px),calc(-50% + '+(-touch.z*max)+'px))'}
stick.addEventListener('pointerdown',e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)});stick.addEventListener('pointermove',e=>{if(stickId===e.pointerId)joystick(e)});function stopStick(e){if(e&&e.pointerId!==stickId)return;stickId=null;touch.x=touch.z=0;knob.style.transform='translate(-50%,-50%)'}for(let n of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(n,stopStick);
const look=$('lookArea');look.addEventListener('pointerdown',e=>{if(lookId!==null)return;e.preventDefault();lookId=e.pointerId;lx=e.clientX;ly=e.clientY;look.setPointerCapture(e.pointerId);if(!game.buildType&&e.pointerType==='mouse'&&e.button===0)touch.fire=true});function aimDrag(e){
 if(lookId!==e.pointerId)return
 let gain=e.pointerType==='mouse'?.005:2.85/Math.max(360,Math.min(720,innerWidth))
 game.yaw-=(e.clientX-lx)*gain
 game.pitch=clamp(game.pitch-(e.clientY-ly)*gain*.42,-.55,.35)
 lx=e.clientX;ly=e.clientY
}
look.addEventListener('pointermove',aimDrag)
$('fire').addEventListener('pointerdown',e=>{if(lookId===null){lookId=e.pointerId;lx=e.clientX;ly=e.clientY}})
$('fire').addEventListener('pointermove',aimDrag)
$('fire').addEventListener('lostpointercapture',e=>{if(e.pointerId===lookId)lookId=null})
for(let n of ['pointerup','pointercancel','lostpointercapture'])look.addEventListener(n,e=>{if(lookId===e.pointerId){lookId=null;if(e.pointerType==='mouse')touch.fire=false}});
window.addEventListener('keydown',e=>{if(!started)return;const k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='Escape'){if(game.buildType&&!game.paused)choose(null);else pause()};if(k==='KeyQ')act('wall');if(k==='KeyE')act('ramp');if(k==='KeyR')act('reload');if(k==='KeyG')act('gather');if(k==='Digit1')selectGear('pulse');if(k==='Digit2')selectGear('burst');if(k==='Digit3')selectGear('rapid');if(k==='Enter'){e.preventDefault();if(game.state==='drop')game.drop();else if(game.buildType)$('place').click()}});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(started&&!game.paused&&!finish)pause()}});function clearInput(){keys.clear();touch.fire=touch.jump=touch.sprint=false;stopStick();lookId=null}
function updateMap(){let c=$('map'),x=c.getContext('2d'),v=c.width/2,scale=(v-4)/110,p=game.player,at=(x,z)=>[v+x*scale,v+z*scale];x.clearRect(0,0,c.width,c.height);x.fillStyle='#155481';x.fillRect(0,0,c.width,c.height);x.fillStyle='#357e55';x.beginPath();x.arc(v,v,106*scale,0,Math.PI*2);x.fill();x.fillStyle='#71a467';x.beginPath();x.arc(v,v,85*scale,0,Math.PI*2);x.fill();for(let o of game.world.obstacles){if(o.type==='house'){x.fillStyle='#e5cfac';let [a,b]=at(o.x,o.z);x.fillRect(a-3,b-3,6,6)}}x.strokeStyle='#c6a2ff';x.lineWidth=3;x.beginPath();x.arc(v,v,game.storm*scale,0,Math.PI*2);x.stroke();x.fillStyle='#e9c8ff';for(let b of game.bots)if(b.alive&&Math.hypot(b.x-p.x,b.z-p.z)<22){let [a,z]=at(b.x,b.z);x.beginPath();x.arc(a,z,2,0,7);x.fill()}let [a,b]=at(p.x,p.z);x.save();x.translate(a,b);x.rotate(-game.yaw);x.fillStyle='#ffdd45';x.strokeStyle='#101d30';x.lineWidth=1.5;x.beginPath();x.moveTo(0,7);x.lineTo(-5,-4);x.lineTo(5,-4);x.closePath();x.fill();x.stroke();x.restore();let near=[...points].sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];$('location').textContent=Math.hypot(near.x-p.x,near.z-p.z)<20?near.name:'אי הסערה'}
function updateHUD(){let p=game.player;
 $('cross').classList.toggle('healing',!!p.healing)
 $('cross').dataset.hit=game.time<game.hitUntil?(game.remaining===0?'הדחה!':game.remaining===1?'עוד פגיעה אחת':'עוד '+game.remaining+' פגיעות'):''
 $('alive').textContent=game.alive;$('tags').textContent=game.tags;let t=game.time<24?game.time-12:(game.time-12)%42,rem=t<12?12-t:42-t;$('clock').textContent=game.phase===5?'◎ 7':(t<12?'◎ ':'↘ ')+Math.ceil(rem)+'s';$('shield').textContent=Math.ceil(p.shield);$('hp').textContent=Math.ceil(p.hp);$('shieldBar').style.width=p.shield+'%';$('hpBar').style.width=p.hp+'%';$('wood').textContent='חומרים '+p.wood+' ◇ · עלות 15';$('ammo').textContent=p.reload>0?'···':p.mag;$('reserve').textContent='/ '+p.ammo;$('dropGuide').hidden=game.state!=='drop';$('cross').hidden=game.state==='drop';$('danger').hidden=!game.warning;$('notice').textContent=game.msgTime>0?game.message:'';$('feed').textContent=game.feed.map(f=>f.s).join('\n');$('feed').style.whiteSpace='pre-line';document.querySelectorAll('[data-slot]').forEach(b=>{b.disabled=!p.owned.includes(b.dataset.slot);b.classList.toggle('selected',p.slot===b.dataset.slot)});$('fire').querySelector('small').textContent=gear[p.slot].name}
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.06,(now-last)/1000);last=now;if(started&&!game.paused&&!finish){if(keys.has('ArrowLeft'))game.yaw+=dt*1.8;if(keys.has('ArrowRight'))game.yaw-=dt*1.8;let x=touch.x+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),z=touch.z+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);let l=Math.hypot(x,z);if(l>1){x/=l;z/=l}let prev=game.player.mag,tag=game.tags;game.update(dt,{x,z,jump:touch.jump||keys.has('Space'),sprint:touch.sprint||keys.has('ShiftLeft'),fire:touch.fire||keys.has('KeyF')});if(game.player.mag<prev)sound(210,.06);if(game.tags>tag)sound(700,.12);if(['win','lose'].includes(game.state))complete();if(now-lastHud>85){lastHud=now;updateHUD()}if(now-lastMap>220){lastMap=now;updateMap()}}
 if(!game.paused||!started||finish)renderer.draw(game,!started)
 if(game.buildType&&game.shown){
 const reason=game.obstacle(game.shown)
 if($('reason').textContent!==reason)$('reason').textContent=reason
 $('place').setAttribute('aria-disabled',String(!!reason))
 }}
requestAnimationFrame(frame);

let net=null,joining=false
const roomDialog=$('rooms'),savedKey='storm.duel.v1'
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')
function saved(){try{return JSON.parse(sessionStorage.getItem(savedKey))}catch{return null}}
function save(value){try{if(value)sessionStorage.setItem(savedKey,JSON.stringify(value));else sessionStorage.removeItem(savedKey)}catch{}}
function selectGear(slot){if(net)net.send({kind:'select',slot});else game.select(slot)}
let attempt=null,unresolved=null
function cancelRoom(){
 attempt?.abort();attempt=null
 disconnect()
}
function disconnect(){
 const old=net;net=null
 if(!old)return
 clearTimeout(old.timer);save(null)
 if(old.wait||!finish)call({...old.key,action:'leave',seq:old.seq+1}).catch(()=>{})
 $('netStatus').hidden=true;$('again').textContent='משחק חדש'
}
function openRooms(msg=''){
 $('roomStatus').textContent=msg;$('waiting').hidden=true;$('roomForm').hidden=false
 $('reconnect').hidden=!saved()
 if(!roomDialog.open)roomDialog.showModal()
}
$('friends').onclick=()=>openRooms()
$('closeRoom').onclick=()=>{cancelRoom();roomDialog.close()}
roomDialog.oncancel=cancelRoom
$('copyRoom').onclick=async()=>{
 try{await navigator.clipboard.writeText($('roomURL').value);$('roomStatus').textContent='הקישור הועתק'}
 catch{$('roomURL').select();$('roomStatus').textContent='אפשר להעתיק את הקישור המסומן'}
}
$('createRoom').onclick=()=>connect('create')
$('joinForm').onsubmit=e=>{e.preventDefault();connect('join')}
$('reconnect').onclick=()=>connect('join',saved())
async function connect(action,key){
 if(joining||net)return
 const code=action==='create'?'':key?.code||$('invite').value.trim().toUpperCase()
 if(action==='join'&&!validCode(code)){$('roomStatus').textContent='צריך קוד תקין בן 8 תווים';return}
 joining=true
 const current=attempt=new AbortController()
 const progress=msg=>{if(!current.signal.aborted)$('roomStatus').textContent=msg}
 progress(action==='create'?'יוצר חדר…':'מצטרף לחדר…')
 const slow=setTimeout(()=>progress('ממתין לתשובה מהשרת. אין צורך ללחוץ שוב.'),4000)
 const controls=$('roomForm').querySelectorAll('button,input')
 controls.forEach(el=>el.disabled=true)
 try{
 const reuse=unresolved?.action===action&&unresolved.code===code&&Date.now()-unresolved.at<90000
 const secret=key?.token||(reuse?unresolved.token:token())
 unresolved={action,code,token:secret,at:Date.now()}
 const data=await openConnection({action,code,token:secret,skin:selected},current.signal,progress)
 if(current.signal.aborted)return
 unresolved=null
  const session=new Duel({code:data.code,token:secret},data)
 net=session;save(session.key)
 if(location.hash)try{history.replaceState(null,'',location.pathname)}catch{}
 if(data.wait){
 $('roomForm').hidden=true;$('waiting').hidden=false;$('roomCode').textContent=data.code
 $('roomURL').value=inviteURL(location.href,data.code)
 $('roomStatus').textContent='ממתין לחבר · הקוד תקף ל־10 דקות'
 }
 session.apply(data);session.schedule()
 }catch(e){
 if(current.signal.aborted)return
 if(e.fatal){unresolved=null;if(key)save(null)}
 if(net)disconnect()
 openRooms(e.reported?e.message:'שגיאה בהפעלת החדר. פתחו את המשחק בדפדפן מעודכן (גרסה 7).')
 }
 finally{clearTimeout(slow);controls.forEach(el=>el.disabled=false);joining=false;attempt=null}
}
class Duel{
 constructor(key,d){this.key=key;this.id=d.id;this.seq=d.seq;this.pending=[];this.seen=0;this.lastOK=performance.now();this.cool=0;this.wait=true}
 send(action){if(this.pending.length>=12||this.wait||finish||game.paused)return false;this.pending.push(action);return true}
 schedule(){if(net===this&&(this.wait||!finish))this.timer=setTimeout(()=>this.poll(),this.wait?700:Math.max(12,105-(performance.now()-this.sent)))}
 async poll(){
 if(net!==this)return
 this.sent=performance.now()
 if(!this.packet){
 const p=game.player
 this.packet={...this.key,action:'sync',seq:++this.seq,actions:this.pending.splice(0),motion:this.wait?null:{x:p.x,y:p.y,z:p.z,angle:game.yaw,pitch:game.pitch,preview:game.buildType,moving:!game.paused&&p.moving,vy:p.vy}}
 }
 try{
 const d=await call(this.packet)
 if(net!==this)return
 this.sentMotion=this.packet.motion;this.packet=null;this.lastOK=performance.now();this.seq=d.seq;if(d.wait)$('roomStatus').textContent='ממתין לחבר · הקוד תקף ל־10 דקות'
 this.apply(d)
 }catch(e){
 if(net!==this)return
 if(e.fatal||performance.now()-this.lastOK>26000){
 home();openRooms(e.reported?e.message:'החיבור לחדר נותק');return
 }
 $(this.wait?'roomStatus':'netStatus').textContent='מתחבר מחדש…'
 this.timer=setTimeout(()=>this.poll(),500);return
 }
 this.schedule()
 }
 apply(d){
 if(d.wait)return
 const p=d.players[this.id],other=d.players[1-this.id]
 if(this.wait){
 this.wait=false;roomDialog.close();$('again').textContent='חדר חדש'
 game=new Game(1,p.skin);game.network=this;game.player={...p};game.bots=[{...other}]
 game.state='play';game.yaw=p.angle;game.say('דו־קרב · האחרון שנשאר מנצח',2)
 started=true;finish=false;clearInput();choose(null);last=performance.now()
 $('lobby').hidden=true;$('overlay').hidden=true;$('hud').hidden=false;$('shade').classList.add('playing')
 $('netStatus').hidden=false
 }
 $('netStatus').textContent=d.otherAway?'ממתין לחיבור היריב…':'● דו־קרב · '+(this.id+1)+'/2'
 const local=game.player
 for(const k of ['hp','shield','healing','alive','wood','ammo','owned','slot','mag','reload','flash'])local[k]=p[k]
 if(this.sentMotion&&Math.hypot(this.sentMotion.x-p.x,this.sentMotion.z-p.z)>.5)Object.assign(local,{x:p.x,y:p.y,z:p.z})
 this.target=other;game.remotePreview=other.preview
 const remote=game.bots[0]
 for(const k of ['hp','shield','alive','moving','flash','vy','healing'])remote[k]=other[k]
 game.time=d.time;game.storm=d.storm;game.phase=d.phase;game.structures=d.builds
 game.warning=Math.hypot(p.x,p.z)>d.storm
 game.loot=game.world.loot.filter((_,i)=>!d.taken.includes(i))
 if(d.note)game.say(d.note,1.1)
 for(const e of d.shots)if(e.id>this.seen){
 this.seen=e.id
 if(d.time-e.time>.8)continue
 if(e.by!==this.id)game.effects.push({...e,t:.18})
 else if(e.remaining!=null){game.hitUntil=game.time+.65;game.remaining=e.remaining}
 }
 if(d.winner!=null){
 save(null);this.draw=d.winner===-1;game.state=d.winner===this.id?'win':'lose'
 game.tags=d.winner===this.id&&d.shots.some(e=>e.by===this.id&&e.remaining===0)?1:0
 game.paused=false;complete()
 }
 updateHUD()
 }
 frame(dt,input){
 const b=game.bots[0],t=this.target,k=1-Math.exp(-dt*15)
 for(const key of ['x','y','z'])b[key]+=(t[key]-b[key])*k
 b.angle+=Math.atan2(Math.sin(t.angle-b.angle),Math.cos(t.angle-b.angle))*k
 if(b.moving)b.walk+=dt*8
 const p=game.player
 this.cool-=dt
 if(input.fire&&this.cool<=0&&!p.reload&&performance.now()-this.lastOK<900&&this.send({kind:'fire'})){
 this.cool=gear[p.slot].rate
 if(p.mag){
 const a=game.yaw
 game.effects.push({from:{x:p.x,y:p.y+1.5,z:p.z},to:{x:p.x+Math.sin(a)*25,y:p.y+2.4+game.pitch*25,z:p.z+Math.cos(a)*25},t:.12,color:[.28,.88,1]})
 }
 }
 }
}
if(location.hash.startsWith('#room=')){$('invite').value=inviteCode(location.hash);openRooms('הקוד כבר מוכן. לחצו על הצטרפות')}
else if(saved())openRooms('נמצא חדר קודם')
