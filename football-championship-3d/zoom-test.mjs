import assert from 'node:assert/strict';import {PinchZoom,zoomedFov,MIN_ZOOM,MAX_ZOOM} from './web/zoom.mjs';
let p=new PinchZoom();p.start(1,100,100,1);assert.equal(p.move(1,105,100,1),null);
p.start(2,205,100,1);assert.ok(Math.abs(p.move(2,305,100,1)-2)<1e-6);
assert.equal(p.move(2,1000,100,2),MAX_ZOOM);assert.equal(p.move(2,115,100,2),MIN_ZOOM);
p.end(2);assert.equal(p.move(1,106,100,1),null);p.start(3,206,100,1.6);assert.ok(Math.abs(p.move(3,256,100,1.6)-2.4)<1e-6);
p.reset();assert.equal(p.points.size,0);assert.ok(zoomedFov(48,2)<zoomedFov(48,1));assert.ok(zoomedFov(48,.7)>zoomedFov(48,1));console.log('PASS: two-touch pinch spread/shrink, clamps, same-gesture reversal, lift/re-anchor, camera lens');
