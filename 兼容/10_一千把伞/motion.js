// Metres, seconds. The audience leaves towards negative Z.
(function(root){
'use strict'
const SEED=0x41c7a92d, N=1000, rate=24, frames=25*rate;
const {sin,cos,abs,min,max,exp,floor,PI,hypot}=Math;
const clamp=(v,l=0,h=1)=>min(h,max(l,v)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const rand=rng(SEED);
// Shape is used once to distribute fabric colours. There is no bird drawing pass.
const wing=[[0,-8.1],[1.1,-7.6],[1.85,-5.6],[4.8,-5.2],[9,-7.5],[13,-8.1],[20,-8.9],[26.8,-12.45],[24.9,-8.3],[21,-5.5],[24.5,-6.45],[21,-3.5],[17,-2.1],[20.7,-2.3],[17.5,-.3],[13.6,.35],[16,1.1],[12.3,2.3],[8,1.65],[5,1.45],[2.3,2.7],[1.6,5.2],[5.7,12.9],[2.1,10.1],[0,7.9]];
function inside(x,z,path){
 let r=false; for(let i=0,j=path.length-1;i<path.length;j=i++){
 let [u,v]=path[i],[a,b]=path[j]; if((v>z)!=(b>z)&&x<(a-u)*(z-v)/(b-v)+u)r=!r}
 return r
}
const head=[[-1.7,-6.2],[-1.55,-8.55],[-.5,-9.8],[1,-9.7],[1.85,-9.15],[4.1,-8.4],[1.6,-7.92],[1.4,-5.1]];
const agents=[];
for(let row=0;row<23;row++){
 let count=row%2?44:43;
 for(let i=0;i<count;i++){
 let x=(i-(count-1)*.5)*1.27,z=(row-11)*1.106;
 let warm=inside(abs(x),z,wing)||inside(x,z,head);
 let id=agents.length,hero=row==22&&i==17;
 let a={id,x,z,row,warm:warm||hero,hero,phase:rand()*PI*2,freq:rand()*1.45+4.8,off:rand(),off2:rand(),height:.91+rand()*.15,radius:.641+rand()*.095,
 open:hero?-2:(rand()<.37?-2:rand()*8.75+0.52),speed:.44+rand()*.83,hue:rand(),shade:rand(),
 street:clamp(floor(x/9.23+3),0,5),aisle:Math.round(x/11.25)};
 if(id===975)a.open=3.85;
 if(hero)Object.assign(a,{height:1.035,radius:.795});
 agents.push(a)
 }}
const hero=agents.find(a=>a.hero).id;
function ground(z){return .155*clamp(floor((z-16.9)/.60)+1,0,54)}
function feet(z){let q=clamp((z-16.9)/.60+.5,0,54);return .155*(floor(q)+smooth((q%1-.22)/.56))}
function along(t){return 1.78*(12.5-t)-.66*max(0,t-14)*smooth((t-14)/9)}
function street(k,z){return (k-2.5)*(10.55+max(0,-z-15)*.125)}
function target(a,t,out){
 const {x,z,phase,off,off2}=a;
 let b=along(t)+z, sail=smooth((t-8)/3)*(1-smooth((t-14.5)/3.8));
 let flap=sin((t-12)*1.33)*1.04*(x/27)**2;
 let zz=b+.22*sin(x*.51+z*.34+t*.63)+.15*sin(phase+t*.85)+(.38*(off2-.5))+
 sail*(flap+.055*x)+(.65*sin(x*.56+phase+t*.58)+.34*cos(x*.31+t*.8))*(1-sail);
 let split=smooth((zz-9)/6), aisle=a.aisle*11.25, delta=x-aisle;
 let xx=x+.23*sin(z*.48+t*.85+x*.32)+.2*sin(t*.78+phase)+.28*(off-.5)+sail*.48*sin(t-12);
 xx+=split*(-.249*delta+.389*sin(.34*zz+aisle*.5)*smooth((zz-17)/5));
 let dispersion=smooth((t-14.45-.065*z-off*.83)/5.3);
 // Leading ranks flow through the six mouths first.
 let enter=max(dispersion,smooth((-zz-6)/9));
 if(t>11.9&&enter>0){
 let lane=x-(a.street-2.5)*9.23;
 let dest=street(a.street,zz)+lane*.66+.31*sin(phase+t*.75)+.31*sin(.46*zz+a.street);
 let k=smooth((t-11.9)/2.15)*enter;
 xx+=(dest-xx)*k;
 zz+=dispersion*(1.55*sin(a.street*8.2)+.77*cos(x*1.2+z*.22)+.72*sin(phase+t*.8)-.11*z+smooth((t-15.5)/7)*3.05*sin(phase*3.3));
 if(t>16)zz=min(zz,-16.6-a.off*1.4+(25-t)*3.25);
 xx+=(street(a.street,zz)-street(a.street,b))*k;
 }
 zz+=(1-dispersion)*smooth((abs(z)-8)/4)*(.74*sin(x*.36+z*.24)+.45*sin(x*.97+z*.45))*(a.hero?0:1);
 if(a.hero)zz+=2.32*(1-smooth(t/6.6));
 out[0]=xx;out[1]=zz;
}
const stride=N*2,diam=.856;
function generate(obstacle=null,base=null,history=base){
 const path=new Float32Array((frames+1)*stride);
 let start=obstacle?Math.ceil(obstacle.t*rate):0;
 if(base)path.set(history.subarray(0,(start+1)*stride));
 const grid=new Int32Array(128*128),links=new Int32Array(N),side=new Int8Array(N);
 const goal=new Float64Array(2);
 for(let f=obstacle?start+1:0;f<=frames;f++){
 const ofs=f*stride,prev=ofs-stride,t=f/rate;
 for(let i=0;i<N;i++){
 const a=agents[i],p=ofs+i*2,l=p-stride;
 if(base){goal[0]=base[p];goal[1]=base[p+1]}else target(a,t,goal);
 let x=goal[0],z=goal[1];
 if(obstacle){
 let ox=obstacle.x,oz=obstacle.z,R=obstacle.r+.6;
 let px=path[l],pz=path[l+1],dx=px-ox,dz=pz-oz,d=hypot(dx,dz),ahead=dz>0;
 let vx=x-base[l],vz=z-base[l+1];
 if(!side[i]&&dz>-R&&dz<R+5&&abs(dx)<R+1)side[i]=dx<0?-1:1;
 let s=side[i]||1;
 let avoid=smooth((R+5-dz)/4.6)*smooth((dz+R+1.4)/(R+1.4))*smooth((R+1.05-abs(dx))/1.2);
 if(obstacle.remove)avoid=0;
 let pull=1-exp(-1.83/rate);
 vx+=(base[l]-px)*pull*(1-avoid); vz+=(base[l+1]-pz)*pull;
 if(avoid>0){
 let edge=R+.18+.37*a.off;
 let steer=s*max(0,edge-s*dx)/max(.64,(dz-.18)*.45);
 vx+=(steer/rate-vx)*avoid;
 vz*=1-.26*avoid;
 }
 if(!obstacle.remove&&d<R+.15&&d>.001){
 let dot=(vx*dx+vz*dz)/d, correction=max(0,min(.112,(R+.15-d)*.94)-dot);
 vx+=correction*dx/d;vz+=correction*dz/d;
 }
 let k=min(1,.16/(hypot(vx,vz)||1));x=px+vx*k;z=pz+vz*k;
 }else if(f){
 let dx=x-path[l],dz=z-path[l+1];
 let k=min(1,.143/(hypot(dx,dz)||1)); x=path[l]+dx*k;z=path[l+1]+dz*k;
 }
 path[p]=x;path[p+1]=z;
 }
 // Project close neighbours apart with a spatial hash, preserving identities.
 for(let pass=0;pass<2;pass++){
 grid.fill(-1)
 for(let i=0;i<N;i++){
 let p=ofs+2*i,x=path[p],z=path[p+1],cell=floor(x)+64+(floor(z)+64)*128;
 for(let q=cell-128;q<=cell+128;q+=128)for(let v=q-1;v<=q+1;v++){
 for(let j=grid[v];j>=0;j=links[j]){
 let u=ofs+2*j,dx=x-path[u],dz=z-path[u+1],r2=dx*dx+dz*dz;
 if(r2<diam*diam&&r2>0){
 if(base&&x===base[p]&&z===base[p+1]&&path[u]===base[u]&&path[u+1]===base[u+1])continue;
 let r=Math.sqrt(r2),k=.47*(diam-r)/r; dx*=k;dz*=k;
 x+=dx;z+=dz;path[u]-=dx;path[u+1]-=dz;
 }}}
 links[i]=grid[cell];grid[cell]=i;path[p]=x;path[p+1]=z;
 }}
 for(let p=ofs;p<ofs+stride;p+=2){
 let a=agents[(p-ofs)/2],z=path[p+1];
 if(z>13.4){
 let c=a.aisle*11.25,w=4.42+1.6*smooth((14.7-z)/1.3);
 path[p]=clamp(path[p],c-w,c+w)
 }
 if(z< -12.5){
 let c=street(a.street,z),w=3.35+3.25*smooth((z+15)/2.5);
 path[p]=clamp(path[p],c-w,c+w)
 }
 if(!f)continue;
 let l=p-stride,dx=path[p]-path[l],dz=path[p+1]-path[l+1],r=dx*dx+dz*dz;
 if(r>.16**2){let k=.16/Math.sqrt(r);path[p]=path[l]+dx*k;path[p+1]=path[l+1]+dz*k}
 }
 }
 return path
}
function sample(path,t,i,axis=0){
 const u=clamp(t*rate,0,frames),f=min(frames-1,floor(u)),p=f*stride+i*2+axis;
 return path[p]+(path[p+stride]-path[p])*(u-f)
}
const api={SEED,N,rate,frames,stride,agents,hero,ground,feet,along,street,generate,sample,smooth,clamp,rng};
if(typeof module!='undefined')module.exports=api;else root.Motion=api;
})(globalThis)
