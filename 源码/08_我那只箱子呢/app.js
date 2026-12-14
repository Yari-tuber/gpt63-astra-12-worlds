'use strict'
;(()=>{
const $=id=>document.getElementById(id),{Sim,P,E,runs,tag,flights,sample}=SIO
const glyph={
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 eye:'M1 12Q12 -4 23 12Q12 28 1 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 focus:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 download:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
 home:'M4 10a8 8 0 1 1 1 7M4 4v6h6',close:'M5 5l14 14M5 19 19 5',
 swap:'M2 7h19l-5-5M22 17H3l5 5',belt:'M5 13h14a4 4 0 1 1 0 8H5a4 4 0 1 1 0-8M7 13V4h10v9M12 4v3M6 17h.1m5.9 0h.1m5.9 0h.1',
 film:'M3 3h18v18H3zM7 3v18M17 3v18M3 9h4M3 15h4m10-6h4m-4 6h4M7 12h10',
 back:'M4 4v16M20 4 8 12l12 8Z',play:'M6 3l14 9-14 9z',pause:'M6 4h4v16H6zM15 4h4v16h-4z',step:'M5 4l11 8-11 8zM20 4v16',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="'+(['play','pause','back','step'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyph[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
const query=new URLSearchParams(location.search)
const start=query.get("full")==="1"?SIO.START:0
let run=query.get('run')==='2'?1:0,script,sim,tick=0,playing=false,last=0,view=0,panel='',picked=[],manual=false,limit=0,auto=false
const baseOrbit=()=>({x:0,y:11.82,yaw:-.058,pitch:.245,zoom:1})
let orbit=baseOrbit(),mode={track:0,pov:0},blend=null
const world=createWorld($('world'),$('sky'),$('air'))
const pad=n=>('0'+n).slice(-2)
const time=t=>{let sec=66000+Math.floor(t/10);return pad(Math.floor(sec/3600)%24)+':'+pad(Math.floor(sec/60)%60)+':'+pad(sec%60)}
function duration(t,decimal=true){return String(Math.floor(t/600)).padStart(2,'0')+':'+pad(Math.floor(t/10)%60)+(decimal?'.'+Math.floor(t%10):'')}
function clean(){return document.body.classList.contains('clean')}
function resize(){
 $('sky').dataset.painted='0'
 const a=$('scene'),s=Math.min(2,window.devicePixelRatio||1,2800/a.clientWidth)
 for(let id of ['sky','air','world']){
  $(id).width=Math.round(a.clientWidth*s);$(id).height=Math.round(a.clientHeight*s)
 }
 draw()
}
function reset(){
 $('run').value=run;script=runs[run].actions.map(a=>a.slice());limit=run?11069:10224
 tick=start;sim=new Sim(runs[run]).to(start);manual=false;auto=clean();orbit=baseOrbit();view=0;mode={track:0,pov:0};blend=null;markers()
}
function markers(){
 $('markers').innerHTML=script.map(a=>'<b style="left:'+(a[0]-start)/(limit-start)*100+'%"></b>').join('')
 $('scrub').min=start;$('scrub').max=limit;$('duration').textContent=duration(limit-start,false)
}
function seek(t){
 t=Math.max(start,t)
 if(t<sim.t)sim=new Sim({seed:runs[run].seed,actions:script})
 sim.to(Math.floor(t))
 tick=sim.done?sim.t:t
 if(sim.done&&limit!==sim.t){limit=sim.t;markers()}
 if(!sim.done&&tick>=limit){limit=Math.ceil(tick)+600;markers()}
}
function smooth(a,b,x){let k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
function cameraMode(){
 if(auto){
  let end=sim.hero.end?.[1]??1e12
  let track=smooth(6,36,tick)*(1-smooth(end+16,end+51,tick))
  let pov=smooth(99,109,tick)*(1-smooth(run?154:126,run?165:135,tick))
  if(run)pov+=smooth(260,272,tick)*(1-smooth(347,360,tick))
  if(query.get('view')==='wide')track=pov=0
  if(query.get('view')==='follow'){track=1;pov=0}
  if(query.get('view')==='pov')track=pov=1
  mode={track,pov};view=pov>.5?2:track>.5?1:0
 }else if(blend){
  let k=smooth(blend.start,blend.start+blend.duration,tick)
  mode={track:blend.track+(Number(view>0)-blend.track)*k,pov:blend.pov+(Number(view===2)-blend.pov)*k}
  if(k>=1)blend=null
 }
}
function choose(n,instant=false){
 auto=false;view=n;blend=null
 if(playing&&!instant)blend={...mode,start:tick,duration:Math.abs(mode.track-(n?1:0))>.5?24:7}
 else mode={track:n?1:0,pov:n===2?1:0}
 if(n===0)orbit=baseOrbit()
 $('tip').style.display='none';draw()
}
function play(v){playing=v;last=performance.now();$('play').innerHTML=icon(v?'pause':'play')}
function toggle(){if(sim.done){seek(start);choose(0,true)}if(playing)seek(Math.ceil(tick));play(!playing);draw()}
function follow(){
 if(sim.hero.end||tick<0){seek(0);choose(0,true)}
 play(true);choose(1)
}
function edit(...args){
 if(tick>sim.t)seek(Math.ceil(tick))
 sim.edit(...args);script=sim.script.map(a=>a.slice());manual=true;markers();draw()
}
function rowEvent(e){return '<div class="event"><b class="'+e[2]+'"></b><time>'+time(e[0])+'</time>'+e[1]+'</div>'}
function state(b){
 if(!b.e&&!b.node)return '等待入场'
 if(b.end)return b.end[0]==='H'?'待办区域 H':'已装载 · '+b.end[0]
 if(b.e)return b.e.id+' · '+(sim.off[b.e.id]?'已停带':!b.ds?'排队中':b.e.type==='lift'?'升降机':b.e.type==='ring'?'转盘':b.e.type==='ramp'?'转运斜带':'输送中')
 return b.node+' · '+(!sim.options(b).length?'无路，等候中':b.node[0]==='I'?'出发大厅':'节点等候')
}
function info(){
 const h=sim.hero,f=flights[h.f],p=sim.pos(h,tick-sim.t)
 const stopped=Object.keys(sim.off).filter(k=>sim.off[k]),backed=Object.keys(sim.nodes).filter(k=>!sim.options(sim.nodes[k]).length)
 const queue=sim.pending.I1.length+sim.pending.I2.length
 $('alert').hidden=stopped.length===0||mode.track>.2
 $('alert').textContent=stopped.slice(0,4).join(' / ')+' 停带　'+(backed.length?'无路等候 '+backed.join(' · ')+'　':'')+'入口排队 '+queue+' 件'
 $('clock').textContent=time(tick)
 $('route').textContent=f.id+'　'+f.city+'　→　'+(h.end?.[0]||sim.dest(h))
 $('heroState').textContent=state(h)
 $('log').innerHTML=sim.log.slice(-3).reverse().map(rowEvent).join('')
 let waiting=sim.pending.I1.length+sim.pending.I2.length
 const nums=[1500-sim.next+waiting,sim.active.size,sim.total,sim.hold]
 $('stats').innerHTML=['待入场','在途','已装载','待办 ↗'].map((x,i)=>'<div><b class="'+['','gold','green','red'][i]+'">'+nums[i].toLocaleString('en-US')+'</b><span>'+x+'</span></div>').join('')
 ;[2,1,3].forEach((i,k)=>$('bar').children[k].style.width=nums[i]/15+'%')
 $('time').textContent=duration(tick-start)
 $('scrub').value=tick;$('scrub').style.setProperty('--p',100*(tick-start)/(limit-start)+'%')
 document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('on',Number(el.dataset.view)===view))
 $('zoom').hidden=view!==0
 const normal=mode.track<.2&&orbit.zoom<1.36&&Math.abs(orbit.yaw)<.44
 const s=$('scene').clientWidth/$('world').width
 $('levels').innerHTML=normal?[[16.3,'L1','出发大厅'],[9.55,'B1','自动分拣'],[2.7,'B2','转机装载']].map(([y,k,t])=>'<div class="level" style="top:'+world.project([-29,y,3])[1]*s+'px"><strong>'+k+'</strong>'+t+'</div>').join(''):''
 const [x,y,d]=world.project([p[0],p[1]+1.56,p[2]])
 $('beacon').hidden=!h.path.length||mode.track>.33||x<0||d<0||!!h.end
 $('beacon').style.left=x*s+'px';$('beacon').style.top=(y*s-6)+'px'
 $('focusLabel').hidden=mode.track<.7
 $('focusLabel').innerHTML='<b class="gold">#0001</b>　'+state(h)+(h.e?'　'+(h.ds/100).toFixed(2)+' m/s':'')+'　→　'+(h.end?.[0]||sim.dest(h))
 if(panel)drawer()
}
let prev='',pressing=false
function draw(){
 cameraMode()
 world.render(sim,tick-sim.t,mode,orbit)
 if(!clean())info()
}
function openPanel(p){
 panel=p;picked=[];$('drawer').hidden=!p;prev='';$('dcontent').dataset.count=0;$('dcontent').innerHTML=''
 if(p)drawer()
}
function drawer(){
 const key=panel==='export'?panel:panel==='logs'?panel+sim.log.length:[panel,sim.t,sim.log.length,picked.join(',')].join('-')
 if(pressing)return
 if(key===prev)return
 prev=key
 $('dtitle').textContent=({hold:'待办区域 H',export:'导出 1,500 件行李',swap:'装载口调度',stop:'传送带控制',logs:'事件日志',trace:'红围巾  #0001'})[panel]
 const content=$('dcontent')
 let html=''
 if(panel==='hold'){
  const held=sim.bags.filter(b=>b.end?.[0]==='H').sort((a,b)=>b.end[1]-a.end[1])
  const inbound=Array.from(sim.active).filter(b=>sim.dest(b)==='H')
  const q=sim.belts.Q1
  html='<p>航班截止后，行李从下一个节点改道，经 W 和 Q1 进入 H。<br>改道途中　'+inbound.length+' 件　　已到待办区　'+held.length+' 件</p>'
  html+='<div class="holdmap">W<div>'+q.q.map(b=>'<b title="'+tag(b)+'" style="left:'+b.s/q.len*96+'%"></b>').join('')+'</div>H</div>'
  html+='<small>Q1　'+(sim.off.Q1?'已停带':'2.4 m/s')+'　　占用 '+q.q.length+' / '+q.cap+'　　 等候 '+q.waiting+'</small>'
  html+=inbound.concat(held).map(b=>'<div class="row"><b>'+tag(b)+'</b><span>'+flights[b.f].id+'</span><span class="red">'+(b.end?'待办 H':state(b))+'</span><small>'+(b.end?time(b.end[1]):'在途')+'</small></div>').join('')
 }else if(panel==='export'){
  html='<p>种子 '+sim.seed+'　·　'+(run?'改道演练':'常规运行')+(manual?'　·　已干预':'')+'</p><p>完整记录会从头计算到本轮结束，包含当前操作和计划事件。若持续停带导致无法结算，请先恢复通路。</p><button id="apply" data-act="full">导出本轮完整记录 · JSON</button><button class="snapshot" data-act="now">导出当前时刻快照</button><button class="snapshot" data-act="load">载入本地回放 JSON</button><p id="report"></p>'
 }else if(panel==='logs'){
  const old=Number(content.dataset.count||0)
  if(old&&old<sim.log.length&&content.firstElementChild){
   content.firstElementChild.textContent='种子 '+sim.seed+'　·　共 '+sim.log.length+' 条事件'
   content.firstElementChild.insertAdjacentHTML('afterend',sim.log.slice(old).reverse().map(rowEvent).join(''))
   content.dataset.count=sim.log.length;return
  }
  content.dataset.count=sim.log.length
  html='<p>种子 '+sim.seed+'　·　共 '+sim.log.length+' 条事件</p>'+sim.log.slice().reverse().map(rowEvent).join('')
 }else if(panel==='trace'){
  html='<p>SY307　星汐岛　·　'+state(sim.hero)+'</p><button id="apply" data-act="follow">从入口跟拍</button>'
  html+=sim.hero.path.map(([n,t,e,d])=>'<div class="row"><b>'+n+'</b> <time>'+time(t)+'.'+t%10+'</time><span>'+(e?'→ '+e:state(sim.hero))+'</span></div>').join('')
 }else if(panel==='swap'){
  html='<p>选中两个班次后调换。途中行李抵达下一节点时，按最新装载口选路。再次调换可还原。</p><div class="sticky"><button id="apply" data-act="apply" '+(picked.length!==2?'disabled':'')+'>'+(picked.length===2?picked.map(i=>flights[i].id).join('　⇄　')+'　确认调换':'选择班次　'+picked.length+' / 2')+'</button></div>'
  html+='<small>班次　　 目的地　　 装载口　 已装载　 截止时间</small>'
  html+=flights.map((f,i)=>'<button data-flight="'+i+'" class="row '+(picked.includes(i)?'selected':'')+'" '+(sim.t>=f.cut?'disabled':'')+'><b>'+f.id+'</b><span>'+f.city+'</span><span class="gold">'+sim.ports[i]+'</span><span>'+sim.count[i]+'/125</span><small>'+time(f.cut)+'</small></button>').join('')
 }else{
  const ns=Object.keys(sim.nodes).filter(n=>sim.t>sim.nodes[n].since)
  const blocked=ns.filter(n=>!sim.options(sim.nodes[n]).length)
  html='<p>入口排队　I1 '+sim.pending.I1.length+' 件　 I2 '+sim.pending.I2.length+' 件<br>节点等候　'+(ns.join(' · ')||'无')+'<br><span class="red">无路可走　'+(blocked.join(' · ')||'无')+'</span></p><small>线路　　　 带速 m/s　 占用 / 容量　 等候</small>'
  html+=Object.values(sim.belts).map(e=>{
   let off=sim.off[e.id],mid=e.id+'　'+e.a+' → '+e.b
   return '<div class="row" id="row'+e.id+'"><div><b class="'+(off?'red':'green')+'">'+e.id+'</b><br><small>'+e.a+'→'+e.b+'</small></div><span>'+(off?0:e.v/100).toFixed(1)+'</span><span>'+e.q.length+' / '+e.cap+'</span><span>'+e.waiting+'</span><button class="'+(off?'green':'red')+'" data-belt="'+e.id+'" title="'+mid+'">'+(off?'恢复':'停带')+'</button></div>'
  }).join('')
 }
 content.innerHTML=html
}
$('dcontent').onpointerdown=()=>pressing=true
window.addEventListener('pointerup',()=>pressing=false)
window.addEventListener('pointercancel',()=>pressing=false)
$('dcontent').onclick=ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 let {belt,flight,act}=b.dataset
 if(act==='now')save(sim)
 if(act==='load')$('file').click()
 if(act==='full'){
  const copy=new Sim({seed:sim.seed,actions:script}).to(Math.max(sim.t,script.at(-1)?.[0]||0)+20000)
  if(copy.done){
   save(copy);$('report').textContent='已装载 '+copy.total+' 件，待办 '+copy.hold+' 件。'
  }else $('report').textContent='仍有 '+(1500-copy.total-copy.hold)+' 件未结算，请恢复停带后再导出。'
 }
 if(belt)edit(sim.off[belt]?'start':'stop',belt)
 if(flight!=null){let i=Number(flight);if(picked.includes(i))picked=picked.filter(x=>x!==i);else{if(picked.length===2)picked.shift();picked.push(i)}drawer()}
 if(act==='apply'&&picked.length===2){let [a,c]=picked;picked=[];edit('swap',a,c)}
 if(act==='follow'){openPanel('');seek(0);choose(0,true);follow()}
}
for(const k of ['logs','trace','stop','swap'])$(k).onclick=()=>openPanel(panel===k?'':k)
$('close').onclick=()=>openPanel('')
$('run').onchange=()=>{run=Number($('run').value);play(false);openPanel('');reset();draw()}
$('play').onclick=toggle
$('step').onclick=()=>{play(false);seek(Math.floor(tick)+1);draw()}
$('rewind').onclick=()=>{play(false);seek(start);choose(0,true)}
$('scrub').oninput=()=>{play(false);blend=null;mode={track:view?1:0,pov:view===2?1:0};seek(Number($('scrub').value));draw()}
$('beacon').onclick=$('portrait').onclick=follow
$('views').onclick=e=>{const b=e.target.closest('button');if(b)choose(Number(b.dataset.view))}
$('home').onclick=()=>choose(0,true)
function zoom(r){if(view)return;orbit.zoom=Math.min(3,Math.max(.73,orbit.zoom*r));draw()}
$('plus').onclick=()=>zoom(1.2);$('minus').onclick=()=>zoom(1/1.2)
$('clean').onclick=()=>{document.body.classList.toggle('clean');resize()}
$('export').onclick=()=>openPanel(panel==='export'?'':'export')
$('stats').onclick=()=>openPanel(panel==='hold'?'':'hold')
$('stats').title='查看待办区与改道中的行李'
function save(source){
 const blob=new Blob([JSON.stringify(source.export())],{type:'application/json'})
 const a=document.createElement('a');a.download='SIYU-'+(run+1)+'-'+source.t+'.json';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
$('alert').onclick=()=>openPanel('stop')
$('file').onchange=async function(){
 const file=this.files[0];if(!file)return
 this.value=''
 try{
  const doc=JSON.parse(await file.text())
  if(doc.format!=='SIO-1'||doc.hz!==10||doc.seed!==runs[0].seed||!Array.isArray(doc.actions)||!Number.isInteger(doc.through)||doc.through<SIO.START||doc.through>1e6)throw Error()
  let before=SIO.START
  const actions=doc.actions.map(a=>{
   if(!Array.isArray(a))throw Error()
   const [t,k,i,j,phase]=a
   if(!Number.isInteger(t)||t<before||t>1e6)throw Error()
   before=t
   if(k==='swap'){
    if(!Number.isInteger(i)||!Number.isInteger(j)||!flights[i]||!flights[j]||i===j)throw Error()
   }else if(!['start','stop'].includes(k)||!E.some(e=>e.id===i))throw Error()
   return [t,k,i,j,phase==='post'?'post':null]
  })
  play(false);run=actions.some(a=>a[0]===34&&a[1]==='swap')?1:0
  reset();script=actions;manual=true
  sim=new Sim({seed:doc.seed,actions}).to(start)
  limit=doc.complete?Math.max(1,doc.through):Math.max(limit,doc.through+600)
  markers();openPanel('');draw()
 }catch{if($('report'))$('report').textContent='无法读取。请选择本工程导出的回放文件。'}
}
const el=$('world')
let drag
el.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}
el.onpointerdown=e=>{drag={...orbit,cx:orbit.x,cy:orbit.y,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId)}
function hit(ev){
 const r=el.getBoundingClientRect(),k=el.width/r.width,x=ev.clientX-r.left,y=ev.clientY-r.top
 let best=20,target=null
 function check(p,obj){
  let [a,b,d]=world.project(p),l=Math.hypot(a/k-x,b/k-y)
  if(d>0&&l<best){best=l;target=obj}
 }
 for(let e of E)for(let i=0;i<e.len;i+=450)check(sample(e,i),e)
 for(let b of sim.active){let p=sim.pos(b,tick-sim.t);check([p[0],p[1]+.5,p[2]],b)}
 return target
}
el.onpointermove=e=>{
 if(view)return
 if(drag){
  let dx=(e.clientX-drag.x)/el.clientWidth,dy=(e.clientY-drag.y)/el.clientHeight
  if(e.shiftKey||orbit.zoom>1.2){
   orbit.x=drag.cx-dx*70/orbit.zoom;orbit.y=drag.cy+dy*35/orbit.zoom
  }else{
   orbit.yaw=Math.max(-.85,Math.min(.85,drag.yaw-dx*2));orbit.pitch=Math.max(.05,Math.min(.99,drag.pitch+dy*1.2))
  }
  draw();return
 }
 const h=hit(e),a=$('tip')
 a.style.display=h?'block':'none'
 if(h){
  let belt=sim.belts[h.id]
  a.textContent=belt?h.id+'　'+(sim.off[h.id]?0:h.v/100)+' m/s　占用 '+belt.q.length+'/'+h.cap+'　排队 '+belt.waiting:tag(h)+'　'+flights[h.f].id+'　'+state(h)
  a.style.left=Math.min(el.clientWidth-142,Math.max(142,e.offsetX))+'px';a.style.top=Math.max(52,e.offsetY-7)+'px'
 }
}
el.onpointerup=e=>{
 if(drag&&!view&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
  const h=hit(e)
  if(h?.id===1)follow()
  else if(h&&sim.belts[h.id]){openPanel('stop');$('row'+h.id).scrollIntoView({block:'nearest'})}
 }
 drag=null
}
el.onpointerleave=()=>$('tip').style.display='none'
el.onpointercancel=()=>drag=null
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT'&&e.key.startsWith('Arrow'))return
 if(e.key===' '){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'){e.preventDefault();$('step').click()}
 if(e.key.toLowerCase()==='h'||e.key==='Escape'&&clean())$('clean').click()
 else if(e.key==='Escape')openPanel('')
 if(['1','2','3'].includes(e.key))choose(+e.key-1)
}
function frame(now){
 if(playing){
  const dt=Math.max(0,Math.min(250,now-last));last=now
  seek(tick+dt*.01*parseFloat($('rate').value))
  if(sim.done)play(false)
  draw()
 }
 requestAnimationFrame(frame)
}
window.seekFilm=t=>{
 play(false);auto=true;blend=null;orbit=baseOrbit();openPanel('');$('tip').style.display='none'
 seek(start+Math.round((Number.isFinite(+t)?Math.max(0,+t):0)*1e6)/1e5);draw()
 return {seconds:(tick-start)/10,view,complete:sim.done,red:sim.pos(sim.hero,tick-sim.t)}
}
window.exportRun=()=>sim.export()
reset();resize();window.addEventListener('resize',resize)
if(query.has('t')||clean())window.seekFilm(Number(query.get('t')||0))
if(query.has('play'))play(true)
requestAnimationFrame(frame)
})()
