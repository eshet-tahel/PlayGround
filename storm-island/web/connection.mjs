export const validCode=code=>typeof code==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(code)
export const inviteURL=(base,code)=>new URL('/#room='+code,base).href
export function inviteCode(hash){
 return (new URLSearchParams(hash.slice(1)).get('room')||'').trim().toUpperCase()
}
const issue=(message,fatal=false)=>Object.assign(new Error(message),{fatal,reported:true})
export async function call(body,signal){
 const opening=body.action==='create'||body.action==='join'
 const controller=new AbortController(),cancel=()=>controller.abort()
 if(signal?.aborted)cancel()
 signal?.addEventListener('abort',cancel,{once:true})
 const timer=setTimeout(cancel,opening?18000:8000)
 try{
 if(globalThis.navigator?.onLine===false)throw issue('אין חיבור לאינטרנט. בדקו את הרשת במכשיר.',true)
 const response=await fetch('/api/duel',{method:'POST',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
 const status=response.status
 const data=await response.json().catch(()=>null)
 if(!response.ok){
 if(status===429)throw issue('עומס בקשות (429). המתינו דקה לפני פתיחת חדר.',true)
 if(typeof data?.error==='string')throw issue(data.error+' ('+status+')',status<500)
 if(status===401||status===403)throw issue('הגישה לשרת החדרים נחסמה ('+status+'). פתחו את המשחק בדפדפן רגיל.',true)
 throw issue('שרת החדרים החזיר שגיאה ('+status+').',status<500)
 }
 if(body.action!=='leave'&&(!validCode(data?.code)||!Array.isArray(data.players)))throw issue('התקבל דף במקום נתוני חדר. פתחו את קישור המשחק בדפדפן רגיל ורעננו.',true)
 return data
 }catch(e){
 if(e.reported)throw e
 if(controller.signal.aborted)throw issue('תם זמן ההמתנה לשרת החדרים. בדקו את מהירות החיבור.')
 throw issue('לא ניתן להגיע לשרת החדרים. בדקו את החיבור או עברו לרשת אחרת.')
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
export async function openConnection(request,signal,progress){
 try{return await call(request,signal)}
 catch(e){
 if(e.fatal||signal.aborted)throw e
 progress('התגובה מתעכבת. בודק שוב את אותו חדר…')
 return call(request,signal)
 }
}
