// A timber workshop, coal-fired arch, loading shelves and a potter's wheel.
const kiln=new THREE.Group();scene.add(kiln);
const workshop=common+`
uniform float kind;
void main(){
 if(kind>.5&&length(cameraPosition.xz)>5.5&&dot(wp.xz,normalize(cameraPosition.xz))>5.8) discard;
 vec3 v=normalize(cameraPosition-wp),n=normalize(N);
 float y=wp.y;
 vec3 fire=vec3(5.35,1.24,-5.95),win=vec3(-6.,5.,-6.);
 vec3 l=fire-wp,w=win-wp;
 float hot=roomLight;
 float warm=(.24+sat(dot(normalize(l),n)))*heat/(.72+dot(l,l)*.032);
 float cool=(.34+sat(dot(normalize(w),n)))/(.79+dot(w,w)*.018);
 float grain=fb(wp.xy*8.+wp.z*11.);
 vec3 col=vec3(.094,.113,.142);
 if(kind<.5){
  // Broad-sawn boards and end grain.
  vec2 p=vec2(wp.x,wp.z+wp.y*.96);
  p=vec2(p.x*.88+p.y*.31,p.y-.31*p.x);
  float m=fb(p*vec2(.53,3.));
  float b=fb(p*vec2(1.64,37.)+m*4.);
  float g=sin(p.y*156.+m*42.+b*4.);
  col=mix(vec3(.135,.052,.028),vec3(.55,.302,.148),.16+m*.46+b*.39+g*.057);
  col*=.92+.17*noise(p*327.);
  col*=1.-.37*bell((fract(p.y*1.3)-.5)*82.);
  vec3 refl=reflect(-v,normalize(n+vec3(.048*grain,.0,.059*g)));
  col*=vec3(.48,.57,.721)+vec3(1.,.418,.122)*warm*1.65;
  col+=vec3(1.,.43,.126)*pow(sat(dot(refl,normalize(l))),12.)*.435*b*heat;
  col+=vec3(.41,.636,.847)*pow(sat(dot(refl,normalize(w))),9.)*.34*b;
  col*=.34+.66*sat(n.y+.21);
  col*=smoothstep(.842,2.3,length(wp.xz))*.84+.16;
  col*=1.-.49*bell(length(wp.xz+vec2(.63,-.37))*.65);
  col*=.69+.31*hot;
 }else if(kind<4.5){
  if(kind<1.5){
   vec2 p=abs(n.y)>.5?wp.xz:vec2(wp.x+wp.z,wp.y);
   p*=vec2(.94,2.46);p.x+=.5*mod(floor(p.y),2.);
   vec2 d=abs(fract(p)-.5);
   float seam=smoothstep(.438,.49,max(d.x,d.y)+grain*.05);
   col=mix(vec3(.145,.134,.123),vec3(.367,.252,.162),hash(floor(p)))*(.56+grain*.69);
   col=mix(col,col*.37,seam);
  }else if(kind<2.5){
   col=vec3(.243,.118,.051)*(.46+fb(vec2(wp.x*7.+wp.z*13.,wp.y*.66))+.38*grain);
  }else if(kind<3.5){
   col=vec3(.364,.382,.356)*(.85+.25*grain);
  }else col=vec3(.472,.268,.147)*(.63+.47*grain);
  col*=vec3(.14,.182,.26)+vec3(.42,.76,1.)*cool+vec3(1.83,.711,.208)*warm;
  col+=vec3(.021,.034,.05)*smoothstep(3.,20.,length(v*distance(wp,cameraPosition)));
  col*=.29+.71*hot;
 }else if(kind<5.5){
  vec2 q=vec2((wp.x-5.35)*.58,(wp.y-.04)*.69);
  col=flame(q)*heat+vec3(.427,.061,.009);
  col*=.25+.75*hot;
 }else{
  col=vec3(.39,.59,.795)*(.6+.3*fb(wp.xy*.77)+.12*grain)*(.27+.73*hot);
 }
 vec3 ray=wp-cameraPosition;
 float k=sat(dot(fire-cameraPosition,ray)/dot(ray,ray));
 float a=length(cameraPosition+k*ray-fire);
 float glow=.31*bell(a*.43)+.09*bell(a*.14);
 col+=vec3(1.,.303,.066)*heat*glow*(.46+.54*hot);
 col+=vec3(.056,.095,.137)*bell(length(cameraPosition+sat(dot(win-cameraPosition,ray)/dot(ray,ray))*ray-win)*.183);
 gl_FragColor=finish(col);
}`;
const envMats=Array.from({length:7},(_,i)=>new THREE.ShaderMaterial({vertexShader:vert,fragmentShader:workshop,uniforms:{...uniforms,kind:{value:i}}}));
const boxGeo=new THREE.BoxGeometry(1,1,1,3,3,3), cylinder=new THREE.CylinderGeometry(1,1,1,96);
function item(g,i,x,y,z,w,h,d,rz=0,ry=0){
 const o=new THREE.Mesh(g,envMats[i]);o.position.set(x,y,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(w,h,d);kiln.add(o);return o
}
function box(...args){return item(boxGeo,...args)}
function disk(i,x,y,z,r,h){return item(cylinder,i,x,y,z,r,h,r)}
box(0,0,-.53,0,10,.36,6.85);
disk(0,0,-.196,0,3.24,.29);disk(0,0,-.049,0,3.18,.097);
disk(2,0,-.349,0,3.38,.095);
box(1,0,-3.49,0,34,.4,34);box(2,0,10.1,0,34,.43,34);
for(let x of [-4.4,4.4])for(let z of [-2.65,2.65])box(2,x,-1.94,z,.46,2.92,.46);
for(let s of [-1,1]){
 box(1,15*s,3,0,.39,14,31);box(1,0,3,15*s,31,14,.39);
 for(let i=-2;i<=2;i++){
 box(2,i*5.3,3,10.48*s,.46,14,.47);
 box(2,10.91*s,3,i*5.13,.46,14,.47);
 box(2,0,8.66,i*4.12,24,.74,.57);
 }
}
for(let z of [-10.3,10.25]){
 box(6,-5.21,4,z,6.65,6.31,.14);
 for(let i=-5;i<=5;i++)box(2,-5.21+i*.65,4,z*.985,i%3?.077:.192,6.55,.176);
 for(let i=-3;i<=3;i++)box(2,-5.21,4+i*1.052,z*.985,6.84,.103,.121)
}
let ware=new THREE.LatheGeometry([[.53,0],[.54,.103],[.816,.55],[.87,1.14],[.73,1.49],[.36,1.75],[.355,2.07],[.46,2.12],[.47,2.22],[.33,2.23],[.29,2.04]].map(q=>new THREE.Vector2(...q)),28);
for(let s of [-1,1]){
 for(let i of [-1,1])box(2,8.58*s,2.18,i*5.93,.23,11.2,.29);
 for(let j=-1;j<3;j++){
 let y=j*2.51-.42;box(2,8.58*s,y,0,1.8,.19,12);
 for(let i=-3;i<=3;i++){let r=.54+.35*Math.abs(Math.cos(i*8.45+j));item(ware,i%3?4:3,8.64*s,y+.101,i*1.77,r,r,r)}
 }
}
for(let i=0;i<6;i++){
 let x=-6.58+i*1.48;item(ware,i%2?3:4,x,-.915,-7,.57,.8+.28*Math.sin(i),.57);
}
box(2,-2.88,-1.043,-7,9.33,.25,1.85);
for(let x of [-6.38,1.31])box(2,x,-2.18,-7,.25,2.26,1.72);
box(1,5.35,1.98,-8.84,7.46,10.81,3.42);
box(5,5.35,1.259,-6.97,3.76,3.58,.17);
for(let k of [-1,1])box(1,5.35+k*2.713,.28,-6.56,1.94,6.53,1.03);
for(let j=0;j<19;j++){
 let t=(j+.5)*PI/19;
 box(4,5.35+2.14*Math.cos(t),1.176+2.14*Math.sin(t),-6.32,1,.337,1.316,t)
}
box(1,5.35,5.57,-6.59,7.37,4.12,1.025);
box(1,5.35,-1.76,-6.34,5.38,3.46,1.74);
for(let j=0;j<11;j++){let o=disk(2,4.14+(j%5)*.51,.087+.167*Math.floor(j/5),-6.23,.136,1.53);o.rotation.x=1.43;o.rotation.z=Math.cos(j)*.41}
let mote=new THREE.BufferGeometry(),pt=[];
for(let j=0;j<540;j++)pt.push(Math.sin(j*576.1)*8,9*((j*.618034)%1),Math.cos(j*33.176)*6);
mote.setAttribute('position',new THREE.Float32BufferAttribute(pt,3));
kiln.add(new THREE.Points(mote,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`
uniform float tm,opening;uniform vec2 res;varying float h;
void main(){
vec3 p=position;float a=sin(p.x*41.);
p.y=mod(p.y+tm*(.13+.12*a),9.);p.x+=.43*sin(tm*.64+p.y);
vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
h=(1.-opening)*smoothstep(.9,3.,-mv.z)*(.21+.13*sin(tm+p.x));
gl_PointSize=clamp(.022*res.y/max(.01,-mv.z),1.,7.);
}`,fragmentShader:`varying float h;void main(){gl_FragColor=vec4(1.,.693,.38,h*(1.-smoothstep(.04,.48,length(gl_PointCoord-.5))));}`})));

// The kiln is outside the plane of focus. Separating the background keeps the
// original brushwork at full pixel density and reduces shading on distant bricks.
const atelier=new THREE.Scene(),backdrop=new THREE.Scene();
atelier.add(kiln);
const backgroundBuffer=new THREE.WebGLRenderTarget(8,8,{depthBuffer:true});
const blurShader=new THREE.ShaderMaterial({
 depthTest:false,depthWrite:false,
 uniforms:{source:{value:backgroundBuffer.texture},radius:{value:new THREE.Vector2()}},
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;
 uniform sampler2D source;
 uniform vec2 radius;
 void main(){
  float b=1.-.63*(1.-smoothstep(.04,.26,v.y));
  vec3 blurred=texture2D(source,v).rgb;
  vec2 dir=vec2(.0,1.);
  for(int i=0;i<16;i++){
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   vec3 s=texture2D(source,v+dir*radius*b*sqrt((float(i)+1.)/16.)).rgb;
   blurred+=s;
  }
  vec3 color=blurred/17.;
  color+=.15*max(color-.54,vec3(0.));
  gl_FragColor=vec4(color,1.);
 }`
});
const backdropQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurShader);
backdropQuad.frustumCulled=false;backdrop.add(backdropQuad);
function expose(renderer,dist){
 const res=uniforms.res.value;
 const width=res.x,height=res.y;
 const w=Math.round(width*.56),h=Math.round(height*.56);
 backgroundBuffer.setSize(w,h);
 renderer.autoClear=false;renderer.setClearColor(0x10151b,1);
 renderer.setRenderTarget(backgroundBuffer);
 res.set(w,h);renderer.clear();renderer.render(atelier,camera);
 res.set(width,height);renderer.setRenderTarget(null);
 renderer.clear();
 const f=(.0026+.0072*(1.-smoothRamp(dist/12))+.0031*(1.-uniforms.roomLight.value));
 blurShader.uniforms.radius.value.set(f*9/16,f);
 renderer.render(backdrop,camera);
 renderer.render(scene,camera)
}
function smoothRamp(v){v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
