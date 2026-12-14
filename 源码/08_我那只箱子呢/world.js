'use strict'
function createWorld(canvas, sky, aircraft){
const {P,E,by,gates,flights,sample}=SIO
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true})
if(!gl)throw Error('请启用浏览器 WebGL 2 硬件加速')
const program=gl.createProgram()
function shader(type,src){
 const s=gl.createShader(type)
 gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
}
shader(gl.VERTEX_SHADER,`
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 rgb;
layout(location=2) in vec2 tex;
uniform vec3 eye,side,up,dir;
uniform vec2 lens;
out vec3 color,world;
out vec2 uv;
out float dist;
void main(){
 vec3 p=point-eye;
 float d=dot(p,dir);
 gl_Position=vec4(dot(side,p)*lens.x,dot(up,p)*lens.y,d*1.0003-.15,d);
 world=point;dist=d;color=rgb;uv=tex;
}`)
shader(gl.FRAGMENT_SHADER,`
precision highp float;
in vec3 color,world;
in vec2 uv;
in float dist;
uniform sampler2D atlas;
uniform vec3 focus,eye,dir;
uniform float cut;
out vec4 pixel;
void main(){
 if(uv.x < -1.5){
   vec2 d=vec2(uv.x+3.,uv.y);
   float radius=dot(d,d);
   if(radius>1.||dist<1.3)discard;
   float opacity=.16*exp(-3.9*radius)+.33*exp(-16.*radius)+.39*exp(-90.*radius);
   pixel=vec4(color,opacity);return;
 }
 vec3 col=color;
 if(uv.x>=0.)col*=texture(atlas,uv).rgb;
 if(cut>0.0 && dist<cut-.73 && world.y>focus.y-.96 && distance(world,focus)>0.93){
   float radial=length(cross(world-eye,normalize(focus-eye)));
   float a=smoothstep(.88,1.34,radial)*smoothstep(0.0,1.4,dist);
   if(focus.z<2.0)a*=smoothstep(cut-3.6,cut-1.0,dist);
   if(a<.06 || fract(gl_FragCoord.x*.75488+gl_FragCoord.y*.56984)>a)discard;
 }
 float x=world.x,y=world.y,z=world.z;
 if(y<13.25){
  float v=mod(x+3.5,7.)-3.5;
  float lamp=exp(-.20*v*v-.7*pow(abs(mod(y+.45,6.6)-5.85),2.)-.04*(z+4.)*(z+4.));
  float wash=exp(-.8*abs(z-4.)-.32*min(abs(y-7.6),abs(y-1.0)));
  float glow=exp(-.72*abs(mod(y+.82,6.6)-6.33)-.09*v*v);
  float band=exp(-1.2*abs(abs(x)-17.)-.43*abs(y-10.));
  float ao=.71+.29*smoothstep(.02,.46,mod(y+.01,6.6));
  col*=ao;
  col+=vec3(.16,.41,.5)*lamp+vec3(.012,.054,.082)*wash+vec3(.05,.16,.21)*glow+vec3(.16,.06,.004)*band;
  if(y<.04||abs(y-6.6)<.03){
   float light=exp(-.7*abs(z-5.)-.32*abs(v));
   col+=vec3(.24,.13,.04)*light;
  }
  col=mix(col,vec3(.05,.15,.23),clamp((-z-2.)*.034,0.,.38));
 }else{
  float sun=exp(-.013*(x-15.)*(x-15.));
  col+=vec3(.24,.125,.04)*sun;
  if(y<13.51) {
    float shadow=smoothstep(.1,.18,abs(mod(x+z*.54+1.5,3.)-1.5));
    col*=.74+.26*shadow;
  }
  col+=vec3(.09,.036,.026)*clamp((-z+3.)*.1,0.,1.);
 }
 pixel=vec4(col,1.);
}`)
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
const U={}
for(const k of ['eye','side','up','dir','lens','focus','cut'])U[k]=gl.getUniformLocation(program,k)
const texture=gl.createTexture(), sheet=document.createElement('canvas')
sheet.width=2048;sheet.height=2048
const ctx=sheet.getContext('2d'),labels=new Map()
gl.bindTexture(gl.TEXTURE_2D,texture)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
let dirty=false
function tile(text,bg,ink){
 const key=text+bg+ink
 if(labels.has(key))return labels.get(key)
 const counter=text.startsWith('H   待办')
 if(counter)for(const old of labels.keys())if(old.startsWith('H   待办'))labels.delete(old)
 const i=counter?255:labels.size-Number(Array.from(labels.keys()).some(x=>x.startsWith('H   待办'))),x=i%8*256,y=(i>>3)*64
 ctx.fillStyle=bg;ctx.fillRect(x,y,256,64)
 ctx.fillStyle=ink;ctx.font='bold 45px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(text,x+128,y+34,238)
 const uv=[(x+1)/2048,(y+1)/2048,(x+255)/2048,(y+63)/2048]
 labels.set(key,uv);dirty=true;return uv
}
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const mix=(a,b,t)=>plus(a,mul(sub(b,a),t)), Y=[0,1,0],Z=[0,0,1],X=[1,0,0]
let mem=new Float32Array(8*60000),ptr=0
function put(p,r,g,b,u,v){
 mem[ptr++]=p[0];mem[ptr++]=p[1];mem[ptr++]=p[2];mem[ptr++]=r;mem[ptr++]=g;mem[ptr++]=b;mem[ptr++]=u;mem[ptr++]=v
}
function quad(a,b,c,d,col,l=1,t){
 if(ptr+48>=mem.length){const old=mem;mem=new Float32Array(old.length*2);mem.set(old)}
 const r=(col>>16)*l/255,g=(col>>8&255)*l/255,h=(col&255)*l/255
 let x=-1,y=0,u=-1,v=0
 if(t)[x,y,u,v]=t
 put(a,r,g,h,x,v);put(b,r,g,h,u,v);put(c,r,g,h,u,y);put(a,r,g,h,x,v);put(c,r,g,h,u,y);put(d,r,g,h,x,y)
}
function cube(p,x,y,z,col){
 let a=sub(sub(sub(p,x),y),z),b=plus(a,mul(x,2)),c=plus(b,mul(y,2)),d=plus(a,mul(y,2)),w=mul(z,2)
 let e=plus(a,w),f=plus(b,w),g=plus(c,w),h=plus(d,w)
 quad(e,f,g,h,col,.91);quad(d,c,g,h,col,1.19);quad(a,b,c,d,col,.68);quad(a,e,h,d,col,.67);quad(b,f,g,c,col,1.01);quad(a,b,f,e,col,.46)
}
const box=(x,y,z,w,h,d,c)=>cube([x,y,z],[w/2,0,0],[0,h/2,0],[0,0,d/2],c)
function bar(a,b,w,h,c){
 const ax=sub(b,a),az=norm(cross(ax,Math.abs(norm(ax)[1])>.99?Z:Y)),ay=norm(cross(az,ax))
 cube(mix(a,b,.5),mul(ax,.5),mul(ay,h/2),mul(az,w/2),c)
}
function sign(x,y,z,w,h,text,bg='#112232',ink='#ffcb46',axis=X){
 const a=plus([x,y-h/2,z],mul(axis,-w/2)),b=plus(a,mul(axis,w))
 quad(a,b,plus(b,[0,h,0]),plus(a,[0,h,0]),0xffffff,1,tile(text,bg,ink))
}
function drum(x,y,z,r,h,c,n=12,rt=r){
 let a=[x+r,y,z],b=[x+rt,y+h,z]
 for(let i=1;i<=n;i++){
  const t=i/n*Math.PI*2,u=Math.cos(t),v=Math.sin(t),d=[x+r*u,y,z+r*v],e=[x+rt*u,y+h,z+rt*v]
  quad(a,d,e,b,c,.81+.24*Math.cos(t-.6));quad(b,e,[x,y+h,z],[x,y+h,z],c,1.15)
  a=d;b=e
 }
}
function mesh(dynamic=false){
 const buf=gl.createBuffer(),vao=gl.createVertexArray()
 let count=0
 function upload(){
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,mem.subarray(0,ptr),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
  for(let j=0;j<3;j++){
   gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j===2?2:3,gl.FLOAT,false,32,j*12)
  }
  count=ptr/8;ptr=0
 }
 upload()
 return ()=>{if(dynamic)upload();gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count)}
}
const dark=0x102235,blue=0x245069,steel=0x6d8da0,white=0xfce4bf,light=0xb1ffff,amber=0xffb529,black=0x0a1422
let randSeed=865
const rnd=()=>((randSeed=Math.imul(randSeed,1664525)+1013904223>>>0)/4294967296)
function plant(x,y,z,s){
 drum(x,y,z,.44*s,.82*s,0xe3ae7b,8,.61*s)
 for(let j=0;j<13;j++){
  const t=j*2.4,dx=Math.cos(t)*s,dz=Math.sin(t)*s,h=(1.3+rnd()*1.2)*s
  quad([x,y+.56*s,z],[x+dx*.45+dz*.22,y+h*.88,z+dz*.45-dx*.22],[x+dx,y+h,z+dz],[x+dx*.45-dz*.22,y+h*.88,z+dz*.45+dx*.22],j%2?0x204d49:0x427861)
 }
}
function person(x,z,i,y=13.46){
 const skin=[0xc17d62,0xf5b989,0x935444][i%3],col=[0xf5c688,0xead1ba,0x266379,0xab4146,0x363451,0x22595e,0xd98734][i%7]
 const h=.93+rnd()*.16
 for(let d of [-1,1]){
  bar([x+d*.106,y+.84*h,z],[x+d*.155,y+.12,z+d*.105],.15,.17,0x283245)
  box(x+d*.155,y+.062,z+d*.105,.19,.12,.29,0x302736)
  bar([x+d*.223,y+1.28*h,z],[x+d*.30,y+.79*h,z+.06],.125,.14,col)
 }
 drum(x,y+.75*h,z,.23,.64*h,col,7,.255)
 drum(x,y+1.39*h,z,.145,.32*h,skin,7,.18)
 drum(x,y+1.59*h,z-.026,.20,.17*h,0x342236,8,.15)
 if(i%3===1){box(x+.57,y+.31,z,.42,.58,.36,0x923140);box(x+.57,y+.77,z,.21,.34,.03,0x43344c)}
}
function building(){
 // Terminal deck, apron glazing and sunshade
 box(0,13.15,-3,63,.6,12.6,0x91717a)
 box(0,13.44,-3,62.85,.04,12.6,0xdba683)
 box(0,13.14,3.34,63.2,.47,.19,0x23364b)
 box(0,13.35,3.45,63.3,.068,.06,0xffedb5)
 for(let x=-31;x<=31;x+=2)box(x,13.47,-3,.018,.01,12.5,0xad7c6d)
 for(let z=-8;z<4;z+=2)box(0,13.47,z,63,.01,.018,0xad7c6d)
 for(let i=-10;i<=10;i++){
  let x=i*3
  bar([x,13.46,-7.8],[x,21.8,-9.4],.125,.15,0x473b52)
  if(i%3===0){
   bar([x,13.46,-5.5],[x,21.8,-6.9],.28,.29,0x625469)
   bar([x,18.2,-6.35],[x+2,21.8,-6.9],.19,.2,0x786274)
  }
 }
 for(let y=14;y<22;y+=2.55)box(0,y,-7.8-(y-13.46)*.192,60,.085,.12,0x725569)
 for(const d of [-1,1]){
  for(let i=0;i<3;i++){
   let x=d*(10+i*10)
   bar([x,13.46,-.6],[x,20.45,-1.6],.25,.29,0xd2aa94)
   for(let f of [-1,1])bar([x,18.1,-1.3],[x+f*2.55,20.5,-1.5],.2,.2,0xd8af95)
  }
 }
 for(let i=-16;i<=16;i++){
  const x=i*2
  bar([x,20.37,1.5],[x,21.83,-9.7],.18,.18,0x7d5966)
  if(i<16){
   quad([x,20.51,1.5],[x+2,20.51,1.5],[x+2,20.88,-1.32],[x,20.88,-1.32],0x543e54)
   quad([x,21.8,-8.65],[x+2,21.8,-8.65],[x+2,21.97,-9.7],[x,21.97,-9.7],0x815665)
  }
  bar([x,20.26,.8],[x,20.65,-2.8],.072,.07,0xffdf9b)
 }
 box(0,21.85,-9.63,64.3,.24,.24,0xffcb92)
 box(0,20.54,1.55,64.45,.38,.3,0xd0a597)
 box(0,20.39,1.72,64.54,.13,.07,0xffedb7)
 box(0,20.76,1.5,64.56,.096,.55,0x503e52)
 for(let x of [-28,-16,-5,6,18,28])plant(x,13.46,-1,1.15)
 for(let i=0;i<34;i++)person(rnd()*57-28.5,rnd()*4.6-4.8,i)
 for(let x of [-14,9]){
  for(let j=0;j<6;j++){
   const a=x+j*1.03
   box(a,13.94,1,.93,.14,.74,0x27324b)
   box(a,14.36,.67,.93,.86,.12,0x384463)
   box(a,13.72,1,.12,.5,.22,steel)
   box(a+.48,14.1,1,.055,.3,.6,0xf4bd8d)
  }
 }
 for(let x of [-24,-21,-18,18,21,24]){
  box(x,14.07,1.5,2.65,1.2,1.3,0x714552);box(x,14.6,1.55,2.8,.19,1.45,0xf2c789)
  box(x,14.98,1.6,.79,.56,.15,0x212537);box(x,14.14,2.18,2.5,.58,.06,0xe79038)
  box(x,16.4,1.5,.11,3.1,.12,0x564353)
  sign(x,17.56,1.62,2.15,1.13,(x<0?'A':'B')+'  0'+((Math.abs(x)-15)/3),'#173147','#fff5d0')
 }
 for(const [x,w,text] of [[-11,7,'↑  出发   Departures'],[0,9,'✈   汐 屿   S I Y U'],[11,7,'转机   Transfer  →']]){
  for(let d of [-1,1])box(x+d*w*.38,19.54,2,.057,1.8,.06,black)
  box(x,18.6,2,w,1.47,.21,dark);sign(x,18.6,2.12,w,1.38,text,x?'#182134':'#ffbf3a',x?'#ffe2a3':'#142136')
 }
 for(const x of [-3.5,3.5]){
  box(x,15.2,.3,3.44,3.44,.4,dark)
  sign(x,16.44,.53,3.35,.7,'FLIGHTS  ✈','#e4953b','#122031')
  for(let k=0;k<6;k++){
   const f=flights[k+(x>0?6:0)]
   sign(x,15.85-k*.392,.525,3.18,.36,f.id+'   '+f.city+'  '+f.gate,'#101b30',k%2?'#ffe0a5':'#a6dfee')
  }
 }
 // Substructure
 box(0,6.3,-10.8,64,13,1,0x12283d)
 for(const y of [0,6.6]){
  box(0,y-.38,y?-4.15:-1.6,64,.75,y?12.1:17.4,0x152c40)
  for(let x=-31;x<=31;x+=2)box(x,y,-3.8,.04,.02,13,0x376079)
  for(let i=-4;i<=4;i++){
   let x=i*7
   box(x,y+3.1,-9.92,.35,6.2,.65,blue)
   box(x,y+5.63,-8,5.6,.15,.32,light)
   box(x,y+4.85,-9.31,6.2,.085,.12,0x60bcd8)
   if(i || y){
    box(x,y+2,-9.6,4.6,4,.82,0x284056)
    for(let j=0;j<12;j++)box(x,y+j*.29,-9.15,4.44,.046,.12,0x0d2034)
   }
   for(const z of [-5,0]){
    box(x,y+6,z,6.95,.21,.28,0x294359)
    box(x,y+5.69,z,3.85,.139,.22,0xd1ffff)
   }
  }
  for(let k=0;k<4;k++)box(0,y+5.76-k*.238,-7,63,.15,.18,[0xfa802c,blue,steel,blue][k])
  for(let x of [-30,-21,-11,11,21,30]){
   box(x,y+3.16,-.28,.57,6.3,.77,0x43657b)
   box(x,y+1.05,-.28,.72,2.1,.86,0x17293d)
   for(let j=0;j<3;j++)box(x,y+.55+j*.51,-.28,.75,.21,.89,0xf7a934)
   box(x,y+3.36,.14,.16,1.68,.05,0x7ae7f8)
   for(let d of [-1,1])bar([x,y+4.18,-.28],[x+d*2.2,y+6.13,-.28],.38,.33,blue)
  }
  for(let x of [-26,26]){
   box(x,y+2,-1.6,4.9,4,2.4,0x28455b)
   for(let j=-2;j<=2;j++){
    box(x+j*.87,y+2,-.35,.78,3.6,.16,0x132e45)
    for(let k=0;k<8;k++)box(x+j*.87,y+1+k*.32,-.24,.47,.045,.08,k===6?0x55fed3:blue)
   }
  }
 }
 for(let x=-31;x<=31;x+=2){
  box(x,-.4,7.15,1.93,.5,.15,blue);box(x,-.15,7.25,.98,.05,.1,light)
 }
 for(let x of [-17,17]){
  for(let d of [-1,1])for(let z of [3.03,4.97]){
   box(x+d*1.13,11.38,z,.19,8.92,.2,0xd07928)
   box(x+d*1.13,11.38,z+.12,.064,8.76,.04,0xffd270)
  }
  for(let y of [7.07,15.76])box(x,y,4,2.68,.32,2.38,amber)
  for(let k=0;k<14;k++)box(x,7.5+k*.57,2.97,2.1,.12,.15,steel)
  sign(x,15.76,5.21,2.62,.78,x<0?'↓   V1':'↓   V2','#fcb737','#122136')
 }
 for(let x of [-28,-23,23,28]){
  for(let j=0;j<2;j++){
   const y=3.22+j*6.6
   box(x,y,1.5,1.48,2.88,1.28,0x45647b)
   box(x,y,2.16,1.24,2.59,.075,0x203950)
   box(x,y+.64,2.22,.93,.47,.09,0x4cd7df)
   for(let i=-1;i<=1;i++)box(x+i*.35,y+.16,2.25,.18,.12,.09,[amber,light,0xff635a][i+1])
   for(let i=0;i<4;i++)box(x,y-.35-i*.17,2.22,.91,.065,.07,black)
  }
 }
 for(let x of [-8.5,8.5]){
  for(let z of [2.91,5.09]){box(x,9,z,1.32,2.51,.29,0x397189);box(x,9.36,z+.16,.62,.13,.05,light)}
  box(x,10.26,4,1.35,.43,2.52,0xe59d46)
  sign(x,10.34,5.29,2.6,.68,x<0?'SCAN   01':'SCAN   02')
 }
 sign(0,3.68,-9.2,5.5,1.27,'待办   HOLD','#fe8746','#1a172b')
}
function belts(){
 for(let e of E){
  if(e.type==='lift')continue
  for(let i=1;i<e.points.length;i++){
   const a=e.points[i-1],b=e.points[i],n=norm(cross(sub(b,a),Y))
   function line(h,d,w,t,c){
    const off=plus([0,h,0],mul(n,d))
    bar(plus(a,off),plus(b,off),w,t,c)
   }
   line(-.31,0,1.68,.52,0x30506a)
   line(-.08,0,1.53,.16,0x111e30)
   for(let d of [-.81,.81]){
    line(.018,d,.108,.15,steel)
    line(-.26,d*1.036,.065,.097,e.type==='ring'?0xffb434:0x51dcf6)
    line(-.52,d*1.035,.058,.075,black)
   }
  }
  for(let k=600;k<e.len;k+=2500){
   const [x,y,z]=sample(e,k)
   let bottom=y>13?13.46:y>=8&&e.type!=='ramp'?6.6:0
   if(e.type==='ramp'&&y<3)continue
   for(let d of [-.61,.61]){
    box(x,(y+bottom-.5)/2,z+d,.145,y-bottom-.5,.15,0x426682)
    box(x,bottom+.12,z+d,.36,.23,.31,amber)
   }
  }
 }
 for(let x of [-26,-12,0,12,26]){
  if(x)for(let z of [5.4,6]){
   box(x,.41,z,3.8,.14,.085,amber);box(x,.96,z,3.8,.105,.095,amber)
   for(let d of [-1,1])box(x+d*1.83,.48,z,.098,1,.1,amber)
  }
 }
 for(let x of [-13,13]){
  sign(x,11.37,-.3,5.74,1.44,x<0?'B1  分拣  →':'←  分拣  B2','#112034','#bff9ff')
 }
 for(let x of [-2.1,2.1])box(x,11.99,2.65,.064,1.93,.064,steel)
 sign(0,11.08,2.66,5.53,1.21,'↙    分拣  S    ↘','#123145','#b1ffff')
 for(let i=0;i<2;i++){
  const d=i?-1:1
  sign(d*5.25,6.18,5.08,3.18,.89,i?'↙   R1':'R2   ↘')
 }
 for(let [name,[x,y,z]] of Object.entries(P)){
  if(name.startsWith('I')||name==='H')continue
  if(!name.startsWith('G'))drum(x,y-.47,z,1.02,.45,0x2a4e66)
  if(name.startsWith('G')){
   box(x,1.54,z-1.32,.25,3,.23,steel)
   box(x,3.25,z-1.32,3.43,.99,.22,dark)
   sign(x,.78,z+.96,2.17,.88,name,'#efad34','#0d2034')
  }
 }
 for(let i=0;i<2;i++)for(let d of [-1,1]){
  let x=(i?21:3)*d
  if(i)sign(x,10.53,1,4.55,1.15,d<0?'01   WEST':'02   EAST','#20485e','#78e8ef')
 }
}
building();belts()
const fixed=mesh()
// Soft halos are depth tested in world space, including in suitcase POV.
function halo(x,y,z,w,h,c){
 quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],c,1,[-4,1,-2,-1])
}
for(let y of [0,6.6]){
 for(let x=-28;x<=28;x+=7){
  halo(x,y+5.71,.38,4,1.05,0x64ecff)
  halo(x,y+4.6,-5.1,4.6,3.4,0x37b7fa)
  halo(x,y+5.77,-4.7,2.4,.35,0xd9ffff)
 }
 for(let x of [-30,-21,-11,11,21,30])halo(x,y+3.4,.35,.66,2.65,0x42cbff)
}
for(let x of [-17,17]){
 halo(x,15.98,5.04,2.51,.92,0xffac3e)
 halo(x,7.04,5.26,2.25,.81,0xff9126)
}
for(let x of [-8.5,8.5])halo(x,9.38,5.31,.97,.55,0x5bfff8)
for(let i=0;i<12;i++){
 let [x,y,z]=P[gates[i]]
 halo(x,y-.63,z+1.13,2.34,1.06,0xff9918)
}
for(let x=-30;x<=30;x+=4){
 halo(x,13.32,3.62,3.87,.58,0xffab5b)
 halo(x,-.18,7.41,1.75,.36,0x7af5ff)
 halo(x,20.39,1.86,4.15,.75,0xffad54)
}
for(let x of [-13,-6,0,6,13])halo(x,7.75,5.03,4,.52,0x31c9ff)
const glows=mesh()
mem=new Float32Array(8*96000)
const live=mesh(true)
const palette=[0x499db7,0xe47c3f,0x4772a4,0xdaaa64,0xf2d9bb,0xc3485b,0x7c74bb,0x39b4a1,0xe68684]
function suitcase(p,id,detail,t){
 const [x,y,z]=p,hero=id===1, w=hero?1.08:.72+(id%4)*.07,h=hero?1.22:.64+(id%3)*.115,l=hero?.76:.63,c=hero?0xffaf2c:palette[(id*17+(id>>3))%palette.length]
 box(x,y+.024,z,w+.064,.047,l+.09,0x061220)
 box(x,y+h*.51,z,w-.09,h*.94,l,c)
 box(x,y+h*.51,z,w,h*.84,l-.057,c)
 box(x,y+h*.49,z,w+.016,.068,l+.011,hero?0x933f18:0x30354a)
 box(x,y+h+.08,z,w*.41,.062,.09,0x1d2331)
 if(detail||hero){
  for(let d of [-1,1]){
   box(x+d*w*.19,y+h+.02,z,.056,.15,.09,black)
   for(let q of [-1,1]){
    box(x+d*w*.40,y+.09,z+q*l*.393,.12,.15,.116,black)
    box(x+d*w*.31,y+h*.47,z+q*(l*.5+.015),.052,h*.78,.041,hero?0x9e501f:0x2a394a)
   }
  }
  for(let i=-2;i<=2;i++)box(x+i*w*.107,y+h*.51,z+l*.5,.035,h*.67,.047,c)
 }
 box(x+w*.25,y+h*.76,z+l*.51,.16,.244,.036,0xffedd3)
 if(hero){
  const red=0xf12627
  box(x,y+h*.87,z,w+.059,.218,l+.046,0xe50b1b)
  box(x-.29,y+h*.97,z+.43,.252,.24,.228,red)
  for(let j=0;j<2;j++){
   let a=[x-.27,y+h*.96,z+.5]
   for(let k=1;k<=10;k++){
    let f=k/10
    const b=[x-.27-(j?.78:1.19)*f,y+h*(.96-f*(j?.67:.32))+.105*Math.sin(f*7-t*5)*f,z+.5+f*(j?.32:.04)]
    const v=[0,j?.09:.105,0],col=k===9?0xffbc86:k<4?0xf0152d:0xff2323
    quad(sub(a,v),sub(b,v),plus(b,v),plus(a,v),col,.98+.15*Math.sin(k*.8-t*5))
    quad(plus(a,v),plus(b,v),plus(plus(b,v),[0,0,-.065]),plus(plus(a,v),[0,0,-.065]),col,1.23);a=b
   }
  }
 }
}
function animate(sim,f,cam){
 const t=(sim.t+f)/10
 for(let e of Object.values(sim.belts)){
  const stopped=sim.off[e.id]
  if(e.type!=='lift'){
   const step=cam.close?400:680
   for(let k=((e.ticks+(stopped?0:f))*e.v)%step;k<e.len;k+=step){
    let a=sample(e,k),d=norm(sub(sample(e,k+8),sample(e,k-8))),n=norm(cross(d,Y))
    let w=mul(n,.748),b=plus(a,mul(d,.05))
    a[1]+=.014;b[1]+=.014
    quad(sub(a,w),plus(a,w),plus(b,w),sub(b,w),stopped?0xf54232:0x446276)
    if(k%2720<step){
     const tip=plus(a,mul(d,.36))
     for(let sign of [-1,1]){
      let side=plus(a,mul(n,.38*sign))
      quad(side,tip,plus(tip,mul(d,.113)),plus(side,mul(d,.113)),stopped?0xfc351e:0x8ec0ca)
     }
    }
   }
  }
  if(stopped){
   let [x,y,z]=sample(e,e.len*.5)
   sign(x,y+1.86,z+.9,3.45,1,e.id+'   STOP','#da3726','#ffffff')
  }
 }
 for(let i=0;i<12;i++){
  let [x,,z]=P[gates[i]],j=sim.ports.indexOf(gates[i]),flag=(sim.hero.end?.[0]||sim.dest(sim.hero))===gates[i]
  sign(x,3.25,z-1.19,3.45,1,gates[i]+'  '+flights[j].id,flag?'#ffb531':'#102235',flag?'#142039':'#c8efff')
 }
 for(let b of sim.active){
  const p=sim.pos(b,f)
  if(b.e?.type==='lift')box(p[0],p[1]-.135,p[2],2,.23,1.91,amber)
  if(b.id===1&&cam.pov)continue
  const start=ptr
  suitcase(p,b.id,cam.close&&Math.hypot(...sub(cam.eye,p))<15,t)
  if(b.e?.type==='ramp'){
   const a=sample(b.e,b.s-540),c=sample(b.e,b.s+540)
   const angle=Math.atan((c[1]-a[1])/(c[0]-a[0])),co=Math.cos(angle),si=Math.sin(angle)
   for(let k=start;k<ptr;k+=8){
    const x=mem[k]-p[0],y=mem[k+1]-p[1]
    mem[k]=p[0]+co*x-si*y;mem[k+1]=p[1]+si*x+co*y
   }
  }
 }
 if(sim.hero.end&&!cam.pov){
  const age=sim.t+f-sim.hero.end[1]
  if(age<4)suitcase(plus(sim.pos(sim.hero),[0,-age*.38,0]),1,true,t)
 }
 if(sim.hold)sign(0,3.67,-9.14,5.52,1.32,'H   待办   '+sim.hold,'#ed7139','#121b29')
}
let W,H,lastSky='',view
function project(p){
 const v=sub(p,view.eye),d=dot(v,view.dir)
 return [W*.5+view.F*dot(v,view.side)/d,H*.5-view.F*dot(v,view.up)/d,d]
}
function tangent(b){
 let e=b.e||by[b.path.at(-1)?.[2]]||by[b.path.at(-2)?.[2]]||by.A1
 let s=b.e?b.s:e.len
 function angle(edge,v){
  if(edge.type==='lift')return edge.id==='V1'?0:Math.PI
  const a=sample(edge,v-480),c=sample(edge,v+480)
  return Math.atan2(c[2]-a[2],c[0]-a[0])
 }
 let yaw=angle(e,s)
 if(b.e&&s<2450&&b.path.length>1){
  let prev=by[b.path.at(-2)[2]],a=angle(prev,prev.len)
  yaw-=Math.atan2(Math.sin(yaw-a),Math.cos(yaw-a))*(1-s/2450)**2
 }
 return [Math.cos(yaw),0,Math.sin(yaw)]
}
function camera(sim,f,mode,orbit){
 const b=sim.hero,p=sim.pos(b,f),target=plus(p,[0,.63,0])
 const yaw=orbit.yaw,pitch=orbit.pitch,D=115/orbit.zoom
 const center=[orbit.x,orbit.y,0],span=Math.max(68.8,31*W/H)
 const farEye=plus(center,mul([Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],D))
 const look=tangent(b)
 const slope=Math.max(0,Math.min(1,(p[1]-1.4)/1.7,(8-p[1])/1.7,(12-Math.abs(p[0]))/2))
 let sideEye=plus(target,[look[0]*(-3.15+slope*4),2.21,6.45-look[2]*2.4])
 if(mode.track>0){
  sideEye[1]-=slope*.66
 }
 let followAim=plus(target,mul(look,.78))
 let eye=mix(farEye,sideEye,mode.track),aim=mix(center,followAim,mode.track)
 let F=W*(D*orbit.zoom/span*(1-mode.track)+.89*mode.track)
 if(mode.pov){
  const first=plus(p,[0,1.47,0])
  let down=b.e?.type==='ramp'?.75:b.e?.type==='lift'?.52:.23
  const head=plus(first,plus(mul(look,3),[0,-3*down,0]))
  eye=mix(eye,first,mode.pov);aim=mix(aim,head,mode.pov);F+=(W*.54-F)*mode.pov
 }
 let dir=norm(sub(aim,eye)),side=norm(cross(dir,Y)),up=norm(cross(side,dir))
 return {eye,dir,side,up,F,target,close:mode.track>.7,pov:mode.pov>.8,cut:mode.track>.48?dot(sub(target,eye),dir):0}
}
function render(sim,f,mode,orbit){
 W=canvas.width;H=canvas.height
 view=camera(sim,f,mode,orbit)
 const {eye,dir,side,up,F,target,cut}=view
 const scale=Math.min(W/68.8,H/31)
 const hy=H*.5-scale*5.53+mode.track*H*.23+Math.min(1,orbit.zoom-1)*.04*H,off=-orbit.yaw*.23*W
 const hash=[W,H,Math.round(hy),Math.round(off)].join(',')
 if(hash!==lastSky||sky.dataset?.painted!=="1"){if(sky.dataset)sky.dataset.painted="1";panorama(sky,W,H,Math.round(hy),Math.round(off),sim.t);lastSky=hash}
 const ac=aircraft.getContext('2d')
 ac.clearRect(0,0,W,H)
 const phase=((sim.t+f)*.00062+.602)%1.24
 airliner(ac,W*(phase-.09)+off,(H*.5-scale*12.3)*.56+(0.6-phase)*W*.043+mode.track*H*.15,W/1870,-.155)
 gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 for(const [k,v] of Object.entries({eye,dir,side,up,focus:target}))gl.uniform3fv(U[k],v)
 gl.uniform2f(U.lens,2*F/W,2*F/H);gl.uniform1f(U.cut,cut)
 animate(sim,f,view)
 if(dirty){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);dirty=false}
 fixed();live()
 gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 glows()
 gl.depthMask(true);gl.disable(gl.BLEND)
 return view
}
return {render,project}
}
