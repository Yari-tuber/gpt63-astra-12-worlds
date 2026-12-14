'use strict';
const detourDuration=34;
let priorClosure=false;
function syncClosure(){
 $('#detourTools').hidden=!spur.length;
 $('#closure').setAttribute('aria-pressed',String(bridgeClosed));
 $('#closureState').textContent=bridgeClosed?'已封 · 回岚梯':'通行 · 风雨桥';
 if(gates&&gates.visible!==bridgeClosed){
  gates.visible=bridgeClosed;renderer.shadowMap.needsUpdate=true
 }
 const meters=Math.round(traceRoute().length);
 if(window.loadStats)window.loadStats.meters=meters;
 if($('#stats').textContent)$('#stats').textContent=$('#stats').textContent.replace(/山路 \d+ m/,'山路 '+meters+' m')
}
function setBridgeClosed(closed){
 if(!spur.length||!['walk','orbit'].includes(mode))return false;
 if(bridgeClosed===!!closed)return true;
 const current=mode==='walk'?roads[foot.edge]:null;
 if(current?.type==='bridge'&&closed){
  toast('人还在桥面，请先走到任一端的梯道再封桥。');return false
 }
 const t=current?walkS-itinerary.legs.find(e=>e.id===current.id).s:0;
 routeState(closed);
 if(current){
  itinerary=pathThrough(current.id);
  walkS=itinerary.legs.find(e=>e.id===current.id).s+t;
  foot.s=walkS
 }
 syncClosure();dirty=true;return true
}
window.setBridgeClosed=setBridgeClosed;

function reviewFrame(t){
 // Each cut changes only the viewpoint. The uphill distance is continuous.
 const closed=t>=4.6;
 if(bridgeClosed!==closed){routeState(closed);syncClosure()}
 bridgeInk.visible=!closed;
 routeInk.visible=t<4.6||t>=11.4&&t<17.8;
 hero.visible=false;
 const end=itinerary.length,join=itinerary.legs.find(e=>e.id===5).s;
 const cues=[[0,0],[4.6,9],[7.4,9],[11.4,22.8],[17.8,50],[21,join],[31,end-4.4],[34,end]];
 const i=t===detourDuration?cues.length-1:cues.findIndex(c=>c[0]>t),[a,x]=cues[i-1],[b,y]=cues[i];
 const u=sat((t-a)/(b-a)),s=mix(x,y,i===7?smooth(u):u);
 const point=(d,r=.72)=>easedPoint(d,r,itinerary.point);
 let eye,aim,title,caption;
 if(t<4.6){
  fov(48);poseWalker(s,1);
  eye=new V(-20+6*u,51-6*u,38-5*u);aim=new V(-19,7,21);
  title='桥与梯';caption='金线经风雨桥　·　青线走回岚梯'
 }else if(t<7.4){
  fov(64);
  eye=new V(bridge.c+.84-u*.35,bridge.y+1.63,bridge.b+.94-u*1.44);
  aim=new V(bridge.c-3,bridge.y+1.06,bridge.b);
  title='今晚临时封桥';caption='桥面两端止步　·　桥下照常通行'
 }else if(t<11.4){
  fov(77);eye=point(s);eye.y+=1.63;
  aim=point(s+3.8);aim.y+=1.68+14*smooth((s-9)/3.3)*smooth((17.7-s)/4.2);
  title='穿过桥底';caption='过水车，抬头看廊桥底板'
 }else if(t<17.8){
  fov(53);poseWalker(s,1);
  const p=point(s,2.1);
  aim=new V(mix(-16,p.x,.6),p.y,mix(16,p.z,.57));
  eye=aim.clone().add(new V(-3+5*u,18,7));
  title='岔口直行';caption='左转通向旧桥　·　沿青石梯折返'
 }else if(t<21){
  fov(68);poseWalker(s,1);
  const turn=itinerary.legs.find(e=>e.id===10).s;
  const follow=smooth((s-turn)/5);
  eye=point(s-3.35,1.7);eye.y+=2.5;
  eye.lerp(new V(-16.1,13.2,24.8),1-follow);
  aim=point(s+.5,2);aim.y+=1.04;
  title='绕上东坡';caption='沿梯登高　·　在塔旁接回山路'
 }else if(t<31){
  fov(66);poseWalker(s,1);
  eye=point(s-3.5,2.35);eye.y+=2.44;
  aim=point(s+1.5,2.7);aim.y+=1.22;
  const bend=itinerary.legs.at(-1).s;
  aim.lerp(point(s).add(new V(0,1,0)),smooth(1-abs(s-bend)/5)*.88);
  title='灯市上山';caption='沿灯笼向山顶茶铺走'
 }else{
  fov(64-u*11);eye=point(s,.12);eye.y+=1.6;
  aim=new V(site.x,site.y+1.4,site.z);
  const e=edges.at(-1);aim.x+=e.dx*2.4;aim.z+=e.dz*2.4;
  title='抵达茶铺';caption='烟岚渡　·　回岚梯线 '+end.toFixed(1)+' m'
 }
 camera.position.copy(eye);camera.lookAt(aim);
 $('#shot').textContent=title;$('#caption').textContent=caption;
 return s
}
function showDetour(t){
 filmT=clamp(t,0,detourDuration);
 const s=reviewFrame(filmT);
 draw(filmT,true);
 $('#time').value=filmT;$('#counter').textContent=fmt(filmT)+' / 00:34';
 return s
}
function seekDetour(t){
 if(mode==='edit')closeEditor(false);
 if(!spur.length)throw Error('绕行审阅仅适用于烟岚渡 · 种子 2718');
 if(mode!=='detour'){priorClosure=bridgeClosed;setMode('detour');itinerary=traceRoute()}
 playing=false;pauseIcon();showDetour(Number(t)||0);return filmT
}
function startDetour(){seekDetour(0);playing=true;pauseIcon()}
window.seekDetour=seekDetour;window.detourDuration=detourDuration;
