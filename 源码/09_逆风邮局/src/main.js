import {T,V,PI,tau,R,C,sin,cos,pow,abs,min,max,sqrt,clamp,mix,sm,rnd,pick,col,navy,teal,patina,bronze,copper,gold,red,ivory,lamp,group,anchor,align,point,mesh,box,cyl,rock,ring,line,chain,geo,batch,glow,shadow,ball,mail,place} from './core.js'
import {playback as demo} from './recording.js'
import {wind,step,start,DT} from './logic.js'
import {sky} from './sky.js'
import {buildLand,crossing,night} from './land.js'
import {weather} from './weather.js'
import {hero} from './hero.js'
import {props} from './props.js'
if(!document.querySelector('#view').getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true})){
 document.body.innerHTML='<p style="padding:8vw;font-size:22px">逆风邮局需要 WebGL 2。请在启用图形加速的浏览器中打开。</p>'
 throw Error('WebGL 2 unavailable')
}
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,alpha:false,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.12,155),world=group(scene)
const skyUpdate=sky(scene)
buildLand(world)
const update=[crossing(world),props(world),hero(world)]
const air=weather(scene)
const sun=place(scene,new T.DirectionalLight(0xffe4bc,2.25),5,22,5),fill=place(scene,new T.HemisphereLight(0xfff9ee,0x9fcbe1,1.77))
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-10,top:10,near:.1,far:50})
sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00038;sun.shadow.normalBias=.014
sun.target=place(scene,new T.Object3D(),0,11,0)
const rim=place(scene,new T.DirectionalLight(0xffeba5,1.38),3,5,-6)
const light=place(scene,new T.PointLight(0xffb548,2.7,3.8),0,13,1.2)
const saltLight=place(scene,new T.PointLight(0x4be7ff,0,5.6),1.26,13.8,-.34)
 scene.fog=new T.FogExp2(0xfce9cf,.019)
function resize(){
 const w=innerWidth,h=innerHeight
 renderer.setPixelRatio(min(devicePixelRatio,1920/w,1280/h))
 renderer.setSize(w,h,false);camera.aspect=w/h
 camera.fov=39*max(1,min(1.49,1.37/camera.aspect))
 camera.updateProjectionMatrix()
}
resize()
function render(g){
 let {s,t,win,d,turn}=g
 const span=sm(28.5,33,s)*(1-sm(48,52,s)),pull=sm(1.45,7,win),back=sm(6.2,12.91,win),zoom=sm(11.86,15.3,win)
 let follow=s+mix(.57,1.32,sm(0,4,s))+span*.84
 let focus=mix(follow,C,back),rot=focus/R,n=night(focus)
 world.rotation.z=rot
 let port=sm(49.2,56.3,s)
 let distance=10.42+span*3.62+port*3.65
 let offset=span*5.9
 camera.position.set(0,mix(R+4.4+offset+port*.42,17,pull),mix(distance+d,55-zoom*23,pull))
 camera.lookAt(0,mix(R+.91+port*1.83,1.56+zoom*8.45,pull),mix(d,0,pull))
 sun.position.set(mix(6,-4,n),22,5);sun.intensity=1.85-n*.58;sun.color.set(0xffdbaf).lerp(col(0x98c6ff),n)
 fill.intensity=1.65-.38*n;fill.color.set(0xfffcff).lerp(col(0xa1befc),n);fill.groundColor.set(0xa6cddd).lerp(col(0x8b72aa),n)
 rim.intensity=1.83;rim.color.set(0xffefb8).lerp(col(0x8fdfff),n)
 light.position.set((s-follow)*1.06-.74,R+1.03,d+1.49)
 light.intensity=(.5+1.79*n)*(1-pull)
 saltLight.intensity=(3.85+.51*sin(t*2.18))*sm(19,22,s)*sm(32.9,29,s)
 scene.fog.color.set(0xffefce).lerp(col(0x40699e),n)
 scene.fog.density=(.019+n*.005)*(1-.81*pull)
 for(let f of update)f(g)
 air(g,focus,pull)
 skyUpdate(t,n,rot,pull,camera.aspect)
 renderer.render(scene,camera)
}
const frames=demo()
import {player} from './audio.js'
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search)
const clean=params.get('clean')==='1'
const keys=new Set()
let state=start(),mode='game',paused=false,clock=0,last=performance.now(),carry=0,click=false,pressedUp=false
const audio=player(()=>paused||mode==='seek'||mode==='end'||document.hidden?null:state)
const key=t=>'<kbd>'+t+'</kbd>',bar='<i></i>',right=key('→'),space=key('空格'),use=key('E')
function hint(g){
 let {s,turn,blue,win,fall}=g
 if(mode==='film'||mode==='end')return (mode==='film'?'连续通关演示':'演示结束')+bar+key('P')+' 返回游戏'
 if(win)return win>11?key('R')+' 再送一封':''
 if(fall)return key('R')+' 从邮局重开'
 if(!g.begun)return key('←')+right+' 行走'+bar+space+' 按住展帆'+bar+use+' 互动'
 if(s<4.7)return '看红白风向袋'+bar+right+' 向灯塔出发'
 if(s<11.71)return '顺风过盐坡'+bar+'按住 '+right+' + '+space+' 展帆'
 if(s<21.21)return '前方逆风'+bar+'松开 '+space+' 收帆，按 '+right+' 前进'
 if(s<29.8)return '穿过盐洞'+bar+'沿着蓝水晶向右走'
 if(s<=34.7&&!turn)return (s<30.7?'靠近风塔':use+' 转桥一次')+bar+right+' 保持原路'
 if(s<=33.7&&turn)return (turn<2.4?'旋桥转动中':'原路已断')+bar+(blue?'<b>蓝灯道已选</b> '+right+' 上桥':key('↑')+' 选蓝灯道')
 if(s<36.97&&turn&&!blue)return '<b>断桥</b>'+bar+key('←')+' 退回岔口，按 '+key('↑')+' 改道'
 if(s<49)return '跨越旋桥'+bar+right+' 走向对岸'
 if(s<56.05)return '收帆靠岸'+bar+right+' 走近灯塔'
 return use+' 投递发光的信'
}
let lastHelp=''
function interfaceFor(g){
 $('hud').hidden=clean||mode==='seek'
 if($('hud').hidden)return
 const {s,win,fall,begun}=g
 $('brand').hidden=begun
 $('location').hidden=!!win
 $('place').textContent=s<12?'日照盐田':s<21.2?'逆风坡':s<30?'背光盐洞':s<36?'风塔岔口':s<49?'潮汐旋桥':'星岸灯塔'
 $('progress').style.display=begun?'block':'none'
 $('progress').firstElementChild.style.width=clamp(s/57.2)*100+'%'
 $('direction').textContent=begun?(g.flow<-.32?'← 逆风':g.flow<.4?'微风':'顺风 →'):''
 $('task').textContent=begun?'':'把发光的信送到灯塔'
 let help=hint(g)
 if(help!==lastHelp){$('help').innerHTML=lastHelp=help}
 $('help').hidden=!help
 $('message').style.top=win?'64%':'27%'
 $('message').hidden=!(fall>.66||win>12.1&&mode==='game')
 if(!$('message').hidden)$('message').innerHTML=fall?'<strong>失足落入盐谷</strong>扳动风塔后，回到岔口选蓝灯道。':'<strong>回信抵达了</strong>灯塔的光，又落在出发的盐田。'
}
function draw(){render(state);interfaceFor(state)}
function reset(film=false){
 keys.clear();click=pressedUp=false;paused=false;$('map').hidden=true
 mode=film?'film':'game';clock=carry=0;last=performance.now();state=film?frames[0]:start()
 audio.reset();draw();last=performance.now()
}
function mapToggle(){
 paused=!paused;keys.clear();click=pressedUp=false;$('map').hidden=!paused
 last=performance.now()
}
function soundToggle(){let on=audio.toggle();$('waves').style.display=on?'':'none';$('mute').style.display=on?'none':''}
$('mute').style.display='none'
$('sound').onclick=soundToggle
$('chart').onclick=$('close').onclick=mapToggle
$('replay').onclick=()=>{audio.enable();reset(mode==='game')}
function press(code){
 if(code==='KeyV'){soundToggle();return}
 audio.enable()
 if(code==='KeyM'||code==='Escape'&&paused){mapToggle();return}
 if(code==='KeyP'){reset(mode==='game');return}
 if(code==='KeyR'||code==='Escape'){reset();return}
 if(paused||mode!=='game')return
 keys.add(code)
 if(code==='KeyE'||code==='Enter')click=true
 if(code==='KeyW'||code==='ArrowUp')pressedUp=true
}
addEventListener('keydown',e=>{
 if(!/^(Arrow(Up|Down|Right|Left)|Key[WASDERPMV]|Enter|Escape|Space)$/.test(e.code)||e.ctrlKey||e.metaKey||e.altKey)return
 e.preventDefault();if(!e.repeat)press(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('pointerdown',e=>{if(e.target!==$('sound')&&!$('sound').contains(e.target))audio.enable()})
addEventListener('blur',()=>{keys.clear();click=pressedUp=false})
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.k)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.k)
}
function tick(){
 let held=(a,b)=>keys.has(a)||keys.has(b)
 step(state,{move:+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),sail:keys.has('Space'),use:click||held('KeyE','Enter'),up:pressedUp||held('ArrowUp','KeyW'),down:held('ArrowDown','KeyS')})
 click=pressedUp=false
}
function loop(now){
 let elapsed=max(0,(now-last)*.001);last=now
 if(!paused&&mode!=='seek'&&mode!=='end'&&!document.hidden){
 if(mode==='film'){
 clock+=elapsed
 state=frames[min(frames.length-1,Math.floor(clock*60))]
 if(clock>=window.duration)mode='end'
 }else{
 carry+=min(elapsed,.16)
 while(carry>=DT){tick();carry-=DT}
 }
 draw()
 }
 requestAnimationFrame(loop)
}
window.duration=window.filmDuration=frames.length/60
window.seekFilm=seconds=>{
 mode='seek';paused=false;$('map').hidden=true;keys.clear()
 state=frames[clamp(Math.round((Number(seconds)||0)*60),0,frames.length-1)]
 draw()
 return state.t
}
window.playFilm=()=>reset(true)
window.restartGame=()=>reset()
addEventListener('resize',()=>{resize();draw()})
if(params.has('t'))window.seekFilm(params.get('t'))
else reset(params.get('film')==='1')
if(params.has('map')&&!clean)mapToggle()
requestAnimationFrame(loop)
