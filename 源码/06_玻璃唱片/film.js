'use strict';
let lift=0;
function enterTake(){
 if(!film){
  backup={P,selected,held:clock(),view,tilt,depth,orbit,pending};
  film=true;stroke=null;drag=null;camera=null;pending={};
  $('#toast').classList.remove('show')
 }
}
function editMode(){
 if(!film)return;
 silence();film=false;filmRun=false;stroke=null;camera=null;
 ({P,selected,held,view,tilt,depth,orbit,pending}=backup);backup=null;
 sync(false)
}
function ease(t,l,h){let u=clamp((t-l)/(h-l),0,1);return u*u*(3-2*u)}
function showTake(t){
 P=song(true);P.name='空盘刻录';selected=3;stroke=null;pending={};
 let point=null;lift=0;
 for(let [l,h] of [[.38,2.225],[3.1,4.715],[5.52,7.315],[8.2,9.355]])lift+=ease(t,l-.105,l)-ease(t,h,h+.37);
 for(let k=0;k<TAKE.length;k++){
  let [time,i,op,a,b,j,n,str]=TAKE[k];if(time>t)break;
  selected=i;
  if(op==='commit'){P.tracks[i]=takeTrack(a);pending[i]=b;point=null}
  if(op==='point')point=k
 }
 if(point!==null){
  let [time,i,,u,v,j,n,str]=TAKE[point],next=TAKE[point+1];
  if(next&&next[2]==='point'){
   let k=(t-time)/(next[0]-time);u+=(next[3]-u)*k;v+=(next[4]-v)*k
  }
  stroke={i,rel:[u,v],j,n,a:.736,notes:takeTrack(str).notes}
 }
 // Camera motion is separate from the recorded writes and remains seekable in both directions.
 tilt=ease(t,11.65,13.6)-ease(t,15.3,16.8);
 orbit=.56*ease(t,11.8,14.8)-.56*ease(t,15.3,17.2);
 depth=4*(ease(t,16.9,20.35)-ease(t,20.62,22.44));
 view=depth>.1?2:tilt>.1?1:0;
 if(t>16.9&&t<21.95)selected=clamp(Math.round(depth)-1,0,3);
 sync(false);paint(t*1.6);dirty=false
}
function seekFilm(t){
 enterTake();silence();filmRun=false;filmT=clamp(Number(t)||0,0,filmDuration);
 resize();showTake(filmT)
}
function runTake(t=0){
 enterTake();readyAudio();ctx.resume();silence();
 filmT=t>=filmDuration-.01?0:t;filmRun=true;
 showTake(filmT);level();
 eachPass((tr,i)=>{for(let n of tr.notes)if(n>=0)instrument(i,n)});
 epoch=ctx.currentTime+.045-filmT;
 endEnvelope(epoch,filmDuration);
 eachPass((tr,i,from,to)=>schedule(i,tr,filmT*1.6,epoch,to,from));
 dirty=true
}
window.seekFilm=seekFilm;
window.filmDuration=filmDuration;
window.filmAudio=()=>new Blob([wav(takeMix())],{type:'audio/wav'});
$('#demo').onclick=()=>film?editMode():runTake();
if(params.get('film')==='1')seekFilm(0);
