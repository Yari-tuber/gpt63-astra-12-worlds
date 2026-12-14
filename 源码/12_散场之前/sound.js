'use strict';
(()=>{
 const tracks=['foley','score'].map((file,i)=>{
  const node=new Audio('audio/'+file+'.wav'),check=document.querySelector(i?'#score':'#fx');
  node.preload='metadata';node.volume=.91;node.muted=!check.checked;
  check.onchange=()=>{node.muted=!check.checked};
  return node
 })
 window.audioFilm={
  play(t){for(const a of tracks){a.currentTime=t;a.play().catch(e=>{if(e.name!=='AbortError')console.warn(e)})}},
  stop(){for(const a of tracks)a.pause()},
  sync(t){for(const a of tracks)if(!a.paused&&a.readyState>=3&&Math.abs(a.currentTime-t)>.115)a.currentTime=t}
 }
})();
