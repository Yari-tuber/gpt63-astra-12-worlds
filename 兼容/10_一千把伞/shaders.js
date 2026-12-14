'use strict';
const common=`#version 300 es
precision highp float;
uniform vec3 eye,rt,up,fw;
uniform vec2 lens;
uniform float time;
const vec3 sun=vec3(-.466, .812,-.350);
const vec3 sx=vec3(-.6,0.,.8);
const vec3 sy=vec3(.6496,.5825,.4872);
vec3 shadow(vec3 p){p.z+=3.;return vec3(dot(p,sx)/49.,dot(p,sy)/49.,-dot(p,sun)/73.);}
vec4 proj(vec3 p){
 vec3 q=p-eye;
 float z=dot(fw,q);
 return vec4(dot(rt,q)*lens.x,dot(up,q)*lens.y,1.001*z-.16008,z);
}
`;
const vertex=common+`
layout(location=0)in vec3 position;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 color;
layout(location=3)in vec4 tag;
layout(location=4)in vec4 origin;
layout(location=5)in vec4 steps;
layout(location=6)in vec4 spin;
layout(location=7)in vec4 fabric;
layout(location=8)in vec4 coat;
uniform bool depthOnly,moving;
out vec3 world,N,C;
out vec2 uv;
flat out float mat;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
void main(){
 vec3 p=position,n=normal,c=color;
 mat=tag.x;uv=tag.zw;
 if(moving){
  float part=tag.y,cycle=steps.x,ht=steps.y;
  float bob=.026*cos(cycle*2.);
  if(part<5.){
   float ph=cycle+((part==1.||part==3.)?0.:3.141593);
   if(part>=3.){
    mat2 shin=rot(max(0.,cos(ph))*.78);
    p.yz=shin*(p.yz-vec2(.43,0))+vec2(.43,0);
    n.yz=shin*n.yz;
   }
   mat2 leg=rot(sin(ph)*.46-.14);
   p.yz=leg*(p.yz-vec2(.82,0))+vec2(.82,0);n.yz=leg*n.yz;
   p.y+=bob;
  }else if(part<7.){
   if(part==6.){
    mat2 arm=rot(-.36*sin(cycle));
    p.yz=arm*(p.yz-vec2(1.36,0))+vec2(1.36,0);n.yz=arm*n.yz;
   }
   if(mat==5.)c*=coat.rgb;
   p.y+=bob;
  }else{
   if(part==8.){
    if(mat==6.||mat==7.)c*=fabric.rgb;
    p.xz*=spin.w;
    p.y-=length(position.xz)*(1.-spin.w)*.74;
    p*=steps.z/ht;
    mat2 tw=rot(spin.x);p.xz=tw*p.xz;n.xz=tw*n.xz;
   }
   p.y+=1.015;
   mat2 tilt=rot(spin.y);p.yz=tilt*p.yz;n.yz=tilt*n.yz;
   mat2 rock=rot(spin.z);p.xy=rock*p.xy;n.xy=rock*n.xy;
   p+=vec3(.173,1.324+bob+.024*sin(cycle+steps.w),-.238);
  }
  p*=ht;
  mat2 dir=rot(origin.w);p.xz=dir*p.xz;n.xz=dir*n.xz;
  p+=origin.xyz;
 }
 N=n;C=c;world=p;
 gl_Position=depthOnly?vec4(shadow(p),1.):proj(p);
}`;
const frag=common+`
precision highp sampler2DShadow;
uniform sampler2DShadow depthTex;
uniform sampler2D noiseTex;
in vec3 world,N,C;
in vec2 uv;
flat in float mat;
out vec4 outCol;
float noise(vec2 p){return texture(noiseTex,p/256.).r;}
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float line(float w,float d){float a=fwidth(d)*.52+.0001;return 1.-smoothstep(w-a,w+a,abs(d));}
float shade(vec3 n){
 vec3 q=shadow(world+n*.024)*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.498))))return 1.;
 q.z-=.00029;
 vec2 t=vec2(.00038,0.);
 return .25*(texture(depthTex,q+t.xyy)+texture(depthTex,q-t.xyy)+texture(depthTex,q+t.yxy)+texture(depthTex,q-t.yxy));
}
void main(){
 vec3 n=normalize(N),V=eye-world;
 float dist=length(V);V/=dist;
 float facing=dot(V,n);
 if(facing<0.)n=-n;
 vec3 c=C;
 vec2 p=world.xz;
 float sh=shade(n),diff=max(0.,dot(sun,n))*sh;
 float fr=pow(1.-abs(facing),3.);
 float shine=0.;
 vec3 amb=vec3(.49,.582,.717)*(.78+.22*n.y);
 vec3 light=vec3(.995,.773,.536);
 vec3 lit=amb+light*diff*.76;
 vec3 glow=vec3(0.);
 vec3 H=normalize(V+sun);
 float spec=max(dot(n,H),0.);
 vec2 rail=vec2(mod(p.x,11.25)-5.625,mod(p.y-14.2,7.2)-3.6);
 float gold=step(16.5,p.y)*exp(-.25*dot(rail,rail));
 if(mat==1.){
  vec2 b=p*vec2(1.24,1.67);b.x+=.5*mod(floor(b.y),2.);
  vec2 m=abs(fract(b)-.5);
  float edge=max(m.x,m.y);
  float grit=noise(p*46.);
  float water=noise(p*1.94)+noise(p*6.2)*.35+grit*.19;
  c*=.63+.24*hash(floor(b))+.2*grit-.24*line(.017,edge-.5);
  float rd=length(p);
  float ring=line(.13,rd-12.)+line(.052,rd-11.54)+line(.048,rd-12.5)+line(.09,rd-7.1)+line(.105,rd-24.);
  float ray=abs(sin(atan(p.y,p.x)*16.))*rd/16.;
  ring+=line(.04,ray)*(step(7.1,rd)-step(12.,rd));
  if(p.y<14.5&&p.y>-15.)c=mix(c,vec3(.85,.72,.49),clamp(ring,0.,1.)*.70);
  if(p.y< -15.){
    float spacing=10.55+(-p.y-15.)*.125;
    float border=abs(mod(p.x,spacing)-spacing*.5);
    c*=.82+.36*step(2.99,border);
    c+=vec3(.27,.22,.15)*line(.052,border-3.);
  }
  float wet=smoothstep(.56,.98,water);
  shine=(pow(spec,55.)*.6+pow(spec,9.)*.11)*(.2+wet)*sh;
  vec2 pool=vec2(mod(p.x+5.275,10.55)-5.275,p.y+15.);
  glow+=vec3(1.,.48,.136)*(.82*exp(-dot(pool*vec2(.84,.253),pool*vec2(.84,.253)))+gold*.7)*(.4+.9*wet);
  glow+=vec3(.35,.56,.77)*(.28*fr+.094*wet);
  lit*=.86;
 }else if(mat==2.){
  vec2 b=vec2(abs(n.z)>.5?world.x:world.z,world.y)*vec2(.83,2.2);
  b.x+=.5*mod(floor(b.y),2.);
  c*=.86+.115*hash(floor(b))+.088*noise(b*33.)-.18*line(.016,fract(b.y)-.009);
  lit*=.96;glow+=vec3(.47,.23,.059)*gold;
 }else if(mat==3.){
  lit=vec3(1.39,1.27,1.06);
 }else if(mat==4.){
  shine=.74*pow(spec,28.)+.27*fr;
 }else if(mat==6.||mat==7.){
  float angle=min(uv.x,1.-uv.x);
  float rib=line(.009,angle)*smoothstep(.04,.37,uv.y);
  float lip=line(.012,1.-uv.y);
  c*=1.-rib*.32-lip*.29;
  float warm=smoothstep(.39,.72,C.r);
  lit=mix(vec3(.42,.56,.71),vec3(.96,.67,.49),warm)*(.8+.18*n.y)+light*diff*.62;
  lit+=warm*vec3(.105,.15,.069);
  shine=(pow(spec,42.)*.27+pow(spec,8.)*.056)*sh+.115*fr;
  glow+=vec3(.11,.129,.15)*lip+gold*vec3(.51,.23,.069);
  glow+=vec3(.09,.15,.18)*(1.-warm)*pow(max(0.,dot(n,normalize(V+vec3(.68,.61,.38)))),13.);
  if(mat==7.){
   if(facing<0.){lit=vec3(.94,.69,.45)*(.82+.28*uv.y);shine*=.32;glow+=vec3(.12,.032,.004);}
   float stitches=line(.002,angle-.025)*step(.54,fract(uv.y*83.));
   c+=vec3(.35,.27,.12)*stitches;
   vec2 q=uv*vec2(47.,70.);float drop=hash(floor(q));
   vec2 dr=fract(q)-.5;
   shine+=step(.83,drop)*.47*(1.-smoothstep(.018,.132,length(dr)));
   c*=.949+.1*noise(uv*423.);
  }
 }else if(mat==8.){lit=vec3(.89,.91,.94)*(.97+.13*n.y+.1*abs(facing));}
 else {lit+=vec3(.48,.23,.085)*gold;shine=.12*fr;}
 vec3 col=c*lit+glow+shine*vec3(.97,.888,.775);
 float fog=1.-exp(-.0076*max(0.,dist-4.)*clamp(1.1+fw.y*.88,.17,1.));
 col=mix(col,vec3(.354,.47,.577),fog);
 outCol=vec4(col,1.);
}`;
const quadVert=common+`
layout(location=0)in vec4 origin;
layout(location=1)in vec2 corner;
uniform highp int kind;
out vec2 uv;
void main(){
 uv=corner;
 if(kind==0||kind==3)gl_Position=vec4(uv,.99999,1.);
 if(kind==1)gl_Position=proj(origin.xyz+vec3(uv.x*.71,.027,uv.y*.62));
 if(kind==2)gl_Position=proj(origin.xyz-fw*.29+(rt*uv.x+up*uv.y)*origin.w*1.82);
}`;
const quadFrag=common+`
uniform highp int kind;
uniform vec2 res;
in vec2 uv;
out vec4 outCol;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 float r=length(uv);
 if(kind==0){
 float y=normalize(fw+rt*uv.x/lens.x+up*uv.y/lens.y).y;
 outCol=vec4(mix(vec3(.8,.642,.51),vec3(.145,.274,.41),smoothstep(-.08,.49,y)),1.);
 }else if(kind==1){outCol=vec4(.018,.033,.065,.75*exp(-3.7*r*r)*(1.-smoothstep(.74,1.,r)));}
 else if(kind==2){outCol=vec4(vec3(1.,.522,.16)*(exp(-r*5.)*.51+exp(-r*20.)*.64)*(1.-smoothstep(.6,1.,r)),1.);}
 else{
 vec2 p=uv*res/res.y;
 float vign=smoothstep(.32,2.24,length(p*vec2(.79,1.)))*.415;
 float grain=h(gl_FragCoord.xy)*.018;
 float rain=0.;
 for(int j=0;j<2;j++){
  vec2 q=p;q.x-=.113*q.y;
  q*=vec2(55.,4.7)*(1.+float(j)*.74);q.y+=time*(13.4+float(j)*4.);
  float a=h(floor(q));
  rain+=step(.78,a)*smoothstep(.0,.475,.5-abs(fract(q.y)-.5))*(1.-smoothstep(.0,.072,abs(fract(q.x)-a*.68)))*.119;
 }
 rain*=smoothstep(-.91,-.22,fw.y);
 outCol=vec4(vec3((rain+grain)/(.033+vign+rain)),vign+grain+.012+rain);
 }
}`;
