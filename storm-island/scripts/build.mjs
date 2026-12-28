import {readFile,writeFile,readdir,mkdir,cp,rm} from 'node:fs/promises';
const assets={};
for(const f of await readdir('web')){if(!/\.(html|mjs|css)$/.test(f))throw Error('Unexpected asset '+f);assets[f]=await readFile('web/'+f,'utf8');}
await rm('dist',{recursive:true,force:true});
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.js','const ASSETS='+JSON.stringify(assets)+';\n'+assets['engine.mjs'].replaceAll('export ','')+'\n'+await readFile('worker/index.js','utf8'));
await cp('drizzle','dist/drizzle',{recursive:true});
console.log('Built server Worker with '+Object.keys(assets).length+' embedded game assets');
