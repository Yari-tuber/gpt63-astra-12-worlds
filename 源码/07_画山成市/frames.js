'use strict';
// Sequential callback for a recorder that consumes browser canvas blobs.
window.renderFilmFrames=async function({write,fps=30,start=0,end=window.filmDuration,type='image/png'}={}){
 if(typeof write!=='function'||!Number.isFinite(fps)||fps<=0)throw Error('请提供逐帧写入函数和有效帧率');
 const surface=document.querySelector('#screen');
 for(let i=Math.ceil(Math.max(0,start)*fps);i<Math.min(window.filmDuration,end)*fps;i++){
  const seconds=i/fps;
  window.seekFilm(seconds);
  const frame=await new Promise(resolve=>surface.toBlob(resolve,type,.96));
  if(!frame)throw Error('浏览器未能读取帧 '+i);
  await write(frame,i,seconds);
 }
};
