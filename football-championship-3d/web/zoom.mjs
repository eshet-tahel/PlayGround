export const MIN_ZOOM=.60, MAX_ZOOM=2.65;
export function limitZoom(value){return Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,Number.isFinite(value)?value:1));}
export function zoomedFov(fovDegrees,zoom=1){
 // Adjust the actual 3D camera lens rather than stretching the finished canvas.
 return 2*Math.atan(Math.tan(fovDegrees*Math.PI/360)/limitZoom(zoom));
}
export class PinchZoom {
 constructor(){this.points=new Map();this.baseline=null;}
 distance(){if(this.points.size!==2)return 0;const [a,b]=this.points.values();return Math.hypot(a.x-b.x,a.y-b.y);}
 start(id,x,y,zoom){if(this.points.size>=2&&!this.points.has(id))return false;this.points.set(id,{x,y});const d=this.distance();this.baseline=d>8?{d,zoom:limitZoom(zoom)}:null;return true;}
 move(id,x,y,zoom){if(!this.points.has(id))return null;this.points.set(id,{x,y});const d=this.distance();if(d<=0)return null;if(!this.baseline){if(d>8)this.baseline={d,zoom:limitZoom(zoom)};return null;}return limitZoom(this.baseline.zoom*d/this.baseline.d);}
 end(id){this.points.delete(id);this.baseline=null;}
 reset(){this.points.clear();this.baseline=null;}
}
