// Optional sequential capture adapter. No timer, file picker or encoder is started on load.
(() => {
 const surface = document.getElementById('film');
 const duration = 35;
 const sample = (seconds, type = 'image/png', quality = .98) => {
   window.seekFilm(seconds);
   return new Promise((resolve, reject) => {
     surface.toBlob(blob => blob ? resolve(blob) : reject(Error('浏览器未能读取画布')), type, quality);
   });
 };
 async function stream(write, {fps=30, first=0, end=Math.round(duration*fps),
                               type='image/png', quality=.98, signal}={}) {
   if (typeof write !== 'function' || !Number.isFinite(fps) || fps<=0 ||
       !Number.isInteger(first) || !Number.isInteger(end) ||
       first<0 || end<first || end>Math.round(duration*fps)) throw RangeError('帧率或帧范围有误');
   for (let index=first; index<end; index++) {
     if (signal?.aborted) break;
     const seconds=index/fps;
     const blob=await sample(seconds, type, quality);
     await write(blob, index, seconds);
   }
 }
 window.filmCapture=Object.freeze({sample, stream, duration, surface});
})();
