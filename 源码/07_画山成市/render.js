'use strict';
const canvas=document.querySelector('#screen'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
const cleanOutput=new URLSearchParams(location.search).get('clean')==='1';
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
scene=new T.Scene();scene.fog=new T.FogExp2(0xf6baa0,.00242);
let camera=new T.PerspectiveCamera(47,1,.075,1100);
function resize(){renderer.setPixelRatio(cleanOutput?1:min(devicePixelRatio,1.65,max(1,sqrt(3000000/(innerWidth*innerHeight)))));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();
lambert=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
lambert.shadowSide=T.DoubleSide;
unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
let hemi=new T.HemisphereLight(0xd3dafa,0xe8aec2,1.27);scene.add(hemi);
let sun=new T.DirectionalLight(0xffc17b,3.18);sun.position.set(-95,81,-32);scene.add(sun);
Object.assign(sun.shadow.camera,{left:-100,right:100,top:87,bottom:-87,near:1,far:265});sun.shadow.camera.updateProjectionMatrix();sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00033;sun.shadow.normalBias=.075;
let time={value:0};
const sky=new T.Mesh(new T.SphereGeometry(800,40,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 pos; void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 pos;
 float rnd(vec2 p){return fract(sin(dot(p,vec2(31.57,141.35)))*16246.54);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.)),f.x),f.y);}
 void main(){vec3 d=normalize(pos);float h=max(0.,d.y);
 float a=length(d-normalize(vec3(-.795,.168,-1.)));
 vec3 col=mix(vec3(1.,.65,.32),vec3(.92,.34,.22),smoothstep(.02,.24,h));
 col=mix(col,vec3(.065,.14,.29),smoothstep(.12,.59,h));
 vec2 c=d.xz/(h+.014)*vec2(1.1,4.);
 float n=noise(c)*.51+noise(c*2.)*.25+noise(c*5.)*.14+noise(c*12.)*.1;
 col+=vec3(.43,.235,.13)*smoothstep(.51,.72,n)*smoothstep(.025,.23,h);
 col+=vec3(.99,.46,.095)*exp(-a*5.)+vec3(1.,.85,.55)*(1.-smoothstep(.039,.041,a));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}));sky.renderOrder=-8;scene.add(sky);
function mountains(){
 let old=state;state=561;
 let g=new Batch();
 for(let j=0;j<4;j++){
  let R=152+j*78,a0=range(0,8);
  let row=[];
  for(let i=0;i<=244;i++){
   let a=i*TAU/244,dir=cos(a),b=sin(a),t=.45+.21*sin(a*7+a0)+.165*cos(a*16+j)+.089*sin(a*34+2*j)+.04*sin(63*a);
   let height=R*(.075+t*.24+.023*j)*(.85+.24*cos(3*a))*(.5+.5*smooth(abs(a-3.77)/.43));
   let points=[];
   for(let k=0;k<=7;k++){
    let s=k/7,r=R*(.67+.31*s+.027*sin(a*45)+range(-.015,.015)),h=mix(-13,height+range(-1.8,1.8),s);
    points.push([b*r,h,dir*r]);
    if(i&&k){
     let c=new T.Color([0x67565a,0x9c6c68,0xbb7866,0xcc8164][j]).lerp(new T.Color(0xffbe84),.77*(1-s)**1.55).multiplyScalar(.9+.13*cos(a*37)+range(-.026,.03));
     g.quad(row[k-1],points[k-1],points[k],row[k],c.getHex());
    }
   }
   row=points;
  }
 }
 meshGroup=scene;g.done(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}),false);state=old;
}
mountains();
let mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(640,360,{type:T.UnsignedByteType});
const water=new T.Mesh(new T.PlaneGeometry(490,435),new T.ShaderMaterial({
 uniforms:{clock:time,ref:{value:target.texture},vp:{value:new T.Matrix4()}},
 vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 varying vec3 p;uniform sampler2D ref;uniform float clock;uniform mat4 vp;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 v=normalize(cameraPosition-p);float t=clock;
 vec2 q=p.xz*vec2(1.1,6.2);
 float n=ns(q+vec2(.62*t,.85*t))*.55+ns(q*2.2-vec2(.4*t,t))*.26+ns(.29*q-.47*t)*.48-.62;
 vec4 sc=vp*vec4(p,1.);vec2 uv=.5+.5*sc.xy/sc.w+vec2(n*.014,n*.079);
 vec3 r=texture2D(ref,clamp(uv,.002,.998)).rgb;
 vec3 c=mix(vec3(.015,.086,.105),vec3(.065,.235,.23),smoothstep(39.,75.,p.z)+n*.18);
 c=mix(c,r*vec3(.94,.82,.74),.29+.39*pow(1.-max(v.y,0.),4.));
 float a=length(normalize(v.xz)-normalize(vec2(.795,1.)));
 c+=vec3(1.1,.42,.09)*exp(-a*5.)*(.44+smoothstep(.16,.39,n)*1.6);
 c+=vec3(.63,.42,.22)*smoothstep(.37,.5,n);
 c=mix(c,vec3(.96,.51,.27),smoothstep(80.,285.,distance(p,cameraPosition))*.65);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}));water.rotation.x=-PI/2;water.position.z=116;scene.add(water);
function reflection(){
 mirror.copy(camera);mirror.position.y=-camera.position.y;
 let v=camera.getWorldDirection(new V());v.y=-v.y;
 mirror.up.set(0,-1,0);mirror.lookAt(v.add(mirror.position));mirror.updateMatrixWorld();
 water.material.uniforms.vp.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
 water.visible=false;sky.position.copy(mirror.position);
 renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null);water.visible=true
}
function dispose(group){
 if(!group)return;
 group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==lambert&&o.material!==unlit)o.material.dispose()});
 group.removeFromParent()
}
function sprites(arr,steam){
 let data=[],idx=[];
 for(let [x,y,z,r] of arr)for(let i=0;i<(steam?8:1);i++){
  let n=data.length/6;
  for(let a of signs)for(let b of signs)data.push(x,y,z,a,b,steam?r+i/8:r);
  idx.push(n,n+1,n+2,n+2,n+1,n+3);
 }
 let g=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(data),6);
 g.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));
 g.setAttribute('off',new T.InterleavedBufferAttribute(buf,3,3));
 g.setIndex(idx);
 let m=new T.Mesh(g,new T.ShaderMaterial({
 uniforms:{clock:time},side:T.DoubleSide,transparent:true,depthWrite:false,blending:steam?T.NormalBlending:T.AdditiveBlending,
 vertexShader:`uniform float clock;attribute vec3 off;varying vec2 uv2d;varying float alpha;
 void main(){vec3 p=position;uv2d=off.xy;float size=off.z*5.2;alpha=.66;
 ${steam?'float t=fract(clock*.122+off.z);p+=vec3(t*t*4.6+sin(t*8.+position.x)*t,t*8.8,sin(t*6.+position.x)*.62);size=.5+t*2.55;alpha=.28*(1.-t);':''}
 vec4 v=modelViewMatrix*vec4(p,1.);v.xy+=off.xy*size;v.z+=min(size*.26,-v.z*.24);gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 uv2d;varying float alpha;void main(){float r=max(0.,1.-length(uv2d));gl_FragColor=vec4(${steam?'1.,.89,.77':'1.,.42,.085'},alpha*r*r);}`
 }));m.frustumCulled=false;details.add(m);
}
let sheets=[];
function awnings(){
 sheets=[];
 for(let {pos,w,d,c,angle,phase} of cloths){
  let g=new T.PlaneGeometry(w,d,9,10),m=new T.Mesh(g,new T.MeshLambertMaterial({color:c,side:T.DoubleSide,flatShading:true}));
  m.rotation.y=-angle;m.position.set(...pos);details.add(m);sheets.push({g,d,phase});
 }
}
let details;
function build(p,n,animate=false){
 assemble(p,n);
 details=new T.Group();world.add(details);
 sprites(lanterns,false);sprites(smoke,true);awnings();
 renderer.shadowMap.needsUpdate=true;
 if(animate){grow.forEach(g=>g.visible=false);details.visible=false}
}
let lastRef=-100;
function draw(t,full=false){
 time.value=t;wheel.rotation.z=t*.19;
 for(let {g,d,phase} of sheets){
  let a=g.attributes.position;
  for(let i=0;i<a.count;i++){
   let u=floor(i/10)/10,x=a.getX(i),f=t*2.45+phase+x*.78;
   a.setZ(i,d*u+.09*u*sin(f+u*5));a.setY(i,-d*u*.34+.27*sin(4*u-f)*u+.22*u*u*sin(f*.7)+.048*sin(x*8)*u);
  }a.needsUpdate=true
 }
 camera.updateMatrixWorld();
 if(full||abs(lastRef-t)>.09){reflection();lastRef=t}
 sky.position.copy(camera.position);renderer.render(scene,camera)
}
