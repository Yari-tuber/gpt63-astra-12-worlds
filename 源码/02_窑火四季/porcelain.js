const V=THREE.Vector3, PI=Math.PI, TAU=PI*2, rad=PI/180;
const uniforms={}, scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(34,16/9,.009,90), vase=new THREE.Group();
scene.add(vase);
function set(key,value){if(!uniforms[key])uniforms[key]={value};else uniforms[key].value=value}
function tex(key,canvas,wrap=false){
 let t=new THREE.CanvasTexture(canvas);t.flipY=false;if(wrap)t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;set(key,t);return t
}
const pilgrim=Ink.walker();
tex('ink',Ink.landscape(),true);tex('trim',Ink.pattern(),true);tex('signature',Ink.mark());
for(let i=0;i<4;i++)tex('leaf'+i,Ink.leaves(i),true);
const man=tex('walker',pilgrim.a);
for(let key of ['tm','season','angle','phase','foot','glaze','mist','streak','opening','moon','closeup','heat','roomLight'])set(key,0);
set('res',new THREE.Vector2());
const common=`
uniform float tm,season,angle,phase,foot,glaze,mist,streak,opening,moon,closeup,heat,roomLight;
uniform vec2 res;
varying vec3 wp,N,local;
varying vec2 st;
#define sat(x) clamp(x,0.,1.)
#define tau 6.28318530718
float hash(vec2 p){
 vec3 z=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));z+=dot(z,z.yzx+33.33);return fract((z.x+z.y)*z.z);
}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*noise(p)+.26*noise(p*2.1)+.13*noise(p*4.4)+.07*noise(p*9.2);}
float bell(float x){return exp(-x*x);}
vec4 finish(vec3 col){
 vec2 q=gl_FragCoord.xy/res-.5;
 col*=1.-dot(q,q)*.41;
 col+=.024*(hash(gl_FragCoord.xy)-.5);
 return vec4(col,1.);
}
vec3 flame(vec2 q){
 float t=tm*1.68;
 float w=fb(vec2(q.x*4.,q.y*2.-t))-.5;
 float m=fb(vec2(q.x*11.+w*3.,q.y*2.7-t*2.));
 float f=sat(1.23-q.y-.51*abs(q.x)+w*.9+m*.62);
 return vec3(1.52,.52,.09)*pow(f,2.)+vec3(.6,.59,.32)*pow(f,8.);
}
`;
const vert=`
varying vec3 wp,N,local;
varying vec2 st;
void main(){
 local=position;wp=(modelMatrix*vec4(position,1.)).xyz;
 N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const ceramic=common+`
uniform sampler2D ink,trim,leaf0,leaf1,leaf2,leaf3,walker,signature;
uniform float part;
vec3 scroll(float u,float y,vec2 p){
 float v=(2.40-y)*760.;
 vec2 uv=vec2(u+1./6.,(1390.+v)/2304.);
 vec3 col=texture2D(ink,uv).rgb;
 vec2 l=vec2(uv.x,(815.+v)/1152.);
 vec4 leaf=mix(texture2D(leaf0,l),texture2D(leaf1,l),sat(season));
 leaf=mix(leaf,texture2D(leaf2,l),sat(season-1.));
 leaf=mix(leaf,texture2D(leaf3,l),sat(season-2.));
 col=mix(col,leaf.rgb,leaf.a);
 // Wind crosses the fired scroll in the same cylindrical coordinates as the trees.
 vec2 field=vec2(u*66.+tm*.42+sin(tm*1.75+p.y*8.)*.17,y*6.+tm*1.04);
 vec2 cell=floor(field);
 float h=hash(cell);
 vec2 petal=fract(field)-.21-.56*vec2(h,hash(cell+12.));
 float k=.66*sin(tm*3.6+h*37.);
 float dd=length(vec2(petal.x,1.86*(petal.y+petal.x*k)));
 float flakes=(1.-smoothstep(.012,.042,dd))*step(.76,h)*bell((y-2.62)*2.8);
 vec3 shade=mix(vec3(.976,.989,1.),vec3(.965,.48,.43),sat(season));
 shade=mix(shade,vec3(.89,.25,.083),sat(season-2.));
 col=mix(col,shade,flakes*(1.-bell((season-2.)*2.5))*(1.-mist));
 float x=(fract(u-phase+.5)-.5)*8192.;
 vec2 q=vec2(x,(v-foot))*2.14/vec2(256,320)+vec2(.5,286./320.);
 vec4 man=texture2D(walker,q);
 col=mix(col,vec3(.915,.951,.958),bell(x/156.)*bell((v-46.)/69.)*.45*smoothstep(92.,122.,foot));
 col=mix(col,man.rgb,man.a*step(.001,q.x)*step(q.x,.999));
 // Soft, moving wet-on-wet washes, under the glaze.
 float fog=fb(p*vec2(1.3,9.)+vec2(.18*tm,0.));
 float drift=smoothstep(.37,.87,fog)*.34;
 float f=mist*(.29+fog*.58+.32*(1.-smoothstep(2.50,2.77,y)))+drift*bell((y-2.56)*2.)*.63;
 col=mix(col,vec3(.97,.988,.99),sat(f));
 return col;
}
vec3 bubbles(vec2 pos,vec3 col,float layer){
 vec2 ip=floor(pos),cell=fract(pos);
 float a=hash(ip+13.);
 vec2 ctr=.24+.52*vec2(hash(ip),hash(ip+27.));
 float r=.024+.19*pow(a,3.);
 vec2 xy=(cell-ctr)/r;
 float d=length(xy);
 float mask=(1.-smoothstep(.94,1.02,d))*layer;
 vec3 bubble=col*.58+vec3(.033,.029,.022);
 bubble+=flame(vec2(xy.x*1.52+.23,1.-xy.y*.82))*.82;
 bubble+=vec3(.98,.72,.38)*bell((d-.90)*15.)*(.48+.44*xy.y);
 bubble+=vec3(.87,.93,1.)*bell(length((xy+vec2(.26,.65))*vec2(3.7,9.)));
 return mix(col,bubble,mask);
}
void main(){
 vec3 n=normalize(N),view=normalize(cameraPosition-wp);
 float y=wp.y;
 float u=atan(local.x,local.z)/tau;
 vec2 p=vec2(u*10.78,y);
 if(part>1.5)p=st*vec2(3.,1.);
 float mineral=fb(p*73.)-.5, fleck=hash(floor(p*950.))-.5;
 float wet=glaze*step(.118,y);
 vec3 pigment=vec3(.969,.961,.898);
 if(part<.5){
  float wob=.0024*(noise(p*38.)-.5);
  float yy=y+wob;
  pigment=scroll(u,y,p);
  float b=1.-smoothstep(1.416,1.421,yy),h=smoothstep(3.90,3.907,yy);
  vec2 coord=vec2(u,clamp((5.61-yy)/1.71,0.,1.)*.657);
  vec3 upper=texture2D(trim,coord).rgb;
  vec3 lower=texture2D(trim,vec2(u,.707+sat((1.42-yy)/1.19)*.293)).rgb;
  pigment=mix(mix(pigment,upper,h),lower,b);
  if(yy>5.51)pigment=mix(vec3(.99,.97,.92),vec3(.04,.15,.34),bell((yy-5.552)*116.));
  if(yy<.24)pigment=mix(vec3(.935,.894,.801),vec3(.09,.21,.41),bell((yy-.19)*56.));
  pigment+=mineral*.058+fleck*.046;
  if(y<.118) pigment=vec3(.74,.47,.301)+.26*mineral+.19*fleck;
 }else if(part<1.5){
  float x=fract(.5-u+sigU);
  vec2 q=vec2((x-.5)*4.7+.5,(4.976-y)*4.47+.5);
  float s=texture2D(signature,q).a;
  float relief=texture2D(signature,q+vec2(.001,.005)).a;
  pigment=mix(pigment,vec3(.065,.145,.239),s)+.29*(relief-s);
  pigment+=mineral*.061+fleck*.062;
 }else{
  float w=st.y;
  float edge=sin(w*tau*3.+1.36*sin(st.x*29.));
  float a=smoothstep(.32,.49,edge)+bell((edge+.21)*14.);
  pigment=mix(vec3(.96,.95,.879),vec3(.044,.196,.395)+.069*mineral,sat(a));
  if(part>2.5)pigment=mix(vec3(.037,.129,.278),vec3(.228,.43,.62),noise(p*8.));
  if(part>3.5)pigment=vec3(.76,.51,.22);
 }
 pigment=mix(pigment,pow(max(pigment,vec3(.001)),vec3(1.09))*vec3(.981,1.,1.018),wet);
 // Cool window and warm open kiln illuminate the bisque independently.
 float hot=roomLight;
 float ao=smoothstep(-.18,.76,y)*.44+.56;
 float ear=bell((abs(fract(u-1./6.+.25)-.5)-.25)*32.);
 if(part<.5)ao*=1.-.48*ear*(bell((y-2.36)*3.)+.63*bell((y-4.61)*4.));
 vec3 key=normalize(vec3(-.74,.66,.64)),kiln=normalize(vec3(.85,.18,-.57));
 float kd=sat(dot(n,key)*.73+.32),kh=sat(dot(n,kiln)*.8+.23);
 vec3 light=vec3(.323,.366,.418)+vec3(.61,.646,.65)*kd+vec3(1.,.463,.133)*kh*(.33+hot*.62)*heat;
 light+=vec3(.58,.234,.064)*pow(sat(-n.y),2.)*hot;
 if(part>.5&&part<1.5){
  float beam=bell((y-4.97)*3.1)*bell((fract(u-sigU+.5)-.5)*6.);
  light=(vec3(.14,.185,.23)+vec3(.31,.38,.42)*smoothstep(4.47,5.63,y))*(.7+.3*kd)+vec3(.64,.804,.95)*beam*moon;
  light*=smoothstep(.45,4.9,y);
 }
 vec3 col=pigment*light*ao;
 float ndv=sat(dot(view,n));
 float fres=pow(1.-ndv,3.);
 vec2 ripple=vec2(fb(p*31.),fb(p*37.+5.))-.5;
 vec3 R=reflect(-view,normalize(n+vec3(ripple,mineral)*.017));
 float X=dot(R,normalize(vec3(.64,0.,.77)));
 float Y=R.y;
 float F=smoothstep(.02,.6,dot(R,normalize(vec3(-.77,0.,.64))));
 float panes=(.5+.5*smoothstep(.04,.11,abs(sin(X*23.+.86))))*(.7+.3*smoothstep(.04,.12,abs(sin(Y*13.))));
 float softbox=F*bell((X+.14)*3.)*bell((Y-.21)*1.63);
 vec3 shine=vec3(.648,.852,1.)*(softbox*(.098+.163*panes)+F*bell((X+.32)*57.)*bell((Y-.21)*2.)*.43);
 shine+=vec3(.733,.879,1.)*pow(sat(dot(R,normalize(vec3(-.5,.8,-.25)))),23.)*.79;
 shine+=vec3(1.,.61,.24)*pow(sat(dot(R,kiln)),36.)*(.37+hot)*heat;
 shine+=vec3(.29,.43,.56)*fres;
 if(part>.5&&part<1.5)shine*=.17;
 float sweep=bell((u*10.78-streak+.16*(y-2.4)+ripple.x*.028)*36.);
 shine+=vec3(1.,.946,.804)*1.09*sweep*opening;
 col=mix(col,pigment,opening*.967)+wet*shine*mix(1.,.028,opening)+wet*opening*sweep*vec3(.96,.94,.84);
 col+=mineral*(1.-wet)*.16;
 // Compress the brightest glaze reflections without clipping the underlying painting.
 vec3 peak=max(vec3(.0),col-.84);
 col=min(col,vec3(.84))+.175*(1.-exp(-peak*5.72));
 if(closeup>.0&&part<.5&&wet>.5){
  col=mix(col,vec3(.037,.069,.096)+col*.33+vec3(.32,.076,.018)*fb(p*11.),closeup);
  col=bubbles(p*15.,col,closeup);
  col=bubbles(p*39.+13.,col,.62*closeup);
 }
 gl_FragColor=finish(col);
}`;
const sigU=(130./360.+.5)%1;set('sigU',sigU);
function mat(part){return new THREE.ShaderMaterial({uniforms:{...uniforms,part:{value:part}},vertexShader:vert,fragmentShader:'uniform float sigU;\n'+ceramic})}
const china=[0,1,2,3,4].map(mat);
function ceramicMesh(g,i,parent=vase){let o=new THREE.Mesh(g,china[i]);parent.add(o);return o}
function lathe(v,i){
 let pts=new THREE.SplineCurve(v.map(([x,y])=>new THREE.Vector2(x,y))).getPoints(v.length*9);
 let g=new THREE.LatheGeometry(pts,224);ceramicMesh(g,i)
}
lathe([[.86,.011],[.96,.014],[.98,.09],[.966,.173],[1.01,.233],[.98,.288],[1.09,.485],[1.335,.87],[1.56,1.36],[1.704,1.98],[1.73,2.43],[1.688,2.86],[1.54,3.33],[1.26,3.78],[.942,4.09],[.776,4.38],[.724,4.71],[.76,5.078],[.892,5.376],[.99,5.48],[1.006,5.56],[.976,5.622],[.902,5.64],[.851,5.614]],0);
lathe([[.851,5.614],[.818,5.54],[.77,5.41],[.659,5.08],[.608,4.71],[.663,4.38],[.825,4.08],[1.14,3.72],[1.436,3.26],[1.597,2.83],[1.614,2.394],[1.565,1.86],[1.439,1.38],[1.214,.88],[.888,.469],[.703,.343],[.001,.31]],1);
for(let dir of [60,240]){
 let group=new THREE.Group();vase.add(group);group.rotation.y=dir*rad;
 function cord(pts,r,i=2,offset=0){
 let curve=new THREE.CatmullRomCurve3(pts.map(([z,y])=>new V(offset,y,z)));
 ceramicMesh(new THREE.TubeGeometry(curve,100,r,20,false),i,group)}
 function bead(z,y,r,h,d,i,x=0){let o=ceramicMesh(new THREE.SphereGeometry(1,44,28),i,group);o.scale.set(r,h,d);o.position.set(x,y,z)}
 let bow=[[.762,4.67],[.994,4.8],[1.37,4.93],[1.705,4.79],[1.93,4.204],[2.067,3.49],[2.145,2.935],[2.053,2.56],[1.78,2.33]];
 cord(bow,.148);
 for(let s of [-1,1]){
 cord(bow,.033,3,s*.138);
 cord([[.884,4.37],[1.13,4.49],[1.33,4.714],[1.53,4.644],[1.543,4.445],[1.408,4.38],[1.36,4.51]],.059,3,s*.052);
 cord([[1.73,2.44],[1.93,2.59],[2.02,2.89],[1.901,3.048],[1.77,2.952],[1.819,2.817],[1.885,2.86]],.063,3,s*.071);
 bead(.84,4.69,.094,.209,.133,3,s*.127);
 }
 bead(1.769,2.329,.233,.31,.149,3);
 for(let i=0;i<8;i++){let a=i*PI*.25;bead(1.893,2.329+.168*Math.sin(a),.058,.083,.055,2,.126*Math.cos(a))}
 bead(1.949,2.329,.091,.108,.052,4);
 bead(1.47,4.901,.19,.164,.156,3)
}
