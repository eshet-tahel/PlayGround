// Managed preview server only; uses the production Worker fetch handler over a local SQLite stand-in.
import {createServer} from 'node:http';import {localDB} from './local-db.mjs';import worker from '../dist/server/index.js';
const db=localDB();const args=process.argv.slice(2),index=args.indexOf('--port');const port=Number(index>=0?args[index+1]:process.env.PORT||4173);
createServer(async(req,res)=>{
 try{
  const chunks=[];for await(const c of req)chunks.push(c);const data=Buffer.concat(chunks);
  const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:data})}),{DB:db});
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(String(e));}
}).listen(port,'127.0.0.1',()=>console.log('Preview ready at http://127.0.0.1:'+port));
