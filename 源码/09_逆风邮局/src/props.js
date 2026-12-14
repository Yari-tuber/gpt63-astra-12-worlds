import {T,V,PI,tau,R,C,sin,cos,pow,abs,min,max,sqrt,clamp,mix,sm,rnd,pick,col,navy,teal,patina,bronze,copper,gold,red,ivory,lamp,group,anchor,align,point,mesh,box,cyl,rock,ring,line,chain,geo,batch,glow,shadow,ball,mail,place} from './core.js'
function brass(g,y,r,b=.039,c=gold){ring(g,c,0,y,0,r,b).rotation.x=PI/2}
function post(g,x,y,z,h){
 cyl(g,navy,x,y+h/2,z,.047,h,.036,10,1)
 for(let b of [.1,.91])cyl(g,gold,x,y+h*b,z,.066,.067)
 ball(g,gold,x,y+h,z,.078,.078,.078,1)
}
function lantern(g,x,y,z,r){
 cyl(g,lamp,x,y,z,r,.33,r,8,2)
 for(let a of [-1,1])cyl(g,navy,x,y+.18*a,z,r*1.31,.074)
 cyl(g,teal,x,y+.276,z,r*1.43,.12,.024)
 glow(g,0xffb72e,x,y,z,.98,.52)
}
function office(world){
 const o=anchor(world,-3.72,-.76,-.066)
 const h=group(o)
 cyl(h,navy,0,.095,0,1.55,.26,1.52,24)
 cyl(h,copper,0,.21,0,1.58,.093,1.58,24)
 cyl(h,ivory,0,1.08,0,1.21,1.73,1.21,24)
 for(let i=0;i<16;i++){
 let a=group(h);a.rotation.y=tau*i/16
 box(a,teal,0,1.01,1.193,.037,1.54,.044)
 if(i%4===0){
 box(a,navy,0,.825,1.19,.766,1.31,.134)
 ball(a,navy,0,1.456,1.185,.383,.38,.121)
 box(a,teal,0,.8,1.25,.65,1.23,.1)
 ball(a,lamp,0,1.343,1.299,.273,.273,.041,2)
 ring(a,gold,0,1.346,1.326,.28,.044)
 box(a,navy,0,1.344,1.35,.54,.041,.046);box(a,navy,0,1.344,1.35,.04,.54,.046)
 mail(a,0,.747,1.315,.394)
 }else if(i%2===0){
 ball(a,lamp,0,1.21,1.195,.24,.314,.046,2)
 ring(a,copper,0,1.21,1.237,.272,.036);box(a,bronze,0,1.2,1.248,.04,.56,.056)
 }
 }
 for(let [y,r,c] of [[.34,1.206,bronze],[.47,1.22,teal],[1.815,1.256,bronze],[1.93,1.49,gold]])brass(h,y,r,.064,c)
 cyl(h,teal,0,2.09,0,1.59,.29,1.18,32)
 cyl(h,0x16616a,0,2.39,0,1.19,.34,.78,32)
 cyl(h,patina,0,2.74,0,.81,.42,.34,32)
 for(let i=0;i<16;i++){let r=group(h);r.rotation.y=i*PI/8;chain(r,0x5dbcb0,[[0,1.95,1.58],[0,2.21,1.21],[0,2.56,.826],[0,2.97,.34]],.024)}
 brass(h,2.22,1.195,.04,navy)
 cyl(h,bronze,0,2.97,0,.382,.118)
 cyl(h,lamp,0,3.18,0,.24,.31,.24,10,2)
 cyl(h,teal,0,3.45,0,.38,.26,.047)
 post(h,0,3.5,0,.59)
 box(h,red,.278,3.895,0,.51,.245,.055)
 cyl(h,bronze,-.81,2.79,-.18,.161,1.18)
 cyl(h,copper,-.81,3.34,-.18,.212,.14)
 for(let a of [-1,1])lantern(h,a*.63,1.41,1.227,.077)
 // Hanging postal sign
 const q=group(h,1.31,1.45,.49)
 line(q,bronze,[-.29,.38,0],[.98,.38,0],.043)
 for(let a of [-1,1])line(q,navy,[.53+a*.24,.39,0],[.53+a*.24,.13,0],.017)
 box(q,gold,.53,0,0,.89,.51,.12);box(q,teal,.53,0,.065,.83,.45,.037)
 mail(q,.53,0,.106,.47)
 const m=anchor(world,-1.65,.46)
 cyl(m,navy,0,.374,0,.123,.78)
 cyl(m,red,0,.754,0,.223,.652,.223,16,1)
 ball(m,red,0,1.06,0,.233,.126,.233,1)
 brass(m,1.044,.236,.021);brass(m,.474,.218,.025)
 box(m,navy,0,.932,.209,.236,.069,.05)
 mail(m,0,.716,.225,.233)
 batch(h);batch(m)
 const puffs=Array.from({length:9},()=>ball(o,new T.MeshBasicMaterial({transparent:true,color:0xffebd5,depthWrite:false}),0,0,0,1,1,1,2,9))
 return t=>puffs.forEach((p,i)=>{let a=(i/9+t*.25)%1;p.position.set(-.81+a*a*2,3.5+a*1.7,-.18);p.scale.setScalar(.11+.36*a);p.material.opacity=(1-a)*.52})
}
function sock(world,s,dir){
 let p=anchor(world,s,-.91),f=group(p),h=2.12
 post(f,0,0,0,h+.21)
 for(let j=0;j<5;j++)cyl(f,red,0,.23+j*.34,0,.055,.156)
 cyl(f,navy,0,.14,0,.162,.34,.093)
 for(let a of [-1,1])line(f,bronze,[0,h,0],[dir*.39,h+a*.22,0],.014)
 ring(f,gold,dir*.39,h,0,.229,.026).rotation.y=PI/2
 batch(f)
 let links=[],head=group(p,dir*.39,h,0)
 head.rotation.z=dir===1?-PI/2:PI/2
 for(let i=0;i<7;i++){
 let g=group(head,0,i?.199:0,0)
 cyl(g,i%2?0xfff7df:red,0,.10,0,.229-i*.021,.208,.208-i*.021,12)
 links.push(g);head=g
 }
 return t=>links.forEach((o,i)=>{o.rotation.z=dir*((i?0:-.145)+.094*sin(t*5.9-i*.69));o.rotation.x=.057*cos(t*4.1-i*.37)})
}
function windmill(world){
 const p=anchor(world,32.51,-1.69),g=group(p)
 cyl(g,navy,0,.11,0,1,.33)
 cyl(g,teal,0,1.56,0,.77,2.99,.38,12)
 for(let j=0;j<8;j++){
 let b=group(g);b.rotation.y=j*PI/4
 line(b,copper,[.77,.22,0],[.395,2.95,0],.045)
 box(b,lamp,.56,1.53,0,.065,.42,.107,2)
 }
 for(let [y,r] of [[.32,.79],[1.02,.714],[2.49,.51],[2.81,.68]])brass(g,y,r,.067)
 cyl(g,navy,0,3.19,0,.649,.81)
 cyl(g,copper,0,3.78,0,.72,.52,.092)
 post(g,0,3.99,0,.55)
 const wheel=group(p,0,3.26,.813),w=group(wheel)
 ring(w,gold,0,0,0,1.366,.037)
 for(let j=0;j<8;j++){
 const a=group(w);a.rotation.z=j*PI/4
 box(a,copper,0,1.03,0,.071,2.17,.09)
 box(a,j%2?ivory:patina,-.165,1.42,.01,.35,1.11,.068).rotation.y=.33
 box(a,red,-.168,1.856,.029,.369,.108,.074).rotation.y=.33
 }
 ball(w,copper,0,0,.046,.343,.343,.24,1);ring(w,gold,0,0,.18,.26,.05)
 ball(w,lamp,0,0,.257,.142,.142,.12,2)
 const stand=anchor(world,33.38,-.57),handle=group(stand,0,.648,0)
 cyl(stand,navy,0,.322,0,.248,.641,.174);brass(stand,.604,.208)
 cyl(handle,gold,0,.26,0,.051,.52);ball(handle,red,0,.57,0,.134,.134,.134,1)
 glow(handle,0xff8121,0,.57,0,.69)
 batch(w);batch(g)
 return state=>{wheel.rotation.z=-state.t*.81-sm(.2,2.5,state.turn)*PI;handle.rotation.z=.73-1.46*sm(0,.55,state.turn)}
}
function beacon(p,height,r,c){
 const body=new T.CylinderGeometry(r*2.4,r,height,24,1,true)
 const m=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:{tint:{value:col(c)}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,(.16+.28*pow(abs(cos(v.x*37.7)),18.))*(1.-v.y));}`})
 let o=mesh(p,body,m,0,height*.5,0);o.castShadow=false
 for(let i=0;i<5;i++)glow(p,c,0,i*height*.157,0,3+i,.57-i*.09)
}
function lighthouse(world){
 let p=anchor(world,59.32,-.93,-.12),g=group(p)
 cyl(g,navy,0,.265,0,1.42,.62,1.29)
 for(let i=0;i<5;i++)cyl(g,i%2?red:ivory,0,.88+i*.753,0,1.084-.088*i,.765,.996-i*.088,24)
 for(let y of [.56,4.22,4.51])brass(g,y,1.111,.103,teal)
 cyl(g,navy,0,4.35,0,1.175,.32)
 cyl(g,teal,0,5.81,0,1.142,.71,.08,24)
 const glass=cyl(p,0xffda88,0,5.01,0,.673,1.04,.673,16,2)
 for(let i=0;i<12;i++){
 let q=group(g);q.rotation.y=i*tau/12
 box(q,bronze,0,5,.727,.061,1.1,.061)
 post(q,0,4.45,1.047,.488)}
 brass(g,4.887,1.06);brass(g,5.478,.973,.081)
 post(g,0,6.07,0,.618)
 for(let i=0;i<3;i++){let z=1.07-.1*i;ball(g,lamp,0,1.25+i*1.08,z,.157,.213,.052,2);ring(g,bronze,0,1.25+i*1.08,z,.189,.031)}
 let glow1=glow(p,0xffb32f,0,5.04,.65,3)
 const ray=group(p,0,5,0);beacon(ray,14,.512,0xffcf66)
 const home=anchor(world,-.03,0),beam=group(home);beacon(beam,22,.463,0xffc74d)
 const reply=group(home);mail(reply,0,0,0,1.56,true)
 const sparks=Array.from({length:25},(_,i)=>{
 const o=ball(home,i%3?0xffeda0:0xffffff,0,0,0,.046,.106,.046,2,6)
 glow(o,0xffbb52,0,0,0,8,.72)
 return o
 })
 batch(g)
 return state=>{
 let t=state.win,a=sm(1.13,1.9,t),b=sm(10.45,11.34,t)
 glass.material= a>.4?glassHot:glassLow
 glow1.material.opacity=.26+a*.66
 ray.visible=a>.001;ray.scale.set(.77,a,.77)
 beam.visible=reply.visible=b>.001;beam.scale.set(1,b,1)
 for(let [i,o] of sparks.entries()){
 let u=((t+3.1)*.24+i*.233)%1,v=i*8.13+u*2.81,r=.51+u*(1.4+i%4*.32)
 o.visible=b>.001;o.position.set(r*cos(v),u*9,.55+r*sin(v))
 o.scale.set(.071,.157,.071).multiplyScalar(sin(PI*u)*b)
 }
 reply.position.y=3.16*b+.18*sin(state.t*2)
 reply.scale.setScalar(b*1.53);reply.rotation.y=sin(state.t*2)*.3
 }
}
const glassLow=new T.MeshBasicMaterial({color:0xffb36b}),glassHot=new T.MeshBasicMaterial({color:0xfffbbb})
export function props(world){
 const animate=[windmill(world),lighthouse(world)],time=[office(world),sock(world,3.31,1),sock(world,17.78,-1)]
 const path=group(world)
 for(let s of [5.48,11.74,20.44,30.39,35.65,49.5,53.4,56.3]){
 let a=anchor(path,s,-.89)
 post(a,0,0,0,1.04)
 if(s===5.48||s===20.44||s===53.4){
 box(a,teal,0,.8,0,.97,.36,.074)
 chain(a,ivory,[[.108,.923,.059],[.282,.8,.059],[.106,.683,.059]],.032,2)
 line(a,ivory,[-.254,.8,.059],[.222,.8,.059],.033,2)
 }else lantern(a,0,1.136,0,.116)
 }
 for(let s of [7,8.5,10,11.5]){
 let g=anchor(path,s,-.42,.007)
 for(let a of [-1,1])line(g,0xe89938,[-.162,0,a*.123],[.035,0,0],.035)
 }
 for(let [start,end] of [[-7,-4.5],[2.14,5.44],[14.42,17.71],[18.17,21.31],[52.4,55.3]]){
 let h=1.37,z=-1.81,q=[]
 for(let i of [start,end])post(anchor(path,i,z),0,0,0,h+.14)
 for(let i=0;i<=12;i++){
 let s=mix(start,end,i/12),y=h-.38*sin(PI*i/12)
 q.push(point(s,z,y).toArray())
 if(i%2&&i<12){let a=anchor(path,s,z,y);cyl(a,pick([red,ivory,gold,patina]),0,-.115,0,.003,.23,.123,3).rotation.y=PI/2}
 }
 chain(path,navy,q,.012)
 }
 batch(path)
 return state=>{for(let f of time)f(state.t);for(let f of animate)f(state)}
}
