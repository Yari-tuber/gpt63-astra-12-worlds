'use strict';
const $=s=>document.querySelector(s);
const query=new URLSearchParams(location.search);
const base=Motion.generate(),example={t:4.25,x:-1.1,z:-3,r:2.55};
let route=base,examplePath=null,events=[],time=0,speed=1,running=false,request=0,last=0;
let view={mode:'film'},compare=false,placing=false,drag=null,returnView=null,resume=false;
let clean=document.documentElement.classList.contains('clean'),hintTimer=0;
const seconds=v=>clamp(Number(v)||0,0,25);
function gardenAt(t){
 const found=events.findLast(e=>e.t<=t);
 return found&&!found.remove?found:null
}
function msg(value,ms=3200){
 clearTimeout(hintTimer);$('#hint').textContent=value;$('#hint').hidden=!value;
 if(ms)hintTimer=setTimeout(()=>$('#hint').hidden=true,ms)
}
function resize(){
 const box=$('#frame').getBoundingClientRect();
 const scale=min(devicePixelRatio||1,clean?3840/box.width:1920/box.width);
 mainCanvas.width=2*Math.round(box.width*scale/2);mainCanvas.height=Math.round(box.height*scale);
 paint()
}
function format(t){return '00:'+t.toFixed(2).padStart(5,'0')}
function paint(){
 const w=mainCanvas.width,h=mainCanvas.height,g=gardenAt(time);
 if(compare){
  if(!events.length&&!examplePath)examplePath=Motion.generate(example,base);
  gl.disable(gl.SCISSOR_TEST);gl.clearColor(.026,.046,.069,1);gl.clear(gl.COLOR_BUFFER_BIT);
  const opt={mode:'top'};
  render(time,base,opt,null,[0,h/4,w/2,h/2]);
  render(time,events.length?route:examplePath,opt,events.length?g:time>=example.t?example:null,[w/2,h/4,w/2,h/2]);
  $('#variant').textContent=events.length?'B　自定路径':'B　花坛绕行';
 }else render(time,route,view,g,[0,0,w,h]);
 $('#pair').hidden=!compare;
 $('#stamp').textContent=format(time);
 $('#scrub').value=time;$('#scrub').style.setProperty('--p',time*4+'%');
 $('#stateIcon').setAttribute('d',running?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3 21 12 6 21Z');
 const cap=compare?'同步俯视　/　1,000 人':view.mode==='lock'?'橙伞　/　0974':view.mode==='top'?'俯角　/　'+Math.round(view.tilt??90)+'°':time<3?'01　白线':time<10.7?'02　散场':time<15.5?'03　雨燕':'04　六条街';
 $('#caption').textContent=cap;
 $('#garden span').textContent=placing?'取消放置':g?'撤走花坛':'放花坛';
 $('#garden').classList.toggle('on',!!g||placing);
 $('#compare').classList.toggle('on',compare);
 for(let b of document.querySelectorAll('[data-view]'))b.classList.toggle('on',!compare&&b.dataset.view===view.mode);
 document.body.classList.toggle('orbit',view.mode!=='film'&&!compare);document.body.classList.toggle('aim',placing);
}
function stop(){running=false;cancelAnimationFrame(request)}
function tick(now){
 if(!running)return;
 time=seconds(time+max(0,now-last)*.001*speed);last=now;
 if(time>=25)running=false;
 paint();if(running)request=requestAnimationFrame(tick)
}
function play(){
 if(placing)endPlace();
 if(running)return;
 if(time>=25)time=0;
 running=true;last=performance.now();request=requestAnimationFrame(tick)
}
function toggle(){if(running){stop();paint()}else play()}
window.seekFilm=function(t){
 stop();time=seconds(t);paint();gl.flush();return time
};
function endPlace(){
 placing=false;$('#guide').hidden=true;msg('');if(returnView)view=returnView;returnView=null
}
function mode(name){
 if(placing)endPlace();compare=false;view={mode:name};
 if(name==='top'||name==='lock')msg('拖动画面改变角度　·　滚轮缩放');
 else msg('');paint()
}
function setGarden(o){
 events=events.filter(e=>e.t<o.t);events.push(o);
 route=Motion.generate(o,base,route);examplePath=null;
}
function gardenClick(){
 if(placing){endPlace();paint();if(resume)play();return}
 compare=false;
 const old=gardenAt(time);
 if(old){
 setGarden({...old,t:time,remove:true});last=performance.now();paint();msg('花坛已撤走，行人逐渐回到原路');return
 }
 resume=running;stop();returnView=view;view={mode:'top',center:0,zoom:1.01};placing=true;
 msg('点击广场放置花坛　·　Esc 取消',0);paint()
}
function locationOnPlaza(e){
 const b=mainCanvas.getBoundingClientRect(),u=(e.clientX-b.left)/b.width-.5,v=(e.clientY-b.top)/b.height-.5;
 const cam=camera(time,route,view,b.width/b.height);
 const l=cam.eye[1]*2/cam.lens[1],s=l/b.height;
 let x=clamp(u*b.width*s,-26.2,26.2),z=clamp(v*l,-11.4,10.4),r=2.55;
 const guide=$('#guide');guide.hidden=false;guide.style.width=guide.style.height=2*r/s+'px';guide.style.left=b.width*.5+x/s+'px';guide.style.top=b.height*.5+z/s+'px';
 return {x,z,r,t:time}
}
function compareClick(){
 if(placing)endPlace();
 compare=!compare;
 if(compare&&!events.length){stop();time=12.6;msg('同一时刻 · 右侧在 4.25 秒放入花坛')}
 else msg('');paint()
}
function toggleUI(){
 if(placing)endPlace();
 clean=!clean;document.documentElement.classList.toggle('clean',clean);resize()
}
mainCanvas.onpointerdown=e=>{
 if(placing){
 const o=locationOnPlaza(e);setGarden(o);endPlace();paint();if(resume)play();else msg('花坛已放置 · 播放查看绕行');return
 }
 drag={x:e.clientX,y:e.clientY,tilt:view.tilt??(view.mode==='lock'?29:90),yaw:view.yaw||0,moved:false};
 mainCanvas.setPointerCapture(e.pointerId)
};
mainCanvas.onpointermove=e=>{
 if(placing){locationOnPlaza(e);return}
 if(!drag)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(hypot(dx,dy)<4&&!drag.moved)return;
 drag.moved=true;if(compare||view.mode==='film')return;
 view.yaw=drag.yaw-dx*.31;view.tilt=clamp(drag.tilt+dy*.26,view.mode==='lock'?12:30,90);
 msg('');paint()
};
mainCanvas.onpointerup=()=>{if(drag&&!drag.moved)toggle();drag=null};
mainCanvas.onpointercancel=()=>drag=null;
mainCanvas.onwheel=e=>{
 if(placing||compare||view.mode==='film')return;
 e.preventDefault();view.zoom=clamp((view.zoom||1)*Math.exp(e.deltaY*.0011),view.mode==='top'?.32:.56,1.52);paint()
};
for(let b of document.querySelectorAll('[data-view]'))b.onclick=()=>mode(b.dataset.view);
$('#scrub').oninput=e=>seekFilm(e.target.value);
$('#speed').oninput=e=>{speed=+e.target.value;$('#speedText').textContent=speed.toFixed(2)+'×';e.target.style.setProperty('--p',(speed-.05)/.95*100+'%')};
$('#play').onclick=toggle;$('#replay').onclick=()=>{seekFilm(0);play()};
$('#compare').onclick=compareClick;$('#garden').onclick=gardenClick;$('#hide').onclick=toggleUI;
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.key==='Escape'){if(placing)gardenClick();else if(clean)toggleUI();else mode('film')}
 if(e.key.toLowerCase()==='h')toggleUI();
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seekFilm(time+(e.key==='ArrowRight'?1:-1)/24)}
 if(['1','2','3'].includes(e.key))mode(['film','lock','top'][+e.key-1])
});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();paint()}});
function download(){
 stop();paint();
 const path=compare&&!events.length?examplePath:route;
 const parts=['t_s,id,x_m,y_m,z_m,warm,street\n'];
 for(let f=0;f<=Motion.frames;f++){
 let buf='',ts=(f/Motion.rate).toFixed(6);
 for(const a of agents){
 let k=f*Motion.stride+2*a.id,x=path[k],z=path[k+1];
 buf+=ts+','+a.id+','+x.toFixed(4)+','+feet(z).toFixed(4)+','+z.toFixed(4)+','+Number(a.warm)+','+(a.street+1)+'\n'
 }
 parts.push(new TextEncoder().encode(buf))
 }
 let link=document.createElement('a');link.download='swift-'+(path===base?'base':'garden')+'.csv';
 link.href=URL.createObjectURL(new Blob(parts,{type:'text/csv'}));link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
$('#save').onclick=download;
if(query.get('garden')==='1')setGarden(example);
if(['top','lock'].includes(query.get('view')))view.mode=query.get('view');
compare=query.get('view')==='compare';
time=seconds(query.get('t')??(compare?12.6:0));
resize();window.filmReady=true;
if(!clean&&!query.has('t')&&!compare)play();
