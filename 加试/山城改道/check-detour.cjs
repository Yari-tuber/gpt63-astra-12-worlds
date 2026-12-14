// Run the same scene batches and movement functions as the page, without WebGL.
globalThis.window=globalThis;
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
// Tiny DOM and renderer stand-ins. Use the project's real geometry, controls,
// scene updates, camera math and route export. No WebGL or frame recording.
const controls=new Map();
globalThis.document={body:{dataset:{}},querySelector(id){
 if(!controls.has(id))controls.set(id,{setAttribute(k,v){this[k]=v},style:{},click(){this.onclick()},textContent:''});
 return controls.get(id)
},querySelectorAll:()=>[]};
Object.assign(globalThis,{location:{search:''},requestAnimationFrame(){},addEventListener(){},innerWidth:960,innerHeight:540,devicePixelRatio:1});
for(const file of ['vendor/three.js','terrain.js','craft.js','render.js','editor.js','tour.js','detour.js','app.js','frames.js']){
 let src=fs.readFileSync(require('node:path').join(__dirname,file),'utf8');
 if(file==='render.js')src=src.replace(/new T.WebGLRenderer.*;/,'{shadowMap:{},setPixelRatio(){},setSize(){},setRenderTarget(){},render(){world?.updateMatrixWorld()}};');
 vm.runInThisContext(src,{filename:file})
}
assert.equal(cityReady,true);
assert.equal(crypto.createHash('sha256').update(JSON.stringify({nodes,edges,landmarks,plots})).digest('hex'),
 'f68cfbb90b8c739272b189dc9e2e4d91b93ddee42e12480b9c92529b5556df9d');
console.log('首稿原路、端点、地标与 153 幢楼坐标及尺寸一致');
function validate(path){
 itinerary=path;
 const end=itinerary.length;
 const samples=[];
 offset=walkS=0;foot=itinerary.point(0);
 for(let i=0;i<=Math.ceil(end/.1);i++){
  let before=foot;
  if(i)moveGuided(.1,0);
  assert.ok(Math.abs(walkS-Math.min(i*.1,end))<1e-6);
  assert.ok(Math.hypot(foot.x-before.x,foot.y-before.y,foot.z-before.z)<.12);
  samples.push({...foot});
  if(spur.includes(roads[foot.edge]))for(const d of [-1.12,-.85,.85,1.12])
   samples.push({...foot,x:foot.x-foot.dz*d,z:foot.z+foot.dx*d});
 }
 const arrived=()=>assert.ok(Math.hypot(foot.x-site.x,foot.y-site.y,foot.z-site.z)<1e-5);
 arrived();
 for(let i=0;i<Math.ceil(end/.1);i++)moveGuided(-.1,0);
 assert.ok(walkS<1e-5);
 for(const e of path.legs){
  const n=Math.ceil(e.l/.1);
  for(let i=0;i<n;i++)assert.ok(moveFree(e.dx*e.l/n,e.dz*e.l/n));
 }
 arrived();
 console.log('自动往返、自由走到茶铺',end.toFixed(2),'m',path.legs.map(e=>e.id));
 checkRoad(samples)
}
function checkRoad(samples){
 const grid=new Map();
 for(const p of samples){
  let key=floor(p.x)*1000+floor(p.z);
  if(!grid.has(key))grid.set(key,[]);grid.get(key).push(p);
 }
 const ray=new T.Ray(new V(),new V(0,1,0)),hit=new V(),a=new V(),b=new V(),c=new V();
 world.updateMatrixWorld();
 world.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry.attributes.color)return;
  let {index,attributes}=o.geometry,p=attributes.position;
  for(let i=0;i<index.count;i+=3){
   a.fromBufferAttribute(p,index.getX(i)).applyMatrix4(o.matrixWorld);
   b.fromBufferAttribute(p,index.getX(i+1)).applyMatrix4(o.matrixWorld);
   c.fromBufferAttribute(p,index.getX(i+2)).applyMatrix4(o.matrixWorld);
   if(!isFinite(a.x+a.y+a.z+b.x+b.y+b.z+c.x+c.y+c.z))throw Error('无效三角形');
   for(let x=floor(min(a.x,b.x,c.x));x<=max(a.x,b.x,c.x);x++)
    for(let z=floor(min(a.z,b.z,c.z));z<=max(a.z,b.z,c.z);z++){
     let list=grid.get(x*1000+z);if(!list)continue;
     for(let q of list){
      ray.origin.set(q.x,q.y-.33,q.z);
      if(ray.intersectTriangle(a,b,c,false,hit)){
       let h=hit.y-q.y;
       if(h<.17)q.floor=true;
       else if(h<1.98)q.blocked=true
      }
     }
    }
  }
 });
 const bad=samples.filter(q=>!q.floor||q.blocked);
 console.log(samples.length,"samples, gaps",samples.filter(q=>!q.floor).length,"blocked",samples.filter(q=>q.blocked).length);
 if(bad.length){console.table(bad.slice(0,15));process.exitCode=1}
}

function underDeck(){
 const p=at(14),eye=new V(p.x,p.y+1.63,p.z);
 world.updateMatrixWorld();
 const hit=new T.Raycaster(eye,new V(0,1,0),0,10).intersectObject(world)[0];
 assert.ok(hit&&hit.point.y>bridge.y-.55&&hit.point.y<bridge.y);
 console.log('桥下抬头',eye.y.toFixed(2),'→',hit.point.y.toFixed(2),'m');
}
underDeck();
const old=[0,1,2,3,4,5,6],alt=[0,7,8,9,10,5,6];
function checkExport(closed){
 const data=cityExport.roadGraph();
 assert.equal(data.bridgeClosed,closed);
 assert.deepEqual(data.routeEdges,closed?alt:old);
 assert.equal(data.edges[3].open,!closed);
 assert.equal(data.edges.length,11);
 assert.equal(gates.visible,closed);
 assert.ok(data.route.every(q=>data.edges[q.edge].open));
 let id=0;
 for(const edge of data.routeEdges){
  const e=data.edges[edge];
  assert.equal(e.from,id);id=e.to;
  assert.ok(Math.abs(data.nodes[id].y-e.y-e.rise)<1e-6)
 }
 assert.equal(id,7);
 assert.equal(data.nodes.filter(n=>data.edges.filter(e=>e.from===n.id||e.to===n.id).length===3).length,2)
}
function throughKeys(closed){
 assert.ok(setBridgeClosed(closed));
 checkExport(closed);
 $('#again').click();
 keys={KeyW:true,ShiftLeft:true};
 let seen=new Set();
 for(let i=0;i<310;i++){
  const p=foot;walking(.1);seen.add(foot.edge);
  assert.ok(hypot(foot.x-p.x,foot.y-p.y,foot.z-p.z)<.75)
 }
 assert.deepEqual([...seen],closed?alt:old);
 assert.ok($('#walkInfo').textContent.includes('已抵达'));
 $('#home').click()
}
console.log('开桥时先走备用梯，再走原桥');
validate(traceRoute(true));validate(traceRoute());checkExport(false);
const before=JSON.stringify(cityExport.colliders()),savedWorld=world;
console.log('关闭后重新寻路');
assert.ok(setBridgeClosed(true));checkExport(true);validate(traceRoute());underDeck();
assert.equal(JSON.stringify(cityExport.colliders()),before);
assert.equal(world,savedWorld);
for(let k of [-1,1]){
 const end=k===1?3:4;
 // Approach both gates from their connecting stairs, then push across and sideways.
 const e=roads[k===1?2:4];
 startWalk(false);itinerary=pathThrough(e.id);
 walkS=k===1?itinerary.length-2:2;foot=itinerary.point(walkS);
 for(let i=0;i<30;i++)moveGuided(.1*k,0);
 assert.ok(hypot(foot.x-nodes[end].x,foot.z-nodes[end].z)<1e-6);
 toggleGuide();
 for(let j of [0,1,-1])for(let i=0;i<80;i++){
  moveFree(.13*k,.074*j);
  assert.ok((foot.x-nodes[end].x)*k<1.55&&foot.edge!==3)
 }
 toggleGuide();
 for(let i=0;i<40;i++)moveGuided(.1*k,0);
 assert.ok((foot.x-nodes[end].x)*k<1.55&&foot.edge!==3);
 assert.ok(collides(bridge.a+15,bridge.b,bridge.y));
 assert.ok(!collides(bridge.a+15,bridge.b,at(14).y));
 $('#home').click()
}
console.log('两端辅助、自由、斜向冲栅均受阻，桥下仍通');
for(const state of [false,true,false])throughKeys(state);
startWalk(false);
for(let i=0;i<140;i++)moveGuided(.1,0);
const pos=()=>[foot.x,foot.y,foot.z],below=pos();
assert.ok(setBridgeClosed(true));assert.deepEqual(pos(),below);
assert.ok(setBridgeClosed(false));assert.deepEqual(pos(),below);
for(let i=0;i<520;i++)moveGuided(.1,0);
assert.equal(foot.edge,3);assert.equal(setBridgeClosed(true),false);clearTimeout(toastTimer);
assert.equal(bridgeClosed,false);$('#home').click();
console.log('键盘开、关、重开均可抵达。桥下原位切换，桥上拒绝封闭');
setBridgeClosed(true);
function review(t){
 const s=seekDetour(t);
 assert.equal(s,clamp(t,0,34));assert.equal(playing,false);
 assert.equal(bridgeClosed,t>=4.6);assert.equal(gates.visible,bridgeClosed);
 return JSON.stringify([camera.matrixWorld.elements,hero.visible&&hero.matrixWorld.elements,wheel.rotation.z,routeInk.visible,filmT])
}
const frames=[-1,0,2,4.6,6,8.7,11.4,14,17.8,20,24,31,34,40].map(t=>[t,review(t)]);
for(const [t,frame] of frames.reverse())assert.equal(review(t),frame);
let prev=0;
for(let i=0;i<=340;i++){
 const s=reviewFrame(i/10),q=itinerary.point(s);
 assert.ok(s>=prev&&s-prev<.71&&q.edge!==3);
 prev=s
}
assert.ok(Math.abs(prev-itinerary.length)<1e-6);
$('#quit').click();checkExport(true);
seekFilm(32);assert.equal(filmT,32);assert.equal(mode,'film');assert.ok(!itinerary.legs.some(e=>e.id===3));
$('#quit').click();setBridgeClosed(false);seekFilm(64);assert.equal(filmT,64);
$('#quit').click();
console.log('34 秒审阅逆序定位一致，行程连续，退出恢复，64 秒跟拍正常');
setBridgeClosed(true);openEditor();closeEditor(false);checkExport(true);
loadCity(presets[1],2718);
assert.equal(spur.length,0);assert.equal(bridgeClosed,false);assert.equal($('#detourTools').hidden,true);
seekFilm(20);assert.ok(hero.visible);$('#home').click();
loadCity(presets[2],2718);assert.equal(spur.length,0);
loadCity(presets[0],300);assert.equal(spur.length,0);
const saved=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'ridges','烟岚渡.json'),'utf8'));
loadCity(saved.plan,saved.seed,true);
sim=buildT+5;growCity();clearTimeout(toastTimer);checkExport(false);
console.log('退出绘制、切城、换种子及按山脊文件重建通过');
