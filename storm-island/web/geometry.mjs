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
export {Batch,perspective,lookAt,multiply,clamp,normalize,cross,sub,dot};
