'use strict';
(()=>{
const T=THREE, $=s=>document.querySelector(s), param=new URLSearchParams(location.search);
const canvas=$('#film'),render=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.055,125);
const pi=Math.PI,tau=2*pi,{sin,cos,abs,max,min}=Math,V=(...a)=>new T.Vector3(...a), up=V(0,1,0);
const cut=[0,3.5,10,15.5,20.5,26,31.5,37.5,43.5,49,53.5,58.5,64,70,75],titles=['余片','停电','提灯','撤幕','石阶','天井','晾台','穿堂','借光','定格','缺角','接力','归巢','最后一圈'];
window.filmCuts=cut;
let seed=7654321;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)];
const clamp=q=>min(1,max(0,q)),mix=(a,b,q)=>a+(b-a)*q,s=q=>clamp(q)**2*(3-2*clamp(q)),lerp=(a,b,q)=>a.map((x,i)=>mix(x,b[i],q));
let t=0,n=0,u=0,mode='gray',mains=true;
const E=(a,b)=>s((t-a)/(b-a));
function place(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>place(p,new T.Group(),...a),mats=new Map(),geo=new Map();
function mat(c){if(typeof c!=='string')return c;if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,shininess:22,specular:0x19171b}));return mats.get(c)}
function basic(c){return new T.MeshBasicMaterial({color:c})}
function mesh(p,g,c,x,y,z){let o=place(p,new T.Mesh(g,mat(c)),x,y,z);return o}
function unit(p,g,c,x,y,z,a,b,d){let o=mesh(p,g,c,x,y,z);o.scale.set(a,b,d);return o}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,20,14),tube=new T.CylinderGeometry(1,1,1,24);
const B=(p,c,x,y,z,a,b,d)=>unit(p,cube,c,x,y,z,a,b,d),O=(p,c,x,y,z,a,b=a,d=a)=>unit(p,ball,c,x,y,z,a,b,d);
function C(p,c,x,y,z,r,h,axis='y',rt=1){if(!geo.has(rt))geo.set(rt,rt===1?tube:new T.CylinderGeometry(rt,1,1,24));let o=unit(p,geo.get(rt),c,x,y,z,r,h,r);if(axis==='x')o.rotation.z=pi/2;if(axis==='z')o.rotation.x=pi/2;return o}
function ring(p,c,x,y,z,r,a,axis='z'){let k=r+':'+a;if(!geo.has(k))geo.set(k,new T.TorusGeometry(r,a,8,40));let o=mesh(p,geo.get(k),c,x,y,z);if(axis==='x')o.rotation.y=pi/2;if(axis==='y')o.rotation.x=pi/2;return o}
function between(o,a,b){let dir=V(...b).sub(V(...a));o.position.copy(V(...a).lerp(V(...b),.5));o.scale.y=dir.length();o.quaternion.setFromUnitVectors(up,dir.normalize());return o}
const rod=(p,c,a,b,r)=>between(C(p,c,0,0,0,r,1),a,b);
function line(p,c,pts,r=.01){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),pts.length*5,r,6,false),c,0,0,0)}
function curved(p,c,x,y,z,w,h,d,r=.02){
 let k=[w,h,d,r].join('/');if(!geo.has(k)){let g=new T.BoxGeometry(w,h,d,5,5,5),a=g.attributes.position;
 for(let i=0;i<a.count;i++){let v=V().fromBufferAttribute(a,i),m=V(w/2-r,h/2-r,d/2-r),q=v.clone().clamp(m.clone().negate(),m);v.sub(q).normalize().multiplyScalar(r).add(q);a.setXYZ(i,...v.toArray())}g.computeVertexNormals();geo.set(k,g)}
 return mesh(p,geo.get(k),c,x,y,z)
}
const iron='#233441',gold='#e2a455',dark='#271e28',wood='#844536',oak='#bd7650',jade='#367475',cream='#ffe3b3',red='#e13121',black='#191928',skin='#df9065',hair='#e2ddc9',sun='#f6a72b',peach='#ffb483';
const town=group(scene),street=group(town),stairs=group(scene),lift=group(scene),loft=group(scene),balcony=group(town,0,5.4,4);
const steel='#596977',slate='#56617b',wall='#af8973',tile='#394158';
const pane=basic('#ffc465'),filament=basic('#fff7c2'),glass=basic('#fff9c8'),lens=basic('#fff6bf');
function wheel(p,x,y,z,r,axis='x',col=gold){
 let h=group(p,x,y,z);if(axis==='x')h.rotation.y=pi/2;
 let g=group(h);for(let i of [-1,1])ring(g,col,0,0,i*.023,r,.014);
 C(g,col,0,0,0,r*.22,.087,'z');C(g,iron,0,0,.05,r*.1,.025,'z');
 for(let i=0;i<6;i++){let a=group(g);a.rotation.z=i*pi/3;B(a,col,0,r*.54,.019,r*.135,r*.88,.023)}
 return g
}
function machine(){
 let g=group(scene);curved(g,iron,0,.04,0,.44,.08,.72);curved(g,jade,0,.245,-.07,.395,.405,.53,.049);
 for(let j of [-1,1]){
 curved(g,gold,j*.199,.24,-.07,.013,.338,.43,.005);curved(g,'#174148',j*.21,.24,-.07,.018,.319,.415,.006);
 for(let a of [-1,1])for(let b of [-1,1])C(g,gold,j*.222,.24+a*.135,-.07+b*.18,.012,.016,'x');
 for(let k=0;k<6;k++)B(g,iron,j*.155,.18+k*.03,.267,.045,.012,.19);
 B(g,gold,j*.142,.069,.32,.035,.035,.4);
 }
 C(g,dark,0,.264,-.39,.13,.19,'z');for(let i=0;i<5;i++)C(g,i%2?iron:gold,0,.264,-.38-i*.036,.116+i*.006,.029,'z');C(g,lens,0,.264,-.546,.114,.014,'z');
 let reels=[];for(let j of [-1,1]){
 rod(g,iron,[0,.39,0],[0,.714,j*.277],.036);
 C(g,black,.061,.714,j*.277,j===-1?.095:.211,.048,'x');reels.push(wheel(g,.063,.714,j*.277,.244));
 C(g,gold,.16,.714,j*.277,.046,.118,'x')
 }
 line(g,'#351b16',[[.095,.622,-.28],[.095,.604,-.14],[.095,.46,-.09],[.095,.458,.13],[.095,.515,.29]],.012);
 C(g,gold,.23,.251,.023,.088,.066,'x');C(g,dark,.263,.251,.023,.062,.016,'x');B(g,gold,.279,.251,.023,.025,.065,.065);
 for(let j of [-1,1]){let z=j*.277;rod(g,black,[.193,.714,z+j*.045],[.193,.25,.023+j*.078],.009)}
 for(let i=0;i<7;i++)B(g,gold,.223,.16+i*.026,-.199,.008,.01,.091);
 return {g,reels}
}
let proj=machine(), crank=group(scene),arm=group(crank);
let shape=new T.Shape();[[-.047,-.05],[.047,-.05],[.047,.228],[.019,.228],[.014,.202],[-.013,.208],[-.016,.25],[-.047,.25]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
let bar=mesh(arm,new T.ExtrudeGeometry(shape,{depth:.043,bevelThickness:.004,bevelSize:.004,bevelSegments:2}),red,0,0,0);bar.rotation.y=pi/2;
C(arm,gold,.026,0,0,.033,.065,'x');C(arm,iron,.065,0,0,.018,.02,'x');C(arm,gold,.126,.154,0,.022,.176,'x');C(arm,red,.14,.154,0,.038,.149,'x');C(arm,gold,.216,.154,0,.032,.012,'x');
let lamp=group(scene);curved(lamp,'#b65428',0,-.137,0,.228,.089,.224);
C(lamp,glass,0,0,0,.094,.215);C(lamp,gold,0,.122,0,.127,.04);C(lamp,iron,0,.151,0,.116,.035,'y',.67);
for(let j of [-1,1]){C(lamp,gold,j*.105,0,0,.011,.24);rod(lamp,iron,[j*.1,.14,0],[j*.1,.224,0],.009)}
C(lamp,oak,0,.225,0,.016,.215,'x');B(lamp,gold,0,-.138,.115,.075,.025,.012);
function figure(kind,col){
 let k=kind==='kid',old=kind==='old',f=group(scene),body=group(f),head=group(body,0,1.57,0),sk=old?skin:peach,hc=old?hair:dark;
 let ht=k?.75:1;f.scale.setScalar(ht);
 C(body,col,0,.986,0,.297,.625,'y',.81).scale.z=.217;
 O(body,col,0,1.242,0,.258,.135,.193);C(body,sk,0,1.34,0,.116,.22);
 for(let i=0;i<4;i++)O(body,gold,0,1.212-i*.131,-.188-i*.009,.021);
 let scarf=k?'#ba3b24':old?'#9a4129':col;
 ring(body,scarf,0,1.312,0,.165,.058,'y');curved(body,scarf,.087,1.195,-.18,.112,.248,.05).rotation.z=.24;
 if(old){curved(body,'#3c494a',-.13,.994,-.185,.166,.164,.043);B(body,cream,-.13,1.073,-.21,.15,.013,.01)}
 O(head,sk,0,.033,0,.301,.318,.278);O(head,sk,0,-.067,-.052,.282,.219,.249);
 O(head,hc,0,.119,.078,.318,.268,.256);
 let eyes=[],brows=[];
 for(let j of [-1,1]){
 O(head,sk,j*.294,-.016,-.006,.064,.091,.059);O(head,'#c06b51',j*.324,-.018,-.035,.029,.052,.029);
 O(head,hc,j*.252,.103,-.018,.068,.156,.136);
 let eye=group(head,j*.12,.004,-.28);eyes.push(eye);
 O(eye,dark,0,0,0,.025,.043,.021);O(eye,cream,.007,.015,-.017,.007);
 O(head,'#d77256',j*.186,-.061,-.24,.049,.022,.014);
 let brow=O(head,hc,j*.122,.084,-.274,.067,old?.022:.012,.022);brows.push(brow);
 if(old){ring(head,'#5a3326',j*.122,.009,-.309,.097,.009);rod(head,gold,[j*.216,.021,-.292],[j*.32,.041,0],.009);O(head,hair,j*.069,-.126,-.295,.086,.04,.042).rotation.z=-j*.19}
 if(k){O(head,dark,j*.284,-.032,.156,.12,.125,.122);for(let i=0;i<3;i++)O(head,dark,j*(.31+i*.012),-.132-i*.091,.157,.076-i*.009,.079,.074);O(head,red,j*.331,-.296,.157,.067,.034,.069)}
 }
 if(old){rod(head,gold,[-.03,.023,-.32],[.03,.023,-.32],.009);O(head,hair,0,-.254,-.097,.117,.091,.123);O(head,iron,0,.302,.021,.35,.135,.318);O(head,'#354958',0,.249,-.199,.314,.029,.208);C(head,gold,0,.435,.03,.027,.021)}
 else for(let i=-2;i<=2;i++)O(head,hc,i*.104,.206-.012*abs(i),-.194+.019*abs(i),.104,.116,.11);
 O(head,sk,0,-.058,-.306,old?.073:.038,old?.064:.03,old?.078:.039);
 let mouth=line(head,'#6c352b',[[-.055,0,0],[0,-.014,-.008],[.055,0,0]],.008);mouth.position.set(0,old?-.189:-.148,-.263);
 if(k){for(let i=0;i<5;i++){let a=i*tau/5;O(head,cream,.239+sin(a)*.043,.149+cos(a)*.043,-.279,.025)}O(head,sun,.239,.149,-.302,.026)}
 let limbs=[];
 for(let j of [-1,1]){
 let hand=group(f);O(hand,sk,0,0,0,.081,.072,.072);for(let i=0;i<4;i++)O(hand,sk,(i-1.5)*.033,-.021,-.043,.021,.052,.041);O(hand,sk,-j*.062,.027,-.012,.038,.041,.069);
 let boot=group(f);curved(boot,dark,0,0,-.043,.178,.136,.293,.058);curved(boot,'#58423a',0,-.048,-.045,.187,.042,.308);
 let seg=(c,r)=>C(f,c,0,0,0,r,1);
 limbs.push({j,hand,boot,thigh:seg(iron,.105),shin:seg(iron,.087),knee:O(f,iron,0,0,0,.103),a:seg(col,.099),b:seg(col,.086),el:O(f,col,0,0,0,.099),cuff:seg(k?cream:oak,.09)})
 }
 function pose({sit=0,walk=0,step=0,look=0,pitch=0,lean=0,hands=[],smile=0}={}){
 let dip=-.32*sit+.016*abs(sin(step))*walk;body.position.set(0,dip,-lean);body.rotation.x=-lean*.47;
 head.rotation.set(pitch,look,.027*sin(t*1.8));mouth.scale.y=.12+smile;
 eyes.forEach((o,i)=>{o.scale.y=1-.94*Math.pow(max(0,cos(2.26*t+ht*9)),180);brows[i].rotation.z=(i?1:-1)*(.13-smile*.17)})
 limbs.forEach(({j,hand,boot,thigh,shin,knee,a,b,el,cuff},i)=>{
 let stride=sin(step)*j*walk,foot=[j*.146,.09+.113*max(0,cos(step)*j)*walk,-.198*sit-.258*stride],hip=[j*.14,.777+dip,0],mid=lerp(foot,hip,.5);mid[2]-=.078+.245*sit+.074*abs(stride);
 if(kind==="old"&&n===4){
 let d=10*u,st=Math.floor((d+(j>0?1:0))/2)*2-(j>0?1:0),phase=d-st,atX=st+2*s(phase-1);
 foot[2]=(d-atX)*.49;foot[1]=.09+(atX-d)*.15+.17*sin(pi*clamp(phase-1));mid=lerp(foot,hip,.5);mid[2]-=.138;
 }
 boot.position.set(...foot);boot.rotation.x=-.13*stride;between(thigh,hip,mid);between(shin,mid,foot);knee.position.set(...mid);
 let shoulder=[j*.207,1.211+dip,-1.5*lean],p=hands[i]||[j*.351,.751+dip*.43,-.136-.199*sit+.209*stride],e=lerp(shoulder,p,.52);
 e[0]+=j*.106;e[1]-=max(.03,.16-abs(p[2])*.15);e[2]+=.128;
 hand.position.set(...p);el.position.set(...e);between(a,shoulder,e);between(b,e,p);between(cuff,lerp(e,p,.67),lerp(e,p,.88));
 })
 }
 pose();return {f,body,head,pose,limbs}
}
let old=figure('old','#336467'),kid=figure('kid',sun);
function world(o,xyz=[0,0,0]){return o.localToWorld(V(...xyz)).toArray()}
function local(o,xyz){return o.worldToLocal(V(...xyz)).toArray()}
function at(obj,x,y,z,ry=0){obj.position.set(x,y,z);obj.rotation.set(0,ry,0);return obj}
function table(p,y=0){
 B(p,wood,0,y+1,0,1.78,.111,1.09);
 for(let i of [-1,1])for(let j of [-1,1]){B(p,wood,i*.751,y+.48,j*.427,.098,.96,.092);B(p,oak,0,y+.929,j*.427,1.69,.127,.069)}
 for(let j of [-1,1])B(p,oak,j*.762,y+.24,0,.075,.099,1)
}
const desk=group(street,0,0,4);table(desk);table(balcony);
function stool(p,x,y,z){B(p,oak,x,y+.42,z,.51,.066,.41);for(let i of [-1,1])for(let j of [-1,1])B(p,wood,x+.185*i,y+.2,z+.137*j,.057,.427,.059).rotation.z=.184*i}
stool(desk,.52,0,.85);stool(balcony,.669,0,.825);
let aud=[];
for(let r=0;r<3;r++)for(let i of [-3,-2,-1,1,2,3]){
 let x=i*.85+(r%2)*.3-.15,z=r*1.437-2.25;stool(street,x,0,z);
 if(r===2&&i===1)continue;
 let h=figure('crowd',pick(['#8f464c','#d58b51','#507b78','#5c638b','#788ba5','#99543c','#d8b99b']));street.add(h.f);h.f.position.set(x,.035,z);h.f.scale.setScalar(.85+rand()*.147);h.phase=rand();aud.push(h)
}
B(street,slate,0,-.28,0,13,.49,34);
for(let j of [-1,1]){C(street,wood,3.28*j,2.315,-5.9,.071,4.63);B(street,iron,3.28*j,.162,-5.9,.531,.31,.51)}
C(street,wood,0,4.41,-5.9,.113,6.7,'x');
const screenMat=new T.MeshPhongMaterial({color:0xfff4d9,side:T.DoubleSide}),sheetMat=screenMat.clone();
let plain=new T.PlaneGeometry(1,1),screen=mesh(street,plain,screenMat,0,2.7,-5.88),batten=C(street,wood,0,1,-5.88,.051,6.25,'x');
let clothGeo=new T.PlaneGeometry(1,1,76,38),cloth=mesh(street,clothGeo,sheetMat,0,6.72,-6.01);
let clips=[];for(let i=0;i<6;i++)clips.push(B(street,oak,0,8.36,-6,.071,.236,.074));
rod(street,iron,[-5.3,8.46,-6],[5.3,8.46,-6],.019);
for(let j of [-1,1]){
 B(street,wall,j*4.39,4,-8.47,3.474,10,2);
 B(street,wall,j*6.9,3.6,1,3,7.4,20);
}
B(street,wood,0,1.7,-8.2,6,3.5,1.1);
B(balcony,wood,0,-.16,1.32,6.69,.31,5.1);
for(let j of [-1,1]){B(balcony,wood,j*2.09,.66,-.832,2.46,.119,.135);for(let i=0;i<8;i++)B(balcony,wood,j*(1+i*.32),.337,-.832,.056,.67,.056)}
// Stepped passage, winding frame and laundry gallery
for(let i=-5;i<16;i++){B(stairs,slate,i*.49,.15*i-.61,0,.49,1.22,3.5);B(stairs,steel,i*.49-.04,.15*i-.027,0,.51,.054,3.6)}
B(stairs,wall,2,2.3,-1.64,13,7,.42);
let pulley=wheel(lift,0,6.74,0,.53,'z',oak),cage=group(lift);
for(let i of [-1,1]){
 B(lift,wood,i*1.36,3,-.39,.173,9,.233);C(lift,oak,i*.54,3,0,.029,7.5);
 B(cage,wood,i*1.13,1.22,0,.081,2.45,.089);B(cage,oak,i*1.13,.845,0,.083,.092,1.711)
}
B(lift,wood,0,6.74,-.19,3.55,.194,.15);B(cage,wood,0,-.074,0,2.5,.159,1.989);B(cage,wood,0,2.4,0,2.4,.139,.132);
rod(cage,oak,[-1.15,2.39,0],[.54,2.58,0],.034);rod(cage,oak,[1.15,2.39,0],[.54,2.58,0],.034);
B(loft,wood,0,5.238,9.1,4,.32,8);
for(let j of [-1,1]){B(loft,slate,j*1.97,6.971,9,.18,3.21,8);
for(let z of [5.3,7.7,10.1,12.5]){B(loft,wood,j*1.66,6.97,z,.21,3.14,.219);B(loft,oak,0,8.319,z,3.612,.19,.16)}}
let curtains=[];
for(let i=0;i<4;i++)for(let j of [-1,1]){let q=group(loft,0,8.17,5.1+1.89*i);curtains.push({q,i,j});B(q,i%2?cream:'#809aa6',j*.825,-1.08,0,1.65,2.16,.03)}
let hemi=place(scene,new T.HemisphereLight(0xffffff,0x7e786f,1.52)),key=place(scene,new T.DirectionalLight(0xffffff,2.1),5,9,-4),fill=place(scene,new T.DirectionalLight(0xffffff,.65),-4,4,5);
scene.background=new T.Color('#596170');scene.fog=new T.FogExp2('#68737e',.045);
const gray=new T.MeshStandardMaterial({color:0xbebebe,roughness:1}),wire=new T.MeshBasicMaterial({color:0x9dbad2,wireframe:true});
let extras=()=>{},update=()=>{};
// Geometry shared by the lighting and study passes
let bulbs=[],city=group(scene),river=group(scene),decor=group(street),alley=group(stairs),store=group(loft),awning=group(balcony);
const tar='#222434',plaster='#bd9176',pine='#274c48',clay='#ac4d32',milk='#e6bc87',aqua='#487d78',henna='#853733';
function pot(p,x,y,z,size=1){
 const g=group(p,x,y,z);g.scale.setScalar(size);let c=pick([clay,steel,wood]);C(g,c,0,.143,0,.145,.286,'y',1.37);C(g,c,0,.28,0,.216,.067);C(g,tar,0,.318,0,.182,.018);
 for(let i=0;i<8;i++){let a=i*2.4;let l=group(g,0,.31,0);l.rotation.y=a;O(l,pick([pine,'#62916a','#859960']),.121,.152+rand()*.13,0,.077,.217,.052).rotation.z=-.24-rand()*.82}
}
function bulb(p,x,y,z,r=.069){
 let o=group(p,x,y,z);bulbs.push({o,r});C(o,tar,0,.085,0,.043,.112);O(o,filament,0,0,0,r,r*1.16,r)
}
function house(p,x,y,z,w,h,angle,c){
 let a=group(p,x,y,z);a.rotation.y=angle;
 B(a,c,0,h/2,-1.42,w,h,2.82);
 let floors=Math.round(h/2.83),step=h/floors,units=Math.round(w/2.9);
 for(let l=0;l<floors;l++){
 let y=l*step;B(a,wood,0,y+.119,0,w,.198,.129);
 for(let i=0;i<units;i++){
 let cx=(i+.5)*w/units-w*.5;
 let win=group(a,cx,y+1.477,.089),wc=pick([aqua,henna,wood,iron]);
 B(win,tar,0,0,0,1.872,1.813,.15);B(win,rand()<.67?pane:iron,0,0,.083,1.623,1.632,.057);
 for(let j of [-1,0,1]){B(win,wc,.837*j,0,.158,.091,1.871,.081);B(win,wood,0,.848*j,.159,1.781,.091,.091)}
 for(let j of [-1,1]){B(win,wood,.426*j,0,.15,.049,1.732,.057);B(win,wc,0,.558*j,.155,1.759,.052,.074)}
 B(win,wood,0,-.969,.125,2.076,.152,.593);
 if(rand()<.46)pot(win,rand()-.5,-.89,.31,.67);
 if(l>0&&rand()<.61){
 B(win,wood,0,-1.369,.46,2.485,.157,.931);
 for(let j=0;j<10;j++)B(win,wc,-1.15+j*.253,-.88,.898,.067,.918,.071);
 B(win,oak,0,-.451,.908,2.485,.098,.106)
 }
 B(a,wood,cx-w/units/2+.035,y+step/2,.071,.147,step,.162);
 }
 if(l===floors-1||l===0){
 B(a,tile,0,y+step+.073,.149,w+.384,.171,1.44).rotation.x=.203;
 for(let i=0;i<w*5;i++)C(a,pick([tile,iron,slate]),i*.2-w/2,y+step+.143,.173,.091,1.442,'z').rotation.x+=.203;
 }
 }
 C(a,steel,w*.48,h*.5,.243,.068,h);for(let i=0;i<h;i+=1.77)C(a,iron,w*.48,i,.243,.086,.106)
}
for(let j of [-1,1]){
 house(decor,j*4.42,0,-7.438,3.62,9.86,0,j===1?plaster:'#97867b');
 house(decor,j*5.41,0,-2.826,8.23,8.16,-j*pi/2,j===1?'#ae7760':wall);
 house(decor,j*5.41,0,5.64,8.69,10.82,-j*pi/2,'#94776c');
 for(let i=0;i<9;i++){pot(decor,j*(4.31+rand()*.39),0,i*1.22-5.215,.61+rand()*.78)}
 B(decor,iron,j*3.9,6,-6,.073,5.15,.065);
 for(let k=0;k<3;k++){B(decor,oak,j*3.926,7.424-k*.151,-6,.301,.039,.094)}
}
for(let z of [-5.47,1.45,6.81]){
 let h=z===-5.47?5.83:z>6?10.25:5.658;
 line(decor,tar,[[-5.39,h, z],[0,h-1,z+.24],[5.39,h,z]],.016);
 for(let i=-5;i<=5;i++){let x=i*.948;if(z===1.45&&abs(x)<2.7)continue;bulb(decor,x,h-1.111+x*x/29,z+.24*(1-x*x/29))}
}
for(let i=0;i<4;i++)line(decor,tar,[[-5,11+i*.35,6+i],[0,10+i*.29,6+i],[5.6,11+i*.34,6+i]],.018);
house(decor,0,0,15.82,11.16,10.28,pi,'#80544b');
for(let j of [-1,1]){B(awning,wood,j*1.911,1.691,2.436,.24,3.41,.279);B(awning,wall,j*2.51,1.704,2.597,1.032,3.45,.285)}
B(awning,wood,0,3.41,2.44,6.44,.282,.329);
for(let i=0;i<16;i++)B(decor,i%2?wood:'#703a31',i*.371-2.79,1.56,-7.632,.36,3.11,.13);
for(let j of [-1,1])B(decor,tar,0,1.55+1.23*j,-7.552,6.088,.146,.122);
B(decor,tile,0,3.34,-7.152,6.72,.172,1.32).rotation.x=.16;
for(let i=0;i<34;i++)C(decor,tile,i*.2-3.31,3.452,-7.152,.092,1.36,'z').rotation.x+=.162;
for(let i=0;i<32;i++)for(let j=0;j<11;j++){
 B(decor,pick(['#60667b','#525b6b','#484f65','#4a5368','#625f6a']),j*1.04-5.2+(i%2)*.52,-.041-rand()*.006,i*.482-7,.999,.08,.458)
}
for(let i=0;i<15;i++){B(awning,i%3?wood:'#733e33',0,-.033,i*.335-1,6.65,.074,.328)}
for(let j of [-1,1]){pot(awning,j*2.08,0,-.403,1.58);B(awning,wood,j*2.8,1.6,.88,.202,3.2,.238)}
for(let i=-4;i<15;i++){
 let x=i*.49,y=i*.15;
 B(alley,iron,x-.194,y+.003,0,.036,.01,3.462);
 B(alley,wood,x,y+.053,-1.322,.49,.132,.201);
 if(i%3===0){pot(alley,x,y,-1,.58+rand()*.93);B(alley,wood,x,y+1.721,-1.443,.163,3.42,.181)}
 for(let k=0;k<2;k++)for(let r=0;r<4;r++)B(alley,pick(['#806765','#98756c',wall,'#795853']),x-.122+.24*k,y+.16+r*.3,-1.409,.229,.284,.088)
}
for(let x of [-1,1.79,4.62,7.43]){let y=x*.3+1.92;B(alley,iron,x,y,-1.39,1.568,1.371,.18);
 for(let i=-3;i<4;i++)B(alley,oak,x+i*.23,y,-1.281,.044,1.371,.045);
 for(let i of [-1,1])B(alley,wood,x,y+.627*i,-1.22,1.76,.132,.16)}
rod(alley,iron,[-3,.56,-1.019],[8,3.927,-1.019],.051);
for(let i=0;i<12;i++){B(store,i%2?wood:oak,-1.84+.33*i,5.394,9,.322,.021,7.985)}
for(let j of [-1,1]){for(let i=0;i<9;i++){B(store,wood,j*1.854,5.714+.319*i,9,.055,.303,8)}
 for(let i=0;i<3;i++){let z=5.9+i*2.49;B(store,iron,j*1.781,7.164,z,.091,1.69,1.47);for(let k=0;k<6;k++)B(store,oak,j*1.719,7.164,z-.68+k*.269,.092,1.71,.053)}
 pot(store,j*1.392,5.4,5.349,1.35)}
for(let {q,j,i} of curtains){
 let o=q.children[0];q.remove(o);
 for(let k=0;k<16;k++){let z=.047*cos(pi*k),x=(k+.5)*.103*j;let o=B(q,i%2?milk:'#789098',x,-1.082,z*.41,.117,2.168,.03);o.rotation.y=.39*cos(pi*k);B(q,oak,x,-2.129,z*.41,.112,.023,.041);if(k%4===0)B(q,wood,x,0,0,.043,.197,.066)}
}
for(let z of [5.1,6.99,8.88,10.77])C(store,tar,0,8.169,z,.014,4,'x');
for(let i of [-1,1]){
 house(river,i*3.83,-5,-2.03,3.52,i===1?12.618:9.69,0,'#8c6c60');
 for(let j=0;j<6;j++)B(river,wood,i*1.4,-1+j*1.87,-.57,.33,.2,1.471);
}
for(let j=0;j<10;j++)B(cage,oak,0,.002,j*.19-.861,2.46,.039,.176);
C(lift,iron,0,6.74,.075,.129,.188,'z');C(lift,gold,0,6.74,.191,.077,.078,'z');
let weight=group(lift);curved(weight,iron,-.54,0,0,.271,.733,.311);
for(let i of [-1,1])B(weight,gold,-.54,i*.249,0,.298,.062,.329);
let lineA=C(lift,oak,.54,4,0,.027,2),lineB=C(lift,oak,-.54,4,0,.027,2);
lift.children.filter(o=>o.geometry===tube&&o.scale.y===7.5).forEach(o=>o.visible=false);
for(let i=0;i<4;i++){let c=group(cage);c.position.set(i%2?1.139:-1.139,0,i<2?-.862:.862);B(c,wood,0,.449,0,.088,.898,.088);C(c,gold,0,.93,0,.066,.04)}
// Far ridge, terraced housing, water towers, antennas
let farWindow=basic('#daa57b');
for(let j=0;j<2;j++)for(let i=-15;i<=15;i++){
 let x=i*2.68,z=-17-j*12-rand()*3,h=4+j*2.2+abs(x)*.377+rand()*5+1.82*sin(.49*x);
 let c=pick(['#4a4961','#393d5a','#565069','#403e57']);
 B(city,c,x,(h-10)/2,z,2.91,h+10,3.82);
 B(city,tile,x,h,z,3.128,.288,4.71);
 if(rand()<.62){C(city,steel,x,h+.664,z,.517,1.276);C(city,iron,x,h+1.314,z,.599,.121);C(city,tar,x-.764,h+.986,z,.038,2.591)}
 for(let k=0;k<3;k++)for(let f=0;f<h+2;f+=1.151)if(rand()<.39)B(city,farWindow,x+(k-1)*.806,h-.742-f,z+1.929,.349,.518,.021)
}
for(let i=0;i<25;i++){let x=(i-12)*5;O(city,'#344168',x,-6,-44,8,12+rand()*10+abs(x)*.24,5)}
let moon=O(city,basic('#fff3ce'),-5.46,15.67,-31,1.983);
let stars=basic('#c5e5fa');for(let i=0;i<180;i++)O(city,stars,rand()*70-35,9+rand()*23,-39,.014+rand()*.042);
for(let [i,h] of aud.entries()){
 let {head}=h;
 if(i%4===1){O(head,iron,0,.286,0,.354,.15,.321);O(head,iron,0,.214,-.109,.366,.034,.28)}
 if(i%4===2){O(head,dark,0,.234,.241,.229,.191,.194);ring(head,clay,0,.212,.217,.173,.026,'y')}
 if(i%5===0){O(head,oak,0,.329,0,.418,.076,.391);C(head,milk,0,.428,0,.249,.162,'y',.794)}
 if(i%3===1)h.f.scale.multiplyScalar(.946);
}
let helper=figure('crowd','#476e85');street.add(helper.f);at(helper.f,3.432,0,-5.154,.252);
let roller=wheel(street,3.31,4.415,-5.9,.201),ropeEnd=group(street);
C(decor,oak,3.31,2.71,-5.699,.017,3.36);
O(ropeEnd,oak,3.31,1.34,-5.699,.081);
let tabs=group(street);
for(let j of [-1,1]){let x=j*3.96;C(decor,iron,x,7.642,-6,.063,1.95);wheel(decor,x,8.449,-5.97,.13,'z')}
let tug=line(tabs,oak,[[3.96,8.401,-6],[3.98,7.83,-5.957],[3.93,7.32,-6.06]],.017);
let neighbor=figure('crowd','#a95433');town.add(neighbor.f);at(neighbor.f,3.949,6.222,-6.63,pi*.75);
B(decor,wood,3.87,6.193,-6.731,2.354,.122,1.559);
for(let j of [-1,1])B(decor,wood,3.87+j*1.04,6.629,-6.033,.073,.909,.071);
B(decor,wood,3.87,7.071,-6.033,2.354,.091,.082);
let lead=C(street,oak,0,8.428,-6,.012,1,'x');
for(let g of [desk,balcony]){
 for(let i=0;i<3;i++)C(g,i%2?steel:iron,-.617,1.094+.071*i,-.178,.183,.066);
 for(let i of [-1,1])C(g,gold,-.617,1.168+i*.07,-.178,.186,.011);
 
}
// Projector handle and sprockets
for(let j of [-1,1])rod(proj.g,iron,[-.134,.415,j*.137],[-.134,.977,j*.137],.015);
C(proj.g,wood,-.134,.98,0,.034,.31,'z');
let sprocket=wheel(proj.g,.22,.243,-.133,.06,'x');
let belt=group(proj.g);
for(let i=0;i<13;i++)B(belt,cream,.196,.267+.034*i,.11+.016*i,.008,.009,.012);
// A cut-paper short, drawn in the film gate at 12 exposures per second.
function tex(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;let map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;return [a.getContext('2d'),map]}
let [ctx,frame]=tex(960,540);frame.generateMipmaps=false;frame.minFilter=T.LinearFilter;
let prev=-1;
function playPrint(f){
 if(prev===f)return;prev=f;
 let g=ctx,a=f/12,b=clamp((a-7.75)/10.5);
 function poly(c,pts){g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
 function oval(c,x,y,w,h){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill()}
 const ink='#30253b',verm='#ad3a27';
 function bird(x,y,sz,tilt,phase){
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(sz,sz);
 let w=sin(phase)*.86*(1-s((a-16.74)/1.38))+.155;
 poly(ink,[[-18,4],[-124,-23],[-66,13],[-114,54],[-8,21]]);
 poly('#64404a',[[1,12],[-20,-84*w],[-63,-126*w],[26,-66*w],[44,3]]);
 oval(ink,0,6,66,23);oval(ink,48,-6,26,24);oval('#fff0bc',54,-9,4,4);
 poly(verm,[[67,-11],[98,-4],[68,2]]);
 poly('#fff0bc',[[-38,19],[47,5],[60,9],[26,28],[-18,28]]);
 poly(ink,[[29,5],[-39,-97*w],[-138,-142*w],[-79,-86*w],[-45,-27*w],[-28,12]]);
 g.restore()
 }
 g.fillStyle='#ffe4a2';g.fillRect(0,0,960,540);
 let grad=g.createLinearGradient(0,0,0,540);grad.addColorStop(0,'#ed9956');grad.addColorStop(.58,'#ffebae');grad.addColorStop(1,'#e57b43');g.fillStyle=grad;g.fillRect(0,0,960,540);
 oval('#fff4c1',656-35*b,192,139,139);
 for(let i=0;i<9;i++){let x=((i*171-a*8+1100)%1100)-70;oval('#ffeebe',x,85+39*(i%4),48+i*3,3)}
 for(let j=0;j<3;j++){
 let pts=[[0,540]];for(let i=0;i<=32;i++){let x=i*30;pts.push([x,308+j*73+58*sin(x*.012+j+a*.08)+28*cos(i*.86)])}
 pts.push([960,540]);poly(['#e9904f','#b65338','#773347'][j],pts)
 }
 let start=1004-312*s(b*1.3);g.save();g.translate(start,398);
 poly(ink,[[-152,152],[55,12],[289,22],[329,155]]);
 for(let i=0;i<5;i++){let y=i*14;poly(ink,[[-204+y,28+y],[0,8+y],[129,-19+y],[326,-27+y],[246,46+y],[-144+y,51+y]])}
 oval(ink,0,-4,98,29);oval('#b95135',0,-12,85,21);
 for(let j of [-1,1]){let y=-28-9*sin(a*3.2+j);oval(ink,30*j,y,26,34);oval('#ffdf92',30*j-7,y-9,4,4);poly(verm,[[30*j-16,y-7],[30*j-42,y-29],[30*j-25,y]])}
 for(let i=0;i<17;i++)poly('#d87d42',[[-81+i*9,0],[-77+i*9,6],[-50+i*9,9]]);
 g.restore();
 let x=a<7.75?118+a*25:312+235*s(b),y=189-45*sin(2*a)*(1-s(b))+143*s(b);
 bird(x,y,.96+.21*sin(a*.81)*(1-b),-.14*cos(2*a)*(1-b)+.21*b,6.3*a);
 for(let i=0;i<3;i++){let x=(f*17+i*341)%960;g.fillStyle='#fff2b659';g.fillRect(x,(f*i*39)%500,2,5)}
 g.strokeStyle=ink;g.lineWidth=11;g.strokeRect(0,0,960,540);frame.needsUpdate=true
}
let [haloCtx,halo]=tex(128,128),gr=haloCtx.createRadialGradient(64,64,0,64,64,64);[1,.55,.24,.1,.034,0].forEach((a,i)=>gr.addColorStop([0,.1,.23,.4,.71,1][i],'rgba(255,255,255,'+a+')'));haloCtx.fillStyle=gr;haloCtx.fillRect(0,0,128,128);
let haze=[];
function glow(p,x,y,z,size,color,strength){
 let h=place(p,new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,opacity:strength,blending:T.AdditiveBlending,depthWrite:false,fog:false})),x,y,z);h.scale.setScalar(size);haze.push(h);return h
}
let shell=glow(lamp,0,.01,0,1.92,'#ff9b37',.57),star=glow(proj.g,0,.264,-.58,1.9,'#ffdc8b',.86);
let litbulbs=bulbs.map(({o})=>glow(o,0,0,0,1.61,'#ff9336',.62));glow(city,-5.46,15.67,-30,12,'#85baff',.47);
let soft=new T.MeshBasicMaterial({color:0x0c0b1a,map:halo,opacity:.82,transparent:true,depthWrite:false}),shadows=[];
function occlude(p,x,y,z,w,d){
 let o=unit(p,plain,soft,x,y,z,w,d,1);o.rotation.x=-pi/2;shadows.push(o);return o
}
for(let h of aud)occlude(street,h.f.position.x,.009,h.f.position.z,1.78,1.423);
for(let g of [desk,balcony])occlude(g,0,1.063,0,1.526,1.306);
for(let h of [old,kid])occlude(h.f,0,.023,0,1.929,1.283);
let beammat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,uniforms:{power:{value:1}},
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
fragmentShader:'varying vec2 v;uniform float power;void main(){float a=.033+.16*pow(1.-v.y,3.); gl_FragColor=vec4(1.,.785,.44,power*a*(.82+.18*sin(v.x*113.)));}'});
let rays=group(scene);
for(let k=0;k<5;k++){
 let o=mesh(rays,new T.CylinderGeometry(1,.039,1,44,1,true),beammat);o.scale.set(3.016-k*.535,1,1.637-k*.289)
}
let lampLight=place(scene,new T.PointLight(0xffa146,1,4.8,1.63)),bounce=place(scene,new T.PointLight(0xffc876,1,7,1.63)),houseLight=place(scene,new T.PointLight(0xff9f51,1,9,1.58));
let spot=place(scene,new T.SpotLight(0xffd079,1,4,.68,.78,1.54));scene.add(spot.target);
render.shadowMap.enabled=true;render.shadowMap.type=T.PCFShadowMap;
key.castShadow=true;scene.add(key.target);Object.assign(key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.1,far:32});key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.014;key.shadow.bias=-.00035;
const dustGeo=new T.BufferGeometry(),motes=new Float32Array(320*3),dustPoints=[];
for(let i=0;i<320;i++)dustPoints.push([rand()*10-5,rand()*6,rand()*12-6]);
dustGeo.setAttribute('position',new T.BufferAttribute(motes,3));let dust=place(scene,new T.Points(dustGeo,new T.PointsMaterial({size:.013,color:0xffe0ab,transparent:true,opacity:.56,depthWrite:false})));dust.frustumCulled=false;
let sky=mesh(scene,new T.SphereGeometry(90,24,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){float h=normalize(v).y;gl_FragColor=vec4(mix(vec3(.38,.49,.73),vec3(.024,.047,.174),smoothstep(-.06,.57,h)),1.);}'
}));
let finish=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{f:{value:0},fade:{value:0}},
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:'varying vec2 v;uniform float f,fade;void main(){vec2 p=v-.5;float r=dot(p,p);float grain=fract(sin(dot(v+f*.001,vec2(31.654,71.912)))*43758.54);float a=.025+.49*smoothstep(.05,.65,r);gl_FragColor=vec4(vec3(.021,.011,.057)+grain*.021, mix(a+grain*.049,1.,fade));}'
}));finish.frustumCulled=false;finish.renderOrder=999;
// Batch rigid scenery. Articulated figures remain editable.
function batch(g){
 g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert(),map=new Map();
 g.traverseVisible(o=>{if(!o.isMesh||o.material.transparent||o.material.isShaderMaterial)return;
 let k=o.geometry.uuid+(o.material.isMeshBasicMaterial?o.material.uuid:'');if(!map.has(k))map.set(k,[]);map.get(k).push(o)});
 for(let list of map.values()){if(list.length<3)continue;
 let a=list[0],same=a.material.isMeshBasicMaterial,inst=new T.InstancedMesh(a.geometry,same?a.material:mat('#ffffff'),list.length);
 list.forEach((o,i)=>{inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(!same)inst.setColorAt(i,o.material.color);o.removeFromParent()});
 inst.computeBoundingSphere();g.add(inst)
 }
}
// Convert the spectators into a small set of animated instance buffers.
let crowdBatches=[],instanced=[];
function packAudience(){
 const types=new Map();
 for(let h of aud){
  h.f.traverse(o=>{if(!o.isMesh)return;
   if(!types.has(o.geometry))types.set(o.geometry,[]);types.get(o.geometry).push(o);
  });
  h.f.visible=false;
 }
 for(let [g,list] of types){
 let inst=new T.InstancedMesh(g,mat('#ffffff'),list.length);
 inst.frustumCulled=false;inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
 list.forEach((o,i)=>inst.setColorAt(i,o.material.color));
 street.add(inst);crowdBatches.push({inst,list});
 }
}
extras=()=>{
 packAudience();
 for(let g of [decor,store,alley,river,city,awning])batch(g);
 // Slight tooth and edge light on painted wood and fabric.
 const grain=new Uint8Array(128*128*4);
 for(let i=0;i<128*128;i++){
  let q=228+rand()*24+3*sin(1.42*(i>>7)+sin(i%128*.049));
  grain.set([q,q,q,255],i*4)
 }
 const paper=new T.DataTexture(grain,128,128,T.RGBAFormat);
 paper.wrapS=paper.wrapT=T.RepeatWrapping;paper.generateMipmaps=true;paper.minFilter=T.LinearMipmapLinearFilter;paper.magFilter=T.LinearFilter;paper.needsUpdate=true;
 for(let m of mats.values()){
  m.map=paper;
  m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float edgeFilm = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.3);
   outgoingLight += vec3(.075,.119,.208)*edgeFilm*(.3+.7*max(0.,normal.y));
   #include <opaque_fragment>`)}
 }
 
 scene.traverse(o=>{if(o.isInstancedMesh&&o.instanceColor)instanced.push([o,o.instanceColor]);if(!o.isMesh||o.material.transparent||o.material.isShaderMaterial||o.material.isMeshBasicMaterial)return;o.castShadow=true;o.receiveShadow=true});
 // Printed films stay legible independently of the lamp on the street.
 for(let o of [screenMat,sheetMat]){o.emissiveMap=frame;o.emissive.set(0xffffff)}
};
update=()=>{
 let lit=mode==='lit',moving=n===4||n===5||n===7,active=mains||t>46.97,run=max(0,t-58.9),film=min(t,7.82)+(run<1?run*run*.5:run-.5),show=active&&town.visible;
 let amp=mains?(1-.69*E(7.46,7.56)+.68*E(7.56,7.63)):E(46.97,47.371),on=E(13.41,13.62),warm=amp*(.966+.034*sin(film*57.36)),power=mains?amp:0;
 let darkBlue=0x253669;
 for(let [o,c] of instanced)o.instanceColor=lit?c:null;
 for(let {inst,list} of crowdBatches){
  inst.visible=[0,1,2,3,6,7,9,12].includes(n);
  if(!inst.visible)continue;
  for(let h of aud)if(inst===crowdBatches[0].inst)h.f.updateMatrixWorld(true);
  list.forEach((o,i)=>inst.setMatrixAt(i,o.matrixWorld));inst.instanceMatrix.needsUpdate=true;
 }
 let h=E(32.24,36.94);
 neighbor.f.visible=t>31.5;let move=sin(t*6)*.166*(1-h);
 neighbor.pose({hands:[[ -.348,1.41+move,-.49],[.249,1.15-move,-.434]],look:.429,pitch:.238});
 lead.visible=n===6;between(lead,[-3.115+cloth.scale.x,8.456,-6],[3.95,8.456,-6],.01);
 let haul=E(16.31,19.6),pull=.262*sin(6.38*(t-16))*sin(pi*haul);
 helper.f.rotation.y=.252-3.17*(1-E(13.68,16.27));
 helper.pose({hands: t<14?[]:[[ -.176,1.189-pull,-.441],[.157,1.409+pull,-.467]],pitch:.24,look:-.22});
 roller.rotation.z=haul*17;ropeEnd.position.y=-.26*haul;
 weight.position.y=5.991-cage.position.y;
 between(lineA,[.54,cage.position.y+2.58,0],[.54,6.74,0]);between(lineB,[-.54,weight.position.y,0],[-.54,6.74,0]);
 sprocket.rotation.z=-film*9.6;belt.position.y=(film*9%1)*.033;
 city.visible=n!==4;river.visible=n===5;sky.position.copy(cam.position);sky.visible=lit;
 sky.renderOrder=-5;
 for(let h of haze)h.visible=lit;
 for(let h of litbulbs)h.visible=lit&&mains;
 shell.visible=lit&&on>0;shell.material.opacity=.57*on*(1-.58*E(46,47));star.visible=lit&&show;star.material.opacity=.79*warm;
 for(let o of shadows)o.visible=lit;
 finish.visible=lit;finish.material.uniforms.f.value=Math.floor(t*24);finish.material.uniforms.fade.value=E(74.31,75);
 scene.background.set(lit?darkBlue:mode==='wire'?0x080f18:0x797d85);scene.fog.color.set(lit?0x354b87:mode==='wire'?0x0d1520:0x858993);scene.fog.density=lit?.041:.042;
 key.color.set(lit?0xb2ccff:0xffffff);key.intensity=lit?1.86:1.69;
 let focal=moving?old.f.position.clone().add(V(0,.95,0)):n===6||n===9||n===12?V(0,5,-5.9):n===1||n===3?V(0,1,0):proj.g.position.clone();
 let dist=moving?4:n===0||n===2||n===8||n===10||n===11||n===13?2.2:7.7;
 key.shadow.camera.zoom=6/dist;key.shadow.camera.updateProjectionMatrix();
 key.target.position.copy(focal);key.position.copy(focal).add(V(-6,10,-5));
 hemi.color.set(lit?0x859edf:0xffffff);hemi.groundColor.set(lit?0x443359:0x77736c);hemi.intensity=lit?.92:1.59;
 fill.color.set(lit?0x849ff7:0xffffff);fill.intensity=lit?.53:.73;
 filament.color.set(mains?0xfff7cd:0x48526a);pane.color.set(mains?0xffbf66:0x192945);farWindow.color.set(mains?0xfac177:0x5a7097);
 glass.color.set(on?0xfff5bc:0x9b8580);lens.color.set(active?0xffe8a5:0x375063);
 lampLight.position.copy(lamp.position);lampLight.position.y+=.048;lampLight.position.x+=.111;lampLight.intensity=lit?on*(moving?2.07:1.172):0;
 bounce.position.copy(proj.g.position).add(V(.53,.699,-.838));bounce.intensity=lit&&show?warm*2.28:0;
 houseLight.position.set(.42,3.22,1.68);houseLight.intensity=lit?power*23.4:0;
 if(n===1||n===3||n===9||n===12||n===6){bounce.position.set(0,mains?2.65:6.68,-4.554);bounce.intensity=lit?warm*8.3:0}
 spot.position.copy(lamp.position);spot.target.position.copy(lamp.position).add(n===4?V(.712+.32*sin(t*5),-.392,-1.21):V(.38*sin(4*t),-.56,-1.53));spot.intensity=lit&&moving?7.7:0;
 rays.visible=lit&&show;let af=V(0,proj.g.position.y+.264,3.45),ab=V(0,mains?2.72:6.66,mains?-5.81:-5.86);between(rays,af.toArray(),ab.toArray());rays.scale.x=rays.scale.z=1;beammat.uniforms.power.value=warm*.483;
 if(show)playPrint(Math.floor(film*12));
 screenMat.emissiveIntensity=power*1.42;sheetMat.emissiveIntensity=E(46.97,47.34)*warm*1.45;
 screenMat.color.set(mains?0x41342e:0xb9bfd0);sheetMat.color.set(t<46.97?0xe5e4da:0x42332b);
 dust.visible=lit;dust.position.set(moving?old.f.position.x:0,focal.y-2.45,moving?old.f.position.z:0);
 dustPoints.forEach(([x,y,z],i)=>{motes[3*i]=x+.127*sin(i+t);motes[3*i+1]=(y+t*.056)%6;motes[3*i+2]=z+.13*cos(i*4+t*.62)});
 dustGeo.attributes.position.needsUpdate=true;
};

function draw(time){
 t=min(75,max(0,+time||0));n=cut.findIndex(x=>x>t)-1;if(n<0)n=13;u=(t-cut[n])/(cut[n+1]-cut[n]);mains=t<7.82;
 let run=max(0,t-58.9),turn=run<1?run*run*.5:run-.5,spin=turn*5.25,film=min(7.82,t)+turn;
 let rise=E(10.55,12.53),liftY=3.89*E(25.21,31.43),slide=E(44.21,47.22),stow=E(16.31,19.6),spread=E(32.24,36.94),high=t>=43.5;
 let carry=n===4||n===5||n===7,py=high?5.4:0;stairs.visible=n===4;lift.visible=n===5;loft.visible=n===7;town.visible=!stairs.visible&&!lift.visible;balcony.visible=high||loft.visible;
 old.f.visible=n!==6;kid.f.visible=n<4||n>=10;crank.visible=n===0||n===1||n===10||n>=11;
 proj.g.visible=lamp.visible=n!==6;
 pulley.rotation.z=liftY/.534;cage.position.y=liftY;
 screen.scale.set(6.05,max(.002,3.37*(1-stow)),1);screen.position.y=4.39-screen.scale.y/2;batten.position.y=4.39-screen.scale.y;screen.visible=stow<1;
 cloth.visible=spread>0;cloth.scale.x=.24+spread*5.99;cloth.position.x=-3.115+cloth.scale.x/2;cloth.scale.y=3.45;
 clips.forEach((o,i)=>{o.visible=spread>0;o.position.x=cloth.position.x+cloth.scale.x*(i/5-.5)*.964});
 let attr=clothGeo.attributes.position;
 for(let i=0;i<attr.count;i++){let x=i%77/76,y=Math.floor(i/77)/38;attr.setY(i,.5-y-.026*sin(pi*x)+.011*sin(19*x+t*2)*y);attr.setZ(i,(.012+y*.052+.103*(1-spread))*sin(58*x+2.66*y+t)+.118*sin(10*x-2*t)*y+.094*y)}attr.needsUpdate=true;clothGeo.computeVertexNormals();
 curtains.forEach(({q,i,j})=>{let a=.38+.72*E(40.39-i*1.21,41.92-i*1.21);q.position.x=j*a;q.rotation.z=j*(.03*sin(t*2+i)+.173*a)});
 for(let h of aud){let q=h.phase,stand=E(14+q*4,16+q*4)*(1-E(46+q*4,49+q*4));h.f.rotation.y=(q>.5?1:-1)*E(9+q*6,11+q*7)*2.38*(1-E(32+q*8,35+q*9));h.pose({sit:1-stand,look:.128*sin(t*1.81+q*33),pitch:.18+.475*E(34+q*6,37+q*6)})}
 let camShot=(a,b,c,d,f)=>{
 let q=n===3?u**2.17:n===0?1-(1-u)**1.66:u;
 cam.position.set(...lerp(a,b,q));cam.lookAt(...lerp(c,d,q));cam.fov=f};
 let socket=[.284,1.306+py,4.023],touch=E(54.06,56.65);
 at(proj.g,0,1.055+py,4);at(lamp,.731,1.241,3.886);
 at(crank,...(high?[.284+.42*(1-touch),6.706+.122*(1-touch),4.023+.166*(1-touch)]:[.442,1.109,4.344]));
 arm.rotation.x=high?spin:0;
 proj.reels.forEach((r,i)=>r.rotation.z=film*(i?1.83:3.89));
 let man=old.f,girl=kid.f;
 if(!carry&&!high){
 at(man,.528,0,4.955-.239*rise,.32-.59*E(11.03,13.47));
 let reach=E(11.52,13.8),take=E(13.98,15.62);
 lamp.position.add(V(.229*take,.182*take,.493*take));
 let pack=E(18.69,20.49);
 proj.g.position.add(V(-.192*pack,.091*pack,.438*pack));proj.g.rotation.y=-.384*pack;
 old.pose({sit:1-rise,lean:.066+.068*sin(rise*pi),pitch:-.24+.4*E(7.8,9)-.49*reach,look:-.31*rise,hands:[local(man,lerp(lerp([.335,1.145,4.504],[.168,1.379,4.278],E(.42,2.02)),world(proj.g,[-.134,.98,0]),E(15.02,18.84))),local(man,lerp([.921,.914,4.586],world(lamp,[0,.229,0]),reach))]});
 let a=E(14.49,20.61);at(girl,.703-.655*sin(a*pi),.124*(1-E(13.68,15.1)),.624+2.77*a,-2.81*E(12.2,15)-.67*a);
 kid.pose({pitch:.31,walk:sin(a*pi),step:t*11,sit:1-E(13.68,15.1)});
 }else if(carry){
 let step=(t-cut[n])*pi*1.81,x=4.9*u;
 if(n===4)at(man,x,x*.15/.49,0,-pi/2);
 if(n===5)at(man,0,liftY,.189,pi+.256);
 if(n===7)at(man,0,5.4,10.94-5.78*u);
 let walking=n!==5,wave=walking?sin(step):sin(u*pi);
 old.pose({step,walk:walking?1:0,look:wave*.16,pitch:n===4?.06:n===5?.243:-.08+.36*E(41.4,43),hands:[[-.536,1.178,-.071],[.424,1.054,-.318+.127*wave]]});
 lamp.position.set(...world(man,[.424,.83,-.318+.127*wave]));lamp.rotation.set(.138*wave,0,0);
 proj.g.position.set(...world(man,[-.435,.192,-.071]));proj.g.rotation.y=man.rotation.y;
 }else if(high){
 let bend=E(44,46.71),watch=E(53,56),smile=E(59,62);
 at(man,-.364-.69*watch,5.4,4.832,-.32-.49*watch);
 lamp.position.set(...lerp([.193,7.044,4.82],[0,6.714,4.291],slide));
 old.pose({lean:.086+.046*bend,pitch:-.36+.475*E(47,49)-.281*watch+.33*E(62,65),look:-.31*watch+.74*E(62,65),smile,hands:[local(man,[-.53-.62*watch,6.5,4.286]),local(man,lerp(world(lamp,[0,.226,0]),[-.254-.32*watch,6.507,4.33],E(47.08,48.91)))]});
 at(girl,.638,5.867,4.649,.51);
 kid.pose({lean:.049+.018*cos(spin),pitch:-.31+.52*E(59.74,61.8),look:.101*sin(t*1.8),smile,hands:[local(girl,lerp([.62,6.44,4.54],[.195,6.857,4.203],E(53.85,55.68))),local(girl,world(arm,[.145,.154,0]))]})
 }
 switch(n){
 case 0:camShot([1.274,1.371,4.349],[1.12,1.809,4.432],[.445,1.217,4.373],[.123,1.767,4.081],30);break;
 case 1:camShot([3.31,4.357,8.328],[2.111,3.209,7.502],[0,1.812,-1.81],[0,1.989,-2.53],43);break;
 case 2:camShot([2.653,1.44,2.428],[2.081,1.688,2.422],[.453,1.163,4.447],[.529,1.424,4.447],33);break;
 case 3:camShot([-1.9,1.81,2.87],[-2.546,1.928,5.455],[0,2.607,-4.39],[.482,1.108,2.616],41);break;
 case 4:camShot([-.51,.38,2.339],[4.577,2.155,3.194],[0,.52,0],[4.89,2.431,0],39);break;
 case 5:camShot([.3,6.651,1.944],[3.293,5.31,6.345],[0,6.7-1.16*sin(u*pi),0],[0,4.761-1.16*sin(u*pi),0],40);break;
 case 6:camShot([-2.694,2.451,3.276],[1.166,3.17,2.113],[-.98,5.252,-6],[0,6.212,-6],44);break;
 case 7:camShot([.71,6.28,13.585],[-.87,7.14,7.004],[0,6.562,10.212],[0,6.816,3.116],47);break;
 case 8:camShot([1.499,7.29,5.699],[1.986,6.924,3.58],[.088,6.864,4.413],[.038,6.883,3.927],32);break;
 case 9:camShot([2.747,1.734,2.877],[.76,1.53,2.821],[0,5.156,-6],[0,5.075,-6],46);break;
 case 10:camShot([1.591,6.89,3.512],[1.15,6.796,3.446],[.433,6.822,4.093],[.311,6.782,4.051],31);break;
 case 11:camShot([1.788,6.896,2.032],[.813,7.111,1.215],[.205,6.91,4.445],[-.05,6.931,4.449],34);break;
 case 12:camShot([-.975,3.909,2.263],[.456,5.968,.988],[0,6.651,-6],[0,6.626,-6],32);break;
 case 13:camShot([1.999,7.589,4.395],[1.107,6.902,3.853],[.241,6.876,3.836],[.366,6.783,4.021],44);break;
 }
 cam.updateProjectionMatrix();update();
 scene.overrideMaterial=mode==='lit'?null:mode==='gray'?gray:wire;
 render.render(scene,cam);
 $('#bar').value=t;$('time').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0');$('aside').textContent=String(n+1).padStart(2,'0')+' / 14　'+titles[n]+'　'+(cut[n+1]-cut[n])+' s';
}
let playing=false,start=0,raf;
function pause(){cancelAnimationFrame(raf);playing=false;$('#play').textContent='▶ 播放';window.audioFilm?.stop()}
window.seekFilm=x=>{pause();draw(x)};
function tick(){let now=(performance.now()-start)/1000;draw(now);window.audioFilm?.sync(t);if(t>=75)pause();else raf=requestAnimationFrame(tick)}
function toggle(){if(playing)return pause();if(t>=75)t=0;window.audioFilm?.play(t);start=performance.now()-1000*t;playing=true;$('#play').textContent='Ⅱ 暂停';tick()}
window.playFilm=toggle;$('#bar').oninput=e=>window.seekFilm(+e.target.value);
$('#play').onclick=toggle;$('#mode').onchange=e=>{mode=e.target.value;draw(t)};
$('#full').onclick=()=>document.documentElement.requestFullscreen();
document.addEventListener('fullscreenchange',()=>{document.body.classList.toggle('clean',!!document.fullscreenElement||param.get('clean')==='1');resize()});
canvas.onclick=()=>{if(!param.has('clean'))toggle()};
window.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();window.seekFilm(t+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:1/24))}};
if(param.get('clean')==='1')document.body.classList.add('clean');
mode=['lit','gray','wire'].includes(param.get('mode'))?param.get('mode'):'lit';$('#mode').value=mode;
function resize(){let w=Math.round(min(2560,+param.get('w')||min(1920,canvas.clientWidth*devicePixelRatio)));render.setSize(w,Math.round(w*9/16),false);draw(t)}
extras();t=+param.get('t')||0;window.onresize=resize;resize();
})();
