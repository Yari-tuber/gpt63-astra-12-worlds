/*
  Browser recording adapter. A caller-provided sink accepts one PNG at a
  time. No downloads, network access or automatic export on page load.
*/
window.exportFilmFrames=async function(sink,{fps=30,concert=false,first=0,end=40*fps,signal}={}){
 if(typeof sink!=='function'||![fps,first,end].every(Number.isInteger)||fps<=0||first<0||end<first||end>40*fps)throw new TypeError('Expected a sink and a valid integer frame range');
 const seek=concert?window.seekConcert:window.seekFilm,view=document.getElementById('view');
 for(let i=first;i<end;i++){
  signal?.throwIfAborted();
  seek(i/fps);
  const blob=await new Promise((resolve,reject)=>view.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'));
  await sink(blob,i,i/fps);
 }
 return end-first;
};
