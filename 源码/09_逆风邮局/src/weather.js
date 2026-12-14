import {T,V,PI,R,C,sin,cos,sm,abs,rnd,group,align,point,mesh,geo,col,glow} from './core.js'
import {wind} from './logic.js'
export function weather(scene){
 let groupFx=group(scene),N=82,idx=[],pos=new Float32Array(N*3*2*9),colors=[]
 const seeds=[]
 for(let i=0;i<N;i++){
 seeds.push([rnd(),rnd(.17,3.53),rnd(-2.39,1.67),rnd(.32,1.21)])
 const c=col(i%3?0xffffef:0xffd88a)
 for(let j=0;j<9;j++){
 let a=i*18+j*2
 colors.push(c.r,c.g,c.b,c.r,c.g,c.b)
 if(j<8)idx.push(a,a+1,a+2,a+1,a+2,a+3)
 }}
 let material=new T.MeshBasicMaterial({transparent:true,opacity:.61,vertexColors:true,side:T.DoubleSide,depthWrite:false})
 let streak=mesh(groupFx,geo(pos,colors,idx),material)
 streak.frustumCulled=false;streak.castShadow=false;streak.receiveShadow=false
 const motes=Array.from({length:28},(_,i)=>glow(groupFx,i%2?0xffdb53:0xabfafa,0,0,0,rnd(.063,.167),.82))
 return (g,focus,pull)=>{
 let {s,t}=g,w=g.flow,dir=Math.sign(w),strength=abs(w)
 const P=streak.geometry.attributes.position
 for(let i=0;i<N;i++){
 let [phase,h,z,speed]=seeds[i],a=(g.gust*.295*speed+phase+1000)%1
 let length=(i%6?.085:1.82)*speed*strength
 let x=(a-.5)*20
 for(let j=0;j<=8;j++){
 let v=j/8,b=x+length*(v-.5)*dir,r=(i%6?.017:.011)*sin(PI*v)*sm(0,.19,a)*sm(1,.83,a)
 let y=h+.21*sin(b*.8+phase*28+t)+.07*cos(b*1.5-t)
 let q=point(b,z,y)
 P.setXYZ(i*18+j*2,q.x,q.y-r,q.z);P.setXYZ(i*18+j*2+1,q.x,q.y+r,q.z)
 }}
 P.needsUpdate=true
 groupFx.visible=pull<.9
 material.opacity=(.46+.17*strength)*(1-pull)
 for(let [i,o] of motes.entries()){
 let [phase,h,z,speed]=seeds[i],x=((phase+t*.049*speed)%1-.5)*14
 o.position.copy(point(x,z,h+.34*sin(t+phase*58)))
 o.material.opacity=(.49+.44*sin(phase*45+t*3.1))*(1-pull)
 }
 }
}
