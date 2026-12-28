import {ballFaceColor} from './rewards.mjs';import {rotatedBallFaces} from './ballmesh.mjs';import {playerPose} from './athlete.mjs';import {zoomedFov} from './zoom.mjs';import {worldFor,rgb,scenery} from './worlds.mjs';
const sin=Math.sin,cos=Math.cos,PI=Math.PI,hypot=Math.hypot;
const normalize=(v)=>{let l=hypot(...v)||1;return v.map(x=>x/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function perspective(fov,aspect,n,f){let t=1/Math.tan(fov/2),nf=1/(n-f);return [t/aspect,0,0,0,0,t,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0]}
function lookAt(eye,target,up=[0,1,0]){const z=normalize(sub(eye,target)),x=normalize(cross(up,z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];}
function multiply(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
const light=normalize([-.45,1,.32]);
function colorScale(c,v){return c.map(x=>clamp(x*v,0,1))}
class Batch{
 constructor(){this.a=[]}
 tri(a,b,c,color,force=0){let n=normalize(cross(sub(b,a),sub(c,a))),v=force||(.66+.34*Math.max(0,dot(n,light)));let col=colorScale(color,v);for(const p of [a,b,c])this.a.push(p[0],p[1],p[2],col[0],col[1],col[2]);}
 quad(a,b,c,d,col,force=0){this.tri(a,b,c,col,force);this.tri(a,c,d,col,force);}
 plane(x,y,z,w,h,col){this.quad([x-w/2,y,z-h/2],[x-w/2,y,z+h/2],[x+w/2,y,z+h/2],[x+w/2,y,z-h/2],col,1);}
 box(x,y,z,w,h,d,col,angle=0){let a=sin(angle),b=cos(angle);const v=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(p=>[x+p[0]*w/2*b+p[2]*d/2*a,y+p[1]*h/2,z-p[0]*w/2*a+p[2]*d/2*b]);const f=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];for(const q of f)this.quad(...q.map(i=>v[i]),col);}
 tube(a,b,r1,r2,col,n=7){let axis=normalize(sub(b,a));let u=normalize(cross(axis,Math.abs(axis[1])>.92?[1,0,0]:[0,1,0])),v=cross(axis,u);let ring=(p,r,i)=>{let t=i/n*PI*2;return p.map((x,k)=>x+(u[k]*cos(t)+v[k]*sin(t))*r)};for(let i=0;i<n;i++){let p=ring(a,r1,i),q=ring(a,r1,i+1),r=ring(b,r2,i+1),s=ring(b,r2,i);this.quad(p,q,r,s,col);this.tri(a,q,p,col);this.tri(b,s,r,col);}}
 ellipsoid(x,y,z,rx,ry,rz,col,angle=0,lon=10,lat=6,pattern=false){let sa=sin(angle),ca=cos(angle);let pt=(i,j)=>{let a=2*PI*i/lon,b=PI*j/lat;let xx=rx*sin(b)*cos(a),zz=rz*sin(b)*sin(a);return [x+xx*ca+zz*sa,y+ry*cos(b),z-xx*sa+zz*ca]};for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){let c=pattern&&((i+j*3)%7===0||(j===2&&i===5))?[.09,.12,.16]:col;let a=pt(i,j),b=pt(i+1,j),d=pt(i,j+1),e=pt(i+1,j+1);if(j>0)this.tri(a,d,b,c);if(j<lat-1)this.tri(b,d,e,c);}}
 // Smooth vertex-coloured geometry gives cloth and skin continuous lighting
 smooth(points,normals,color){for(let i=0;i<points.length;i++){const p=points[i],n=normals[i],d=Math.max(0,dot(n,light)),rim=Math.max(0,n[1])*.055;const c=colorScale(color,.52+.43*d+rim+.16*Math.max(0,.54*n[0]+.48*n[1]-.69*n[2]));this.a.push(...p,...c);}}
 profile(pt,rings,col,n=12,ang=0){let ca=cos(ang),sa=sin(ang);let at=(r,k)=>{let t=k/n*PI*2;return pt(r[1]*cos(t),r[0],(r[2]||.01)*sin(t)+(r[3]||0));};let norm=(k)=>{let t=k/n*PI*2;return normalize([cos(t)*ca+sin(t)*sa,.08,-cos(t)*sa+sin(t)*ca]);};for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){let a=at(rings[j],k),b=at(rings[j],k+1),c=at(rings[j+1],k+1),d=at(rings[j+1],k),u=norm(k),v=norm(k+1);this.smooth([a,b,c,a,c,d],[u,v,v,u,v,u],col);}}
 muscle(a,b,rs,col,n=9){let axis=normalize(sub(b,a)),u=normalize(cross(axis,Math.abs(axis[1])>.92?[1,0,0]:[0,1,0])),v=cross(axis,u);const normal=k=>{let t=k/n*PI*2;return u.map((x,i)=>x*cos(t)+v[i]*sin(t));};const at=(r,k)=>{let d=normal(k);return a.map((x,i)=>x+(b[i]-x)*r[0]+d[i]*r[1]);};for(let j=0;j<rs.length-1;j++)for(let k=0;k<n;k++){let A=at(rs[j],k),B=at(rs[j],k+1),C=at(rs[j+1],k+1),D=at(rs[j+1],k),u0=normal(k),u1=normal(k+1);this.smooth([A,B,C,A,C,D],[u0,u1,u1,u0,u1,u0],col);}}
 disc(x,y,z,rx,rz,col,n=18){for(let i=0;i<n;i++){let a=i/n*PI*2,b=(i+1)/n*PI*2;this.tri([x,y,z],[x+rx*cos(a),y,z+rz*sin(a)],[x+rx*cos(b),y,z+rz*sin(b)],col,1);}}
 ring(x,y,z,r,width,col,n=64){for(let i=0;i<n;i++){let a=i/n*PI*2,b=(i+1)/n*PI*2;this.quad([x+(r-width/2)*cos(a),y,z+(r-width/2)*sin(a)],[x+(r+width/2)*cos(a),y,z+(r+width/2)*sin(a)],[x+(r+width/2)*cos(b),y,z+(r+width/2)*sin(b)],[x+(r-width/2)*cos(b),y,z+(r-width/2)*sin(b)],col,1);}}
 line(x1,z1,x2,z2,w,col,y=.045){let dx=x2-x1,dz=z2-z1,l=hypot(dx,dz)||1,px=-dz/l*w/2,pz=dx/l*w/2;this.quad([x1+px,y,z1+pz],[x2+px,y,z2+pz],[x2-px,y,z2-pz],[x1-px,y,z1-pz],col,1);}
}
const WHITE=[.94,.96,.94],NET=[.65,.75,.77];
export function staticStadium(world='classic'){const b=new Batch(),t=worldFor(world),mark=rgb(t.mark),acc=rgb(t.accent),alt=rgb(t.secondary);
 if(world!=='space')b.plane(0,-.08,0,180,130,rgb(t.base));
 b.box(0,-.48,0,118,.89,78,rgb(t.structure));
 b.plane(0,-.02,0,118,78,rgb(t.edge));b.plane(0,-.012,0,112,73,rgb(t.rim));
 for(let i=0;i<14;i++){b.plane(-52.5+(i+.5)*7.5,.002,0,7.5,68,rgb(t.pitch[i%2]));}
 if(world!=='classic'){
  for(const z of [-36.75,36.75]){b.line(-55.9,z,55.9,z,.32,acc,.035);b.line(-56.8,z+Math.sign(z)*.85,56.8,z+Math.sign(z)*.85,.16,alt,.035);}
  for(const x of [-55.9,55.9]){b.line(x,-36.75,x,36.75,.32,acc,.035);b.line(x+Math.sign(x)*.86,-37.55,x+Math.sign(x)*.86,37.55,.16,alt,.035);}
  for(let q=-50;q<=50;q+=10)for(const z of [-38,38]){b.plane(q,.036,z,2.2,.48,alt);}
 }

 // Subtle cut-grass grain, no external textures
 let seed=19;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<9600;i++){let x=(random()-.5)*105,z=(random()-.5)*68,shade=colorScale(rgb(t.pitch[Math.floor((x+52.5)/7.5)%2]),.95+random()*.12);b.plane(x,.007,z,.10+random()*.30,.033,shade);}
 const lw=.17;for(const z of [-34,34])b.line(-52.5,z,52.5,z,lw,mark);for(const x of [-52.5,52.5])b.line(x,-34,x,34,lw,mark);
 b.line(0,-34,0,34,lw,mark);b.ring(0,.045,0,9.15,.15,mark);b.disc(0,.048,0,.16,.16,mark);
 for(const d of [-1,1]){for(const [depth,width] of [[16.5,20.15],[5.5,9.16]]){let x=52.5*d,ex=(52.5-depth)*d;b.line(x,-width,ex,-width,lw,mark);b.line(ex,-width,ex,width,lw,mark);b.line(ex,width,x,width,lw,mark);}
  const px=d*41.5;b.disc(px,.05,0,.15,.15,mark);
  // arc outside penalty area
  for(let i=0;i<30;i++){const a=-.94+1.88*i/30,c=-.94+1.88*(i+1)/30;b.line(px-d*9.15*cos(a),9.15*sin(a),px-d*9.15*cos(c),9.15*sin(c),.15,mark);}
  // Goal structure and square net
  const gx=d*52.5, bx=d*54.8;for(const z of [-3.66,3.66]){b.tube([gx,0,z],[gx,2.44,z],.08,.08,WHITE,8);b.tube([gx,2.44,z],[bx,2.44,z],.05,.05,WHITE,6);b.tube([bx,0,z],[bx,2.44,z],.052,.052,WHITE,6);b.tube([gx,0,z],[bx,0,z],.045,.045,WHITE,6);}
  b.tube([gx,2.44,-3.66],[gx,2.44,3.66],.08,.08,WHITE,8);b.tube([bx,2.44,-3.66],[bx,2.44,3.66],.047,.047,WHITE,6);
  for(let i=0;i<=16;i++){let z=-3.66+i*7.32/16;b.tube([bx,.03,z],[bx,2.44,z],.012,.012,NET,4);b.tube([gx,2.44,z],[bx,2.44,z],.012,.012,NET,4);}
  for(let i=0;i<=6;i++){let y=i*2.44/6;b.tube([bx,y,-3.66],[bx,y,3.66],.013,.013,NET,4);for(let z of [-3.66,3.66])b.tube([gx,y,z],[bx,y,z],.012,.012,NET,4);}
  for(let i=0;i<=5;i++){let x=gx+(bx-gx)*i/5;for(let z of [-3.66,3.66])b.tube([x,0,z],[x,2.44,z],.012,.012,NET,4);}
  for(const z of [-34,34]){b.tube([d*52.5,0,z],[d*52.5,1.55,z],.022,.022,WHITE,6);b.quad([d*52.5,1.53,z],[d*52.5,1.53,z-.5*Math.sign(z)],[d*52.5,1.21,z-.5*Math.sign(z)],[d*52.5,1.21,z],[.99,.72,.1],1);}
 }
 if(world!=='classic'){worldGeometry(b,world,t,random);return new Float32Array(b.a);}
 // Stadium tiers, guardrails, spectators and colored advertising screens
 const stands=[.10,.17,.24],stepCols=[[.15,.23,.30],[.18,.28,.35]];
 const crowd=[[.16,.42,.72],[.82,.81,.72],[.80,.18,.20],[.16,.66,.48],[.22,.23,.28],[.96,.72,.20],[.48,.58,.72]];
 for(const d of [-1,1]){
  // long sides
  for(let row=0;row<8;row++){const z=d*(41+row*1.56),y=.52+row*.75;b.box(0,y-.3,z,119,.6,1.58,stepCols[row%2]);b.box(0,y+.16,z+d*.68,119,.32,.12,stands);
   for(let j=0;j<92;j++){if(j%19===0)continue;let x=-57+j*1.25+(random()-.5)*.5,zz=z+(random()-.5)*.35;let col=crowd[Math.floor(random()*crowd.length)];b.box(x,y+.31,zz,.47,.61,.3,col);b.box(x,y+.77,zz,.24,.26,.22,[.58+random()*.3,.39+random()*.3,.28+random()*.3]);}
  }
  // short end tiers
  for(let row=0;row<6;row++){let x=d*(60+row*1.6),y=.5+row*.75;b.box(x,y-.3,0,1.6,.6,80,stepCols[row%2]);for(let j=0;j<60;j++){if(j%16===0)continue;let z=-38+j*1.3;let col=crowd[Math.floor(random()*crowd.length)];b.box(x,y+.3,z,.3,.56,.44,col);b.box(x,y+.72,z,.22,.25,.24,[.72,.49,.34]);}}
  const ads=[[.12,.19,.37],[.05,.55,.56],[.39,.12,.46],[.07,.28,.53],[.66,.32,.10]];
  for(let j=0;j<18;j++){let x=-51+j*6;b.box(x,.52,d*38.2,5.83,1.0,.23,ads[j%ads.length]);b.box(x,.68,d*38.2-d*.14,3.9,.08,.03,[.74,.9,.97]);b.box(x,.36,d*38.2-d*.14,2.2,.08,.03,[.55,.8,.92]);}
  for(let j=0;j<11;j++){let z=-30+j*6;b.box(d*58,.52,z,.24,1,5.83,ads[(j+2)%ads.length]);b.box(d*58-d*.14,.68,z,.04,.08,3.5,[.8,.9,.97]);}
  // Triangular roof trusses and recessed floodlight arrays, baked once.
  for(let x=-56;x<=56;x+=8){
   for(const side of [-1,1])b.tube([x,9.6,d*51],[x+4*side,8,d*47],.075,.08,[.52,.65,.76],5);
   b.box(x,7.55,d*46,5,.42,.38,[.16,.27,.38]);
   for(let j=-2;j<=2;j++)b.box(x+j,7.52,d*45.78,.86,.28,.1,[1.45,1.56,1.7]);
  }
  // roof steel band and stadium lights
  b.box(0,7.2,d*54.3,122,.6,2.5,[.16,.23,.34]);for(let x=-58;x<=58;x+=7.25){b.box(x,8.0,d*50.7,7.0,.23,9.4,[.26,.35,.43]);b.box(x,7.74,d*46.3,6.9,.16,.24,[.82,.90,.95]);b.tube([x,7.75,d*54.1],[x,7.85,d*46.8],.075,.075,[.34,.44,.52],5);}for(let x=-54;x<=54;x+=18){b.box(x,3.6,d*54.3,.48,7.2,.48,[.21,.3,.38]);}
  for(let x of [-50,0,50]){b.tube([x,0,d*56],[x,17,d*56],.29,.22,[.37,.47,.55],6);b.box(x,17,d*55.7,4.9,1.7,.45,[.26,.37,.45]);for(let c=0;c<5;c++)for(let row=0;row<2;row++)b.box(x-1.96+c*.98,16.62+row*.76,d*55.4,.8,.6,.18,[.95,.98,1]);}
 }
 return new Float32Array(b.a);
}
function worldGeometry(b,id,t,random){
 const edge=rgb(t.accent),alt=rgb(t.secondary),base=rgb(t.structure);
 // Border panels exist in all fantasy arenas, independently of the field physics.
 for(const sign of [-1,1]){
   for(let j=0;j<18;j++){const x=-51+j*6;b.box(x,.40,sign*38.25,5.64,.8,.28,rgb(t.ads[j%t.ads.length]));b.box(x,.49,sign*38.25-sign*.17,3.75,.095,.04,j%3===0?alt:edge);}
   for(let j=0;j<11;j++){const z=-30+j*6;b.box(sign*57.6,.40,z,.28,.8,5.68,rgb(t.ads[j%t.ads.length]));b.box(sign*57.6-sign*.17,.51,z,.04,.095,3.8,j%2===0?edge:alt);}
 }
 for(const o of scenery(id)){
  const col=rgb(o.color),top=rgb(o.top||o.light||o.accent||o.color);
  if(o.type==='star'){b.box(o.x,o.y,o.z,o.r*1.6,o.r*1.6,.07,col);continue;}
  if(o.type==='planet'||o.type==='sun'){
   b.ellipsoid(o.x,o.y,o.z,o.r,o.r,o.r,col,0,24,12,false);
   if(o.ring){for(let k=0;k<64;k++){const a=k/64*PI*2,c=(k+1)/64*PI*2;let point=(aa,r)=>[o.x+cos(aa)*r,o.y+sin(aa)*r*.30,o.z+sin(aa)*r*.92];b.quad(point(a,o.r*1.32),point(c,o.r*1.32),point(c,o.r*1.73),point(a,o.r*1.73),top,1);}}
   continue;
  }
  if(o.type==='tower'){
   b.box(o.x,o.h/2,o.z,o.w,o.h,o.w*.84,col);
   b.box(o.x,o.h+.15,o.z,o.w+.2,.23,o.w*.87,top);
   for(let y=1.0;y<o.h-.55;y+=2.1)for(let xx=-o.w*.35;xx<o.w*.42;xx+=1.20){
    b.box(o.x+xx,y,o.z+o.w*.425,.51,.78,.055,top);
   }continue;
  }
  if(o.type==='pylon'){b.box(o.x,o.h*.42,o.z,1.6,o.h*.84,1.6,col);b.box(o.x,o.h*.87,o.z,2.3,.28,2.3,top);b.box(o.x,o.h*.42,o.z+.86,.24,o.h*.64,.11,top);continue;}
  if(o.type==='peak'){
    b.tube([o.x,-.25,o.z],[o.x,o.h*.68,o.z],o.r,o.volcano?o.r*.34:o.r*.26,col,7);
    b.tube([o.x,o.h*.68,o.z],[o.x,o.h,o.z],o.volcano?o.r*.34:o.r*.26,o.volcano?o.r*.19:.12,top,7);
    if(o.volcano)b.disc(o.x,o.h+.035,o.z,o.r*.18,o.r*.18,rgb('#ffca42'));continue;
  }
  if(o.type==='crystal'||o.type==='rock'){
    const h=o.h||o.r*1.1;b.tube([o.x,0,o.z],[o.x,h*.72,o.z],o.r*.6,o.r*.42,col,5);b.tube([o.x,h*.72,o.z],[o.x+.21,h,o.z],o.r*.42,.02,top,5);continue;
  }
  if(o.type==='palm'){
    b.tube([o.x,0,o.z],[o.x+.4,o.h*.7,o.z],.24,.16,col,7);b.tube([o.x+.4,o.h*.7,o.z],[o.x+.6,o.h,o.z],.16,.12,col,7);
    for(let i=0;i<8;i++){let a=i/8*PI*2,tip=[o.x+.6+cos(a)*3.25,o.h-1.2,o.z+sin(a)*3.25],mid=[o.x+.6+cos(a)*1.5,o.h+.45,o.z+sin(a)*1.5],left=[mid[0]-sin(a)*.55,mid[1],mid[2]+cos(a)*.55],right=[mid[0]+sin(a)*.55,mid[1],mid[2]-cos(a)*.55];b.quad([o.x+.6,o.h,o.z],left,tip,right,top);}continue;
  }
 }
 if(id==='lava')for(let i=0;i<45;i++){const side=i%2?1:-1,x=-82+random()*164,z=side*(42+random()*18);b.line(x,z,x+2+random()*9,z+side*(1+random()*4),.35+random()*.34,rgb(i%3?'#ec6127':'#ffb93e'),-.045);}
 if(id==='island')for(let i=0;i<32;i++){const x=-77+random()*154,z=(i%2?1:-1)*(43+random()*17);b.line(x,z,x+3+random()*8,z+.4,.13,rgb('#91e3da'),-.045);}
 if(id==='ice')for(let i=0;i<28;i++){const x=-85+random()*170,z=(i%2?1:-1)*(40+random()*17);b.line(x,z,x+2+random()*7,z+1.5,.18,rgb('#eeffff'),-.044);}
}
const SKIN=[[.79,.54,.36],[.43,.27,.18],[.92,.72,.52],[.64,.41,.27]];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const kitColor=(c,t)=>c.map(x=>clamp(x*t,0,1));
const digits={
 0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111']
};
function jerseyNumber(b,pt,num,col,z,y=1.29){let text=String(num||'');if(!text)return;let q=.025,offset=-(text.length*4-1)*q/2;for(let k=0;k<text.length;k++){let rows=digits[text[k]];if(!rows)continue;for(let r=0;r<5;r++)for(let c=0;c<3;c++)if(rows[r][c]==='1'){let x=offset+(k*4+c)*q,Y=y+(2-r)*q;if(z<0)x=-x-q;b.quad(pt(x,Y,z),pt(x+q*.91,Y,z),pt(x+q*.91,Y+q*.91,z),pt(x,Y+q*.91,z),col,1)}}}
export function playerMesh(p,kit,active=false,owner=false,shadow=[.055,.24,.105],detail=1){
 const b=new Batch(),{appearance:a,local:pt,scale:S,ang,sides}=playerPose(p,kit);
 const {skin:sk,hair,shirt,shorts,sock,trim,boots}=a, n=detail>1?14:8, low=detail===0, x=p.x,z=p.z;
 const mesh=(from,to,rs,col,res=n)=>b.muscle(pt(...from),pt(...to),rs.map(([t,r])=>[t,r*S]),col,res);
 const ell=(xyz,rx,ry,rz,col,lon=10,lat=6)=>b.ellipsoid(...pt(...xyz),rx*S,ry*S,rz*S,col,ang,lon,lat);
 b.disc(x+.34,.012,z+.25,.70,.40,colorScale(shadow,1.25),16);b.disc(x+.16,.016,z+.12,.49,.31,shadow,20);b.disc(x,.020,z,.30,.21,colorScale(shadow,.72),16);
 if(detail<0){
  b.profile(pt,[[.83,.23,.14],[1.00,.22,.14]],shorts,6,ang);
  b.profile(pt,[[1.00,.20,.13],[1.27,.25,.16],[1.47,.27,.14],[1.53,.10,.09]],shirt,6,ang);
  ell([0,1.76,0],.125,.16,.11,sk,7,5);ell([0,1.86,-.018],.126,.08,.105,hair,7,4);
  for(const l of sides){
   mesh(l.hip,l.knee,[[0,.12],[1,.08]],shorts,5);mesh(l.knee,l.ankle,[[0,.08],[1,.052]],sock,5);
   ell(lerp(l.ankle,l.toe,.6),.08,.067,.14,boots,6,4);
   mesh(l.shoulder,l.elbow,[[0,.10],[1,.06]],shirt,5);mesh(l.elbow,l.hand,[[0,.06],[1,.043]],sk,5);
  }
  return new Float32Array(b.a);
 }
 if(active){b.ring(x,.065,z,.72,.075,[.76,1,.15],36);b.ring(x,.065,z,.85,.035,[.92,1,.62],36);}
 if(owner)b.ring(x,.07,z,.92,.045,[.96,.95,.66],32);
 // Anatomical pelvis, tapered athletic torso with shoulders and waist
 b.profile(pt,[[.78,.17,.12],[.87,.245,.155],[.96,.234,.145],[1.015,.205,.13]],shorts,n,ang);
 b.profile(pt,[[.96,.205,.135],[1.05,.223,.155],[1.17,.245,.167],[1.33,.275,.171],[1.44,.287,.145],[1.51,.165,.112],[1.535,.099,.084]],shirt,n,ang);
 // Collar and jersey panels with close-range seams and numbers
 b.profile(pt,[[1.50,.105,.089],[1.535,.108,.09],[1.55,.10,.084]],trim,n,ang);
 mesh([0,1.52,0],[0,1.63,.008],[[0,.09],[.8,.087],[1,.075]],sk,8);
 if(!low){for(const k of [-1,1]){b.quad(pt(k*.191,1.05,.112),pt(k*.207,1.08,.104),pt(k*.247,1.38,.105),pt(k*.233,1.39,.117),kitColor(shirt,.72),1);
 b.quad(pt(k*.11,1.465,.146),pt(k*.17,1.465,.146),pt(k*.197,1.44,.145),pt(k*.14,1.44,.15),trim,1);}
 b.quad(pt(-.12,1.373,.174),pt(-.075,1.373,.174),pt(-.075,1.425,.174),pt(-.12,1.425,.174),trim,1);
 jerseyNumber(b,pt,a.number,trim,-.175,1.25);
 if(detail>1)jerseyNumber(b,pt,a.number,trim,.174,1.22);}
 if(detail>1){
  // Tailored waist, layered V neck and captain band.
  b.profile(pt,[[.99,.22,.15],[1.016,.221,.153]],kitColor(shirt,.76),n,ang);
  for(const k of [-1,1]){
   b.quad(pt(0,1.43,.16),pt(k*.101,1.51,.102),pt(k*.084,1.52,.105),pt(0,1.46,.15),trim,1);
   if(a.hairStyle===3)ell([k*.068,1.89,-.018],.068,.077,.097,hair,8,5);
  }
  if(p.i===6)mesh(sides[0].shoulder,sides[0].elbow,[[.32,.114],[.44,.11]],[1,.76,.08],9);
 }
 // Human-shaped head: sculpted jaw, cheekbones, hairline, ears and face.
 b.profile(pt,[[1.60,.074,.081,.01],[1.64,.108,.099,.012],[1.72,.126,.112,.004],[1.81,.125,.113,-.006],[1.89,.095,.095,-.012],[1.925,.028,.038,-.013]],sk,detail>1?14:9,ang);
 if(a.hairStyle!==1){b.profile(pt,[[1.765,.127,.116,-.024],[1.825,.133,.118,-.012],[1.885,.112,.111,-.015],[1.925+(a.hairStyle===3?.045:.011),.035,.062,-.015]],hair,detail>1?14:8,ang);}
 if(!low){
 for(const k of [-1,1]){ell([k*.129,1.734,.0],.025,.045,.027,sk,7,4);ell([k*.054,1.772,.112],.036,.013,.01,[.92,.91,.89],7,4);ell([k*.052,1.772,.123],.014,.013,.007,[.12,.10,.075],7,4);
 b.quad(pt(k*.022,1.797,.116),pt(k*.09,1.801,.106),pt(k*.09,1.789,.111),pt(k*.022,1.786,.119),hair,1);}
 ell([0,1.735,.119],.027,.038,.028,kitColor(sk,1.065),9,5);
 b.quad(pt(-.036,1.682,.105),pt(.036,1.682,.105),pt(.032,1.691,.11),pt(-.032,1.691,.11),kitColor(sk,.64),1);
 if(a.beard)b.profile(pt,[[1.613,.075,.084,.005],[1.65,.1,.101,.003],[1.668,.105,.102,.002]],kitColor(hair,1.3),9,ang);}
 for(const l of sides){
   const {hip,knee,ankle,toe,shortHem,sockTop,shoulder,elbow,hand,sleeve,wrist}=l;
   mesh(hip,shortHem,[[0,.126],[.25,.13],[.76,.116],[1,.108]],shorts);
   mesh(shortHem,knee,[[0,.103],[.45,.105],[1,.08]],sk);
   ell(knee,.079,.085,.078,sk,8,5);
   mesh(knee,sockTop,[[0,.08],[.55,.083],[1,.081]],sk);
   mesh(sockTop,ankle,[[0,.083],[.36,.085],[.72,.067],[1,.052]],sock);
   const band=lerp(sockTop,ankle,.12);mesh(sockTop,band,[[0,.085],[1,.088]],trim,8);
   ell(lerp(ankle,toe,.57),.079,.069,.145,boots,10,5);
   if(!low){ell(lerp(ankle,toe,.61),.081,.031,.135,[.09,.11,.15],9,4);for(let j=0;j<3;j++){let k=lerp(ankle,toe,.38+j*.12);ell([k[0],k[1]+.04,k[2]],.044,.006,.015,trim,6,3);}}
   ell(shoulder,.113,.107,.104,shirt,9,5);
   mesh(shoulder,sleeve,[[0,.108],[.35,.102],[1,.085]],shirt);
   let cuff=lerp(shoulder,sleeve,.84);mesh(cuff,sleeve,[[0,.087],[1,.086]],trim,8);
   mesh(sleeve,elbow,[[0,.077],[.38,.082],[.8,.067],[1,.061]],sk);
   mesh(elbow,wrist,[[0,.059],[.3,.069],[.7,.057],[1,.042]],sk);
   ell(hand,.05,.075,.045,a.goalkeeper?[.94,.96,.98]:sk,8,5);
   if(a.goalkeeper)mesh(wrist,hand,[[0,.055],[1,.067]],[.88,.9,.92],8);
 }
 if(active){const y=2.27*S;b.tri([x,y,z],[x-.22,y+.26,z],[x+.22,y+.26,z],[.78,1,.18],1);b.tri([x,y,z+.02],[x+.22,y+.26,z+.02],[x-.22,y+.26,z+.02],[.78,1,.18],1);}
 return new Float32Array(b.a);
}
export class Renderer{
 constructor(canvas){this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl',{antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL is not available');
  const vs=`attribute vec3 position;attribute vec3 color;uniform mat4 matrix;uniform vec3 eye;varying vec3 vColor;varying float vDistance;void main(){gl_Position=matrix*vec4(position,1.0);vColor=color;vDistance=distance(position,eye);}`;
  const fs=`precision mediump float;uniform vec3 fogColor;varying vec3 vColor;varying float vDistance;void main(){float fog=smoothstep(65.0,160.0,vDistance)*.27;vec3 c=mix(vColor,fogColor,fog);gl_FragColor=vec4(c,1.0);}`;
  const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  let prog=this.prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,vs));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  this.pos=gl.getAttribLocation(prog,'position');this.col=gl.getAttribLocation(prog,'color');this.mat=gl.getUniformLocation(prog,'matrix');this.eye=gl.getUniformLocation(prog,'eye');this.fog=gl.getUniformLocation(prog,'fogColor');this.world='classic';this.staticBuf=gl.createBuffer();let a=staticStadium();this.staticCount=a.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);this.dynamicBuf=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.095,.17,.25,1);this.cx=0;this.cz=0;this.cam=0;this.zoom=1;this.frame=0;
 }
 setWorld(id){if(id===this.world)return;this.world=id;const gl=this.gl,mesh=staticStadium(id);this.staticCount=mesh.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuf);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);}
 resize(){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;const scale=Math.min(devicePixelRatio||1,w<680?1.5:1.6,Math.sqrt((this.lodBias===2?820000:1280000)/(w*h)));const ww=Math.max(1,Math.floor(w*scale)),hh=Math.max(1,Math.floor(h*scale));if(this.canvas.width!==ww||this.canvas.height!==hh){this.canvas.width=ww;this.canvas.height=hh;}this.gl.viewport(0,0,ww,hh);return ww/hh;}
 bind(buf){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.col);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.col,3,gl.FLOAT,false,24,12);}
 draw(match,teams,dt=1/60,menu=false){const gl=this.gl,aspect=this.resize();if(!isFinite(aspect)||aspect<.1)return;const focus=match.players[match.active]||match.ball,weight=this.cam===4?.82:.24;let x=menu?0:clamp(match.ball.x*(1-weight)+focus.x*weight,-48,48),z=menu?0:clamp((match.ball.z*(1-weight)+focus.z*weight)*.82,-28,28);this.cx+=(x-this.cx)*Math.min(1,dt*3.7);this.cz+=(z-this.cz)*Math.min(1,dt*3.7);let eye,target,fov;
  if(this.cam===1||menu){eye=[menu?-13:0,67,65];target=[0,0,0];fov=aspect<1?75:54;}
  else if(this.cam===2){eye=[this.cx-2.2,11.5,this.cz+15.5];target=[this.cx,0,this.cz-.5];fov=aspect<1?64:49;}else if(this.cam===3){eye=[this.cx-1.7,6.8,this.cz+10.1];target=[this.cx,1.05,this.cz-.6];fov=aspect<1?67:57;}else if(this.cam===4){eye=[this.cx-2.4,12.3,this.cz+17.1];target=[this.cx,0,this.cz-.7];fov=aspect<1?65:51;}
  else {eye=[this.cx-2.5,14.7,this.cz+19.5];target=[this.cx,0,this.cz-.8];fov=aspect<1?62:48;}
  const mat=multiply(perspective(zoomedFov(fov,menu?1:this.zoom),aspect,.15,230),lookAt(eye,target));
  const bg=rgb(worldFor(this.world).sky[0]);gl.clearColor(bg[0],bg[1],bg[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.prog);gl.uniform3fv(this.fog,rgb(worldFor(this.world).sky[1]));gl.uniformMatrix4fv(this.mat,false,mat);gl.uniform3fv(this.eye,eye);this.bind(this.staticBuf);gl.drawArrays(gl.TRIANGLES,0,this.staticCount);
  const b=new Batch();const meshes=[];for(const p of match.players){const dist=hypot(p.x-this.cx,p.z-this.cz);const bias=this.lodBias||0,active=p.id===match.active&&!menu,owner=match.ball.owner===p.id&&!menu,detail=menu?-1:active||owner?Math.max(1,2-bias):dist<10-bias*2?Math.max(1,2-bias):dist<21-bias*3?1:dist<29-bias*3?0:-1;meshes.push(playerMesh(p,teams[p.team],active,owner,rgb(worldFor(this.world).shadow),detail));}
  let ball=match.ball;b.disc(ball.x+.06,.023,ball.z+.06,.24+ball.y*.04,.20+ball.y*.04,[.045,.20,.09],14);for(const f of rotatedBallFaces(ball,match.simTime)){const q=f.points,cent=q.reduce((a,p)=>a.map((v,k)=>v+p[k]/q.length),[0,0,0]);const off=normalize(sub(cent,[ball.x,ball.y,ball.z]));const center=[ball.x+off[0]*.226,ball.y+off[1]*.226,ball.z+off[2]*.226];for(let k=0;k<q.length;k++)b.tri(center,q[k],q[(k+1)%q.length],ballFaceColor(f.color,this.ballSkin));}
  if(!menu&&match.settings.penalty&&match.owned?.team===0){
   const aim=match.aim,gx=52.5+.25;for(let i=1;i<=16;i++){const t=i/16;const px=ball.x+(gx-ball.x)*t,pz=ball.z+(aim.z-ball.z)*t,py=ball.y+(aim.y-ball.y)*t+.34*4*t*(1-t);b.ellipsoid(px,py,pz,.055,.055,.055,[.70,1,.32],0,5,3);}
   for(let a=0;a<16;a++){let t=a/16*2*PI,u=(a+1)/16*2*PI;b.tube([gx,aim.y+cos(t)*.16,aim.z+sin(t)*.16],[gx,aim.y+cos(u)*.16,aim.z+sin(u)*.16],.021,.021,[.88,1,.41],4);}
  }
  if(!menu&&ball.owner===null&&ball.shot&&hypot(ball.vx,ball.vz)>18){for(let i=1;i<=5;i++){const t=i*.021;b.ellipsoid(ball.x-ball.vx*t,Math.max(.23,ball.y-ball.vy*t),ball.z-ball.vz*t,.065,.065,.065,[.79-i*.055,.87-i*.06,.92-i*.07],0,5,3);}}
  // Referee follows play at a distance, in a visually different uniform.
  const ref={x:clamp(ball.x-8,-43,43),z:clamp(ball.z+7,-29,29),angle:PI/2,team:2,i:4,vx:2,vz:0,phase:match.simTime*8,skin:2,act:0};meshes.push(playerMesh(ref,{shirt:[.98,.77,.04],shorts:[.12,.14,.18],sock:[.1,.12,.15]},false,false,rgb(worldFor(this.world).shadow),0));
  meshes.push(new Float32Array(b.a));const result=new Float32Array(meshes.reduce((n,m)=>n+m.length,0));let offset=0;for(const m of meshes){result.set(m,offset);offset+=m.length;}gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamicBuf);gl.bufferData(gl.ARRAY_BUFFER,result,gl.DYNAMIC_DRAW);this.bind(this.dynamicBuf);gl.drawArrays(gl.TRIANGLES,0,result.length/6);
 }
}
// A software 3D renderer using the very same world-space geometry, virtual
// camera and perspective projection. This keeps gameplay available on
// WebViews / browsers where hardware WebGL is disabled.
export class SoftwareRenderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas unavailable');this.cx=0;this.cz=0;this.cam=0;this.zoom=1;this.mode='software';this.world='classic';this.scenery=[];let seed=27;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  this.crowd=[];for(let row=0;row<8;row++)for(let j=0;j<113;j++){if(j%19===0)continue;this.crowd.push({x:-59+j*1.05+(rand()-.5)*.5,y:.7+row*.7,z:-41-row*1.4,c:['#3779b7','#d9e3e8','#d8494a','#e8ae37','#3eaa83','#7392a9','#1a3049'][Math.floor(rand()*7)],skin:['#d5ae92','#875938','#e1bf9a','#a97f58'][Math.floor(rand()*4)]});}
 }
 setWorld(id){if(id===this.world)return;this.world=id;this.scenery=scenery(id);}
 color(c){return typeof c==='string'?c:'rgb('+c.map(n=>Math.round(n*255)).join(',')+')'}
 project(x,y,z){let m=this.mat,wx=m[3]*x+m[7]*y+m[11]*z+m[15];if(wx<=.3)return null;let sx=(m[0]*x+m[4]*y+m[8]*z+m[12])/wx,sy=(m[1]*x+m[5]*y+m[9]*z+m[13])/wx;return [(sx+1)*this.w/2,(1-sy)*this.h/2,wx];}
 clipNear(points){const m=this.mat,near=.36;const depth=p=>m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];let out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],da=depth(a),db=depth(b),ina=da>=near,inb=db>=near;if(ina)out.push(a);if(ina!==inb){const t=(near-da)/(db-da);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
 poly(points,col,stroke=null,width=1){let p=this.clipNear(points).map(a=>this.project(...a));if(p.length<3||p.some(v=>!v))return;const c=this.ctx;c.beginPath();p.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();if(col){c.fillStyle=this.color(col);c.fill();}if(stroke){c.strokeStyle=this.color(stroke);c.lineWidth=width;c.stroke();}}
 ground(x1,z1,x2,z2,col,y=0){this.poly([[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],col);}
 line(a,b,col,w=1){const m=this.mat,dep=v=>m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15],da=dep(a),db=dep(b),near=.36;if(da<near&&db<near)return;if(da<near||db<near){const t=(near-da)/(db-da),cut=a.map((v,i)=>v+(b[i]-v)*t);if(da<near)a=cut;else b=cut;}const p=this.project(...a),q=this.project(...b);if(!p||!q)return;const c=this.ctx;c.strokeStyle=this.color(col);c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();}
 circle(x,y,z,r,col,w=1,fill=false){const pts=[];for(let i=0;i<48;i++){let a=i/48*2*PI;pts.push([x+r*cos(a),y,z+r*sin(a)])}this.poly(pts,fill?col:null,fill?null:col,w);}
 fantasyBackdrop(t){
  const c=this.ctx,w=this.w,h=this.h;
  if(this.world==='space'){for(let i=0;i<150;i++){let x=((i*1297+83)%997)/997*w,y=((i*847+91)%991)/991*h;c.fillStyle=i%11===0?'#d9b6ff':'#c9edff';c.globalAlpha=.32+(i%6)*.09;c.fillRect(x,y,i%13===0?2.4:1.2,i%13===0?2.4:1.2);}c.globalAlpha=1;}
  else{this.ground(-90,-66,90,66,t.base,-.06);if(this.world==='lava'||this.world==='island'||this.world==='ice'){const col=this.world==='lava'?'#ff6b24':this.world==='island'?'#86d9d5':'#e8fcff';for(let i=0;i<44;i++){const x=-87+(i*19)%169,z=(i%2?1:-1)*(42+(i*7)%18);this.line([x,-.04,z],[x+4+(i%5),-.04,z+.9],col,this.world==='lava'?3:1.1);}}}
  // Background objects are actual world-space objects; their positions follow the camera.
  const objects=this.scenery.filter(o=>o.type!=='star').map(o=>({o,p:this.project(o.x,o.y||0,o.z)})).filter(v=>v.p).sort((a,b)=>b.p[2]-a.p[2]);
  for(const {o,p} of objects){
   if(o.type==='planet'||o.type==='sun'){
    const q=this.project(o.x+o.r,o.y,o.z);if(!q)continue;const r=Math.max(2,Math.abs(q[0]-p[0]));if(p[0]<-r*2||p[0]>w+r*2||p[1]<-r*2||p[1]>h+r*2)continue;
    const grad=c.createRadialGradient(p[0]-r*.38,p[1]-r*.35,0,p[0],p[1],r);grad.addColorStop(0,o.light||'#fff');grad.addColorStop(.63,o.color);grad.addColorStop(1,this.world==='space'?'#122449':o.color);c.fillStyle=grad;c.beginPath();c.arc(p[0],p[1],r,0,PI*2);c.fill();if(o.ring){c.save();c.translate(p[0],p[1]);c.rotate(-.27);c.strokeStyle='#ddc4f5';c.lineWidth=Math.max(2,r*.10);c.beginPath();c.ellipse(0,0,r*1.65,r*.42,0,0,PI*2);c.stroke();c.strokeStyle='#8262d4';c.lineWidth=Math.max(1,r*.042);c.beginPath();c.ellipse(0,0,r*1.42,r*.36,0,0,PI*2);c.stroke();c.restore();}continue;
   }
   if(o.type==='tower'||o.type==='pylon'){
    const ww=(o.w||1.65)/2,zz=o.z+(o.w||1.6)*.43,xx=o.x,ht=o.h;
    this.poly([[xx-ww,0,zz],[xx+ww,0,zz],[xx+ww,ht,zz],[xx-ww,ht,zz]],o.color);
    this.poly([[xx+ww,0,zz],[xx+ww,0,o.z-ww],[xx+ww,ht,o.z-ww],[xx+ww,ht,zz]],t.structure);
    this.poly([[xx-ww,ht,zz],[xx+ww,ht,zz],[xx+ww,ht,o.z-ww],[xx-ww,ht,o.z-ww]],o.accent);
    for(let y=1.2;y<ht-.5;y+=2){for(let dx=-ww+.65;dx<ww-.24;dx+=1.28)this.poly([[xx+dx,y,zz+.025],[xx+dx+.47,y,zz+.025],[xx+dx+.47,y+.70,zz+.025],[xx+dx,y+.70,zz+.025]],o.accent);}
    if(o.type==='pylon'){this.line([xx,0,zz+.03],[xx,ht,zz+.03],o.accent,2.8);}continue;
   }
   if(o.type==='peak'||o.type==='crystal'||o.type==='rock'){
    const rr=o.r,ht=o.h||rr*1.1,x=o.x,z=o.z,top=o.top||o.color;
    const a=[x-rr,0,z],b=[x+rr,0,z],middle=[x-rr*.15,ht*.68,z+rr*.18],tip=[x+rr*.12,ht,z];
    this.poly([a,middle,tip],o.color);this.poly([middle,b,tip],o.color);this.poly([[x-rr,0,z],middle,[x+rr,0,z],[x+rr*.22,0,z+rr*.66]],o.color);this.poly([[x-rr*.49,ht*.59,z],[x+rr*.47,ht*.58,z],tip],top);
    if(o.volcano){const a2=[x-rr*.22,ht*.95,z],b2=[x+rr*.32,ht*.95,z];this.line(a2,b2,'#ffad38',4);this.line([x,ht*.94,z+.01],[x-rr*.32,ht*.56,z+.1],'#ff7b29',3.6);}continue;
   }
   if(o.type==='palm'){
    const a=[o.x,0,o.z],b=[o.x+.4,o.h*.7,o.z],d=[o.x+.6,o.h,o.z];this.line(a,b,o.color,3.5);this.line(b,d,o.color,3);for(let i=0;i<8;i++){const ang=i/8*PI*2,mid=[o.x+.6+cos(ang)*1.7,o.h+.38,o.z+sin(ang)*1.7],tip=[o.x+.6+cos(ang)*3.4,o.h-1.2,o.z+sin(ang)*3.4];const left=[mid[0]-sin(ang)*.51,mid[1],mid[2]+cos(ang)*.51],right=[mid[0]+sin(ang)*.51,mid[1],mid[2]-cos(ang)*.51];this.poly([d,left,tip,right],o.top);}continue;
   }
  }
 }
 scene(){
  const c=this.ctx,w=this.w,h=this.h,t=worldFor(this.world);let sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,t.sky[0]);sky.addColorStop(.45,t.sky[1]);sky.addColorStop(1,t.sky[2]);c.fillStyle=sky;c.fillRect(0,0,w,h);
  const perspectiveLine=(a,b,col,ww=1)=>this.line(a,b,col,ww);
  if(this.world==='classic'){
  // Far tiers and stadium roof are drawn using projected 3D quadrilaterals.
  for(let row=7;row>=0;row--){let z=-41-row*1.4,y=row*.7+.35;this.poly([[-62,y,z-1.4],[62,y,z-1.4],[62,y,z],[-62,y,z]],row%2?'#224051':'#31495a');this.poly([[-62,y,z],[62,y,z],[62,y-.65,z],[-62,y-.65,z]],'#152f41');}
  for(const a of this.crowd){const p=this.project(a.x,a.y,a.z);if(!p||p[0]<-8||p[0]>w+8||p[1]<-10||p[1]>h)continue;const r=clamp(h/(p[2]*1.7),1.2,5.5);c.fillStyle=a.c;c.fillRect(p[0]-r*.52,p[1]-r*1.1,r*1.04,r*1.2);c.fillStyle=a.skin;c.beginPath();c.arc(p[0],p[1]-r*1.35,r*.32,0,PI*2);c.fill();}
  this.poly([[-64,7,-56],[64,7,-56],[64,6.35,-56],[-64,6.35,-56]],'#294355');
  for(let x=-56;x<=56;x+=8){
   for(const side of [-1,1])perspectiveLine([x,9,-51],[x+4*side,7,-47],'#8596a9',1.5);
   perspectiveLine([x-2.5,6.91,-47],[x+2.5,6.91,-47],'#effaff',3);
  }
  for(let x=-58;x<=58;x+=16)perspectiveLine([x,0,-55],[x,7,-55],'#4e657a',3);
  for(let x of [-50,0,50]){perspectiveLine([x,0,-54],[x,16,-54],'#6f8294',4);this.poly([[x-2.8,16.8,-54],[x+2.8,16.8,-54],[x+2.8,15,-54],[x-2.8,15,-54]],'#293f55');for(let i=0;i<5;i++)for(let j=0;j<2;j++){const a=x-2.5+i*1.04,y=15.18+j*.75;this.poly([[a,y,-53.8],[a+.85,y,-53.8],[a+.85,y+.6,-53.8],[a,y+.6,-53.8]],'#f2f8ff');}}
  for(let d of [-1,1]){for(let row=5;row>=0;row--){let x=d*(60+row*1.5),y=row*.68+.36;this.poly([[x,y,-39],[x+d*1.45,y,-39],[x+d*1.45,y,35],[x,y,35]],row%2?'#203a4e':'#314b5f');this.poly([[x,y,-39],[x,y,35],[x,y-.57,35],[x,y-.57,-39]],'#1a3046');for(let j=0;j<48;j++){if(j%13===0)continue;const q=this.project(x+d*.68,y+.5,-37+j*1.5);if(!q||q[0]<-5||q[0]>w+5||q[1]<0||q[1]>h)continue;const r=clamp(h/(q[2]*1.9),1,5);c.fillStyle=['#cc4650','#e1d79c','#47a6c5','#3f90c9','#315362'][((j*7+row*3)%5)];c.fillRect(q[0]-r*.45,q[1]-r,r*.9,r*1.08);}}}
  }else{this.fantasyBackdrop(t);}
  this.ground(-59,-39,59,39,t.edge,0);this.ground(-56,-37.5,56,37.5,t.rim,.01);
  for(let i=0;i<14;i++){let x=-52.5+i*7.5;this.ground(x,-34,x+7.5,34,t.pitch[i%2],.015);}
  if(this.world!=='classic'){
   for(const z of [-36.7,36.7]){this.line([-55.9,.045,z],[55.9,.045,z],t.accent,3);this.line([-56.7,.045,z+Math.sign(z)*.85],[56.7,.045,z+Math.sign(z)*.85],t.secondary,1.8);}
   for(const x of [-55.9,55.9]){this.line([x,.045,-36.7],[x,.045,36.7],t.accent,3);this.line([x+Math.sign(x)*.8,.045,-37.5],[x+Math.sign(x)*.8,.045,37.5],t.secondary,1.8);}
   // Small luminous runway segments are outside the playing lines.
   for(let q=-50;q<=50;q+=10)for(const z of [-38,38])this.ground(q-1,z-.15,q+1,z+.15,t.secondary,.05);
  }
  // Small, projected grass strands close to the camera. The distant field stays lightweight.
  if(this.world==='classic'||this.world==='island'){
    const gx=Math.round(this.cx/4)*4,gz=Math.round(this.cz/4)*4;for(let i=0;i<520;i++){const x=gx-24+((i*197+31)%479)/10,z=gz-16+((i*109+19)%319)/10;if(Math.abs(x)>52.5||Math.abs(z)>34)continue;const a=this.project(x,.028,z),b=this.project(x+.10,.028,z+.16);if(!a||!b||a[0]<-5||a[0]>w+5||a[1]<0||a[1]>h)continue;c.strokeStyle=i%2?'#b1e6ac20':'#0e3d1d29';c.lineWidth=Math.max(.5,h/a[2]*.018);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
  }
  // White pitch markings use physical world-space locations.
  const line=(x,z,xx,zz)=>perspectiveLine([x,.04,z],[xx,.04,zz],t.mark,Math.max(1.3,this.h*.0023));
  line(-52.5,-34,52.5,-34);line(52.5,-34,52.5,34);line(52.5,34,-52.5,34);line(-52.5,34,-52.5,-34);line(0,-34,0,34);this.circle(0,.04,0,9.15,t.mark,Math.max(1.4,h*.0023));this.circle(0,.05,0,.17,'#fff',1,true);
  for(let d of [-1,1]){const x=52.5*d;for(let [dep,ww] of [[16.5,20.15],[5.5,9.16]]){let xx=(52.5-dep)*d;line(x,-ww,xx,-ww);line(xx,-ww,xx,ww);line(xx,ww,x,ww);}
  this.circle(d*41.5,.045,0,.17,'#fff',1,true);for(let i=0;i<27;i++){let a=-.94+1.88*i/27,bb=-.94+1.88*(i+1)/27;line(d*(41.5-9.15*cos(a)),9.15*sin(a),d*(41.5-9.15*cos(bb)),9.15*sin(bb));}
  for(let z of [-34,34]){perspectiveLine([x,0,z],[x,1.55,z],'#e6fff6',1.4);this.poly([[x,1.55,z],[x,1.55,z-.6*Math.sign(z)],[x,1.23,z-.6*Math.sign(z)],[x,1.23,z]],'#ffce32');}
  }
  const ad=t.ads;for(let i=0;i<18;i++){let x=-54+i*6;this.poly([[x,0,-38],[x+5.8,0,-38],[x+5.8,1,-38],[x,1,-38]],ad[i%ad.length]);this.poly([[x+1,.45,-37.98],[x+4.8,.45,-37.98],[x+4.8,.58,-37.98],[x+1,.58,-37.98]],'#d7eaf6');}
 }
 goal(d){const x=d*52.5,bx=d*54.8,w=3.66,h=2.44;let c='#e5f4f0b2';for(let i=0;i<=22;i++){let z=-w+i*w*2/22;this.line([bx,0,z],[bx,h,z],c,.7);this.line([x,h,z],[bx,h,z],c,.7);}for(let i=0;i<=6;i++){let y=i*h/6;this.line([bx,y,-w],[bx,y,w],c,.7);for(let z of [-w,w])this.line([x,y,z],[bx,y,z],c,.7);}
  for(let z of [-w,w]){this.line([x,0,z],[x,h,z],'#ffffff',2.8);this.line([x,h,z],[bx,h,z],'#c9d9d8',1.7);this.line([bx,0,z],[bx,h,z],'#c9d9d8',1.6);}this.line([x,h,-w],[x,h,w],'#fff',2.8);this.line([bx,h,-w],[bx,h,w],'#cedfdf',1.6);
 }
 drawDetailedAthlete(p,kit,active,owner){
  const c=this.ctx,mat=this.mat,mesh=playerMesh(p,kit,active,owner,rgb(worldFor(this.world).shadow),2),points=[];
  const project=(x,y,z)=>{const w=mat[3]*x+mat[7]*y+mat[11]*z+mat[15];if(w<=.36)return null;return [((mat[0]*x+mat[4]*y+mat[8]*z+mat[12])/w+1)*this.w/2,(1-(mat[1]*x+mat[5]*y+mat[9]*z+mat[13])/w)*this.h/2,w];};
  for(let i=0;i<mesh.length;i+=18){let a=project(mesh[i],mesh[i+1],mesh[i+2]),b=project(mesh[i+6],mesh[i+7],mesh[i+8]),d=project(mesh[i+12],mesh[i+13],mesh[i+14]);if(!a||!b||!d)continue;let area=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);if(Math.abs(area)<.065||Math.max(a[0],b[0],d[0])<0||Math.min(a[0],b[0],d[0])>this.w||Math.max(a[1],b[1],d[1])<0||Math.min(a[1],b[1],d[1])>this.h)continue;let col=[3,4,5].map(k=>Math.round(85*(mesh[i+k]+mesh[i+6+k]+mesh[i+12+k])));points.push({a,b,d,z:(a[2]+b[2]+d[2])/3,color:'rgb('+col.join(',')+')'});}
  points.sort((a,b)=>b.z-a.z);for(const p of points){c.beginPath();c.moveTo(p.a[0],p.a[1]);c.lineTo(p.b[0],p.b[1]);c.lineTo(p.d[0],p.d[1]);c.closePath();c.fillStyle=p.color;c.fill();c.strokeStyle=p.color;c.lineWidth=.35;c.stroke();}
 }
 athlete(p,kit,active,owner){
  const c=this.ctx,x=p.x,z=p.z,pose=playerPose(p,kit,1.30),{appearance:a,local:pt,sides}=pose,ang=pose.ang;
  let foot=this.project(x,0,z),top=this.project(x,2.22*pose.scale,z);if(!foot||!top)return;let scale=hypot(foot[0]-top[0],foot[1]-top[1])/2.22;if(!Number.isFinite(scale)||scale<2||foot[0]<-100||foot[0]>this.w+100||foot[1]<-120||foot[1]>this.h+160)return;
  if((active&&scale>22||scale>35)&&this.detailCount<4){this.detailCount++;this.drawDetailedAthlete(p,kit,active,owner);return;}
  const {shirt,shorts,sock,skin,hair,trim,boots}=a,proj=(v)=>this.project(...pt(...v));
  let shadow=this.project(x+.15,.02,z+.18);if(shadow){const g=c.createRadialGradient(shadow[0],shadow[1],0,shadow[0],shadow[1],scale*.50);g.addColorStop(0,worldFor(this.world).shadow+'a0');g.addColorStop(1,worldFor(this.world).shadow+'00');c.save();c.translate(shadow[0],shadow[1]);c.scale(1,.42);c.translate(-shadow[0],-shadow[1]);c.fillStyle=g;c.beginPath();c.arc(shadow[0],shadow[1],scale*.5,0,2*PI);c.fill();c.restore();}
  if(active)this.circle(x,.045,z,.75,'#cbff43',2.3);if(owner)this.circle(x,.05,z,.92,'#f6f5ce',1.3);
  const shade=(col,f)=>this.color(kitColor(col,f));
  const oval=(v,rx,ry,col)=>{const p=proj(v);if(!p)return;let r=Math.max(1,rx*scale),h=Math.max(1,ry*scale),g=c.createRadialGradient(p[0]-.36*r,p[1]-.35*h,0,p[0],p[1],Math.max(r,h));g.addColorStop(0,shade(col,1.2));g.addColorStop(.57,this.color(col));g.addColorStop(1,shade(col,.58));c.fillStyle=g;c.beginPath();c.ellipse(p[0],p[1],r,h,0,0,2*PI);c.fill();};
  const limb=(aa,bb,ra,rb,col)=>{let p=proj(aa),q=proj(bb);if(!p||!q)return;let dx=q[0]-p[0],dy=q[1]-p[1],d=hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,ar=Math.max(.65,ra*scale),br=Math.max(.55,rb*scale);let g=c.createLinearGradient(p[0]+nx*ar,p[1]+ny*ar,p[0]-nx*ar,p[1]-ny*ar);g.addColorStop(0,shade(col,.62));g.addColorStop(.45,shade(col,1.18));g.addColorStop(1,shade(col,.82));c.fillStyle=g;c.beginPath();c.moveTo(p[0]+nx*ar,p[1]+ny*ar);c.lineTo(q[0]+nx*br,q[1]+ny*br);c.quadraticCurveTo(q[0]+dx/d*br*.5,q[1]+dy/d*br*.5,q[0]-nx*br,q[1]-ny*br);c.lineTo(p[0]-nx*ar,p[1]-ny*ar);c.quadraticCurveTo(p[0]-dx/d*ar*.6,p[1]-dy/d*ar*.6,p[0]+nx*ar,p[1]+ny*ar);c.fill();};
  const leg=l=>{limb(l.hip,l.shortHem,.12,.10,shorts);limb(l.shortHem,l.knee,.10,.074,skin);oval(l.knee,.077,.079,skin);limb(l.knee,l.sockTop,.076,.08,skin);limb(l.sockTop,l.ankle,.082,.052,sock);limb(l.sockTop,lerp(l.sockTop,l.ankle,.12),.084,.084,trim);limb(l.ankle,l.toe,.069,.061,boots);};
  const arm=l=>{oval(l.shoulder,.105,.106,shirt);limb(l.shoulder,l.sleeve,.105,.084,shirt);limb(lerp(l.shoulder,l.sleeve,.83),l.sleeve,.084,.084,trim);limb(l.sleeve,l.elbow,.076,.058,skin);limb(l.elbow,l.wrist,.062,.042,skin);oval(l.hand,.051,.071,a.goalkeeper?[.94,.96,.98]:skin);};
  const ordered=sides.slice().sort((l,r)=>(proj(r.shoulder)?.[2]||0)-(proj(l.shoulder)?.[2]||0));
  leg(ordered[0]);arm(ordered[0]);leg(ordered[1]);
  const f=cos(ang)>0?1:-1;const torso=[[-.27,1.45,.145*f],[.27,1.45,.145*f],[.23,1.22,.16*f],[.195,.99,.135*f],[-.195,.99,.135*f],[-.23,1.22,.16*f]];
  const pc=torso.map(proj);if(pc.every(Boolean)){const xs=pc.map(v=>v[0]),min=Math.min(...xs),max=Math.max(...xs);if(max-min>.5){const g=c.createLinearGradient(min,0,max,0);g.addColorStop(0,shade(shirt,.58));g.addColorStop(.36,shade(shirt,1.22));g.addColorStop(.70,this.color(shirt));g.addColorStop(1,shade(shirt,.67));c.fillStyle=g;c.beginPath();pc.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();c.fill();}}
  limb([-.18,.92,0],[.18,.92,0],.11,.11,shorts);limb([0,1.48,0],[0,1.61,0],.086,.077,skin);
  if(scale>10&&a.number){const num=proj([0,1.25,.177*f]);if(num){c.fillStyle=this.color(trim);c.font='900 '+Math.max(5,scale*.29)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(a.number),num[0],num[1]);}}
  arm(ordered[1]);oval([0,1.765,.005],.125,.166,skin);
  if(a.hairStyle!==1)oval([0,1.86,-.018],.128,.083,hair);
  if(f>0&&scale>15){for(const k of [-1,1])oval([k*.058,1.772,.116],.014,.009,[.08,.06,.05]);oval([0,1.726,.124],.022,.026,skin);}
  if(active){const t=this.project(x,2.21*pose.scale,z);if(t){c.fillStyle='#dbff69';c.strokeStyle='#173918';c.lineWidth=1;c.beginPath();c.moveTo(t[0],t[1]+6);c.lineTo(t[0]-6,t[1]-3);c.lineTo(t[0]+6,t[1]-3);c.closePath();c.fill();c.stroke();}}
 }
 draw(match,teams,dt=1/60,menu=false){const c=this.ctx,ww=this.canvas.clientWidth||innerWidth,hh=this.canvas.clientHeight||innerHeight,scale=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1100000/(ww*hh)));this.w=ww*scale|0;this.h=hh*scale|0;if(this.canvas.width!==this.w||this.canvas.height!==this.h){this.canvas.width=this.w;this.canvas.height=this.h;}let aspect=this.w/this.h;
  const focus=match.players[match.active]||match.ball,weight=this.cam===4?.82:.24;let x=menu?0:clamp(match.ball.x*(1-weight)+focus.x*weight,-48,48),z=menu?0:clamp((match.ball.z*(1-weight)+focus.z*weight)*.82,-28,28);this.cx+=(x-this.cx)*Math.min(1,dt*3.7);this.cz+=(z-this.cz)*Math.min(1,dt*3.7);let eye,target,fov;if(this.cam===1||menu){eye=[menu?-13:0,67,65];target=[0,0,0];fov=aspect<1?75:54;}else if(this.cam===2){eye=[this.cx-2.2,11.5,this.cz+15.5];target=[this.cx,0,this.cz-.5];fov=aspect<1?64:49;}else if(this.cam===3){eye=[this.cx-1.7,6.8,this.cz+10.1];target=[this.cx,1.05,this.cz-.6];fov=aspect<1?67:57;}else if(this.cam===4){eye=[this.cx-2.4,12.3,this.cz+17.1];target=[this.cx,0,this.cz-.7];fov=aspect<1?65:51;}else{eye=[this.cx-2.5,14.7,this.cz+19.5];target=[this.cx,0,this.cz-.8];fov=aspect<1?62:48;}
  this.mat=multiply(perspective(zoomedFov(fov,menu?1:this.zoom),aspect,.15,230),lookAt(eye,target));this.detailCount=0;this.scene();
  if(!menu&&match.settings.penalty&&match.owned?.team===0){const ball=match.ball,aim=match.aim;for(let i=1;i<=16;i++){const t=i/16,p=this.project(ball.x+(52.75-ball.x)*t,ball.y+(aim.y-ball.y)*t+.34*4*t*(1-t),ball.z+(aim.z-ball.z)*t);if(p){c.fillStyle='#d9ff69';c.beginPath();c.arc(p[0],p[1],Math.max(1.4,this.h/p[2]*.047),0,2*PI);c.fill();}}const q=this.project(52.75,aim.y,aim.z);if(q){c.strokeStyle='#ebffa1';c.lineWidth=2;c.beginPath();c.arc(q[0],q[1],7,0,2*PI);c.stroke();}}
  // Sort world-space objects from far to near for depth-correct overlap.
  const things=[];for(let p of match.players)things.push({kind:'p',p,depth:this.project(p.x,0,p.z)?.[2]||0});
  for(let d of [-1,1])things.push({kind:'g',d,depth:this.project(d*52.5,0,0)?.[2]||0});
  const ball=match.ball;things.push({kind:'b',depth:this.project(ball.x,ball.y,ball.z)?.[2]||0});
  const ref={x:clamp(ball.x-8,-43,43),z:clamp(ball.z+7,-29,29),angle:PI/2,team:2,i:4,vx:2,vz:0,phase:match.simTime*8,skin:2,act:0,number:'',id:-1};things.push({kind:'p',p:ref,depth:this.project(ref.x,0,ref.z)?.[2]||0});
  things.sort((a,b)=>b.depth-a.depth);for(let v of things){if(v.kind==='p'){this.athlete(v.p,v.p.team===2?{shirt:[.98,.77,.04],shorts:[.12,.14,.18],sock:[.1,.12,.15]}:teams[v.p.team],v.p.id===match.active&&!menu,match.ball.owner===v.p.id&&!menu);}else if(v.kind==='g')this.goal(v.d);else{const p=this.project(ball.x,ball.y,ball.z),shadow=this.project(ball.x,0,ball.z);if(!p||!shadow)continue;const r=Math.max(2.3,this.h/p[2]*.225);c.fillStyle='#06361c9f';c.beginPath();c.ellipse(shadow[0]+2,shadow[1]+1,r*1.15,r*.55,0,0,2*PI);c.fill();const grad=c.createRadialGradient(p[0]-r*.3,p[1]-r*.3,0,p[0],p[1],r);if(this.ballSkin==='gold'){grad.addColorStop(0,'#fff8b8');grad.addColorStop(.28,'#ffdf60');grad.addColorStop(.72,'#d49714');grad.addColorStop(1,'#956108');}else{grad.addColorStop(0,'#fff');grad.addColorStop(1,'#a7bdce');}c.fillStyle=grad;c.beginPath();c.arc(p[0],p[1],r,0,2*PI);c.fill();c.save();c.beginPath();c.arc(p[0],p[1],r,0,2*PI);c.clip();for(const f of rotatedBallFaces(ball,match.simTime)){if(f.color[0]>.2)continue;const q=f.points.map(a=>this.project(...a));if(q.some(a=>!a))continue;const depth=q.reduce((n,a)=>n+a[2]/q.length,0);if(depth>p[2]+.006)continue;c.fillStyle=this.ballSkin==='gold'?'#996015':'#14202b';c.beginPath();q.forEach((a,i)=>i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1]));c.closePath();c.fill();}c.restore();}}
 }
}
