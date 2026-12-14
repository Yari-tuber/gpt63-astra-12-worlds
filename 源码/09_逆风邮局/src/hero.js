import {T,V,PI,tau,R,C,sin,cos,pow,abs,min,max,sqrt,clamp,mix,sm,rnd,pick,col,navy,teal,patina,bronze,copper,gold,red,ivory,lamp,group,anchor,align,point,mesh,box,cyl,rock,ring,line,chain,geo,batch,glow,shadow,ball,mail,place} from './core.js'
import {wind} from './logic.js'
function sail(p){
 const base=group(p,-.56,.94,-.055),fabric=group(base),list=[]
 line(base,bronze,[0,0,0],[-.42,2.006,0],.038,1)
 ball(base,gold,-.42,2.006,0,.078)
 const at=(u,v,w,t)=>[-.42*v-(1.74-1.39*v)*u+.26*w*sin(PI*u)*sin(PI*v)+.09*sin(t*6-v*5)*u,.073+1.86*v+.089*u+.07*u*sin(v*PI),.07+.38*w*sin(PI*u)+.094*u*cos(t*4+v*6)]
 for(let j=0;j<12;j++){
 let idx=[]
 for(let i=0;i<12;i++)idx.push(i,i+13,i+1,i+1,i+13,i+14)
 let g=geo(new Array(78).fill(0),null,idx),m=new T.MeshStandardMaterial({color:[0,2,10,11].includes(j)?red:ivory,side:T.DoubleSide})
 let o=mesh(fabric,g,m);o.frustumCulled=false;list.push(g)
 }
 let badge=group(base);mail(badge,0,0,0,.407);ring(badge,red,0,0,-.011,.264,.032)
 return (f,w,t)=>{base.visible=f>.026;base.scale.set(f,f,f)
 if(!base.visible)return
 list.forEach((g,j)=>{
 let pos=g.attributes.position
 for(let i=0;i<26;i++)pos.setXYZ(i,...at((i%13)/12,(j+Math.floor(i/13))/12,w,t))
 pos.needsUpdate=true;g.computeVertexNormals()})
 badge.position.set(...at(.5,.48,w,t));badge.position.z+=.09
 base.rotation.z=.31-w*.104
 }
}
export function hero(world){
 const root=anchor(world,0),actor=group(root),upper=group(actor),body=group(upper),head=group(upper,0,1.252,0),visor=group(head)
 const sh=shadow(root,0,.019,0,1.37,.744)
 const dark=0x102533,brass=0xf79b49
 cyl(body,teal,0,.671,0,.251,.502,.311,12,1)
 for(let y of [.48,.78])cyl(body,gold,0,y,0,.292,.062,.31,16,1)
 box(body,bronze,-.368,.738,0,.329,.61,.609,1)
 for(let y of [.493,.981])box(body,gold,-.368,y,0,.371,.076,.65,1)
 for(let z of [-1,1])ball(body,copper,0,.775,.28*z,.152,.135,.139,1)
 let letter=mail(upper,-.397,.763,.338,.376,true);letter.rotation.z=.116
 // Copper helmet and inset glass face
 ball(visor,copper,0,.023,0,.478,.467,.476,1,32)
 ball(visor,brass,.277,.006,0,.281,.337,.428,1,28)
 ball(visor,dark,.303,.001,0,.279,.289,.399,1,28)
 for(let z of [-1,1]){
 for(let [r,c,f] of [[.182,bronze,.439],[.146,gold,.485],[.103,teal,.516],[.044,gold,.535]])
 cyl(visor,c,-.059,.008,z*f,r,.065,r,20,1).rotation.x=PI/2
 for(let x of [-.21,.101])ball(visor,gold,x,-.142,z*.404,.026,.026,.026,1)
 }
 let eyes=[]
 for(let z of [-.168,.168]){
 let e=ball(head,0xfff491,.554,.014,z,.044,.102,.046,2)
 glow(head,0xffca46,.578,.013,z,.236,.57);eyes.push(e)
 }
 const cap=group(visor,0,.349,0);cap.rotation.z=.054
 cyl(cap,navy,0,0,0,.474,.124,.518,32,1)
 cyl(cap,gold,0,.069,0,.527,.038,.527,32,1)
 ball(cap,teal,-.052,.124,0,.563,.152,.545,1,28)
 ball(cap,navy,.291,-.034,0,.418,.042,.428,1)
 ball(cap,gold,.49,.123,0,.046,.122,.12,1)
 box(cap,red,.532,.123,0,.021,.082,.134)
 line(cap,bronze,[-.292,.216,0],[-.389,.488,0],.023)
 ball(cap,lamp,-.389,.49,0,.061,.061,.061,2)
 glow(cap,0xffb724,-.389,.49,0,.27)
 cyl(body,red,0,.946,0,.358,.151,.369,24)
 ball(body,red,-.26,.963,.23,.132,.12,.13)
 batch(body);batch(visor)
 let scarf=[],p=group(upper,-.235,.96,.214)
 for(let i=0;i<10;i++){p=group(p,i?-.096:0,0,0);box(p,i===8?gold:red,-.05,0,0,.113,.134,.039);scarf.push(p)}
 let legs=[],arms=[]
 for(let z of [-1,1]){
 let arm=group(upper,0,.795,z*.329),link=group(arm)
 cyl(link,gold,0,-.156,0,.06,.251,.069,12,1)
 ball(link,navy,0,-.242,0,.084)
 cyl(link,copper,.041,-.318,0,.106,.192,.089,16,1).rotation.z=.35
 ball(link,navy,.09,-.42,0,.109,.113,.103,1)
 batch(link);arms.push(arm)
 let leg=group(actor,0,0,z*.167),boot=group(leg)
 cyl(boot,bronze,0,.293,0,.077,.343,.068,12,1)
 ball(boot,gold,0,.282,0,.092,.092,.092,1)
 ball(boot,navy,.04,.099,0,.185,.096,.118,1)
 ball(boot,copper,.089,.133,0,.148,.091,.108,1)
 box(boot,dark,.044,.035,0,.303,.055,.206)
 batch(boot);legs.push(leg)
 }
 const fly=mail(world,0,0,0,.63,true),spread=sail(upper)
 return g=>{
 let {t,s,d,v,walk,act,fall,face,win}=g,w=g.flow
 align(root,s+min(1.96,fall*3.2),d,-min(3.4,fall*fall*5))
 actor.rotation.y=-.65+(face<0?-2.13:0)+.13*sin(t*2.1)*(1-act)
 actor.rotation.z=-fall*3.4
 sh.visible=!fall;actor.visible=fall<1.05
 upper.position.y=.041*abs(sin(walk))*act+.017*sin(t*3)
 upper.rotation.z=-.03*v+.066*g.sail*w
 head.rotation.y=.144*sin(t*1.62)*(1-act)-.16
 head.rotation.z=.032*sin(t*2)+.21*sm(0,.72,win)
 for(let e of eyes)e.scale.y=.102*(.08+.92*sm(.015,.095,abs(t%3.56-2.68)))
 for(let i=0;i<2;i++){
 let a=walk+PI*i,x=sin(a)*.229*act
 legs[i].position.set(x,max(0,cos(a))*.156*act-x*x/(2*R),(i-.5)*.337)
 legs[i].rotation.z=-x/R
 arms[i].rotation.z=-sin(a)*.68*act+.15+g.sail*.62
 }
 scarf.forEach((q,i)=>{q.rotation.z=(i?0:(-.19-.53*w*face))+.21*sin(i*.92-t*6.7);q.rotation.y=(i?0:.546)+.059*sin(t*6.2-i)})
 spread(g.sail,w*face,t)
 letter.visible=!win;fly.visible=win>0&&win<1.61
 if(fly.visible){
 let a=sm(0,1.62,win)
 align(fly,mix(s-.31,59.32,a),mix(.36,-.12,a),.82+a*4.24+.63*sin(a*PI));fly.rotateZ(a*tau)
 }
 }
}
