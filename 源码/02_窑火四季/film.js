'use strict';
const get=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({canvas:get('film'),antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
const ramp=(a,b,x)=>ease((x-a)/(b-a));
// Shape-preserving cubic Hermite curves. All channels are absolute functions of time.
function track(keys){
 const slopes=keys.slice(1).map(([x,y],i)=>(y-keys[i][1])/(x-keys[i][0]));
 const tang=keys.map((_,i)=>{let a=slopes[i-1],b=slopes[i];return a*b>0?2*a*b/(a+b):0});
 return t=>{
 let k=keys.findIndex(q=>q[0]>t)-1;if(k===-2)return keys.at(-1)[1];if(k===-1)return keys[0][1];
 let [a,b]=keys[k],[x,y]=keys[k+1],d=x-a,z=(t-a)/d;
 return b+(y-b)*ease(z)+z*(z-1)*d*((z-1)*tang[k]+z*tang[k+1])
 }
}
const rotation=track([[0,0],[5,0],[9,15],[11.85,30],[14.4,50],[17.95,79],[21,102],[24,120],[27,130],[28.6,132],[32,155],[35,164]]);
const orbit=track([[0,-4],[4,.4],[6,1],[9,0],[11.85,30],[14.4,70],[17.95,161],[21,258],[24,360],[26.7,363],[28,361],[31.82,349],[35,335]]);
// radius, camera height, subject height, radial look offset, field of view
const keys=[
 [0,3.24,2.91,2.85,1.66,31],[2.3,3.42,2.62,2.52,1.66,32],
 [5.63,3.445,2.54,2.48,1.63,31],[6.51,4.13,2.61,2.51,1.57,33],
 [9.04,11.29,3.79,2.77,0,34],[9.54,11.18,3.93,2.83,0,34],
 [11.2,4.53,2.76,2.368,1.58,37],[11.86,3.86,2.35,2.309,1.73,35],
 [12.48,4.18,2.15,2.331,1.65,35],[14.2,5.4,2.66,2.554,1.41,35],
 [15.96,9.84,4.63,2.86,0,35],[17.95,5.48,3.44,2.708,1.32,35],
 [19.43,10.92,2.06,2.74,0,34],[21.08,4.82,2.57,2.6,1.45,34],
 [22.1,5.59,3.53,2.82,1.14,34],[23.98,8.39,6.84,3.47,.1,36],
 [25.35,3.16,8.23,5.12,-.04,41],[26.37,.72,6.91,5.03,-.48,45],
 [27.56,.19,5.574,4.965,-.62,50],[28.46,.17,5.489,4.962,-.64,49],
 [29.48,.886,7.25,5.09,-.34,44],[30.5,5.34,7.98,4.17,0,39],
 [31.54,12.91,4.56,2.57,0,34],[32.42,12.7,4.12,2.58,0,34],
 [33.48,4.83,3.01,2.76,1.36,33],[34.19,1.986,2.67,2.65,1.70,32],
 [35,1.847,2.645,2.632,1.714,30]];
const lens=[1,2,3,4,5].map(i=>track(keys.map(q=>[q[0],q[i]])));
const walk=track([[0,-452],[1.5,-306],[5.15,184],[7.1,454],[9,805],[10.95,1081],[11.85,1365],[12.68,1656],[14.4,2731],[17.95,5461],[21,8192],[24,10922],[28,11054],[32,11211],[35,11311]]);
const seasonCurve=track([[0,0],[10.55,0],[12.97,1],[14.5,1],[16.46,2],[19.14,2],[20.67,3],[35,3]]);
let t=0,direction=1,request=0,playing=false,lastTime=0,angleOffset=0,seasonOverride=null,shot=0,coated=true,ready=false;
const clean=new URLSearchParams(location.search).get('clean')==='1';
function frame(){
 const rot=rotation(t),season=seasonOverride??seasonCurve(t),x=walk(t);
 let offset=(x+8192/6)%(8192/3)-8192/6;
 let ground=140*(Math.min(480,Math.abs(offset))/480)**2;
 ground-=12*ramp(455,596,Math.abs(offset));
 const first=shot===0;
 set('tm',t);set('season',season);set('phase',x/8192);set('foot',ground-1);
 set('glaze',coated?1:0);set('opening',first?1-ramp(5.6,8.36,t):0);
 set('mist',first?.99*(1-ramp(.03,4.22,t)):0);
 set('streak',first?-1.5+3.35*clamp((t-4.02)/1.74,0,1):9);
 set('closeup',first?ramp(33.82,34.42,t):0);
 set('moon',shot===3?1:ramp(25.63,27.41,t)*(1-ramp(28.28,29.77,t)));
 set('heat',.982+.057*Math.sin(t*14)+.046*Math.cos(t*19.1));
 set('roomLight',shot===2?1:ramp(27.67,31.76,t));
 vase.rotation.y=(angleOffset-rot)*rad;
 pilgrim.draw((t<11.48?x:walk(11.48)+Math.max(0,t-12.26)*175)/78,5*Math.sin(13*t));man.needsUpdate=true;
 let [r,h,ay,ar,fov]=lens.map(fn=>fn(t)),a=orbit(t);
 if(shot===1){a=-rot;r=3.94;h=2.412;ay=2.4;ar=1.71;fov=33}
 if(shot===2){a=22-rot;r=6.57;h=3.67;ay=3.504;ar=1.07;fov=35}
 if(shot===3){a=130-rot;r=.71;h=8.08;ay=5.4;ar=-.115;fov=49}
 const dx=Math.sin(a*rad),dz=Math.cos(a*rad);
 camera.position.set(r*dx,h,r*dz);camera.lookAt(dx*ar,ay,dz*ar);
 camera.fov=fov;camera.updateProjectionMatrix();
 expose(renderer,r);
 if(!clean)syncUI();
}
function fit(){
 let w=Math.min(innerWidth,innerHeight*16/9),h=w*9/16;
 let size=Math.round(Math.min(1920,w*Math.min(2,devicePixelRatio))/16)*16;
 get('stage').style.width=w+'px';get('stage').style.height=h+'px';
 renderer.setSize(size,size*9/16,false);uniforms.res.value.set(size,size*9/16);
 if(ready)frame()
}
function seek(s){cancelAnimationFrame(request);playing=false;t=clamp(Number(s)||0,0,35);frame();return t}
function play(){
 if(playing){seek(t);return}
 if(t>=35&&direction>0)t=0;
 if(t<=0&&direction<0)t=35;
 playing=true;lastTime=null;request=requestAnimationFrame(loop)
}
function loop(now){
 if(!playing)return;
 if(lastTime===null)lastTime=now;
 t=clamp(t+direction*Math.max(0,now-lastTime)*.001,0,35);lastTime=now;
 if((direction===1&&t>=35)||(direction===-1&&t<=0))playing=false;
 frame();if(playing)request=requestAnimationFrame(loop)
}
window.seekFilm=seek;
window.setDirector=function(o={}){
 if('camera' in o)shot=clamp(o.camera|0,0,3);
 if('angle' in o)angleOffset=clamp(+o.angle||0,-180,180);
 if('season' in o)seasonOverride=o.season==null?null:clamp(+o.season||0,0,3);
 if('glaze' in o)coated=!!o.glaze;
 return seek(o.time??t)
};
window.addEventListener('resize',fit);
