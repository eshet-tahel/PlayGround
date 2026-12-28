// Room data is short-lived, contains game state only, and never includes names or email.
const MAX_ROOM_MS=20*60*1000, MIN_TICK=150;
const codeRe=/^[A-Z2-9]{8}$/, tokenRe=/^[a-f0-9]{48}$/;
const words='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>words[n%words.length]).join('');
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const error=(message,status=400)=>json({error:message},status);
const validSettings=s=>s&&Number.isInteger(s.home)&&s.home>=0&&s.home<4&&Number.isInteger(s.away)&&s.away>=0&&s.away<4&&s.home!==s.away&&['classic','space','neon','ice','lava','island'].includes(s.world)&&[120,240,360].includes(s.duration)&&[0,1,2].includes(s.difficulty);
const cleanSettings=s=>({home:s.home,away:s.away,world:s.world,duration:s.duration,difficulty:s.difficulty});
const parsePacket=raw=>raw?JSON.parse(raw):null;
async function api(req,env,path){
 if(req.method!=='POST')return error('שיטה לא נתמכת',405);
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return error('בקשה לא מורשית',403);
 if(!env.DB)return error('הענן עדיין אינו זמין',503);
 if(Number(req.headers.get('content-length')||0)>23000)return error('בקשה גדולה מדי',413);
 let input;try{const raw=await req.text();if(raw.length>23000)return error('בקשה גדולה מדי',413);input=JSON.parse(raw);}catch{return error('בקשה לא תקינה');}
 const db=env.DB,now=Date.now();
 if(path==='/api/rooms/create'){
  if(!validSettings(input.settings))return error('הגדרות משחק לא תקינות');
  // Bound storage and the number of simultaneous rooms.
  await db.prepare('DELETE FROM football_rooms WHERE expires < ? OR closed = 1').bind(now).run();
  const count=await db.prepare('SELECT COUNT(*) AS n FROM football_rooms WHERE expires > ? AND closed = 0').bind(now).first();
  if(count.n>=12)return error('כל החדרים תפוסים כרגע, נסו מאוחר יותר',429);
  const key=token(),settings=cleanSettings(input.settings);
  for(let i=0;i<4;i++){const code=randomCode();const result=await db.prepare('INSERT OR IGNORE INTO football_rooms (code, host_key, settings, host_seen, expires) VALUES (?, ?, ?, ?, ?)').bind(code,key,JSON.stringify(settings),now,now+MAX_ROOM_MS).run();
   if(result.meta.changes)return json({code,key,role:0,settings,joined:false,expires:now+MAX_ROOM_MS});}
  return error('לא הצלחתי ליצור חדר, נסה שוב',503);
 }
 const code=String(input.code||'').trim().toUpperCase();
 if(!codeRe.test(code))return error('יש להזין קוד חדר בן שמונה תווים');
 if(path==='/api/rooms/join'){
  const key=token();const result=await db.prepare('UPDATE football_rooms SET guest_key = ?, guest_seen = ? WHERE code = ? AND guest_key IS NULL AND closed = 0 AND expires > ?').bind(key,now,code,now).run();
  if(!result.meta.changes)return error('החדר לא קיים, תפוס או שפג תוקפו',404);
  const room=await db.prepare('SELECT settings, expires FROM football_rooms WHERE code = ?').bind(code).first();
  return json({code,key,role:1,settings:JSON.parse(room.settings),joined:true,expires:room.expires});
 }
 const key=String(input.key||'');if(!tokenRe.test(key))return error('חיבור לא תקין',403);
 // A single atomic UPDATE ... RETURNING replaces three sequential D1 calls
 // on each game tick. This cuts network delay and keeps cloud traffic bounded.
 if(path==='/api/rooms/leave'){
  const changed=await db.prepare('UPDATE football_rooms SET closed = 1 WHERE code = ? AND (host_key = ? OR guest_key = ?) AND closed = 0 AND expires > ?').bind(code,key,key,now).run();
  return changed.meta.changes?json({closed:true}):error('החדר נסגר או שאין גישה לחדר',410);
 }
 if(path!=='/api/rooms/exchange')return error('לא נמצא',404);
 const p=input.packet;let host=true,room;
 if(p!==null&&p!==undefined){
  if(!p||typeof p!=='object'||!Number.isSafeInteger(p.seq)||p.seq<0||!['state','input'].includes(p.kind))return error('חבילת משחק לא תקינה');
  const raw=JSON.stringify(p);if(raw.length>18000)return error('חבילת משחק גדולה מדי',413);
  host=p.kind==='state';
  const seen=host?'host_seen':'guest_seen',field=host?'host_packet':'guest_packet',keyField=host?'host_key':'guest_key';
  const result=await db.prepare('UPDATE football_rooms SET '+field+' = CASE WHEN '+seen+' <= ? AND ('+field+' IS NULL OR json_extract('+field+", '$.seq') < ?) THEN ? ELSE "+field+' END, '+seen+' = CASE WHEN '+seen+' <= ? THEN ? ELSE '+seen+' END WHERE code = ? AND '+keyField+' = ? AND closed = 0 AND expires > ? RETURNING guest_key, host_seen, guest_seen, host_packet, guest_packet, expires').bind(now-MIN_TICK,p.seq,raw,now-MIN_TICK,now,code,key,now).first();
  room=result;
 }else{
  room=await db.prepare('UPDATE football_rooms SET host_seen = ? WHERE code = ? AND host_key = ? AND closed = 0 AND expires > ? RETURNING guest_key, host_seen, guest_seen, host_packet, guest_packet, expires').bind(now,code,key,now).first();
 }
 if(!room){const check=await db.prepare('SELECT expires, closed FROM football_rooms WHERE code = ?').bind(code).first();return !check||check.closed||check.expires<=now?error('החדר נסגר או שפג תוקפו',410):error('אין גישה לחדר',403);}
 return json({joined:!!room.guest_key,peerAge:host?(room.guest_seen?now-room.guest_seen:null):now-room.host_seen,packet:parsePacket(host?room.guest_packet:room.host_packet),expires:room.expires});
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path.startsWith('/api/rooms/')){
  try{return await api(request,env,path);}catch(e){console.error('Room service failed',e?.message);return error('שירות החדרים אינו זמין כרגע, נסה שוב',503);}
 }
 const file=path==='/'?'index.html':path.slice(1);
 if(!Object.hasOwn(ASSETS,file))return new Response('Not found',{status:404});
 return new Response(ASSETS[file],{headers:{'content-type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-cache','x-content-type-options':'nosniff'}});
}};
