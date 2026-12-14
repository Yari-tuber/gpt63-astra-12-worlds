'use strict';
let desk,boardCam,board,boardMesh,markGroup,stroke,step,draft,oldPlan,oldSeed;
const picker=new T.Raycaster();
function openEditor(){
 oldPlan=plan;oldSeed=seed;setMode('edit');hideMenu();
 desk=new T.Scene();desk.background=new T.Color(0x223434);
 desk.add(new T.HemisphereLight(0xffefd1,0x987054,1.85));
 let lamp=new T.DirectionalLight(0xffda99,2.45);lamp.position.set(-50,80,38);desk.add(lamp);
 boardCam=new T.OrthographicCamera(-100,100,85,-85,.1,550);
 boardCam.position.set(0,184,102);boardCam.lookAt(0,0,0);boardCam.updateMatrixWorld();
 board=new T.Group();desk.add(board);meshGroup=board;flush();
 O.box(0,-4,0,191,6,132,0x8a4627);O.box(0,-2,0,192,.4,133,brass);
 O.box(0,-7.1,0,185,1,128,0x391b16);
 for(let k of signs){
  O.box(k*94,0,0,2.3,2.7,132,wood);O.box(0,0,k*65,190,2.7,2,wood);
  for(let i=-90;i<=90;i+=5)O.box(i,1.42,k*65,.18,.1,i%20?.75:1.65,brass);
 }
 flush();for(let m of board.children)m.material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 resetEditor()
}
function resetEditor(){
 step=0;stroke=false;draft={ridge:[],dock:null,tea:null,name:'自绘岭'};landscape(draft,oldSeed);
 renderBoard()
}
function renderBoard(){
 if(boardMesh)dispose(boardMesh);
 let g=new T.PlaneGeometry(186,128,155,106);g.rotateX(-PI/2);
 let p=g.attributes.position;landscape(draft,oldSeed);
 let banks=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),z=p.getZ(i);
  banks[i]=river(x);p.setY(i,draft.ridge.length>1?max(0,base(x,z)*.59):0)
 }
 g.setAttribute("bank",new T.BufferAttribute(banks,1));
 let m=new T.ShaderMaterial({
 vertexShader:`attribute float bank;varying float shore;varying vec3 v;void main(){shore=bank;v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;varying float shore;
 void main(){
 vec3 n=normalize(cross(dFdx(v),dFdy(v)));float k=dot(n,normalize(vec3(-.8,.9,.3)));
 vec3 c=mix(vec3(.74,.53,.287),vec3(.94,.77,.5),clamp(v.y/23.,0.,1.))*(.64+.5*k);
 vec2 grid=abs(fract(v.xz*.1+.5)-.5)/fwidth(v.xz*.1);c*=.84+.16*smoothstep(.0,.85,min(grid.x,grid.y));
 if(v.y>.3)c*=.68+.32*smoothstep(0.,.12,abs(fract(v.y/2.)-.5));
 if(v.z>shore)c=mix(vec3(.068,.35,.34),vec3(.014,.18,.22),smoothstep(0.,12.,v.z-shore));
 if(abs(v.z-shore)<.57)c=vec3(1.,.92,.61);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 boardMesh=new T.Mesh(g,m);desk.add(boardMesh);
 dispose(markGroup);markGroup=new T.Group();desk.add(markGroup);
 let pts=draft.ridge.length<2?[]:draft.ridge.map(([x,z])=>new V(x,max(0,base(x,z)*.59)+.92,z));
 if(pts.length>1){
  let line=new T.CatmullRomCurve3(pts);
  markGroup.add(new T.Mesh(new T.TubeGeometry(line,120,.56,6,false),new T.MeshBasicMaterial({color:0xb13b1e})))
 }
 function pin(x,z,c){
  let y=max(0,base(x,z)*.59);
  let a=new T.Mesh(new T.CylinderGeometry(.25,.25,8,6),new T.MeshBasicMaterial({color:0x513122}));
  a.position.set(x,y+4,z);markGroup.add(a);
  let b=new T.Mesh(new T.SphereGeometry(2.55,16,10),new T.MeshLambertMaterial({color:c}));
  b.position.set(x,y+8,z);markGroup.add(b)
 }
 if(draft.dock!==null)pin(draft.dock,river(draft.dock)+7,0xe45120);
 if(draft.tea)pin(...draft.tea,0x236642);
 document.querySelectorAll('.steps b').forEach((b,i)=>b.classList.toggle('active',i===min(step,2)));
 $('#editHint').textContent=['在沙面上拖出一条山脊，给江岸留些距离。','点击蓝绿色的江面，在岸边放置码头。','点击红色山脊，选择茶铺所在的山顶。','已选好两端。可再点山脊调整茶铺位置。'][step];
 $('#undo').innerHTML=icon('redo')+(step<2?'重画':'重选码头');
 $('#confirm').disabled=step!==3;
 showDesk()
}
function showDesk(){
 let w=max(207,186*innerWidth/innerHeight),h=w*innerHeight/innerWidth;
 Object.assign(boardCam,{left:-w/2,right:w/2,top:h*.425,bottom:-h*.575});
 boardCam.updateProjectionMatrix();renderer.render(desk,boardCam)
}
function boardPoint(e,flat){
 picker.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},boardCam);
 let p=flat?picker.ray.intersectPlane(new T.Plane(new V(0,1,0),0),new V()):picker.intersectObject(boardMesh)[0]?.point;
 if(!p||abs(p.x)>93||abs(p.z)>64)return;
 let x=Math.round(p.x),z=Math.round(p.z);
 if(flat){
  if(abs(x)>79||z>14||z<-50)return;
  let q=draft.ridge.at(-1);
  if(!q||hypot(x-q[0],z-q[1])>3.4){draft.ridge.push([x,z]);if(draft.ridge.length>64)draft.ridge=draft.ridge.filter((_,i)=>i%2===0);renderBoard()}
 }else if(step===1){
  if(z<river(x)-4||abs(x)>56)return toast('请点江面中段，给两侧的回折梯留出空间。');
  draft.dock=x;step=2;renderBoard()
 }else{
  let [d,X,Z]=near(x,z,draft.ridge);
  if(d>12||Z>river(draft.dock)-28||abs(X)>75)return toast('请点更靠沙盘上方的红线，避开两端边缘。');
  draft.tea=[X,Z];step=3;renderBoard()
 }
}
function closeEditor(generate){
 let p=generate?draft:oldPlan;
 try{
  if(generate){landscape(p,oldSeed);route()}
  dispose(desk);desk=board=boardCam=boardMesh=markGroup=null;
  if(generate||!world)loadCity(p,oldSeed,generate);
  else{landscape(p,oldSeed);route();lots();setMode('orbit');renderer.shadowMap.needsUpdate=true}
 }catch(e){toast(e.message)}
}
