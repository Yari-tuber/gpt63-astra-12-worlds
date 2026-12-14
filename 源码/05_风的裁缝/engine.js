"use strict";
const canvas=document.querySelector('#loom'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
if(!gl){document.querySelector('#warning').hidden=false;throw Error('WebGL 2 required')}
const M=(a,b)=>{let c=[];for(let j=0;j<16;j++){let n=j&12,i=j%4;c[j]=a[i]*b[n]+a[i+4]*b[n+1]+a[i+8]*b[n+2]+a[i+12]*b[n+3]}return c};
function look(eye,to,up=[0,1,0]){
 let z=norm(sub(eye,to)),x=norm(cross(up,z)),y=cross(z,x);
 return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(eye,x),-dot(eye,y),-dot(eye,z),1]
}
const perspective=(a,f,n=.018,b=85)=>[f/a,0,0,0,0,f,0,0,0,0,(b+n)/(n-b),-1,0,0,2*n*b/(n-b),0];
const sun=norm([-1,.56,.38]),sunM=M([1/18,0,0,0,0,1/18,0,0,0,0,-1/33,0,0,0,-1,1],look(add([0,5,0],mul(sun,33)),[0,5,0]));
const head=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
uniform mat4 vp,light;
uniform vec3 eye,offset,sun;
uniform float time;
`;
function program(vs,fs){
 const p=gl.createProgram();
 for(let [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  let s=gl.createShader(type);gl.shaderSource(s,head+source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
const solidVS=`
layout(location=0)in vec3 pos;layout(location=1)in vec3 n;layout(location=2)in vec3 col;layout(location=3)in float k;
out vec3 P,N,C;out float kind;
void main(){P=pos+offset;N=n;C=col;kind=k;gl_Position=vp*vec4(P,1.);}
`,clothVS=`
layout(location=0)in vec2 uv;
uniform highp sampler2D positions;
uniform float biasZ;
out vec3 P,N,T;out vec2 U,scale;
vec3 sampleP(vec2 v){
 vec2 i=floor(v),x=fract(v),a=1.-x,b=a*a*a/6.,c=x*x*x/6.,w=b+(4.-6.*x*x+3.*x*x*x)/6.;
 vec2 low=(i+.5-b/w)/vec2(89.,73.),high=(i+1.5+c/(1.-w))/vec2(89.,73.);
 return mix(mix(textureLod(positions,high,0.).xyz,textureLod(positions,vec2(low.x,high.y),0.).xyz,w.x),
 mix(textureLod(positions,vec2(high.x,low.y),0.).xyz,textureLod(positions,low,0.).xyz,w.x),w.y);
}
void main(){
 vec2 g=uv*vec2(88,72);
 P=sampleP(g);
 vec3 X=sampleP(g+vec2(.32,0))-sampleP(g-vec2(.32,0)),Y=sampleP(g+vec2(0,.32))-sampleP(g-vec2(0,.32));
 T=normalize(X);N=normalize(cross(Y,X));U=uv;scale=vec2(length(X),length(Y))/vec2(.1069,.09956);
 gl_Position=vp*vec4(P,1.);gl_Position.z+=biasZ*gl_Position.w;
}
`;
const util=`
uniform sampler2DShadow sm;
uniform sampler2D grain;
float noise(vec2 p){return texture(grain,p/256.).r;}
float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float shadow(vec3 q,vec3 n){
 vec3 s=(light*vec4(q+.021*n,1.)).xyz*.5+.5;
 s.z-=.00045;
 vec2 o=vec2(.00052,.00018);
 return .25*(texture(sm,s+vec3(o,0.))+texture(sm,s-vec3(o,0.))+texture(sm,s+vec3(o.y,-o.x,0.))+texture(sm,s-vec3(o.y,-o.x,0.)));
}
vec3 fog(vec3 c,vec3 p){
 float d=length(eye-p);
 float f=1.-exp(-d*d*.00032*(.63+.37*(1.-smoothstep(-9.,-1.,p.z))));
 return mix(c,vec3(.69,.475,.296),f);
}
`;
const solid=program(solidVS,util+`
in vec3 P,N,C;in float kind;out vec4 frag;
void main(){
 vec3 n=normalize(N),v=normalize(eye-P),h=normalize(sun+v);
 if(dot(n,v)<0.)n=-n;
 float s=shadow(P,n),a=max(dot(n,sun),0.),d=length(eye-P);
 vec2 uv=vec2(P.x+P.z,P.y)*6.;
 if(abs(n.y)>.7)uv=P.xz*vec2(7,2);
 float ng=noise(uv*vec2(1.,.3));
 float wood=noise(uv*vec2(11.,.9)+ng*3.)*.24+ng*.21+noise(uv*77.)*.15+.67;
 float bounce=clamp(.14-.038*P.x+.018*P.y,.04,.57);
 float rim=pow(max(0.,1.-dot(n,v)),3.);
 float spec=max(0.,dot(n,h));
 vec3 c=C*wood*(vec3(.205,.182,.199)+vec3(1,.74,.48)*(bounce*.76+s*a*1.63)+vec3(.04,.04,.05)*n.y);
 c+=vec3(1.,.68,.36)*(.38*s*pow(spec,33.)+.12*rim*(s+.4));
 if(kind>.5&&kind<1.5)c+=C*(.19+rim*.44+s*pow(spec,17.));
 if(kind>1.5&&kind<2.5){
  float l=clamp(.63+.047*P.y+noise(P.yz*.32+P.x*.18)*.19,.7,1.25);
  c=vec3(1.36,1.04,.69)*l;
  if(P.z< -11.)c*=vec3(.91,.84,.78);
 }
 if(kind>2.5&&kind<3.5){
  float reflection=smoothstep(.1,.85,noise(vec2(P.x*3.,P.z*.3))+sin(P.x*4.)*.13);
  c+=vec3(1.,.62,.31)*(.35*s+(.19+.47*rim)*reflection*(.44+.58*(1.-smoothstep(-9.,-1.,P.z))));
  c*=.82+.18*smoothstep(.0,1.4,abs(P.z));
  if(P.z< -1.3&&P.z> -10.&&abs(P.x)<6.1){
   vec2 g=fract(vec2(P.x/1.3,(P.z+3.1-.033*P.x*P.x)/1.99)+.5)-.5;
   c*=.5+.5*smoothstep(.08,.5,length(g));
  }
 }
 if(kind>3.5&&kind<4.5)c+=C*(.22+.043*sin(P.y*99.)*sin(P.x*84.)+.47*rim);
 if(kind>4.5)c=vec3(1.32,.46,.12)*(.81+.32*max(0.,dot(n,v)));
 frag=vec4(fog(c,P),1.);
}`);
const fabric=program(clothVS,util+`
in vec3 P,N,T;in vec2 U,scale;out vec4 frag;
uniform sampler2D silk,people;
uniform vec4 bars;
void main(){
 vec3 V=normalize(eye-P),n=normalize(N),t=normalize(T),b=normalize(cross(n,t));
 bool front=dot(n,V)>0.;
 if(!front)n=-n;
 vec3 halfV=normalize(V+sun);
 vec2 loom=U*vec2(1270.,1058.);
 vec2 px=fwidth(loom);
 loom+=.056*vec2(noise(loom*.71),noise(loom*.58+22.));
 float micro=1.-smoothstep(.14,.74,max(px.x,px.y));
 vec2 f=fract(loom)-.5;
 float parity=mod(floor(loom.x)+floor(loom.y),2.);
 float u=parity<.5?f.x:f.y,v=parity<.5?f.y:f.x;
 float fuzz=noise(loom*vec2(43.,29.));
 float twist=sin((u*7.+v*1.18+fuzz*.22)*6.283);
 float nap=(.44+.62*sqrt(max(0.,1.-u*u*4.)))*(1.-.88*v*v)+.105*twist+.11*(fuzz-.5);
 vec3 m=texture(silk,U).rgb;
 vec2 q=U*vec2(2400.,2000.)-vec2(1070,579);
 float rad=length(q),along=atan(q.y,q.x)*212.;
 float compressed=clamp(1.-min(scale.x,scale.y),0.,.45);
 float a=along*.103607;
 float edge=(rad-212.)+.25*sin(a*6.283);
 float braid=fract(a),high=sin(3.14159*braid);
 float gilt=m.r;
 if(abs(rad-212.)<4.7&&micro>.0){
  float taper=.55+.45*smoothstep(.03,.54,high);
  float ring=1.-smoothstep(2.8,3.18,abs(edge)/taper);
  float under=1.-smoothstep(.018,.132,min(braid,1.-braid));
  float hole=smoothstep(0.,.86,under)*(1.-smoothstep(.36,1.1,abs(edge)/3.));
  gilt=mix(gilt,ring*(1.-hole),micro);
  nap*=1.-micro*(.56*under*ring+.36*(1.-smoothstep(2.6,4.7,abs(edge))));
 }else{a=(loom.x*.37+loom.y*.23);edge=fract((loom.x-loom.y)*.63)-.5;high=abs(sin(a*3.14159));}
 edge/=1.+compressed*.58;
 float groove=sin(6.283*(edge*1.58+a*2.5));
 float thread=sin(6.283*(edge*5.2+a*4.+.17*fuzz));
 float stitch=.37+.55*high+.16*groove+.065*thread+.26*pow(max(0.,groove),8.);
 float sh=shadow(P,n);
 float nv=max(0.,dot(n,V)),nl=dot(n,sun);
 float rim=pow(1.-nv,3.);
 float lit=sh*max(nl,0.);
 float warp=pow(max(0.,1.-pow(abs(dot(t,halfV)),2.)),13.);
 float weft=pow(max(0.,1.-pow(abs(dot(b,halfV)),2.)),18.);
 float sheen=(warp*.265+weft*.061)*(.22+.78*sh);
 float fiber=noise(loom*vec2(.16,3.))*.15+noise(loom*vec2(3.,.16))*.21+.82;
 vec3 indigo=mix(vec3(.017,.08,.197),vec3(.043,.253,.318),m.g);
 indigo=mix(indigo,vec3(.78,.134,.054),m.b);
 vec3 base=indigo*(.62+lit*1.68+max(0.,nl)*.4)+vec3(.27,.53,.74)*(sheen+rim*.22);
 base+=vec3(.041,.071,.112)*smoothstep(-.5,.85,n.x)*(.48+.52*sh);
 base*=mix(1.,nap*1.39,micro)*fiber;
 base+=micro*vec3(.15,.24,.33)*pow(max(0.,twist),12.)*max(0.,1.-abs(u*2.));
 float side=front?1.:.6;
 vec3 gold=mix(vec3(.69,.356,.105),vec3(1.23,.865,.4),clamp(.29+nl*.6+.56*lit,0.,1.));
 gold+=vec3(1.,.87,.51)*(warp*.58+weft*.16+rim*.41+sh*pow(max(0.,dot(n,halfV)),12.));
 gold*=mix(1.,stitch,micro)*fiber*side;
 if(!front){
  // Short return stitches and loose carrying threads between gilt motifs.
  vec2 lattice=vec2(loom.x+.2*loom.y,loom.y)/vec2(7.,3.);
  vec2 l=fract(lattice);
  float backstitch=smoothstep(.23,.29,l.x)*(1.-smoothstep(.92,.98,l.x));
  float knot=1.-smoothstep(.028,.11,length((l-vec2(.23,.49))*vec2(1.8,1.)));
  float strand=1.-smoothstep(.03,.078,abs(l.y-.49-.066*sin(6.283*l.x)));
  float link=textureLod(silk,U,3.5).r;
  gilt=gilt*mix(.61,.24+.68*backstitch,micro)+link*micro*(strand*.74+1.78*knot);
  base*=vec3(.81,.75,.81);
 }
 vec3 color=mix(base,gold,clamp(gilt*1.16,0.,1.));
 float contact=min(distance(P.yz,bars.xy),distance(P.yz,bars.zw));
 color*=.77+.23*smoothstep(.31,.73,contact);
 vec2 uv=(P.xy-vec2(-8.,0.))/vec2(16.,5.);
 float glow=exp(-.36*pow(abs(P.y-2.),2.))*exp(-.031*P.x*P.x);
 float body=texture(people,uv).a*step(0.,uv.y)*step(uv.y,1.);
 float reveal=smoothstep(5.7,7.5,time)*(1.-smoothstep(9.6,11.,time));
 color+=glow*vec3(.35,.236,.132)*(1.-.72*gilt)*(.61+.21*nl+1.1*reveal);
 color*=1.-body*.925;
 frag=vec4(fog(color,P),1.);
}`);
const depthSolid=program(solidVS,`in float kind;void main(){if(kind>1.5&&kind<2.5)discard;}`),
depthCloth=program(clothVS,`void main(){}`);
const frameVS=`out vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0,1);}`;
const post=program(frameVS,util+`
uniform sampler2D shot,depth;
uniform vec3 rightV,upV,forward;
in vec2 uv;out vec4 frag;
void main(){
 vec2 q=uv*2.-1.;
 vec3 dir=forward+q.x*rightV+q.y*upV;
 float d=.018*85./(85.-texture(depth,uv).r*(85.-.018));
 vec3 c=textureLod(shot,uv,0.).rgb;
 vec2 delta=1./vec2(textureSize(shot,0));
 vec3 luma=vec3(.27,.59,.14);
 float nw=dot(textureLod(shot,uv-.65*delta,0.).rgb,luma);
 float ne=dot(textureLod(shot,uv+vec2(.65,-.65)*delta,0.).rgb,luma);
 float sw=dot(textureLod(shot,uv+vec2(-.65,.65)*delta,0.).rgb,luma);
 float se=dot(textureLod(shot,uv+.65*delta,0.).rgb,luma);
 vec2 grad=vec2(sw+se-nw-ne,nw+sw-ne-se);
 vec2 aa=delta*grad*.72/(length(grad)+.035);
 vec3 soft=.5*(textureLod(shot,uv-aa,0.).rgb+textureLod(shot,uv+aa,0.).rgb);
 c=mix(c,soft,.66*smoothstep(.14,.48,length(grad)));
 vec3 bloom=textureLod(shot,uv,4.).rgb*.46+textureLod(shot,uv,6.).rgb*.54;
 c+=vec3(1.,.81,.59)*smoothstep(.36,.98,bloom.r)*bloom*.26;
 float j=hash(gl_FragCoord.xy),air=0.;
 vec3 A=(light*vec4(eye,1.)).xyz*.5+.5,B=(light*vec4(dir,0.)).xyz*.5*min(d,32.)/14.;
 for(int i=0;i<14;i++){
  vec3 h=A+B*(j+float(i));
  air+=texture(sm,h);
 }
 c+=vec3(1.,.71,.4)*air*.00086*min(d,26.);
 c*=1.025-.195*dot(q,q);
 c=(c-.28)*1.075+.28;
 c+=.025*(j-.5);
 frag=vec4(c,1.);
}`);
const points=program(`
out float alpha;
float rand(float n){return fract(sin(n)*43758.545);}
void main(){
 float i=float(gl_VertexID);
 vec3 p=vec3(rand(i*.13)*21.-10.5,rand(i*2.31)*13.,rand(i*4.54)*17.-5.);
 p+=vec3(.49*sin(i+time*.54),.34*cos(i*1.3+time*.67),.37*cos(i+time*.51));
 alpha=(.21+.4*rand(i+.25))*(.54+.46*sin(i+.93*time));
 gl_Position=vp*vec4(p,1.);
 gl_PointSize=min(6.,1.+rand(i*9.)*29./gl_Position.w);
}`,`
in float alpha;out vec4 frag;
void main(){frag=vec4(1.,.79,.43,alpha*(1.-smoothstep(.08,.5,distance(gl_PointCoord,vec2(.5)))));}
`);
const lines=program(`layout(location=0)in vec3 pos;void main(){gl_Position=vp*vec4(pos,1.);}`,`uniform vec4 ink;out vec4 frag;void main(){frag=ink;}`);
function mesh(a,stride,layout,indices=null){
 let vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
 let pos=0;layout.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,pos*4);pos+=n});
 if(indices){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)}
 let count=indices?indices.length:a.length/stride;
 return (mode=gl.TRIANGLES,data=null)=>{
  gl.bindVertexArray(vao);
  if(data){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);count=data.length/stride}
  if(indices)gl.drawElements(mode,count,gl.UNSIGNED_INT,0);else gl.drawArrays(mode,0,count)
 }
}
const rooms=[0,1,2].map(i=>mesh(buildRoom(i),10,[3,3,3,1]));
function surface(detail=false){
 let vertices=[],indices=[],x=detail?192:88*3,y=detail?192:72*3;
 for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){
  if(detail)vertices.push((25+16*i/x)/88,(7+16*j/y)/72);
  else vertices.push(i/x,j/y);let k=j*(x+1)+i;
  if(i&&j)indices.push(k-x-2,k-1,k,k,k-x-1,k-x-2)
 }
 return mesh(new Float32Array(vertices),2,[2],new Uint32Array(indices))
}
const sheet=surface(),closeSheet=surface(true),wire=mesh(new Float32Array(0),3,[3]);
function tex(unit,filter=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE){
 let t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
 for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,wrap);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?gl.NEAREST:gl.LINEAR);
 return t
}
const T2=gl.TEXTURE_2D,shadowSize=2048;
tex(0,gl.LINEAR_MIPMAP_LINEAR);
gl.texImage2D(T2,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,brocade());gl.generateMipmap(T2);
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
if(aniso)gl.texParameterf(T2,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
tex(1,gl.LINEAR_MIPMAP_LINEAR,gl.REPEAT);
const dice=randomStream(430);
gl.texImage2D(T2,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>dice()*255));gl.generateMipmap(T2);
let floatLinear=gl.getExtension('OES_texture_float_linear');tex(2);
gl.texImage2D(T2,0,floatLinear?gl.RGB32F:gl.RGB16F,W,H,0,gl.RGB,gl.FLOAT,null);
const shadowFB=gl.createFramebuffer(),sceneFB=gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFB);
let sd=tex(3);gl.texImage2D(T2,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
gl.texParameteri(T2,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,sd,0);
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
let colorTex=tex(4,gl.LINEAR_MIPMAP_LINEAR),depthTex=tex(5,gl.NEAREST);
const mask=document.createElement('canvas');mask.width=768;mask.height=240;
const mc=mask.getContext('2d');tex(6);gl.texImage2D(T2,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
function silhouettes(time,film){
 mc.clearRect(0,0,768,240);
 function figure(x,s,phase,dir){
  mc.save();mc.scale(48,48);mc.translate(x+8,.36);mc.scale(dir*s,s);
  const w=Math.sin(phase),bob=.067*Math.abs(w);
  mc.fillStyle=mc.strokeStyle='#000';mc.lineCap='round';
  function stroke(w,...ps){mc.lineWidth=w;mc.beginPath();mc.moveTo(ps[0],ps[1]);for(let i=2;i<ps.length;i+=2)mc.lineTo(ps[i],ps[i+1]);mc.stroke()}
  function blob(x,y,a,b){mc.beginPath();mc.ellipse(x,y,a,b,0,0,Math.PI*2);mc.fill()}
  for(let f of [1,-1]){
   let z=.29*f*w,h=Math.max(0,Math.cos(phase)*f)*.14;
   stroke(.129,0,.85+bob,z*.55+.072,.49+h,z,.078+h,z+.14,h+.058)
  }
  mc.translate(0,bob);
  blob(.022,1.711,.125,.164);blob(-.083,1.84,.078,.078);blob(.128,1.69,.039,.034);
  stroke(.122,0,1.67,0,1.42);
  mc.fill(new Path2D('M-.16 1.44 Q0 1.61 .16 1.44 L.135 1.1 .305 .53 Q.05 .39 -.315 .56 L-.144 1.04Z'));
  for(let f of [-1,1])stroke(.151,0,1.4,f*w*.14,1.16,f*w*.29+.057,.952)
  mc.restore()
 }
 mc.shadowColor='black';mc.shadowBlur=4;
 let x=film?(time-8.28)*2.08:((time*.98+8)%23)-11.5;
 figure(x,1.52,time*5.4,1);figure(x-2.17,1.29,time*5.6+1,1);
 gl.activeTexture(gl.TEXTURE6);gl.texSubImage2D(T2,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,mask);
}
let cw=0,ch=0;
function resize(){
 let factor=Math.min(devicePixelRatio,Math.sqrt(2100000/(innerWidth*innerHeight)));
 let w=Math.round(innerWidth*factor),h=Math.round(innerHeight*factor);
 if(cw===w&&ch===h)return;
 canvas.width=cw=w;canvas.height=ch=h;
 gl.activeTexture(gl.TEXTURE4);gl.texImage2D(T2,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.activeTexture(gl.TEXTURE5);gl.texImage2D(T2,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFB);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T2,colorTex,0);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,depthTex,0)
}
let current;
const loc=k=>gl.getUniformLocation(current,k),set3=(k,a)=>gl.uniform3fv(loc(k),a);
function use(p,view,eye,t){
 gl.useProgram(p);current=p;
 gl.uniformMatrix4fv(loc('vp'),false,view);gl.uniformMatrix4fv(loc('light'),false,sunM);
 set3('eye',eye);set3('sun',sun);gl.uniform1f(loc('time'),t);
 ['silk','grain','positions','sm','shot','depth','people'].forEach((s,i)=>gl.uniform1i(loc(s),i))
}
let camera;
function render(d,cam,film=false,debug=false){
 resize();const {eye,target,fov}=cam,b=d.bars,p=d.p,t=d.t;
 const f=1/Math.tan(fov*Math.PI/360),v=look(eye,target,cam.up);
 const vp=M(perspective(cw/ch,f),v),right=mul([v[0],v[4],v[8]],cw/ch/f),up=mul([v[1],v[5],v[9]],1/f),forward=[-v[2],-v[6],-v[10]];
 camera={eye,vp,right,up,forward};
 gl.activeTexture(gl.TEXTURE2);gl.texSubImage2D(T2,0,0,0,W,H,gl.RGB,gl.FLOAT,p);
 silhouettes(t,film);
 gl.enable(gl.DEPTH_TEST);
 for(let pass of [0,1]){
  let m=pass?vp:sunM;
  gl.bindFramebuffer(gl.FRAMEBUFFER,pass?sceneFB:shadowFB);
  gl.viewport(0,0,pass?cw:shadowSize,pass?ch:shadowSize);gl.clearColor(.135,.086,.061,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  use(pass?solid:depthSolid,m,eye,t);set3('offset',[0,0,0]);rooms[0]();
  for(let j of [0,2]){set3('offset',[0,b[j],b[j+1]]);rooms[1]()}
  set3('offset',[0,Y0+.1,0]);rooms[2]();
  use(pass?fabric:depthCloth,m,eye,t);gl.uniform4fv(loc('bars'),b);gl.uniform1f(loc('biasZ'),0);sheet();
  // Extra coverage for very large edge-clipped triangles in the opening shot.
  if(pass&&film&&t<3.2){gl.uniform1f(loc('biasZ'),.01);closeSheet()}
 }
 gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
 use(points,vp,eye,t);gl.bindVertexArray(null);gl.drawArrays(gl.POINTS,0,1720);
 gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.activeTexture(gl.TEXTURE4);gl.generateMipmap(T2);
 use(post,vp,eye,t);set3('rightV',right);set3('upV',up);set3('forward',forward);gl.drawArrays(gl.TRIANGLES,0,3);
 if(debug){
  use(lines,vp,eye,t);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  let g=[];
  for(let k=0;k<N*3;k+=3){
   for(let l of [3,3*W])if(k>=l&&(l>3||k%(W*3)))g.push(p[k],p[k+1],p[k+2],p[k-l],p[k-l+1],p[k-l+2])
  }
  gl.uniform4f(loc('ink'),.33,.91,1,.39);wire(gl.LINES,new Float32Array(g));g=[];
  for(let j of [0,2])for(let i=0;i<20;i++){
   let at=(x,a)=>[x,b[j]+R*Math.sin(a*Math.PI/10),b[j+1]+R*Math.cos(a*Math.PI/10)];
   g.push(...at(-7.66,i),...at(7.66,i));for(let x=-7.6;x<7.7;x+=.4)g.push(...at(x,i),...at(x,i+1))
  }
  gl.uniform4f(loc('ink'),1,.43,.13,.91);wire(gl.LINES,new Float32Array(g));gl.disable(gl.BLEND)
 }
}
