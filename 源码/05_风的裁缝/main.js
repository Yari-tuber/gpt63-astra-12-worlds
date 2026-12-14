const drape=new Drape();
for(let n=0;n<90;n++)drape.step();drape.t=0;
const states=[drape.state()];
const home=()=>({eye:[3.25,4.4,19.7],target:[0,5.59,0],fov:41});
function filmCam(t){
 const p=drape.p,at=(x,y)=>Array.from(p.slice(3*(x+y*W),3*(x+y*W)+3));
 if(t<7){
  let theta=-2.378+.079*smooth(0,2.65,t);
  let u=(1070+212*Math.cos(theta))/2400*88,v=(579+212*Math.sin(theta))/2000*72;
  function weights(x){return [(1-x)**3/6,(4-6*x*x+3*x*x*x)/6,(4-6*(1-x)**2+3*(1-x)**3)/6,x**3/6]}
  function sample(x,y){
   let a=weights(x%1),b=weights(y%1),q=[0,0,0];
   for(let j=0;j<4;j++)for(let i=0;i<4;i++)q=add(q,mul(at(Math.floor(x)+i-1,Math.floor(y)+j-1),a[i]*b[j]));
   return q
  }
  const focus=sample(u,v),normal=norm(cross(sub(sample(u,v+.2),sample(u,v-.2)),sub(sample(u+.2,v),sample(u-.2,v))));
  let s=smooth(2.52,6.42,t),a=smooth(1.35,6.75,t),z=.185+.062*t+19.8*a*a;
  let target=add(mul(focus,1-s),mul([0,5.59,0],s));
  let tilt=add(mul(normal,.44),[-.16,.1,.56]);
  let dir=norm(add(mul(tilt,1-s),mul([.165,-.062,1],s)));
  return {target,eye:add(target,mul(dir,z)),fov:41}
 }
 if(t<10)return {eye:[-4.3+.76*(t-7),1.87,8.53],target:[(t-8.25)*.89,2.66,0],fov:37};
 if(t<14.6)return {eye:[10.25-.69*(t-10),5.9,10.63+1.14*(t-10)],target:[1.65,5.74,0],fov:36+6*smooth(11.55,14.5,t)};
 let a=smooth(14.6,20,t);
 return {eye:[-2.94+3.25*a,3.16-1.88*a,18.9-14.65*a],target:[0,5.08-3.91*a,0],fov:42}
}
// Checkpoints every second contain both Verlet buffers and the moving grip.
let simulated=-1;
function advance(n){
 if(simulated<0||simulated>n||Math.min(states.length-1,Math.floor(n/60))*60>simulated){
  let s=Math.min(states.length-1,Math.floor(n/60));drape.load(states[s]);simulated=s*60
 }
 while(simulated<n){
  drape.step(true);simulated++;
  if(simulated%60===0&&!states[simulated/60])states.push(drape.state())
 }
}

// INTERFACE
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search);
let mode='live',cam=home(),debug=false,reverse=false,drag=null,barGoal=drape.bars.slice(),now=0,then=performance.now(),debt=0;
const fields=[0,1,2,3].map(i=>$('b'+i));
function level(el){el.style.setProperty('--progress',100*(el.value-el.min)/(el.max-el.min)+'%')}
function readBars(){fields.forEach((el,i)=>{el.value=barGoal[i];level(el)})}
function draw(){
 if(mode!=='live'){
  advance(clamp(Math.round(now*60),0,1200));
  cam=filmCam(simulated/60);barGoal=drape.bars.slice();readBars()
 }
 render(drape,cam,mode!=='live',debug);
 const play=mode==='play',live=mode==='live';
 $('clock').textContent='00:'+String(Math.floor(now+.0001)).padStart(2,'0');
 $('scrub').value=now;level($('scrub'));
 $('play').lastElementChild.textContent=play?'暂停短片':live?'播放短片':now>=20?'重播短片':'继续播放';
 $('symbol').setAttribute('d',play?'M6 4H10V20H6ZM14 4H18V20H14Z':'M7 4L21 12L7 20Z');
 $('hint').style.visibility=live?'visible':'hidden';
 $('wind').classList.toggle('on',drape.wind<0);$('back').classList.toggle('on',reverse);
 $('back').lastElementChild.textContent=reverse?'正面':'背面';$('wire').classList.toggle('on',debug)
}
function takeOver(){
 if(mode==='live')return;
 mode='live';simulated=-1;drape.pin=null;drag=null;now=0;debt=0;drape.wind=drape.wind<0?-1:1
}
function closePanels(){
 $('barsPanel').hidden=$('guide').hidden=true;$('bars').classList.remove('on')
}
window.seekFilm=function(t){
 mode='still';drag=null;reverse=false;now=clamp(Number(t)||0,0,20);debt=0;
 if(query.get('clean')==='1')debug=false;
 draw()
};
function playPause(){
 if(mode==='play'){mode='still'}
 else{
  if(mode==='live'||now>=20)now=0;
  drag=null;reverse=false;mode='play';closePanels();then=performance.now()
 }
 draw()
}
$('play').onclick=playPause;
$('scrub').oninput=e=>window.seekFilm(e.target.value);
$('reset').onclick=()=>{
 takeOver();drag=null;drape.load(states[0]);simulated=-1;barGoal=drape.bars.slice();
 debug=reverse=false;cam=home();readBars();closePanels();draw()
};
$('back').onclick=()=>{
 takeOver();reverse=!reverse;cam=reverse?{eye:[-1.5,5.4,-10.26],target:[0,5.7,0],fov:65}:home();draw()
};
$('wire').onclick=()=>{debug=!debug;draw()};
$('wind').onclick=()=>{takeOver();drape.wind*=-1;draw()};
$('bars').onclick=()=>{
 const open=$('barsPanel').hidden;closePanels();$('barsPanel').hidden=!open;$('bars').classList.toggle('on',open)
};
fields.forEach((el,i)=>el.oninput=()=>{takeOver();barGoal[i]=+el.value;level(el)});
$('barReset').onclick=()=>{takeOver();barGoal=states[0][2].slice();readBars()};
$('help').onclick=()=>{let open=$('guide').hidden;closePanels();$('guide').hidden=!open};
$('close').onclick=closePanels;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
$('hide').onclick=()=>{$('ui').hidden=!$('ui').hidden};
window.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
 const id=({' ':'play',w:'wind',b:'bars',v:'back',g:'wire',h:'hide',f:'full',r:'reset',escape:'close'})[e.key.toLowerCase()];
 if(id){e.preventDefault();$(id).click()}
});
function ray(x,y){return add(camera.forward,add(mul(camera.right,x*2/innerWidth-1),mul(camera.up,1-y*2/innerHeight)))}
function hit(x,y){
 const p=drape.p,v=ray(x,y),eye=camera.eye;
 let dist=Infinity,index=-1;
 function triangle(i,j,k){
  let a=p.subarray(i,i+3),b=sub(Array.from(p.subarray(j,j+3)),a),c=sub(Array.from(p.subarray(k,k+3)),a);
  let h=cross(v,c),det=dot(b,h);if(Math.abs(det)<1e-9)return;
  let s=sub(eye,a),u=dot(s,h)/det;if(u<0||u>1)return;
  let q=cross(s,b),w=dot(v,q)/det;if(w<0||u+w>1)return;
  let z=dot(c,q)/det;
  if(z>.01&&z<dist){dist=z;index=1-u-w>Math.max(u,w)?i:u>w?j:k}
 }
 for(let i=(W+1)*3;i<N*3;i+=3)if(i%(W*3)){
  triangle(i,i-3,i-W*3);triangle(i-3,i-W*3,i-(W+1)*3)
 }
 return {k:index,dist}
}
function orbit(yaw,tilt,rad){
 const d=[Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)];
 let limits=[11.02,13.02,21];
 for(let i=0;i<3;i++)if(Math.abs(d[i])>.001)rad=Math.min(rad,((d[i]>0?limits[i]:[-11.02,.24,-10.68][i])-cam.target[i])/d[i]);
 cam.eye=add(cam.target,mul(d,Math.max(.112,rad)))
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(drag)return;
 let x=e.clientX,y=e.clientY,{k,dist}=e.button===0&&!e.shiftKey?hit(x,y):{k:-1};
 takeOver();canvas.setPointerCapture(e.pointerId);
 if(k>=0){
  if(k<3*W)k+=W*3;
  let start=Array.from(drape.p.slice(k,k+3));
  drape.pin={k,pos:start.slice()};
  drag={id:e.pointerId,x,y,start,dist,goal:add(start,mul(camera.forward,-Math.min(.48,dist*.51)))}
 }else{
  let d=sub(cam.eye,cam.target),rad=Math.hypot(...d);
  drag={id:e.pointerId,x,y,rad,yaw:Math.atan2(d[0],d[2]),tilt:Math.asin(d[1]/rad)}
 }
};
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(drag.start){
  let v=sub(ray(e.clientX,e.clientY),ray(drag.x,drag.y)),length=drag.dist*Math.hypot(...v);
  let pull=add(mul(v,drag.dist),mul(camera.forward,-Math.min(2.5,.31+length*.65,drag.dist*.57)));
  drag.goal=add(drag.start,mul(pull,Math.min(1,4.6/Math.hypot(...pull))));
  drag.goal[1]=clamp(drag.goal[1],.12,11.7);
 }else orbit(drag.yaw-dx*.007,clamp(drag.tilt+dy*.005,-1.18,1.18),drag.rad)
};
function release(e){
 if(drag?.id!==e.pointerId)return;
 drag=null;drape.pin=null
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(drag)return;takeOver();
 let d=sub(cam.eye,cam.target),rad=Math.hypot(...d);
 const z=Math.exp(clamp(e.deltaY,-160,160)*.0019);
 if(z<1){
  const {dist}=hit(e.clientX,e.clientY);
  if(isFinite(dist)){
   let q=add(cam.eye,mul(ray(e.clientX,e.clientY),dist));
   const shift=mul(sub(q,cam.target),1-z);
   cam.target=add(cam.target,shift);cam.eye=add(cam.eye,shift)
  }
 }
 orbit(Math.atan2(d[0],d[2]),Math.asin(d[1]/rad),clamp(rad*z,.145,22))
},{passive:false});
function tick(ts){
 const elapsed=(ts-then)*.001;then=ts;
 if(mode==='play'){
  now=clamp(now+Math.max(0,elapsed),0,20);
  if(now>=20)mode='still';draw()
 }else if(mode==='live'){
  debt+=clamp(elapsed,0,.084);
  if(debt>=dt){
   while(debt>=dt){
    debt-=dt;
    if(drape.pin&&drag?.goal){
     let f=sub(drag.goal,drape.pin.pos);
     drape.pin.pos=add(drape.pin.pos,mul(f,Math.min(.44,.108/Math.max(.001,Math.hypot(...f)))))
    }
    for(let j=0;j<4;j++)drape.bars[j]+=clamp(barGoal[j]-drape.bars[j],-.044,.044);
    drape.step()
   }
   draw()
  }
 }
 requestAnimationFrame(tick)
}
window.onresize=draw;
readBars();
if(query.get('clean')==='1'){window.seekFilm(0);if(!query.has('paused'))playPause()}
else draw();
then=performance.now();requestAnimationFrame(tick);
