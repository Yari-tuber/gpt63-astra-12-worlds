'use strict';
const $=id=>document.getElementById(id), stage=$('stage'), canvas=$('space'), overlay=$('overlay'), ctx=overlay.getContext('2d'), clean=document.documentElement.classList.contains('clean');
const tabs=Array.from(document.querySelectorAll('[data-view]'));
const tau=Math.PI*2, clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const at=(t,a,b)=>ease((t-a)/(b-a));
const mix=(a,b,f)=>a+(b-a)*f;
const model={x:0,y:0,rho:.035,star:true,halo:true,view:0};
let W,H,X,Y,U,dpr,drawSpace,clock=0,film=0,mode='free',map=0,side=0;
let drag=null,pristine=true,snap=null,startAngle=.375,initial=1.16;
let lastStamp=performance.now(),lastPaint=-100,ready=false;
const source=(b,a)=>{model.x=b*Math.cos(a)||0;model.y=b*Math.sin(a)||0};
const view=v=>{
 model.view=v;
 map=+(v===2);side=+(v===1);
 tabs.forEach((el,i)=>{if(el.getAttribute('aria-pressed')!==String(v===i))el.setAttribute('aria-pressed',v===i)});
};
function resize(){
 W=innerWidth;H=innerHeight;
 dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3400000/(W*H)));
 for(const el of [canvas,overlay]){el.width=Math.round(W*dpr);el.height=Math.round(H*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const narrow=W<=880&&H>600;
 X=W*.5;Y=H*(clean?.5:narrow?.46:.465);
 U=Math.min(H*(clean?.357:narrow?.275:.323),W*(W<H?.304:.259));
 // Rotate the opening composition on narrow screens.
 startAngle=W<H?1.15:.375;
 initial=W<H?Math.min(1.16,Math.max(.58,(Y-135)/U-.56)):1.16;
 if(pristine)source(initial,startAngle);
 if(mode!=='free')choreography(film);
 render();
}
function brightness(t){
 // Incommensurate sinusoids plus short, unevenly spaced pulses.
 let p=.26+.084*Math.sin(5.1*t)+.072*Math.sin(2.17*t+1.5)+.033*Math.sin(14.16*t);
 for(let i=Math.floor(t)-2;i<=Math.floor(t)+1;i++){
  const peak=i+.46+.31*Math.sin(i*2.34+1.13)+.10*Math.cos(i*1.39);
  const width=.115+.055*Math.sin(i*717.17);
  p+=(.66+.14*Math.cos(i*1.72))*Math.exp(-((t-peak)**2)/(width*width));
  p+=.245*Math.exp(-((t-peak-.29)**2)/.008);
 }
 return clamp(p,.09,1);
}
function choreography(t){
 const approach=at(t,2.55,6.8),reveal=at(t,6.8,9.2);
 const b=mix(initial,.335,approach)-.047*reveal;
 const a=startAngle-.64*approach+.75*reveal+.45*at(t,14.9,17.6);
 source(b*(1-at(t,15.45,18.45)),a);
 view(t<9.35||t>=14.65?0:t<11.65?2:1);
 map=at(t,9.05,9.65)*(1-at(t,11.35,11.95));
 side=at(t,11.35,11.95)*(1-at(t,14.35,14.95));
}
function render(){
 if(!ready)return;
 const res=solveLens(model.x,model.y),l=brightness(clock);
 const drift=[.64*Math.sin(clock*.099-.33),.16*Math.sin(clock*.135+.3)];
 drawSpace({size:[canvas.width,canvas.height],center:[X*dpr,(H-Y)*dpr],unit:U*dpr,beta:[model.x,model.y],drift,rho:model.rho,light:model.star?l:-1,halo:+model.halo,map,side,ui:+!clean});
 ctx.clearRect(0,0,W,H);
 if(map+side<1&&!clean){ctx.save();ctx.globalAlpha=1-map-side;observer(res);ctx.restore()}
 if(map>0){ctx.save();ctx.globalAlpha=map;sourceMap(res);ctx.restore()}
 if(side>0){ctx.save();ctx.globalAlpha=side;sideView(res,l);ctx.restore()}
 if(!clean){
  $('dist').textContent=res.beta.toFixed(3);
  $('signal').style.opacity=model.star?1:.35;
  plot();
  if(mode!=='free')setTime(film);
 }
}
function path(points,color,width=1,dash=[]){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function circle(x,y,r,style,line=0,dash=[]){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);
 if(line){ctx.strokeStyle=style;ctx.lineWidth=line;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
 else{ctx.fillStyle=style;ctx.fill()}
}
function label(text,x,y,size=14,color='#e4efff',align='center',mono=false){
 ctx.save();ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.font='500 '+size+'px '+(mono?'Menlo,Consolas,monospace':'-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif');
 ctx.shadowColor='#010814';ctx.shadowBlur=7;ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore();
}
function cross(x,y){
 const color='#d3e5ffc0';
 for(let i=0;i<4;i++){
  let a=i*Math.PI/2;
  path([[x+4*Math.cos(a),y+4*Math.sin(a)],[x+12*Math.cos(a),y+12*Math.sin(a)]],color,1.1);
 }
 circle(x,y,1.35,color);
}
function observer(res){
 const fade=at(res.beta,model.rho,model.rho+.1);
 if(fade>0){
  ctx.save();ctx.globalAlpha*=fade;
  circle(X,Y,U,'rgba(205,229,255,.33)',.9,[2,7]);
  for(let j=0;j<72;j++){
   const a=j*tau/72,dx=Math.cos(a),dy=Math.sin(a);
   const length=j%18===0?12:j%6===0?7:3;
   path([[X+dx*(U+2),Y+dy*(U+2)],[X+dx*(U+length+2),Y+dy*(U+length+2)]],j%6===0?'#daeeffc0':'#c9e0ff66',1);
  }
  ctx.restore();
 }
 cross(X,Y);
 if(!model.star)return;
 if(drag){
  const px=X+model.x*U,py=Y-model.y*U;
  path([[X,Y],[px,py]],'#ffd1d596',1,[3,5]);
  circle(px,py,5,'#ffaaaa',1);
 }
 if(pristine&&mode==='free'&&!drag&&res.images){
  const star=res.images[0],x=X+U*star.x,y=Y-U*star.y;
  const dir=x+123<W?1:-1;
  const cy=Math.max(y+60,135);
  const end=x+dir*47;
  path([[x+dir*11,y+16],[end,cy],[end+dir*14,cy]],'#ffd9dcbd');
  circle(end+dir*14,cy,2.1,'#ffe0e4');
  label('拖动红星',end+dir*23,cy,14,'#fff1ee',dir>0?'left':'right');
 }
 if(!drag&&res.kind==='ring'&&mode==='free')label('爱因斯坦环',X,Y+40,15,'#d9e7fb');
 if(mode!=='free'){
  const cues=[
   [.25,2.8,'留意红星的闪烁节奏'],
   [3,5.1,'光源正靠近光轴'],
   [5.65,9.15,'两个像，同步闪烁'],
   [14.9,17.65,'两个像逐渐拉长'],
   [18.05,21,'精确对准，形成爱因斯坦环']
  ];
  for(const [begin,end,title] of cues)if(film>=begin&&film<end){
   ctx.save();ctx.globalAlpha*=at(film,begin,begin+.32)*(1-at(film,end-.3,end));
   label(title,X,Y+Math.min(48,U*.25),clamp(U*.075,10,21),'#deebfc');
   ctx.restore();
  }
 }
}
function sourceMap(res){
 const grid='rgba(158,192,238,.14)',axis='rgba(189,219,255,.54)';
 const step=U*.25,ctop=clean?H*.09:Math.max(H>600?112:60,H*.155),bottom=H-ctop;
 const half=Math.min(W*.46,(W/H<1?1.58:2.38)*U);
 for(let i=1;i*step<half;i++)for(const n of [-i,i])path([[X+n*step,ctop],[X+n*step,bottom]],grid);
 for(let i=1;i*step<bottom-Y;i++)for(const n of [-i,i])if(Y+n*step>=ctop)path([[X-half,Y+n*step],[X+half,Y+n*step]],grid);
 path([[X-half,Y],[X+half,Y]],axis);path([[X,ctop],[X,bottom]],axis);
 path([[X+half-6,Y-4],[X+half,Y],[X+half-6,Y+4]],axis);
 path([[X-4,ctop+6],[X,ctop],[X+4,ctop+6]],axis);
 circle(X,Y,U,'#accef885',1,[4,6]);
 cross(X,Y);
 for(let i=-2;i<=2;i++)if(Math.abs(i*U)<half-26)label(''+i,X+i*U-(i===0?12:0),Y+18,12,'#b4cae6','center',true);
 label('βₓ',X+half-5,Y-19,17);label('βᵧ',X+20,ctop+6,17);
 label('源星图   /   单位 θᴇ',X-half+2,ctop+12,W<560?12:15,'#cfe3fe','left');
 if(mode!=='free'&&!clean)label('源面上只有一颗红星',X,Y+U*.72,clamp(U*.067,12,19),'#deebfc');
 if(model.star){
  const x=X+U*model.x,y=Y-U*model.y;
  const sign=x+168>W?-1:1,dy=y<ctop+55?1:-1;
  const h=sign===1?'left':'right',s=Math.max(17,model.rho*U+8);
  path([[x+sign*s*.72,y+dy*s*.72],[x+sign*(s+18),y+dy*(s+18)],[x+sign*(s+30),y+dy*(s+18)]],'#ffbebfba');
  label('红星',x+sign*(s+37),y+dy*(s+18),14,'#ffd7d7',h);
  label('('+model.x.toFixed(2)+', '+model.y.toFixed(2)+')',x+sign*(s+37),y+dy*(s+38),12,'#ffc0c2',h,true);
 }
}
function geometry(){
 const b=Math.hypot(model.x,model.y),t=.5*b+Math.hypot(.5*b,1);
 const span=Math.min(.395*W,.79*H);
 const v=Math.min(.239*H,.27*W,(clean?.32:.26)*H/Math.max(t,2*b));
 return {left:X-span,right:X+span,v,b};
}
function sideView(res,l){
 const {left,right,v,b}=geometry(),sy=Y-2*b*v;
 const small=W<650,s=small?11:14,clr='#b5cce6';
 path([[left-18,Y],[right+18,Y]],'#adcdf387',1,[7,6]);
 path([[X,Y-v*1.55],[X,Y+v*1.55]],'#adcdf36b',1,[4,5]);
 path([[right,Y-v*2.25],[right,Y+v*.5]],'#adcdf34f',1,[4,5]);
 if(model.star){
  path([[left,Y],[right,sy]],'#cfdefa70',1,[3,6]);
  const signed=res.images?res.images.map(m=>m.theta):[1,-1];
  signed.forEach((theta,i)=>{
   let y=Y-theta*v;
   const color=i?'#ff9f86':'#ff616e';
   const pts=[[left,Y],[X,y],[right,sy]];
   ctx.save();
   if(model.halo){ctx.shadowBlur=10;ctx.shadowColor=color}
   path(pts,color,1.7);
   for(let n=0;n<3;n++){
    const f=((clock*.4+n/3)%1)*2;
    const x=mix(right,left,f/2),y0=f<1?mix(sy,y,f):mix(y,Y,f-1);
    circle(x,y0,2.4,'#fff6ed');
   }
   ctx.restore();
   const name=res.images?(i?'θ₋ = −':'θ₊ = +')+Math.abs(theta).toFixed(3):i?'−1':'+1';
   label(name,X,y+(i?22:-22),s+1,color,'center',true);
  });
  const r=Math.max(4,model.rho*v*2);
  if(model.halo){
   const g=ctx.createRadialGradient(right,sy,0,right,sy,r+32);
   g.addColorStop(0,'#ff5348');g.addColorStop(1,'#ff1b2600');circle(right,sy,r+32,g);
  }
  ctx.save();ctx.globalAlpha*=.52+.48*l;
  circle(right,sy,r,'#ff4148');circle(right,sy,r*.42,'#ffecd5');ctx.restore();
  label('红星',right,sy-r-19,s,'#ffe7e8');
 }
 const rad=Math.min(H*.054,W*.042);
 const globe=ctx.createRadialGradient(X-4,Y+3,0,X,Y,rad);
 globe.addColorStop(0,'#020510');globe.addColorStop(.91,'#080f21');globe.addColorStop(1,'#355374');
 circle(X,Y,rad,globe);circle(X,Y,rad,'#b1d8ff',1.2);
 ctx.save();ctx.translate(left,Y);ctx.beginPath();ctx.moveTo(-15,0);ctx.quadraticCurveTo(0,-20,15,0);ctx.quadraticCurveTo(0,20,-15,0);ctx.fillStyle='#0e1626';ctx.fill();ctx.strokeStyle='#dcecff';ctx.lineWidth=1.7;ctx.stroke();circle(0,0,4,'#e1f2ff');ctx.restore();
 label('观察者',left,Y+31,s);label('透镜',X,Y+rad+17,s);
 label('源平面',right,Y+Math.max(36,model.rho*v*2+14),s,clr);
 if(!res.images&&model.star)label('爱因斯坦环截面',X,Y+v+47,s,clr);
 label('沿源偏移方向剖切  ·  角度单位 θᴇ  ·  忽略时间延迟',X,H*(clean?.906:.79),s,clr);
}
function plot(){
 const c=$('wave').getContext('2d'),w=396,h=76;
 c.clearRect(0,0,w,h);
 const grad=c.createLinearGradient(0,0,w,0);
 grad.addColorStop(0,'#ff596400');grad.addColorStop(.35,'#ff5964cc');grad.addColorStop(1,'#ff747d');
 c.lineWidth=3;c.strokeStyle=grad;c.beginPath();let y;
 for(let x=0;x<=384;x+=2){
  y=h-9-(model.star?brightness(clock+(x-384)/75):0)*57;c.lineTo(x,y);
 }
 c.stroke();
 c.fillStyle='#ff8b8e';c.beginPath();c.arc(384,y,5,0,tau);c.fill();
}
function fillSlider(el){el.style.setProperty('--p',100*(el.value-el.min)/(el.max-el.min)+'%')}
function setTime(t){
 $('time').value=t;fillSlider($('time'));
 const txt=String(Math.floor(t)).padStart(2,'0')+' / 20 s';
 if($('counter').textContent!==txt)$('counter').textContent=txt;
}
function sync(){
 $('go').querySelector('use').setAttribute('href',mode==='playing'?'#pause':'#play');
 $('go').setAttribute('aria-label',mode==='playing'?'暂停导览':'播放导览');
 $('radius').value=model.rho;fillSlider($('radius'));
 $('value').textContent=model.rho.toFixed(3)+' θᴇ';
 $('star').checked=model.star;$('bloom').checked=model.halo;setTime(film);
}
function free(){
 if(mode!=='free'){view(model.view);film=0;mode='free';sync()}
 pristine=false;snap=null;
}
function reset(){
 free();pristine=true;clock=0;view(0);source(initial,startAngle);
 Object.assign(model,{rho:.035,star:true,halo:true});sync();render();
}
function seek(t,play=false){
 if(!Number.isFinite(t))throw TypeError('Time must be a finite number of seconds.');
 drag=snap=null;pristine=false;film=clock=clamp(t,0,20);mode=play?'playing':'paused';
 Object.assign(model,{rho:.035,star:true,halo:true});
 choreography(film);sync();render();lastStamp=performance.now();
}
// Once filmReady is resolved, seeking is synchronous, including UI and canvas drawing.
window.seekFilm=t=>{seek(t);return window.filmReady};
function toggleGuide(){
 if(mode==='playing'){mode='paused';sync();render()}
 else seek(mode==='free'||film===20?0:film,true);
}
function centerStar(){
 free();model.star=true;
 snap={x:model.x,y:model.y,begin:clock};sync();
}
function tick(now){
 const dt=Math.min(.5,Math.max(0,(now-lastStamp)/1000));lastStamp=now;
 if(mode!=='paused'&&!$('help').open&&!document.hidden){
  if(mode==='playing'){
   film=clock=Math.min(20,film+dt);choreography(film);
   if(film===20){mode='paused';sync()}
  }else{
   clock+=dt;
   if(snap){
    const f=at(clock-snap.begin,0,.85);
    model.x=snap.x*(1-f)||0;model.y=snap.y*(1-f)||0;
    if(f===1)snap=null;
   }
  }
  if(now-lastPaint>=1000/48||mode==='paused'){render();lastPaint=now}
 }
 requestAnimationFrame(tick);
}
tabs.forEach((el,i)=>el.onclick=()=>{free();view(i);render()});
$('go').onclick=toggleGuide;$('time').oninput=e=>seek(+e.target.value);
$('center').onclick=centerStar;$('reset').onclick=reset;
$('radius').oninput=e=>{free();model.rho=+e.target.value;sync();render()};
$('star').onchange=e=>{free();model.star=e.target.checked;render()};
$('bloom').onchange=e=>{free();model.halo=e.target.checked;render()};
$('about').onclick=()=>$('help').showModal();
$('dismiss').onclick=()=>$('help').close();
$('help').onclick=e=>{if(e.target===$('help')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
$('full').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen();
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen();
 else document.documentElement.webkitRequestFullscreen?.();
};
document.addEventListener('fullscreenchange',()=>$('full').querySelector('use').setAttribute('href',document.fullscreenElement?'#contract':'#expand'));
function moveSource(x,y,snapping=true){
 const b=Math.hypot(x,y);
 if(snapping&&b<.015){source(0,0);return}
 const a=Math.atan2(y,x);
 // Keep the primary image inside the useful area on a small display.
 const rx=(X-18)/Math.max(.001,U*Math.abs(Math.cos(a)));
 const ry=(Math.min(Y,H-Y)-18)/Math.max(.001,U*Math.abs(Math.sin(a)));
 const r=Math.min(rx,ry);
 source(Math.min(b,Math.max(.1,r-1/r),1.58),a);
}
function hit(x,y){
 if(!model.star)return null;
 const res=solveLens(model.x,model.y),d=Math.hypot(x-X,y-Y)/U;
 if(model.view===1){
  const g=geometry();
  return Math.hypot(x-g.right,y-Y+2*g.v*g.b)<Math.max(29,2*g.v*model.rho+10)?{side:g,a:Math.atan2(model.y,model.x)}:null;
 }
 if(model.view===2)return {k:1};
 if(d<.15)return {k:1};
 const tol=Math.max(29/U,model.rho+.04);
 if(res.images)for(const p of res.images){
  if(Math.abs(p.theta)<.78)continue;
  const dd=Math.hypot(x-X-p.x*U,y-Y+p.y*U)/U;
  if(dd<tol)return {k:Math.sign(p.theta)*Math.max(.23,res.beta/Math.abs(p.theta))};
 }
 if(Math.abs(d-1)<tol&&res.beta<model.rho+.13)return {k:1};
 return null;
}
stage.onpointerdown=e=>{
 if(e.button!==0||drag)return;
 let h=hit(e.clientX,e.clientY);if(!h)return;
 free();drag={...h,id:e.pointerId,x:e.clientX,y:e.clientY,bx:model.x,by:model.y};
 stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing';
 if(model.view===2)moveSource((e.clientX-X)/U,(Y-e.clientY)/U);
 render();
};
stage.onpointermove=e=>{
 const x=e.clientX,y=e.clientY;
 if(!drag){stage.style.cursor=hit(x,y)?(model.view===2?'crosshair':'grab'):'default';return}
 if(e.pointerId!==drag.id)return;
 if(drag.side){
  const g=drag.side,d=g.b+(drag.y-y)/(2*g.v);
  moveSource(d*Math.cos(drag.a),d*Math.sin(drag.a));
 }else if(model.view===2)moveSource((x-X)/U,(Y-y)/U);
 else{
  const p=drag,dx=x-p.x,dy=p.y-y;
  const r0=Math.hypot(p.x-X,p.y-Y);
  if(r0>.3*U){
   const k=clamp(Math.hypot(x-X,y-Y)/r0);
   const bx=(x-X)/U*p.k,by=(Y-y)/U*p.k;
   moveSource(bx+(p.bx-(p.x-X)*p.k/U)*k*k,by+(p.by-(Y-p.y)*p.k/U)*k*k);
  }else moveSource(p.bx+dx/U,p.by+dy/U);
 }
 render();
};
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{
 if(drag&&drag.id===e.pointerId){drag=null;stage.style.cursor='default';render()}
};
addEventListener('keydown',e=>{
 if($('help').open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();toggleGuide()}
 if(e.code==='KeyC')centerStar();
 if(e.code==='KeyR')reset();
 if(e.key.startsWith('Arrow')&&!e.target.matches('input')){
  e.preventDefault();free();
  const f=e.shiftKey ? .001 : .01;
  moveSource(model.x+f*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),model.y+f*((e.key==='ArrowUp')-(e.key==='ArrowDown')),false);
  render();
 }
});
addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});
canvas.addEventListener('webglcontextrestored',()=>{drawSpace=createSpace(canvas);ready=true;render()});
resize();sync();
window.filmReady=skyImage.decode().then(()=>{
 drawSpace=createSpace(canvas);ready=true;render();lastStamp=performance.now();requestAnimationFrame(tick);
});
