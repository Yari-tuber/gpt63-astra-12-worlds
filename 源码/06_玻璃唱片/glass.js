'use strict';
const glass=document.querySelector('#glass'),g=glass.getContext('2d');
let W,H,px,layout=[],needle,spin=0,view=0,tilt=0,depth=0,orbit=0;
const palette=[
 ['#06272c','#0d5a59','#1ec7b7','#86fff0','#e0fffa'],
 ['#351907','#93451c','#f99a32','#ffca68','#fff6dd'],
 ['#351020','#92273c','#ee4363','#ff9d98','#ffedf2'],
 ['#1c1640','#47338b','#836af6','#bbabff','#f4efff']
];
function resizeCanvas(c,dpr=2){
 let w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,dpr);
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 c.getContext('2d').setTransform(d,0,0,d,0,0);return [w,h,d]
}
function stops(grad,colors){
 colors.forEach((s,i)=>Array.isArray(s)?grad.addColorStop(...s):grad.addColorStop(i/(colors.length-1),s));return grad
}
function grad(x,y,X,Y,...s){return stops(g.createLinearGradient(x,y,X,Y),s)}
function radial(x,y,r,...s){return stops(g.createRadialGradient(x,y,0,x,y,r),s)}
function angle(a,...s){return stops(g.createConicGradient(a,0,0),s)}
function circ(r,c,x=0,y=0){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function ring(r,c,w=1,a=0,b=TAU,y=0){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,y,r,a,b);g.stroke()}
function line(x,y,X,Y,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function oval(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()}
const white='#ffffff',steel=['#24272d','#989fa7','#eff2f6','#ffffff','#babfc9','#81868b','#46484c','#16191d','#63676c','#e5e9f0','#6f7379'];
function cylinder(r,y,b,sc,colors=steel){
 g.fillStyle=grad(-r,0,r,0,...colors);
 g.beginPath();g.ellipse(0,y,r,r*sc,0,Math.PI,TAU);g.lineTo(r,b);g.ellipse(0,b,r,r*sc,0,0,Math.PI);g.fill();
 oval(0,y,r,r*sc,grad(-r,y,r,y,'#8d9096','#f5f7f8','#a9afb7'))
}
function spindle(scale){
 g.save();g.scale(1,1/scale);
 const s=scale,cap=-124*Math.sqrt(1-s*s);
 cylinder(54,-8,12,s);cylinder(46,cap,-6,s);
 for(let y=cap+9;y<cap+21;y+=5)oval(0,y,46,46*s,'#1b1a1a50'),cylinder(46,y+2,y+4,s);
 oval(0,cap,45,45*s,grad(-42,cap-12,40,cap+12,'#fff','#b8bec4','#eef2f6','#a5aeb4'));
 oval(0,cap,35,35*s,'#ffffff44');oval(0,cap,13,13*s,'#565960');oval(0,cap+2,10,10*s,'#292d32');
 g.restore()
}
function hub(s,a){
 g.save();g.scale(1,1/s);
 cylinder(248,-4,15,s,['#161820','#8c929a','#e1e1dd','#44464c','#060a0e','#44474c','#191f26','#b7babd','#373d42']);
 g.scale(1,s);g.translate(0,-5/s);
 circ(247,angle(.6,'#6e7880','#fff','#78828d','#3b4045','#fff','#9fa3a8','#494e51','#edefef','#6e7880'));
 circ(233,'#171d22');ring(222,'#71787b',2);
 for(let j=0;j<72;j++)ring(215,j%6?'#d7d7d7':'#fff',j%6?5:12,j*TAU/72+a,j*TAU/72+a+.008);
 circ(194,angle(-.4,'#252b30','#989a9b','#f6f7f4','#636871','#1e2326','#5f646a','#f3f2ed','#92969c','#252b30'));
 for(let r=80;r<194;r+=6)ring(r,'#16192044',1.5);
 ring(187,'#ffffffab',3);ring(158,'#2f383c',5);ring(153,'#fff',2);
 circ(124,'#101416');ring(118,'#eeeeee',3);
 circ(101,angle(.8,...steel));circ(80,'#171b1d');ring(76,'#818788',5);
 g.restore()
}
function shimmer(x,y,sz,c){
 g.save();g.translate(x,y);g.scale(sz,sz);
 circ(1,radial(0,0,1,'#ffffffed',c+'45',c+'00'));g.scale(1,.052);circ(1.5,radial(0,0,1.5,'#fff','#ffffff00'));g.restore()
}
function side(t,c){
 const [d,m,h,l,w]=c;
 // Polished cylindrical cut edge. Two separated specular bands give the glass its thickness.
 for(let j=0;j<2;j++){
  g.fillStyle=j?grad(0,0,0,1000+t,d+'66',m+'22',h+'44'):grad(-1000,0,1000,0,
    [0,d],[.009,l],[.017,w],[.029,h],[.055,m],[.079,d],[.12,h],[.16,l],[.167,w],[.18,l],[.21,m],[.3,d],[.38,m],[.48,d],[.59,m],[.65,h],[.66,l],[.72,m],[.81,d],[.9,m],[.957,h],[.967,w],[.98,m],[.998,d],[1,l]);
  g.beginPath();g.arc(0,t,1000,0,Math.PI);g.arc(0,0,1000,Math.PI,0,true);g.fill()
 }
 ring(998,d+'ea',6,0,Math.PI,t);
 ring(996,grad(-990,0,990,0,w,h,w,h,l,w,m,l,w),5,0,Math.PI,t-7);
 ring(998,'#ffffff66',2,0,Math.PI,t*.56);
 ring(999,'#00061694',4,0,Math.PI,t*.25)
}
function backWave(i,p,c,amount,t){
 // Draw the actual synthesized waveform on the lower face before laying down the glass.
 g.save();g.translate(0,t*.8);g.rotate(p.a);
 g.globalAlpha*=amount;g.lineJoin='round';
 g.beginPath();
 for(let k=0;k<=1600;k++){
  let u=k/1600*p.notes.length,j=Math.floor(u),note=p.notes[j%p.notes.length];
  let v=note<0?0:instrument(i,note).a[Math.floor((u-j)*sr*(i===0?.07:i===1?.021:.012))];
  let r=610+clamp(v*(i===0?750:1660),-210,210),a=k*TAU/1600;
  if(k)g.lineTo(Math.cos(a)*r,Math.sin(a)*r);else g.moveTo(r,0)
 }
 g.strokeStyle=c[2]+'90';g.lineWidth=16;g.stroke();
 g.strokeStyle='#ffffff';g.lineWidth=4;g.stroke();g.restore()
}
function surface(c,i,phase){
 const [d,m,h,l,w]=c;
 circ(999,grad(-532,-915,483,960,d+'b2',m+'93',d+'c9',d+'ae',m+'75'));
 circ(992,radial(0,0,994,[0,d+'ed'],[.27,d+'8f'],[.53,m+'29'],[.84,h+'12'],[.94,l+'29'],[.992,l+'a1'],[1,w]));
 circ(988,angle(.023*Math.sin(phase)+.018*i,
 [0,'#07181d44'],[.058,'#0d0a1022'],[.086,'#15162155'],[.13,'#ffffff1c'],[.143,'#ffffff04'],[.18,h+'2a'],[.245,d+'70'],[.28,m+'30'],[.325,w+'52'],[.344,w+'ac'],[.351,w+'47'],[.36,w+'68'],[.412,h+'12'],[.44,d+'49'],[.493,h+'42'],[.548,w+'c0'],[.557,w+'55'],[.58,w+'1a'],[.644,w+'06'],[.703,d+'48'],[.765,d+'04'],[.782,w+'42'],[.803,w+'13'],[.81,d+'33'],[.88,h+'29'],[.918,w+'71'],[.943,w+'19'],[1,'#07181d44']));
 const gl=angle(.45,w+'89',h+'64',w+'b3',l+'62',d+'a1',w+'be',l+'46',w+'86',w+'89');
 for(let j=0;j<100;j++){
  let r=268+j*6.74;
  ring(r,j%3?'#08111b42':gl,j%5?1.35:2.6)
 }
 for(let j=0;j<8;j++)ring(337+j*73,w+'65',1.9);
 ring(988,w+'c4',4);ring(970,d+'bb',9);ring(963,l,3);ring(940,w+'87',2);
 ring(997,grad(-1000,0,1000,0,w,d,w,h,w,l,m,w,l),6);
 ring(998,'#fff',2.8,Math.PI*.96,Math.PI*1.7);
 ring(982,'#ffffffc0',4,.32,.95);
 ring(977,w,5,1.86,2.69);
 ring(955,w,4,3.25,4.02);
}
function scoreRings(i,notes,a,c,edit,activeIndex){
 g.save();g.rotate(a);
 const count=notes.length,delta=TAU/count;
 for(let j=0;j<count;j++){
  const n=notes[j],ang=j*delta;
  const active=activeIndex===j;
  let start=ang-delta*.47,end=ang+delta*.47;
  if(edit){
   line(285*Math.cos(start),285*Math.sin(start),920*Math.cos(start),920*Math.sin(start),'#ffffff63',2);
   if(active)ring(600,c[2]+'32',640,start,end);
   for(let z=0;z<7;z++)circ(6,'#ffffff80',Math.cos(ang)*(351+z*73),Math.sin(ang)*(351+z*73))
  }
  if(n<0)continue;
  let r=351+n*73;
  ring(r,c[2]+'39',edit?61:35,start+.03,end-.04);
  ring(r,c[3]+(edit?'ff':'cb'),edit?29:11,start+.04,end-.05);
  ring(r+3,c[4],edit?9:4,start+.05,end-.06);
  for(let k=0;k<9;k++){
   let q=ang+delta*(k-4)*.077;
   ring(r+10*Math.cos(k*3+j)+18,c[4]+'ac',4,q,q+.012)
  }
 }
 g.beginPath();
 for(let k=0;k<480;k++){
  let t=k*TAU/480,step=mod(Math.round(k*count/480),count);
  let p=notes[step],f=mod(k*count/480+.5,1);
  let burst=Math.exp(-Math.abs(f-.48)*6)+.45*Math.exp(-Math.abs(f-.16)*12);
  let amp=p<0?2:(13+burst*124)*(.22+.78*Math.pow(Math.sin(k*431.761+i*148.32),4));
  let r=865+Math.sin(t*13)*8;
  let u=Math.cos(t),v=Math.sin(t);
  g.moveTo((r-amp*.64)*u,(r-amp*.64)*v);g.lineTo((r+amp*.36)*u,(r+amp*.36)*v)
 }
 g.strokeStyle=c[3];g.lineWidth=4.5;g.stroke();
 for(let j=0;j<160;j++){
  let t=j*TAU/160;
  ring(927,j%5?'#ffffff99':white,j%5?10:21,t,t+.0038)
 }
 g.restore()
}
function stylus(x,y,r,pressure,c){
 g.save();g.translate(x,y);g.scale(r/1000,r/1000);
 let alpha=-.84;
 g.rotate(alpha);
 let length=646;
 let bright=grad(0,-31,0,31,'#41454e','#bcc4c9','#fff','#d5d8d9','#7c858d','#30363a','#12161d','#495059','#b2bac1');
 let dark=grad(0,-33,0,33,'#101419','#6f7b80','#353e44','#161c21','#111419','#030608','#565e63');
 let brass=grad(0,-29,0,29,'#9f651e','#ffe7aa','#fffbdf','#d7a560','#623409','#c58d51');
 g.save();g.translate(-37,39);g.scale(1,.64);oval(230,0,345,59,radial(211,0,312,'#00000066','#00000000'));g.restore();
 function barrel(x1,x2,w,col,w1=w){
  g.fillStyle=col;g.beginPath();g.moveTo(x1,-w1);g.lineTo(x2,-w);g.ellipse(x2,0,w*.29,w,0,-Math.PI/2,Math.PI/2);g.lineTo(x1,w1);g.ellipse(x1,0,w1*.29,w1,0,Math.PI/2,Math.PI*1.5);g.fill()
 }
 barrel(0,57,8,bright,2);barrel(37,160,29,bright,9);barrel(139,168,30,brass);barrel(165,335,33,dark);
 for(let k=175;k<331;k+=7)barrel(k,k+3,33,'#b5bdc032');
 barrel(333,349,33,bright);barrel(349,361,32,brass);barrel(360,length,32,bright);
 barrel(571,615,33,dark);barrel(615,635,33,brass);barrel(635,649,32,bright);oval(649,0,10,31,'#32363a');
 line(373,-15,560,-15,'#ffffffaa',3);line(56,-6,142,-16,'#fff',3);
 shimmer(0,0,pressure?100:69,c);circ(7,'#fff');
 g.restore()
}
function drawScene(b){
 if(!W||!H)return;
 g.setTransform(px,0,0,px,0,0);g.clearRect(0,0,W,H);
 const top=tilt,z=depth,cz=Math.max(0,Math.min(1,z)),ratio=H/W;
 const s=.405+.588*top-.046*cz;
 const Pad=clean?0:Math.min(97,H*.14);
 const R=Math.min(W*(clean?.417:.386),(H-Pad)/1.86);
 let r=R*(1-(clean?.36:.31)*top)*(1+cz*.42);
 const cx=W*(clean?.5:.517),cy=H*(clean?.507:.515);
 let gap=R*(.294*(1-top)+.4*cz);
 let alpha=orbit+.15;
 const phase=spin+b/4*TAU;
 const sep=top*r*.387;
 layout=P.tracks.map((tr,i)=>{
  let a=orbit+i*Math.PI/2+phase*.26;
  let front=Math.max(0,z-1-i);
  let zoom=1+front*.95;
  return {x:cx+Math.cos(a)*sep,y:cy+(i-1.5)*gap+Math.sin(a)*sep+cz*gap*(1.5-Math.max(0,z-1))+front*R*.22,
   r:r*zoom,s,t:[.045,.027,.056,.036][i]*r*zoom*(1-.84*top),opacity:clamp(1-front*1.03,0,1)*(i<selected?(film?1-.94*lift:stroke?.083:1):1),
   a:stroke&&stroke.i===i?stroke.a:alpha+.586-TAU*b/tr.beats,notes:visibleCells(i,b),i}
 });
 // Soft spectral caustics on the work surface.
 g.save();g.translate(cx,Math.min(H*.957,cy+R*(.852-.2*top)));g.scale(R,R*.146);
 oval(.05,0,1.16,1.24,radial(.05,0,1.16,'#25334b66','#45406c34','#63769900'));
 oval(.11,-.15,.87,.81,radial(.11,-.15,.87,'#302c557d','#65539928','#7756e600'));
 g.restore();
 for(let i=3;i>=0;i--){
  let p=layout[i];if(!p.opacity)continue;
  const c=palette[i],unit=p.r/1000;
  g.save();g.globalAlpha=p.opacity;g.translate(p.x,p.y);g.scale(unit,unit);
  if(top<=.45&&i<3){
   let below=layout[i+1];cylinder(45,0,(below.y-p.y)/unit+3,s);
  }else if(top<=.45)cylinder(48,0,122,s);
  g.scale(1,s);
  const edit=!!stroke&&stroke.i===i;
  const t=p.t/unit/s;
  side(t,c);
  if(cz>.01)backWave(i,p,c,cz,t);
  g.save();g.globalAlpha*=1-.28*cz;surface(c,i,phase);g.restore();
  if(cz>.01)backWave(i,p,c,cz*.65,t);
  scoreRings(i,p.notes,p.a,c,edit,Math.floor(mod(b,P.tracks[i].beats)*2));
  if(i===selected){
   ring(1001,c[4],4,1.28,2.47);
   ring(989,c[3],4,3.1,4.85)
  }
  if(top<.45||i===0){
   if(i===0){g.translate((cx-p.x)/unit,(cy-1.5*gap-p.y)/(unit*s))}
   hub(s,p.a);
   if(i===0||z>=i+1)spindle(s)
  }
  if(i===0)g.translate((p.x-cx)/unit,(p.y-cy+1.5*gap)/(unit*s));
  shimmer(-818,568+t*.85,79,c[3]);shimmer(932,352,44,c[3]);
  g.restore();
 }
 let tr=P.tracks[selected],p=layout[selected],c=palette[selected],ang=.736+orbit;

 let radius=.746;
 if(playing||film){
  let q=mod(b*2,p.notes.length),start=Math.floor(q),u=q-start;
  let at=j=>p.notes[j]<0?.746:.351+.073*p.notes[j];
  let f=clamp((u-.64)/.36,0,1);
  radius=at(start)+(at((start+1)%p.notes.length)-at(start))*f*f*(3-2*f)
 }
 if(stroke?.rel){stroke.x=p.x+stroke.rel[0]*p.r;stroke.y=p.y+stroke.rel[1]*p.r*s}
 needle=stroke?{x:stroke.x,y:stroke.y}:{x:p.x+p.r*radius*Math.cos(ang),y:p.y+p.r*s*radius*Math.sin(ang)};
 if(p.opacity>.45)stylus(needle.x,needle.y,Math.min(p.r,W*.414),!!stroke,c[3]);
 drawTags();
 // Include the studio backdrop in Canvas snapshots and captureStream, too.
 g.save();g.globalCompositeOperation='destination-over';
 g.scale(W,H);
 g.fillStyle=radial(.34,.33,.96,'#ffffff','#f4f6f7','#e6e9ed');g.fillRect(0,0,1,1);g.restore();
}
function drawTags(){
 if(clean)return;
 const box=document.querySelector('#tags');
 box.style.display=tilt>.22||depth>.15||W<500||stroke?'none':'';
 if(box.style.display==='none')return;
 layout.forEach((p,i)=>{
  let el=box.children[i],x=p.x-p.r*.926,y=p.y+p.r*p.s*.38+p.t*.7,x0=Math.max(13,W*.046),y0=y-20;
  el.style.left=x0+'px';el.style.top=y0+'px';
  g.beginPath();g.moveTo(x0+47,y0);g.lineTo(Math.max(x0+52,x-26),y0);g.lineTo(x,y);g.strokeStyle='#464e586e';g.lineWidth=.85;g.stroke();
  circ(2.3,'white',x,y)
 })
}
