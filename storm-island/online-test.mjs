import assert from 'node:assert/strict'
import {localDB} from './scripts/local-db.mjs'
import worker from './dist/server/index.js'
import {Game} from './web/engine.mjs'
const DB=localDB()
let now=Date.now(),code,round=0
Date.now=()=>now
const rpc=async(i,action,seq,actions=[],extra={})=>{
 const req=new Request('https://test.local/api/duel',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:String(i+1).repeat(46)+String(round).padStart(2,'0'),action,seq,code,actions,motion:{x:0,z:i?12:-12,y:0,angle:i?Math.PI:0,pitch:-.085,vy:0},...extra})})
 return (await worker.fetch(req,{DB})).json()
}
async function pair(){
 round++;code=(await rpc(0,'create')).code
 assert.equal((await rpc(0,'create')).code,code)
 assert.ok(code);assert.equal((await rpc(1,'join')).players.length,2)
 assert.ok((await rpc(2,'join')).error)
}
assert.ok((await rpc(1,'join',0,[],{code:'!'})).error)
await pair()
const fire=[{kind:'fire'}]
for(let i=1;i<=5;i++){
 now+=300
 const r=await rpc(0,'sync',i,fire)
 assert.equal(r.players[1].hp+r.players[1].shield,120-24*i)
 assert.equal((await rpc(0,'sync',i,fire)).players[0].mag,18-i)
 assert.equal(r.winner,i===5?0:undefined)
}
assert.equal((await rpc(1,'sync',1)).winner,0)
await pair()
await rpc(0,'sync',1,fire)
now+=11000
assert.equal((await rpc(1,'sync',1)).players[1].hp,100)
assert.equal((await rpc(0,'join')).seq,1)
const g=new Game();g.drop();g.player.x=0;g.player.z=-12;g.yaw=0
const build=[{kind:'build',...g.blueprint('wall')}]
await Promise.all([rpc(0,'sync',2,build),rpc(1,'sync',2)])
const r=await rpc(1,'sync',3)
assert.equal(r.builds.length,1);assert.equal(r.players[0].wood,65)
now+=400
assert.equal((await rpc(0,'sync',3,fire)).players[1].hp,100)
now+=26000
assert.equal((await rpc(0,'sync',4)).winner,-1)
await pair()
now+=12000;await rpc(1,'sync',1)
now+=14000;assert.equal((await rpc(1,'sync',2)).winner,1)
console.log('PASS two clients, full/invalid codes, duplicate fire, fifth hit, healing, rejoin, concurrent build, cover, timeout and winner')
await pair()
const m={x:0,z:-12,y:0,angle:0,pitch:0,vy:0,preview:'ramp'}
const before=await rpc(0,'sync',1,[],{motion:m})
const after=await rpc(1,'sync',1)
assert.equal(after.players[0].preview.plan.type,'ramp')
assert.deepEqual(before.players[0].preview,after.players[0].preview)
now+=5000
assert.equal((await rpc(0,'sync',2)).otherAway,true)
assert.equal((await rpc(1,'sync',2)).winner,undefined)
assert.equal((await rpc(1,'leave',4)).winner,0)
console.log('PASS replicated preview, 5s delay, recovery and early leave')
import {bindTap} from './web/tap.mjs'
globalThis.PointerEvent=Event
let count=0
const element=new EventTarget()
bindTap(element,()=>count++)
for(let i=0;i<20;i++){
 element.dispatchEvent(Object.assign(new Event('pointerdown'),{button:0,pointerId:2,isPrimary:false,pointerType:'touch'}))
 element.dispatchEvent(Object.assign(new Event('click'),{detail:1}))
 assert.equal(count,i+1)
}
element.dispatchEvent(Object.assign(new Event('click'),{detail:0}))
assert.equal(count,21)
console.log('PASS 20 rapid secondary touch events, no duplicate click, keyboard activation')
import {call,openConnection,inviteURL,inviteCode} from './web/connection.mjs'
const original=globalThis.fetch
const request={action:'create',token:'ab'.repeat(24),skin:2}
let firstCode,attempts=0
globalThis.fetch=async(path,options)=>{
 assert.equal(path,'/api/duel')
 const result=await worker.fetch(new Request('https://local.test'+path,options),{DB})
 if(++attempts===1){
 firstCode=(await result.json()).code
 throw new TypeError('response lost')
 }
 return result
}
const signal=new AbortController().signal
const opened=await openConnection(request,signal,()=>{})
assert.equal(opened.code,firstCode);assert.equal(attempts,2)
const link=inviteURL('https://local.test/',opened.code)
const joined=await call({action:'join',code:inviteCode(new URL(link).hash),token:'cd'.repeat(24)})
assert.equal(joined.id,1);assert.equal(joined.players.length,2)
assert.equal((await call(request)).players.length,2)
globalThis.fetch=async()=>new Response('<html>error</html>',{status:403})
await assert.rejects(call(request),/403/)
globalThis.fetch=async()=>new Response('<html>login</html>')
await assert.rejects(call(request),/דף/)
globalThis.fetch=async(path,options)=>{
 await new Promise(resolve=>setTimeout(resolve,4100))
 assert.equal(options.signal.aborted,false)
 return worker.fetch(new Request('https://local.test'+path,options),{DB})
}
assert.equal((await call({...request,token:'ef'.repeat(24)})).wait,true)
globalThis.fetch=original
console.log('PASS lost create response, same room recovery, link join, HTTP errors and 4.1s delayed creation')
