// Unit test the page logic without a browser or recording a movie.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../'+name,'utf8');
const {solveLens}=require('../lens.js');
async function check(width,height,clean){
 const stub=()=>{},ctx=new Proxy({createLinearGradient:()=>ctx,createRadialGradient:()=>ctx},{get:(o,k)=>o[k]||stub});
 function el(){return {style:{setProperty:stub},getContext:()=>ctx,addEventListener:stub,setAttribute:stub,getAttribute:stub,querySelector:el,setPointerCapture:stub}}
 const elements={};
 for(const [,name] of read('index.html').matchAll(/id="([^"]+)"/g))elements[name]=el();
 const tabs=[el(),el(),el()];
 let params;
 const win={document:{addEventListener:stub,documentElement:{classList:{contains:()=>clean}},getElementById:id=>elements[id],querySelectorAll:()=>tabs},
   performance,innerWidth:width,innerHeight:height,devicePixelRatio:1,solveLens,skyImage:{decode:async()=>{}},addEventListener:stub,requestAnimationFrame:stub,createSpace:()=>p=>params=p};
 win.window=win;
 vm.createContext(win);
 const run=script=>vm.runInContext(script,win);
 run(read('app.js'));
 await win.filmReady;
 const m=run('model');
 const [x,y,u]=run('[X,Y,U]');
 const pair=()=>solveLens(m.x,m.y);
 const b=pair().beta;
 assert(pair().images[1].theta>-.78);
 const p=pair().images[0];
 const input=(a,b)=>({clientX:a,clientY:b,pointerId:1,button:0});
 const drag=(a,b)=>elements.stage.onpointermove(input(a,b));
 elements.stage.onpointerdown(input(x+p.x*u,y-p.y*u));
 drag(x+u*.23,y);
 assert(pair().images[1].theta<-.78);
 drag(x,y);
 elements.stage.onpointerup(input(x,y));
 assert.equal(pair().kind,'ring');
 tabs[2].onclick();
 elements.stage.onpointerdown(input(x+u*.27,y-u*.12));
 elements.stage.onpointerup(input(x,y));
 assert(Math.abs(m.x-.27)<1e-6);
 const test=pair();
 tabs[1].onclick();tabs[0].onclick();
 assert.deepEqual(pair(),test);
 elements.star.onchange({target:{checked:false}});
 assert.equal(params.light,-1);
 elements.bloom.onchange({target:{checked:false}});
 assert.equal(params.halo,0);
 elements.radius.oninput({target:{value:'.08'}});
 assert.equal(params.rho,.08);
 elements.reset.onclick();
 assert.equal(pair().beta,b);
 const times=[0,2,7,9.3,10,11.65,13,14.7,16,17,18.9,20];
 const frames=[];
 for(const t of times){
  await win.seekFilm(t);
  assert.equal(run('mode'),'paused');
  assert.equal(run('clock'),t);
  for(const v of Object.values(params).flat())assert(Number.isFinite(v));
  if(t===7)assert(pair().images[1].theta<-.78);
  if(t===10)assert.equal(params.map,1);
  if(t===13)assert.equal(params.side,1);
  if(t>=18.9)assert.equal(pair().kind,'ring');
  frames.push(JSON.stringify(params));
 }
 for(const t of times.slice().reverse()){
  await win.seekFilm(t);assert.equal(JSON.stringify(params),frames[times.indexOf(t)]);
 }
 console.log('Passed',width,height,clean?'clean':'interactive');
}
(async()=>{for(const size of [[1280,720],[1920,1080],[390,844],[844,390]])for(const flag of [false,true])await check(...size,flag)})();
