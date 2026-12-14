const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),
 dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>mul(a,1/(Math.hypot(...a)||1)),
 cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function buildRoom(part=0){
 let v=[],r=randomStream(391),origin=[0,0,0],angle=0;
 const wood=0x673927,oak=0x965530,ebony=0x331d1c,brass=0xeaa552,gilt=0xffcb70,crimson=0x9d2419,black=0x291820,teal=0x146166,matte=0xdeb77c;
 const rgb=m=>[(m>>16)/255,((m>>8)&255)/255,(m&255)/255];
 function rot([x,y,z]){return [Math.cos(angle)*x+Math.sin(angle)*z,y,-Math.sin(angle)*x+Math.cos(angle)*z]}
 function pt(p){return add(rot(p),origin)}
 function place(x,y,z,a,fn){let save=origin;origin=pt([x,y,z]);angle+=a;fn();origin=save;angle-=a}
 function quad(a,b,c,d,m,k=0,ns){
  const n=norm(cross(sub(b,a),sub(c,a))),col=rgb(m);
  for(let i of [0,1,2,0,2,3])v.push(...pt([a,b,c,d][i]),...rot(ns?ns[i]:n),...col,k)
 }
 function box(x,y,z,w,h,d,m,k=0){
  let a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2],c=[x+w/2,y+h/2,z-d/2],e=[x-w/2,y+h/2,z-d/2],
  A=[a[0],a[1],z+d/2],B=[b[0],b[1],z+d/2],C=[c[0],c[1],z+d/2],E=[e[0],e[1],z+d/2];
  quad(A,B,C,E,m,k);quad(b,a,e,c,m,k);quad(B,b,c,C,m,k);quad(a,A,E,e,m,k);quad(E,C,c,e,m,k);quad(a,b,B,A,m,k)
 }
 function rod(a,b,r1,m,k=0,r2=r1,n=10){
  let dir=norm(sub(b,a)),h=norm(cross(dir,Math.abs(dir[1])>.98?[1,0,0]:[0,1,0])),l=cross(dir,h);
  const ring=i=>add(mul(h,Math.cos(i*Math.PI*2/n)),mul(l,Math.sin(i*Math.PI*2/n)));
  for(let i=0;i<n;i++){
   let u=ring(i),w=ring(i+1),A=add(a,mul(u,r1)),B=add(a,mul(w,r1)),C=add(b,mul(w,r2)),D=add(b,mul(u,r2));
   quad(A,B,C,D,m,k,[u,w,w,u]);
   if(n>6){quad(a,B,A,a,m,k);quad(b,D,C,b,m,k)}
  }
 }
 const post=(x,y,z,h,d,m,k=0,D=d,n=10)=>rod([x,y,z],[x,y+h,z],d,m,k,D,n);
 const beam=(a,b,y,z,d,m,k=0)=>rod([a,y,z],[b,y,z],d,m,k,d,18);
 if(part){
  const d=part===1?R:.131;
  beam(-7.66,7.66,0,0,d,part===1?oak:ebony);
  for(let f of [-1,1]){
   for(let x of [6.48,6.59,7.32,7.53])beam(f*x,f*(x+.067),0,0,d+.017,brass,1);
   beam(f*7.66,f*7.89,0,0,d*.7,gilt,1);beam(f*7.88,f*7.96,0,0,d*.92,brass,1);
   if(part===1)post(f*7.5,0,0,11,.026,brass,1);
  }
  return new Float32Array(v)
 }
 for(let i=-24;i<24;i++){
  let x=i*.52+.26;
  for(let j=-1;j<4;j++)box(x,-.082,j*8-6+(i%3)*1.2,.515,.16,7.99,[0x905b40,0x79452e,0x995f42,0x895134][Math.floor(r()*4)],3);
 }
 box(0,-.2,1,25,.2,34,ebony);box(0,14.8,1,25,.35,33,wood);
 function lattice(width,back){
  box(0,6.5,-.17,width,13,.18,0xffd993,2);
  for(let y of [0,2.15,7.4,12.4])box(0,y,.02,width,.26,.26,wood);
  for(let y of [2.5,3,6.62,7.09,7.8,8.25,11.6,12.05])box(0,y,.035,width,.063,.11,oak);
  for(let j=-6;j<=6;j++){
   const x=j*width/12;
   box(x,6.5,.05,j%3?.063:.17,12,.16,wood)
   if(j<6){
    for(let y of [2.76,6.84,8.01,11.81])box(x+width/24,y,.05,.051,.52,.14,oak);
    for(let y of [3,8.25])for(let f of [1,-1]){
     let a=x+(f>0?0:width/12);
     for(let g of [1,-1]){
      let h=y+(g>0?0:3.35);
      rod([a,h+g*.25,.05],[a+f*.23,h,.05],.039,wood,0,.039,4)
     }
    }
   }
  }
  box(0,1,.04,width,2,.25,back?oak:wood)
 }
 for(let f of [-1,1])place(11.68*f,0,2,-f*Math.PI/2,()=>{
  for(let i=-1;i<=1;i++)place(i*9.5,0,0,0,()=>{
   if(f<0)lattice(9.5,false);else {
    box(0,6.7,-.15,9.5,13.4,.25,0x774333);
    for(let x=-4.5;x<5;x+=.5)box(x,6,.02,.07,12,.12,wood)
   }
  })
  for(let i=-2;i<2;i++){
   let x=i*8+4;
   post(x,0,.31,14.4,.32,ebony);for(let y of [.3,6.4,12.8])post(x,y,.31,.18,.37,brass,1)
  }
  for(let y of [6.2,12.75]){
   box(0,y,.6,29,.41,1.73,ebony);box(0,y+.16,1.45,29,.08,.09,oak);
   box(0,y+1.35,1.3,29,.12,.15,wood);
   for(let i=-21;i<=21;i++)box(i*.68,y+.7,1.3,.07,1.37,.07,ebony)
  }
 })
 place(0,0,-12,0,()=>{
  box(0,7,-.4,24,14,.42,black);
  for(let i=-1;i<=1;i++)place(i*7.6,0,.22,0,()=>lattice(7.38,true))
  for(let x of [-11.4,-3.8,3.8,11.4])post(x,0,.72,14,.36,ebony);
  for(let y of [5.8,12.6])box(0,y,1,24,.49,1.5,ebony)
 })
 for(let z=-11;z<17;z+=4){
  box(0,13.57,z,24,.48,.48,ebony);box(0,13.29,z,23,.07,.52,oak)
 }
 for(let f of [-1,1]){
  post(8.35*f,0,-.7,14,.31,0x572422);
  for(let y of [0,.28,1,10.6,11.24,11.5])post(8.35*f,y,-.7,.1,.34,brass,1)
  for(let z of [-.7,-9]){
   rod([8.35*f,9.81,z],[6.09*f,12.38,z],.15,wood);
   for(let i=0;i<4;i++)box(8.35*f,11.33+i*.24,z,1.15+i*.85,.2,.82,i%2?wood:ebony)
  }
  for(let x of [6.3,7.57])post(f*x,11.55,0,2.55,.04,brass,1)
  // stage ropes
  for(let j=0;j<4;j++)post(f*(7.98+j*.11),.22,-.1+j*.14,13.2,.021,matte)
 }
 box(0,12.43,-.7,23,.58,.8,ebony);box(0,12.25,-.28,23,.055,.07,brass,1)
 for(let x=-6.1;x<=6.2;x+=.51)post(x,11.42,0,.46,.027,gilt,1)
 // upholstered chairs
 function chair(){
  for(let f of [-1,1]){
   for(let z of [-.32,.32]){let x=f*.366;post(x,.02,z,z<0?1.51:.83,.047,wood,0,.039,7);post(x,.04,z,.069,.053,brass,1,.05,6)}
   box(f*.36,.285,0,.056,.074,.68,oak);box(f*.376,.88,0,.09,.077,.8,oak);
   post(f*.36,.62,.295,.29,.042,oak,0,.042,6);
   rod([f*.37,1.51,-.32],[f*.45,1.61,-.34],.05,oak,0,.042,6)
  }
  box(0,.53,0,.88,.13,.82,wood);box(0,.625,0,.81,.088,.76,crimson,4);
  box(0,.546,.416,.82,.022,.015,brass,1);box(0,1.15,-.34,.57,.79,.083,wood);
  box(0,1.15,-.287,.46,.714,.064,0xae3024,4)
  for(let f of [-1,1])box(.25*f,1.16,-.25,.015,.705,.02,brass,1)
  rod([0,1.25,-.27],[0,1.25,-.244],.082,brass,1,.08,8)
  box(0,1.558,-.33,.925,.081,.125,oak);box(0,1.59,-.266,.8,.018,.018,gilt,1)
 }
 for(let j=0;j<4;j++)for(let i=-4;i<=4;i++){
  let x=i*1.3+(j%2)*.25;place(x,0,-3.1-j*1.99+.033*x*x,-x*.044,chair)
 }
 function lantern(x,y,z,s){
  place(x,y,z,0,()=>{
   post(0,0,0,14-y,.022,ebony);
   for(let f of [-1,1]){
    post(0,0,0,s*.55*f,.45*s,0xff6023,5,.29*s,16)
    post(0,f*.55*s,0,.118*s*f,.295*s,brass,1)
    for(let j=0;j<6;j++)post(0,j*s*.087*f,0,.014*s,(.46-j*.025)*s,crimson)
   }
   post(0,-.66*s,0,-.22*s,.03*s,gilt,1);post(0,-.87*s,0,-.49*s,.064*s,crimson,0,.129*s);
  })
 }
 for(let f of [-1,1]){lantern(f*9.23,8.83,2.4,1.19);lantern(f*8.7,6.87,-4,.82);lantern(f*6.58,5.52,-9,.73)}
 // tailor's forms, wide draped sleeves and crossed collars
 function dress(x,z,a,m){
  place(x,0,z,a,()=>{
   post(0,.02,0,.08,.49,wood);post(0,.08,0,.97,.058,oak);
   post(0,2.05,0,.3,.116,matte);post(0,2.35,0,.085,.08,brass,1,.033)
   for(let j=0;j<48;j++){
    let panel=(t,h,w)=>[Math.sin(t)*w*(1+.05*Math.cos(12*t)),h,Math.cos(t)*w*.72*(1+.09*Math.cos(12*t))];
    const levels=[[.24,.475],[.3,.468],[.338,.465],[.36,.463],[1.36,.22],[1.474,.219],[1.51,.23],[1.89,.32],[2.046,.39],[2.14,.138],[2.24,.133]];
    for(let l=1;l<levels.length;l++){
     let t=j*Math.PI/24,T=(j+1)*Math.PI/24,b=levels[l-1],d=levels[l],g=[1,3,6,10].includes(l);
     quad(panel(t,...b),panel(T,...b),panel(T,...d),panel(t,...d),g?brass:l===5?ebony:m,g?1:4)
    }
   }
   for(let f of [-1,1]){
    rod([f*.289,1.81,0],[f*.746,1.36,0],.25,m,4,.347,16)
    rod([f*.748,1.36,0],[f*.787,1.32,0],.354,brass,1,.354,16)
    rod([f*.787,1.32,0],[f*.855,1.25,0],.351,ebony,0,.34,16)
    rod([f*.12,2.14,.077],[0,1.83,.25],.032,gilt,1)
    rod([0,1.83,.25],[-.194,1.5,.127],.033,brass,1)
    for(let j=0;j<4;j++)post(.09*f,.32, .345-j*.016,.82,.008,brass,1,.006,5)
   }
  })
 }
 dress(6.32,5.02,-.45,crimson);dress(7.83,4.13,-.77,teal);dress(-7.76,2.8,.62,0xc5703a);
 for(let f of [-1,1])place(f*9.58,0,1.7,-f*1.57,()=>{
  beam(-3,3,3.15,0,.064,brass,1)
  for(let i=-4;i<=4;i++){
   let x=i*.63,m=[crimson,teal,0xc46529,0xb79858,0x553657][(i+5)%5];
   post(x,.54,0,2.44,.342,m,4,.215);post(x,2.98,0,.17,.036,brass,1);post(x,.62,0,.061,.35,brass,1)
  }
 })
 place(-5.83,0,6.33,.21,()=>{
  box(0,1.11,0,4.13,.196,1.85,wood);box(0,1.215,0,4.16,.05,1.9,oak)
  for(let f of [-1,1])for(let g of [-1,1])box(f*1.79,.55,g*.71,.18,1.11,.18,wood);
  for(let i=0;i<7;i++){
   let x=r()*1.4-1.9,z=r()-.5,h=.22+r()*.49;
   post(x,1.23,z,h,.105,oak);post(x,1.27,z,h-.09,.126,[brass,crimson,matte,teal][i%4],4)
  }
  for(let i=0;i<3;i++)beam(.11,1.8,1.415+(i===2?.29:0),(i-1)*.34,.16,[teal,crimson,brass][i],4);
  box(-.27,1.26,.11,.83,.021,1.44,matte)
  post(-1.52,1.24,.57,.48,.135,teal);
  for(let i=0;i<12;i++)rod([-1.52,1.65,.57],[-1.52+r()*.53-.265,1.99+r()*.4,.38+r()*.31],.013,oak)
 })
 return new Float32Array(v)
}
