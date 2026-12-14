"use strict";

function seaLevel(t){
 // Three linear rack speeds. The final stroke is the six-chord register.
 return t<=18?clamp(t/18)*.72:t<=20?.72+.10*(t-18)/2:t<24?.82+.18*(t-20)/4:1
}

function filmCam(t,s){
 if(t<8.5){
 let u=t/8.5,travel=u*u*(2-u),turn=ramp(1,8.7,t);
 return [[-7.86-1.93*turn,5.88+1.02*sin(PI*u),4.29+5.86*travel],lerp([-7.65,5.38,2.04],[0,1.88,-1.35],turn),38+21*turn]
 }
 if(t<13.5){
 let u=(t-8.5)/5;
 return [[-4.5+6*u,s.water+.51+.41*u,13.65+1.5*u],[-1+1.9*u,s.water+2.23,-.6],47]
 }
 if(t<18.4){
 let u=(t-13.5)/4.9;
 return [[5.2-6*u,10.81+1.52*u,10.5-2.1*u],[0,0,0],49-6*u]
 }
 if(t<21.2){
 let u=(t-18.4)/2.8;
 return [[3.17-2.56*u,1.6+.92*u,5.64+1.85*u],[0,2.25+11.4*ramp(.50,1,u),-2.45+3.6*ramp(.50,1,u)],38+14*u]
 }
 if(t<27.5){
 let u=(t-21.2)/6.3;
 return [[1.28-3*u,2.5+.91*u,14.57+4.3*u],[0,5.2,-4],40.4]
 }
 if(t<32.5){
 let u=(t-27.5)/5;
 return [[6.58-3.3*u,4.25+4.47*u,7.85],[0,5.52,-5.86],46]
 }
 let u=smooth((t-32.5)/7.5);
 return [[0,2.31+2.44*u,16.52+7.68*u],[0,3.52,-1],40.4+3*u]
}
function seatCam(i,s){
 return [null,[at(-.817,14.08,5.63),[0,2.85,-1.61],58],
 [[.1,s.water+1.21,12.9],[0,2.12,-1.72],61],
 [at(1.052,14.28,9.6),[0,2.27,-1.25],59]][i]
}
function overview(s){return [[0,5.06,23.81],[0,mix(1.42,3.78,s.close),0],43.6]}
function concertCam(s){
 let u=s.clock/40;
 return [[6.7*sin(u*TAU),4.85-2.93*sin(2*TAU*u),21.2+3.15*cos(u*TAU)],[0,3.94,-.97],42]
}
function composition(s,mode,seat,az,zoom){
 let c=s.cut?[[sin(az)*26,9,cos(az)*26],[0,1,0],40]:seat?seatCam(seat,s):mode==='film'?filmCam(s.t,s):mode==='concert'?concertCam(s):overview(s);
 const aspect=innerWidth/innerHeight;
 c[2]=Math.min(106,360/PI*Math.atan(Math.tan(c[2]*PI/360)*pow(max(1,1.68/aspect),.74)*zoom));return c
}
// UI START
const $=id=>document.getElementById(id),seats=[...document.querySelectorAll('[data-seat]')];
let mode='manual',running=false,h=1,pos=0,seat=0,cut=false,az=.36,zoom=1,start=0,lastState;
let ctx,source,enabled=false,cachedMode,tracks,liveGain;
function silence(){
 if(source){let old=source;source=null;old.stop();old.disconnect()}
 if(liveGain){liveGain.disconnect();liveGain=null}
}
function soundtrack(){
 silence();if(!enabled||(!running&&mode!=='manual'))return;
 if(mode!==cachedMode){tracks=Score.generate(mode);cachedMode=mode}
 let loop=mode==='manual',audio=Score.render(tracks,seat,loop),buf=ctx.createBuffer(2,audio[0].length,Score.rate);
 audio.forEach((ch,i)=>buf.copyToChannel(ch,i));
 source=ctx.createBufferSource();source.buffer=buf;source.loop=loop;
 liveGain=ctx.createGain();source.connect(liveGain).connect(ctx.destination);
 source.start(0,loop?0:Math.min(39.99,pos))
}
function toggleAudio(){
 if(!ctx)ctx=new AudioContext();
 ctx.resume();enabled=!enabled;
 $('waves').setAttribute('d',enabled?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 10 5 5m-5 0 5-5');
 $('sound').setAttribute('aria-pressed',enabled);
 $('sound').title=(enabled?'关闭声音':'开启声音')+'  M';
 $('sound').setAttribute('aria-label',$('sound').title);soundtrack()
}
function tickSound(old,n){
 if(!enabled||!liveGain||old===n)return;
 let gates=[.72,.82,.847,.874,.901,.928,.955,1],hit=gates.findIndex(x=>(old<x)!==(n<x));
 if(hit<0&&floor(old*36)===floor(n*36))return;
 let a=new Float32Array(hit<=0?6300:36000);
 Score.strike(a,0,hit<0?46:[34,50,57,62,65,69,76,81][hit],hit<0?.06:.14,a.length/Score.rate,hit<=0?2:0);
 if(hit>0&&hit<7)for(let k of Score.register[hit-1])Score.strike(a,.018,k,.046,1.38,0);
 let node=ctx.createBufferSource();node.buffer=ctx.createBuffer(1,a.length,Score.rate);node.buffer.copyToChannel(a,0);
 let pan=ctx.createStereoPanner();pan.pan.value=[0,.43,0,-.49][seat];
 node.connect(pan).connect(liveGain);node.start()
}
function labels(s,cam){
 const vpM=vp(...cam,innerWidth/innerHeight);
 let out='';
 let reads=[['浮筒',[-towerX+R,s.water+.18,1],-1,.65],['主索轮',[-towerX,gy,2],-1,.27],['凸轮',[camX,gy,2.5],1,.29],['配重',[towerX+R,2.95-s.rise,1],1,.46],['扇形台',[0,.1,4.66+s.slide],1,.65],['反射镜',pivot,-1,.45]];
 for(let [name,p,d,f] of reads){
 let q=pt(vpM,p),w=vpM[3]*p[0]+vpM[7]*p[1]+vpM[11]*p[2]+vpM[15],x=innerWidth*(1+q[0]/w)/2,y=innerHeight*(1-q[1]/w)/2;
 let b=innerWidth*(d<0?.085:.915),e=innerHeight*f;
 out+='<path opacity=".72" d="M'+x+' '+y+' L'+(b-d*innerWidth*.086)+' '+e+' H'+b+'"/><circle fill="#b5e8e0" cx="'+x+'" cy="'+y+'" r="3"/><text x="'+b+'" y="'+(e-8)+'" text-anchor="'+(d<0?'start':'end')+'">'+name+'</text>'
 }
 if(innerWidth>700){
 let line=[];
 for(let x of [-12,12]){
 let p=[x,s.water,0],q=pt(vpM,p),w=vpM[3]*x+vpM[7]*s.water+vpM[15];
 line.push([innerWidth*(1+q[0]/w)/2,innerHeight*(1-q[1]/w)/2])
 }
 out+='<path stroke="#6fc9d1" stroke-dasharray="5 6" d="M'+line[0].join(' ')+' L'+line[1].join(' ')+'"/><text x="'+(line[0][0]+8)+'" y="'+(line[0][1]-7)+'">水线 '+s.water.toFixed(2)+' m</text>'
 }
 $('lines').innerHTML=out
}
function table(s){
 let rows=[['浮筒 ↑',s.rise,3.6,'m'],['配重 ↓',s.rise,3.6,'m'],['主索轮',s.shaft*180/PI,144,'°'],['凸轮轴',s.cam*180/PI,288,'°'],['推杆 ↓',s.close*.46,.46,'m'],['台瓣内收',2.3-s.slide,2.3,'m'],['反射镜偏转',mirrorAngle(s.tilt),+mirrorAngle(1).toFixed(2),'°']];
 for(let j=0;j<6;j++)rows.push(['声板 '+(6-j)+' / '+(7+j),s.open[5-j]*1.51*180/PI,86.52,'°']);
 $('readings').innerHTML=rows.map(([name,v,total,u])=>'<tr><td>'+name+'</td><td>'+v.toFixed(u==='m'?3:1)+' '+u+'</td><td>'+total+' '+u+'</td></tr>').join('')
}
function ui(s,cam){
 $('section').hidden=!cut;
 if(cut)labels(s,cam);
 if(!$('panel').hidden)table(s);
 $('cut').setAttribute('aria-pressed',cut);
 seats.forEach((b,i)=>b.setAttribute('aria-pressed',seat===i&&!cut));
 for(let [id,v,k] of [['time',pos,40],['tide',h*100,100]]){
 $(id).value=v;$(id).style.setProperty('--at',v/k*100+'%')
 }
 $('percent').textContent=+(h*100).toFixed(1)+'%';
 $('tc').innerHTML='00:'+String(floor(pos)).padStart(2,'0')+' <span>/ 00:40</span>';
 $('picon').setAttribute('d',running?'M5 4H10V20H5ZM14 4H19V20H14Z':'M7 4 20 12 7 20Z');
 let name=(running?'暂停':pos===40?'重播':pos?'继续':'播放')+(mode==='concert'?'演出':'影片');
 $('filmLabel').textContent=name;$('play').setAttribute('aria-label',name);$('play').title=name+'  空格';
 $('go').disabled=h!==1||(running&&mode==='concert');
 $('go').textContent=h!==1?'未达满潮':running&&mode==='concert'?'演出中':'启动演出';
 $('status').textContent=h<.14?'退潮 · 龙骨显露':h<.72?'涨潮 · 舞台合拢':h<.82?'合台 · 镜架转向':h<1?'引光 · 声板展开':pos===40?'终曲 · 谢幕':s.playing?'满潮 · 日光和弦':'满潮 · 限位就绪'
}
function render(){
 if(mode==='film')h=seaLevel(pos);
 let time=mode==='manual'?h*24:pos,clock=mode==='concert'?pos:mode==='film'&&pos>=24?pos-24:-1;
 let s=transfer(h,time,clock,cut),cam=composition(s,mode,seat,az,zoom);
 lastState=s;drawScene(cam,s);ui(s,cam);
}
let frame=0;
function pauseTransport(){
 running=false;cancelAnimationFrame(frame);silence()
}
function animate(){
 if(!running)return;
 pos=clamp((performance.now()-start)/1000,0,40);
 if(pos>=40)pauseTransport();
 render();if(running)frame=requestAnimationFrame(animate)
}
function play(){
 if(running){pauseTransport();render();return}
 if(mode==='manual')mode='film';
 if(pos===40)pos=0;
 if(!ctx && window.AudioContext && window.navigator.userActivation?.isActive)toggleAudio();
 if(enabled)ctx.resume();
 running=true;soundtrack();start=performance.now()-pos*1000;animate()
}
function performanceStart(){
 if(h!==1)return false;
 pauseTransport();mode='concert';pos=0;play();return true
}
function setTide(percent){
 if(!Number.isFinite(+percent))throw TypeError('Tide must be a finite percentage');
 const previous=h,changed=mode!=='manual';
 if(changed)pauseTransport();mode='manual';pos=0;h=clamp(+percent/100);
 if(changed)soundtrack();tickSound(previous,h);
 render();return h*100
}
function reset(){
 pauseTransport();mode='manual';seat=0;cut=false;az=.36;zoom=1;h=pos=0;
 $('panel').hidden=true;$('table').setAttribute('aria-expanded',false);soundtrack();render()
}
function seek(t,kind){
 if(!Number.isFinite(+t))throw TypeError('Time must be finite');
 pauseTransport();mode=kind;pos=clamp(+t,0,40);if(mode==='concert')h=1;
 seat=0;cut=false;zoom=1;az=.36;
 $('panel').hidden=true;$('table').setAttribute('aria-expanded',false);
 render();gl.finish();return pos
}
window.seekFilm=t=>seek(t,'film');
window.seekConcert=t=>seek(t,'concert');
window.setTide=setTide;
window.getTheatreState=()=>({...lastState,mode,seat,position:pos,running,ready:h===1,mirrorDegrees:mirrorAngle(lastState.tilt)});
window.startConcert=performanceStart;
function chooseSeat(i){seat=i;cut=false;zoom=1;soundtrack();render()}
$('time').oninput=e=>{pauseTransport();if(mode!=='concert')mode='film';pos=+e.target.value;render()};
$('tide').oninput=e=>setTide(+e.target.value);
$('play').onclick=play;$('go').onclick=performanceStart;$('reset').onclick=reset;
$('sound').onclick=toggleAudio;
$('table').onclick=$('close').onclick=()=>{$('panel').hidden=!$('panel').hidden;$('table').setAttribute('aria-expanded',!$('panel').hidden);if(!$('panel').hidden)table(lastState)};
$('cut').onclick=()=>{cut=!cut;zoom=1;render()};
seats.forEach((b,i)=>b.onclick=()=>chooseSeat(i));
function hideUI(){document.documentElement.classList.toggle('clean')}
$('hide').onclick=hideUI;
let dragging;
canvas.onpointerdown=e=>{dragging=[e.clientX,az];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(dragging&&cut){az=dragging[1]+(e.clientX-dragging[0])*.009;render()}};
canvas.onpointerup=e=>{if(!cut&&document.documentElement.classList.contains('clean')&&dragging&&abs(e.clientX-dragging[0])<4)hideUI();dragging=null};
canvas.onpointercancel=()=>dragging=null;
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.54,1.38);render()};
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
 let k=e.key.toLowerCase();
 if(k===' '){e.preventDefault();play()}
 if(['0','1','2','3'].includes(k))chooseSeat(+k);
 if(k==='c')$('cut').click();if(k==='h')hideUI();if(k==='m')toggleAudio();if(k==='r')reset();
 if(k==='escape'){document.documentElement.classList.remove('clean');if(!$('panel').hidden)$('close').click()}
});
window.addEventListener('resize',render);
if(document.documentElement.classList.contains('clean'))window.seekFilm(0);else render();
window.filmReady=true;
