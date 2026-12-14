const assert = require('node:assert/strict');
const {solveLens} = require('../lens.js');
assert.deepEqual(solveLens(0,0),{kind:'ring', beta:0, radius:1});
assert.throws(()=>solveLens(Infinity,1),TypeError);
for(const [x,y] of [[1,0],[0,1],[-1,0],[-.3,.4],[.3,-.4],[1e-12,0],[1e6,-1e5]]){
 const {images,beta}=solveLens(x,y);
 const [p,m]=images;
 assert(p.theta>0 && m.theta<0);
 assert(Math.abs(p.theta*m.theta + 1)<1e-14);
 for (const pt of images){
   assert(Math.abs(pt.residual)<1e-14*(1+beta));
   const factor=1-1/(pt.x*pt.x+pt.y*pt.y);
   assert(Math.hypot(pt.x*factor-x,pt.y*factor-y)<1e-14*(1+beta));
 }
}
console.log('Lens tests passed');
