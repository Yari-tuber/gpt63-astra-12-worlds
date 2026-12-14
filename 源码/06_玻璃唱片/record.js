'use strict';
// Optional browser recorder. No capture, codec or video rendering is started on load.
function seekScore(seconds){
 editMode();silence();pending={};stroke=null;camera=null;
 held=clamp((Number(seconds)||0)*P.bpm/60,0,64);resize();sync(false);
 paint(held);dirty=false
}
window.seekScore=seekScore;
window.captureFrames=async function(emit,fps=30,score=false){
 if(!Number.isFinite(fps)||fps<=0||typeof emit!=='function')throw TypeError('Expected emit(canvas, frame, seconds) and a positive frame rate');
 if(score)editMode();
 let draw=score?seekScore:seekFilm,length=score?3840/P.bpm:filmDuration;
 for(let frame=0;frame<Math.ceil(length*fps);frame++){
  draw(frame/fps);
  await emit(glass,frame,frame/fps)
 }
};
let recording=false;
window.recordFilm=async function(){
 if(recording)throw Error('录制进行中');
 if(!glass.captureStream||!window.MediaRecorder)throw Error('请使用支持 MediaRecorder 的浏览器');
 const mimeType=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
 if(!mimeType)throw Error('浏览器不支持视频编码');
 readyAudio();await ctx.resume();
 const audio=ctx.createMediaStreamDestination(),stream=glass.captureStream(30);
 mixBus.connect(audio);stream.addTrack(audio.stream.getAudioTracks()[0]);
 const chunks=[];let timeout;
 try{
  const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:7000000});
  recording=true;
  document.querySelector('main').inert=true;
  seekFilm(0);runTake(0);
  const result=new Promise((resolve,reject)=>{
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onstop=()=>resolve(new Blob(chunks,{type:mimeType}));
   recorder.onerror=e=>reject(e.error||Error('录制失败'))
  });
  recorder.start(500);
  function check(){
   if(!filmRun||ctx.currentTime-epoch>=filmDuration){
    if(recorder.state==='recording')recorder.stop()
   }else timeout=setTimeout(check,40)
  }
  check();return await result
 }finally{
  clearTimeout(timeout);recording=false;
  document.querySelector('main').inert=false;
  mixBus.disconnect(audio);stream.getTracks().forEach(t=>t.stop());editMode()
 }
};
async function recordAndSave(){
 try{
  toast('录制 22.5 秒回放 · 请保持页面可见');
  const file=await window.recordFilm();
  download(file,'Strata-Take.'+(file.type.startsWith('video/mp4')?'mp4':'webm'))
 }catch(e){toast(e.message)}
}
