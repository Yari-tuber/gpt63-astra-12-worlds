"use strict";
// Metres and radians. All moving hardware reads this state, including in reverse.
const R=3.6/(.8*PI),towerX=8.95,gy=5.2,gearZ=2.05,camX=towerX-2.16;
const pairs=[5,4,3,2,1,0,0,1,2,3,4,5];
function transfer(h,t,clock=-1,cut=false){
 h=clamp(h);
 const rise=h*3.6,shaft=rise/R,cam=shaft*2,close=ramp(.14,.72,cam/(1.6*PI)),tilt=ramp(.72,.82,h),beam=ramp(.816,.82,h);
 const open=pairs.map(i=>ramp(.82+i*.027,.865+i*.027,h));
 const playing=clock>=0&&h===1,beat=playing?clock/2:0;
 const pulse=playing?(.5+.3*cos(TAU*beat)+.2*cos(PI*beat))*ramp(0,.6,clock)*ramp(40,37,clock):0;
 return {h,t,cut,rise,water:-5.15+rise,shaft,cam,close,slide:2.3*(1-close),tilt,beam,open,clock,playing,beat,pulse,
 lights:open.map((v,i)=>v*(playing?.63+.37*(.5+.5*cos(TAU*beat-pairs[i]*.85)):.77))}
}
const gold=[.72,.44,.177,1],brass=[.48,.262,.106,1],edge=[.91,.662,.324,1],dark=[.106,.127,.131,2],iron=[.18,.226,.238,2],black=[.034,.046,.051,3],cable=[.235,.172,.106,2],wood=[.27,.108,.046,3],velvet=[.37,.048,.028,5],ivory=[.93,.82,.605,4],lamp=[1.4,.89,.383,6],cyan=[.22,.98,1.,6],electric=[.99,.65,.22,8],live=[1.3,.89,.49,9],rock=[.102,.148,.183,0];
const disc=(x,y,z)=>M(T(x,y,z),X(PI/2)),at=(a,r,h=0)=>[sin(a)*r,h,cos(a)*r],paint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k,c[3]];
function bead(p,r,c){cyl(T(...p),r,r*1.5,c,8,r*.7)}
function bulb(p,r=.09){let m=T(...p);cyl(m,r,r*2.55,lamp,8,r*.8);for(let j of [-1,1])cyl(mm(m,T(0,j*r*1.3,0)),r*1.22,r*.39,brass,8)}
function arch(x,y,z,r,w,col,start=-PI/2,len=PI,n=72){
 ring(M(T(x,y,z),X(-PI/2)),r,w,w,col,n,len,start)
}
function gear(r,n,c,h){
 ring(X(PI/2),(r*1.69-.093)*.5,r*.31-.093,h,c,n*2);
 for(let side of [-1,1]){
 ring(disc(0,0,side*h*.53),r-.13,.041,.04,edge,n*2);
 ring(disc(0,0,side*h*.51),r*.738,.045,.046,brass,n*2)}
 for(let j=0;j<n;j++){
 let m=Z(TAU*j/n);
 box(mm(m,T(0,r-.019,0)),.108,.183,h*.95,c);
 if(j%3===0)cyl(mm(m,disc(0,r*.805,h*.57)),.043,.067,dark,6);
 }
 for(let j=0;j<6;j++){
 let m=Z(PI*j/3);
 box(mm(m,T(0,r*.46,0)),r*.14,r*.63,h*.69,c);
 box(mm(m,T(0,r*.46,h*.351)),r*.046,r*.54,.022,edge)}
 cyl(X(PI/2),r*.236,h*1.23,brass);cyl(disc(0,0,h*.65),r*.154,h*.2,iron,12);
 box(T(0,r*.85,h*.61),.056,.19,.028,lamp)
}
gear(1.44,36,gold,.31);const drive=bake();
gear(.72,18,edge,.29);const pinion=bake();
for(let z of [-.15,.15])ring(disc(0,0,z),R,.23,.09,brass);
ring(X(PI/2),R-.085,.125,.27,iron);cyl(X(PI/2),.29,1.95,iron);
for(let i=0;i<10;i++)box(M(Z(TAU*i/10),T(0,.79,0)),.118,1.14,.21,gold);
const sheave=bake();
function profile(u){return .34+.46*(u<.8?ramp(.14,.72,u/.8):ramp(1,.8,u))}
for(let i=0;i<120;i++){
 let p=(j,z)=>{let a=TAU*j/120,r=profile(j/120);return [-sin(a)*r,-cos(a)*r,z]};
 let a=p(i,-.11),b=p(i+1,-.11),d=p(i,.11),e=p(i+1,.11);
 face(a,b,e,d,gold);face(d,e,[0,0,.11],null,brass);face(b,a,[0,0,-.11],null,brass);
 rod(d,e,.021,edge,5)}
cyl(disc(0,0,.12),.159,.11,dark,8);box(T(0,-.155,.184),.047,.21,.02,lamp);
const eccentric=bake();
cyl(disc(0,-.105,0),.106,.23,iron,18);cyl(disc(0,-.105,.12),.065,.05,edge,8);
box(T(0,-1.48,0),.112,2.64,.14,gold);
for(let j=0;j<14;j++)box(T(.088,-1.3-j*.1,0),.086,.044,.135,edge);
const follower=bake();
lathe(I,[[0,-.72],[.47,-.72],[.79,-.48],[.82,.32],[.68,.64],[.28,.81],[0,.81]],brass);
for(let j of [-.43,.0,.33])ring(T(0,j,0),.824,.063,.073,j?iron:cyan,40);
for(let j=0;j<12;j++)rod(at(j*PI/6,.825,-.49),at(j*PI/6,.825,.36),.033,gold);
cyl(T(0,.87,0),.2,.24,iron);const floatDrum=bake();
for(let i=0;i<9;i++)cyl(T(0,(i-4)*.2,0),.452,.185,i%4===0?brass:dark,12);
cyl(I,.1,2.14,gold);for(let i=0;i<3;i++)box(M(Y(i*TAU/3),T(0,0,.447)),.053,1.9,.06,gold);
const weight=bake();
rod(zero,up,.035,cable,9);const rope=bake();
for(let side of [-1,1]){
 let x=towerX*side;
 for(let z of [.05,1.63]){
 for(let i of [-1,1]){
 let a=x+i*.69;box(T(a,.16,z),.2,13.4,.23,dark);
 box(T(a,.16,z+.12),.053,13.46,.03,brass);
 for(let j=0;j<9;j++){
 let y=j*1.49-6.45;
 rod([a,y,z],[x-i*.69,y+1.49,z],.071,iron);cyl(T(a,y,z),.215,.105,brass,8)}
 }
 for(let j of [0,1])rod([x+(j?-.69:.69),6.79,z],[x,7.84,z],.135,brass);
 bulb([x,7.97,z],.114);
 box(T(x,4.95,z),4.12,.46,.24,iron);
 }
 for(let j=0;j<=12;j++){
 let y=-5.15+.3*j;
 if(!j)box(T(x,-5.15+1.8,1.88),.16,3.9,.08,dark);
 box(T(x,y,1.94),j%3?.17:.34,.032,.068,j%3?edge:lamp)}
 for(let a of [-1,1]){let f=x+a*R;
 for(let z of [.08,1.91])rod([f,-6.6,z],[f,4.95,z],.039,iron)}
 arch(x,gy,1,R,.074,cable);
 for(let j=0;j<4;j++)box(T(side*(camX-.21),2.3+.31*j,2.47),.066,.16,.089,lamp);
 box(T(side*camX,2.52,2.46),.43,.52,.36,iron);
 cyl(T(x,-5.72,1),1.2,1.82,iron,16);
 for(let i=0;i<4;i++)rod([x,6.7,.4],[side*(11+i*.9),12+i,-4-i*1.3],.038,cable)
}
const towers=bake();
const wedge=PI/6;
function sector(r1,r2,y,h,c,a=-wedge/2+.002,b=wedge/2-.002,n=12){
 ring(T(0,y,0),(r1+r2)/2,r2-r1,h,c,n,b-a,a);
 for(let t of [a,b])face(at(t,r1,y-h/2),at(t,r2,y-h/2),at(t,r2,y+h/2),at(t,r1,y+h/2),c)
}
sector(.405,5.68,-.19,.34,dark);
for(let j=0;j<13;j++){
 let a=.42+j*.391;sector(a,a+.384,.0,.056,j%2?wood:paint(wood,1.24))}
for(let r of [.51,1.77,1.86,3.76,4.96,5.34,5.61])sector(r-.025,r+.025,.037,.031,r===5.34?electric:gold);
for(let j of [-1,1]){
 let m=Y(j*(wedge/2-.011));
 box(mm(m,T(0,.04,3.02)),.046,.046,5.19,gold);
 rod(pt(m,[0,-.31,1.02]),pt(m,[0,-1.01,3.8]),.067,brass);
 rod(pt(m,[0,-1.01,3.8]),pt(m,[0,-.34,5.61]),.066,brass)
}
for(let r of [-.069,-.316])sector(5.66,5.77,r,.065,gold);
for(let j=-4;j<=4;j++){
 let m=Y(j*.055);
 box(mm(m,T(0,-.19,5.708)),.158,.079,.035,lamp);
 box(mm(m,T(0,.037,5.15)),.038,.022,.15,edge)}
box(T(0,-.69,3.36),.28,.63,4.28,iron);
const leaf=bake('deck');
cyl(T(0,-2.67,0),.396,5.47,brass);cyl(T(0,.053,0),.39,.093,edge);
for(let j=0;j<12;j++){
 let a=j*wedge;
 for(let r of [3.44,5.96]){
 let m=mm(Y(a),T(0,-3.79,r));
 cyl(m,r<5?.285:.161,5.34,iron,10);
 for(let y of [-2,-1.37,.47,2.38])cyl(mm(m,T(0,y,0)),r<5?.35:.245,.13,brass,10);
 for(let d of [-1,1])rod(at(a,r,-5.47),at(a+wedge*d,r,-1.46),.071,brass)}
 for(let d of [-1,1]){
 let m=mm(Y(a),T(d*.25,-1.132,4.02));
 box(m,.146,.22,6.57,iron);box(mm(m,T(0,.11,0)),.088,.051,6.57,gold);
 rod(at(a,3.44,-3.91),pt(m,[0,0,3.22]),.102,iron)}
 for(let k=0;k<6;k++){
 let t=k/5, r=3.36+3.83*t,y=-5.88+4.71*t*t;
 if(k)rod(at(a,3.36+3.83*(t-.2),-5.88+4.71*(t-.2)**2),at(a,r,y),.155,brass);
 }
 bulb(at(a,6.,-1.61),.087)
}
for(let r of [3.44,5.96])for(let y of [-1.36,-3.17,-5.35])ring(T(0,y,0),r,.296,.23,iron,72);
for(let j=0;j<96;j++)box(M(Y(j*TAU/96),T(0,-1.86,3.62)),.173,.33,.24,gold);
ring(T(0,-1.86,0),3.38,.42,.42,brass,96);
const hull=bake();
for(let j=0;j<12;j++)box(M(Y(j*PI/6),T(0,0,3.23)),.151,.14,5.15,brass);
for(let r of [1.15,4.75,5.71])ring(I,r,.13,.146,r>5?gold:iron);
const collar=bake();
// Fluted nacre leaves. The rounded free edge follows the same pleats as the skin.
function shellPt(u,t){
 let x=u*2-1,v=x*PI*5,scallop=.07*cos(v*2);
 return [x*(.132+1.018*pow(t,.82))*(1.-.19*t**8),
 t*(8.34-.66*x*x+scallop),
 .38*sin(PI*t)+(.29*(1.-x*x)+.084*cos(v*2))*(.12+.88*t)+.21*t**6]
}
grid(60,28,shellPt,(u,t)=>paint(ivory,(.71+.29*t)*(.9+.1*cos(20*PI*u))));
for(let i=0;i<=10;i++){
 let u=i/10,heavy=i===0||i===10||i===5;
 let arr=Array.from({length:16},(_,j)=>add(shellPt(u,j/15),[0,0,.012]));
 line(arr,heavy?.033:.014,heavy?gold:brass,5);
 bead(arr[15],heavy?.077:.046,live);
}
for(let t of [.13,.21,.932,.978,1]){
 let p=Array.from({length:51},(_,j)=>add(shellPt(j/50,t),[0,0,.019]));
 line(p,t===1?.039:.017,t===.978?live:gold,5)}
for(let i=0;i<9;i++){
 let t=.28+i*.06;
 bead(add(shellPt(.5,t),[0,0,.045]),.048,live)}
cyl(Z(PI/2),.2,.522,brass,18);
const shell=bake();
for(let j=0;j<12;j++){
 let a=(j-5.5)*.238;
 let m=M(T(0,.26,-6.14),Z(a));
 box(mm(m,T(0,1.25,0)),.32,2.15,.45,brass);
 cyl(mm(m,disc(0,2.21,.14)),.29,.41,iron,16);
 cyl(mm(m,disc(0,2.21,.37)),.179,.089,gold,12)
}
for(let j=0;j<3;j++)arch(0,.26,-6.14,1.98+j*.26,.14,j===1?lamp:gold);
for(let r of [10.98,11.3,11.91,12.35]){
 arch(0,.26,-6.7,r,r===11.3?.054:.23,r===11.3?electric:r<11?gold:iron);
}
for(let j=-36;j<=36;j++){
 let a=j*PI/72,m=M(T(0,.26,-6.7),Z(a));
 box(mm(m,T(0,11.71,0)),j%3?.064:.16,1.5,.18,brass);
 bead(pt(m,[0,11.91,.145]),.061,lamp);
 if(j%3===0){
 rod(pt(m,[0,10.9,0]),pt(mm(m,Z(PI/24)),[0,12.38,0]),.066,brass);
 rod(pt(m,[0,12.38,0]),pt(mm(m,Z(PI/24)),[0,10.9,0]),.066,brass)}
}
for(let i=-25;i<=25;i++){
 let x=i*.435,y=1.25+7.85*(1-(x/11)**2)+.42*cos(i*2.5);
 let z=-15.51+abs(x)*.18;
 cyl(T(x,y/2-1,z),.181,y+2,i%3===0?brass:iron,12);
 cyl(T(x,y+.01,z),.197,.13,gold,12);
 box(T(x,y-.44,z+.17),.162,.35,.025,black);
 box(T(x,y-.65,z+.17),.22,.051,.037,lamp);
 rod([x,y,z],[x,14,z],.011,cable,4)
}
for(let i of [-1,1])for(let j=0;j<6;j++){
 let x=i*(7+j*.94),y=1+j*1.7;
 rod([x,-6,-6.78],[x,y,-6.78],.19,brass,10);
 rod([x,y,-6.78],[x,14,-7.18],.042,cable);
 bulb([x,y,-6.78],.159)}
box(T(0,-.31,-6.67),24,.52,1.75,iron);box(T(0,-.19,-5.77),24,.076,.071,gold);
const organ=bake();
const pivot=[0,2.28,-2.45],sunPort=[-12.5,10.8,-.68],apex=[0,14.82,1.44];
for(let r of [1.38,1.57,1.97,2.13])arch(...pivot,r,r===1.57?.035:.075,r===1.57?electric:gold,0,TAU,96);
for(let j=0;j<60;j++){
 let m=M(T(...pivot),Z(j*PI/30));
 box(mm(m,T(0,1.83,0)),j%5?.025:.072,j%5?.21:.426,.068,j%5?brass:edge);
 if(j%5===0)bead(pt(m,[0,2.13,.063]),.069,lamp)
}
for(let side of [-1,1]){
 rod([side*.51,.039,-2.45],[side*1.87,2.28,-2.45],.076,gold);
 rod([side*1.87,2.28,-2.45],[side*.86,2.28,-2.45],.057,edge);
 rod([side*.65,.039,-2.45],[side*.65,-5.82,-2.45],.106,iron)
}
for(let r of [1.31,1.75,2.06,2.48,3.3,3.58])ring(T(...apex),r,.15,.17,r===2.06?lamp:gold);
for(let j=0;j<36;j++){
 let m=M(T(...apex),Y(j*PI/18));box(mm(m,T(0,0,2.44)),.061,.128,2.28,brass);
 let l=.6+1.22*(.5+.5*cos(j*PI/3));
 rod(pt(m,[0,0,3.41]),pt(m,[0,-l,3.41]),.021,gold);
 bulb(pt(m,[0,-l,3.41]),.08)
}
const orrery=bake();
cyl(X(PI/2),1.04,.094,[.66,.79,.79,2],64);ring(X(PI/2),1.061,.132,.18,gold);
cyl(disc(0,0,.051),.987,.01,live,72);ring(disc(0,0,-.068),.88,.061,.03,edge);
const mirror=bake();
for(let j=0;j<6;j++){
 let m=Z(j*PI/3);bead(pt(m,[0,1.59,.038]),.124,lamp);
 box(mm(m,T(0,1.29,0)),.065,.41,.07,gold)}
const orbit=bake();
// Folded basalt tunnel with an opening to a distant sea.
function cavern(u,v,i,j){
 let a=TAU*u,z=27-68*v;
 let r=1+.074*sin(a*7+z*.25)+.053*sin(a*11-z*.73)+.038*cos(a*19+z*.46)+.038*cos(43*a-z*1.46)+rand(-.042,.042);
 let w=16.9+1.48*cos(z*.33)-ramp(-13,-38,z)*6.4,h=15.71+1.44*cos(z*.26)-ramp(-9,-38,z)*8.7;
 return [sin(a)*r*w-10*ramp(-12,-39,z),1.2+cos(a)*r*h,z+rand(-.4,.4)]
}
grid(150,84,cavern,()=>paint(rock,rand(.48,1.22)),true);
for(let j=0;j<375;j++){
 let z=rand(-28,22),x=rand(-16,16);
 let y=1+sqrt(max(0,1-(x/17)**2))*15.82,l=rand(1,5.2);
 if(abs(x)<10&&abs(z)<10)l*=.42;
 let r=rand(.18,1.2),c=paint(rock,rand(.35,.95));
 rod([x,y+1.8,z],[x+rand(-.52,.52),y-l,z+rand(-.7,.7)],r,c,6,.03)
}
for(let j=0;j<190;j++){
 let x=(rand()>.5?1:-1)*rand(11.8,17.38),z=rand(-24,22),h=rand(-4.85,3.3);
 rod([x,-7,z],[x+rand(-1,1),h,z],rand(.72,3.11),paint(rock,rand(.55,1.3)),6,.21)
}
const cave=bake();
for(let j=0;j<5;j++){
 let z=5+j*3.98,r=13.81-.11*j;
 for(let a of [r,r+.37,r+.98])arch(0,.18,z,a,a===r?.223:.14,a===r+.37?brass:iron);
 for(let i=-14;i<=14;i++){
 let m=M(T(0,.18,z),Z(i*PI/28));
 box(mm(m,T(0,r+.45,0)),.141,1.32,.22,gold);
 rod(pt(m,[0,r,0]),pt(mm(m,Z(PI/28)),[0,r+.97,0]),.063,iron);
 if(i%2===0)bulb(pt(m,[0,r-.16,0]),.11)}
}
for(let side of [-1,1]){
 for(let j=0;j<9;j++){
 let z=-9+j*3.86,x=side*(12.87+.36*cos(z));
 for(let a of [-.21,.21])cyl(T(x+a,2.57,z),.166,18.3,iron,9);
 for(let y of [-1.2,2.44,6.2,9.37]){
 cyl(T(x,y,z),.63,.28,brass,12);bulb([x-side*.58,y+.47,z],.169)}
 rod([x,-4.89,z],[x*.76,.91,z+2.06],.17,brass)
 }
}
// Three deep galleries, velvet balustrades and individual seats.
function gallery(a,r,y){return M(Y(a),T(0,y,r))}
for(let j=0;j<3;j++){
 let y=.66+j*3.52,r=12.48+j*.54;
 for(let [dh,w,h,c] of [[-.12,1.47,.36,dark],[.32,.22,.68,velvet],[.67,.28,.077,brass],[.82,.071,.071,edge],[-.31,.24,.061,gold],[-.44,.16,.062,electric]])
 for(let sign of [-1,1])ring(T(0,y+dh,0),r,w,h,c,47,1.19,sign<0?-1.91:.72);
 for(let k=-39;k<=39;k++){
 if(abs(k*.048)<.72)continue;let m=gallery(k*.048,r,y);
 box(mm(m,T(0,.374,-.135)),.048,.934,.082,gold);
 if(k%4===0&&abs(k)>18){
 box(mm(m,T(0,.47,-.26)),.21,1.47,.24,brass);
 bulb(pt(m,[0,1.34,-.26]),.132)}
 }
 for(let k=-26;k<=26;k++){
 if(abs(k*.071)<.72)continue;let m=gallery(k*.071,r+1.28,y);
 box(mm(m,T(0,.42,0)),.74,.22,.69,velvet);
 box(M(m,T(0,.83,.315),X(.12)),.78,.92,.154,velvet);
 box(mm(m,T(0,1.287,.36)),.79,.044,.156,brass);
 for(let a of [-1,1])box(mm(m,T(a*.398,.55,0)),.088,.45,.72,wood)
 }
}
const galleries=bake('near');
const mirrorNormal=unit(add(unit(sub(sunPort,pivot)),unit(sub(apex,pivot))));
function mirrorDir(t){return unit(lerp(axis,mirrorNormal,t))}
function mirrorAngle(t){return Math.acos(clamp(mirrorDir(t)[2],-1,1))*180/PI}
function assemble(s){
 if(!s.cut){cave();galleries()}
 hull();collar(T(0,-2.68-.46*s.close,0));towers();organ(I,0,s.cut?.12:1);
 orrery();orbit(M(T(...pivot),Z(s.playing?s.clock*PI/15:0)));
 const dir=mirrorDir(s.tilt);
 mirror(aim(pivot,add(pivot,dir)),s.beam);
 for(let j=0;j<12;j++){
 let a=j*PI/6;
 leaf(M(Y(a),T(0,0,s.slide)),0,s.cut?.205:1);
 let b=(j-5.5)*.238,len=1-.24*(abs(j-5.5)/5.5)**2;
 shell(M(T(0,.26,-6.14),Z(b),T(0,2.21,0),X(-1.51*(1-s.open[j])),sc(1,len,1)),s.lights[j],s.cut?.27:1)
 }
 for(let side of [-1,1]){
 let x=side*towerX,fx=x-side*R,wx=x+side*R,wy=2.95-s.rise,fy=s.water+.18;
 let a=-side*s.shaft;
 floatDrum(T(fx,fy,1));weight(T(wx,wy,1));
 for(let [px,y] of [[fx,fy+.9],[wx,wy+1]])rope(M(T(px,y,1),sc(1,gy-y,1)));
 sheave(M(T(x,gy,1),Z(a)));drive(M(T(x,gy,gearZ),Z(a)));
 let cx=camX*side;
 pinion(M(T(cx,gy,gearZ),Z(-a*2)));
 eccentric(M(T(cx,gy,2.45),Z(side*s.cam),sc(side,1,1)));
 follower(M(T(cx,gy-.34-.46*s.close,2.45),sc(side,1,1)));
 rodLink(side,s)
 }
}
box(I,.106,.106,1,edge);const linkBar=bake();
function rodLink(side,s){
 let a=[camX*side,gy-.34-.46*s.close-2.61,2.45],b=[side*5.14,-2.68-.46*s.close,2.45];
 linkBar(M(aim(lerp(a,b,.5),b),sc(1,1,Math.hypot(...sub(b,a)))))
}
function beams(s,ray){
 for(let i=0;i<6;i++){
 let x=i*.51-1.45;
 ray([-11+x,13,-2+x],[-3+x*2,-4,7+x],.25+i*.06,1.36,[.057,.069,.071])
 }
 for(let i of [-1,1])ray([i*12,10,-14],[i*6,-4,-4],1.03,3.7,[.1,.147,.15]);
 let b=s.beam;
 if(b>0){
 ray(sunPort,pivot,.36,.25,mul([.99,.63,.19],b));
 ray(sunPort,pivot,1.1,.91,mul([.34,.15,.051],b));
 ray(pivot,apex,.119,.31,mul([1.6,1.01,.54],b));
 ray(pivot,apex,.52,1.27,mul([.54,.29,.102],b));
 ray(pivot,apex,1.74,3.2,mul([.163,.098,.031],b));
 for(let i=0;i<12;i++){
 let a=i*PI/6;
 if(s.playing){
 let p=s.clock,level=ramp(0,1.4,p)*ramp(40,37,p),k=.5+.5*cos(a*3+p*PI*.5);
 let color=i%2?[.17,.67,.79]:[.95,.56,.19];
 let end=at(a+.42*sin(p*.69),3.92+1.2*cos(p*PI*.5+a*2),.06);
 ray(add(apex,at(a,2.06,-.02)),end,.049,.54,mul(color,level*(.11+.76*k*k)));
 ray(end,add(end,[0,.56,0]),.28,.024,mul(color,level*k))
 }
 ray(add(apex,at(a,2,-.1)),at(a,7.5,-1.82),.216,1.34,mul([.139,.087,.045],s.lights[i]*(.6+s.pulse)))}
 }
}
