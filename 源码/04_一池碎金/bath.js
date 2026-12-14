'use strict';
(()=>{
const $=id=>document.getElementById(id), canvas=$('view'), params=new URLSearchParams(location.search);
function fatal(e){$('error').hidden=false;$('error').textContent='无法启动浴场\n'+e;console.error(e);}
try{
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('请开启硬件加速，使用支持 WebGL 2 和浮点帧缓冲的浏览器。');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),norm=a=>a.map(v=>v/Math.hypot(...a)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const program=(frag,vert=vertex)=>{
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 let loc={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const u=gl.getActiveUniform(p,i);loc[u.name.replace('[0]','')]=gl.getUniformLocation(p,u.name);
 }
 ['rock','waves','flux','scene'].forEach((s,i)=>{if(loc[s])gl.uniform1i(loc[s],i);});
 return {p,loc};
};
const minP=program(mineral),seaP=program(waveFS),castP=program(fluxFS,fluxVS),viewP=program(sceneFS),gradeP=program(postFS);
function tex(unit,w,h,float=false,mip=false,repeat=false){
 gl.activeTexture(gl.TEXTURE0+unit);
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texStorage2D(gl.TEXTURE_2D,mip?1+Math.floor(Math.log2(Math.max(w,h))):1,float?gl.RGBA16F:gl.RGBA8,w,h);
 const set=(p,x)=>gl.texParameteri(gl.TEXTURE_2D,p,x);
 set(gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);set(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 set(gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);set(gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('帧缓冲不可用');
 return {unit,w,h,f,t};
}
const mips=b=>{gl.activeTexture(gl.TEXTURE0+b.unit);gl.generateMipmap(gl.TEXTURE_2D);};
function use(prog,b){
 gl.useProgram(prog.p);gl.bindFramebuffer(gl.FRAMEBUFFER,b?b.f:null);
 gl.viewport(0,0,b?b.w:canvas.width,b?b.h:canvas.height);return prog.loc;
}
const triangle=()=>gl.drawArrays(gl.TRIANGLES,0,3);
const stone=tex(0,1024,1024,false,true,true),sea=tex(1,640,896,true),lightmap=tex(2,768,1536,false,true);
let frame;
use(minP,stone);triangle();mips(stone);
function mesh(x,y){
 const buffer=gl.createBuffer(),index=new Uint32Array(x*y*6);
 let k=0;
 for(let j=0;j<y;j++)for(let i=0;i<x;i++){
  const a=j*(x+1)+i,b=a+x+1;
  index[k++]=a;index[k++]=a+1;index[k++]=b;
  index[k++]=b;index[k++]=a+1;index[k++]=b+1;
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
 return {x,y,buffer,k};
}
const grids=[mesh(352,480),mesh(228,304)];
const duration=32;
const keys=[
// time, eye x y z, target x y z, vertical field of view
[0,-4.13,.90,5.85, .72,1.36,-1.68,58],
[3,-3.24,.56,4.77, 1.15,.46,-1.6,55],
[6,-2.05,.259,3.65, 1.45,-.09,-1.18,58],
[8,-1.41,.073,3.21, 1.37,-.52,-.56,62],
[10,-.89,-.35,2.89, 1.27,-.72,-.57,71],
[12,-.49,-.66,2.47, 1.24,-1.34,.27,69],
[15,.21,-.85,2.14, .96,-1.52,1.,62],
[18,.53,-1.146,1.81, .57,-1.52,1.21,53],
[20,.77,-1.257,1.47, .632,-1.52,1.066,49],
[22,1.12,-1.148,1.37, .762,-1.52,.988,56],
[24,1.64,-.86,1.86, 1.36,-1.39,.22,68],
[26,1.87,-.39,2.47, 2.99,-.26,-.68,73],
[28,1.68,.21,2.91, 4.63,.69,-.46,65],
[30,1.19,.64,3.46, 5.77,1.71,-.19,58],
[32,.69,.94,3.87, 5.97,2.07,-.34,57]
];
function path(t){
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)];
 const l=c[0]-b[0],u=clamp((t-b[0])/l,0,1);
 return b.map((v,k)=>{
   const m=i===0?0:l*(c[k]-a[k])/(c[0]-a[0]),n=c===d?0:l*(d[k]-b[k])/(d[0]-b[0]);
   const delta=c[k]-v;
   return v+u*(m+u*(3*delta-2*m-n+u*(m+n-2*delta)));
 });
}
let t=0,wt=0,playing=true,frozen=false,reflection=true,refraction=true,turn=0,tilt=0,zoom=1;
let ball=[.76,2.06],sun=[.54,.35],events=new Float32Array(64),idx=0;
// Small, repeatable drops join the same ring buffer as user touches.
function drops(){
 events.set([.31,1.65,3.4,.076, 1.9,.54,4.76,.081, 2.68,1.96,26.98,.097, 2.87,.83,28.24,.074],48);
}
drops();
let pos,front,right,up,lens,dirty=true,force=false,prevWave=NaN;
const add=(a,b,s=1)=>a.map((v,i)=>v+s*b[i]);
function place(){
 let k=path(t);pos=k.slice(1,4);
 let f=norm(add(k.slice(4,7),pos,-1));
 const pitch=clamp(Math.asin(f[1])+tilt,-1.54,1.54),yaw=Math.atan2(f[0],-f[2])+turn;
 front=[Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),-Math.cos(pitch)*Math.cos(yaw)];
 right=norm(cross(front,[0,1,0]));up=cross(right,front);
 lens=Math.tan(k[7]*Math.PI/360)*zoom;
}
function resize(){
 const px=clamp(Number(params.get('pixels'))||1250000,16000,16777216);
 const ratio=Math.min(devicePixelRatio,Math.sqrt(px/(innerWidth*innerHeight)));
 const w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio));
 if(frame&&w===frame.w&&h===frame.h)return;
 if(frame){gl.deleteTexture(frame.t);gl.deleteFramebuffer(frame.f);}
 canvas.width=w;canvas.height=h;frame=tex(3,w,h,false,true);dirty=true;
}
function draw(){
 resize();place();
 const direction=norm([sun[0],-1,sun[1]]);
 if(wt!==prevWave||force){
   let u=use(seaP,sea);
   gl.uniform1f(u.T,wt);gl.uniform2fv(u.ball,ball);gl.uniform4fv(u.impulses,events);triangle();
   u=use(castP,lightmap);
   gl.uniform3fv(u.sun,direction);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   grids.forEach(({x,y,k,buffer},i)=>{
    gl.viewport(0,768*i,768,768);
    gl.uniform1i(u.wall,i);gl.uniform2f(u.grid,x,y);
    gl.uniform2f(u.scaleFlux,768*768/(i?16.8*7:11*15),1/13);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);gl.drawElements(gl.TRIANGLES,k,gl.UNSIGNED_INT,0);
   });
   gl.disable(gl.BLEND);mips(lightmap);prevWave=wt;force=false;
 }
 let u=use(viewP,frame);
 gl.uniform3fv(u.eye,pos);gl.uniform3fv(u.sun,direction);gl.uniform2fv(u.ball,ball);
 gl.uniform1f(u.T,wt);gl.uniform2f(u.res,frame.w,frame.h);
 gl.uniformMatrix3fv(u.camera,false,[...right,...up,...front]);
 gl.uniform1i(u.steps,10);gl.uniform1f(u.lens,lens);gl.uniform1i(u.reflections,reflection);gl.uniform1i(u.refractions,refraction);
 triangle();mips(frame);
 u=use(gradeP);gl.uniform2f(u.res,frame.w,frame.h);triangle();
 dirty=false;
 updateUI();mixAudio();
}
function pressed(id,on){$(id).setAttribute('aria-pressed',String(on));}
function updateUI(){
 $('line').value=t;$('line').style.setProperty('--t',100*t/duration+'%');
 $('clock').textContent='00:'+String(Math.floor(t)).padStart(2,'0');
 $('play').textContent=playing?'Ⅱ':'▶';
 $('sun').style.left=((sun[0]-.54)/.72+.5)*100+'%';
 $('sun').style.top=(.5-(sun[1]-.35)/1.04)*100+'%';
 pressed('freeze',frozen);pressed('reflect',reflection);pressed('refract',refraction);
 $('hint').style.opacity=t>5||turn||tilt?0:1;
}
let last=performance.now(),frames=[],statT=0;
function tick(now){
 let dt=Math.max(0,now-last);last=now;
 if((playing||!frozen)&&!document.hidden){
  let elapsed=Math.min(dt/1000,.16);
  if(playing){
    t+=elapsed;if(t>duration){playing=false;t=duration;}
  }
  if(!frozen)wt+=elapsed;
  dirty=true;
 }
 if(dirty){
   draw();frames.push(dt);if(frames.length>120)frames.shift();
   if(now-statT>460){
    statT=now;const v=frames.slice().sort((a,b)=>a-b);
    $('meter').textContent=frame.w+' × '+frame.h+'\n'+(1000*v.length/v.reduce((a,b)=>a+b,0)).toFixed(1)+' FPS\np95 '+v[Math.floor(.95*v.length)].toFixed(1)+' ms';
   }
 }
 requestAnimationFrame(tick);
}
function reset(){
 t=wt=turn=tilt=idx=0;zoom=1;frozen=false;reflection=refraction=playing=true;
 sun=[.54,.35];ball=[.76,2.06];events.fill(0);drops();force=dirty=true;last=performance.now();
}
window.seekFilm=seconds=>{
 reset();t=wt=clamp(Number(seconds)||0,0,duration);playing=false;frozen=true;
 draw();gl.finish();return t;
};
window.filmDuration=duration;
// A synchronous readback is used only for the explicit timing test.
window.benchmarkFilm=async(count=36)=>{
 const n=clamp(Math.floor(Number(count)||36),3,120),ms=[],pixel=new Uint8Array(4);
 const sample=time=>{
   const start=performance.now();
   window.seekFilm(time);
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   return +(performance.now()-start).toFixed(2);
 };
 sample(0);
 for(let i=0;i<n;i++){
   await new Promise(resolve=>setTimeout(resolve,0));
   ms.push(sample(duration*i/n));
 }
 const sorted=ms.slice().sort((a,b)=>a-b);
 const record={width:frame.w,height:frame.h,n,ms,mean:ms.reduce((a,b)=>a+b)/n,
   p50:sorted[Math.ceil(n*.5)-1],p95:sorted[Math.ceil(n*.95)-1],glError:gl.getError()};
 return record;
};
let ctx,filter,volume,deep,sound=false;
async function audioToggle(){
 if(!ctx){
  ctx=new AudioContext();
  const buf=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate);
  for(let j=0;j<2;j++){
   const data=buf.getChannelData(j);let x=0;
   for(let i=0;i<data.length;i++){const white=Math.random()*2-1;x=.969*x+white*.031;data[i]=x*.81+white*.048;}
  }
  const noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;
  filter=ctx.createBiquadFilter();filter.type='lowpass';
  volume=ctx.createGain();volume.gain.value=0;
  deep=ctx.createBiquadFilter();deep.type='peaking';deep.frequency.value=152;deep.Q.value=1.2;
  noise.connect(filter).connect(deep).connect(volume).connect(ctx.destination);noise.start();
  let lfo=ctx.createOscillator(),amp=ctx.createGain();lfo.frequency.value=.38;amp.gain.value=22;
  lfo.connect(amp).connect(deep.frequency);lfo.start();
 }
 await ctx.resume();sound=!sound;pressed('audio',sound);mixAudio();
}
let submerged=false,previousSoundTime=-1;
function bubble(level){
 if(!sound)return;
 let now=ctx.currentTime;
 for(let i=0;i<7;i++){
  const a=ctx.createOscillator(),b=ctx.createGain(),at=now+i*.038,fr=235+Math.random()*685;
  a.frequency.setValueAtTime(fr,at);a.frequency.exponentialRampToValueAtTime(fr*1.48,at+.09);
  b.gain.setValueAtTime(.0001,at);b.gain.exponentialRampToValueAtTime(level/(i+2),at+.007);b.gain.exponentialRampToValueAtTime(.0001,at+.137);
  a.connect(b).connect(filter);a.start(at);a.stop(at+.16);
 }
}
function mixAudio(){
 if(!ctx||!pos)return;
 const depth=clamp((.11-pos[1])/.22,0,1);
 if(submerged!==(pos[1]<0)){submerged=!submerged;bubble(.25);}
 if(wt-previousSoundTime<.3){
  for(const time of [3.4,4.76,26.98,28.24])if(previousSoundTime<time&&wt>=time)bubble(.072);
 }
 previousSoundTime=wt;
 const s=ctx.currentTime;
 filter.frequency.setTargetAtTime(4100*Math.pow(.063,depth),s,.09);
 deep.gain.setTargetAtTime(depth*12,s,.11);
 volume.gain.setTargetAtTime(sound?.345+.14*depth+.09*Math.cos(wt*1.4):0,s,.07);
}
function rayAt(e){
 const u=(e.clientX*2-innerWidth)/innerHeight,v=1-e.clientY*2/innerHeight;
 return norm(add(add(front,right,lens*u),up,lens*v));
}
function onPlane(d,y=0){
 const a=(y-pos[1])/d[1];
 if(a<=0)return null;
 return [clamp(pos[0]+a*d[0],-4.32,4.32),clamp(pos[2]+a*d[2],-6.35,6.35)];
}
function ripple(q,power){
 if(!q||frozen)return;
 events.set([...q,wt,power],(idx++%16)*4);force=dirty=true;
}
let grab=null;
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);
 let d=rayAt(e),v=add([ball[0],.106,ball[1]],pos,-1);
 const b=Math.hypot(...cross(v,d))<.425&&v.reduce((s,x,i)=>s+x*d[i],0)>0;
 grab={x:e.clientX,y:e.clientY,turn,tilt,b,drag:false,time:wt};
 playing=false;dirty=true;
};
canvas.onpointermove=e=>{
 if(!grab)return;
 let dx=e.clientX-grab.x,dy=e.clientY-grab.y;
 if(Math.hypot(dx,dy)>3)grab.drag=true;
 if(!grab.drag)return;
 if(grab.b){
  let q=onPlane(rayAt(e),.106);
  if(q){
    if(wt-grab.time>.065){ripple(ball,.062);grab.time=wt;}
    ball=q;force=true;
  }
 }else{
  turn=grab.turn-dx/innerHeight*1.65;tilt=clamp(grab.tilt+dy/innerHeight*1.55,-2.2,2.2);
 }
 dirty=true;
};
canvas.onpointerup=e=>{
 if(grab&&!grab.drag){
  const q=onPlane(rayAt(e));
  if(q&&!frozen){ripple(q,.122);bubble(.19);}
 }
 if(grab?.drag&&grab.b&&!frozen){ripple(ball,.115);bubble(.14);}
 grab=null;
};
canvas.onpointercancel=()=>grab=null;
canvas.onwheel=e=>{e.preventDefault();playing=false;zoom=clamp(zoom*Math.exp(e.deltaY*.001),.44,1.65);dirty=true;};
function solar(e){
 const a=$('solar').getBoundingClientRect();
 let x=(e.clientX-a.left)/a.width-.5,y=.5-(e.clientY-a.top)/a.height;
 let f=Math.max(1,Math.hypot(x,y)*2);
 sun=[.54+.72*x/f,.35+1.04*y/f];force=dirty=true;
}
$('solar').onpointerdown=e=>{$('solar').setPointerCapture(e.pointerId);solar(e);};
$('solar').onpointermove=e=>{if($('solar').hasPointerCapture(e.pointerId))solar(e);};
$('solar').onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 const i=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;
 sun[i]=clamp(sun[i]+(['ArrowLeft','ArrowDown'].includes(e.key)?-.02:.02),i?-.17:.18,i?.87:.9);
 force=dirty=true;
};
$('play').onclick=()=>{
 if(t>=duration){reset();return;}
 playing=!playing;if(playing){frozen=false;turn=tilt=0;zoom=1;}dirty=true;
};
$('line').oninput=e=>{t=wt=Number(e.target.value);turn=tilt=0;zoom=1;playing=false;dirty=true;};
$('reset').onclick=reset;
$('freeze').onclick=()=>{frozen=!frozen;playing=false;dirty=true;};
$('reflect').onclick=()=>{reflection=!reflection;dirty=true;};
$('refract').onclick=()=>{refraction=!refraction;dirty=true;};
$('audio').onclick=audioToggle;
$('stats').onclick=()=>$('meter').hidden=!$('meter').hidden;
$('hide').onclick=()=>document.documentElement.classList.toggle('clean');
window.onkeydown=e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 const id={h:'hide',f:'freeze',r:'reset',m:'audio',' ':'play',p:'stats'}[e.key.toLowerCase()];
 if(id){e.preventDefault();$(id).click();}
};
window.onresize=()=>{dirty=true;};
if(params.has('bench')){
  $('meter').hidden=false;
  $('meter').textContent='抽样测量中…';
  window.benchmarkFilm(+(params.get('bench')||36)).then(r=>{
   $('meter').textContent=r.width+' × '+r.height+'  /  '+r.n+' 帧\n均值 '+r.mean.toFixed(2)+' ms\np50 '+r.p50+' ms\np95 '+r.p95+' ms\nGL '+r.glError;
   console.log(r);
  });
}else if(params.has('t'))window.seekFilm(+params.get('t'));else draw();
requestAnimationFrame(tick);
}catch(e){fatal(e);}
})();
