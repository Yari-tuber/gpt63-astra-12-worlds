"use strict";
const canvas=document.getElementById("view"), gl=canvas.getContext("webgl2",{alpha:false,antialias:false,preserveDrawingBuffer:true});
if(!gl) {document.body.classList.add("failed");throw Error('WebGL 2 required')}
const PI=Math.PI,TAU=2*PI,{cos,sin,abs,sqrt,pow,max,min,floor}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t, smooth=t=>clamp(t)**2*(3-2*clamp(t)),ramp=(a,b,t)=>smooth((t-a)/(b-a)),
add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,b)=>a.map(x=>x*b),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],unit=a=>mul(a,1/(Math.hypot(...a)||1)),lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
let seed=119;function rand(a=0,b=1){seed=seed*16807%2147483647;return mix(a,b,seed/2147483647)}
const I=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
T=(x=0,y=0,z=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],
X=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1],
Y=a=>[cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,0,0,0,1],
Z=a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1],
sc=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1],
mm=(a,b)=>b.map((v,i)=>{let k=i&3,j=i-k;return a[k]*b[j]+a[k+4]*b[j+1]+a[k+8]*b[j+2]+a[k+12]*b[j+3]}),M=(...ms)=>ms.reduce(mm),
pt=(m,[x,y,z],w=1)=>[0,1,2].map(i=>m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]*w),
basis=(x,y,z,p)=>[...x,0,...y,0,...z,0,...p,1],
up=[0,1,0],zero=[0,0,0],axis=[0,0,1];
function aim(a,b){
 let z=unit(sub(b,a)),x=unit(cross(abs(z[1])>.98?[1,0,0]:up,z));return basis(x,cross(z,x),z,a)
}
function vp(eye,target,fov,aspect){
 let z=unit(sub(eye,target)),x=unit(cross(up,z)),y=cross(z,x),k=1/Math.tan(fov*PI/360);
 return mm([k/aspect,0,0,0,0,k,0,0,0,0,-1.001,-1,0,0,-.08004,0],
 [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])
}
function program(v,f){
 let p=gl.createProgram();
 for(let [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
 let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
 gl.attachShader(p,s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 let loc={};return (uniforms={})=>{gl.useProgram(p);for(let k in uniforms){let l=loc[k]??(loc[k]=gl.getUniformLocation(p,k)),v=uniforms[k];if(l===null)continue;
 if(v instanceof WebGLTexture){let u=k==='noiseTex'?0:k==='src'?1:2;gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,u)}
 else if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===16)gl.uniformMatrix4fv(l,false,v);else gl['uniform'+v.length+'fv'](l,v)}
 }
}
function tex(w,h,data=null){
 let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,data?gl.REPEAT:gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t
}
const noiseTex=tex(256,256,Uint8Array.from({length:262144},()=>rand(0,256)));
function target(w,h,depth=true){
 let t=tex(w,h),fb=gl.createFramebuffer(),d;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
 if(depth){d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d)}
 return {t,use(){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h)},dispose(){gl.deleteTexture(t);gl.deleteFramebuffer(fb);if(d)gl.deleteRenderbuffer(d)}}
}
let verts=[],idx=[],meshes=[];
function vertex(p,n,c){verts.push(...p,...n,...c)}
function face(a,b,c,d,col){
 let n=unit(cross(sub(b,a),sub(c,a))),i=verts.length/10;vertex(a,n,col);vertex(b,n,col);vertex(c,n,col);idx.push(i,i+1,i+2);if(d){vertex(d,n,col);idx.push(i,i+2,i+3)}
}
function grid(u,v,fn,col,flat=false){
 let offset=verts.length/10,rows=[];
 for(let j=0;j<=v;j++){let row=[];for(let i=0;i<=u;i++)row.push(fn(i/u,j/v,i,j));rows.push(row)}
 for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
 let a=rows[j][i],k=offset+j*(u+1)+i,c=typeof col==='function'?col(i/u,j/v,i,j):col;
 if(!flat)vertex(a,unit(cross(sub(rows[j][min(i+1,u)],rows[j][max(0,i-1)]),sub(rows[min(j+1,v)][i],rows[max(j-1,0)][i]))),c);
 if(i<u&&j<v){if(flat){let b=rows[j][i+1],e=rows[j+1][i+1],d=rows[j+1][i];face(a,b,e,null,c);face(a,e,d,null,c)}else idx.push(k,k+1,k+u+2,k,k+u+2,k+u+1)}
 }
}
function box(m,x,y,z,c){
 let p=Array.from({length:8},(_,i)=>pt(m,[(i&1?1:-1)*x/2,(i&2?1:-1)*y/2,(i&4?1:-1)*z/2]));
 for(let [a,b,d,e] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])face(p[a],p[b],p[d],p[e],c)
}
function lathe(m,profile,c,n=32,arc=TAU,start=0){
 let rows=profile.map(([r,y])=>Array.from({length:n+1},(_,i)=>pt(m,[r*sin(start+arc*i/n),y,r*cos(start+arc*i/n)])));
 for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
 let a=rows[j-1],b=rows[j];face(a[i],a[i+1],b[i+1],b[i],typeof c==='function'?c(j,i):c)}
}
function cyl(m,r,h,c,n=32,r2=r){lathe(m,[[.0001,-h/2],[r,-h/2],[r2,h/2],[.0001,h/2]],c,n)}
function ring(m,r,w,h,c,n=64,arc=TAU,start=0){
 let a=r-w/2,b=r+w/2;lathe(m,[[a,-h/2],[b,-h/2],[b,h/2],[a,h/2],[a,-h/2]],c,n,arc,start)
}
function rod(a,b,r,c,n=7,r2=r){
 let m=mm(aim(a,b),X(PI/2));lathe(m,[[r,0],[r2,Math.hypot(...sub(b,a))]],c,n)
}
function line(points,r,c,n=6){for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c,n)}
function bake(group='solid'){
 let vao=gl.createVertexArray();gl.bindVertexArray(vao);
 let vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12)}
 let ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW);
 let count=idx.length;verts=[];idx=[];
 let mesh=(m=I,lit=0,fade=1)=>{meshes.push({vao,count,m,lit,fade,group})};mesh.count=count;return mesh
}
const shared=`
uniform mat4 VP;
uniform float water,time,rev,show,lightOn,cut;
uniform vec3 eye;
uniform sampler2D noiseTex;
const vec3 sun=vec3(-.344,.165,-.924);
float noise(vec2 p){vec2 i=floor(p),f=fract(p);return texture(noiseTex,(i+f*f*(3.-2.*f)+.5)/256.).r;}
float fbm(vec2 p){return noise(p)*.51+noise(p*2.14+11.)*.27+noise(p*4.32)*.145+noise(p*9.1)*.075;}
vec3 haze(vec3 d){float s=max(0.,dot(d,sun));
return mix(vec3(.048,.104,.131),vec3(.29,.41,.43),smoothstep(-.3,.48,d.y))+vec3(1.,.54,.22)*(.48*pow(s,9.)+.52*pow(s,63.));}
vec3 mist(vec3 c,vec3 p){
 vec3 v=p-eye;float l=length(v);vec3 d=v/l;
 float f=1.-exp(-max(l-3.,0.)*(.006+.010*exp(-abs(p.y-water)*.26)));
 return mix(c,haze(d),f);}
`;
const solid=program(shared+`
layout(location=0)in vec3 pos;layout(location=1)in vec3 norm;layout(location=2)in vec4 color;
uniform mat4 model;
out vec3 p,N;out vec4 C;out vec3 local;
void main(){local=pos;p=(model*vec4(pos,1.)).xyz;N=mat3(model)*norm;C=color;
 gl_Position=VP*vec4(p,1.);}
`,shared+`
in vec3 p,N,local;in vec4 C;out vec4 frag;
uniform float lit,fade;
vec3 spec(vec3 n,vec3 v,vec3 l,float k){
 float x=max(0.,dot(normalize(l+v),n));return vec3(pow(x,k),pow(x,k*1.06),pow(x,k*1.12));}
void main(){
 if(rev>.5&&p.y<water)discard;
 vec3 v=normalize(eye-p),n=normalize(N);if(dot(v,n)<0.)n=-n;
 float id=C.a;
 vec3 c=C.rgb;
 if(id<5.9){
 vec2 uv=local.xy+local.z*vec2(.59,-.81);
 float a=noise(uv*18.),b=noise(uv*71.),o=fbm(uv*2.);
 float metal=step(.9,id)*(1.-step(2.1,id)),rock=1.-step(.1,id);
 n=normalize(n+(vec3(a,b,o)-.5)*(.048+.48*rock+.026*metal));
 vec3 r=reflect(-v,n);float fr=pow(1.-max(0.,dot(n,v)),3.);
 float amb=.4+.32*n.y;
 vec3 key=normalize(vec3(-.55,.85,.42));
 vec3 amber=vec3(1.,.79,.49),blue=vec3(.29,.72,.96);
 vec3 q=vec3(0.,4.,-2.)-p;float fill=22./(22.+dot(q,q));
 float wet=exp(-abs(p.y-water)*.47);
 vec3 base=c*(.57+.44*o+.18*a+.15*b);
 vec3 diff=amb*vec3(.44,.57,.69)+vec3(.92,.79,.61)*max(0.,dot(n,key))*.85+
 amber*max(0.,dot(sun,n))*.69+blue*max(0.,dot(n,vec3(.72,.36,-.53)))*.41+
 (.22+max(dot(normalize(q),n),0.))*fill*amber*(1.1+show);
 float ca=1.-abs(noise(uv*2.5+time*.36)+noise(uv*3.6-time*.24)-1.);
 diff+=vec3(.05,.83,.84)*wet*(.56+pow(ca,10.)*1.3);
 float band=pow(abs(sin(3.1*r.x+4.6*r.y+2.3*r.z)),12.);
 vec3 env=amber*(.8*band+1.3*pow(max(0.,r.y),8.))+
 blue*(.5*pow(max(0.,-r.y),3.)+.53*pow(max(0.,r.x),9.));
 vec3 hi=(spec(n,v,key,54.)*1.5+spec(n,v,sun,30.)*1.4+spec(n,v,normalize(q),34.)*fill*1.7)*amber+blue*spec(n,v,normalize(vec3(.9,.4,.0)),48.);
 c=base*diff*(1.-metal*.19)+metal*base*(env+hi*2.+fr*.86)+
 (hi+env*fr)*(.065+.06*metal+.09*wet);
 if(rock>.5){
 float g=fbm(uv*vec2(1.8,.76)+o*.7);
 c*=.33+1.23*g*g;c+=blue*(fr*.10+wet*pow(ca,9.)*.12)*g;
 c+=vec3(.66,.43,.24)*pow(max(0.,dot(-v,sun)),10.)*(.14+.53*fr)*g;
 }
 if(id>3.9&&id<4.1){
 float t=clamp(local.y/8.,0.,1.);
 c=mix(c,c*.41+C.rgb*vec3(.96,.93,.84)*(.51+t*.50)+vec3(.23,.1,.028)*fr,lit);
 c+=vec3(.17,.12,.054)*pow(1.-t,3.)*lit;
 }
 if(id>4.9)c+=vec3(.19,.034,.015)*fr;
 if(p.y<water)c=mix(c,vec3(.006,.12,.14),clamp((water-p.y)*.65,0.,1.));
 }else if(id>8.5)c*=.14+lit*1.05;
 else if(id>7.5)c*=.6+show*.55;
 else c*=1.+.045*sin(time*3.+p.x*72.);
 if(cut<.5){
 float side=smoothstep(6.,16.,abs(p.x));
 float occlusion=1.-.45*side-.23*smoothstep(7.,15.,p.z);
 if(id<5.9)c*=occlusion;
 if(id<3.9)c*=.78+.15*max(0.,n.y);
 c=mist(c,p);
 }else c=mix(c,vec3(.03,.07,.1),smoothstep(20.,60.,distance(eye,p))*.55);
 frag=vec4(c,fade);
}`);
const screenVS=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,.99999,1.);}`;
const sky=program(screenVS,shared+`
in vec2 uv;uniform vec3 forward,right,vertical;out vec4 frag;
void main(){vec3 d=normalize(forward+(uv.x*2.-1.)*right+(uv.y*2.-1.)*vertical);
 float s=distance(d,sun);
 if(cut>.5){frag=vec4(vec3(.028,.065,.086)+.078*(1.-length(uv-.5)),1.);return;}
 vec3 c=mix(vec3(1.,.56,.26),vec3(.19,.42,.52),smoothstep(.0,.54,d.y));
 float g=fbm(d.xy*vec2(4.,16.)+time*.017);
 c+=vec3(.99,.75,.45)*(.25*g+.5*exp(-s*6.)+(1.-smoothstep(.057,.061,s)));
 frag=vec4(c,1.);}
`);
const sea=program(shared+`
out vec3 p;
void main(){
 vec2 a=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.);
 p=vec3(a.x*90.,water,a.y*90.);
 gl_Position=VP*vec4(p,1.);}
`,shared+`
in vec3 p;uniform vec2 size;uniform sampler2D src;out vec4 frag;
float height(vec2 p){
 float t=time;
 float r=length(p);
 vec2 u=p*vec2(.95,2.45);
 return .42*noise(u+vec2(.33,.54)*t)+.22*noise(u*2.4-vec2(.56,.73)*t)+.065*noise(u*6.6+t*.93)
 +.04*sin(r*7.-t*2.6)+.12*sin(p.x*.86+p.y*2.1+t*1.6);}
void main(){
 vec2 u=p.xz;vec3 v=normalize(eye-p);
 float l=distance(eye,p),e=.018+l*.0015,h=height(u);
 vec2 g=(vec2(height(u+vec2(e,0)),height(u+vec2(0,e)))-h)/e;
 vec3 n=normalize(vec3(-.115*g.x,1.,-.09*g.y)),r=reflect(-v,n);
 float f=pow(1.-max(0.,dot(n,v)),3.);
 vec2 st=gl_FragCoord.xy/size;
 vec2 off=vec2(g.x*.025,g.y*.035)*(1.25-.72*f);
 vec3 reflection=texture(src,clamp(st+off,.002,.998)).rgb;
 vec3 c=vec3(.008,.088,.108)+vec3(.016,.19,.19)*(.32+h)*(.5+.5*sin(u.x+noise(u)*2.+time));
 float radius=length(p.xz);
 float ring=abs(radius-6.);
 float shore=min(abs(length(vec2(abs(p.x)-7.5,p.z-1.))-.85),abs(radius-3.4));
 float foam=(1.-smoothstep(.0,.65,shore))*(.25+.75*pow(.5+.5*sin(26.*shore-time*3.+h*7.),3.));
 c=mix(c,reflection*vec3(.89,.98,.99),.42+.52*f);
 c+=vec3(.08,.54,.51)*(foam*.47+exp(-ring*.82)*(.15+.4*h));
 vec3 a=normalize(vec3(0.,3.,-4.)-p);
 float s=pow(max(0.,dot(r,a)),85.)+pow(max(0.,dot(r,sun)),170.);
 c+=vec3(1.,.67,.26)*s*(.64+show)+vec3(.035,.18,.21)*max(0.,g.y)*.33+vec3(.028,.062,.068)*(1.-abs(h-.45));
 frag=vec4(mist(c,p),1.);}
`);
const shaft=program(shared+`
uniform vec3 a,b;uniform vec2 width;
out vec2 uv;out vec3 p;
void main(){
 uv=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:0.);
 vec3 x=normalize(cross(b-a,eye-a));
 p=mix(a,b,uv.y)+x*uv.x*mix(width.x,width.y,uv.y);
 gl_Position=VP*vec4(p,1.);
}`,shared+`
in vec3 p;in vec2 uv;uniform vec3 color;out vec4 frag;
void main(){if(rev>.5&&p.y<water)discard;
 float q=1.-abs(uv.x);
 float g=.65+.35*noise(vec2(uv.x*30.,uv.y*.9+time*.14));
 frag=vec4(color*q*q*g*(1.-.49*uv.y)*(1.-smoothstep(.91,1.,uv.y)),1.);}
`);
const dust=program(shared+`
out float b;
float hash(float x){return fract(sin(x*45.331)*4375.34);}
void main(){
 float i=float(gl_VertexID),j=hash(i+.37);
 vec3 p=vec3(hash(i+4.)*28.-14.,mod(j*18.+time*(.052+j*.16),18.)-4.,hash(i+7.)*26.-11.);
 p.x+=.4*sin(time*.35+i);
 gl_Position=VP*vec4(p,1.);float l=distance(p,eye);
 b=(.36+.64*pow(.5+.5*sin(i+time),3.))*smoothstep(1.,5.,l)*(.4+lightOn*.39+show*.21);
 if(p.y<water)b=0.;
 gl_PointSize=clamp(33.*j/l,1.,5.);
}`,`in float b;out vec4 frag;void main(){frag=vec4(vec3(1.,.78,.46)*b*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))),1.);}`);
const blur=program(screenVS,`
uniform vec2 dir;uniform sampler2D src;uniform float first;in vec2 uv;out vec4 frag;
void main(){
 vec3 c=vec3(0.);
 for(int i=-5;i<=5;i++){float x=float(i);vec3 t=texture(src,uv+dir*x).rgb;
 c+=max(vec3(0.),t-first*vec3(.65,.59,.53))*exp(-x*x*.079)*.164;}
 frag=vec4(c,1.);}
`);
const finish=program(screenVS,`
uniform sampler2D src,glow;uniform vec2 size;in vec2 uv;out vec4 frag;
void main(){
 vec2 e=.52/size;vec3 c=texture(src,uv).rgb;
 vec3 a=texture(src,uv+e).rgb,b=texture(src,uv-e).rgb,d=texture(src,uv+vec2(e.x,-e.y)).rgb,f=texture(src,uv-vec2(e.x,-e.y)).rgb;
 c=mix(c,(a+b+d+f)*.25,.49*smoothstep(.1,.43,length(a-b)+length(d-f)));
 vec3 shine=texture(glow,uv).rgb;
 c+=shine*.86;
 c=c*(1.25-.37*c)-.041+vec3(.003,.017,.026)+shine*.51;
 c+=vec3(.0,.016,.021)*(1.-smoothstep(.0,.38,c.r));
 c+=vec3(.08,.11,.125)*smoothstep(.67,1.,c.r);
 c*=1.05-.92*dot(uv-.5,uv-.5);
 c+=.021*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
 frag=vec4(c,1.);}
`);
let width,height,mainFB,refFB,blurA,blurB;
function resize(){
 let scale=min(devicePixelRatio||1,2048/innerWidth,1280/innerHeight);
 let w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
 if(width===w&&height===h)return;
 for(let f of [mainFB,refFB,blurA,blurB])if(f)f.dispose();
 width=canvas.width=w;height=canvas.height=h;
 mainFB=target(w,h);refFB=target(w>>1,h>>1);blurA=target(w>>2,h>>2,false);blurB=target(w>>2,h>>2,false)
}
function quad(shader,u,n=3){gl.bindVertexArray(null);shader(u);gl.drawArrays(gl.TRIANGLES,0,n)}
function drawScene(camera,s){
 resize();meshes.length=0;assemble(s);
 const [eye,look,fov]=camera,aspect=width/height,k=Math.tan(fov*PI/360),forward=unit(sub(look,eye)),right=unit(cross(forward,up)),vertical=cross(right,forward),VP=vp(eye,look,fov,aspect);
 const sharedU={noiseTex,time:s.t,water:s.water,show:s.pulse,lightOn:s.beam,cut:+s.cut},size=[width,height];
 function render(rev){
 let refl=M(T(0,s.water*2,0),sc(1,-1,1)),flip=v=>rev?[v[0],-v[1],v[2]]:v;
 let u={...sharedU,VP:rev?mm(VP,refl):VP,eye:rev?pt(refl,eye):eye,rev};
 (rev?refFB:mainFB).use();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 quad(sky,{...u,forward:flip(forward),right:flip(mul(right,k*aspect)),vertical:flip(mul(vertical,k))});
 function objects(transparent){
 solid(u);
 for(let o of meshes){
 if((o.fade<1)!==transparent||!o.fade||(rev&&(o.group==='near'||o.fade<1)))continue;
 gl.bindVertexArray(o.vao);solid({model:o.m,lit:o.lit,fade:o.fade});gl.drawElements(gl.TRIANGLES,o.count,gl.UNSIGNED_INT,0)
 }}
 objects(false);
 if(!rev&&!s.cut)quad(sea,{...u,size,src:refFB.t},6);
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);objects(true);
 gl.blendFunc(gl.ONE,gl.ONE);
 if(!s.cut){
 shaft(u);
 gl.bindVertexArray(null);beams(s,(a,b,r,j,color)=>{shaft({a,b,width:[r,j],color});gl.drawArrays(gl.TRIANGLES,0,6)});
 if(!rev){dust(u);gl.drawArrays(gl.POINTS,0,1450)}
 }
 gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
 }
 if(!s.cut)render(1);render(0);
 blurA.use();quad(blur,{src:mainFB.t,dir:[4/width,0],first:1});
 blurB.use();quad(blur,{src:blurA.t,dir:[0,4/height],first:0});
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);quad(finish,{src:mainFB.t,glow:blurB.t,size})
}
