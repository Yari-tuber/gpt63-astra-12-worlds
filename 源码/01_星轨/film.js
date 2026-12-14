const $=s=>document.getElementById(s),query=new URLSearchParams(location.search),clean=query.get('clean')==='1'
const renderer=new T.WebGLRenderer({canvas:$('sky'),powerPreference:'high-performance',antialias:false,alpha:false,preserveDrawingBuffer:true})
renderer.debug.onShaderError=(gl,program,vs,fs)=>{$('status').innerText=gl.getProgramInfoLog(program)+gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs)}
const cam=new T.PerspectiveCamera(38,1,.012,200),post=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
let rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0})
const logoImage=new Image()
logoImage.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="904" height="396" viewBox="0 0 904 396" role="img" aria-label="亚里"><g transform="translate(16 4) scale(4)"><g><path d="M31 22C31 10.5 39.5 3 50 3S69 10.5 69 22Z" fill="#CFA662"/><path d="M4 24H96" stroke="#CFA662" stroke-width="8.5" stroke-linecap="round"/><path d="M38 37V88M62 37V88M17 46.5L25 67M83 46.5L75 67M4 90H96" stroke="#3F3833" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g><g transform="translate(118 0)"><path d="M17 24H83V57H17Z" stroke="#3F3833" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M17 40.5H83M50 24V90M23 74H77M4 90H96" stroke="#3F3833" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></g></svg>`)
function logoTexture(){
 const c=document.createElement('canvas');c.width=1808;c.height=792
 c.getContext('2d').drawImage(logoImage,0,0,1808,792)
 return new T.CanvasTexture(c)
}
const effects={...shared,frameTex:uni(rt.texture),depthMap:uni(rt.depthTexture),focus:uni(2),blur:uni(1),logo:uni(null),
   sparkle:uni(V()),sol:uni(V()),wipe:uni(0),lock:uni(0),flare:uni(0),logoW:uni(.3),flash:uni(0),portrait:uni(0)}
const finish=new T.ShaderMaterial({uniforms:effects,vertexShader:`
 varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 uv0;
 uniform sampler2D frameTex,depthMap,logo;
 uniform float focus,blur,macro,clock,lock,logoW,wipe,flare,flash,portrait;
 uniform vec2 res;
 uniform vec3 sparkle,sol;
 float sq(float a){return a*a;}
 float gauss(float a){return exp(-a*a);}
 float sat(float a){return clamp(a,0.,1.);}
 float rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float depth(vec2 uv){return .012/(1.-texture2D(depthMap,uv).r*(1.-.012/200.));}
 vec3 lens(vec2 uv){
  float z=depth(uv);float coc=min(.017,blur*abs(1.-focus/z));
  vec3 a=texture2D(frameTex,uv).rgb;
  if(coc*res.y<.77){
    vec2 h=.53/res;
    vec3 r=texture2D(frameTex,uv+h).rgb, l=texture2D(frameTex,uv-h).rgb;
    vec3 u=texture2D(frameTex,uv+vec2(h.x,-h.y)).rgb, d=texture2D(frameTex,uv+vec2(-h.x,h.y)).rgb;
    return mix(a,(r+l+u+d)*.25,smoothstep(.12,.55,length(r-l)+length(u-d))*.72);
  }
  float total=1.;float ang=rnd(floor(gl_FragCoord.xy)) *6.28;
  vec2 stepv=vec2(cos(ang),sin(ang));
  for(int i=0;i<16;i++){
    vec2 d=stepv*(coc*sqrt((float(i)+.5)/16.))*vec2(res.y/res.x,1.);
    vec3 s=texture2D(frameTex,uv+d).rgb;
    float b=1.+4.*sq(s.r);a+=s*b;total+=b;
    stepv=mat2(-.73737,.67549,-.67549,-.73737)*stepv;
  }
  return a/total;
 }
 void main(){
  vec2 uv=uv0,ar=vec2(res.x/res.y,1.),p=(uv-.5)*ar;
  vec3 c=lens(uv);
  float noise=rnd(gl_FragCoord.xy)-.5;
  c*=1.-.46*dot(uv-.5,uv-.5)*1.65;
  c=pow(c,vec3(1.045,1.035,1.01));
  vec2 d=(uv-sparkle.xy)*ar;
  float r=length(d);
  c+=vec3(1.,.6,.24)*sparkle.z*(.023/(.013+r)*exp(-r*4.)+.65*gauss(d.y*455.)*exp(-abs(d.x)*9.));
  c+=vec3(1.,.86,.56)*sparkle.z*(gauss(r*120.)+gauss(d.x*550.)*.55*exp(-abs(d.y)*56.));
  float line=p.y-.19*p.x+.065*p.x*p.x;
  c+=flash*vec3(.55,.82,1.)*(gauss(line*94.)*.8+gauss(line*7.)*.57+.12);
  vec2 sunD=(uv-sol.xy)*ar;
  float sr=length(sunD);
  float az=atan(sunD.y,sunD.x);
  float rays=.75+.17*sin(23.*az)+.12*cos(48.*az+1.)+.15*sin(11.*az+.3);
  c+=vec3(1.,.56,.194)*sol.z*(.044/(.036+sr)*exp(-sr*3.7)+.15*rays*exp(-sr*5.7)+.25*gauss(sunD.y*270.)*exp(-sr*6.));
  c+=noise*.022;
  if(wipe>0.||lock>0.){
   vec2 m=p/logoW+vec2(.5,198./904.);
   vec2 logoUV=m*vec2(1.,904./396.);
   vec2 delta=m-vec2(216.,304.)/904.;
   float rad=76./904.;
   vec3 paper=mix(vec3(1.,.985,.94),vec3(.931,.898,.835),sat(.15+length(p)*.72))+noise*.013;
   float horizon=smoothstep(-.001,.001,delta.y+.44*(1.-smoothstep(.05,.52,wipe)));
   float disk=1.-smoothstep(rad-.001,rad+.001,length(delta));
   float aura=exp(-length(delta)*5.7);
   vec3 sky=mix(vec3(.038,.08,.135),vec3(1.,.75,.4),aura*.9+gauss(delta.y*16.)*.24);
   vec3 g=mix(vec3(.814,.651,.384),vec3(1.,.92,.59),1.-lock);
   sky=mix(sky,paper,smoothstep(.45,1.,wipe));
   sky=mix(sky,g,disk);
   vec3 end=mix(mix(vec3(.023,.036,.062),paper,smoothstep(.49,1.,wipe)),sky,horizon);
   end+=vec3(1.,.69,.26)*(1.-lock)*(.24*aura+.76*gauss(delta.y*387.)*gauss(delta.x*4.));
   c=mix(c,end,smoothstep(0.,.52,wipe));
   vec4 art=texture2D(logo,logoUV);
   float inside=step(0.,logoUV.x)*step(0.,logoUV.y)*step(logoUV.x,1.)*step(logoUV.y,1.);
   c=mix(c,art.rgb,inside*art.a*lock);
   c=mix(c,paper,(1.-art.a*inside)*smoothstep(.88,1.,lock));
  }
  gl_FragColor=vec4(c,1.);
 }`})
mesh(post,new T.PlaneGeometry(2,2),finish)
const wireMat=new T.MeshBasicMaterial({wireframe:true,color:0xc6ac7a,transparent:true,opacity:.47})
let portrait=false,aspect=1,view=query.get('view'),wire=query.get('wire')==='1',time=0,playing=false,explore=null,transition=null,ready=false
function resize(){
 let w=innerWidth,h=innerHeight
 portrait=view?view==='portrait':h>w
 if(view){let a=portrait?9/16:16/9;w=Math.min(w,h*a);h=w/a}
 $('stage').style.width=w+'px';$('stage').style.height=h+'px'
 aspect=w/h
 let factor=clean?1:Math.min(devicePixelRatio,1.6,Math.sqrt(2100000/(w*h)))
 let width=Math.round(w*factor),height=Math.round(h*factor)
 renderer.setSize(width,height,false);rt.setSize(width,height)
 shared.res.value.set(width,height);cam.aspect=aspect;cam.updateProjectionMatrix()
 $('stage').classList.toggle('portrait',portrait);$('stage').classList.toggle('narrow',w<740)
 $('stage').classList.toggle('clean',clean)
 if(ready)draw()
}
function project(pt){let a=pt.clone().project(cam);return V(.5+.5*a.x,.5+.5*a.y,a.z<1&&a.z>0?1:0)}
function pose(eye,at,roll=0,fov=38,blur=.003){return {eye,at,roll,fov,blur}}
function blend(a,b,t){
 return pose(a.eye.clone().lerp(b.eye,t),a.at.clone().lerp(b.at,t),lerp(a.roll,b.roll,t),lerp(a.fov,b.fov,t),lerp(a.blur,b.blur,t))
}
function bearing(t){
 const q=ease(.68,2.87,t),d=ease(2.37,3.94,t),v=portrait
 let target=V(lerp(3.04,.01,q),.13+.42*q,lerp(.5,-.02,q)-.53*ease(0,1.72,t)*(1-q))
 let off=V(lerp(v?.84:1.11,-.37,q),lerp(v?1.34:.91,1.37,q),lerp(v?2.06:1.62,1.14,q))
 off.multiplyScalar(1+.43*Math.sin(PI*q));off.lerp(V(.001,.045,.044),d)
 return pose(target.clone().add(off),target,lerp(v?-.53:-.34,.09,q)*(1-d),v?47:38,.023)
}
function ringShot(t){
 const v=portrait,run=clamp((t-3.75)/3.75),rise=ease(3.75,5.94,t),drift=ease(4.43,7.94,t)
 let eye=V(1.85+.38*rise-1.15*drift,.018+rise*.56+drift*.83,.92+rise*1.88+drift*2.19)
 let at=V(1.83,.0,-.38).lerp(V(v?.07:.32,0,0),ease(3.75,5.92,t))
 if(v){eye.x-=.81*rise;eye.z+=1.57*drift;eye.y+=drift*1.23}
 const mat=hero.disc.matrixWorld
 return pose(eye.applyMatrix4(mat),at.applyMatrix4(mat),lerp(.186,v?.11:-.07,rise),v?51:39,.009-.007*rise)
}
function panorama(t){
 const v=portrait,q=ease(7.12,10.05,t),r=ease(9.55,11.92,t)
 let angle=lerp(1.36,v?2.06:1.91,ease(7.,11.69,t))
 let elev=v?.38+.25*r:.47+.18*r,rad=(v?37.6:26.4)*(1-.14*r)
 let eye=V(Math.cos(angle)*Math.cos(elev)*rad,Math.sin(elev)*rad,Math.sin(angle)*Math.cos(elev)*rad)
 return pose(eye,V(0,v?-.19:0,0),v?-.13+.22*r:-.145+.14*r,v?49:39,.002)
}
function shot(t){
 if(t<3.75)return bearing(t)
 if(t<7.12)return ringShot(t)
 let wide=panorama(t)
 if(t<10.05)return blend(ringShot(t),wide,ease(7.12,10.05,t))
 let q=ease(10.85,12.23,t),v=portrait,finalDist=1.09/(2*Math.tan((v?49:39)*PI/360)*(v?aspect*.666:.481)*76/904)
 let loc=V(0,1.23,0)
 let close=pose(V(-.22,.41,.885).normalize().multiplyScalar(finalDist).add(loc),loc,0,v?49:39,.004)
 return blend(wide,close,q)
}
function render(t,display,manual,book,kind){
 let v=portrait,macro=kind==='macro'
 macroRoot.visible=macro;world.visible=!macro
 let reveal=manual?(kind==='world'?1:0):ease(7.11,7.87,t)
 shared.reveal.value=macro?0:reveal;shared.unfold.value=(macro||manual)?1:ease(6.94,8.08,t)
 shared.macro.value=macro?1-ease(2.68,3.39,t):0;shared.clock.value=t
 shared.arc.value=macro&&!manual?ease(2.7,3.65,t):0
 let sweep=ease(0,2.59,t),pt=shared.pin.value
 pt.set(lerp(3.054,.43,ease(.52,2.58,t)),.204+.33*sweep,.91-1.24*ease(-.14,1.22,t)+.35*sweep)
 cam.position.copy(display.eye);cam.up.set(0,1,0);cam.lookAt(display.at);cam.rotateZ(display.roll)
 cam.fov=display.fov;cam.updateProjectionMatrix()
 let lw=effects.logoW.value=v?aspect*.666:.481
 let match=manual?0:ease(10.85,12.23,t)
 cam.projectionMatrix.elements[8]=match*2*lw*(236/904)/aspect
 cam.projectionMatrix.elements[9]=-match*2*lw*(106/904)
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();space.uniforms.projection.value.copy(cam.projectionMatrix)
 const sp=project(pt);if(manual)sp.z=0;sp.z*=shared.macro.value*(1.25+.45*Math.sin(t*7.4))
 effects.sparkle.value.copy(sp)
 const s=project(sun.position);s.z*=reveal
 effects.sol.value.copy(s)
 effects.flash.value=manual?0:Math.exp(-(((t-3.75)/.193)**2))
 effects.wipe.value=book;effects.lock.value=manual?0:ease(12.86,13.72,t)
 effects.focus.value=display.eye.distanceTo(display.at)
 effects.blur.value=display.blur
 stars.position.copy(cam.position);backdrop.position.copy(cam.position)
 renderer.setRenderTarget(rt);renderer.render(scene,cam)
 renderer.setRenderTarget(null);renderer.render(post,screenCam)
 if(wire){
  let {x,y}=shared.res.value
  renderer.setScissorTest(true);renderer.setScissor(Math.floor(x*.5),0,Math.ceil(x*.5),y)
  stars.visible=backdrop.visible=motes.visible=false;scene.overrideMaterial=wireMat
  renderer.setClearColor(0x061326);renderer.render(scene,cam);renderer.setScissorTest(false)
  scene.overrideMaterial=null;stars.visible=backdrop.visible=motes.visible=true
 }
}
// The film clock freezes when the visitor takes the controls. The model gets
// a separate clock so inspection never changes the frame being returned to.
let segment=query.get('clip')==='1',pendingSeek=false
let current, last=0,raf=0,restorePlay=false,drag=null,muted=false
const soundtrack=new Audio()
soundtrack.preload=clean?'none':'auto'
soundtrack.src='sound/master.wav'
const canvas=$('sky')
const chapters=[['I','擒纵微光'],['II','冰环过境'],['III','群星入轨'],['IV','日出亚里']]
const rewindIcon='<path d="M6 4 20 12 6 20Z"/>'
const pauseIcon='<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>'
const picker=$('picker')
const options=['全景',...info.map(a=>a[0])].map((label,i)=>{
 let b=document.createElement('button')
 b.innerHTML='<i style="background:'+(i?info[i-1][6]:'radial-gradient(circle,#edbf70 14%,#243449 21%,#0f1a33 56%,#ecd09b 61%,#1e2b47 72%)')+'"></i>'+label
 b.title=i?'跟随'+label:'环视整座天文仪'
 b.onclick=()=>selectPlanet(i-1);picker.append(b);return b
})
function request(){if(!raf)raf=requestAnimationFrame(step)}
function ui(){
 $('stage').classList.toggle('exploring',!!explore)
 let c=chapters[Math.min(3,Math.floor(time/3.75))],active=explore?explore.move:playing
 $('play').querySelector('svg').innerHTML=active?pauseIcon:rewindIcon
 $('play').setAttribute('aria-label',active?'暂停':'播放')
 $('tag').innerText=explore?(explore.id>=0?'ORBIT  /  0'+(explore.id+1):'FREE  ORBIT'):c[0]+'   /   IV'
 $('title').innerText=explore?(explore.id>=0?info[explore.id][0]:explore.kind==='macro'?'机芯':'自由观察'):c[1]
 $('take').querySelector('span').innerText=explore?'归还镜头':'探索天文馆'
 picker.hidden=!explore
 options.forEach((e,i)=>e.classList.toggle('chosen',!!explore&&explore.kind==='world'&&explore.id===i-1))
 $('audio').classList.toggle('mute',muted)
 $('audio').setAttribute('aria-pressed',String(!muted))
 $('stage').classList.toggle('split',wire);$('wire').classList.toggle('active',wire)
 $('wire').setAttribute('aria-pressed',String(wire))
 $('count').innerText='00:'+String(Math.floor(time)).padStart(2,'0')
 $('seek').value=time;$('seek').style.setProperty('--pct',time/15*100+'%')
}
function sound(){
 soundtrack.muted=muted
 if(playing&&!explore&&!muted){
  soundtrack.currentTime=time
  soundtrack.play().catch(()=>{})
 }else soundtrack.pause()
}
function interactivePose(e){
 let center=e.id>=0?planets[e.id].holder.getWorldPosition(V()):e.pivot.clone()
 let offset=V().setFromSpherical(e.orbit)
 return pose(center.clone().add(offset),center,e.roll,e.fov,.0016)
}
function orbitBlend(a,b,t){
 const f=a.eye.clone().sub(a.at), g=b.eye.clone().sub(b.at)
 const r=lerp(f.length(),g.length(),t)
 const turn=new T.Quaternion().setFromUnitVectors(f.normalize(),g.normalize())
 const center=a.at.clone().lerp(b.at,t)
 let q=new T.Quaternion().slerp(turn,t)
 return pose(center.clone().addScaledVector(f.applyQuaternion(q),r),center,lerp(a.roll,b.roll,t),lerp(a.fov,b.fov,t),lerp(a.blur,b.blur,t))
}
function enterLocal(){
 if(explore)return
 restorePlay=playing;playing=false;sound();release()
 const {eye,at,roll,fov}=current
 let orbit=new T.Spherical().setFromVector3(eye.clone().sub(at))
 explore={kind:time<3.75?'macro':time<6.94?'ring':'world',id:-1,t:time,pivot:at.clone(),orbit,roll,fov,move:false}
 transition=null
}
function selectPlanet(id){
 enterLocal()
 let e=explore,first=e.kind!=='world'||time>=11.52&&e.t===time
 const from=current
 if(first)e.t=9.8
 e.kind='world';e.id=id;e.pivot=V();e.roll=0;e.move=true
 e.fov=portrait?49:39
 let dist=id<0?(portrait?41:29):Math.max(3.1,planets[id].size*(id===3?7.7:6.8))*(portrait?1.44:1)
 e.orbit=new T.Spherical(dist,id<0?1.09:.98,id<0?-.36:-.28)
 transition={from,begin:performance.now(),length:1140,mode:'go',cross:first}
 if(first)freeze()
 last=performance.now();draw();request()
}
function take(){
 if(!explore){selectPlanet(-1);return}
 let same=explore.kind===(time<3.75?'macro':time<6.94?'ring':'world')&&time<11.52
 if(!same)freeze()
 else release()
 transition={from:current,begin:performance.now(),length:1230,mode:'back',cross:!same,fromTime:explore.t}
 explore=null;playing=false;request()
}
const overlay=document.createElement('canvas')
overlay.id='still';canvas.after(overlay)
function freeze(){
 overlay.width=Math.min(1120,canvas.width);overlay.height=Math.round(overlay.width/aspect)
 overlay.getContext('2d').drawImage(canvas,0,0,overlay.width,overlay.height)
 overlay.style.opacity=1
}
function release(){overlay.style.opacity=0;overlay.width=overlay.height=1}
function draw(){
 if(!ready)return
 let e=explore,t=e?e.t:time
 let kind=e?e.kind:time<3.75?'macro':time<6.94?'ring':'world'
 let elapsed=transition?ease(0,transition.length,performance.now()-transition.begin):0
 let offset=transition?.mode==='back'&&!transition.cross?transition.fromTime-t:0
 animate(t,kind==='world',offset,1-elapsed)
 let display=e?interactivePose(e):shot(t)
 if(transition){
  let tr=transition,k=elapsed
  if(tr.cross)overlay.style.opacity=1-k
  if(!tr.cross)display=orbitBlend(tr.from,display,k)
  else if(tr.mode==='go'){
   let dir=display.eye.clone().sub(display.at)
   display.eye.addScaledVector(dir,.34*(1-k))
  }else display.eye.lerp(display.at,.12*(1-k))
  if(k>=1){
   transition=null;release()
   if(tr.mode==='back'&&restorePlay&&time<15){playing=true;last=performance.now();sound()}
  }
 }
 current=display
 render(t,display,!!e,e?0:ease(11.52,13.35,t),kind)
 ui()
}
function step(stamp){
 raf=0
 let dt=Math.max(0,(stamp-last)/1000);last=stamp
 if(explore){
  if(explore.move)explore.t+=Math.min(.09,dt)
 }else if(playing){
  time=Math.min(15,time+dt)
  if(!muted&&!soundtrack.paused&&Math.abs(soundtrack.currentTime-time)>.095)time=soundtrack.currentTime
  if(segment&&time>=11){time=7;sound()}else if(time>=15){playing=false;sound()}
 }
 draw()
 if(playing||explore?.move||transition)request()
}
function toggle(){
 if(transition?.mode==='back'){restorePlay=!restorePlay;return}
 if(explore)explore.move=!explore.move
 else{if(time>=15)time=0;playing=!playing;sound()}
 last=performance.now();draw();request()
}
window.seekFilm=function(t){
 if(raf){cancelAnimationFrame(raf);raf=0}
 pendingSeek=true;segment=false;playing=false;explore=transition=drag=null;release();soundtrack.pause()
 time=clamp(Number(t)||0,0,15)
 if(ready)draw()
 return window.filmReady
}
function zoom(d){
 if(!explore)enterLocal()
 transition=null;release()
 let e=explore
 e.orbit.radius=clamp(e.orbit.radius*Math.exp(d),e.id>=0?planets[e.id].size*1.24:.13,e.kind==='macro'?22:69)
 draw()
}
canvas.onwheel=ev=>{ev.preventDefault();if(time>=11.52&&!explore)selectPlanet(-1);zoom(clamp(ev.deltaY,-110,110)*.0019)}
canvas.onpointerdown=ev=>{
 if(!ready||ev.button!==0)return
 drag={x:ev.clientX,y:ev.clientY,moved:false}
 canvas.setPointerCapture(ev.pointerId)
}
canvas.onpointermove=ev=>{
 if(!drag)return
 let dx=ev.clientX-drag.x,dy=ev.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<3)return
 if(!explore&&time>=11.52)selectPlanet(-1)
 if(!explore)enterLocal()
 transition=null;release()
 drag.moved=true;drag.x=ev.clientX;drag.y=ev.clientY
 let orbit=explore.orbit
 orbit.theta-=dx*5.7/canvas.clientWidth;orbit.phi=clamp(orbit.phi-dy*4.4/canvas.clientHeight,.012,PI-.012)
 draw()
}
canvas.onpointerup=ev=>{
 if(!drag)return
 let moved=drag.moved;drag=null
 if(moved)return
 const rect=canvas.getBoundingClientRect(),mouse=new T.Vector2((ev.clientX-rect.left)*2/rect.width-1,1-(ev.clientY-rect.top)*2/rect.height)
 if(world.visible&&(explore||time<11.83)){
  const ray=new T.Raycaster();ray.setFromCamera(mouse,cam)
  const hit=ray.intersectObjects(planets.filter(p=>p.pivot.visible).map(p=>p.sphere),false)[0]
  if(hit){selectPlanet(planets.findIndex(p=>p.sphere===hit.object));return}
 }
 toggle()
}
canvas.onpointercancel=()=>drag=null
$('take').onclick=take;$('play').onclick=toggle
$('audio').onclick=()=>{muted=!muted;sound();ui()}
$('wire').onclick=()=>{wire=!wire;draw()}
$('frame').onclick=()=>{view=portrait?'landscape':'portrait';resize()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('again').onclick=()=>{window.seekFilm(0);toggle()}
$('seek').oninput=e=>window.seekFilm(+e.target.value)
window.addEventListener('keydown',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.altKey)return
 let key=ev.key.toLowerCase()
 let cmd={m:'audio',v:'frame',f:'full',w:'wire',r:'again',e:'take'}[key]
 if(cmd)$(cmd).click()
 else if(key===' '){ev.preventDefault();toggle()}
 else if(key==='escape'&&explore)take()
 else if(key==='arrowright'||key==='arrowleft'){ev.preventDefault();window.seekFilm(time+(key==='arrowright'?1:-1)/60)}
 else if(/^[0-5]$/.test(key))selectPlanet(+key-1)
 else if(key==='h')$('stage').classList.toggle('clean')
})
window.addEventListener('resize',resize)
function init(){
 resize();effects.logo.value=logoTexture();ready=true
 $('status').innerText=''
 if(!pendingSeek&&query.has('t'))time=clamp(+query.get('t')||0,0,15)
 draw()
 if(!pendingSeek&&query.has('play'))toggle()
}
window.filmReady=logoImage.decode().then(init).catch(err=>{
 $('status').innerText='初始化失败 · '+err.message
 throw err
})
