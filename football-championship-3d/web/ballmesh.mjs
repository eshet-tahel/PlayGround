// A regulation-style soccer ball: truncated icosahedron with 12 pentagons,
// 20 hexagons, and visible seams in the textured three-dimensional model.
const {sqrt,hypot,cos,sin}=Math, phi=(1+sqrt(5))/2;
const vv=[[0,1,phi],[0,-1,phi],[0,1,-phi],[0,-1,-phi],[1,phi,0],[-1,phi,0],[1,-phi,0],[-1,-phi,0],[phi,0,1],[phi,0,-1],[-phi,0,1],[-phi,0,-1]];
const adj=vv.map((p,i)=>vv.map((q,j)=>i!==j&&hypot(...q.map((v,k)=>v-p[k]))<2.01?j:-1).filter(j=>j>=0));
const unit=p=>{let r=hypot(...p);return p.map(v=>v/r);};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const faceVertex=(i,j)=>unit(vv[i].map((v,k)=>(2*v+vv[j][k])/3));
const sortFace=pts=>{const center=unit(pts.reduce((a,p)=>a.map((v,k)=>v+p[k]),[0,0,0])),u=unit(cross(center,Math.abs(center[1])>.9?[1,0,0]:[0,1,0])),v=cross(center,u);return pts.sort((a,b)=>Math.atan2(dot(a,v),dot(a,u))-Math.atan2(dot(b,v),dot(b,u)));};
const faces=[];
for(let i=0;i<vv.length;i++)faces.push({color:[.055,.07,.095],points:sortFace(adj[i].map(j=>faceVertex(i,j)))});
for(let i=0;i<vv.length;i++)for(let j of adj[i])if(j>i)for(let k of adj[j])if(k>j&&adj[i].includes(k))faces.push({color:[.97,.98,.955],points:sortFace([faceVertex(i,j),faceVertex(j,i),faceVertex(j,k),faceVertex(k,j),faceVertex(k,i),faceVertex(i,k)])});
export const soccerFaces=faces;
export function rotatedBallFaces(ball,time){
 const a=time*3.4,b=time*1.75,c=cos(a),s=sin(a),cc=cos(b),ss=sin(b),r=.225;
 const tr=p=>{let x=p[0]*c+p[2]*s,z=-p[0]*s+p[2]*c,y=p[1];return [ball.x+r*x,ball.y+r*(y*cc-z*ss),ball.z+r*(y*ss+z*cc)];};
 return faces.map(f=>({color:f.color,points:f.points.map(tr)}));
}
