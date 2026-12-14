'use strict';
const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p; gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const base = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
#define PI 3.14159265
#define TAU 6.2831853
#define sat(x) clamp(x,0.,1.)
uniform float T;
uniform vec2 res, ball;
uniform vec3 sun, eye;
uniform mat3 camera;
uniform float lens;
uniform sampler2D waves,flux,rock;
const vec2 domain=vec2(11.,15.);
const vec2 disk=vec2(1.12,0.32);
const vec2 roof=vec2(-.95,-1.5);
const float H=6.6, R=3.74, bed=-1.52;
float sq(float a){return a*a;}
vec2 rot(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 water(vec2 p){return textureLod(waves,p/domain+.5,0.).xyz;}
vec3 normalAt(vec2 p){return normalize(vec3(-water(p).yz,1.).xzy);}
float opening(vec3 p){
  vec2 a=p.xz+(H-p.y)*sun.xz/sun.y-roof;
  return 1.-smoothstep(R-.13,R+.13,length(a));
}
`;
const mineral = base+`
in vec2 uv;
out vec4 color;
float n(vec2 p, float m){
  p*=m;vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(mod(i,m)),hash(mod(i+vec2(1,0),m)),f.x),
    mix(hash(mod(i+vec2(0,1),m)),hash(mod(i+1.,m)),f.x),f.y);
}
float folds(vec2 p,float m){
  p*=m;vec2 i=floor(p),f=fract(p);
  float a=4.,b=4.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 o=vec2(x,y),j=mod(i+o,m);
    vec2 v=o+.13+.74*vec2(hash(j),hash(j+23.66))-f;
    float d=dot(v,v);
    b=min(b,max(a,d));a=min(a,d);
  }
  return sqrt(b)-sqrt(a);
}
void main(){
  vec2 p=uv;
  float g=hash(gl_FragCoord.xy);
  float a=n(p,4.)*.46+n(p,9.)*.24+n(p,18.)*.15+n(p,46.)*.1+n(p,115.)*.05;
  vec2 q=p+vec2(.12,.06)*a;
  float b=n(q,7.)*.42+n(q,17.)*.25+n(q,48.)*.16+n(p,128.)*.1+.07*g;
  float vein=exp(-abs(b-.52)*92.)*(.15+.85*n(p,8.));
  float pits=smoothstep(.73,.9,n(p,216.)*.62+g*.38);
  vec2 v=p+.047*vec2(a,b);
  float foil=folds(v,10.)*.5+folds(v,27.)*.23+folds(v,63.)*.123+
    .095*n(v,109.)+.047*n(v,270.)+.018*g;
  color=vec4(a*.63+b*.37-.24*vein-.31*pits,b,foil,g);
}`;
const waveFS=base+`
in vec2 uv;
out vec4 result;
uniform vec4 impulses[16];
vec3 train(vec2 p,vec2 d,float k,float a,float speed,float seed){
  vec2 side=vec2(-d.y,d.x);
  float wobble=dot(p,side)*k*.21+T*speed*.31+seed;
  float arg=dot(p,d)*k+sin(wobble)*.67-T*speed+seed;
  return a*vec3(sin(arg),cos(arg)*k*(d+.14*cos(wobble)*side));
}
void main(){
  vec2 p=(uv-.5)*domain;
  vec3 w=vec3(0.);
  for(int i=0;i<17;i++){
    float f=float(i),phi=f*2.407+.53;
    float k=2.6*exp(.185*f);
    w+=train(p,vec2(cos(phi),sin(phi)),k,(.031-.00073*f)/k,
      sqrt(9.81*k)*.61,f*31.74);
  }
  for(int i=0;i<16;i++){
    vec4 ev=impulses[i];float t=T-ev.z;
    if(t<0.||t>6.||ev.w==0.)continue;
    vec2 d=p-ev.xy;float r=sqrt(dot(d,d)+.002);
    float x=r-t*1.52;
    float width=.23+.17*t;
    float att=ev.w*smoothstep(0.,.10,t)*exp(-.55*t-sq(x/width))/(1.+2.1*r);
    float ph=x*18.-1.6*t-2.*x*x;
    w+=att*vec3(sin(ph),d/r*((18.-4.*x)*cos(ph)-sin(ph)*(2.*x/sq(width)+2.1/(1.+2.1*r))));
  }
  vec2 d=p-ball;float r=max(.001,length(d));
  float men=.013*exp(-max(0.,r-.32)*27.);
  w+=vec3(men,-27.*men*d/r);
  result=vec4(w,1.);
}`;
// Project a regular water mesh onto two receivers. The fragment derivative
// of the inverse map gives irradiance, including overlapping folds.
const fluxVS=base+`
uniform int wall;
uniform vec2 grid;
out vec2 source;
out float power;
void main(){
  float i=float(gl_VertexID);
  vec2 u=vec2(mod(i,grid.x+1.),floor(i/(grid.x+1.)))/grid;
  source=(u-.5)*domain;
  vec3 p=vec3(source.x,water(source).x,source.y),n=normalAt(source);
  vec3 s=sun;
  power=opening(p)*(1.-smoothstep(4.35,4.56,abs(p.x)))*(1.-smoothstep(6.42,6.74,abs(p.z)));
  vec2 st;
  if(wall==0){
    vec3 d=refract(s,n,.75019);
    vec3 hit=p+d*((bed-p.y)/d.y);
    st=hit.xz/domain+.5;
  }else{
    vec3 d=reflect(s,n);
    float t=(6.-p.x)/max(d.x,.20);
    vec3 hit=p+t*d;
    power*=smoothstep(.19,.32,d.x);
    st=vec2(hit.z/16.8+.5,hit.y/7.);
  }
  gl_Position=vec4(st*2.-1.,0.,1.);
}`;
const fluxFS=base+`
uniform vec2 scaleFlux;
in vec2 source;
in float power;
out vec4 color;
void main(){
  vec2 a=dFdx(source),b=dFdy(source);
  float jac=abs(a.x*b.y-a.y*b.x)*scaleFlux.x;
  color=vec4(min(14.,jac)*power*scaleFlux.y,0.,0.,1.);
}`;
const sceneFS=base+`
in vec2 uv;
out vec4 color;
uniform bool reflections,refractions;
uniform int steps;
const vec3 solar=vec3(1.,.824,.54);
const vec3 blue=vec3(.30,.53,.61);
const vec3 ext=vec3(.42,.204,.146);
const vec2 hall=vec2(6.,8.4);
const vec2 inner=vec2(3.06,4.94);
const vec2 stride=vec2(.372,.38);
const float riser=.256;
const float radius=.352;
vec3 orb;
float seed;
struct Hit{float t;vec3 n;int id;};
void test(inout Hit h,float t,vec3 n,int id){
  if(t>.0006&&t<h.t)h=Hit(t,n,id);
}
float sphere(vec3 p,vec3 d,float r){
  float b=dot(p,d),det=b*b-dot(p,p)+r*r;
  return det>0.?-b-sqrt(det):-1.;
}
void cylinder(inout Hit h,vec3 p,vec3 d,vec2 c,float r,float lo,float hi,int id){
  vec2 v=p.xz-c;
  float a=dot(d.xz,d.xz),b=dot(d.xz,v);
  float delta=b*b-a*(dot(v,v)-r*r);
  if(delta<0.)return;
  float s=sqrt(delta);
  float t=(-b-s)/a,t2=(-b+s)/a;
  if(t2<.001||t>h.t)return;
  float cap=((d.y<0.?hi:lo)-p.y)/d.y;
  if(cap>t&&cap<t2)test(h,cap,vec3(0.,-sign(d.y),0.),id+1);
  float y=p.y+t*d.y;
  if(y>lo&&y<hi){
    vec2 n=(v+d.xz*t)/r;
    test(h,t,vec3(n.x,0.,n.y),id);
  }
}
vec2 colCenter(vec2 p){return vec2(sign(p.x)*4.78,clamp(floor((p.y+2.5)/5.),-1.,1.)*5.);}
Hit trace(vec3 p,vec3 d){
  Hit h=Hit(100.,vec3(0,1,0),-1);
  vec3 inv=1./d;
  float bt=sphere(p-orb,d,radius);
  if(bt>0.)test(h,bt,normalize(p+d*bt-orb),5);
  vec2 lim=(sign(d.xz)*hall-p.xz)*inv.xz;
  test(h,lim.x,vec3(-sign(d.x),0,0),2);
  test(h,lim.y,vec3(0,0,-sign(d.z)),2);
  if(d.y>0.){
    float t=(H-p.y)*inv.y;
    vec2 hole=p.xz+t*d.xz-roof;
    if(length(hole)>R)test(h,t,vec3(0,-1,0),3);
    else{
      vec2 v=p.xz+(t+.45*inv.y)*d.xz-roof;
      if(length(v)>R)test(h,t,vec3(normalize(-v),0.).xzy,3);
      else test(h,t,vec3(0,-1,0),0);
    }
  }
  // Nested stone terraces. Horizontal treads and risers share boundaries.
  vec2 farSide=sign(d.xz);
  for(int j=0;j<=steps-3;j++){
    float k=float(j);
    vec2 edge=inner+stride*k;
    float y=bed+riser*k;
    float t=(y-p.y)*inv.y;
    vec2 a=abs(p.xz+t*d.xz);
    if((j==7||all(lessThanEqual(a,edge)))&&(j==0||any(greaterThanEqual(a,edge-stride))))
      test(h,t,vec3(0,1,0),1);
    if(j==7)break;
    vec2 ts=(farSide*edge-p.xz)*inv.xz;
    vec2 height=p.y+ts*d.y-y;
    if(height.x>=0.&&height.x<=riser&&abs(p.z+d.z*ts.x)<edge.y)
      test(h,ts.x,vec3(-sign(d.x),0,0),1);
    if(height.y>=0.&&height.y<=riser&&abs(p.x+d.x*ts.y)<edge.x)
      test(h,ts.y,vec3(0,0,-sign(d.z)),1);
  }
  for(int i=0;i<steps-4;i++){
    vec2 c=vec2(i<3?-4.78:4.78,float(i%3-1)*5.);
    if(abs(dot(p.xz-c,vec2(-d.z,d.x)))>.78)continue;
    cylinder(h,p,d,c,.68,-.98,.43,6);
    cylinder(h,p,d,c,.555,.43,.61,6);
    cylinder(h,p,d,c,.436,.61,5.87,8);
    cylinder(h,p,d,c,.555,5.87,6.13,6);
    cylinder(h,p,d,c,.694,6.13,H,6);
  }
  return h;
}
float light(vec3 p){
  vec3 a=p;
  if(p.y<0.){
    vec3 d=refract(sun,vec3(0,1,0),.75);
    a=p-d*(p.y/d.y);
  }
  float o=opening(a);
  vec2 c=colCenter(a.xz+vec2(-1.,0.));
  float t=clamp((a.x-c.x)/sun.x,0.,(H-a.y)/(-sun.y));
  vec2 path=a.xz-t*sun.xz;
  o*=smoothstep(.385,.54,length(path-c));
  vec3 v=a-orb;
  o*=smoothstep(.25,.42,length(v-sun*max(0.,dot(sun,v)))+max(0.,-dot(sun,v)));
  return o;
}
float energy(vec2 tc,float layer,float mip){
  vec2 coord=vec2(tc.x,.5*(clamp(tc.y,.002,.998)+layer));
  return 13.*textureLod(flux,coord,mip).r;
}
float focus(vec3 p,float mip){
  vec3 d=refract(sun,vec3(0,1,0),.75019);
  vec2 q=p.xz+(bed-p.y)*d.xz/d.y;
  return energy(q/domain+.5,0.,mip);
}
float bounce(vec3 p,float mip){
  vec3 d=sun*vec3(1.,-1.,1.);
  vec2 q=p.zy+(6.-p.x)*d.zy/d.x;
  return energy(vec2(q.x/16.8+.5,q.y/7.),1.,mip)*smoothstep(0.,.56,p.y);
}
float band(float a,float w){return 1.-smoothstep(.6*w,w,abs(a));}
float joint(float a,float w){return band(fract(a+.5)-.5,w);}
vec3 sky(vec3 d){
  float s=max(0.,dot(d,-sun));
  return vec3(1.2,1.87,2.36)+solar*(.78+pow(s,22.)*4.+pow(s,1100.)*38.);
}
vec3 metal(vec3 p,vec3 n,vec3 d){
  vec3 r=reflect(d,n);
  vec2 top=p.xz+r.xz*(H-p.y)/max(.001,r.y);
  float hole=(1.-smoothstep(R-.36,R+.36,length(top-roof)))*step(0.,r.y);
  float a=atan(r.x,r.z);
  float pillars=smoothstep(.7,.96,sin(a*10.));
  float h=smoothstep(-.15,.25,r.y);
  vec3 env=mix(vec3(.065,.24,.245),vec3(.87,.83,.73)*(1.-.72*pillars),h);
  env*=.26+.74*smoothstep(-.12,.08,abs(r.y-.32)-.2*sin(10.*a));
  env+=solar*(hole*2.22+pow(max(0.,dot(r,-sun)),185.)*16.);
  vec3 copper=vec3(.66,.217,.067);
  float patina=smoothstep(.54,.83,textureLod(rock,vec2(a*.23,n.y*.48),1.).r);
  vec3 c=mix(copper,vec3(.062,.145,.121),patina*.88);
  c*=.82+.18*hash(floor(n.xy*260.));
  c*=1.-.67*band(abs(n.y)-.082,.01);
  return c*(env+.13+max(0.,dot(n,-sun))*.46)+.1*pow(1.-abs(dot(n,d)),3.);
}
// The leaf is laid over a carved circular mosaic. C is the torn-out sector.
vec3 gild(vec3 stone,vec3 p,vec3 ray,float ca,float beam,float ao,float px){
  vec2 q=p.xz-disk;
  float r=length(q);
  if(r>1.91)return stone;
  float a=atan(q.y,q.x);
  float angle=abs(atan(q.y-.0,q.x)-1.98);
  vec2 st=rot(q,.19)*.84;
  float lod=clamp(log2(max(.001,px)*770.),0.,5.);
  vec4 tex=textureLod(rock,st,lod);
  float edge=tex.r-.48;
  float tooth=abs(fract(a/TAU*40.+.5)-.5);
  float spoke=abs(fract(a/TAU*80.)-.5);
  float rim=1.27+.41*pow(1.-2.*tooth,1.28);
  float gap=(.212-angle)*r+edge*.138+.005*(tex.a-.5);
  float split=min(gap,r-.446+edge*.1);
  float rad=r+edge*.022;
  float dist=max(.97-rad,min(rim-rad,rad-1.021));
  dist=max(dist,max(.018-abs(rad-1.76),.007-abs(rad-1.824)));
  dist=max(dist,min(.11-abs(rad-1.55),(.062-spoke)*.28));
  dist=min(dist,-split);
  float aa=clamp(px*.77,.0009,.018);
  float mask=smoothstep(-aa,aa,dist);
  float line=band(r-.865,.008)+band(r-.915,.004)+band(r-.34,.009);
  line+=band(length(vec2((tooth-.22)*.15,r-1.125))-.016,.004);
  float seams=joint(st.x*5.,.008)+joint(st.y*5.,.009);
  float dent=band(dist,.018);
  stone*=1.-.47*dent;
  if(mask<=.001)return stone;
  float stepT=.0016*exp2(lod*.57);
  vec2 grad=vec2(textureLod(rock,st+vec2(stepT,0),lod).b,
                 textureLod(rock,st+vec2(0,stepT),lod).b)-tex.bb;
  vec2 macro=st*.32;
  vec2 dg=vec2(textureLod(rock,macro+vec2(.002,0),0.).b,textureLod(rock,macro+vec2(0,.002),0.).b)-textureLod(rock,macro,0.).bb;
  grad=rot(grad*5.4+dg*7.2,-.19);
  grad+=.12*(tex.ag-.5);
  grad+=normalize(q+.0001)*.35*dent;
  vec3 n=normalize(vec3(grad.x,1.,grad.y));
  vec3 l=-refract(sun,vec3(0,1,0),.75);
  float spec=max(0.,dot(reflect(ray,n),l));
  float sheen=pow(max(.0,reflect(ray,n).y),3.);
  float glint=pow(spec,66.)*6.2+pow(spec,12.)*.85;
  float crumple=abs(dot(n,normalize(vec3(-.68,.34,.58))));
  float b=(.06+.46*max(0.,dot(n,l))+.68*sheen+glint+.21*crumple);
  b*=.43+.57*smoothstep(.01,.38,crumple);
  vec3 gold=vec3(1.,.442,.044)*(.76+.53*tex.r);
  gold=mix(gold,vec3(1.,.8,.34),sat(glint*.27));
  gold*=.105+b*(.27+beam*(.53+.63*ca));
  gold*=1.-.47*sat(line+.56*seams);
  gold*=1.-.2*dent;
  return mix(stone,gold*ao,mask);
}
vec3 shade(Hit h,vec3 p,vec3 d){
  if(h.id==0)return sky(d);
  vec3 n=h.n;
  if(h.id==5)return metal(p,n,d);
  float px=max(.0004,length(p-eye)*lens/res.y);
  vec2 st=abs(n.y)>.5?p.xz:vec2(dot(p.xz,abs(n.zx)),p.y);
  vec2 tile=st/vec2(1.08,.78);
  float ao=1.,trim=0.,relief=0.,arch=0.;
  vec3 albedo=vec3(.88,.82,.701);
  vec3 emit=vec3(0);
  float side=abs(n.x);
  float tall=0.;
  if(h.id==1){
    vec2 a=abs(p.xz);
    float k=clamp(floor((p.y-bed)/riser+.01),0.,7.);
    vec2 border=inner+stride*k-a;
    float edge=min(border.x,border.y);
    if(n.y>.9){
      tile=st/1.012;
      if(k>0.){
        tile=(border.x<border.y?p.zx:p.xz)/vec2(1.22,20.);
        tile.y=.5;
        trim=band(edge-.303,.008);
        relief=.32*band(edge-.35,.017);
      }else{
        float inset=max(a.x/3.06,a.y/4.94);
        trim=.58*band(inset-.928,.004)+.48*band(inset-.946,.002);
        if(length(st-disk)<1.842)tile=vec2(.5);
      }
      if(k<7.)ao*=.64+.36*smoothstep(0.,.21,edge);
      ao*=.36+.64*smoothstep(.56,1.02,length(colCenter(p.xz)-p.xz));
    }else{
      tile.y=.5;
      float f=fract((p.y-bed)/riser);
      ao*=.57+.29*smoothstep(.0,.24,f);
      relief=band(f-.85,.036)*.36;
    }
  }else if(h.id==2){
    // Recessed blind arcades with circular bronze latticework.
    float period=side>.5?5.:4.2;
    vec2 a=vec2(mod(st.x,period)-.5*period,p.y-3.46);
    float sd=length(vec2(a.x,max(0.,a.y)))-period*.302;
    sd=max(sd,.62-p.y);
    arch=1.-smoothstep(-.015,.015,sd);
    ao*=1.-.41*band(sd-.235,.048)-.21*band(sd-.056,.032);
    trim=.65*band(sd-.155,.021)+band(sd-.193,.009);
    relief=band(sd-.105,.022)*.28;
    if(sd<0.&&p.x>5.9&&side>.5&&p.z>0.){
      ao*=.61+.29*smoothstep(0.,.34,-sd);
      trim+=.76*band(sd+.125,.012);
    }else if(sd<0.){
      float inside=smoothstep(0.,.365,-sd);
      float low=smoothstep(.56,2.45,p.y);
      float window=smoothstep(1.12,1.28,p.y);
      vec2 g=rot(a,.785398)*3.1;
      vec2 b=fract(g)-.5;
      float mesh=max(band(length(b)-.46,.035),band(length(abs(b)-.5)-.35,.024));
      mesh=max(mesh,max(joint(g.x*.25,.012),joint(g.y*.25,.012)));
      float grill=mesh*inside*window;
      trim+=grill;
      emit=vec3(.025,.075,.086)*inside*low*(1.-.84*grill);
      emit+=vec3(.065,.042,.017)*smoothstep(3.2,5.24,p.y)*inside;
      ao*=.14+.23*inside+.22*grill;
      tile=vec2(.5);
    }
    ao*=.53+.47*smoothstep(.25,.88,p.y);
    tall=p.y;
  }else if(h.id==3){
    float r=length(p.xz-roof)-R;
    tile=vec2(r*1.59,atan(p.z-roof.y,p.x-roof.x)*12.7324);
    trim=band(r-.088,.04)+band(r-.4,.016);
    ao=.67+.29*cos(23.*r)*exp(-r*.74);
    if(n.y>-.9){ao=1.;emit=solar*.73;}
  }else{
    vec2 q=p.xz-colCenter(p.xz);
    float angle=atan(q.y,q.x);
    st=vec2(angle*.5,p.y);
    tile=vec2(.5,st.y*.67+.6);
    if(h.id==8){
      float phase=fract(angle*3.8197186)-.5;
      float flute=smoothstep(.04,.42,abs(phase));
      n=normalize(n+vec3(n.z,0,-n.x)*phase*1.45*(1.-smoothstep(.36,.47,abs(phase))));
      ao=.72+.27*flute;
      ao*=.63+.37*smoothstep(.58,1.,p.y)*smoothstep(-5.94,-5.46,-p.y);
      trim=band(p.y-.73,.025)+band(p.y-5.75,.021);
    }else{
      tile=vec2(.5);
      trim=band(p.y-.52,.026)+band(p.y-.286,.012)+band(p.y-6.05,.048);
      float lathe=sin(p.y*71.);
      ao=.78+.16*lathe;
      n=normalize(n+vec3(0,.54*cos(p.y*71.),0));
      if(h.id==7)ao=1.;
    }
    tall=p.y;
  }
  if(tall>0.){
    float y=tall;
    trim+=band(y-5.86,.037)+band(y-6.19,.045)+band(y-.49,.015);
    ao*=1.-.36*band(y-6.08,.092)-.29*band(y-.55,.026);
    ao*=1.-.45*smoothstep(6.12,H,y);
  }
  float mip=clamp(log2(px*621.),0.,6.);
  vec4 tex=textureLod(rock,st*.48,mip);
  vec4 fine=textureLod(rock,st*2.8,mip+1.9);
  vec2 seams=abs(fract(tile+.5)-.5);
  float sl=min(seams.x,seams.y);
  float grout=(1.-smoothstep(.0015,.005+px*.44,sl))*.46;
  ao*=1.-grout+.095*band(sl-.007,.003);
  albedo*=.72+.43*tex.r+.15*(fine.r-.5)+.081*hash(floor(tile));
  float wet=1.-smoothstep(.002,.14,p.y+.051*(tex.g-.5));
  albedo=mix(albedo,albedo*vec3(.71,.855,.87),wet);
  if(h.id==1||h.id==2)ao*=.67+.33*smoothstep(0.,.48,min(6.-abs(p.x),8.4-abs(p.z)));
  albedo=mix(albedo,vec3(.62,.33,.085),sat(trim));
  float o=light(p);
  float depth=sat(-p.y*.89);
  float ca=0.,ref=0.;
  if(p.y<.01)ca=focus(p,.32);
  if(p.y>.0&&p.x>1.5&&h.id!=3)ref=bounce(p,1.14);
  vec3 l=mix(-sun,-refract(sun,vec3(0,1,0),.75),wet);
  float diffuse=max(0.,dot(l,n)+relief);
  float skyLight=sat(dot(n,normalize(vec3(roof.x-p.x,H-p.y,roof.y-p.z))))*.7+.26;
  vec3 amb=mix(vec3(.049,.058,.071),vec3(.236,.252,.271),skyLight);
  amb+=vec3(.042,.029,.018)*sat(p.y*.4+.19);
  amb+=vec3(.012,.041,.048)*sat(1.-abs(p.y)*.38);
  amb*=mix(vec3(1),vec3(.29,.76,.87),depth);
  vec3 irradiance=solar*o*diffuse*(2.13+2.43*depth*(ca-.51))*exp(-max(0.,-p.y)*ext*.77);
  vec3 reflLight=vec3(1.,.912,.59)*ref*(.288+1.35*max(0.,dot(n,vec3(-sun.x,sun.y,-sun.z))));
  float spec=max(0.,dot(reflect(d,n),l));
  vec3 c=albedo*(amb+irradiance+reflLight)*ao+emit;
  c+=solar*o*pow(spec,64.)*(.19+wet*.31+trim)*ao;
  if(h.id==1&&p.y<bed+.005)c=gild(c,p,d,ca,o,ao,px);
  return c;
}
float particles(vec3 a,vec3 d,float t,float freq){
  vec3 pos=a*freq;
  float y=floor(pos.y);
  vec2 cell=floor(pos.xz);
  float id=hash(cell+y*45.23);
  vec3 f=vec3(id,hash(cell+id),hash(cell-y*1.86))*.84+.08-fract(pos);
  float dist=length(f-dot(f,d)*d);
  return (1.-smoothstep(.001,.008+.0018*t,dist))*step(.52,id);
}
vec3 travel(vec3 c,vec3 p,vec3 d,float len,bool under){
  if(len<.001)return c;
  float L=min(len,under?9.:17.);
  vec3 trans=exp(-len*(under?ext:vec3(.007,.008,.009)));
  float sum=0.,dots=0.;
  for(int i=0;i<steps;i++){
    float t=(float(i)+seed)*.1*L;
    vec3 a=p+d*t;
    float v;
    if(under){
      vec3 r=refract(sun,vec3(0,1,0),.75);
      vec2 q=a.xz-r.xz*(a.y/r.y);
      vec3 w=water(q);
      vec2 b=q+(r.xz/r.y+min(.45,-a.y*.33)*w.yz)*(bed);
      float f=energy(b/domain+.5,0.,1.6);
      // Smooth striations across the sun shaft, bent by the local slope.
      vec2 axis=normalize(vec2(r.z,-r.x));
      float u=dot(q+.36*w.yz*a.y,axis);
      float sha=pow(.5+.5*cos(10.4*u+1.6*sin(u*4.12+.18*T)+.36*T),6.);
      f*=.66+sha*2.21;
      v=(.33+.78*f)*opening(vec3(q.x,0,q.y))*exp(-t*.16);
    }else{
      v=opening(a);
    }
    sum+=v;
    dots+=particles(a+vec3(.028,.043,.018)*T,d,t,under?2.18:1.32)*v;
  }
  float forward=pow(max(0.,dot(d,-sun)),6.);
  vec3 fog=under?vec3(.009,.104,.119):vec3(.24,.286,.32);
  vec3 glow=under?vec3(.156,.246,.204):vec3(1.16,.816,.427);
  return c*trans+fog*(1.-trans)+glow*(sum*.1*L*(under?.135:.025)*(.65+2.7*forward)+dots*.57);
}
float surface(vec3 p,vec3 d,float side){
  float slope=d.y*side;
  float lo=0.,hi=25.;
  float y=p.y*side;
  if(y>.104&&slope>=-.0001)return 100.;
  if(slope<-.0001){
    lo=max(0.,(.104-y)/slope);hi=min(hi,(-.104-y)/slope);
  }else if(slope>.0001)hi=min(hi,(.104-y)/slope);
  if(lo>=hi)return 100.;
  float t=lo,prev=lo;
  for(int i=0;i<19;i++){
    vec3 a=p+d*t;
    float dist=(a.y-water(a.xz).x)*side;
    if(dist<=.0001){
      for(int j=0;j<5;j++){
        float mid=.5*(prev+t);
        vec3 b=p+d*mid;
        if((b.y-water(b.xz).x)*side>0.)prev=mid;else t=mid;
      }
      return t;
    }
    prev=t;
    t+=max(.002,dist/(.196+abs(slope))*.96);
    if(t>hi)return 100.;
  }
  return 100.;
}
void main(){
  seed=hash(gl_FragCoord.xy);
  orb=vec3(ball.x,.106+water(ball).x,ball.y);
  vec2 nd=(2.*uv-1.)*vec2(res.x/res.y,1.);
  vec3 d=normalize(camera*vec3(nd*lens,1.));
  bool sub=eye.y<water(eye.xz).x;
  float side=sub?-1.:1.;
  float t=surface(eye,d,side);
  vec3 c=vec3(0),p=eye,r=d,b=d;
  bool hitWater=false;
  float F=0.;
  int passes=1;
  for(int pass=0;pass<passes;pass++){
    vec3 ray=pass==0?d:(pass==1?r:b);
    bool under=pass==2?!sub:sub;
    if(pass==1&&F==0.)continue;
    Hit h=trace(p,ray);
    if(pass==0&&t<h.t){
      hitWater=true;
      p=eye+t*d;
      vec3 n=normalAt(p.xz)*side;
      if(dot(n,d)>-.0001)n=normalize(n-d*(dot(n,d)+.0001));
      float eta=sub?1.333:.75019;
      r=reflect(d,n);b=refract(d,n,eta);
      bool tir=dot(b,b)<.01;
      float ci=-dot(n,d),ct=abs(dot(n,b));
      F=tir?1.:.5*(sq((eta*ci-ct)/(eta*ci+ct))+sq((ci-eta*ct)/(ci+eta*ct)));
      if(!reflections)F=0.;
      if(!refractions||tir)b=d;
      passes=F<.999?3:2;
    }else{
      vec3 rad=travel(shade(h,p+ray*h.t,ray),p,ray,h.t,under);
      if(pass==1&&!sub)rad+=solar*opening(p)*pow(max(0.,dot(r,-sun)),1400.)*48.;
      c+=rad*(pass==0?1.:(pass==1?F:1.-F));
    }
  }
  if(hitWater)c=travel(c,eye,d,t,sub);
  color=vec4(sqrt(max(c,0.)*.103),1.);
}`;
const postFS=base+`
in vec2 uv;
out vec4 color;
uniform sampler2D scene;
vec3 raw(vec2 p,float l){vec3 s=textureLod(scene,p,l).rgb;return s*s*9.70874;}
void main(){
  vec3 c=raw(uv,0.);
  vec3 bloom=vec3(0);
  for(int i=0;i<8;i++){
    float a=float(i)*2.4;
    vec2 v=vec2(cos(a),sin(a))/res;
    bloom+=max(vec3(0),raw(uv+v*6.,2.75)-.77)*.018;
    bloom+=max(vec3(0),raw(uv+v*25.,4.6)-.56)*.016;
  }
  c+=bloom;
  c*=1.06-.36*dot(uv-.5,uv-.5);
  c=max(c-.017,0.);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  c=pow(sat(c),vec3(.472));
  c=mix(c,vec3(dot(c,vec3(.24,.65,.11))),-.068);
  c+=vec3(.0,.013,.017)*(1.-c);
  c+=(hash(gl_FragCoord.xy)-.5)*.012;
  color=vec4(c,1.);
}`;
