export const WORLDS={
 classic:{name:'אצטדיון',icon:'🏟️',desc:'אורות וקהל',sky:['#142b48','#739abe','#11242c'],base:'#172c33',edge:'#296339',rim:'#247b38',pitch:['#27833d','#319344'],mark:'#f1f6e8',accent:'#aef448',secondary:'#26b6dd',structure:'#19364e',shadow:'#0b3017',ads:['#154c95','#10a5a0','#593b98','#b56520','#205bed']},
 space:{name:'חלל',icon:'🪐',desc:'גלקסיה וכוכבי לכת',sky:['#03071b','#1b1147','#070b24'],base:'#080d29',edge:'#1b244c',rim:'#303f75',pitch:['#28345c','#3b3f77'],mark:'#c2f8ff',accent:'#46f3ff',secondary:'#c76bff',structure:'#1c2447',shadow:'#111735',ads:['#134b75','#703eb0','#22528b']},
 neon:{name:'עיר ניאון',icon:'🌆',desc:'גורדי שחקים זוהרים',sky:['#0a092b','#352361','#13132f'],base:'#171326',edge:'#191b3d',rim:'#193c55',pitch:['#185367','#237184'],mark:'#f7f4ff',accent:'#23f4cf',secondary:'#ff61d9',structure:'#21294a',shadow:'#102c3c',ads:['#144f78','#61268e','#205a77']},
 ice:{name:'עולם הקרח',icon:'❄️',desc:'קרחונים ושלג',sky:['#182c62','#9fe0f4','#e2f7ff'],base:'#b8def2',edge:'#659abc',rim:'#71bcd4',pitch:['#377fa3','#4297b3'],mark:'#f6feff',accent:'#ddfbff',secondary:'#7ee5ff',structure:'#366f98',shadow:'#1c496b',ads:['#3d8ab2','#a1c6dc','#327cac']},
 lava:{name:'הר געש',icon:'🌋',desc:'לבה וסלעים',sky:['#2b1020','#db5c2b','#2d151c'],base:'#4a1718',edge:'#33272b',rim:'#57332b',pitch:['#5e4230','#775039'],mark:'#fff1bd',accent:'#ffb230',secondary:'#ff582c',structure:'#342329',shadow:'#3b201d',ads:['#6b2221','#a94c21','#66332a']},
 island:{name:'אי טרופי',icon:'🌴',desc:'דקלים ואוקיינוס',sky:['#0f77b6','#86dcf4','#f3cc86'],base:'#137e9e',edge:'#e6bb69',rim:'#d7ab5a',pitch:['#21784c','#2d9258'],mark:'#f9ffed',accent:'#ffdf76',secondary:'#3ff1d3',structure:'#28655e',shadow:'#12432b',ads:['#e3a14b','#198caa','#2d765d']}
};
export const WORLD_IDS=Object.keys(WORLDS);
export const worldFor=id=>WORLDS[id]||WORLDS.classic;
export function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);}
export function scenery(id){
 let seed=937;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const items=[];
 if(id==='space'){
  for(let i=0;i<170;i++)items.push({type:'star',x:-145+random()*290,y:4+random()*72,z:-100-random()*22,r:.075+random()*.19,color:i%9===0?'#cfacff':'#e0faff'});
  items.push({type:'planet',x:-42,y:21,z:-77,r:14,color:'#8972e6',light:'#f2bdfa',ring:true},{type:'planet',x:44,y:14,z:-85,r:9,color:'#246cba',light:'#8deaff',ring:false},{type:'planet',x:76,y:7,z:-52,r:5.5,color:'#d87c66',light:'#ffe7ab',ring:false});
  for(let x=-54;x<=54;x+=12)items.push({type:'pylon',x,z:-40,h:6+random()*3,color:'#24355d',accent:'#39f7ff'});
 }
 if(id==='neon'){
  for(let x=-72;x<=72;x+=8){let h=8+random()*21;items.push({type:'tower',x,z:-52-random()*7,w:5+random()*3,h,color:'#252447',accent:random()>.5?'#3efad8':'#f961d3'});}
  for(let sign of [-1,1])for(let z=-36;z<40;z+=11)items.push({type:'tower',x:sign*64,z,w:6,h:7+random()*16,color:'#20213a',accent:random()>.5?'#45eeef':'#f963d5'});
 }
 if(id==='ice'){
  for(let x=-76;x<=76;x+=12)items.push({type:'peak',x,z:-46-random()*16,r:7+random()*6,h:10+random()*13,color:'#77b8dc',top:'#efffff'});
  for(let sign of [-1,1])for(let z=-36;z<39;z+=9)items.push({type:'crystal',x:sign*60,z,r:1.3+random(),h:2+random()*5,color:'#98e5fb',top:'#ecfdff'});
 }
 if(id==='lava'){
  for(let x=-77;x<=77;x+=13)items.push({type:'peak',x,z:-47-random()*11,r:7+random()*6,h:7+random()*14,color:'#493039',top:'#c74728'});
  items.push({type:'peak',x:12,z:-64,r:19,h:26,color:'#40292e',top:'#ff9b32',volcano:true});
  for(let i=0;i<22;i++)items.push({type:'rock',x:-57+random()*114,z:i%2?43+random()*5:-43-random()*5,r:1+random()*2,color:'#533b36'});
 }
 if(id==='island'){
  for(let x=-54;x<=54;x+=13)items.push({type:'palm',x,z:-42-random()*7,h:5+random()*3,color:'#a3753d',top:'#32995a'});
  for(let sign of [-1,1])for(let z=-32;z<=32;z+=16)items.push({type:'palm',x:sign*60,z,h:5+random()*3,color:'#b88b4a',top:'#259755'});
  items.push({type:'sun',x:-48,y:12,z:-82,r:8,color:'#ffe6a1',light:'#fff7cc'});
 }
 return items;
}
