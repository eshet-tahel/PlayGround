const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codeRE=/^[A-HJ-NP-Z2-9]{8}$/
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}})
const fail=(error,status=400)=>json({error},status)
const world=makeWorld()
function seat(id,skin,token,now){
 const z=id?12:-12
 return {token,seen:now,seq:0,p:{id,x:0,y:ground(0,z),z,angle:id?PI:0,skin:[0,1,2].includes(skin)?skin:id,
 hp:100,shield:20,alive:true,walk:0,wood:80,ammo:150,slot:'pulse',mag:18,owned:['pulse'],cool:0,reload:0,vy:0}}
}
function view(r,i,now){
 const me=r.seats[i]
 return json({code:r.code,id:i,seq:me.seq,wait:!r.start,time:r.time,storm:r.storm,phase:r.phase,
 winner:r.winner,players:r.seats.map(s=>s.p),builds:r.builds,taken:r.taken,shots:r.shots,
 note:me.note,otherAway:r.start&&now-r.seats[1-i].seen>3500})
}
function engine(r,i){
 const g=Object.create(Game.prototype)
 return Object.assign(g,{state:'play',world,player:r.seats[i].p,bots:[r.seats[1-i].p],time:r.time,
 storm:r.storm,structures:r.builds,effects:[],loot:[],feed:[],tags:0,boom:7.4})
}
function tick(r,now){
 if(!r.start||r.winner!=null)return
 const dt=Math.max(0,(now-r.last)/1000)
 r.last=now;r.time=(now-r.start)/1000
 const t=Math.max(0,r.time-12),phase=r.phase=Math.min(5,Math.floor(t/42)),a=[101,77,54,33,17,7]
 r.storm=a[phase]+((a[phase+1]||7)-a[phase])*clamp((t%42-12)/30,0,1)
 r.shots=r.shots.filter(e=>r.time-e.time<1.8)
 for(const [i,s] of r.seats.entries()){
 const g=engine(r,i),p=s.p
 p.cool=Math.max(0,p.cool-dt);p.flash=Math.max(0,(p.flash||0)-dt)
 if(p.reload>0&&(p.reload=Math.max(0,p.reload-dt))===0){
 const n=Math.min(p.ammo,gear[p.slot].max-p.mag);p.ammo-=n;p.mag+=n}
 if(now-s.seen>25000)p.alive=false
 if(hypot(p.x,p.z)>r.storm)g.hurt(p,dt*(3+phase*1.6),null)
 else g.regenerate(p,dt)
 if(r.time>=252)g.hurt(p,dt*15,null)
 }
 finishRoom(r)
}
function finishRoom(r){
 if(r.winner!=null)return
 const left=r.seats.filter(s=>s.p.alive)
 if(left.length<2)r.winner=left[0]?.p.id??-1
}
function play(r,i,b,now){
 const s=r.seats[i],g=engine(r,i),p=s.p,m=b.motion
 s.note=''
 if(m&&[m.x,m.z,m.y,m.angle,m.pitch,m.vy].every(Number.isFinite)){
 const travel=hypot(m.x-p.x,m.z-p.z),limit=Math.min(18,1.5+12*(now-s.seen)/1000)
 if(travel<=limit&&hypot(m.x,m.z)<=106.1){
 const y=g.floor(m)
 if(!g.solid(m.x,m.z,y)){p.x=m.x;p.z=m.z;p.y=clamp(m.y,y,y+1.55)}
 }
 p.angle=m.angle%(2*PI);p.moving=!!m.moving;p.vy=clamp(m.vy,-12,7)
 g.pitch=clamp(m.pitch,-.55,.35);g.yaw=p.angle
 g.track(.06)
 p.preview=null
 if(['wall','ramp'].includes(m.preview)){
 const plan=g.blueprint(m.preview)
 p.preview={plan,blocked:!!g.obstacle(plan)}
 }
 }
 g.loot=world.loot.map((l,id)=>({...l,id})).filter(l=>!r.taken.includes(l.id))
 const before=g.loot.slice();g.pickup()
 for(const item of before)if(!g.loot.includes(item))r.taken.push(item.id)
 for(const cmd of (Array.isArray(b.actions)?b.actions:[]).slice(0,12)){
 if(!cmd||r.winner!=null)break
 if(cmd.kind==='select')g.select(cmd.slot)
 if(cmd.kind==='reload')g.reload()
 if(cmd.kind==='gather'&&(!s.gather||now-s.gather>=400)){g.gather();s.gather=now}
 if(cmd.kind==='build'&&['wall','ramp'].includes(cmd.type)&&[cmd.x,cmd.z,cmd.angle].every(Number.isFinite)){
 const plan=g.blueprint(cmd.type)
 if(hypot(cmd.x-p.x,cmd.z-p.z)>5.6||Math.abs(cmd.angle)>10000){g.say('המיקום השתנה');continue}
 const angle=Math.round(cmd.angle/(PI/2))*PI/2
 if(cmd.type==='wall'){plan.w=Math.abs(sin(angle))>.5?.55:5;plan.d=plan.w===5?.55:5}
 if(r.builds.length<100)g.build(cmd.type,{...plan,x:cmd.x,z:cmd.z,angle})
 else g.say('הגעתם למגבלת הבנייה')
 }
 if(cmd.kind==='fire'&&Number.isFinite(g.yaw)){
 if(p.cool<.025)p.cool=0
 g.shot()
 for(const e of g.effects)r.shots.push({...e,id:++r.serial,by:i,time:r.time,remaining:g.remaining})
 g.effects=[];g.remaining=undefined;finishRoom(r)
 }
 }
 s.note=g.message||''
}
async function room(req,db){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return fail('בקשה לא תקינה')
 const raw=await req.text()
 if(raw.length>8192)return fail('בקשה גדולה מדי')
 let b;try{b=JSON.parse(raw)}catch{return fail('בקשה לא תקינה')}
 if(!b||typeof b.token!=='string'||!/^[a-f0-9]{48}$/.test(b.token))return fail('כניסה לא תקינה')
 if(b.action==='create'){
 // A random host session always maps to the same invitation on retries.
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.token)))
 const now=Date.now(),code=Array.from(bytes.slice(0,8),x=>alphabet[x%32]).join('')
 const r={code,seats:[seat(0,b.skin,b.token,now)],time:0,storm:101,phase:0,builds:[],shots:[],taken:[],serial:0}
 await db.prepare('DELETE FROM duels WHERE expires < ?').bind(now).run()
 const insert=await db.prepare('INSERT OR IGNORE INTO duels VALUES (?,0,?,?)').bind(code,now+600000,JSON.stringify(r)).run()
 if(!insert.meta.changes){
 const row=await db.prepare('SELECT body FROM duels WHERE code=?').bind(code).first()
 const existing=row&&JSON.parse(row.body)
 if(!existing||existing.seats[0].token!==b.token)return fail('הקוד תפוס. צרו חדר חדש',409)
 return view(existing,0,now)
 }
 return view(r,0,now)
 }
 if(typeof b.code!=='string'||!codeRE.test(b.code))return fail('קוד חדר לא תקין')
 for(let n=0;n<6;n++){
 const row=await db.prepare('SELECT * FROM duels WHERE code=?').bind(b.code).first()
 const now=Date.now()
 if(!row||row.expires<=now)return fail('החדר לא נמצא או פג תוקפו',404)
 const r=JSON.parse(row.body)
 let i=r.seats.findIndex(s=>s.token===b.token)
 if(i<0){
 if(b.action!=='join'||r.start)return fail('החדר מלא או נסגר',403)
 if(now-r.seats[0].seen>25000)return fail('המארח התנתק',410)
 i=1;r.seats.push(seat(i,b.skin,b.token,now));r.start=r.last=now
 }else{
 const s=r.seats[i]
 if(b.action==='join'||(b.action!=='leave'&&b.seq<=s.seq)||r.winner!=null)return view(r,i,now)
 if(b.action==='leave')b.seq=s.seq+1
 if(!Number.isSafeInteger(b.seq)||b.seq!==s.seq+1)return fail('מספר עדכון לא תקין')
 if(b.action==='leave'&&!r.start){
 await db.prepare('DELETE FROM duels WHERE code=? AND rev=?').bind(r.code,row.rev).run()
 return json({left:true})
 }
 tick(r,now)
 if(r.start&&r.winner==null){
 if(b.action==='leave'){s.p.alive=false;finishRoom(r)}
 else play(r,i,b,now)
 }
 s.seq=b.seq;s.seen=now
 }
 const result=await db.prepare('UPDATE duels SET body=?, rev=rev+1, expires=? WHERE code=? AND rev=?').bind(JSON.stringify(r),r.winner!=null?now+90000:(r.start?r.start+420000:row.expires),r.code,row.rev).run()
 if(result.meta.changes)return view(r,i,now)
 }
 return fail('מנסה שוב',503)
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/api/duel'){
 if(!env.DB)return fail('מסד החדרים לא מחובר',503)
 try{return await room(req,env.DB)}
 catch{return fail('שירות החדרים לא זמין כרגע',503)}
 }
 const file=path==='/'?'index.html':path.slice(1)
 if(!Object.hasOwn(ASSETS,file))return new Response('Not found',{status:404})
 return new Response(ASSETS[file],{headers:{'content-type':(file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript')+'; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}})
}}
