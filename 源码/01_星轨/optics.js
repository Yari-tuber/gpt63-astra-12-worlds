// All surface shaders work in display-referred colour. The final pass handles the lens.
const T=THREE, PI=Math.PI, TAU=2*PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t
function ease(a,b,t){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
let seed=72914
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function noiseMap(){
 const data=new Uint8Array(512*512)
 for(let i=0;i<data.length;i++) data[i]=rand()*256
 const map=new T.DataTexture(data,512,512,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 return map
}
const uni=value=>({value}), shared={
 clock:uni(0),grain:uni(noiseMap()),res:uni(new T.Vector2()),pin:uni(V()),macro:uni(0),arc:uni(0),orbCenter:uni(V()),pole:uni(V()),unfold:uni(1),light:uni(V(-.65,.52,.52).normalize()),reveal:uni(1)
}
const common=`
uniform float clock,macro,arc,reveal,unfold;
uniform vec3 pin,light,orbCenter,pole;
uniform vec2 res;
uniform sampler2D grain;
varying vec3 P,N,L;
varying vec2 tex;
float ns(vec2 p){return texture2D(grain,p/512.).r;}
float fb(vec2 p){
 return ns(p)*.49+ns(p*2.07)*.25+ns(p*4.15)*.14+ns(p*8.51)*.075+ns(p*17.4)*.045;
}
float sat(float x){return clamp(x,0.,1.);}
float sq(float a){return a*a;}
float gauss(float x){return exp(-x*x);}
vec3 emerging(vec3 col){
 float k=smoothstep(0.,1.,unfold*1.7-.62*min(1.,length(P.xz)*.1));
 return mix(vec3(.017,.037,.083),col,k);
}
float eclipse(){
  vec3 q=P-orbCenter;float h=dot(q,light);
  return mix(1.,smoothstep(.94,1.07,length(q-h*light)),.82*smoothstep(.05,.4,-h));
}
vec3 viewRay(){return normalize(cameraPosition-P);}
`
const vert=`
varying vec3 P,N,L;
varying vec2 tex;
void main(){
 vec4 pos=vec4(position,1.);vec3 n=normal;
 #ifdef USE_INSTANCING
   pos=instanceMatrix*pos;
   mat3 m=mat3(instanceMatrix);
   n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
 #endif
 tex=uv;L=position;P=(modelMatrix*pos).xyz;
 N=(vec4(normalMatrix*n,0.)*viewMatrix).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
function shader(frag,uniforms={},cfg={}){
 return new T.ShaderMaterial({vertexShader:vert,fragmentShader:common+frag,uniforms:{...shared,...uniforms},...cfg})
}
function metal(rgb,r=.24,type=0,dial=null){
 return shader(`
 uniform vec3 albedo;
 uniform float rough,kind;
 uniform sampler2D face;
 vec3 studio(vec3 v,float w){
  vec3 q=normalize(v);float a=atan(q.z,q.x), h=q.y;
  vec3 env=vec3(.05,.075,.12)+vec3(.08,.105,.14)*sat(h+.6);
  float s=dot(q,normalize(vec3(-.85,.53,-.61)));
  env+=vec3(1.9,1.69,1.36)*pow(sat(s),mix(130.,6.,w));
  env+=vec3(.45,.7,1.)*pow(sat(dot(q,normalize(vec3(.6,.5,-.75)))),mix(130.,4.,w));
  env+=vec3(.54,.67,.95)*gauss((h-.12)/(.04+.27*w))*(.45+.55*cos(a*3.));
  env+=vec3(1.,.89,.69)*gauss((q.x-.18)/(.032+.32*w))*smoothstep(-.35,.58,h)*1.25;
  env+=vec3(1.,.94,.83)*gauss((h-.69)/(.016+.123*w))*sat(-q.x+.2);
  env+=vec3(.79,.46,.23)*pow(sat(dot(q,normalize(vec3(.85,-.19,.41)))),16.);
  return env;
 }
 void main(){
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.), v=viewRay();
  float radius=length(L.xz);
  vec2 p=vec2(radius*1750.,atan(L.z,L.x)*8.);
  float scuff=ns(p)*.63+ns(p*vec2(.27,2.2))*.37-.5;
  float patina=fb(L.xz*11.+L.y*.9)-.5;
  float w=clamp(rough+patina*.16+scuff*.17,.04,.87);
  vec3 tint=albedo;
  float enamel=step(.5,kind);
  if(kind>1.5&&kind<2.5){
   float ink=texture2D(face,tex).r;
   enamel=1.-ink;tint=mix(albedo,vec3(1.,.83,.52),ink);w=mix(.15,.38,ink);
  }
  vec3 q=reflect(-v,n);
  q=normalize(q+(scuff*.068+patina*.016)*vec3(1.,.55,.74)*(1.-enamel*.83));
  float fr=pow(1.-sat(dot(n,v)),3.4);
  vec3 field=studio(q,w), l=normalize(vec3(-.45,.8,-.58));
  float lam=sat(dot(n,l));
  float oc=.7+.3*sat(n.y+.3);
  vec3 c=tint*(.14+.29*lam+(.96-w*.49)*field+scuff*.16+patina*.21);
  c+=fr*field*.36+vec3(.11,.15,.21)*fr;
  vec3 glaze=tint*(.34+.66*lam+patina*.14)+field*(.075+.67*fr)+vec3(.07,.18,.3)*fr;
  c=mix(c,glaze,enamel);
  if(kind>2.5){
   float g=length(L.xz);
   c+=vec3(.015,.24,.52)*(gauss((g-.82)*6.)+.29)*(1.+scuff*.17);
   c+=vec3(.46,.78,1.)*gauss((q.y-.78)*95.);
   vec2 st=(gl_FragCoord.xy-.5*res)/res.y;
   float d=st.y-.19*st.x+.065*st.x*st.x;
   c=mix(c,vec3(.014,.067,.13)+.3*c,arc);
   c+=arc*vec3(.59,.86,1.)*(gauss(d*365.)*1.42+gauss(d*36.)*.42+gauss((d-.014)*650.)*.46);
  }
  vec3 D=pin-P;
  float spec=pow(sat(dot(q,normalize(D))),mix(62.,9.,w));
  float hot=macro/(.028+dot(D,D));
  c+=vec3(1.,.66,.31)*hot*(.021+.13*spec+.068*sat(dot(n,normalize(D))))*(.37+tint*.67);
  c*=oc*(.83+.17*sat(dot(n,l)+.5));

  c+=reveal*vec3(1.,.55,.22)*.35/(1.+length(P-vec3(0.,1.,0.))*.73)*sat(dot(n,normalize(vec3(0.,1.,0.)-P)));
  gl_FragColor=vec4(emerging(c),1.);
 }`,{albedo:uni(V(...rgb)),rough:uni(r),kind:uni(type),face:uni(dial)})
}
function atmosphere(i){
 return shader(`
 uniform vec3 cold,warm,deep;
 uniform float id;
 void main(){
  vec3 u=normalize(L),n=normalize(N),v=viewRay();
  float mu=sat(dot(v,n)),h=dot(n,light);
  vec2 p=vec2(u.x+u.z*.56,u.y)*vec2(4.2,9.);
  vec2 q=vec2(fb(p),fb(p+13.15));
  float cloud=fb(p*2.1+q*5.2);
  float band=u.y+.018*(cloud-.5)+.003*(fb(p*8.)-.5);
  float broad=fb(vec2(band*16.,4.1));
  float fine=fb(vec2(band*133.,.16*u.z));
  float fil=ns(vec2(band*640.,.15*u.x));
  float f=.47+(broad-.5)*1.64+(fine-.5)*.66+(cloud-.5)*.29+(fil-.5)*.19+.12*sin(25.*band);
  if(id<2.5){
   f=fb(p*.8+q*3.)*1.87-.44+(cloud-.5)*.63;
   if(id>1.5)f=mix(f*.46,smoothstep(.47,.68,f),.66)+.48*smoothstep(.5,.7,cloud);
  }
  vec3 colour=mix(deep,cold,smoothstep(.02,.52,f));
  colour=mix(colour,warm,smoothstep(.48,.91,f));
  vec3 c=colour*(.065+.96*pow(sat(h+.06),.62)) + vec3(.008,.023,.052);
  float fres=pow(1.-mu,3.);
  c+=vec3(.18,.49,.85)*fres*(.25+.61*sat(1.-h));
  c+=vec3(1.,.78,.46)*pow(1.-mu,7.)*sat(h*1.6+.3);
  c+=vec3(.15,.19,.31)*pow(sat(dot(reflect(-v,n),light)),21.)*.39;
  if(id>2.5&&id<3.5){
   vec3 q0=P-orbCenter;
   float k=-dot(q0,pole)/max(.02,dot(light,pole));
   float dist=length(q0+light*k);
   float shade=smoothstep(1.33,1.65,dist)*(1.-smoothstep(2.21,2.38,dist))*step(.0,k);
   c*=1.-.42*shade*(.73+.27*ns(vec2(dist*56.,.16))); 
  }
  gl_FragColor=vec4((id>2.5&&id<3.5)?c:emerging(c),1.);
 }`,{id:uni(i),cold:uni(V(...[[.57,.42,.33],[.9,.37,.15],[.08,.43,.56],[.8,.58,.34],[.12,.4,.73]][i])),
 warm:uni(V(...[[.99,.9,.73],[1,.86,.54],[.95,.98,.93],[1,.92,.76],[.54,.98,1]][i])),
 deep:uni(V(...[[.22,.16,.17],[.37,.1,.043],[.018,.086,.28],[.35,.145,.084],[.025,.1,.42]][i]))})
}
const space=shader(`
 uniform mat4 projection;
 void main(){
  
  vec3 ray=normalize((vec4((inverse(projection)*vec4(gl_FragCoord.xy/res*2.-1.,1.,1.)).xyz,0.)*viewMatrix).xyz);
  vec2 p=ray.xy+ray.z*vec2(.7,.39);
  float dust=fb(p*5.+fb(p*4.3)*1.7);
  float neb=fb(p*12.+dust*3.);
  float fil=gauss((p.y+.21*p.x-.1+dust*.43)*3.);
  vec3 c=vec3(.008,.019,.052)+vec3(.02,.067,.122)*dust;
  c+=vec3(.063,.149,.237)*fil*pow(sat(neb*1.52),3.);
  c+=vec3(.196,.095,.056)*pow(sat(dust*1.21),6.)*fil;
  c+=vec3(.112,.176,.28)*pow(sat(dot(ray,vec3(-.55,.22,-.8))),10.);
  gl_FragColor=vec4(c,1.);
 }`,{projection:uni(new T.Matrix4())},{depthTest:false,depthWrite:false,vertexShader:vert.replace('gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);','gl_Position=vec4(position.xy,0.,1.);')})
const sunMat=shader(`
 void main(){
  float m=sat(dot(viewRay(),normalize(N)));
  float lava=fb(L.xy*23.+fb(L.yz*16.)*2.+clock*.22);
  vec3 c=mix(vec3(1.,.51,.12),vec3(1.,1.03,.81),.24+.6*m+.43*lava);
  c+=vec3(.6,.36,.45)*pow(1.-m,5.);
  gl_FragColor=vec4(emerging(c),1.);
 }`)
const ringMat=shader(`
 void main(){
  float r=(length(L.xy)-1.32)/1.04;
  float lane=ns(vec2(r*127.,3.))*.4+ns(vec2(r*490.,.1))*.27+.28;
  float g=(1.-.93*gauss((r-.652)*39.))*(1.-.9*gauss((r-.795)*112.))*(1.-.83*gauss((r-.35)*67.));
  float alpha=lane*g*smoothstep(0.,.24,r)*(1.-smoothstep(.89,1.,r));
  vec3 c=mix(vec3(.37,.59,.83),vec3(.99,.91,.76),smoothstep(.13,.67,r))*(.66+lane*.46);
  gl_FragColor=vec4(c*eclipse(),alpha*.97);
 }`,{},{transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
const iceMat=shader(`
 void main(){
  vec3 n=normalize(N),v=viewRay();
  vec3 c=mix(vec3(.051,.123,.21),vec3(.78,.93,1.),sat(dot(n,light)*.6+.4));
  c+=vec3(.63,.72,.86)*pow(1.-abs(dot(n,v)),2.)+vec3(1.,.79,.5)*pow(sat(dot(reflect(-v,n),light)),6.);
  gl_FragColor=vec4(c*eclipse(),1.);
 }`)
