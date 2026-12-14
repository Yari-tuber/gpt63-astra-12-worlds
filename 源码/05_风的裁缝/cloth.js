"use strict";
const W=89,H=73,N=W*H,DX=14.7/(W-1),DY=11.2/(H-1),Y0=11.55,R=.305,dt=1/60;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,s)=>a+(b-a)*s;
function smooth(a,b,x){const s=clamp((x-a)/(b-a));return s*s*(3-2*s)}
function bell(a,b,c,d,t){return smooth(a,b,t)*(1-smooth(c,d,t))}
function pleat(u){return .207*Math.sin(u*16*Math.PI)+.061*Math.sin(u*30*Math.PI+.6)+.046*Math.cos(u*8*Math.PI)}
class Drape{
 constructor(){
  this.p=new Float32Array(N*3);this.old=this.p.slice();this.pin=null;
  this.bars=[8.12,-.72,4.65,-.88];this.t=0;this.wind=1;
  const edges=[];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   let k=j*W+i,u=i/(W-1),v=j/(H-1);
   this.p.set([(u-.5)*12.35,Y0-j*DY,pleat(u)+v*(.29+.22*Math.cos(u*11))],k*3);
   if(i)edges.push(3*k,3*(k-1),DX,.96);
   if(j)edges.push(3*k,3*(k-W),DY,.998);
   if(j&&i)edges.push(3*k,3*(k-W-1),Math.hypot(DX,DY),.37);
   if(j&&i<W-1)edges.push(3*k,3*(k-W+1),Math.hypot(DX,DY),.37);
   if(i>1)edges.push(3*k,3*(k-2),2*DX,.084);
   if(j>1)edges.push(3*k,3*(k-W*2),2*DY,.28);
  }
  this.links=new Float32Array(edges);this.old.set(this.p);
 }
 state(){return [this.p.slice(),this.old.slice(),this.bars.slice(),this.t,this.wind,this.pin?{...this.pin}:null]}
 load(s){this.p.set(s[0]);this.old.set(s[1]);this.bars=s[2].slice();this.t=s[3];this.wind=s[4];this.pin=s[5]?{...s[5]}:null}
 step(film=false){
  let t=this.t+=dt,b=this.bars,p=this.p,o=this.old;
  let gust=film?smooth(15.7,18.7,t):0;
  if(film){
   b[1]=-.72+1.91*bell(7.1,10.2,12.1,15,t);
   b[0]=8.12-.81*bell(8,11,13,15.8,t);
   b[2]=4.65+1.14*bell(9,12.6,13.7,16,t);
   b[3]=-.88+1.65*bell(10.4,13.3,13.8,16.2,t);
   this.wind=1-2*smooth(7.3,9.7,t)+2*smooth(13.7,15.6,t);
   const k=3*(46*W+67),s=bell(9.85,11.48,11.48,12.38,t),a=smooth(11.46,12.38,t);
   if(t>9.85&&t<12.38){
    if(!this.pin)this.pin={k,start:Array.from(p.slice(k,k+3))};
    let [x,y,z]=this.pin.start;this.pin.pos=[x-1.64*s+1.52*a,y+2.2*s+.35*a,z+3.07*s+1.34*a]
   }else this.pin=null;
  }
  const pin=this.pin;
  for(let j=1,k=3*W;j<H;j++){
   const v=j/(H-1),v2=v*v,wa=Math.sin(t*2.1-v*5);
   for(let i=0;i<W;i++,k+=3){
    const u=i/(W-1),q=Math.sin(9*u-2.7*t+4*v),r=Math.cos(17*u-3*t-6*v);
    let wind=this.wind*(1.1+1.2*wa+1.6*q+.78*r);
    let lift=gust*(.73+.2*q+.125*r);
    let ax=.65*q+.24*wa+gust*2.9*r+2.6*((u-.5)*12.35-p[k]),ay=-12+lift*v2*8,az=wind+lift*(4+v*14);
    let x=p[k],y=p[k+1],z=p[k+2],vx=x-o[k],vy=y-o[k+1],vz=z-o[k+2];
    o[k]=x;o[k+1]=y;o[k+2]=z;
    p[k]=x+.983*vx+ax/3600;p[k+1]=y+.986*vy+ay/3600;p[k+2]=z+.982*vz+az/3600;
   }
  }
  const E=this.links;
  for(let iter=0;iter<5;iter++){
   let dir=iter%2?-4:4;
   for(let e=dir<0?E.length-4:0;e>=0&&e<E.length;e+=dir){
    const i=E[e]|0,j=E[e+1]|0;
    let dx=p[i]-p[j],dy=p[i+1]-p[j+1],dz=p[i+2]-p[j+2];
    const f=(1-E[e+2]/Math.sqrt(dx*dx+dy*dy+dz*dz+1.e-12))*E[e+3]*(j<3*W?1:.5);
    dx*=f;dy*=f;dz*=f;
    p[i]-=dx;p[i+1]-=dy;p[i+2]-=dz;
    if(j>=3*W){p[j]+=dx;p[j+1]+=dy;p[j+2]+=dz}
   }
   if(pin){
    const c=pin.k,X=c/3%W,Y=Math.floor(c/3/W);
    // A compliant pad distributes the pull. Relax a local neighbourhood
    // before the final cylinder projection to limit strain at its boundary.
    if(iter<4)for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
     if(Y+y<1||Y+y>=H||X+x<0||X+x>=W)continue;
     let k=c+3*(y*W+x),w=.37*Math.exp(-.31*(x*x+y*y));
     p[k]+=w*(pin.pos[0]+x*DX*.79-p[k]);p[k+1]+=w*(pin.pos[1]-y*DY*.81-p[k+1]);p[k+2]+=w*(pin.pos[2]-p[k+2])
    }
    for(let n=0;n<(iter===4?16:4);n++)
     for(let y=Math.max(1,Y-12-n);y<=Math.min(H-1,Y+12+n);y++)
      for(let x=Math.max(0,X-12-n);x<=Math.min(W-1,X+12+n);x++){
       let k=(x+y*W)*3;
       for(let edge=0;edge<2;edge++){
        if(!edge&&!x)continue;
        let j=k-(edge?W*3:3),l=(edge?DY:DX)*1.045;
        let dx=p[k]-p[j],dy=p[k+1]-p[j+1],dz=p[k+2]-p[j+2],d2=dx*dx+dy*dy+dz*dz;
        if(d2<=l*l)continue;
        const f=(1-l/Math.sqrt(d2))*(j<3*W?1:.5);
        dx*=f;dy*=f;dz*=f;
        p[k]-=dx;p[k+1]-=dy;p[k+2]-=dz;
        if(j>=3*W){p[j]+=dx;p[j+1]+=dy;p[j+2]+=dz}
       }
      }
   }
   for(let i=3*W;i<p.length;i+=3){
    const h=i%(3*W),maxL=((i/(3*W))|0)*DY*1.012,dx=p[i]-p[h],dy=p[i+1]-Y0,dz=p[i+2]-p[h+2],d2=dx*dx+dy*dy+dz*dz; if(d2>maxL*maxL){let s=maxL/Math.sqrt(d2); p[i]=p[h]+dx*s;p[i+1]=Y0+dy*s;p[i+2]=p[h+2]+dz*s} if(p[i+1]<.038)p[i+1]=.038;
    for(let j=0;j<4;j+=2){
     let y=p[i+1]-b[j];if(y<-.34||y>.34)continue;
     let z=p[i+2]-b[j+1],d=y*y+z*z;
     if(d<.112225&&Math.abs(p[i])<7.69){
      let s=.335/Math.sqrt(d+.0000001)-1;
      p[i+1]+=s*y;p[i+2]+=s*z;
      if(iter===4)for(let l=i;l<i+3;l++)o[l]+=(p[l]-o[l])*.08;
     }
    }
   }
  }
  // Project the closest point on a stretched chord as well as its endpoints.
  // Only long chords can bridge the 30 mm gap between node and rod radii.
  for(let i=3*W;i<p.length;i+=3)for(let l=0;l<4;l+=2){
   const by=b[l],bz=b[l+1];
   if(Math.abs(p[i+1]-by)>.94||Math.abs(p[i+2]-bz)>.94||Math.abs(p[i])>7.68)continue;
   for(let axis=0;axis<2;axis++){
    if(!axis&&i%(W*3)===0)continue;
    let j=i-(axis?3*W:3);
    let y=p[i+1]-by,z=p[i+2]-bz,dy=p[j+1]-p[i+1],dz=p[j+2]-p[i+2];
    let len=dy*dy+dz*dz;if(len<.048)continue;
    let s=clamp(-(y*dy+z*dz)/len),a=1-s;
    y+=s*dy;z+=s*dz;
    let dist=y*y+z*z;
    if(dist>=.316*.316||dist<1e-12)continue;
    let f=(.316/Math.sqrt(dist)-1)/(a*a+s*s);
    p[i+1]+=a*f*y;p[i+2]+=a*f*z;
    if(j>=3*W){p[j+1]+=s*f*y;p[j+2]+=s*f*z}
   }
  }
 }
}
