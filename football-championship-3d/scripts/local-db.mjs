import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
export function localDB(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0000_match_rooms.sql',import.meta.url),'utf8'));
 return {prepare(query){return {bind(...params){const s=db.prepare(query);return {run:async()=>({meta:s.run(...params)}),first:async()=>s.get(...params)||null};}}}};
}
