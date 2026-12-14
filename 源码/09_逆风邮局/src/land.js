import {T,V,PI,tau,R,C,sin,cos,pow,abs,min,max,sqrt,clamp,mix,sm,rnd,pick,col,navy,teal,patina,bronze,copper,gold,red,ivory,lamp,group,anchor,align,point,mesh,box,cyl,rock,ring,line,chain,geo,batch,glow,shadow,ball} from './core.js'
import {depth,TURN} from './logic.js'
export function night(s){s=(s+C)%C;return sm(6,25,s)*(1-sm(51,74,s))}
function terrain(world){
 const rows=192,cols=88,verts=[],colors=[],idx=[]
 for(let i=0;i<=rows;i++){
 for(let j=0;j<=cols;j++){
 let s=i*C/rows,d=(j/cols-.5)*PI*R,a=abs(d)
 let trench=sm(4.9,3.92,abs(s-42))*sm(6.7,4.43,a)
 let h=-.084+rnd(-.043,.018)+sm(.72,4.4,a)*(rnd(-.27,.26)+.32*sin(s*1.3+d)*cos(s+d*2))*(1-sm(31,34,s)*sm(53,49,s)) 
 if(i&&i!==rows)s+=rnd(-.083,.083)
 if(j&&j!==cols)d+=rnd(-.098,.098)*sm(15,8,a)
 let n=night(s)
 let ice=sm(8,14.6,a),u=point(s,d)
 h=mix(h,.022+.034*sin(u.x*1.5+u.y*2.1),ice)
 h-=trench*(3.05+rnd(-.3,.3))
 let color=col(pick([0xfff6e4,0xe0f5fa,0xfffff4,0xf9f2ef])).lerp(col(pick([0x51739a,0x485c86,0x455581,0x5188a0])),n*.95).lerp(col(0x0c2543),trench).multiplyScalar(rnd(.87,1.035))
 let field=cos(.78*u.x+u.y)*.24+.22*sin(u.y*1.2-.6*u.x)+.09*sin(u.x*2.5+u.y*1.75)
 color.lerp(col(0xd6f5ff).lerp(col(0x348caa),sm(-.29,.16,field)).multiplyScalar(1+.08*field),ice)
 if(i===rows){let a=j*3;verts.push(...verts.slice(a,a+3));colors.push(...colors.slice(a,a+3))}
 else {verts.push(...point(s,d,h).toArray());colors.push(...color.toArray())}
 let ii=i*(cols+1)+j
 if(i<rows&&j<cols)idx.push(ii,ii+1,ii+cols+1,ii+1,ii+cols+2,ii+cols+1)
 }}
 let m=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
 mesh(world,geo(verts,colors,idx),m)
}
function quartz(p,s,d,k,n){
 const g=anchor(p,s,d,-.23)
 const c=pick(n>.6?[0x4ddbd8,0x619de0,0xa187ff,0x75c8ff]:[0xffeed6,0xb6f7f1,0x91ecea,0xffdae1])
 for(let j=0;j<5;j++){
 let a=j*2.4,b=j?.25*k:0,h=k*(j?rnd(.32,.87):1.16),r=k*rnd(.105,.21)
 let q=group(g,b*cos(a),0,b*sin(a))
 q.rotation.z=-cos(a)*(j?.52:.14);q.rotation.x=sin(a)*(j?.5:.14)
 cyl(q,c,0,h/2,0,r*1.18,h,r,5)
 cyl(q,n>.65?0x9bffff:0xffffff,0,h+r*.85,0,r,1.7*r,0,5,n>.65?2:0)
 }
 if(n>.65&&k>1)glow(g,0x39dffa,0,.64*k,.32*k,k*2,.51)
}
function pond(p,s,d,w,l){
 let edges=[],f=anchor(p,s,d,.055),N=9
 for(let i=0;i<N;i++){
 let a=tau*i/N,r=rnd(.87,1.06),x=r*w*cos(a),z=r*l*sin(a)
 edges.push([x,-(x*x+z*z)/24,z])}
 let v=[0,0,0],colors=[...col(0x34b8bc).toArray()],idx=[]
 for(let i=0;i<N;i++){
 let a=edges[i],b=edges[(i+1)%N]
 v.push(...a);colors.push(...col(pick([0x78e2dc,0x6ed7d8,0xa5edf1])).toArray());idx.push(0,1+(i+1)%N,i+1)
 line(f,0xfff5dd,a,b,.085,0,6)
 }
 let m=new T.MeshStandardMaterial({roughness:.26,metalness:.1,vertexColors:true})
 mesh(f,geo(v,colors,idx),m)
 for(let j=0;j<7;j++){
 let x=rnd(-.6,.6)*w,z=rnd(-.7,.7)*l
 box(f,0xf7ffff,x,.022-(x*x+z*z)/24,z,rnd(.09,.46),.009,.021,2).rotation.z=-x/12
 }
}
export function buildLand(world){
 terrain(world)
 for(let k=0;k<10;k++){
 const p=group(world)
 for(let j=0;j<41;j++){
 let s=rnd(k,k+1)*C/10,d=(rnd()>.36?-1:1)*rnd(1.9,12),a=abs(d),n=night(s)
 if(s>30&&s<53&&a<6.8||s>55&&s<62&&a<4||s>70&&a<4||d>0&&a<4.2)continue
 let scale=rnd(.34,1.33)*min(1.56,a*.205),h=scale*(d<0?rnd(.55,1.47):rnd(.38,.91))
 if(d<0&&s<5)h*=.52
 let c=col(pick([0xffeee3,0xe1edf7,0xf6dbcf,0xbbdee4])).lerp(col(pick([0x314276,0x34557b,0x43779a,0x675690])),n)
 let g=anchor(p,s,d,-.22)
 rock(g,c.getHex(),0,0,0,scale,h,scale*.87)
 if(h>1.25)rock(g,col(0xffffff).lerp(col(0x689bc4),n).getHex(),0,h*.61,0,scale*.72,h*.4,scale*.74)
 }
 for(let j=0;j<10;j++){
 let s=rnd(k,k+1)*C/10,d=pick([1,-1])*rnd(1.6,6),n=night(s)
 if(s>30&&s<53||s>55&&s<61||s>70)continue
 quartz(p,s,d,rnd(.44,d>0?.86:1.7),n)}
 for(let j=0;j<125;j++){
 let s=rnd(k,k+1)*C/10,d=pick([-1,1])*rnd(.84,5.9),n=night(s)
 if(s>33&&s<51&&abs(d)<4.6)continue
 let c=col(pick([0xb8d9de,0xffdaad,0xffffff,0xace2ea])).lerp(col(0x6893bf),n).getHex(),r=rnd(.025,.136)
 rock(anchor(p,s,d,-.065),c,0,0,0,r,r*rnd(.53,1.42),r*.8)
 }
 batch(p)
 }
 const a=group(world)
 for(let i=0;i<6;i++)for(let j of [1,-1])pond(a,1.6+i*3.39+j*.21,j*2.46,1.55,1.06)
 quartz(a,-2.73,1.77,.99,0);quartz(a,3.05,1.75,.82,0);quartz(a,5.04,-1.55,1.4,0)
 for(let s=0;s<C;s+=.33)if((s<36.53||s>47.47)){
 let g=anchor(a,s),n=night(s)
 box(g,col(pick([0xffefd2,0xffe5ba,0xfff1d9])).lerp(col(0x577293),n).getHex(),0,-.068,0,.337,.132,1.39)
 if(Math.round(s/.33)%2===0){
 for(let side of [-1,1])box(g,n>.64?0x97e1ec:0xc4824d,0,.003,side*.59,.21,.017,.038,n>.64?2:0)}
 }
 batch(a)
 const cave=group(world)
 for(let i=0;i<14;i++){
 let s=21.4+i*.79,g=anchor(cave,s)
 let h=sin(i/13*PI)
 let c=pick([0x27345d,0x344875,0x273e68,0x344372])
 rock(g,c,0,1.34,-2.13,.93,2.12+h,1.46)
 if(i>0&&i<13){
 rock(g,c,0,3.12+h,-.61,1.18,1.15,1.85)
 for(let j=0;j<3;j++){
 let y=3.1+h-rnd(.1,.56),z=rnd(-1.3,.42)
 cyl(g,pick([0x539ac0,0x425a9c,0x70bfd9]),rnd(-.39,.39),y,z,.011,rnd(.56,1.54),rnd(.135,.3),5)
 }
 }
 if(i===1||i===12){rock(g,0x39618a,0,.19,1.21,.28,.65,.38);rock(g,0x506598,0,2.94,.66,.61,.61,.63)}
 quartz(cave,s,-1,rnd(.65,1.45),1)
 if(i%2)quartz(cave,s,1.4,.64,1)
 }
 batch(cave)
}
function board(g,i,blue=false){
 const c=blue?0x247f8c:pick([0xa35835,0x9c583a,0xba7143])
 box(g,navy,0,-.164,0,.33,.17,1.42)
 box(g,c,0,-.054,0,.311,.104,1.36)
 for(let a of [-1,1]){
 box(g,bronze,0,-.107,.691*a,.33,.17,.084)
 if(i%3===0){cyl(g,navy,0,.14,a*.68,.049,.35)
 ball(g,blue?0x6fffff:lamp,0,.32,a*.68,.072,.072,.072,2)}
 }
}
export function crossing(world){
 const bridge=anchor(world,42),pivot=group(bridge,0,-R)
 const deck=group(pivot)
 for(let i=-16;i<=16;i++)board(anchor(deck,i*.335),i)
 for(let a of [-1,1]){
 for(let i=-16;i<16;i+=2){
 const p=(j,h)=>point(j*.33,.61*a,h).toArray()
 line(deck,gold,p(i,-.28),p(i+2,-.28),.059,1)
 line(deck,teal,p(i,-.28),p(i+1,-.77),.061)
 line(deck,teal,p(i+1,-.77),p(i+2,-.28),.061)
 line(deck,bronze,p(i,-.77),p(i+2,-.77),.055)
 }}
 batch(deck)
 const base=group(bridge)
 for(let [y,r,h,c] of [[-2.72,1.1,2,navy],[-1.72,1.29,.17,gold],[-1.5,1.03,.34,teal],[-1.26,1.42,.21,bronze],[-1.1,1.23,.12,lamp],[-.87,1.42,.28,teal],[-.58,1.2,.34,navy]])cyl(base,c,0,y,0,r,h,r,32,c===lamp?2:0)
 for(let i=0;i<20;i++){let o=group(base);o.rotation.y=i*PI/10;box(o,gold,1.44,-.86,0,.24,.19,.145)}
 batch(base)
 const gears=group(bridge)
 for(let a of [-1,1]){
 const rotor=group(gears,0,-1.96,1.23*a)
 ring(rotor,copper,0,0,0,.577,.063)
 for(let j=0;j<7;j++){
 let blade=group(rotor);blade.rotation.z=j*tau/7
 box(blade,patina,.084,.321,0,.179,.369,.044).rotation.y=.48
 }
 ball(rotor,gold,0,0,0,.139,.139,.139,1)
 batch(rotor)
 }
 const warning=group(world)
 for(let k of [-1,1]){
 const post=anchor(warning,36.41,k*.62)
 cyl(post,red,0,.26,0,.067,.52)
 ball(post,0xff4820,0,.56,0,.113,.113,.113,2)
 glow(post,0xff4621,0,.56,0,.87,.92)
 }
 batch(warning)
 const detour=group(world),lights=group(world),straight=group(world)
 for(let side of [-1,1]){
 for(let i=0;i<16;i++){
 let s=42+side*(4.61+i*.25),d=depth(s),g=anchor(detour,s,d,.008)
 g.rotation.y=-Math.atan2(depth(s+.05)-depth(s-.05),.1)
 box(g,teal,0,-.103,0,.46,.19,1.33)
 box(g,0x38969b,0,-.03,0,.4,.06,1.27)
 if(i%2===0){
 let mark=anchor(lights,s,d,.029);mark.rotation.y=g.rotation.y
 for(let a of [1,-1])line(mark,0x8affff,[-.106,0,.177*a],[.089,0,0],.034,2)
 if(i%4===0)glow(mark,0x00cfff,0,.066,0,.86,.57)}
 }
 for(let i=0;i<=4;i++)board(anchor(straight,42+side*(5.56+i*.33)),i)
 }
 batch(detour);batch(straight);batch(lights)
 return g=>{
 let a=sm(.25,2.35,g.turn)
 for(let wheel of gears.children)wheel.rotation.z=-g.t*2.3-a*tau
 base.rotation.y=2.6*a
 pivot.rotation.y=-TURN*a
 lights.visible=!!g.turn;warning.visible=a>.32
 }
}
