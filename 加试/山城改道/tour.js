'use strict';
let mode,view,dragging,keys={},guide=true,walkS=0,offset=0,look=0,pitch=0,foot,enterT=0,camFrom,camRot,hero,legs,arms,body,playing=false,filmT=0,sim=0;
const duration=64;
const clamp=(x,a,b)=>max(a,min(b,x));
function fov(f){if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}}
function resetView(){
 view=plan.dock===18?{yaw:-.12,pitch:.46,r:147,x:0,y:13,z:-1}:plan.dock===-34?{yaw:-.48,pitch:.255,r:138,x:-12,y:14,z:1}:{yaw:.315,pitch:.147,r:144,x:-6,y:15,z:4};orbit()
}
function orbit(){
 let {yaw:a,pitch:b,r,x,y,z}=view;
 fov(47);let l=r*cos(b);camera.position.set(x+l*sin(a),y+r*sin(b),z+l*cos(a));camera.lookAt(x,y,z);
 $('#compass').style.transform='rotate('+(-a)+'rad)'
}
function traveler(){
 hero=new T.Group();world.add(hero);legs=[];arms=[];
 body=group(hero);O.orb(0,1.08,0,.289,.43,.19,0x236569,9);
 O.box(0,.94,0,.52,.107,.32,0x683326);O.orb(0,1.54,0,.17,.211,.181,0xb66944,10);
 O.orb(0,1.64,.036,.195,.191,.173,0x261d1a);
 O.box(0,1.14,.19,.39,.47,.2,0x985126);
 for(let k of signs)O.box(k*.14,1.15,.299,.05,.46,.035,0xe9aa58);
 for(let i=0;i<28;i++){
  let p=(j,r,y)=>[r*cos(j*TAU/28),y,r*sin(j*TAU/28)];
  lit.quad(p(i,.45,1.713),p(i+1,.45,1.713),p(i+1,.021,1.93),p(i,.021,1.93),i%2?0xf1bb63:0xcd8b46);
 }
 O.orb(0,1.4,0,.31,.081,.23,red);
 for(let k of signs){
  let g=group(hero);g.position.set(k*.125,.87,0);legs.push(g);
  O.box(0,-.387,0,.168,.77,.18,0x313039);O.box(0,-.776,-.043,.19,.133,.282,dark);
  let a=group(hero);a.position.set(.28*k,1.34,0);arms.push(a);
  O.orb(0,-.29,0,.113,.362,.127,0x285756);O.orb(0,-.64,0,.071,.105,.073,0xc18053);
 }
 flush();hero.visible=false;
 // The city uses a static shadow map. Never bake a seek-dependent silhouette.
 hero.traverse(o=>{o.castShadow=false});
}
function easedPoint(s,r=.86,sample=at){
 let v=new V();
 for(let k=-3;k<=3;k++){let p=sample(s+r*k/3);v.add(new V(p.x,p.y,p.z))}
 return v.multiplyScalar(1/7)
}
function poseWalker(s,dir){
 const sample=itinerary.point;
 hero.visible=true;
 let walkCycle=s*3.58,a=easedPoint(s,.86,sample),b=easedPoint(s+dir,.86,sample),c=easedPoint(s-dir,.86,sample),face=b.clone().sub(c);
 hero.position.copy(a);hero.rotation.y=atan2(-face.x,-face.z);
 body.position.y=.04+.049*abs(sin(walkCycle));
 for(let j=0;j<2;j++){
  let f=sin(walkCycle+j*PI);
  legs[j].rotation.x=.49*f;legs[j].position.y=.868+.13*max(0,cos(walkCycle+j*PI));
  arms[j].rotation.x=-.33*f
 }
}
function filmPose(t){
 fov(65);
 let u=sat(t/duration),s=(itinerary.length-5.9)*(1-u*u*(3-2*u)*.19-u*.81);
 poseWalker(s,-1);
 let walkCycle=s*3.58,eye=easedPoint(s+3.22,1.95,itinerary.point),aim=easedPoint(s-2.28,2.7,itinerary.point);
 if(s<3.3)aim.z+=3.3-s;
 let up=smooth((s-9)/3)*smooth((20-s)/5);
 eye.y+=2.18+.024*sin(walkCycle*2);
 aim.y+=1.25+up*6.3;
 camera.position.copy(eye);camera.lookAt(aim)
}
function showFilm(t){
 filmT=clamp(t,0,duration);
 filmPose(filmT);draw(filmT,true);
 $('#time').value=filmT;$('#counter').textContent=fmt(filmT)+' / 01:04';
}
function seekFilm(t){
 if(mode==='edit')closeEditor(false);
 if(mode!=='film')setMode('film');
 playing=false;pauseIcon();showFilm(Number(t)||0);return filmT
}
window.seekFilm=seekFilm;window.filmDuration=duration;
function fmt(t){return '0'+floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')}
function pauseIcon(){$('#pause').innerHTML=icon(playing?'pause':'play')}
function startFilm(){seekFilm(0);playing=true;pauseIcon()}
function pathAngle(s){
 let a=easedPoint(s-.52,1.55,itinerary.point),b=easedPoint(s+1.7,1.55,itinerary.point);
 return atan2(b.x-a.x,a.z-b.z)
}
function startWalk(enter){
 if(enter){
  if(view.pitch<.42){view.pitch=.66;view.r=142;view.yaw=.24;orbit()}
  camFrom=camera.position.clone();camRot=camera.quaternion.clone()
 }
 setMode('walk');itinerary=traceRoute();enterT=enter?0:1;walkS=offset=look=pitch=0;foot=itinerary.point(0);updateGuide()
}
function updateGuide(){
 $('#assist').innerHTML=icon('route')+(guide?'辅助开':'辅助关');$('#assist').style.color=guide?'#ffce80':''
}
function toggleGuide(){
 let a=pathAngle(walkS);
 if(guide)look+=a;
 else{
  const p=itinerary.point(walkS);
  offset=clamp((foot.x-p.x)*cos(a)+(foot.z-p.z)*sin(a),-1.08,1.08);
  look-=a
 }
 guide=!guide;updateGuide()
}
function collides(x,z,y){
 if(bridgeClosed&&abs(y-bridge.y)<2&&abs(z-bridge.b)<2.4&&x>bridge.a+1.55&&x<bridge.c-1.55)return true;
 for(let q of plots){
  if(q.y>y+1.74||q.y+q.height<y)continue;
  let a=x-q.x,b=z-q.z,u=a*cos(q.a)+b*sin(q.a),v=b*cos(q.a)-a*sin(q.a);
  if(abs(u)<q.w/2+.23&&abs(v)<q.d/2+.23)return true
 }
 return false
}
function moveFree(dx,dz){
 const x=foot.x+dx,z=foot.z+dz,prev=roads[foot.edge];
 let best=Infinity,candidate;
 for(const e of roads){
  if(!passable(e))continue;
  if(e!==prev&&e.from!==prev.to&&e.to!==prev.from&&e.from!==prev.from&&e.to!==prev.to)continue;
  const [d,s,y]=roadAt(x,z,e);
  if(d>(spur.includes(e)?1.12:1.42)||abs(y-foot.y)>.46)continue;
  const score=d+.24*abs(y-foot.y);
  if(score<best){best=score;candidate={x,y,z,t:s-e.s,edge:e.id}}
 }
 if(!candidate||collides(x,z,candidate.y))return false;
 if(!itinerary.legs.some(e=>e.id===candidate.edge)||
    (bridgeClosed&&candidate.edge!==prev.id&&[0,5].includes(candidate.edge)))itinerary=pathThrough(candidate.edge);
 walkS=itinerary.legs.find(e=>e.id===candidate.edge).s+candidate.t;
 foot={...candidate,s:walkS};return true
}
function moveGuided(forward,side){
 if(!forward&&!side)return;
 const s=clamp(walkS+forward,0,itinerary.length),lateral=clamp(offset+side,-1.08,1.08);
 const a=pathAngle(s),p=itinerary.point(s);
 p.x+=cos(a)*lateral;p.z+=sin(a)*lateral;
 // After manual steering, ease back into the walking lane only while moving.
 const gap=hypot(p.x-foot.x,p.z-foot.z),step=hypot(forward,side);
 if(gap>step*2+.001){
  if(step)moveFree((p.x-foot.x)*step/gap,(p.z-foot.z)*step/gap);
  return
 }
 if(!passable(roads[p.edge])||collides(p.x,p.z,p.y))return;
 const prev=foot.edge;
 walkS=s;offset=lateral;foot=p;
 if(bridgeClosed&&((prev===1&&p.edge===0)||(prev===4&&p.edge===5))){
  const local=s-itinerary.legs.find(e=>e.id===p.edge).s;
  itinerary=traceRoute();foot.s=walkS=itinerary.legs.find(e=>e.id===p.edge).s+local
 }
}
function walking(dt){
 enterT=min(1,enterT+dt/3.6);
 let k=(...q)=>q.some(code=>keys[code])?1:0;
 let f=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),r=k('KeyD')-k('KeyA'),speed=(k('ShiftLeft','ShiftRight')?6.3:3.1)*dt;
 look+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.64;
 pitch=clamp(pitch+(k('KeyE')-k('KeyQ'))*dt*1.38,-1.4,1.48);
 if(enterT===1){
  if(guide){
   moveGuided(f*speed,r*speed);
   if(f&&!dragging&&!k('ArrowLeft','ArrowRight'))look*=Math.exp(-dt*3.3)
  }else{
   let a=(sin(look)*f+cos(look)*r)*speed,b=(-cos(look)*f+sin(look)*r)*speed;
   const n=ceil(hypot(a,b)/.16);
   for(let i=0;i<n;i++)if(!moveFree(a/n,b/n)&&!moveFree(a/n,0))moveFree(0,b/n)
  }
 }
 let angle=look+(guide?pathAngle(walkS):0),tilt=pitch+(guide?atan2(itinerary.point(walkS+3).y-foot.y,3)*.7:0);
 camera.position.set(foot.x,foot.y+1.63+.029*sin(walkS*4),foot.z);
 camera.rotation.set(tilt,-angle,0,'YXZ');fov(69);
 if(enterT<1){
  let u=smooth(enterT),v=1-u,d=nodes[0],q=camera.quaternion.clone();
  camera.position.copy(camFrom).multiplyScalar(v**3).addScaledVector(new V(d.x,54,d.z+34),3*v*v*u).addScaledVector(new V(d.x,8,d.z+5),3*v*u*u).addScaledVector(new V(d.x,d.y+1.63,d.z),u**3);
  camera.quaternion.slerpQuaternions(camRot,q,smooth(enterT*1.27));fov(47+22*u)
 }
 const oldArm=bridgeClosed&&[1,2,4].includes(foot.edge);
 const junction=spur.length&&walkS>17&&walkS<26;
 const info=oldArm?(foot.edge===4?'桥口已封　·　向前回到塔旁':'桥口已封　·　退回岔口走回岚梯'):junction?
  (bridgeClosed?'回岚梯 ↑　·　左侧桥口已封':'← 风雨桥　·　回岚梯 ↑'):
  guide?'码头　 '+Math.round(walkS)+' / '+Math.round(itinerary.length)+' m　 茶铺　·　拖动环顾':'自由转向　·　WASD 移动，拖动看向四周';
 $('#walkInfo').textContent=hypot(foot.x-site.x,foot.z-site.z)<.65?'已抵达山顶茶铺　·　可原路返回':info
}
