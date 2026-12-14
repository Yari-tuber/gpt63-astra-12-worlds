'use strict';
const TAU=2*Math.PI,{sin,cos,abs,sqrt,min,max,floor,hypot,atan2}=Math;
const {smooth,clamp,rng,agents,hero,sample,feet,along,street}=Motion;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function rgb(n){return typeof n=='number'?[n>>16,(n>>8)&255,n&255].map(v=>v/255):n}
const tint=(c,t)=>mul(rgb(c),t);
class Mesh{
 constructor(){this.v=[];this.ind=[];this.part=0}
 point(p,n,c,m,u=0,v=0){let id=this.v.length/13;this.v.push(...p,...n,...rgb(c),m,this.part,u,v);return id}
 tri(a,b,c,col,m=0){
 let n=unit(cross(sub(b,a),sub(c,a))),i=this.point(a,n,col,m);this.point(b,n,col,m);this.point(c,n,col,m);this.ind.push(i,i+1,i+2)}
 quad(a,b,c,d,col,m=0){
 let n=unit(cross(sub(b,a),sub(c,a))),i=this.point(a,n,col,m);
 this.point(b,n,col,m);this.point(c,n,col,m);this.point(d,n,col,m);
 this.ind.push(i,i+1,i+2,i,i+2,i+3)}
 box(x,y,z,w,h,d,c,m=0,angle=0){
 const X=w*.5,Y=h*.5,Z=d*.5,co=cos(angle),si=sin(angle);
 let p=Array.from({length:8},(_,i)=>{let a=i&1?X:-X,b=i&2?Y:-Y,k=i&4?Z:-Z;return [x+a*co+k*si,y+b,z-a*si+k*co]});
 for(let [a,b,e,f] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]])this.quad(p[a],p[b],p[e],p[f],c,m)
 }
 tube(a,b,r,s,c,k=7,m=0,caps=true){
 let ax=unit(sub(b,a)),u=unit(cross(ax,abs(ax[1])<.95?[0,1,0]:[1,0,0])),v=cross(ax,u),d=(r-s)/(hypot(...sub(b,a))||1),base=this.v.length/13;
 for(let j=0;j<=k;j++){
 let t=TAU*j/k,w=add(mul(u,cos(t)),mul(v,sin(t))),n=unit(add(w,mul(ax,d)));
 let i=this.point(add(a,mul(w,r)),n,c,m);this.point(add(b,mul(w,s)),n,c,m);
 if(j)this.ind.push(i-2,i,i+1,i-2,i+1,i-1)}
 if(caps)for(let j=1;j<k-1;j++)this.ind.push(base,base+j*2+2,base+j*2,base+1,base+j*2+1,base+j*2+3)
 }
 ball(x,y,z,a,b,d,c,k=8,l=6,m=0){
 for(let i=0;i<=l;i++)for(let j=0;j<=k;j++){
 let t=TAU*j/k,s=TAU*(i/l-.5)/2,n=[cos(t)*cos(s),sin(s),sin(t)*cos(s)];
 let p=this.point([x+a*n[0],y+b*n[1],z+d*n[2]],n,c,m);
 if(i&&j)this.ind.push(p-k-2,p-1,p,p-k-2,p,p-k-1)}
 }
}
function character(close,far=false){
 let g=new Mesh(),k=close?16:6,skin=0xc78c6b,hair=0x251922,brass=0xc79753,shoe=0x201d27;
 // Separate thigh and shin pivots let the foot lift over the step.
 for(let s of [-1,1]){
 g.part=s<0?1:2;
 g.tube([.106*s,.82,0],[.106*s,.415,0],.098,.078,0x2b2937,k);
 g.part+=2;g.tube([.106*s,.44,0],[.106*s,.09,0],.08,.059,0x2b2937,k);
 g.box(.106*s,.074,-.048,.138,.13,.25,shoe);
 if(close)g.box(.106*s,.021,-.048,.143,.024,.254,0x12101b)
 }
 g.part=5;
 g.tube([0,.64,0],[0,1.11,0],.267,.184,0xffffff,k,5);
 g.tube([0,1.1,0],[0,1.395,0],.19,.233,0xffffff,k,5);
 g.tube([0,1.395,0],[0,1.48,0],.233,.116,0xffffff,k,5);
 g.tube([0,1.43,0],[0,1.6,0],.089,.081,skin,k);
 g.ball(0,1.62,-.035,.139,.175,.136,skin,k,close?10:4);
 g.ball(0,1.682,.009,.155,.152,.15,hair,k,close?11:4);
 g.tube([.18,1.375,0],[.31,1.11,-.055],.094,.073,0xffffff,k,5);
 g.tube([.31,1.11,-.055],[.181,1.3,-.226],.073,.061,0xffffff,k,5);
 g.ball(.173,1.324,-.238,.06,.075,.058,skin,k,4);
 g.part=6;g.tube([-.177,1.39,0],[-.301,.86,0],.098,.065,0xffffff,k,5);
 g.ball(-.3,.823,0,.059,.094,.061,skin,k,4);
 g.part=5;
 if(close){
 let random=rng(7564);
 for(let j=0;j<22;j++){
 let t=j/22*TAU;
 g.tube([.128*cos(t),1.674+.025*random(),.13*sin(t)],[.086*cos(t),1.477,.078*sin(t)+.031],.032,.014,tint(hair,.8+random()*.55),7)}
 g.ball(.01,1.62,.155,.106,.094,.088,0x21161a,14,10);
 g.tube([-.097,1.57,.184],[.146,1.701,.15],.005,.007,brass,7,4);
 g.ball(.15,1.704,.148,.019,.019,.019,0xf1d1a3);
 for(let j=0;j<4;j++)g.tube([0,1.407+j*.025,.008],[0,1.45+j*.024,.008],.17,.176,tint(0xb73f21,.82+j*.068),17);
 g.box(-.092,1.268,.203,.111,.384,.039,0xaf3720,0,.12);
 g.tube([-.205,1.42,.102],[.21,.87,.196],.022,.022,0x633326,8);
 g.box(.215,.877,.158,.20,.19,.122,0x763b26,0,.67);
 g.box(.226,.909,.185,.211,.111,.115,0x88442b,0,.67);
 g.box(.263,.884,.231,.037,.03,.014,brass,4,.67);
 }
 // The shaft and crown share an anchor at the right hand.
 g.part=7;
 g.tube([0,-1.13,0],[0,.04,0],.012,.009,0x4c4040,k,4);
 g.tube([0,-1.17,0],[0,-.975,0],.022,.022,0x63392b,k);
 g.tube([0,-.345,0],[0,-.275,0],.023,.022,brass,k,4);
 g.part=8;
 const sections=8,L=close?12:far?1:3,R=close?10:far?2:4;
 function panel(j,u,r){
 let a=(j+u)*TAU/sections,A=j*TAU/sections,B=(j+1)*TAU/sections;
 let x=(1-u)*sin(A)+u*sin(B),z=(1-u)*cos(A)+u*cos(B),q=.09*sin(Math.PI*u);
 let h=-r*(.152+.395*r)+q*r*(1-.42*r),s=r*(1+q*.41);
 return [s*x,h,s*z]
 }
 for(let j=0;j<sections;j++){
 for(let u=0;u<=L;u++)for(let v=0;v<=R;v++){
 let r=v/R,f=u/L,a=(j+f)*TAU/sections;
 let p=panel(j,f,r),n=unit([sin(a)*(.13+r*.815)-.235*cos(a)*cos(f*Math.PI),1,cos(a)*(.13+r*.815)+.235*sin(a)*cos(f*Math.PI)]);
 let i=g.point(p,n,tint(0xffffff,j%2?.969:1),close?7:6,f,r);
 if(u&&v)g.ind.push(i-R-2,i-1,i,i-R-2,i,i-R-1)
 }
 if(close){
 let prev=[0,-.02,0];
 for(let v=1;v<=R;v++){
 let p=panel(j,0,v/R);p[1]-=.016;
 g.tube(prev,p,.009,.007,0x482a20,7,4);
 if(v==5)g.tube([0,-.39,0],p,.005,.006,0x574138,7,4);
 prev=p
 }
 for(let s=0;s<L;s++)g.tube(panel(j,s/L,1),panel(j,(s+1)/L,1),.005,.005,0xffb24c,6);
 g.ball(...prev,.012,.027,.012,brass,8,6,4);
 }
 }
 g.tube([0,-.01,0],[0,.08,0],.047,.012,0x402b25,close?14:5,4);
 if(close){
 // Spiral white cloth splice and a loose, frayed end on the rear rib.
 for(let v=0;v<12;v++){
 let r=.535+.013*v,p=panel(0,0,r),b=panel(0,0,r+.016);
 p[1]-=.032;b[1]-=.032;let d=.029+.002*cos(v*4);
 g.tube(p,b,d,d*.97,v%3==0?0xb9b9af:0xfff9eb,12,8)
 }
 g.quad([-.014,-.305,.63],[.026,-.3,.636],[.085,-.422,.671],[.033,-.406,.668],0xfff8f1,8);
 g.quad([.033,-.406,.668],[.085,-.422,.671],[.073,-.51,.716],[.017,-.52,.71],0xf1eae5,8);
 }
 // A separate cheap instanced mesh handles distant shots.
 return g
}
function distant(){
 let g=new Mesh();g.part=5;
 g.tube([0,.06,0],[0,1.47,0],.148,.23,0xffffff,6,5);
 g.ball(0,1.61,0,.151,.2,.15,0x31232a,5,3);
 g.part=8;
 for(let j=0;j<8;j++)for(let v=0;v<3;v++)for(let u=0;u<=1;u++){
 let a=(j+u)*TAU/8,r=v*.5;
 let i=g.point([r*sin(a),-r*(.152+.395*r),r*cos(a)],unit([.75*r*sin(a),1,.75*r*cos(a)]),tint(0xffffff,j%2?.96:1),6,u,r);
 if(u&&v)g.ind.push(i-3,i-2,i,i-3,i,i-1)
 }
 g.tube([0,0,0],[0,.08,0],.054,.02,0x553627,4,4);return g
}
const lights=[];
function theatre(){
 const g=new Mesh(),stone=0x928780,cream=0xc7b399,ash=0x635d5c,trim=0xe0c8a3,iron=0x273038,gold=0xb68749,blue=0x224054;
 let random=rng(342);
 let box=(...p)=>g.box(...p),tube=(...p)=>g.tube(...p);
 for(let x=-72;x<72;x+=8)for(let z=-104;z<64;z+=8)
 g.quad([x,0,z],[x,0,z+8],[x+8,0,z+8],[x+8,0,z],0x667789,1);
 for(let j=0;j<54;j++){
 let z=17.2+.60*j,y=(j+1)*.155;
 box(0,y-.13,z,78,.26,.60,tint(0x877e78,.89+random()*.16),1);
 box(0,y-.032,z-.301,78,.044,.03,0xc3ae8f,2);
 }
 function lamp(x,y,z,h,s=1){
 tube([x,y,z],[x,y+h,z],.073*s,.039*s,iron,7,4);
 tube([x,y,z],[x,y+.36*s,z],.17*s,.114*s,iron,8,4);
 y+=h;
 tube([x,y-.116*s,z],[x,y,z],.071*s,.236*s,gold,6,4);
 tube([x,y,z],[x,y+.53*s,z],.172*s,.239*s,0xffc064,6,3);
 tube([x,y+.53*s,z],[x,y+.73*s,z],.316*s,.056*s,iron,6,4);
 tube([x,y+.72*s,z],[x,y+.86*s,z],.064*s,.012*s,gold,6,4);
 lights.push([x,y+.24*s,z,s])
 }
 function block(x,y,z,w,h,d,c,m=2){box(x,y+h/2,z,w,h,d,c,m)}
 function arch(x,z,r,h,deep,cap){
 let P=(a,R,D)=>[x+cos(a)*R,h+sin(a)*R,z+D];
 for(let j=0;j<28;j++){
 let a=j*TAU/56,b=(j+1)*TAU/56,col=tint(cream,.81+.22*random());
 g.quad(P(a,r,-deep),P(b,r,-deep),P(b,r,deep),P(a,r,deep),ash,2);
 for(let sign of [-1,1]){
 let d=sign*deep,A=P(a,r,d),B=P(b,r,d);
 g.quad(A,B,[B[0],cap,B[2]],[A[0],cap,A[2]],tint(stone,.88+random()*.17),2);
 d+=sign*.058;let w=r+(j===13||j===14?.74:.47);
 g.quad(P(a+.002,r,d),P(b-.002,r,d),P(b-.002,w,d),P(a+.002,w,d),col,2);
 g.quad(P(a,r+.47,d),P(b,r+.47,d),P(b,r+.55,d),P(a,r+.55,d),trim,2);
 }}
 }
 for(let i=-3;i<=2;i++){
 let x=11.25*(i+.5),z=15.8;
 block(x,0,z,1.39,11.38,2.15,stone);
 for(let s of [-1,1]){
 let u=z+s*1.01;
 tube([x,.42,u],[x,5.62,u],.598,.484,cream,14,2);
 for(let j=0;j<11;j++)tube([x,.62+j*.444,u],[x,.65+j*.444,u],.6-j*.011,.6-j*.011,stone,14,2);
 block(x,0,u,1.78,.58,1.39,cream);
 block(x,5.42,u,1.35,.25,1.21,trim);
 block(x,5.66,u,1.74,.23,1.35,cream);
 block(x,6,u,1.08,4.49,.29,ash);
 block(x,6.23,u+s*.16,.876,4.15,.054,blue);
 block(x,6.4,u+s*.194,.04,3.73,.018,gold,4);
 }
 block(x,10.9,z,1.83,1.68,2.42,stone);
 block(x,12.53,z,2.02,.192,2.6,cream);
 lamp(x,12.72,z,.66,1.64);
 for(let j=1;j<53;j+=4){
 let zz=17.2+.6*j,y=(j+1)*.155;
 block(x,y-.65,zz,.93,1.32,2.41,stone);
 block(x,y+.67,zz,1.054,.125,2.41,cream);
 block(x,y+.79,zz,.91,.043,2.41,gold,4);
 if(j%12===1)lamp(x,y+.83,zz,2.42,1.04)
 }
 }
 for(let i=-2;i<=2;i++){
 let x=11.25*i;
 arch(x,15.8,4.94,5.89,1,11.34);
 block(x,10.99,15.8,11.3,.25,2.52,cream);
 block(x,11.24,15.8,11.3,.16,2.28,ash);
 block(x,11.4,15.8,11.32,.14,2.68,trim);
 for(let j=-10;j<=10;j++){
 let X=x+j*.46;
 tube([X,11.5,15.8],[X,12.22,15.8],.13,.071,stone,7,2);
 }
 block(x,12.18,15.8,11.32,.168,.58,cream);
 for(let j=-5;j<=5;j++)block(x+j*.84,10.83,16.91,.23,.17,.35,cream);
 }
 // Upper colonnade of the open amphitheatre.
 for(let j=-10;j<=10;j++){
 let x=j*4.4,z=51-.004*x*x;
 tube([x,7,z],[x,15,z],.56,.43,cream,9,2);
 block(x,14.85,z,1.41,.48,1.36,trim);block(x,15.33,z,4.7,1.21,1.58,stone)
 }
 for(let sign of [-1,1]){
 let x=sign*30;
 block(x,0,0,1,.61,31,ash);block(x,.61,0,1.18,.145,31,cream);
 for(let j=-2;j<=2;j++)lamp(x,.76,j*6.3,3.4,1.24)
 }
 return g
}
function district(){
 let g=new Mesh(),random=rng(100223);
 const colors=[0x997867,0x9c9285,0xdfb184,0xbd8164,0xb5a08c,0x8c837e],roof=0x334251,trim=0xccc1aa;
 function block(...p){g.box(...p)}
 for(let j=-3;j<=3;j++){
 for(let l=0;l<6;l++){
 let z=-20.5-l*10.2,x=j*(10.55+(-z-15)*.125),w=2.75+l*1.1,h=7+floor(random()*3)*2.05-abs(j)*.63,d=9.8,wall=colors[floor(random()*6)],r=Math.atan(-j*.125);
 function box(a,b,c,W,H,D,C,m=2){block(x+a*cos(r)+c*sin(r),b,z-a*sin(r)+c*cos(r),W,H,D,C,m,r)}
 box(0,h/2,0,w,h,d,wall);
 for(let y=3.5;y<h;y+=3.15)box(0,y,0,w+.29,.16,d+.36,trim);
 box(0,h,0,w+.53,.37,d+.54,trim);
 box(0,h+.19,0,w+.69,.17,d+.72,roof);
 box(0,h+.75,0,w*.89,1.25,d,roof);
 box(0,h+1.65,0,w*.68,.83,d*.93,roof);
 box(.42,h+2.02,-1.57,.54,1.95,.69,wall);
 for(let s of [-1,1]){
 for(let k=-2;k<=2;k++){
 for(let y=1.61;y<h-.46;y+=3.15){
 let c=random()<.48?(random()<.5?0xe49648:0xffcb73):0x263644;
 box((w*.5+.048)*s,y,k*1.87,.104,1.83,1.01,c,c===0x263644?0:3)
 }}
 box((w*.5+.21)*s,3.12,0,.61,.19,d,0x3e5353);
 if(l<4){
 let a=(w*.5+.37)*s;
 let p=[x+a*cos(r),3.18,z-a*sin(r)];
 g.tube(p,add(p,[0,.636,0]),.153,.213,0xffce79,6,3);
 lights.push([p[0],3.48,p[2],1.05])
 }}
 if(l===0){
 box(0,1.66,4.96,1.63,3.32,.24,0x25313e);box(0,2,5.091,1.16,1.9,.048,0xec9948,3);
 for(let y=4.9;y<h-.3;y+=3.15){
 box(0,y,4.93,1.4,2.31,.24,0x423936);box(0,y,5.073,1.02,2.05,.079,random()<.68?0xffc076:0xa36240,3);
 box(0,y,5.133,.093,2.05,.067,0x554437);box(0,y-.96,5.2,1.99,.18,.64,trim)
 }
 box(0,3.24,5.28,2.39,.23,1.1,0x823521);
 lights.push([x+5.42*sin(r),2.67,z+5.42*cos(r),1.29]);
 if(j%2===0){
 g.tube([x,h+1,z],[x,h+6,z],1.38,.065,0x2a5359,8,4);
 g.ball(x,h+6,z,.168,.29,.168,0xedbf6a,7,4,4)
 }}
 }}
 for(let s of [-1,1])for(let i=0;i<12;i++){
 let x=s*(34.6+random()*1.1+max(0,3-i)*3.4),z=-23+i*5.9,w=6,h=9+floor(random()*5)*2.5;
 block(x,h*.5,z,w,h,5.89,colors[i%6],2);
 block(x,h,z,w+.68,.52,6.15,trim,2);
 block(x,h+.94,z,w-.18,1.46,5.84,roof);
 for(let y=1.6;y<h-.5;y+=3)for(let a=-1;a<=1;a++)
 block(x-s*3.01,y,z+a*1.79,.18,1.83,.97,random()<.53?0xe7a556:0x253849,random()<.5?3:0)
 }
 for(let i=0;i<60;i++){
 let x=random()*180-90,h=11+random()*26,z=-86+random()*14;
 block(x,h*.5,z,5+random()*6,h,8,0x655f63);
 if(i%4===0)g.tube([x,h,z],[x,h+9,z],2.58,.11,roof,8)
 }
 return g
}
function flowerbed(o){
 let g=new Mesh(),r=o.r,x=o.x,z=o.z,random=rng(331);
 for(let [h,a,b,c] of [[.14,r,r,0x574e47],[.5,r*.95,r,0xbaa182],[.61,r*1.02,r*1.02,0xefd5a4],[.64,r*.91,r*.91,0x35372a]]){
 g.tube([x,h==.5?.1:h-.14,z],[x,h,z],a,b,c,48,2)
 }
 for(let j=0;j<220;j++){
 let t=j*2.39996,u=sqrt(j/220)*r*.85,a=x+u*sin(t),b=z+u*cos(t),h=.76+.4*random()+.52*(1-u/r);
 g.ball(a,h-.17,b,.26,.32,.26,random()<.5?0x375b38:0x577335,5,3);
 g.ball(a,h+.12,b,.111,.093,.115,[0xffd883,0xf5ecdd,0xd65561,0xe9b1cb][j%4],5,3)
 }return g
}
