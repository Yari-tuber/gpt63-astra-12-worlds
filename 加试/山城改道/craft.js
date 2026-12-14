'use strict';
const T=THREE,V=T.Vector3;
const wood=0x673627,dark=0x402523,red=0xa43820,brass=0xeaad57,roofInk=0x29363f,white=0xefd5a2;
let scene,world,meshGroup,lit,lightless,lambert,unlit,lanterns,smoke,cloths,wheel,batch,glows;
const colors=new Map();
function tone(n){if(!colors.has(n))colors.set(n,new T.Color(n));return colors.get(n)}
function tint(n,t){return tone(n).clone().multiplyScalar(t).getHex()}
class Batch {
 constructor(){this.p=[];this.c=[];this.i=[]}
 push(p,c){this.p.push(...p);let v=tone(c);this.c.push(v.r*65535,v.g*65535,v.b*65535)}
 quad(a,b,c,d,color){let n=this.p.length/3;this.push(a,color);this.push(b,color);this.push(c,color);this.push(d,color);this.i.push(n,n+1,n+2,n,n+2,n+3)}
 box(ps,color){let n=this.p.length/3;for(let p of ps)this.push(p,color);
 for(let j of [0,2,3,0,3,1,4,5,7,4,7,6,0,1,5,0,5,4,2,6,7,2,7,3,0,4,6,0,6,2,1,3,7,1,7,5])this.i.push(n+j)}
 done(material,shadow=true){
  if(!this.i.length)return;
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Uint16BufferAttribute(this.c,3,true));
  g.setIndex(this.i);g.computeBoundingSphere();
  let m=new T.Mesh(g,material);m.receiveShadow=shadow;m.castShadow=shadow;meshGroup.add(m);
 }
}
function flush(){lit?.done(lambert);lightless?.done(unlit,false);lit=new Batch();lightless=new Batch()}
function group(parent=world){flush();meshGroup=new T.Group();parent.add(meshGroup);return meshGroup}
const signs=[-1,1];
class Frame{
 constructor(x=0,y=0,z=0,a=0){this.x=x;this.y=y;this.z=z;this.c=cos(a);this.s=sin(a)}
 p(x,y,z){return [this.x+this.c*x-this.s*z,this.y+y,this.z+this.s*x+this.c*z]}
 box(x,y,z,w,h,d,c,b=lit){
  let a=[];for(let k of signs)for(let j of signs)for(let i of signs)a.push(this.p(x+i*w/2,y+j*h/2,z+k*d/2));b.box(a,c)
 }
 beam(a,b,w,c,h=w){
  let v=new V(...b).sub(new V(...a)).normalize(),u=new V(-v.z,0,v.x);
  if(u.lengthSq()<1e-5)u.set(1,0,0);
  let f=new V().crossVectors(v,u).normalize().multiplyScalar(h*.5);
  u.normalize().multiplyScalar(w*.5);let pts=[];
  for(let p of [a,b])for(let j of signs)for(let i of signs)pts.push(this.p(p[0]+u.x*i+j*f.x,p[1]+j*f.y,p[2]+u.z*i+j*f.z));
  lit.box(pts,c)
 }
 orb(x,y,z,w,h,d,c,n=6,b=lit){
  let rings=[[-1,.04],[-.48,.89],[.38,1],[1,.16]],point=(i,j)=>this.p(x+w*cos(TAU*i/n)*rings[j][1],y+h*rings[j][0],z+d*sin(TAU*i/n)*rings[j][1]);
  for(let j=0;j<3;j++)for(let i=0;i<n;i++)b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),c);
 }
 lamp(x,y,z,r=.22,c=0xff5821){
  this.box(x,y+r*1.6,z,.036,r*.95,.036,dark);
  this.orb(x,y,z,r,r*1.3,r,c,8,lightless);
  for(let v of signs)this.box(x,y+v*r*1.14,z,r*1.06,.068,r*1.06,brass);
  this.box(x,y-r*1.85,z,.055,r,.055,0xd2391a);
  lanterns.push([...this.p(x,y,z),r]);
 }
 roof(y,w,d,h,c=roofInk,fancy=0,x=0,z=0){
  let width=w/2,depth=d/2,hip=min(width*.8,depth*(fancy? .94:.51)),e=fancy?.7:.38;
  let pt=(s,t,side=1)=>[x+s*(width-hip*(1-t)),y+h*(1-t)**1.8+e*(abs(s)**5)*(.42+.58*t),z+side*depth*t];
  let grid=[-1,-.83,-.54,0,.54,.83,1];
  const face=(a,b,c,d,col)=>lit.quad(this.p(...a),this.p(...b),this.p(...c),this.p(...d),col);
  for(let side of signs){
   for(let i=1;i<grid.length;i++){
    let a=grid[i-1],b=grid[i];
    for(let k=0;k<3;k++){
     let t=k/3,u=(k+1)/3;face(pt(a,t,side),pt(b,t,side),pt(b,u,side),pt(a,u,side),tint(c,1+k*.11));
    }
    this.beam(pt(a,1,side),pt(b,1,side),.17,dark,.22);
    this.beam(pt(a,0),pt(b,0),.19,fancy?brass:0x596064,.21);
    if(fancy)this.beam(pt(a,1,side).map((v,i)=>i===1?v+.09:v),pt(b,1,side).map((v,i)=>i===1?v+.09:v),.2,brass,.055);
   }
   for(let k=0;k<3;k++){
    let a=k/3,b=(k+1)/3;
    face(pt(side,a,1),pt(side,b,1),pt(side,b,-1),pt(side,a,-1),c);
    for(let s of signs)this.beam(pt(side,a,s),pt(side,b,s),.135,fancy?brass:0x586064);
   }
   this.beam(pt(side,1),pt(side,1,-1),.16,dark);
   let peak=pt(side,0);this.beam(peak,[peak[0]+side*.38,peak[1]+.31,z],.15,fancy?brass:c);
   for(let i=-width+.25;i<width;i+=fancy?.29:.52){
    let s=i/width;
    for(let j=0;j<2;j++)this.beam(pt(s,j*.5,side),pt(s,(j+1)*.5,side),.055,tint(c,1.6),.072);
   }
  }
  this.box(x,y-.065,z,w-.65,.16,d-.55,dark)
 }
 cloth(x,y,z,w,d,c){
  let pos=this.p(x,y,z);
  cloths.push({pos,w,d,c,angle:atan2(this.s,this.c),phase:range(0,7)});
  for(let s of signs)this.beam([x+s*w*.48,y-.65,z],[x+s*w*.48,y-.16,z+d],.065,wood)
 }
}
const O=new Frame();
function house(b){
 let {x,y,z,a,w,d,fh,floors}=b,F=new Frame(x,y,z,a),W=w*.5,D=d*.5,H=fh*floors;
 let wall=pick([0xd49156,0xc7834f,0xdeb681,0xf0cf91,0xc36135,0xffdfa5,0xa86b46,0x986047]),beam=pick([dark,wood,0x542921,0x833927]),tile=pick([0x2f4450,0x344650,0x36424a,0x514444,0x384951,0x2a3843]);
 for(let i of [-1,0,1])for(let k of signs){
  let X=i*(W-.16),Z=k*(D+.02),p=F.p(X,0,Z),h=max(.5,y-ht(p[0],p[2])+1.3);
  F.box(X,-h/2,Z,.24,h,.24,beam);
  if(k===1&&h>1)F.beam([X,-min(2.6,h*.85),Z],[X+(i===1?-1:1)*1.8,-.16,Z],.145,wood);
 }
 F.box(0,H/2,0,w,H,d,wall);
 if(floors>=3)F.roof(fh+.1,w+1,d+1.55,.76,tile);
 let glow=pick([0xffad44,0xffdf84,0xffc257,0xff9140]);
 for(let j=0;j<floors;j++){
  let Y=fh*j,bal=j===0||random()<.47;
  F.box(0,Y,0,w+.36,.2,d+.42,beam);
  for(let k of signs){
   F.box(k*W,Y+fh/2,D,.18,fh,.19,beam);
   F.box(k*W,Y+fh/2,-D,.18,fh,.19,beam);
   let side=random()<.54?glow:0x472e27;
   F.box(k*(W+.02),Y+fh*.55,0,.06,1.05,d*.6,side,side===glow?lightless:lit);
   for(let i of [-1,0,1])F.box(k*(W+.07),Y+fh*.55,i*d*.25,.08,1.2,.095,beam);
  }
  for(let i of [-1,0,1]){
   let X=i*w*.31,Yw=Y+fh*.53+range(-.09,.09),l=w*.245;
   let c=random()<.68?glow:0x553734;
   F.box(X,Yw,D+.025,l+.17,1.48,.09,beam);
   F.box(X,Yw,D+.08,l,1.24,.055,c,c===glow?lightless:lit);
   for(let k=-1;k<=1;k++)F.box(X+k*l*.255,Yw,D+.12,.047,1.25,.052,beam);
   F.box(X,Yw+.21,D+.12,l,.065,.055,beam);
   F.box(X,Yw-.56,D+.12,l,.08,.095,beam);
   if(i!==1)F.box(X+w*.156,Y+fh*.5,D,.105,fh,.21,beam);
  }
  if(bal){
   F.box(0,Y,D+.34,w+.37,.19,1.22,wood);
   F.box(0,Y+.8,D+.89,w+.37,.098,.1,beam);
   F.box(0,Y+.36,D+.89,w+.37,.1,.085,beam);
   for(let k=-4;k<=4;k++)F.box(k*w/8,Y+.45,D+.89,.075,.9,.075,beam);
   if(random()<.46)F.lamp(-W+.25,Y+fh-.65,D+.6,.21);
   if(random()<.22)F.cloth(.3,Y+fh-.32,D+.18,w*.63,1.33,pick([0xb13d23,0xe6ba77,0x36716b,0xc26032]));
  }
 }
 F.roof(H,w+1.42,d+1.72,1.46,tile);
 if(random()<.23){F.box(W*.45,H+1.1,-.88,.53,1.9,.58,0x715446);smoke.push([...F.p(W*.45,H+2,-.88),range(0,20)])}
}
function towerBuild(){
 let {x,y,z}=landmarks[2],F=new Frame(x,y,z);
 F.box(0,-3,0,6.5,6,6.5,0x806453);
 for(let i=0;i<7;i++){
  let w=6-i*.54,h=3.85-i*.153,Y=3.85*i-.153*i*(i-1)/2;
  F.box(0,Y+h*.5,0,w,h,w,0xc1582d);
  for(let j of signs)for(let k of [-1,0,1]){
   F.box(j*w*.51,Y+h*.42,k*w*.32,.13,h*.49,w*.21,0xffce68,lightless);
   F.box(k*w*.32,Y+h*.42,j*w*.51,w*.21,h*.49,.13,0xffce68,lightless);
   F.box(k*w*.32,Y+h*.42,j*(w*.51+.08),.065,h*.53,.06,wood);
   if(k)F.box(k*w*.5,Y+h*.44,j*w*.5,.24,h,.24,red)
  }
  F.box(0,Y+.17,0,w+.62,.27,w+.62,wood);
  F.roof(Y+h*.75,w+3,w+3,1.26,0x28414a,1);
 }
 F.box(0,25.6,0,.22,4,.22,brass);
 for(let i=0;i<5;i++)F.orb(0,24.4+i*.6,0,.69-.12*i,.31,.69-.12*i,brass)
}
function teaHouse(){
 let {x,y,z}=site,e=edges.at(-1),a=atan2(e.dx,-e.dz),F=new Frame(x,y,z,a);
 F.box(0,-.22,0,11.8,.44,9,wood);
 for(let i=-5;i<=5;i++)F.box(i,-.024,0,.974,.05,9,tint(0xa4673f,range(.8,1.2)));
 for(let j of signs)for(let i of [-5,-2,2,5]){
  F.box(i,-4,j*3.7,.35,8,.35,dark);
  F.box(i,2,j*3.7,.36,4,.36,red);F.lamp(i,3,j*4,.32)
 }
 F.box(0,2,-4,10,4,.2,wood);F.box(0,2,-3.85,8.9,2.9,.13,0xffbc58,lightless);
 for(let i=-8;i<=8;i++)F.box(i*.54,2,-3.73,.083,3.1,.08,dark);
 for(let i of [1,2.68])F.box(0,i,-3.7,9.2,.12,.13,dark);
 for(let i of signs){
  F.box(3.1*i,.84,0,2,.14,1.4,0xaa542a);F.box(3.1*i,.4,0,.3,.8,.44,dark);
  for(let j of signs){
   F.box(i*3.1,.32,j*1.3,1.3,.64,.43,wood);
   F.orb(i*3.1,.99,j*.41,.12,.094,.12,white)
  }
  F.orb(i*3.1,1.09,0,.25,.2,.23,0x78402e);F.beam([i*3.1,1.1,0],[i*3.1+.36,1.24,0],.094,0x78402e);
  F.cloth(i*3.5,3.71,3.72,3.3,1.1,0x923720)
 }
 F.box(0,.51,-2.4,3.3,1,.87,0x6a3525);
 F.box(0,1.05,-2.4,3.6,.14,1.02,0xc4783e);
 for(let i of signs){
  F.box(i*1.44,.57,-1.94,.11,1,.12,brass);
  for(let j=0;j<3;j++){
   F.orb(i*(.75+.27*j),1.19,-2.28,.112,.087,.112,0xe3e2be);
   F.box(i*(.75+.27*j),1.17,-2.28,.16,.035,.16,0x475765)
  }
  F.lamp(i*1.63,2.78,-2.78,.32);
  F.box(i*1.63,3.59,-2.78,.045,.97,.045,dark)
 }
 F.orb(0,1.37,-2.4,.36,.27,.35,0x406e68,12);F.orb(0,1.61,-2.4,.24,.07,.23,0x8eb09a,10);
 F.orb(0,1.71,-2.4,.062,.065,.063,brass);
 F.beam([-.19,1.32,-2.4],[-.54,1.57,-2.4],.135,0x648877);
 for(let i=0;i<8;i++){
  let p=a=>[.35+.22*cos(a),1.4+.2*sin(a),-2.4];
  F.beam(p(i*PI/4),p((i+1)*PI/4),.062,0x447164)
 }
 F.roof(4,13,10,2.2,roofInk,1);F.box(0,6,0,5.6,1.5,4,red);F.roof(6.65,8,6,1.6,roofInk,1)
}
function masonry(){
 let stone=0x8c7860;
 for(let x=-92;x<92;x+=3.1){
  let z=river(x)-2;if(!roadClear(x,z,3.7))continue;
  let F=new Frame(x,0,z,atan2(river(x+1)-river(x-1),2));
  F.box(0,.26,0,3.25,2.66,1.2,tint(stone,range(.74,1.04)));
  F.box(0,1.57,0,3.15,.18,1.44,0xb09b76);
 }
 for(let e of edges){
  if(e===bridge)continue;
  let F=new Frame(e.a,e.y,e.b,atan2(e.dz,e.dx));
  for(let i=0;i<e.l;i+=1.44)for(let k of signs){
   let y=at(e.s+i).y-e.y-.42,[x,,z]=F.p(i,0,k*3.92),h=ht(x,z)-e.y;
   if(h<y+.42||edges.some(q=>q!==e&&roadAt(x,z,q)[0]<3.4))continue;
   let l=min(5,h-y+.52);
   let col=tint(stone,range(.8,1.22)),[X,,Z]=F.p(i,0,k*2.73);
   if(nearSpur(X,Z,2.65,e.y+y,e.y+y+l+.11))continue;
   F.box(i,y+l*.5,k*2.73,1.51,l,.9,col);
   F.box(i,y+l,k*2.73,1.52,.22,1.05,0xb59973);
   for(let j=.65;j<l;j+=.62)F.box(i,y+j,k*2.26,1.46,.038,.042,0x55483c)
  }
 }
}
function stairs(extra=false){
 for(let e of extra?spur:edges){
  let F=new Frame(e.a,e.y,e.b,atan2(e.dz,e.dx)),is=e===bridge,first=e===edges[0],w=is?4.15:extra?3.04:3.66;
  const meets=(X,Z,r,y,height)=>edges.some(q=>q!==e&&roadAt(X,Z,q)[0]<r&&abs(roadAt(X,Z,q)[2]-e.y-y)<height)||
   spur.some(q=>q!==e&&roadAt(X,Z,q)[0]<max(1.58,r)&&abs(roadAt(X,Z,q)[2]-e.y-y)<1.95);
  const Y=t=>e.rise*sat((t-e.start)/e.u);
  if(first){
   F.box(2,-.26,0,10,.48,6.8,wood);
   for(let i=0;i<25;i++)F.box(i*.4-2.8,-.045,0,.385,.1,6.86,tint(0xad7246,range(.76,1.1)));
   for(let k of signs)for(let i=-2;i<8;i+=3){F.box(i,-.94,3.1*k,.34,3.4,.34,wood);F.box(i,.51,3.1*k,.39,.13,.39,0xc2975e);F.lamp(i,1.04,3.1*k,.23)}
  }else F.box(0,-.335,0,2.56,.65,2.56,dark);
  if(is){F.box(0,-.19,0,3.72,.36,3.72,wood);
   F.box(15,-.212,0,30,.062,.42,dark);
   for(let i=0;i<75;i++)F.box((i+.5)*.4,-.099,0,.384,.205,w,tint(0xab6037,range(.81,1.13)));
   for(let k of signs){
    F.box(15,-.45,k*1.47,30,.48,.36,wood);
    F.box(15,-.16,k*2.08,30,.31,.18,red);
    for(let j of [3,9,21,27]){
     F.box(j,-5.81,k*1.47,.48,10.7,.48,wood);
     for(let s of signs)F.beam([j,-3.6,k*1.47],[j+s*3.4,-.52,k*1.47],.32,wood);
    }
    for(let i=1;i<=9;i++){
     let x=i*3;
     F.box(x,1.87,k*1.91,.24,3.78,.24,red);
     F.box(x,3.18,k*1.91,.68,.22,.4,brass);
     if(i<10)F.lamp(x+1.5,2.62,k*2.08,.32);
    }
    F.box(15,3.46,k*1.88,30,.37,.26,red);
    F.box(15,3.36,k*2.03,30,.05,.055,brass);
    for(let i=6;i<=54;i++)F.box(i*.5,.45,k*1.86,.08,.88,.08,red)
   }
   for(let x=0;x<=30;x+=3)F.box(x,3.45,0,.23,.3,4.64,wood);
   F.roof(3.75,31.2,5.65,1.36,0x253a45,1,15);
   F.box(15,5.05,0,4.8,1,3.68,red);
   F.roof(5.46,7,6.65,1.73,0x30434b,1,15)
  }else{
   if(!first)F.box(0,-.056,0,2.56,.11,2.56,0xb18155);
   if(!first){
    for(let j=0;j<16;j++){
     let p=(i,r,h)=>F.p(r*cos(i*PI/8),h,r*sin(i*PI/8));
     lit.quad(p(j,1.98,-.014),p(j+1,1.98,-.014),p(j+1,.4,-.014),p(j,.4,-.014),0x95623c);
     lit.quad(p(j,1.98,-.014),p(j+1,1.98,-.014),p(j+1,1.98,-.36),p(j,1.98,-.36),wood);
    }
   }
   if(extra){
    for(const [x,y,l] of [[e.start/2,0,e.start],[e.l-e.end/2,e.rise,e.end]])
     F.box(x,y-.176,0,l+.04,.32,2.59,0x957357);
    if(e!==spur[0])for(const k of signs){
     const [X,,Z]=F.p(k*.81,0,.88),h=max(.45,e.y-cutHeight(X,Z)+.58);
     F.box(k*.81,-h/2-.18,.88,.27,h,.27,wood)
    }
   }
   let t=e.u/e.steps;
   for(let i=0;i<e.steps;i++){
    let x=e.start+(i+.5)*t,y=Y(x),c=first?0xbd8053:extra?0x9da89c:0xc29974;
    F.box(x,y-.24,0,t+.011,.48,w,tint(c,range(.79,1.14)));
    F.box(x-t*.465,y-.066,0,.072,.125,w+.045,extra?0x426562:0x885132);
   }
   for(let k of signs)F.beam([e.start,-.47,1.38*k],[e.l-e.end,e.rise-.47,1.38*k],.26,wood,.42);
  }
  let l=is?3:e.start,r=is?e.l-3:e.l-e.end,count=ceil((r-l)/2.65);
  for(let k of signs){
   for(let i=0;i<=count;i++){
    let x=mix(l,r,i/count),y=Y(x),z=k*(w/2-.18),[X,,Z]=F.p(x,0,z);
    if(!is&&meets(X,Z,1.62,y,2))continue;
    F.box(x,y+.37,z,.139,1.38,.139,extra?0x215853:red);F.box(x,y+1.04,z,.2,.105,.2,brass);
    if(!is){
     let h=max(.34,e.y+y-cutHeight(X,Z)+.68);
     if(i%2===0&&(extra||!nearSpur(X,Z,1.82,e.y+y-h,e.y+y)))F.box(x,y-h/2,z,.24,h,.24,wood);
     if(i%4===1){F.box(x,y+1.46,z,.11,1.12,.11,wood);F.lamp(x,y+2.05,z,.235,extra?0xffc463:0xff8a26)}
    }
   }
   let clear=t=>{let [X,,Z]=F.p(t,0,k*(w/2-.18));return !meets(X,Z,1.5,Y(t),1.5)};
   let lo=l,hi=r;
   while(lo<hi&&!clear(lo))lo+=.2;
   while(lo<hi&&!clear(hi))hi-=.2;
   if(hi>lo)for(let j of [.42,.93])F.beam([lo,Y(lo)+j,k*(w/2-.18)],[hi,Y(hi)+j,k*(w/2-.18)],.106,is?red:wood)
  }
 }
}
function mill(){
 const {x,z}=landmarks[0];
 for(let k of signs){
  O.box(x,1.5,z+k*.96,.43,4,.45,dark);
  O.beam([x-2,0,z+k*.96],[x,3.5,z+k*.96],.31,wood);
  O.beam([x+2,0,z+k*.96],[x,3.5,z+k*.96],.31,wood);
 }
 O.box(x,3.3,z,.45,.45,2.86,wood);
 wheel=group();wheel.position.set(x,3.3,z);
 for(let i=0;i<28;i++){
  let a=TAU*i/28,b=TAU*(i+1)/28,p=(t,r,k)=>[cos(t)*r,sin(t)*r,k];
  for(let k of [-.62,.62]){
   for(let r of [2.92,3.5])O.beam(p(a,r,k),p(b,r,k),.165,0x954323);
   if(i%2===0)O.beam(p(a,.2,k),p(a,3.52,k),.113,wood);
  }
  O.beam(p(a,3,0),p(a,3.73,0),1.42,0xbb6534,.095);
 }
 flush()
}
function ground(){
 let rows=[],dx=1.55;
 for(let j=0;j<=80;j++){
  let z=-73+dx*j,row=[];rows.push(row);
  for(let i=0;i<=130;i++){
   let x=(i-65)*dx,y=ht(x,z);
   row.push([x,cutHeight(x,z,y),z,y]);
   if(i*j===0)continue;
   let a=row[i-1],b=rows[j-1][i-1],c=rows[j-1][i],s=max(abs(a[3]-y),abs(c[3]-y));
   let col=s>1.15?0x69594f:y<2?0x937354:pick([0x666737,0x677742,0x68713e,0x536338]);
   let hue=tint(col,range(.78,1.15));
   if([a,b,c,row[i]].some(q=>q[1]<q[3]-.08))hue=0x776454;
   lit.quad(a.slice(0,3),b.slice(0,3),c.slice(0,3),row[i].slice(0,3),hue);
  }
 }
}
function forest(){
 for(let i=0;i<2530;i++){
  let x=range(-97,97),z=range(-61,37),y=ht(x,z);
  if(y<1||!roadClear(x,z,3.7)||hypot(x-site.x,z-site.z)<8||plots.some(q=>hypot(q.x-x,q.z-z)<4.12)||landmarks.some(q=>hypot(x-q.x,z-q.z)<5))continue;
  let h=range(2.5,7.8),c=pick([0x246258,0x304f3c,0x456643,0x516432,0x5d702c,0xc83c14,0xe15a17,0xff971c]);
  if(nearSpur(x,z,4.1)||cutHeight(x,z)<y-.2){for(let j=0;j<4;j++)random();continue}
  O.box(x,y+h*.3-1,z,.24,h*.81+2,.21,dark);
  for(let j=0;j<4;j++){
   let r=h*range(.17,.285),a=j*2.12;
   O.orb(x+cos(a)*h*.21,y+h*(.57+j*.098),z+sin(a)*h*.21,r,r*1.22,r,tint(c,.68+j*.17),5);
  }
 }
}
function junk(x,z,a,size,sail){
 let F=new Frame(x,0,z,a),l=size;
 for(let k=-4;k<=4;k++){
  let t=k*.21;
  F.box(t*l,.29+t*t*l*.037,0,l*.217,.56,l*(.37-.33*t*t),k%2?0x77432e:wood);
 }
 for(let k of signs){
  for(let j=-4;j<=4;j++){
   let p=t=>[t*l,.58+t*t*l*.046,k*l*(.19-.15*t*t)];
   F.beam(p(j*.21),p((j+1)*.21),.12,0xb4753d);
  }
  F.box(k*l*.84,1.06,0,.095,1.2,.1,wood);
  F.lamp(k*l*.84,1.71,0,.25,0xffb332);
 }
 F.box(-l*.27,1,0,l*.74,1.3,l*.29,wood);
 F.box(-l*.27,1.25,0,l*.65,.47,l*.303,0xffbf57,lightless);
 for(let i=0;i<6;i++)F.box(l*(-.59+i*.134),1.16,0,.084,.73,l*.317,dark);
 F.box(-l*.27,1.7,0,l*.82,.22,l*.39,roofInk);
 if(sail){
  F.box(l*.21,l*.67,0,.15,l*1.4,.15,wood);
  let p=(t,k)=>[l*(.21+k*(.36-.14*t)-.14*t*t),l*(.22+1.12*t+k*(t-.5)*.14),l*(k*.09+.18*sin(t*PI))];
  for(let i=0;i<8;i++){
   let t=i/8,u=(i+1)/8;
   lightless.quad(F.p(...p(t,-1)),F.p(...p(t,1)),F.p(...p(u,1)),F.p(...p(u,-1)),i%2?0xc44320:0xde5627);
   F.beam(p(t,-1),p(t,1),.073,dark);
  }
 }
}
function wharf(){
 junk(29,61,-.26,7.9,true);junk(-47,59,.18,6.2,true);junk(plan.dock+6,nodes[0].z+3.4,-.66,4.6,false);
 junk(57,50,.31,5,false);junk(-7,71,.44,4.2,false);
 for(let i=0;i<79;i++){
  let x=range(-88,88),z=river(x)+range(4,39);
  if(hypot(x-plan.dock,z-nodes[0].z)<6)continue;
  O.box(x,.08,z,.69,.12,.64,red);
  O.orb(x,.31,z,.26,.31,.26,0xffb83c,6,lightless);lanterns.push([x,.31,z,.33])
 }
}
// Small vendors sit outside the clear stair width. Standing lanterns span the route.
function bazaar(){
 let old=state;state=seed+256;
 for(let e of edges.slice(4)){
  let F=new Frame(e.a,e.y,e.b,atan2(e.dz,e.dx));
  for(let i=6;i<e.l-5;i+=11.5){
   let Y=at(e.s+i).y-e.y,k=random()>.5?-1:1;
   if(i>8){
    for(let j of signs)F.box(i,Y+1.62,j*1.88,.095,4.5,.095,wood);
    for(let m=-3;m<=3;m++){
     let p=n=>[i,Y+3.45+.055*n*n,n*.55];
     if(m<3)F.beam(p(m),p(m+1),.035,dark);
     if(m%2===0)F.lamp(i,p(m)[1]-.33,m*.55,.19,m===0?0xffad40:0xfe5022)
    }
   }
   let [x,y,z]=F.p(i,Y,3.15*k);
   if(edges.some(q=>q!==e&&roadAt(x,z,q)[0]<4.7)||hypot(site.x-x,site.z-z)<7)continue;
   let S=new Frame(x,y,z,atan2(e.dz,e.dx)+(k>0?PI:0));
   S.box(0,-.14,0,4.35,.3,2.3,wood);
   for(let j of signs){
    S.box(j*1.91,.44,.67,.13,5.38,.13,dark);
    S.lamp(j*1.93,2.32,.91,.23)
   }
   S.box(0,.54,.65,3.95,1.12,.68,0x964a26);
   S.box(0,1.13,.65,4.19,.15,.88,0xdf9250);
   S.box(0,2.82,0,4.23,.13,1.28,wood);
   S.cloth(0,2.91,.16,4.52,1.41,pick([0xb83318,0xd36d24,0x197176,0x9f3320]));
   for(let m=-2;m<=2;m++){
    S.orb(m*.69,1.29,.61,.36,.14,.32,0xb67943);
    let c=pick([0xff9813,0xd4421b,0xd89f30,0x699533]);
    for(let n=0;n<5;n++)S.orb(m*.69+.19*cos(n*1.9),1.42+random()*.1,.68+.2*sin(n*1.9),.115,.125,.115,c,5)
   }
  }
 }
 state=old
}

// Continue the timber balustrade around the exposed side of each new turn.
function landingRails(){
 for(let i=0;i<spur.length-1;i++){
  const e=spur[i],F=new Frame(e.c,e.y+e.rise,e.d);
  const start=[PI,1.5*PI,0][i],sweep=i===2?3*PI/4:PI/2,n=i===2?6:4;
  const rim=(j,h)=>[1.76*cos(start+sweep*j/n),h,1.76*sin(start+sweep*j/n)];
  for(let j=0;j<=n;j++){
   const [x,,z]=rim(j,0);
   if(j%2===0){
    F.box(x,.37,z,.14,1.19,.14,0x215853);
    F.box(x,.97,z,.2,.1,.2,brass)
   }
   if(j<n)for(const y of [.39,.89])F.beam(rim(j,y),rim(j+1,y),.095,wood)
  }
  const [x,,z]=rim(n/2,0);
  F.box(x,.99,z,.096,1.95,.096,dark);F.lamp(x,2.08,z,.22,0xffb340)
 }
}
let grow=[],cityTime=0;
function assemble(p,n){
 let then=performance.now();landscape(p,n);route();lots();
 let previous=world;world=new T.Group();scene.add(world);if(previous)dispose(previous);meshGroup=world;lanterns=[];smoke=[];cloths=[];grow=[];
 group();ground();masonry();
 gates=routeInk=bridgeInk=null;let rd=group();stairs();bazaar();mill();rd.add(wheel);
 if(spur.length){
  let saved=state;
  const lane=group(rd);lane.name='回岚梯';
  stairs(true);landingRails();flush();state=saved;deckDetails(rd)
 }
 group();forest();wharf();
 let monuments=group();towerBuild();teaHouse();rd.add(monuments);
 let sorted=plots.slice().sort((a,b)=>b.z-a.z);
 for(let i=0;i<sorted.length;i++){if(i%10===0)grow.push(group());house(sorted[i])}
 flush();
 grow.unshift(rd);cityTime=performance.now()-then;
}

// Temporary timber gates sit on the deck only. Two batches are reused on every seek.
let gates,routeInk,bridgeInk;
function deckDetails(rd){
 gates=routeInk=bridgeInk=null;
 if(!spur.length)return;
 gates=group(rd);gates.name='风雨桥 · 临时木栅';
 for(const k of signs){
  const F=new Frame(bridge.a+15+k*13,bridge.y,bridge.b,-k*PI/2);
  for(const j of signs){
   F.box(j*1.64,1.06,0,.19,2.12,.21,dark);
   F.box(j*1.64,2.08,0,.27,.17,.29,brass);
   F.orb(j*1.64,1.79,.18,.16,.24,.16,0xff4923,8,lightless);
   F.box(0,.85+.54*j,0,3.8,.17,.17,red);
   F.beam([-1.55,.29,j*.11],[1.55,1.46,j*.11],.13,brass,.15);
   for(let i=1;i<=5;i++)F.box(j*i*.29,.84,0,.115,1.08,.1,wood)
  }
  F.box(0,.9,.2,.98,.98,.1,0x8a2e20);
  for(const j of signs)F.beam([-.34,.9+j*.34,.26],[.34,.9-j*.34,.26],.094,white,.115)
 }
 flush();gates.visible=false;
 // Inlaid chevrons at both mouths. Their colours match the review trail.
 for(const e of [roads[1],spur[0],spur.at(-1)]){
  const F=new Frame(e.a,e.y,e.b,atan2(e.dz,e.dx));
  const last=e===spur.at(-1),t=last?e.l-1.7:1.14,dir=last?-1:1;
  for(const j of signs)F.beam([t-.27*dir,(last?e.rise:0)+.027,j*.4],
    [t+.15*dir,(last?e.rise:0)+.027,0],.105,e.id===1?brass:0x38d9bc,.036)
 }
 flush();
 routeInk=group(rd);
 for(const e of [roads[1],...spur,...roads.slice(2,5)]){
  if(e===roads[2])bridgeInk=group(routeInk);
  const F=new Frame(e.a,e.y,e.b,atan2(e.dz,e.dx)),color=spur.includes(e)?0x52ffeb:0xffaa34;
  for(let j=.32;j<e.l;j+=.64){
   const h=e.rise*sat((j-e.start)/e.u)+.24;
   F.box(j,h,0,.49,.083,.27,color,lightless)
  }
 }
 flush();routeInk.visible=false
}
