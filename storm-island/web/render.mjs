import {Batch,perspective,lookAt,multiply,clamp} from './geometry.mjs';
import {ground,makeWorld,skins,radius,gear,random} from './engine.mjs';
const {sin,cos,PI,hypot}=Math;
const rgb=(r,g,b)=>[r,g,b], mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const grass=[.20,.61,.30], dark=[.105,.36,.22], sand=[.89,.77,.49], water=[.10,.53,.76], gold=[1,.76,.18], metal=[.13,.19,.25], cloud=[.90,.97,1];
function terrain(b,step=3){const pt=(x,z)=>[x,ground(x,z),z];for(let x=-117;x<117;x+=step)for(let z=-117;z<117;z+=step){let m=hypot(x+1.5,z+1.5),h=ground(x+1.5,z+1.5),col=m>89?mix(sand,water,clamp((m-101)/11,0,1)):mix(grass,[.40,.72,.30],.35+.25*sin(x*.20+z*.18)+.15*cos(z*.9));if(h>5)col=mix(col,[.56,.60,.39],.32);let a=pt(x,z),c=pt(x+step,z),d=pt(x+step,z+step),e=pt(x,z+step);b.quad(a,e,d,c,col)}b.plane(0,-2.0,0,530,530,water);for(let i=0;i<50;i++){let a=i/50*PI*2,r=118+sin(i*1.4)*14;b.line(sin(a)*r,cos(a)*r,sin(a+.025)*r,cos(a+.025)*r,.17,[.59,.89,.96],-1.96)}}
function house(b,o){let {x,z,w,d,h,style}=o,y=ground(x,z),walls=[[.83,.73,.5],[.64,.77,.83],[.87,.55,.28],[.56,.74,.69]][style],roof=[[.56,.16,.22],[.18,.32,.43],[.16,.39,.42],[.48,.26,.58]][style];
 for(let side of [-1,1]){
 b.box(x+side*2.3,y+2.5,z-d/2-.08,1.8,1.55,.18,metal)
 b.box(x+side*2.3,y+2.5,z-d/2-.19,1.55,1.31,.09,[1,.78,.32])
 b.box(x+side*2.3,y+2.5,z-d/2-.25,.1,1.4,.07,metal)}
 b.box(x,y+2.6,z+d/2+.58,2.6,.24,1.4,roof)
 if(style===1){b.tube([x,y+h+2,z],[x,y+h+6,z],.1,.07,metal,5);b.tri([x,y+h+6,z],[x+2,y+h+5.4,z],[x,y+h+4.9,z],gold,1)}
 b.box(x,y+h/2,z,w,h,d,walls);b.box(x,y+.2,z,w+.4,.40,d+.4,[.52,.53,.45]);b.box(x,y+h+.05,z,w+.48,.28,d+.48,[.82,.85,.76]);let a=[x-w/2-.5,y+h+.15,z-d/2-.55],c=[x+w/2+.5,y+h+.15,z-d/2-.55],e=[x+w/2+.5,y+h+.15,z+d/2+.55],f=[x-w/2-.5,y+h+.15,z+d/2+.55],r=[x,y+h+2.35,z-d/2-.55],s=[x,y+h+2.35,z+d/2+.55];b.quad(a,f,s,r,roof);b.quad(c,r,s,e,roof);b.tri(a,r,c,[.70,.62,.51]);b.tri(f,e,s,[.70,.62,.51]);b.box(x+2.4,y+h+1.15,z-1.65,.76,1.8,.76,[.62,.42,.34]);b.box(x,y+1.15,z+d/2+.08,1.45,2.25,.2,[.22,.28,.30]);b.box(x,y+.09,z+d/2+.8,2.0,.15,1.45,[.67,.66,.55]);for(let side of [-1,1]){for(let zz of [-1.9,1.9]){b.box(x+side*(w/2+.055),y+2.9,z+zz,.14,1.55,1.8,[.94,.91,.76]);b.box(x+side*(w/2+.13),y+2.9,z+zz,.15,1.30,1.57,[.16,.46,.62]);b.box(x+side*(w/2+.22),y+2.9,z+zz,.09,1.46,.09,[.96,.94,.84]);}b.box(x+side*2.45,y+2.65,z+d/2+.1,1.65,1.5,.2,[.92,.91,.75]);b.box(x+side*2.45,y+2.65,z+d/2+.22,1.38,1.22,.18,[.18,.50,.65]);b.box(x+side*2.45,y+2.65,z+d/2+.34,.09,1.30,.08,[.92,.91,.75]);}
}
function scenery(b,world,low=false){terrain(b,low?6:3);let rnd=random(57);
 for(let i=0;i<world.obstacles.length;i++){let o=world.obstacles[i],{x,z,h}=o,y=ground(x,z);if(o.type==='house'){house(b,o);continue}
 if(o.type==='tree'&&low){b.tube([x,y,z],[x,y+h*.68,z],.31,.18,[.48,.30,.16],5);b.tube([x,y+h*.35,z],[x,y+h,z],2.3,.03,o.style===1?[.67,.23,.45]:[.11,.44,.29],7);b.tube([x,y+h*.64,z],[x,y+h*1.05,z],1.7,.03,o.style===1?[1,.48,.39]:[.32,.69,.29],7);continue}if(o.type==='tree'){b.disc(x,y+.035,z,1.6,1.2,[.15,.42,.24],12);b.tube([x,y,z],[x+.15,y+h*.68,z],.31,.17,[.47,.28,.15],7);if(o.style===0){for(let j=0;j<3;j++)b.tube([x,y+h*(.28+j*.18),z],[x,y+h*(.82+j*.09),z],2.5-j*.55,.04,mix([.10,.44,.25],[.27,.68,.30],j*.34),9)}else {b.ellipsoid(x,y+h*.69,z,2.1,h*.37,2,[.15,.53,.23],0,9,5);b.ellipsoid(x+.85,y+h*.81,z-.4,1.6,h*.22,1.6,[.33,.68,.23],0,8,4);b.ellipsoid(x-.8,y+h*.63,z+.7,1.6,h*.25,1.6,[.22,.59,.28],0,8,4)}}else{b.ellipsoid(x,y+h*.36,z,1.55,h*.64,1.35,[.43,.51,.56],rnd()*PI,7,4);b.ellipsoid(x+.5,y+.3,z+.75,.7,.65,.65,[.58,.61,.64],0,6,3)}}
 for(let d of (low?world.decoration.filter((_,i)=>i%3===0):world.decoration)){let y=ground(d.x,d.z);if(d.n<.66){for(let j=0;j<3;j++){let xx=d.x+(rnd()-.5)*.7,zz=d.z+(rnd()-.5)*.7;b.tri([xx-.14,y,zz],[xx+.17,y,zz],[xx+.12,y+.46+rnd()*.32,zz+.06],[.31,.69,.19],1)}}else {b.ellipsoid(d.x,y+.18,d.z,.37,.27,.4,[.42,.71,.22],0,6,3);if(d.n>.91)b.ellipsoid(d.x,y+.45,d.z,.15,.14,.15,[.96,.74,.22],0,6,3)}}
 // exteriors: solar tower, bright landmark crystals and docks
 for(let i=0;i<5;i++){let x=-47+(rnd()-.5)*16,z=20+(rnd()-.5)*16,y=ground(x,z);b.tube([x,y,z],[x+.4,y+1.9+rnd()*2,z],.78,.04,[.33,.90,.98],5)}
 for(let i=0;i<6;i++){let x=45+i*3,z=32+i*3,y=Math.max(-.6,ground(x,z));b.box(x,y+.3,z,2.8,.3,4,[.52,.36,.20]);for(let d of [-1,1])b.box(x+d*1.2,y-.4,z,.22,1.8,.22,[.38,.27,.18]);}
 let tx=18,tz=62,ty=ground(tx,tz);b.tube([tx,ty,tz],[tx,ty+11,tz],.52,.3,[.39,.48,.56],8);b.box(tx,ty+10,tz,5.6,.35,5.6,[.24,.33,.42]);b.box(tx,ty+11,tz,4.8,1.8,4.8,[.60,.80,.87]);b.box(tx,ty+12.1,tz,5.5,.34,5.5,[.16,.30,.47]);b.tube([tx,ty+12,tz],[tx,ty+16,tz],.07,.06,[.72,.84,.88],6);b.ellipsoid(tx,ty+16,tz,.25,.25,.25,[1,.22,.22],0,6,4);
 // Volcanic islands and snowcaps beyond the surf
 for(let i=0;i<27;i++){
 let a=i*2.4,x=sin(a)*157,z=cos(a)*157,h=10+28*rnd()
 b.tube([x,-4,z],[x+4,h,z],23,2,[.24,.36,.54],7)
 b.tube([x+3,h*.73,z],[x+4,h+.3,z],8,1.9,cloud,7)}
 // fluffy clouds fixed above island
 for(let i=0;i<(low?7:15);i++){let x=(rnd()-.5)*230,z=(rnd()-.5)*230,y=61+rnd()*15;for(let j=0;j<4;j++)b.ellipsoid(x+(j-1.6)*5,y+sin(j)*1.5,z,6.5,2.4,3.8,cloud,0,8,4)}
}
function actor(b,p,t,me){let x=p.x,z=p.z,y=p.y,a=p.angle,ca=cos(a),sa=sin(a);let {body,accent}=skins[p.skin||0];if(p.flash>0)body=[1,.8,.8];let pt=(xx,yy,zz)=>[x+xx*ca+zz*sa,y+yy,z-xx*sa+zz*ca];let box=(xx,yy,zz,w,h,d,col)=>b.box(...pt(xx,yy,zz),w,h,d,col,a);let oval=(xx,yy,zz,w,h,d,col)=>b.ellipsoid(...pt(xx,yy,zz),w,h,d,col,a,me?10:7,me?6:4);
 const air=Math.min(1,Math.abs(p.vy||0)*.35),swing=air?.35:p.moving?sin(p.walk)*.48:0;
 y+=p.moving&&!air?.065*Math.abs(sin(p.walk)):.02*sin(t*3)
 for(let side of [-1,1]){
 let tail=pt(.45*side,1.03+air*.42,-.55-.15*cos(p.walk))
 b.tri(pt(0,1.76,-.39),pt(.44*side,1.72,-.29),tail,body,1)
 b.tube(pt(.22*side,1.68,-.5),tail,.045,.018,gold,5)
 }
 box(0,1.5,-.49,.25,.27,.08,[.12,.93,1])
 
 b.disc(x,ground(x,z)+.06,z,.72,.61,[.11,.31,.23],12);
 // articulated trousers, boots, kneepads and torso
 for(let s of [-1,1]){let off=s*swing,hip=pt(s*.24,1.02,0),knee=pt(s*.25,.56,off*.48+.05),foot=pt(s*.25,.18+air*.34+Math.max(0,s*cos(p.walk)*.18)*(p.moving?1:0),off);b.tube(hip,knee,.21,.17,[.19,.24,.32],8);b.tube(knee,foot,.19,.12,[.16,.22,.30],7);oval(s*.25,.55,off*.48+.13,.18,.15,.09,accent);box(s*.25,foot[1]-y-.05,off+.11,.36,.24,.54,metal)}
 oval(0,1.39,0,.47,.46,.27,body);box(0,1.02,0,.70,.16,.48,metal);box(0,1.04,.26,.20,.14,.065,gold);
 box(0,1.51,-.30,.62,.64,.22,metal);box(0,1.51,-.43,.41,.42,.07,accent);
 for(let s of [-1,1]){oval(s*.50,1.65,0,.19,.19,.20,accent);let elbow=pt(s*.54,1.33+air*.19,.22-s*swing*.34),hand=pt(s*.32,1.38,.68);b.tube(pt(s*.48,1.65,0),elbow,.13,.13,body,7);b.tube(elbow,hand,.13,.105,metal,7);oval(s*.32,1.38,.67,.12,.12,.13,[.58,.43,.30])}
 oval(0,1.99,0,.30,.35,.27,body);oval(0,2.08,.11,.25,.18,.22,accent);box(0,2.02,.245,.39,.13,.05,[.08,.15,.23]);box(-.11,2.02,.277,.12,.055,.02,[.24,.91,1]);box(.11,2.02,.277,.12,.055,.02,[.24,.91,1]);box(0,2.05,-.24,.12,.04,.07,gold);
 // sci-fi energy emitter, not a real-world weapon
 box(.22,1.41,.70,.27,.27,.72,metal);box(.22,1.41,.91,.30,.17,.30,accent);box(.22,1.41,1.11,.14,.13,.15,[.3,.95,1]);
 if(!me){let r=pt(0,2.59,0);b.tube([r[0],r[1]-.14,r[2]],[r[0],r[1]+.14,r[2]],.15,0,[1,.29,.29],6)}
}
function drawLoot(b,l,t){let y=ground(l.x,l.z)+.5+sin(t*2+l.x)*.13,a=t*.8,co=l.type==='shield'?[.22,.80,1]:l.type==='health'?[.2,.97,.53]:l.type==='wood'?[.82,.57,.26]:l.type==='chest'?gold:gear[l.type]?(l.type==='burst'?[.72,.35,1]:[.20,.83,1]):[.83,.92,1];if(l.type==='chest'||gear[l.type])b.tube([l.x,y,l.z],[l.x,y+3.4,l.z],.09,.015,co,5)
 if(l.type==='health'){b.box(l.x,y,l.z,.24,1,.24,co,a);b.box(l.x,y,l.z,1,.24,.24,co,a);return}
 b.ring(l.x,ground(l.x,l.z)+.065,l.z,.85,.12,co,20);if(l.type==='chest'){b.box(l.x,y,l.z,1.3,.8,.9,[.62,.40,.15],a);b.box(l.x,y+.38,l.z,1.4,.15,.94,gold,a);b.box(l.x,y+.1,l.z,.26,.9,.98,gold,a)}else{b.ellipsoid(l.x,y,l.z,.41,.47,.41,co,a,7,4);b.box(l.x,y,l.z,.21,.22,.95,co,a)}}
function buildMesh(b,s){let y=ground(s.x,s.z),color=[.75,.53,.31];if(s.type==='wall'){b.box(s.x,y+s.h/2,s.z,s.w,s.h,s.d,color);for(let i=0;i<5;i++)b.box(s.x,y+.35+i*.65,s.z,s.w+.065,.08,s.d+.065,[.47,.30,.17]);}else{let f=[sin(s.angle),cos(s.angle)],right=[f[1],-f[0]],pt=(u,v,h)=>[s.x+right[0]*u+f[0]*v,y+h,s.z+right[1]*u+f[1]*v];b.quad(pt(-2.15,-2.15,0),pt(2.15,-2.15,0),pt(2.15,2.15,s.h),pt(-2.15,2.15,s.h),color,1);for(let i=0;i<8;i++){let v=-2.15+i*.55,h=s.h*(i/8);b.tube(pt(-2.18,v,h+.045),pt(2.18,v,h+.045),.035,.035,[.42,.26,.14],4)}for(let u of [-2.1,2.1])b.tube(pt(u,2.1,0),pt(u,2.1,s.h),.09,.09,[.42,.26,.14],4)}}
function hologram(g){
 const views=[g.preview(),g.remotePreview].filter(Boolean)
 if(!views.length)return null
 const all=new Batch()
 for(const view of views){
 if(!view)continue
 const b=new Batch()
 buildMesh(b,view.plan)
 const tint=view.blocked?[1,.08,.17]:[.04,.61,1]
 for(let i=0;i<b.a.length;i+=6){
 const edge=b.a[i+3]<.51
 for(let k=0;k<3;k++)b.a[i+3+k]=edge?.45+.55*tint[k]:tint[k]
 }
 all.a.push(...b.a)
 }
 return all.a
}
export class Renderer{
 constructor(canvas){this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl',{antialias:true,powerPreference:'high-performance',alpha:false});if(!gl)throw Error('המכשיר לא תומך ב-WebGL');const v='attribute vec3 position;attribute vec3 color;uniform mat4 matrix;uniform vec3 eye;varying vec3 c;varying float d;void main(){gl_Position=matrix*vec4(position,1.);c=color;d=distance(position,eye);}';const f='precision mediump float;uniform float opacity;varying vec3 c;varying float d;void main(){float fog=smoothstep(70.,220.,d)*.70;gl_FragColor=vec4(mix(c,vec3(.60,.83,.95),fog),opacity);}';let compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};this.program=gl.createProgram();gl.attachShader(this.program,compile(gl.VERTEX_SHADER,v));gl.attachShader(this.program,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));gl.useProgram(this.program);this.opacity=gl.getUniformLocation(this.program,"opacity");gl.uniform1f(this.opacity,1);this.pos=gl.getAttribLocation(this.program,'position');this.col=gl.getAttribLocation(this.program,'color');this.matrix=gl.getUniformLocation(this.program,'matrix');this.eye=gl.getUniformLocation(this.program,'eye');this.static=gl.createBuffer();this.dynamic=gl.createBuffer();let b=new Batch();scenery(b,makeWorld());this.n=b.a.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,this.static);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.a),gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.48,.76,.97,1);}
 bind(buffer){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.col);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.col,3,gl.FLOAT,false,24,12)}
 draw(g,menu=false){let gl=this.gl,w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,k=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1050000/(w*h)));let W=Math.max(1,Math.floor(w*k)),H=Math.max(1,Math.floor(h*k));if(this.canvas.width!==W||this.canvas.height!==H){this.canvas.width=W;this.canvas.height=H;}gl.viewport(0,0,W,H);let p=g.player,a=g.yaw,fx=sin(a),fz=cos(a),eye,target;
 if(menu){let t=performance.now()*.00007;eye=[sin(t)*55,33,cos(t)*55];target=[0,2,-14]}else if(g.state==='drop'){eye=[p.x-fx*12,p.y+8,p.z-fz*12];target=[p.x+fx*11,p.y-12,p.z+fz*11]}else{({eye,target}=g.camera())}
 let mat=multiply(perspective((W/H<1?77:62)*PI/180,W/H,.09,350),lookAt(eye,target));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.uniformMatrix4fv(this.matrix,false,mat);gl.uniform3fv(this.eye,eye);this.bind(this.static);gl.drawArrays(gl.TRIANGLES,0,this.n);
 const b=new Batch();if(!menu){if(p.alive&&(g.state==="drop"||g.boom>1.3))actor(b,p,g.time,true);for(let bot of g.bots)if(bot.alive&&hypot(bot.x-p.x,bot.z-p.z)<100)actor(b,bot,g.time,false);if(g.state==='drop'){let y=p.y+3.5;for(let i=0;i<10;i++){let a=i/10*2*PI,c=(i+1)/10*2*PI;b.tri([p.x,y+1.1,p.z],[p.x+2.8*cos(a),y,p.z+2.8*sin(a)],[p.x+2.8*cos(c),y,p.z+2.8*sin(c)],i%2?[.20,.81,.96]:[.92,.97,1],1);if(i%2===0)b.tube([p.x+2.8*cos(a),y,p.z+2.8*sin(a)],[p.x,p.y+1.7,p.z],.035,.035,[.94,.96,.99],4)}}for(let l of g.loot)if(hypot(l.x-p.x,l.z-p.z)<100)drawLoot(b,l,g.time);for(let s of g.structures)buildMesh(b,s);for(let e of g.effects){b.tube([e.from.x,e.from.y,e.from.z],[e.to.x,e.to.y,e.to.z],.055,.025,e.color,5);b.ellipsoid(e.to.x,e.to.y,e.to.z,.14,.14,.14,e.color,0,5,3)}}
 let r=g.storm;for(let i=0;i<100;i++){let a=i/100*PI*2,c=(i+1)/100*PI*2,x=sin(a)*r,z=cos(a)*r,X=sin(c)*r,Z=cos(c)*r,y=ground(x,z)+.15,Y=ground(X,Z)+.15;b.quad([x,y,z],[X,Y,Z],[X,Y+.29,Z],[x,y+.29,z],[.64,.30,1],1);b.quad([x,y+5,z],[X,Y+5,Z],[X,Y+5.16,Z],[x,y+5.16,z],[.88,.52,1],1);if(i%3===0)b.tube([x,y,z],[x,y+7,z],.09,.09,[.69,.39,.98],5)}
 let data=new Float32Array(b.a);this.bind(this.dynamic);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/6)
 const ghost=!menu&&hologram(g)
 if(ghost){
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(ghost),gl.DYNAMIC_DRAW)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.uniform1f(this.opacity,.33);gl.drawArrays(gl.TRIANGLES,0,ghost.length/6)
 gl.disable(gl.BLEND);gl.uniform1f(this.opacity,1)
 }}
}
// CPU perspective rasterization fallback: identical world coordinates and gameplay.
export class SoftwareRenderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas unavailable');let b=new Batch();scenery(b,makeWorld(),true);this.static=new Float32Array(b.a);this.mode='software';this.last=0;}
 draw(g,menu=false){let now=performance.now();if(now-this.last<(menu?65:28))return;this.last=now;const c=this.ctx,ww=this.canvas.clientWidth||innerWidth,hh=this.canvas.clientHeight||innerHeight,scale=Math.min(1,Math.sqrt(520000/(ww*hh)));let w=Math.max(1,ww*scale|0),h=Math.max(1,hh*scale|0);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
 let p=g.player,a=g.yaw,fx=sin(a),fz=cos(a),eye,target;if(menu){let t=now*.00007;eye=[sin(t)*55,33,cos(t)*55];target=[0,2,-14]}else if(g.state==='drop'){eye=[p.x-fx*12,p.y+8,p.z-fz*12];target=[p.x+fx*11,p.y-12,p.z+fz*11]}else{({eye,target}=g.camera())}
 const mat=multiply(perspective((w/h<1?77:62)*PI/180,w/h,.09,350),lookAt(eye,target));if(!this.frame||this.frame.width!==w||this.frame.height!==h){
 this.frame=c.createImageData(w,h);this.pixels=new Uint32Array(this.frame.data.buffer);this.depth=new Float32Array(w*h)
 }
 let behind=null,pixels=this.pixels,depth=this.depth;depth.fill(0)
 for(let y=0;y<h;y++){let u=Math.min(1,y/h*1.85);pixels.fill(0xff000000|((220+30*u)<<16)|((143+90*u)<<8)|(57+133*u),y*w,(y+1)*w)}
 const project=(x,y,z)=>[mat[0]*x+mat[4]*y+mat[8]*z+mat[12],mat[1]*x+mat[5]*y+mat[9]*z+mat[13],mat[3]*x+mat[7]*y+mat[11]*z+mat[15]];
 // Scan rows between the long edge and each short edge. Reciprocal depth is affine in screen space.
 function blend(bg,fg){
 const k=((fg>>>8)&255)>190?.71:.42
 const channel=n=>(((bg>>>n)&255)*(1-k)+((fg>>>n)&255)*k)|0
 return 0xff000000|channel(0)|(channel(8)<<8)|(channel(16)<<16)
 }
 function raster(a,b,d,color){
 if(a[1]>b[1])[a,b]=[b,a];if(b[1]>d[1])[b,d]=[d,b];if(a[1]>b[1])[a,b]=[b,a]
 let top=Math.max(0,Math.ceil(a[1])),bottom=Math.min(h,Math.ceil(d[1]))
 if(top>=bottom)return
 let dx=(d[0]-a[0])/(d[1]-a[1]),dz=(d[2]-a[2])/(d[1]-a[1])
 for(let y=top;y<bottom;y++){
 let l=y<b[1]?a:b,r=y<b[1]?b:d,t=(y-l[1])/(r[1]-l[1])
 let x1=a[0]+dx*(y-a[1]),z1=a[2]+dz*(y-a[1]),x2=l[0]+t*(r[0]-l[0]),z2=l[2]+t*(r[2]-l[2])
 let left=Math.max(0,Math.ceil(Math.min(x1,x2))),right=Math.min(w,Math.ceil(Math.max(x1,x2)))
 if(left>=right)continue
 let step=(z2-z1)/(x2-x1),z=z1+(left-x1)*step
 for(let j=y*w+left,end=y*w+right;j<end;j++,z+=step)if(z>depth[j]){depth[j]=z;pixels[j]=behind?blend(behind[j],color):color}
 }}
 function collect(arr){
 for(let i=0;i<arr.length;i+=18){
 let A=project(arr[i],arr[i+1],arr[i+2]),B=project(arr[i+6],arr[i+7],arr[i+8]),C=project(arr[i+12],arr[i+13],arr[i+14])
 if(Math.max(A[2],B[2],C[2])<.15)continue
 if(A[0]>A[2]&&B[0]>B[2]&&C[0]>C[2]||A[0]<-A[2]&&B[0]<-B[2]&&C[0]<-C[2]||A[1]>A[2]&&B[1]>B[2]&&C[1]>C[2]||A[1]<-A[2]&&B[1]<-B[2]&&C[1]<-C[2])continue
 let poly=[A,B,C],fog=clamp(((A[2]+B[2]+C[2])/3-38)/130,0,.8)
 if(Math.min(A[2],B[2],C[2])<.15){let out=[];for(let j=0;j<3;j++){let q=poly[j],r=poly[(j+1)%3],n=q[2]>=.15,m=r[2]>=.15;if(n)out.push(q);if(n!==m){let t=(.15-q[2])/(r[2]-q[2]);out.push([q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t,.15])}}poly=out}
 for(let q of poly){q[2]=1/q[2];q[0]=(q[0]*q[2]+1)*w/2-.5;q[1]=(1-q[1]*q[2])*h/2-.5}
 let k=255*(1-fog),color=0xff000000|(arr[i+3]*k+165*fog)|((arr[i+4]*k+217*fog)<<8)|((arr[i+5]*k+246*fog)<<16)
 for(let j=2;j<poly.length;j++)raster(poly[0],poly[j-1],poly[j],color)
 }}
 collect(this.static);let b=new Batch();if(!menu){if(p.alive&&(g.state==="drop"||g.boom>1.3))actor(b,p,g.time,true);for(let bot of g.bots)if(bot.alive&&hypot(bot.x-p.x,bot.z-p.z)<45)actor(b,bot,g.time,false);for(let l of g.loot)if(hypot(l.x-p.x,l.z-p.z)<55)drawLoot(b,l,g.time);for(let s of g.structures)buildMesh(b,s);for(let e of g.effects)b.tube([e.from.x,e.from.y,e.from.z],[e.to.x,e.to.y,e.to.z],.055,.025,e.color,4);if(g.state==='drop'){let y=p.y+3.5;for(let i=0;i<10;i++){let a=i/10*2*PI,d=(i+1)/10*2*PI;b.tri([p.x,y+1.1,p.z],[p.x+2.8*cos(a),y,p.z+2.8*sin(a)],[p.x+2.8*cos(d),y,p.z+2.8*sin(d)],i%2?[.20,.81,.96]:[.92,.97,1],1);}}}
 let r=g.storm;for(let i=0;i<72;i++){let a=i/72*PI*2,d=(i+1)/72*PI*2,x=sin(a)*r,z=cos(a)*r,X=sin(d)*r,Z=cos(d)*r,y=ground(x,z)+.15,Y=ground(X,Z)+.15;b.quad([x,y,z],[X,Y,Z],[X,Y+.32,Z],[x,y+.32,z],[.72,.32,1],1);b.quad([x,y+5,z],[X,Y+5,Z],[X,Y+5.16,Z],[x,y+5.16,z],[.88,.52,1],1);if(i%3===0)b.tube([x,y,z],[x,y+7,z],.10,.10,[.69,.39,.98],4)}collect(b.a)
 const ghost=!menu&&hologram(g)
 if(ghost){
 if(this.back?.length!==pixels.length)this.back=new Uint32Array(pixels.length)
 behind=this.back;behind.set(pixels);collect(ghost)
 }
 c.putImageData(this.frame,0,0)
 }
}
