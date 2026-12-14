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
}
function easedPoint(s,r=.86){
 let v=new V();
 for(let k=-3;k<=3;k++){let p=at(s+r*k/3);v.add(new V(p.x,p.y,p.z))}
 return v.multiplyScalar(1/7)
}
function filmPose(t){
 hero.visible=true;fov(65);
 let u=sat(t/duration),s=(dist-5.9)*(1-u*u*(3-2*u)*.19-u*.81);
 let walkCycle=s*3.58,a=easedPoint(s),b=easedPoint(s-1),c=easedPoint(s+1),face=b.clone().sub(c);
 hero.position.copy(a);hero.rotation.y=atan2(-face.x,-face.z);
 body.position.y=.04+.049*abs(sin(walkCycle));
 for(let j=0;j<2;j++){
  let f=sin(walkCycle+j*PI);
  legs[j].rotation.x=.49*f;legs[j].position.y=.868+.13*max(0,cos(walkCycle+j*PI));
  arms[j].rotation.x=-.33*f
 }
 let eye=easedPoint(s+3.22,1.95),aim=easedPoint(s-2.28,2.7);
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
 let a=easedPoint(s-.52,1.55),b=easedPoint(s+1.7,1.55);
 return atan2(b.x-a.x,a.z-b.z)
}
function startWalk(enter){
 if(enter){
  if(view.pitch<.42){view.pitch=.66;view.r=142;view.yaw=.24;orbit()}
  camFrom=camera.position.clone();camRot=camera.quaternion.clone()
 }
 setMode('walk');enterT=enter?0:1;walkS=offset=look=pitch=0;foot=at(0);updateGuide()
}
function updateGuide(){
 $('#assist').innerHTML=icon('route')+(guide?'辅助开':'辅助关');$('#assist').style.color=guide?'#ffce80':''
}
function toggleGuide(){
 let a=pathAngle(walkS);
 if(guide){look+=a}else{offset=0;look=0;foot=at(walkS)}
 guide=!guide;updateGuide()
}
function collides(x,z,y){
 for(let q of plots){
  if(q.y>y+1.74||q.y+q.height<y)continue;
  let a=x-q.x,b=z-q.z,u=a*cos(q.a)+b*sin(q.a),v=b*cos(q.a)-a*sin(q.a);
  if(abs(u)<q.w/2+.23&&abs(v)<q.d/2+.23)return true
 }
 return false
}
function moveFree(dx,dz){
 let x=foot.x+dx,z=foot.z+dz,best=Infinity,candidate;
 for(let e of edges){
  let [d,s,y]=roadAt(x,z,e);
  if(d>1.42||abs(y-foot.y)>.46)continue;
  let score=d+.24*abs(y-foot.y);
  if(score<best){best=score;candidate={x,y,z,s}}
 }
 if(!candidate||collides(x,z,candidate.y))return false;
 foot=candidate;walkS=foot.s;return true
}
function walking(dt){
 enterT=min(1,enterT+dt/3.6);
 let k=(...q)=>q.some(code=>keys[code])?1:0;
 let f=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),r=k('KeyD')-k('KeyA'),speed=(k('ShiftLeft','ShiftRight')?6.3:3.1)*dt;
 look+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.64;
 pitch=clamp(pitch+(k('KeyE')-k('KeyQ'))*dt*1.38,-1.4,1.48);
 if(enterT===1){
  if(guide){
   walkS=clamp(walkS+f*speed,0,dist);offset=clamp(offset+r*speed,-1.08,1.08);
   let a=pathAngle(walkS);foot=at(walkS);foot.x+=cos(a)*offset;foot.z+=sin(a)*offset;
   if(f&&!dragging&&!k('ArrowLeft','ArrowRight'))look*=Math.exp(-dt*3.3)
  }else{
   let a=(sin(look)*f+cos(look)*r)*speed,b=(-cos(look)*f+sin(look)*r)*speed;
   if(!moveFree(a,b)){if(!moveFree(a,0))moveFree(0,b)}
  }
 }
 let angle=look+(guide?pathAngle(walkS):0),tilt=pitch+(guide?atan2(at(walkS+3).y-foot.y,3)*.7:0);
 camera.position.set(foot.x,foot.y+1.63+.029*sin(walkS*4),foot.z);
 camera.rotation.set(tilt,-angle,0,'YXZ');fov(69);
 if(enterT<1){
  let u=smooth(enterT),v=1-u,d=nodes[0],q=camera.quaternion.clone();
  camera.position.copy(camFrom).multiplyScalar(v**3).addScaledVector(new V(d.x,54,d.z+34),3*v*v*u).addScaledVector(new V(d.x,8,d.z+5),3*v*u*u).addScaledVector(new V(d.x,d.y+1.63,d.z),u**3);
  camera.quaternion.slerpQuaternions(camRot,q,smooth(enterT*1.27));fov(47+22*u)
 }
 $('#walkInfo').textContent=walkS>=dist-.6?'已抵达山顶茶铺　·　可原路返回':guide?'码头　 '+Math.round(walkS)+' / '+Math.round(dist)+' m　 茶铺　·　拖动环顾':'自由转向　·　WASD 移动，拖动看向四周'
}
