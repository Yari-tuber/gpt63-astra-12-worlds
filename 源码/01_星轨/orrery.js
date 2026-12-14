const scene=new T.Scene(),macroRoot=group(scene),world=group(scene),works=group(world)
const gold=metal([1,.73,.37],.25), pale=metal([1,.85,.59],.13),bronze=metal([.76,.43,.19],.46),
 gun=metal([.19,.25,.35],.33),steel=metal([.62,.74,.85],.17),blue=metal([.014,.098,.225],.08,1),black=metal([.011,.034,.078],.22,1),
 lens=metal([.011,.07,.22],.065,3),ruby=metal([.53,.054,.021],.13,1)
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function group(p,...pos){return add(p,new T.Group(),...pos)}
function mesh(p,g,m,...pos){return add(p,new T.Mesh(g,m),...pos)}
const boxGeo=new T.BoxGeometry(),orbGeo=new T.SphereGeometry(1,64,40),gemGeo=new T.SphereGeometry(1,20,14)
function ball(p,m,r,x,y,z,h=r){let b=mesh(p,r>.28?orbGeo:gemGeo,m,x,y,z);b.scale.set(r,h,r);return b}
function bar(p,m,x,y,z,w,h,d){let a=mesh(p,boxGeo,m,x,y,z);a.scale.set(w,h,d);return a}
function rim(p,m,r,w,y=0,n=128){
 let o=mesh(p,new T.TorusGeometry(r,w,8,n),m,0,y);o.rotation.x=PI/2;return o
}
function band(p,m,ri,ro,h,y,n=112){
 const b=Math.min(h*.22,(ro-ri)*.18,.026),a=h*.5
 let profile=[[ri,-a+b],[ri+b,-a],[ro-b,-a],[ro,-a+b],[ro,a-b],[ro-b,a],[ri+b,a],[ri,a-b],[ri,-a+b]]
 let geo=new T.LatheGeometry(profile.map(([r,t])=>new T.Vector2(r,t)),n)
 // Keep the chamfers flat while retaining smooth concentric highlights.
 const normal=geo.attributes.normal
 for(let i=0;i<=n;i++)for(let j=0;j<9;j++){
   let f=[-1,-.27,.27,1,1,.27,-.27,-1,-1][j]
   normal.setXYZ(i*9+j,Math.sin(TAU*i/n)*f,(j<4||j===8?-1:1)*Math.sqrt(1-f*f),Math.cos(TAU*i/n)*f)
 }
 return mesh(p,geo,m,0,y)
}
function repeat(parent,g,m,count,place){
 let o=add(parent,new T.InstancedMesh(g,m,count)),dummy=new T.Object3D()
 for(let i=0;i<count;i++){
  const a=i*TAU/count;dummy.rotation.set(0,-a,0);dummy.scale.setScalar(1)
  place(dummy,i,a,Math.cos(a),Math.sin(a));dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)
 }
 return o
}
function marks(p,m,r,y,count,len,width,h,every=5){
 return repeat(p,boxGeo,m,count,(d,i,a,x,z)=>{
  const l=len*(i%every===0?1:i%2===0?.56:.36)
  d.position.set(x*(r-l/2),y,z*(r-l/2));d.scale.set(l,h,width*(i%every?1:1.8))
 })
}
function jewels(p,m,r,y,n,size){
 return repeat(p,gemGeo,m,n,(d,i,a,x,z)=>{d.position.set(x*r,y,z*r);d.scale.set(size,size*.74,size)})
}
function dial(p,ri,ro,y,roman=false){
 let c=document.createElement('canvas');c.width=c.height=1536
 let ctx=c.getContext('2d');ctx.translate(768,768);ctx.fillStyle='#000';ctx.fillRect(-768,-768,1536,1536);ctx.fillStyle='#fff'
 let f=768*(ro-ri)/ro
 const nums=roman?'XII I II III IV V VI VII VIII IX X XI'.split(' '):Array.from({length:12},(_,i)=>String(30*i).padStart(3,'0'))
 ctx.font=(f*.54)+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle'
 for(let i=0;i<12;i++){
  ctx.fillText(nums[i],0,-768+f*.53)
  for(let j=1;j<6;j++){
   ctx.rotate(TAU/72)
   if(j===3){ctx.save();ctx.translate(0,-768+f*.5);ctx.rotate(PI/4);ctx.fillRect(-f*.09,-f*.09,f*.18,f*.18);ctx.restore()}
   else ctx.fillRect(-1,-768+f*.39,2,f*.22)
  }
  ctx.rotate(TAU/72)
 }
 const texture=new T.CanvasTexture(c);texture.anisotropy=4
 return texture
}
function chapter(p,ri,ro,y,roman=false){
 const map=dial(p,ri,ro,y,roman)
 let m=metal([.017,.072,.155],.13,2,map),face=mesh(p,new T.RingGeometry(ri,ro,192),m,0,y)
 face.rotation.x=-PI/2
 rim(p,pale,ro,.014,y);rim(p,pale,ri,.014,y)
}
function cog(p,m,r,num,h,inside,y=0){
 const s=new T.Shape(),step=TAU/num,b=Math.min(r/num*.105,h*.1)
 for(let j=0;j<num;j++)for(let [phase,dr] of [[-.5,-1.18],[-.32,-1.18],[-.263,-.24],[-.167,.91],[.167,.91],[.263,-.24],[.32,-1.18]]){
  let u=(j+phase)*step,r1=r+dr*r/num
  s[s.curves.length===0&&j===0&&phase===-.5?'moveTo':'lineTo'](Math.cos(u)*r1,Math.sin(u)*r1)
 }
 s.closePath()
 let hole=new T.Path();hole.absarc(0,0,inside,0,TAU,true);s.holes.push(hole)
 let geo=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:48})
 geo.rotateX(-PI/2);geo.translate(0,-h/2+b,0)
 return mesh(p,geo,m,0,y)
}
function bridge(p,r0,r1,w,h,y,n,m){
 repeat(p,boxGeo,m,n,(d,i,a,x,z)=>{d.scale.set(r1-r0,h,w);d.position.set(x*(r1+r0)*.5,y,z*(r1+r0)*.5)})
}
function wheel(parent,r,n,x,z,m){
 let p=group(parent,x,0,z)
 cog(p,m,r,n,.23,r*.76);band(p,bronze,r*.66,r*.82,.185,.005)
 band(p,blue,r*.69,r*.855,.061,.12);rim(p,pale,r*.852,.018,.153);rim(p,pale,r*.688,.019,.15)
 marks(p,pale,r*.841,.154,n*5,.18,.013,.016)
 jewels(p,steel,r*.727,.153,12,.048);rim(p,bronze,r*.89,.012,.118)
 bridge(p,r*.2,r*.694,.23,.136,0,8,m);bridge(p,r*.24,r*.684,.086,.012,.069,8,blue)
 band(p,m,.05,r*.29,.26,0);band(p,gun,.04,r*.239,.12,.166);rim(p,pale,r*.25,.028,.159)
 return p
}
const main=wheel(macroRoot,3.2,32,0,0,gold),pinion=wheel(macroRoot,1.6,16,4.8,0,pale),rear=wheel(macroRoot,2.4,24,0,-5.6,bronze)
chapter(main,2.23,2.49,.16)
band(main,gold,.63,.878,.133,.243);band(main,blue,.588,.692,.085,.31)
rim(main,pale,.61,.036,.355);rim(main,steel,.707,.021,.317);rim(main,pale,.856,.023,.303)
marks(main,bronze,.842,.316,96,.11,.009,.011,8)
jewels(main,pale,.771,.322,8,.041)
ball(main,lens,.601,0,.302,0,.269)
for(let w of [pinion,rear]){
 band(w,bronze,.03,.3,.13,.235);ball(w,blue,.247,0,.285,0,.138);rim(w,pale,.25,.022,.304)
}
band(macroRoot,black,.01,9,.32,-.84)
for(let w of [main,pinion,rear]){
 let h=group(macroRoot,w.position.x,-.4,w.position.z)
 band(h,gun,.01,.52,.6,0);rim(h,bronze,1,.04,-.23);rim(h,gold,1.05,.013,-.23)
 band(h,blue,1.1,1.46,.13,-.19);marks(h,bronze,1.43,-.119,90,.19,.014,.012)
}
for(let r of [2.79,3.05,3.41,3.56,4.25,4.45,4.51,5.3])rim(macroRoot,bronze,r,.024,-.62)
const base=group(works,0,-1.24,0)
band(base,bronze,8.24,9.55,.46,0);band(base,blue,8.27,9.51,.17,.266)
chapter(base,8.49,9.16,.366,true);marks(base,pale,9.48,.376,360,.273,.027,.026)
marks(base,gold,8.45,.37,180,.152,.035,.025)
for(let r of [8.24,8.34,9.52,9.61])rim(base,gold,r,.053,.252)
rim(base,pale,9.56,.037,-.12);rim(base,gold,9.36,.12,-.28);rim(base,gold,8.26,.067,-.22)
jewels(base,bronze,9.57,.19,24,.12)
cog(base,gold,8.06,120,.21,7.76,-.12)
bridge(base,1.18,8.39,.226,.239,-.357,12,bronze)
bridge(base,1.18,8.39,.086,.036,-.226,12,pale)
for(let r of [2.8,4.22,6.23,7.69])rim(base,gold,r,.046,-.27)
band(base,gun,.01,2.06,.42,-.32);band(base,bronze,.01,1.7,.27,-.68)
band(base,blue,.01,1.23,.41,-.96);rim(base,pale,1.18,.08,-1.15)
ball(base,gold,.63,0,-1.22,0,.64)
const clockwork=[]
for(let [x,r,n,k] of [[0,1.92,32,1],[2.88,.96,16,-2],[-2.88,.96,16,-2],[5.28,1.44,24,4/3],[-5.28,1.44,24,4/3]]){
 let p=group(base,x,.035,0);clockwork.push([p,k]);cog(p,gold,r,n,.165,r*.68)
 bridge(p,.1,r*.69,.138,.12,0,6,bronze);band(p,blue,.03,.36,.24,0,36);rim(p,pale,.33,.029,.122,48);ball(p,gold,.136,0,.12,0)
}
const cage=group(works)
function meridian(yaw,tilt,r,w,m,graduated){
 let axis=group(cage);axis.rotation.y=yaw
 let g=group(axis);g.rotation.x=tilt
 band(g,m,r-w,r,.088,0,196)
 rim(g,pale,r,.031,.032,216);rim(g,gold,r-w,.026,-.032,216)
 if(graduated){
  marks(g,pale,r-.02,.056,240,w*.84,.022,.024,5)
  marks(g,gold,r-.02,-.056,240,w*.84,.022,.024,5)
  jewels(g,pale,r-w*.5,.042,12,.071)
 }
 return axis
}
const arch=meridian(.22,PI/2,9.13,.295,bronze,true),ecliptic=meridian(-.6,.42,9.99,.32,blue,true)
meridian(-.95,PI/2,8.92,.114,gold,false)
meridian(.4,-.27,9.77,.088,gold,false)
for(let y of [1,-1]){
 ball(cage,bronze,.34,0,9*y,0,.42);ball(cage,blue,.21,0,9.36*y,0,.29)
 rim(cage,pale,.34,.049,9*y);rim(cage,gold,.224,.041,9.3*y)
}
const sun=ball(works,sunMat,1.09,0,1.23,0)
band(works,gold,.01,.292,2.92,-.48)
for(let i=0;i<6;i++){band(works,i%2?bronze:gold,.21,.98-i*.093,.125,-1+i*.19);rim(works,pale,.97-i*.093,.03,-.95+i*.19)}
const info=[
 ['辰砂',2.04,.292,.44,.64,2.98,'#b79b80'],['烁金',3.16,.43,.93,.477,-.38,'#ea8945'],
 ['沧海',4.55,.61,.5,.35,3.53,'#31b9c4'],['霜环',6.53,1,1.62,.203,.55,'#edbe82'],['靛岚',7.83,.56,.06,.148,1.91,'#478eff']
]
const planets=info.map(([name,r,size,height,rate,a],i)=>{
 const pivot=group(world),holder=group(pivot,r,height,0),arm=group(pivot,0,-.89+i*.152,0)
 let disc=group(holder);disc.rotation.z=[.47,-.16,.34,.248,-.42][i]
 let sphere=ball(disc,atmosphere(i),size,0,0,0)
 let len=height-arm.position.y
 bar(arm,bronze,r*.5,0,0,r,.113,.142);bar(arm,pale,r*.5,.064,0,r,.013,.046)
 const stem=group(arm,r,0,0)
 band(stem,gold,.001,.051,len,len/2,24)
 band(stem,bronze,.01,size*.42,.146,len-size*.98,36);rim(stem,pale,size*.404,.023,len-size*.91,48)
 band(stem,blue,.01,.156,.243,0,32);rim(stem,gold,.153,.026,.12,40)
 rim(works,i%2?pale:bronze,r,.018,arm.position.y-.11,152)
 return {name,r,size,height,rate,a,pivot,holder,arm,sphere,disc,stem}
})
const hero=planets[3],belt=group(hero.disc)
mesh(belt,new T.RingGeometry(1.32,2.36,192),ringMat).rotation.x=-PI/2
const ice=repeat(belt,new T.IcosahedronGeometry(1,0),iceMat,10500,(d,i)=>{
 let a=TAU*rand(),u=rand();if(Math.abs(u-.652)<.027||Math.abs(u-.795)<.012)u-=.085
 let r=1.32+u*1.04,s=.0019+Math.pow(rand(),4)*.007+(i%47===0?.014:0)
 d.position.set(Math.cos(a)*r,(rand()-.5)*(.023+rand()*.055),Math.sin(a)*r)
 d.rotation.set(a,rand()*6,rand()*6);d.scale.set(s*1.57,s*.71,s)
})
function field(parent,n,r,near){
 const coords=[],colors=[],sizes=[]
 for(let i=0;i<n;i++){
  let a=rand()*TAU,h=rand()*2-1,d=Math.sqrt(1-h*h),R=r*(near?rand():.86+.14*rand())
  let t=rand(),b=.36+rand()*.64
  coords.push(d*Math.cos(a)*R,h*R,d*Math.sin(a)*R);colors.push(b*(.55+.45*t),b*.82,b*(1-.37*t));sizes.push(.42+Math.pow(rand(),7)*2.36)
 }
 const geo=new T.BufferGeometry()
 for(let [k,arr,size] of [['position',coords,3],['tint',colors,3],['diameter',sizes,1]])geo.setAttribute(k,new T.Float32BufferAttribute(arr,size))
 let mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...shared,nearby:uni(near?1:0)},vertexShader:`
  attribute vec3 tint; attribute float diameter; varying vec3 col; uniform vec2 res;uniform float nearby,clock;
  void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
   gl_PointSize=max(1.2,diameter*res.y/620.*mix(1.45,min(7.,7./max(1.,-v.z)),nearby));
   col=tint*(.55+.25*diameter+.15*sin(clock*1.5+position.x*34.))*mix(1.,.44,nearby);
  }`,fragmentShader:`varying vec3 col;void main(){
   float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(col,exp(-3.5*r*r));}`})
 return add(parent,new T.Points(geo,mat))
}
const stars=field(scene,14500,128,false),motes=field(scene,1100,14,true)
const backdrop=mesh(scene,new T.PlaneGeometry(2,2),space);backdrop.renderOrder=-10;backdrop.frustumCulled=false
function animate(t,mode,offset=0,weight=0){
 const phase=speed=>Math.atan2(Math.sin(speed*offset),Math.cos(speed*offset))*weight
 const k=.19*t-.15+phase(.19)
 main.rotation.y=k;pinion.rotation.y=-2*k+PI/16;rear.rotation.y=-k*4/3+PI/24
 for(let [gear,speed] of clockwork)gear.rotation.y=k*speed+(speed<0?PI/16:0)
 arch.rotation.y=.22+.061*(t-10)+phase(.061);ecliptic.rotation.y=-.6-t*.061+phase(-.061)
 belt.rotation.y=-.103*t+phase(-.103)
 for(let [i,p] of planets.entries()){
  p.pivot.rotation.y=-(p.a+p.rate*(t-9.8)+phase(p.rate))
  p.sphere.rotation.y=t*(.12+i*.02)+phase(.12+i*.02)
  p.pivot.visible=mode||i===3
  p.arm.visible=mode
 }
 works.visible=mode
 motes.rotation.set(.009*t,-.019*t,0)
 world.updateMatrixWorld(true)
 hero.disc.getWorldPosition(shared.orbCenter.value)
 shared.pole.value.set(0,1,0).transformDirection(hero.disc.matrixWorld)
}
