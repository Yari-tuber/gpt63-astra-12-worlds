'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const paths={
 pen:'M4 16 16 4q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4',
 undo:'M9 4 3 10l6 6M3 10h11q6 0 6 6v3',redo:'m15 4 6 6-6 6M21 10H10Q4 10 4 16v3',
 folder:'M2 18V6q0-2 2-2h5l3 3h8q2 0 2 2v2M2 19l3-8h17l-3 9H2Z',
 save:'M3 5q0-2 2-2h11l5 5v11q0 2-2 2H5q-2 0-2-2ZM7 21v-8h10v8M7 3v5h8V3',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
 layers:'M2 7 12 2l10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
 disc:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12q1-6 7-7m7 7q-1 6-7 7',
 through:'M12 3v12m-4-4 4 4 4-4M6 7H4L1 17h7m10-10h2l3 10h-7m-4 2v2',
 full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v4',
 movie:'M3 6a2 2 0 0 1 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM10 9l5 3-5 3Z',
 plusdisc:'M21 12a9 9 0 1 1-9-9m0 6a3 3 0 1 1 0 6 3 3 0 1 1 0-6m7-7v7m-3.5-3.5h7',
 nib:'m14 5 5 5-3 9-13 2 2-13ZM3 21l6-6m3-3a2 2 0 1 1-4 0 2 2 0 1 1 4 0m2-7 3-3 5 5-3 3',
 erase:'m3 12 10-10 9 9-10 10H9l-6-6q-2-1 0-3ZM8 7l9 9m-6 5h11',
 prev:'M5 5v14M19 5v14L8 12Z',repeat:'M4 12V9q0-3 3-3h13m-3-3 3 3-3 3m3 3v3q0 3-3 3H4m3 3-3-3 3-3',
 tempo:'M7 4h7l6 17H3ZM10 16 20 3M7 16h9',
 volume:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
 quiet:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 close:'M5 5l14 14M5 19 19 5',play:'M6 4Q6 2 8 3l13 8q1.5 1 0 2L8 21q-2 1-2-1Z',pause:'M6 4h4v16H6ZM14 4h4v16h-4Z'
};
function icon(key){return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="'+(['prev','pause','play'].includes(key)?'currentColor':'none')+'"><path d="'+paths[key]+'"/></svg>'}
$$('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const params=new URLSearchParams(location.search),clean=params.get('clean')==='1';
if(clean)document.documentElement.classList.add('clean');
const storageKey='strata.glass.v1';
let P=song(),selected=0,undo=[],redo=[],pending={},stroke=null,camera=null,dirty=true,film=false,filmRun=false,backup,filmT=0,lastDraw=-1;
const clone=x=>JSON.parse(JSON.stringify(x));
function validate(q){
 if(q.version!==1||!Number.isInteger(q.bpm)||q.bpm<55||q.bpm>165||typeof q.name!=='string'||q.name.length>50||!Array.isArray(q.tracks)||q.tracks.length!==4)throw Error();
 for(const t of q.tracks)if(!Number.isInteger(t.beats)||t.beats<1||t.beats>12||typeof t.solo!=='boolean'||typeof t.mute!=='boolean'||!(t.notes===null&&t.beats===4||Array.isArray(t.notes)&&t.notes.length===t.beats*2&&t.notes.every(n=>Number.isInteger(n)&&n>=-1&&n<7)))throw Error();
 return q
}
try{if(!clean&&localStorage.getItem(storageKey))P=validate(JSON.parse(localStorage.getItem(storageKey)))}catch{}
const pad=n=>('0'+n).slice(-2);
const tracks=$('#tracks');
channels.forEach(([name,eng,color,tint],i)=>{
 let e=document.createElement('div');e.className='track';e.tabIndex=0;
 e.style.cssText='--tone:'+color+';--tint:'+tint;
 e.innerHTML='<div class="dot"></div><div class="names"><b>'+name+'</b><small>'+eng+'</small></div><canvas></canvas><div class="ms"><button title="静音">M</button><button title="独奏">S</button></div>';
 e.onclick=()=>select(i);e.onkeydown=ev=>{if(ev.key==='Enter')select(i)};
 e.querySelectorAll('button').forEach((btn,k)=>{btn.onclick=ev=>{
  ev.stopPropagation();editMode();remember();let tr=P.tracks[i],key=k?'solo':'mute';tr[key]=!tr[key];if(tr[key])tr[k?'mute':'solo']=false;
  level();sync()
 }});
 tracks.append(e);
 let tag=document.createElement('button');tag.style.setProperty('--tone',color);tag.textContent=pad(i+1);tag.title=name;tag.onclick=()=>select(i);
 $('#tags').append(tag)
});
function select(i){
 if(stroke)return;editMode();selected=i;if(depth>.1)setCamera(2,1+i);
 sync()
}
function persist(){if(!film&&!clean)try{localStorage.setItem(storageKey,JSON.stringify(P))}catch{}}
function sync(save=true){
 $('#project b').textContent=P.name;$('#bpm').value=P.bpm;
 let tr=P.tracks[selected];$('#beats').textContent=tr.beats+' 拍';$('#minus').disabled=tr.beats===1;$('#plus').disabled=tr.beats===12;
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;
 $$('.track').forEach((e,i)=>{
  const tr=P.tracks[i];e.classList.toggle('chosen',selected===i);e.classList.toggle('muted',!audible(P,i));
  $('#tags').children[i].classList.toggle('chosen',selected===i);
  e.querySelectorAll('button').forEach((b,k)=>{b.classList.toggle('active',tr[k?'solo':'mute']);b.setAttribute('aria-pressed',tr[k?'solo':'mute'])})
 });
 $('.editor h2').title=channels[selected][0];
 let glyph=playing||filmRun?'pause':'play';
 if($('#play').dataset.glyph!==glyph){$('#play').dataset.glyph=glyph;$('#play').innerHTML=icon(glyph)}
 $('#demo span').textContent=film?'退出回放':'刻录回放';$('#demo').classList.toggle('active',film);
 $$('.views button').forEach((e,i)=>e.classList.toggle('on',i===view));
 if(save)persist();dirty=true
}
let toastTimer;
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2100)}
function remember(){undo.push(clone(P));if(undo.length>60)undo.shift();redo=[]}
function replace(p,b=0,run=false){
 silence();pending={};stroke=null;held=b;P=p;if(run)begin(b);sync()
}
function historyStep(from,to){
 editMode();if(!from.length)return;to.push(clone(P));replace(from.pop(),clock(),playing)
}
$('#undo').onclick=()=>historyStep(undo,redo);
$('#redo').onclick=()=>historyStep(redo,undo);
function visibleCells(i,b){return stroke&&stroke.i===i?stroke.notes:cells(P.tracks[i],i,b/4)}
function commit(i,notes,loop=false){
 let tr=P.tracks[i],b=clock(),old=tr.beats;
 remember();tr.notes=notes;tr.beats=notes.length/2;
 if(playing){
  let next=loop?Math.ceil((b+.08)*2)/2:(Math.floor((b+.015)/old)+1)*old;
  if(next<64){
   cancel(i,epoch+next*60/P.bpm-.00001);schedule(i,tr,next,epoch,64,next);
   pending[i]=next
  }else pending[i]=64;
  if(wrapAt){cancel(i,wrapAt-.00001);schedule(i,tr,0,wrapAt)}
  toast(loop?'循环已调整为 '+tr.beats+' 拍':'已刻入 · 下一圈生效')
 }
 sync()
}
function changeBeats(k){
 editMode();let notes=visibleCells(selected,clock()),count=clamp(notes.length+2*k,2,24);
 commit(selected,Array.from({length:count},(_,j)=>notes[j%notes.length]),true)
}
$('#minus').onclick=()=>changeBeats(-1);$('#plus').onclick=()=>changeBeats(1);
$('#clear').onclick=()=>{editMode();commit(selected,visibleCells(selected,clock()).map(()=>-1))};
function toggle(){
 if(film){if(filmRun){filmT=Math.max(0,ctx.currentTime-epoch);silence();filmRun=false;sync(false)}else runTake(filmT);return}
 if(playing){held=clock();silence();pending={}}else begin(held>=63.99?0:held);
 sync()
}
$('#play').onclick=toggle;
$('#start').onclick=()=>{if(film){if(filmRun)runTake(0);else seekFilm(0);return}held=0;pending={};if(playing)begin(0);dirty=true};
$('#repeat').onclick=()=>{$('#repeat').classList.toggle('active',repeat=!repeat);armRepeat()};
$('#bpm').onchange=e=>{
 editMode();let value=clamp(Math.round(+e.target.value),55,165),b=clock();
 remember();P.bpm=value;pending={};if(playing)begin(b);sync()
};
let lastVol=78;
function volume(){
 let v=+$('#volume').value;$('#volume').style.setProperty('--p',v+'%');
 if(ctx)monitor.gain.setTargetAtTime(v/100,ctx.currentTime,.008);$('#speaker').innerHTML=icon(v?'volume':'quiet')
}
$('#volume').oninput=volume;
$('#speaker').onclick=()=>{let e=$('#volume');if(+e.value){lastVol=e.value;e.value=0}else e.value=lastVol;volume()};
function setCamera(v,d=0,instant=false){
 if(v===2&&d>0)selected=clamp(Math.round(d)-1,0,3);
 view=v;camera={start:performance.now(),t:tilt,z:depth,to:v===1?1:0,d:v===2?d||1+selected:0};
 if(instant){tilt=camera.to;depth=camera.d;camera=null}
 sync(false)
}
$$('.views button').forEach((e,i)=>e.onclick=()=>{editMode();setCamera(i,i===2&&view===2?(Math.round(depth)%4)+1:0)});
glass.onwheel=e=>{
 if(film)return;e.preventDefault();let d=clamp(depth+clamp(e.deltaY*.003,-.32,.32),0,4);
 camera=null;depth=d;tilt=0;view=d>0?2:0;selected=clamp(Math.round(d)-1,0,3);sync(false)
};
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('可用浏览器全屏快捷键')}
};
function local(e,el){let a=el.getBoundingClientRect();return [e.clientX-a.left,e.clientY-a.top]}
function rollPoint(e){
 let el=$('#grid'),[x,y]=local(e,el),notes=visibleCells(selected,clock());
 return [clamp(Math.floor(x/el.clientWidth*notes.length),0,notes.length-1),clamp(6-Math.floor(y/(el.clientHeight-19)*7),0,6)]
}
let drag=null;
function hit(x,y,p){let u=(x-p.x)/p.r,v=(y-p.y)/(p.r*p.s);return {r:Math.hypot(u,v),a:Math.atan2(v,u)}}
function setNote(j,n){
 let s=stroke;if(!s)return;
 if(s.j===j&&s.n===n)return;
 if(s.j!==undefined){
  s.moved=true;
  let dif=j-s.j;
  if(s.disc&&Math.abs(dif)>s.notes.length/2)dif-=Math.sign(dif)*s.notes.length;
  for(let k=1;k<Math.abs(dif);k++)s.notes[mod(s.j+k*Math.sign(dif),s.notes.length)]=Math.round(s.n+(n-s.n)*k/Math.abs(dif))
 }
 s.notes[j]=n;s.j=j;s.n=n;audition(s.i,n);dirty=true
}
function drawNote(e){
 let s=stroke;if(!s||s.pointer!==e.pointerId)return;
 const p=layout[s.i],N=s.notes.length;
 if(s.disc){
  let [x,y]=local(e,glass),q=hit(x,y,p);s.x=x;s.y=y;
  let j=mod(Math.round((q.a-s.a)/TAU*N),N),n=clamp(Math.round((q.r-.351)/.073),0,6);
  if(q.r>.16)setNote(j,n);
 }else{
  let [j,n]=rollPoint(e),a=s.a+TAU*j/N,r=p.r*(.351+n*.073);
  s.x=p.x+r*Math.cos(a);s.y=p.y+r*p.s*Math.sin(a);setNote(j,n)
 }
 dirty=true
}
function startStroke(e,disc){
 const i=selected,notes=visibleCells(i,clock()).slice(),p=layout[i];
 stroke={i,disc,a:disc?.736+orbit:p.a,notes,old:notes.slice(),pointer:e.pointerId};
 e.currentTarget.setPointerCapture(e.pointerId);drawNote(e)
}
function endStroke(e){
 if(!stroke||film||stroke.pointer!==e.pointerId)return;
 let s=stroke;stroke=null;
 if(s.j!==undefined){
  if(!s.moved&&s.old[s.j]===s.n)s.notes[s.j]=-1;
  commit(s.i,s.notes)
 }
 dirty=true
}
const grid=$('#grid');
grid.onpointerdown=e=>{if(!film&&!stroke)startStroke(e,false)};
grid.onpointermove=e=>{if(stroke&&!film)drawNote(e)};
glass.onpointerdown=e=>{
 if(film&&clean){toggle();return}
 if(film||e.button!==0||stroke)return;
 const [x,y]=local(e,glass),p=layout[selected],q=hit(x,y,p);
 let dx=x-needle.x,dy=y-needle.y,t=(dx*.667-dy*.745)/p.r;
 let pen=Math.abs(.745*dx+.667*dy)<Math.max(17,p.r*.065)&&t>-.06&&t<.72;
 if(pen||q.r>.23&&q.r<1.04&&p.opacity>.4){startStroke(e,true);return}
 let other=layout.find(v=>v.opacity>.6&&hit(x,y,v).r<1);
 if(other&&other.i!==selected){select(other.i);return}
 glass.setPointerCapture(e.pointerId);drag={x,y,orbit,tilt};camera=null
};
glass.onpointermove=e=>{
 if(film||!needle)return;
 if(stroke){drawNote(e);return}
 let [x,y]=local(e,glass);
 if(drag){orbit=drag.orbit+(x-drag.x)*.008;tilt=clamp(drag.tilt+(drag.y-y)*.004,0,1);dirty=true;return}
 let q=hit(x,y,layout[selected]);glass.style.cursor=q.r<1&&q.r>.22?'crosshair':'grab'
};
for(let el of [grid,glass]){
 el.onpointerup=e=>{drag=null;endStroke(e)};
 el.onpointercancel=()=>{drag=null;if(!film)stroke=null;dirty=true}
}
function round(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function drawGrid(b){
 let [w,h]=resizeCanvas(grid);if(!w||!h)return;
 let c=grid.getContext('2d'),a=visibleCells(selected,b),cw=w/a.length,ch=(h-19)/7;
 const index=Math.floor(mod(b,a.length/2)*2),tone=channels[selected][2];
 c.clearRect(0,0,w,h);
 for(let j=0;j<a.length;j++){
  let x=j*cw;
  round(c,x+1,0,cw-2,h-19,5,playing&&j===index?tone+'1d':j%2?'#eef0f2':'#e9ecef');
  for(let k=0;k<7;k++){
   let y=(6-k)*ch;
   if(a[j]===k){
    round(c,x+2,y+1,cw-4,ch-2,Math.min(4,ch/3),tone);
    if(ch>15&&cw>=29){c.fillStyle='#fff';c.textAlign='center';c.font='10px Menlo,monospace';c.fillText(labels[selected][k],x+cw/2,y+ch/2+3.5)}
   }else{c.fillStyle='#c0c6c9';c.beginPath();c.arc(x+cw/2,y+ch/2,1.05,0,TAU);c.fill()}
  }
  c.fillStyle=j===index?tone:'#727983';c.textAlign='center';c.font='10px Menlo,monospace';
  if(cw>17||j%2===0)c.fillText(String(j+1),x+cw/2,h-3)
 }
 let pendingAt=pending[selected];
 $('#status').textContent=stroke&&stroke.j!==undefined?labels[selected][stroke.n]:pendingAt>b?'下圈生效':a.length+' 格';
}
function spark(e,i,b){
 let [w,h]=resizeCanvas(e);if(!w||!h)return;
 let c=e.getContext('2d'),a=visibleCells(i,b);c.clearRect(0,0,w,h);
 let m=Math.floor(w/2.7);
 for(let j=0;j<m;j++){
  let t=j/m*a.length,n=a[Math.floor(t)],v=Math.abs(Math.sin(43*j+12.37*i)*Math.cos(1.75*j+1));
  let amp=n<0?.012:(.12+.8*v)*(1-(t%1)*.7)*(.8+.2*Math.sin(j*.31+b*4));
  let size=Math.max(1,amp*h*1.42);
  round(c,j*w/m,h/2-size/2,1.55,size,.75,channels[i][2])
 }
}
function timeline(b){
 let e=$('#wave'),[w,h]=resizeCanvas(e);if(!w||!h)return;let c=e.getContext('2d');
 c.clearRect(0,0,w,h);let step=w/16,x=w*b/64;
 c.font='11px -apple-system,"PingFang SC",sans-serif';
 for(let k=0;k<16;k++){
  let title=({0:'主题',4:'变奏',8:'回响',11:'空拍',12:'再现',14:'尾奏'})[k];
  if(title&&(w>495||k%4===0)){c.fillStyle='#606970';c.fillText(title,k*step+4,12)}
  c.fillStyle='#d0d4d8';c.fillRect(k*step,20,1,h-22);
  let m=Math.floor(step/2.8);
  let notes=P.tracks.map((t,i)=>audible(P,i)?cells(t,i,k):null);
  for(let j=0;j<m;j++){
   let t=j/m*8,xx=k*step+j*step/m+2;
   let v=notes.reduce((a,ns,i)=>a+(ns&&ns[(k*8+Math.floor(t))%ns.length]>=0?[.28,.25,.33,.14][i]:0),0);
   let amp=Math.max(1.5,(h-19)*v*(.4+.6*Math.abs(Math.sin(j*496.34+k*201.6)))*(1-(t%1)*.56));
   c.fillStyle=xx<x?'#178f86':'#777f87';c.fillRect(xx,(h+18-amp)/2,1.65,amp);
  }
 }
 c.fillStyle='#0d9687';c.fillRect(x,16,1.7,h-16);c.beginPath();c.moveTo(x-3,16);c.lineTo(x+4,16);c.lineTo(x+.5,22);c.fill()
}
$('#wave').onpointerdown=e=>{
 if(film)return;let b=clamp(local(e,e.target)[0]/e.target.clientWidth*64,0,63.999);
 pending={};held=b;if(playing)begin(b);dirty=true
};
function paint(b){
 drawScene(b);if(clean)return;
 $('#position b').textContent=pad(clamp(Math.floor(b/4)+1,1,16));
 drawGrid(b);timeline(b);$$('.track canvas').forEach((e,i)=>spark(e,i,b))
}
const modal=$('#modal');
$('#close').onclick=()=>modal.close();
function dialog(title,detail,actions){
 const body=$('#dialogBody');body.innerHTML='<h2>'+title+'</h2><p>'+detail+'</p>';
 for(let [name,fn,strong] of actions){
  let el=document.createElement('button');el.textContent=name;el.onclick=()=>{modal.close();fn()};if(strong)el.className='black';body.append(el)
 }
 modal.showModal()
}
$('#project').onclick=()=>{
 editMode();dialog('工程名称','',[['完成',()=>{
  let name=$('#name').value.trim();if(name){remember();P.name=name;sync()}
 },true]]);
 let e=document.createElement('input');e.id='name';e.maxLength=32;e.value=P.name;$('#dialogBody p').append(e);e.focus();e.select();e.onkeydown=ev=>{if(ev.key==='Enter')$('#dialogBody button').click()}
};
function loadSong(p){
 editMode();remember();selected=0;orbit=0;setCamera(0);replace(p)
}
$('#blank').onclick=()=>{loadSong(song(true));toast('已放入四片空盘 · 可撤销')};
$('#open').onclick=()=>dialog('打开工程','本次编辑会自动保存在当前浏览器。切换后可用撤销返回。',[
 ['从本地打开工程',()=>$('#file').click(),true],['载入原创曲《浮光》',()=>loadSong(song())],['从空盘开始',()=>loadSong(song(true))]]);
$('#file').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;
 try{if(f.size>65536)throw Error();let q=validate(JSON.parse(await f.text()));loadSong(q);toast('工程已打开')}
 catch{toast('无法读取此工程，请选择 Strata JSON 文件')}e.target.value=''
};
function download(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#save').onclick=()=>{persist();download(new Blob([JSON.stringify(P,null,2)],{type:'application/json'}),P.name+'.strata.json')};
async function bounce(zip){
 let q=clone(P),e=$('#export');e.disabled=true;
 try{
  let a=archive(),mix=new Float32Array(Math.round(sr*3840/q.bpm)*2);
  for(let i=0;i<4;i++){
   e.textContent='渲染 '+(i+1)+' / 4';await new Promise(r=>setTimeout(r,20));
   let d=renderTrack(q.tracks[i],i,q.bpm);
   if(audible(q,i))for(let j=0;j<d.length;j++)mix[j]+=d[j];
   if(zip)a.add(pad(i+1)+'_'+channels[i][1]+'.wav',wav(d))
  }
  if(zip){a.add('05_MIX.wav',wav(mix));download(a.finish(),q.name+'.zip')}
  else download(new Blob([wav(mix)],{type:'audio/wav'}),q.name+'_MIX.wav');
  toast('渲染完成')
 }finally{e.disabled=false;e.innerHTML=icon('download')+'导出 WAV'}
}
$('#export').onclick=()=>dialog('导出音频','16 小节 · '+(3840/P.bpm).toFixed(2)+' 秒 · 44.1 kHz / 24 bit 立体声。四路分轨均为完整长度。总混音遵循静音与独奏设置，未经压缩、限幅或归一化，监听音量不影响文件。',[
 ['四路分轨 + 总混音  (.zip)',()=>bounce(true),true],['仅总混音  (.wav)',()=>bounce(false)],['空盘刻录回放配乐  (.wav)',()=>download(window.filmAudio(),'Strata_Take.wav')],['实时录制空盘回放视频 · 22.5 秒',()=>recordAndSave()]
]);
window.addEventListener('keydown',e=>{
 if(modal.open||e.target.tagName==='INPUT')return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
 if(e.key==='Escape'&&film)editMode();
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('#redo'):$('#undo')).click()}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('#save').click()}
});
function resize(){[W,H,px]=resizeCanvas(glass,1.8);dirty=true}
new ResizeObserver(resize).observe(glass);
window.addEventListener('resize',resize);
function frame(now){
 if(camera){
  let a=clamp((now-camera.start)/780,0,1);a=a*a*(3-2*a);
  tilt=camera.t+(camera.to-camera.t)*a;depth=camera.z+(camera.d-camera.z)*a;
  if(a===1)camera=null;dirty=true
 }
 if(playing||filmRun||dirty){
  if(now-lastDraw>1000/55||dirty){
   lastDraw=now;
   if(film){
    if(filmRun){filmT=Math.max(0,ctx.currentTime-epoch);if(filmT>=filmDuration){filmT=filmDuration;silence();filmRun=false}}
    showTake(filmT)
   }else{
    let b=clock();if(b>=64){silence();held=0;b=0;pending={};if(repeat)begin();sync(false)}
    paint(b)
   }
   dirty=false
  }
 }
 requestAnimationFrame(frame)
}
function init(){resize();sync(false);paint(0);requestAnimationFrame(frame)}
init();
