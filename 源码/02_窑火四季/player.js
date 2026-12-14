'use strict';
const param=new URLSearchParams(location.search);
const bar=get('bar'),deck=get('deck'),canvas=get('film'),stage=get('stage');
const buttons=id=>Array.from(get(id).querySelectorAll('button'));
const cams=buttons('cameras'),glazes=buttons('glazes'),seasons=buttons('seasons');
const cards=[[0,'雾起'],[1.2,'踏雪过桥'],[4.02,'流光'],[6.3,'青花初现'],[10.45,'绕耳'],[12.55,'春信'],[15.74,'长夏'],[19.7,'秋山'],[24.35,'入月'],[26.81,'窑印'],[29.63,'窑火'],[33.57,'釉中焰']];
let timer,dragging=null;
function show(){
 if(clean)return;
 document.body.classList.remove('idle');clearTimeout(timer);
 timer=setTimeout(()=>{if(playing&&deck.hidden&&!dragging)document.body.classList.add('idle')},1870)
}
function slider(id,value){
 const el=get(id);el.value=value;
 el.style.setProperty('--p',(value-el.min)/(el.max-el.min)*100+'%')
}
function syncUI(){
 if(!playing)show();
 const ss=seasonOverride??seasonCurve(t);
 slider('time',t);slider('season',ss);slider('yaw',angleOffset);
 get('clock').textContent=t.toFixed(2).padStart(5,'0');
 get('deg').textContent=(angleOffset>0?'+':'')+angleOffset.toFixed(1)+'°';
 get('chapter').textContent=shot?cams[shot].textContent:cards.filter(c=>c[0]<=t).at(-1)[1];
 get('play').querySelector('path').setAttribute('d',playing?'M6 4H10V20H6ZM14 4H18V20H14Z':'M6 4L20 12L6 20Z');
 get('back').classList.toggle('on',direction<0);
 get('auto').classList.toggle('on',seasonOverride==null);
 get('director').classList.toggle('on',!deck.hidden);
 for(let [arr,active] of [[cams,shot],[glazes,coated?0:1],[seasons,Math.round(ss)]])
 arr.forEach((b,i)=>{b.classList.toggle('on',i===active);b.setAttribute('aria-pressed',i===active)})
}
function toggle(){deck.hidden=!deck.hidden;show();syncUI()}
function reverse(){direction*=-1;if(!playing)play();show()}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()}
function bind(){
 get('director').onclick=toggle;get('close').onclick=toggle;
 get('play').onclick=play;get('back').onclick=reverse;get('full').onclick=fullscreen;
 get('time').oninput=e=>seek(e.target.value);
 get('yaw').oninput=e=>setDirector({angle:e.target.value});
 get('season').oninput=e=>setDirector({season:e.target.value});
 get('auto').onclick=()=>setDirector({season:null});
 get('reset').onclick=()=>{direction=1;setDirector({season:null,glaze:true,camera:0,angle:0})};
 get('save').onclick=()=>{
 seek(t);const a=document.createElement('a');a.download='窑火四季_'+cams[shot].textContent+'_'+t.toFixed(3)+'.png';a.href=canvas.toDataURL();a.click()
 };
 cams.forEach((b,i)=>b.onclick=()=>setDirector({camera:i}));
 glazes.forEach((b,i)=>b.onclick=()=>setDirector({glaze:!i}));
 seasons.forEach((b,i)=>b.onclick=()=>setDirector({season:i}));
 window.addEventListener('pointermove',show);
 window.addEventListener('pointerdown',show);
 canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 dragging={x:e.clientX,time:t,moved:false};canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
 if(!dragging)return;
 let d=e.clientX-dragging.x;
 if(Math.abs(d)>3)dragging.moved=true;
 if(dragging.moved)seek(dragging.time+35*d/canvas.clientWidth)
 };
 canvas.onpointerup=()=>{if(dragging&&!dragging.moved)play();dragging=null;show()};
 canvas.onpointercancel=()=>dragging=null;
 document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 show();let k=e.key.toLowerCase();
 switch(k){
 case ' ':play();break;
 case 'arrowright':case 'arrowleft':seek(t+(k==='arrowleft'?-1:1)*(e.shiftKey?1:1/30));break;
 case 'home':seek(0);break;
 case 'end':seek(35);break;
 case 'r':reverse();break;
 case 'd':toggle();break;
 case 'escape':if(!deck.hidden)toggle();break;
 case 'g':setDirector({glaze:!coated});break;
 case 'f':fullscreen();break;
 case '0':case '1':case '2':case '3':setDirector({camera:+k});break;
 default:return
 }
 e.preventDefault()
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)seek(t)})
}
if(!clean)bind();
fit();ready=true;
window.setDirector({time:param.get('t'),camera:param.get('camera'),glaze:param.get('glaze')!=='0',season:param.get('season'),angle:param.get('angle')});
get('loading').remove();
window.filmReady=true;
if(!clean&&!param.has('t')){play();show()}
