'use strict';
// 浮光 — D minor, 4/4. Each character is an eighth note. A dot leaves room for decay.
const parts=[
['0.0..4.2','5..5.4..','2.2..4.2','4..4.63.','0.0..4.2','5.5..0.4','2..2.43.','4.4...6.',
 '0..0.4..','5.5..0.4','2.2..4.2','4.......','0.0..4.2','5.5..0.4','3..4....','0.......'],
['0..4..2.','5..2..4.','2..6..0.','4..1..6.','0..2..4.','5..0..2.','2..4..6.','4...6...',
 '0..4..2.','5.0..2..','2..4..6.','4.......','0..4..2.','5..0..2.','3..4....','0.......'],
['0.412.41','0.412041','0.412.40','0.412.3.','0.412041','0.412.41','0.412041','0.4.2...',
 '0.512.41','0.412041','0.412.40','0.......','0.412041','0.412.41','0.412...','........'],
['4.5.2..0','..2.4.5.','6.4.2..1','4..31...','4.5.2..0','..2.4.5.','6.4.2.4.','1...0...',
 '4.5.2.0.','2..45.4.','6.4.2..1','........','4.5.2..0','..2.4.5.','3.2.1...','0.......']
];
const labels=[['D2','E2','F2','G2','A1','B♭1','C2'],['Dm9','Eø','F△','Gm7','Am7','B♭△','C6'],['底鼓','闭镲','军鼓','边鼓','沙锤','开镲','拍手'],['D5','E5','F5','G5','A5','B♭5','C6']];
const channels=[
 ['低音','BASS','#138f86','#e6f4f0'],['和声','CHORD','#d98a29','#fdf1e0'],
 ['鼓组','DRUMS','#d45972','#fce8ed'],['泛音','AIR','#7466cf','#eeebff']];
const TAU=2*Math.PI,clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),mod=(v,n)=>(v%n+n)%n;
const song=(blank=false)=>({version:1,name:blank?'空白唱片':'浮光',bpm:96,tracks:channels.map(()=>({beats:4,notes:blank?Array(8).fill(-1):null,mute:false,solo:false}))});
function cells(tr,i,bar){
 if(tr.notes)return tr.notes;
 return Array.from(parts[i][clamp(Math.floor(bar),0,15)].padEnd(8,'.'),x=>x==='.'?-1:+x)
}
function audible(p,i){return !p.tracks[i].mute&&(!p.tracks.some(t=>t.solo)||p.tracks[i].solo)}
const sr=44100, sampleBank=new Map();
let ctx,monitor,mixBus,buses,epoch=0,playing=false,held=0,queue=[[],[],[],[]],repeat=false;
function instrument(i,n){
 const key=i*10+n;
 if(sampleBank.has(key))return sampleBank.get(key);
 let dur=[.69,2.5,[.51,.126,.3,.19,.145,.49,.26][n],2.35][i],a=new Float32Array(Math.ceil(dur*sr));
 const hz=m=>440*2**((m-69)/12),sin=Math.sin,exp=Math.exp;
 const f=hz([38,40,41,43,33,34,36][n]),h=hz([74,76,77,79,81,82,84][n]);
 const chord=[[50,53,60,64],[52,55,58,62],[53,57,60,64],[53,55,58,62],[52,55,57,60],[50,53,57,60],[52,55,57,62]][n].map(hz);
 let seed=3291+n,old=0,lp=0;
 for(let j=0;j<a.length;j++){
  let t=j/sr,s=0;
  if(i===0){
   let z=TAU*(f*t+.085*(1-exp(-48*t)));
   s=.255*(sin(z)+.27*sin(2*z)*exp(-4*t)+.105*sin(3*z))*Math.min(1,t*125)*exp(-3.45*t);
  }else if(i===1){
   for(let k=0;k<4;k++){
    let u=t-k*.013;if(u<0)continue;
    let z=TAU*chord[k]*u;
    s+=.034*(sin(z+.62*sin(z*2.003)*exp(-6*u))+.46*sin(z*1.0025)+.12*sin(z*3))*exp(-2.1*u)*(1-exp(-65*u))
   }
  }else if(i===2){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const w=seed/2147483648-1,high=(w-old)*.55;old=w;lp+=.35*(w-lp);
   if(n===0)s=.37*exp(-9.7*t)*sin(TAU*(48*t+2.35*(1-exp(-44*t))))+.045*high*exp(-260*t);
   if(n===1||n===4||n===5)s=(n===4?.058:.095)*(high+.15*sin(t*43621)*sin(t*31051))*exp(-(n===5?10:n===4?37:54)*t)*Math.min(t*900,1);
   if(n===2)s=.19*(w-lp*.5)*exp(-18*t)+.16*sin(TAU*(184*t+.32*(1-exp(-80*t))))*exp(-32*t);
   if(n===3)s=.095*(sin(2446*t)+sin(4330*t))*exp(-43*t);
   if(n===6)s=.18*(w-lp)*(exp(-22*t)+.4*exp(-145*Math.abs(t-.02)));
  }else{
   let z=TAU*h*t;
   s=.091*(sin(z+.38*sin(3.003*z)*exp(-17*t))+.36*sin(2.001*z+.2)*exp(-3*t)+.24*sin(4.017*z)*exp(-9*t)+.29*sin(z*.5))*exp(-3.25*t)*(1-exp(-360*t))
  }
  a[j]=s*Math.min(1,(a.length-j)/550)
 }
 let obj={a};sampleBank.set(key,obj);return obj
}
function events(tr,i,bpm,emit,from=0,to=64){
 const sec=60/bpm;
 for(let k=0;k<128;k++){
  let beat=k/2;if(beat<from||beat>=to)continue;
  let n=cells(tr,i,beat/4)[k%(tr.beats*2)];if(n<0)continue;
  let t=sec*(beat+(k%2?.027:0)),v=(k%2?.8:1)*(k%8===0?1:.91);
  const pan=[0,-.22,n===1?.32:0,.24][i];
  if(i===1&&beat>=60)v*=1.25;
  emit(t,n,v,pan);
  if(i===1||i===3){
   emit(t+sec*.75,n,v*(i===3?.245:.11),-pan*2);
   if(i===3)emit(t+sec*1.5,n,v*.105,.45)
  }
 }
}
function readyAudio(){
 if(ctx)return;
 ctx=new AudioContext({sampleRate:sr});
 monitor=ctx.createGain();monitor.connect(ctx.destination);
 mixBus=ctx.createGain();mixBus.connect(monitor);
 buses=channels.map(()=>{let b=ctx.createGain();b.connect(mixBus);return b});
 monitor.gain.value=+document.querySelector('#volume').value/100;
}
let wrapAt=0,wrapTimer;
function armRepeat(){
 clearTimeout(wrapTimer);
 if(!playing)return;
 const end=epoch+3840/P.bpm;
 if(!repeat){
  if(wrapAt){
   queue.forEach((_,i)=>cancel(i,wrapAt-.00001));
   wrapAt=0;endEnvelope(epoch,3840/P.bpm)
  }
  return
 }
 if(!wrapAt){
  // Queue the next pass ahead of the boundary, independently of animation frames.
  if(end-ctx.currentTime>2.1){
   wrapTimer=setTimeout(armRepeat,(end-ctx.currentTime-2)*1000);return
  }
  wrapAt=end;
  P.tracks.forEach((tr,i)=>schedule(i,tr,0,end));
  let g=mixBus.gain;
  g.setValueAtTime(1,end);g.setValueAtTime(1,end+3840/P.bpm-.32);g.linearRampToValueAtTime(0,end+3840/P.bpm)
 }
 wrapTimer=setTimeout(advancePass,Math.max(10,(end-ctx.currentTime)*1000+5))
}
function advancePass(){
 if(!wrapAt)return;
 if(ctx.currentTime<wrapAt){armRepeat();return}
 epoch=wrapAt;wrapAt=0;pending={};
 queue=queue.map(list=>list.filter(o=>o.on>=epoch-.00001));
 armRepeat()
}
function clock(){
 if(wrapAt&&ctx.currentTime>=wrapAt)advancePass();
 return playing?clamp((ctx.currentTime-epoch)*P.bpm/60,0,64):held}
function level(){if(ctx)buses.forEach((b,i)=>b.gain.setTargetAtTime(+audible(P,i),ctx.currentTime,.005))}
function cancel(i,at=-Infinity){
 queue[i]=queue[i].filter(o=>{
  if(o.on<at)return true;
  o.src.stop();o.src.disconnect();return false
 })
}
// The complete performance is placed on the AudioContext timeline. No visual tick emits notes.
function schedule(i,tr,beat,at=epoch,to=64,from=0){
 let start=beat*60/P.bpm;
 events(tr,i,P.bpm,(time,n,v,pan)=>{
  const voice=instrument(i,n);
  if(time+voice.a.length/sr<=start||time>=3840/P.bpm)return;
  if(!voice.buf){
   voice.buf=ctx.createBuffer(1,voice.a.length,sr);voice.buf.copyToChannel(voice.a,0)
  }
  let src=ctx.createBufferSource(),gain=ctx.createGain(),p=ctx.createStereoPanner();
  src.buffer=voice.buf;gain.gain.value=v;p.pan.value=pan;src.connect(gain).connect(p).connect(buses[i]);
  const on=at+Math.max(time,start);
  src.start(on,Math.max(0,start-time));src.stop(at+3840/P.bpm);
  queue[i].push({on,src});
 },from,to)
}
function silence(){clearTimeout(wrapTimer);wrapAt=0;queue.forEach((_,i)=>cancel(i));playing=false}
function endEnvelope(at,dur){
 let g=mixBus.gain;g.cancelScheduledValues(ctx.currentTime);g.setValueAtTime(1,ctx.currentTime);
 g.setValueAtTime(1,Math.max(ctx.currentTime,at+dur-.32));g.linearRampToValueAtTime(0,at+dur)
}
function begin(beat=0){
 readyAudio();ctx.resume();silence();held=beat;level();
 P.tracks.forEach((tr,i)=>{for(let n=0;n<7;n++)instrument(i,n)});
 epoch=ctx.currentTime+.045-beat*60/P.bpm;
 endEnvelope(epoch,3840/P.bpm);
 P.tracks.forEach((tr,i)=>schedule(i,tr,beat));
 playing=true;armRepeat()
}
function audition(i,n){
 if(n<0||playing)return;readyAudio();ctx.resume();let {a}=instrument(i,n);
 let b=ctx.createBuffer(1,a.length,sr);b.copyToChannel(a,0);
 let src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;g.gain.value=.83;
 src.connect(g).connect(monitor);src.start()
}
// Stereo PCM. Equal-power panning, identical to StereoPannerNode on a mono input.
function renderTrack(tr,i,bpm,from=0,to=64,len=3840/bpm){
 let count=Math.round(len*sr),a=new Float32Array(count*2);
 events(tr,i,bpm,(t,n,v,p)=>{
  let d=instrument(i,n).a,l=Math.cos((p+1)*Math.PI/4)*v,r=Math.sin((p+1)*Math.PI/4)*v;
  let k=Math.round(sr*t),m=Math.min(d.length,count-k);
  for(let j=0;j<m;j++){a[(k+j)*2]+=d[j]*l;a[(k+j)*2+1]+=d[j]*r}
 },from,to);
 for(let i=0;i<Math.round(.32*sr);i++){let f=i/(.32*sr);a[a.length-1-i*2]*=f;a[a.length-2-i*2]*=f}
 return a
}
function wav(a){
 const u=new Uint8Array(44+a.length*3),dv=new DataView(u.buffer);
 function str(offset,s){for(let k=0;k<s.length;k++)u[offset+k]=s.charCodeAt(k)}
 str(0,'RIFF');dv.setUint32(4,u.length-8,true);str(8,'WAVEfmt ');dv.setUint32(16,16,true);
 dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,sr,true);
 dv.setUint32(28,sr*6,true);dv.setUint16(32,6,true);dv.setUint16(34,24,true);
 str(36,'data');dv.setUint32(40,u.length-44,true);
 for(let j=0,k=44;j<a.length;j++){let x=Math.round(clamp(a[j],-1,1)*8388607);u[k++]=x;u[k++]=x>>8;u[k++]=x>>16}
 return u
}
// Uncompressed ZIP, one stem at a time, for a single browser download.
const crcTable=Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0});
function archive(){
 let files=[],central=[],offset=0;
 return {add(name,data){
  let head=new Uint8Array(30+name.length),d=new DataView(head.buffer),c=-1;
  for(let b of data)c=(c>>>8)^crcTable[(c^b)&255];
  d.setUint32(0,0x04034b50,true);head[4]=20;d.setUint16(12,0x5c21,true);
  d.setUint32(14,~c,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);
  d.setUint16(26,name.length,true);head.set(new TextEncoder().encode(name),30);
  let entry=new Uint8Array(46+name.length),e=new DataView(entry.buffer);
  e.setUint32(0,0x02014b50,true);entry[4]=20;entry.set(head.slice(4,30),6);e.setUint32(42,offset,true);entry.set(head.slice(30),46);
  files.push(head,new Blob([data]));central.push(entry);offset+=head.length+data.length
 },finish(){
  let end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);
  d.setUint16(8,central.length,true);d.setUint16(10,central.length,true);
  d.setUint32(12,central.reduce((n,a)=>n+a.length,0),true);d.setUint32(16,offset,true);
  return new Blob([...files,...central,end],{type:'application/zip'})
 }}
}
