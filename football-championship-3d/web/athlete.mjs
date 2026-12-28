// Shared 3D skeleton: proportions and the pose are identical in both renderers.
const {sin,cos,PI,hypot}=Math;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
export function playerAppearance(p,kit){
 const palette=[[.78,.51,.34],[.39,.23,.14],[.92,.69,.48],[.62,.39,.25],[.54,.32,.20],[.88,.62,.43],[.32,.20,.13]];
 const i=p.id>=0?p.id:p.i+24, k=(i*7+p.team*3+p.i)%palette.length;
 const hair=[[.075,.052,.04],[.16,.085,.045],[.37,.22,.09],[.57,.36,.13],[.055,.047,.037]][(i*3+p.i)%5];
 let shirt=kit.shirt,shorts=kit.shorts,sock=kit.sock;
 if(p.i===0){if(kit.goldUniform){shirt=[.79,.49,.095];shorts=[.70,.43,.09];sock=[.84,.58,.15];}else{shirt=p.team===0?[.91,.75,.085]:[.66,.17,.76];shorts=[.12,.15,.21];sock=shirt}}
 const trim=shirt[0]+shirt[1]+shirt[2]>1.65?[.10,.16,.23]:[.95,.97,.98];
 const boots=[[.93,.95,.98],[.09,.11,.15],[.92,.31,.09],[.68,.91,.19],[.24,.66,.91]][(i+p.i)%5];
 return {skin:palette[k],hair,hairStyle:i%5,beard:i%7===0,shirt,shorts,sock,trim,boots,height:1+(i%5-2)*.019,build:1+(i%7-3)*.022,number:p.number||'',goalkeeper:p.i===0};
}
export function playerPose(p,kit,scale=1.19){
 const a=playerAppearance(p,kit),speed=hypot(p.vx||0,p.vz||0),run=clamp(speed/7,0,1),sprint=clamp((speed-7)/4,0,1);
 const S=scale*a.height,B=a.build;
 const phase=p.phase||0,ang=p.angle||0,sa=sin(ang),ca=cos(ang);
 const dive=p.i===0&&p.dive>0?(p.diveDir||0)*sin(PI*(1-p.dive/.64))*1.04:0,st=sin(dive),ct=cos(dive);
 const slide=p.i!==0&&p.dive>0?Math.sin(PI*Math.min(1,p.dive/.62))*.93:0,tilt=slide*1.22;const bounce=run*.032*(1-cos(phase*2)),lean=.09*run+.06*sprint;
 // Counter-rotate shoulders and hips, bank into cuts, and keep the head steady.
 const twist=run*.16*cos(phase)*(1-slide),bank=clamp(((p.vx||0)*ca-(p.vz||0)*sa)*-.026,-.13,.13);
 const breath=.009*(1-run)*sin(phase);
 const local=(x,y,z)=>{const chest=clamp((y-.85)*1.6,0,1),rot=twist*(chest-.35)*(y>1.58?.45:1);
 const xx=x*B+rot*z+bank*chest,zz=z-rot*x+Math.max(0,y-.8)*lean,yy=y+breath*chest+bounce*Math.max(0,Math.min(1,y));const sy=yy*Math.cos(tilt)+zz*Math.sin(tilt),sz=zz*Math.cos(tilt)-yy*Math.sin(tilt);const dx=(xx*ca+sz*sa)*S,dz=(-xx*sa+sz*ca)*S,Y=(Math.max(.04,sy)+slide*.08)*S;return [p.x+dx,Math.max(.035,Y*ct-dz*st),p.z+dz*ct+Y*st];};
 const sides=[-1,1].map(k=>{
   const t=sin(phase+(k>0?PI:0)),lift=Math.max(0,-cos(phase+(k>0?PI:0)))*run, stride=t*(.24+.13*sprint)*run;
   const kick=k===1&&p.act>0?sin(clamp(p.act/.36,0,1)*PI)*.53:0;
   const hip=[k*.137,.90,0], knee=[k*.15,.51+.10*lift+slide*.20,stride*(1-slide)+kick*.62+slide*(k===1?.38:.10)], ankle=[k*.16,.115+.22*lift+.24*kick+slide*.36,(stride*1.13-.18*lift)*(1-slide)+kick+slide*(k===1?.70:.26)], toe=[k*.16,.085+.22*lift+.24*kick+slide*.36,(stride*1.13-.18*lift)*(1-slide)+kick+.17+slide*(k===1?.70:.26)];
   const diver=Math.abs(dive)>.03, swing=-stride*.65;
   const shoulder=[k*.27,1.47,.0],elbow=diver?[k*.50,1.58,.18]:[k*(.33+.055*run),1.16+.08*run,swing-.09],hand=diver?[k*.70,1.70,.36]:[k*(.32+.037*run),.98+.21*run,swing*1.4+.10+.13*run];
   return {k,hip,knee,ankle,toe,shoulder,elbow,hand,sleeve:mix(shoulder,elbow,.46),shortHem:mix(hip,knee,.56),sockTop:mix(knee,ankle,.20),wrist:mix(elbow,hand,.87)};
 });
 return {appearance:a,local,a,scale:S,build:B,sides,run,ang,lean,dive};
}
