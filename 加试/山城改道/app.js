'use strict';
const $=s=>document.querySelector(s),params=new URLSearchParams(location.search);
const icons={
 dice:'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5zm0 5h.1M12 12h.1M16 16h.1',
 save:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9.2 9a2.9 2.9 0 1 1 4.1 2.7Q12 12.3 12 14m0 3h.01',
 full:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
 left:'M14 5l-7 7 7 7',right:'M10 5l7 7-7 7',
 brush:'M9 13Q7 11 4 15Q4 19 2 20q11 2 9-5zm0 0Q14 5 20 2q2-1 1 1-4 8-10 12',
 walk:'M14 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4m-9 6 2-3 5-1 3 4 4 1m-7-5-2 7 4 2 1 5m-5-7-2 4-4 2',
 play:'M6 4.5q0-1 1-.5l13 7.5q.8.5 0 1L7 20q-1 .5-1-.5Z',pause:'M8 5v14m8-14v14',
 redo:'M4 4v6h6m-6 0a8.4 8.4 0 1 1 1 7',home:'M2 19l7-13 4 7 3-5 6 11H2m4-7 3 2 2-3',
 route:'M5 16a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5m14-13a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5M7 18.5h10a3.2 3.2 0 0 0 0-6.4H7a3.3 3.3 0 0 1 0-6.6h9'
};
function icon(key){return '<svg viewBox="0 0 24 24" fill="'+(key==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(key==='pause'?3:1.75)+'" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)));
let startMs,toastTimer,menuId,cityIndex,buildT,dirty=true;
function toast(message,period=3200){
 clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=message;toastTimer=setTimeout(()=>$('#toast').hidden=true,period)
}
function hideMenu(){$('#menu').hidden=true;menuId=''}
function menu(id,markup){
 if(menuId===id)return hideMenu();
 menuId=id;$('#menu').innerHTML=markup;$('#menu').hidden=false;return true
}
function setMode(m){
 if(mode==='detour'&&m!=='detour'&&routeInk){
  routeInk.visible=false;routeState(priorClosure);syncClosure()
 }
 if(m!=='walk'&&m!=='edit'&&roads)itinerary=traceRoute();
 $('#shotInfo').hidden=m!=='detour';
 $('#time').max=m==='detour'?detourDuration:duration;
 if(mode==='grow'){details.visible=true;for(let g of grow){g.visible=true;g.position.y=0}renderer.shadowMap.needsUpdate=true}
 if(hero)hero.visible=false;
 playing=false;dragging=null;keys={};hideMenu();mode=m;document.body.dataset.mode=m;
 $('#toast').hidden=true;
 for(let [id,s] of Object.entries({walkbar:'walk',filmbar:'film',editPanel:'edit',walkInfo:'walk'}))$('#'+id).hidden=m!==s&&!(s==='film'&&m==='detour');
 if(m==='orbit')orbit();dirty=true
}
function loadCity(p,n,animate=false){
 let start=startMs=performance.now();
 if(mode==='detour')setMode('orbit');
 build(p,n,animate);traveler();resetView();cityIndex=presets.indexOf(p);
 buildT=sim;setMode(animate?'grow':'orbit');
 $('#name').textContent=p.name;
 $('#number').textContent=cityIndex<0?'手绘山脊':'山脊  0'+(cityIndex+1)+'  /  03';
 $('#seedText').textContent=seed;
 draw(0,true);
 let ms=Math.round(performance.now()-start);
 window.loadStats={name:p.name,seed,buildMs:Math.round(cityTime),firstSubmitMs:ms,houses:plots.length,meters:Math.round(dist)};
 syncClosure();
 if(!animate)measureReady();
 if(animate)toast('开凿河谷　·　垒起挡墙',4500);
}
function growCity(){
 let t=sim-buildT;
 if(t>.8)$('#toast').textContent=t<1.72?'接通回折梯与风雨桥':'依山架楼　·　'+min(plots.length,ceil((t-1.72)*72))+' 幢';
 for(let i=0;i<grow.length;i++){
  let u=smooth((t-(i?.138*i+1.5:.8))/.56);
  grow[i].visible=u>0;grow[i].position.y=-9*(1-u)
 }
 if(t>4.31){setMode('orbit');draw(sim,true);measureReady()}
}
function measureReady(){
 let stat=window.loadStats;
 if(renderer.getContext){
  const gl=renderer.getContext();
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 }
 stat.elapsedMs=Math.round(performance.now()-startMs);
 $('#stats').textContent=plots.length+' 幢吊脚楼　·　山路 '+Math.round(dist)+' m　·　生成 '+stat.buildMs+' ms';
 $('#stats').title='从开始建城到完整首帧 '+stat.elapsedMs+' ms（含生长演示）';
}
function switchCity(n){loadCity(presets[(max(cityIndex,0)+n+3)%3],seed,true)}
$('#prev').onclick=()=>switchCity(-1);$('#next').onclick=()=>switchCity(1);
$('#walk').onclick=()=>startWalk(true);$('#again').onclick=()=>startWalk(false);$('#assist').onclick=toggleGuide;
$('#home').onclick=$('#quit').onclick=()=>{resetView();setMode('orbit')};
$('#paint').onclick=openEditor;$('#abort').onclick=()=>closeEditor(false);$('#undo').onclick=()=>{if(step<2)resetEditor();else{draft.tea=null;draft.dock=null;step=1;renderBoard()}};$('#confirm').onclick=()=>closeEditor(true);
$('#film').onclick=startFilm;
$('#replay').onclick=()=>mode==='detour'?startDetour():startFilm();
$('#closure').onclick=()=>{if(setBridgeClosed(!bridgeClosed))toast(bridgeClosed?'今晚临时封桥　·　桥下通行，岔口直行走回岚梯':'风雨桥已开放　·　岔口左转上桥')};
$('#review').onclick=startDetour;
function seekCurrent(t){return mode==='detour'?seekDetour(t):seekFilm(t)}
$('#time').oninput=e=>seekCurrent(e.target.value);
$('#pause').onclick=()=>{if(filmT>=+$('#time').max)seekCurrent(0);playing=!playing;pauseIcon()};
$('#compass').onclick=resetView;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('当前浏览器不支持全屏。')}};
$('#helpBtn').onclick=()=>menu('help','<h3>游览山城</h3><p>拖动旋转，滚轮缩放，右键拖动平移。点指北针恢复初始构图。</p><p>点「绘制山脊」进入空沙盘。种子与山脊、码头、茶铺一起决定城的样子。</p><p>漫步时按 W / S 进退，A / D 横移，Shift 加速。拖动环顾，Q / E 低头与抬头。关掉辅助后，前进方向跟随视线。</p><p>烟岚渡 2718 可切换临时封桥。过桥底，岔口左转走桥，直行走回岚梯。点「绕行审阅」看 34 秒对照。</p><p>空格暂停跟拍，H 隐藏界面，Esc 返回。导出菜单可保存草图并重新载入。</p>');
$('#seedBtn').onclick=()=>{
 if(!menu('seed','<h3>生成种子</h3><form id="seedForm"><input id="seedValue" type="number" required min="0" max="4294967295" value="'+seed+'"><button type="button" id="rand" title="随机种子">'+icon('dice')+'</button><button class="accent">生成</button></form>'))return;
 $('#rand').onclick=()=>$('#seedValue').value=crypto.getRandomValues(new Uint32Array(1))[0]%1000000;
 $('#seedForm').onsubmit=e=>{e.preventDefault();let old=seed;try{loadCity(plan,Number($('#seedValue').value),true)}catch(e){restorePlan(plan,old);toast(e.message)}}
};
function restorePlan(p,n){
 const closed=bridgeClosed,prevPath=itinerary;
 landscape(p,n);route();lots();routeState(closed);
 if(mode==='walk')itinerary=prevPath;
 syncClosure()
}
function snapshot(){return {format:'shancheng-1',seed,plan}}
function roadGraph(){
 const active=traceRoute(),order=active.legs.map(e=>e.id);
 return {...snapshot(),units:'m • Y up • -Z north',bridgeClosed,landmarks,
  nodes:junctions.map((q,id)=>({...q,id,routeS:id===nodes.length-1?active.length:active.legs.find(e=>e.from===id)?.s??null})),
  edges:roads.map(e=>({...e,open:passable(e),active:order.includes(e.id),routeStart:active.legs.find(q=>q.id===e.id)?.s??null})),
  routeEdges:order,meters:active.length,route:Array.from({length:ceil(active.length*4)+1},(_,i)=>active.point(i/4))}
}
function colliders(){return {...snapshot(),units:'m',axis:'Y up, angle from +X toward +Z in radians',boxes:plots.map((p,i)=>({id:i+1,center:[p.x,p.y+p.height*.5,p.z],size:[p.w,p.height,p.d],angle:p.a}))}}
function save(kind,data){
 let a=document.createElement('a');a.download=plan.name+'-'+seed+'-'+kind+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200);hideMenu()
}
window.cityExport={roadGraph,colliders,snapshot};
$('#exportBtn').onclick=()=>{
 if(!menu('save','<button id="roads">道路图　JSON</button><button id="boxes">建筑碰撞体　JSON</button><button id="config">保存山脊与种子</button><button id="import">载入山脊文件…</button>'))return;
 $('#roads').onclick=()=>save('道路图',roadGraph());$('#boxes').onclick=()=>save('碰撞体',colliders());$('#config').onclick=()=>save('山脊',snapshot());$('#import').onclick=()=>$('#upload').click()
};
$('#upload').onchange=async e=>{
 let file=e.target.files[0];if(!file)return;e.target.value='';let last=plan,n=seed;
 try{
  if(file.size>3000000)throw Error();
  let {plan:p,seed:s,format}=JSON.parse(await file.text());
  let valid=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&abs(v[0])<=90&&v[1]>=-54&&v[1]<=16;
  if(format!=='shancheng-1'||!Number.isInteger(s)||!Number.isFinite(p.dock)||abs(p.dock)>56||!valid(p.tea)||!Array.isArray(p.ridge)||p.ridge.length<2||p.ridge.length>128||!p.ridge.every(valid))throw Error();
  p.name=String(p.name).slice(0,6);loadCity(p,s,true)
 }catch{restorePlan(last,n);toast('无法载入，请检查文件与山脊点位。')}
};
addEventListener('pointerdown',e=>{if(!e.target.closest('#menu,nav'))hideMenu()});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);dragging=[e.clientX,e.clientY,e.button];
 if(mode==='edit'){stroke=step===0;boardPoint(e,stroke)}
};
canvas.onpointermove=e=>{
 if(!dragging)return;
 let dx=e.clientX-dragging[0],dy=e.clientY-dragging[1];dragging[0]=e.clientX;dragging[1]=e.clientY;
 if(mode==='edit'){if(stroke)boardPoint(e,true)}
 if(mode==='orbit'){
  if(dragging[2]===2||e.shiftKey){
   view.x=clamp(view.x-dx*view.r*.001,-75,75);view.z=clamp(view.z-dy*view.r*.001,-49,46)
  }else{view.yaw-=dx*.005;view.pitch=clamp(view.pitch+dy*.005,.03,1.54)}
  orbit()
 }
 if(mode==='walk'){look+=dx*.005;pitch=clamp(pitch-dy*.005,-1.4,1.48)}
};
canvas.onlostpointercapture=()=>{
 dragging=null;
 if(mode==='edit'&&stroke){
  stroke=false;
  if(draft.ridge.length<2||!draft.ridge.some(([x,z])=>z<4&&abs(x)<75)){toast('请往沙盘上半部画一段更长的山脊。');resetEditor()}
  else{step=1;renderBoard()}
 }
};
canvas.onwheel=e=>{if(mode==='orbit'){e.preventDefault();view.r=clamp(view.r*Math.exp(e.deltaY*.001),36,255);orbit()}};
$('#forward').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.KeyW=1};
$('#forward').onlostpointercapture=()=>keys.KeyW=0;
addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'&&e.target.type!=='range')return;
 keys[e.code]=1;if(e.repeat)return;
 if(e.code==='KeyH')document.body.classList.toggle('clean');
 if(e.code==='Escape'){if(menuId)hideMenu();else if(mode==='edit')closeEditor(false);else $('#home').click()}
 if(e.code==='Space'&&(mode==='film'||mode==='detour')){e.preventDefault();$('#pause').click()}
});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>keys={});
addEventListener('resize',()=>{resize();if(mode==='edit')showDesk();else if(mode==='film')showFilm(filmT);else if(mode==='detour')showDetour(filmT);else dirty=true});
let last=performance.now();
function tick(now){
 requestAnimationFrame(tick);
 let dt=clamp((now-last)/1000,0,.1);if(dt<.015&&!dirty)return;last=now;dirty=false;
 if(mode==='film'||mode==='detour'){
  if(playing){
   if(mode==='film')showFilm(filmT+dt);else showDetour(filmT+dt);
   if(filmT>=+$('#time').max){playing=false;pauseIcon()}
  }
  return
 }
 if(mode==='edit')return;
 sim+=dt;
 if(mode==='grow')growCity();if(mode==='walk')walking(dt);
 draw(sim)
}
let initial=presets[clamp((+params.get('ridge')||1)-1,0,2)|0],num=params.has('seed')?Number(params.get('seed'))>>>0:2718;
if(params.get('draw')==='1'){landscape(initial,num);openEditor()}
else{
 loadCity(initial,num);
 if(spur.length&&params.get('closed')==='1')setBridgeClosed(true);
 if(spur.length&&params.has('detour')){
  if(params.has('t'))seekDetour(+params.get('t'));else startDetour()
 }else if(params.has('t'))seekFilm(+params.get('t'));
 else if(params.get('film')==='1')startFilm()
}
window.cityReady=true;
requestAnimationFrame(tick);
