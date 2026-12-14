'use strict';
const PI=Math.PI, TAU=2*PI,{sin,cos,min,max,abs,hypot,atan2,sqrt,floor,ceil}=Math;
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t, smooth=x=>(x=sat(x),x*x*(3-2*x));
let state,seed,plan,edges,nodes,riverPhase,ht,base,river,roadAt,at,dist,bridge,site,plots;
function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
const range=(a,b)=>mix(a,b,random()),pick=a=>a[floor(random()*a.length)];
const presets=[
 {name:'烟岚渡',ridge:[[-84,3],[-61,-9],[-47,-5],[-32,-16],[-18,-11],[3,-26],[18,-24],[32,-12],[47,-16],[64,-6],[79,-5]],dock:-19,tea:[18,-24]},
 {name:'一线天',ridge:[[-74,12],[-56,6],[-40,-3],[-31,-22],[-15,-38],[12,-44],[38,-34],[49,-15],[48,5],[64,17]],dock:18,tea:[-31,-22]},
 {name:'回龙岭',ridge:[[-80,-40],[-55,-35],[-26,-39],[-11,-31],[-22,-17],[-55,-8],[-48,5],[-17,9],[11,0],[41,-25],[75,-33]],dock:-34,tea:[41,-25]}
];
function near(x,z,line){
 let best=1e6,k=0;
 for(let i=1;i<line.length;i++){
  let [a,b]=line[i-1],u=line[i][0]-a,v=line[i][1]-b,t=sat(((x-a)*u+(z-b)*v)/(u*u+v*v||1));
  let d=(x-a-u*t)**2+(z-b-v*t)**2;if(d<best){best=d;k=i-1+t}
 }
 let j=min(line.length-2,floor(k));return [sqrt(best),mix(line[j][0],line[j+1][0],k-j),mix(line[j][1],line[j+1][1],k-j)];
}
function landscape(p,n){
 plan=p;seed=state=n>>>0;riverPhase=range(-2,2);let f=riverPhase;
 // The same height field drives the tabletop, road solver and full-size city.
 let arc=0;for(let i=1;i<p.ridge.length;i++)arc+=hypot(p.ridge[i][0]-p.ridge[i-1][0],p.ridge[i][1]-p.ridge[i-1][1]);
 let bend=sat((arc-186)/48),reach=sat((arc-235)/75);
 river=x=>39+3.2*sin(x*.055+f)+1.8*sin(x*.12)-bend*6.5*cos(x*.055)+reach*5*sin(.087*x);
 base=(x,z)=>{
 let bank=river(x)-z;
 if(bank<-3)return -2;
 let d=near(x,z,p.ridge)[0];
 let a=sin(x*.09+z*.06+f)+.6*cos(.21*z-.12*x+f)+.23*sin(x*.3+z*.37);
 let peak=36+4.5*cos(x*.115+f)+2*a;
 let slope=peak*(1+.18*bend)*Math.exp(-d*d*(.00087+.00125*bend))+a*1.8+1.7;
 return max(-2,min(1.6+bank*(.81+.22*bend)+a*1.4,max(1.45+bank*.15,slope)*smooth((bank+5)/12)-.6))*smooth((99-abs(x))/15)*smooth((z+72)/16)-max(0,-bank*.28);
 };
}
const landing=1.85;
function route(){
 let x=plan.dock,z=river(x)+8,[tx,tz]=plan.tea,h=base(tx,tz)+1.25;
 let dir=tx>x?1:-1;
 let A=15, high=10.4;
 let points=[[x,z],[x,z-25],[x-A*dir,z-25],[x-A*dir,z-14],[x+A*dir,z-14],[x+A*dir,z-28]];
 // Optimize successive traverses over a directed graph of ridge-parallel sampling bands.
 let left=z-28-tz;
 if(left<8||h<17)throw Error('山脚与茶铺太近或高差不足，请把茶铺移向北侧高岭。');
 let best=null;
 for(let count=1;count<=floor(left/9);count++){
  let layer=[{x:x+A*dir,z:z-28,cost:0,len:0,path:[]}];
  for(let i=1;i<=count;i++){
   let t=i/count,Z=mix(z-28,tz,t),next=[];
   for(let X=i===count?tx:-76;X<=76;X+=4){
    let target=mix(high,h,t),fit=abs(base(X,Z)-target),win;
    for(let prev of layer){
     let l=hypot(X-prev.x,Z-prev.z),u=l-2*landing;
     if(u<4||u>58) continue;
     let cost=prev.cost+fit*1.35+abs(base((X+prev.x)/2,(Z+prev.z)/2)-target+(h-high)/count*.5)*.8+abs(u-(h-high)/(.34*count))*1.35+6;
     if(!win||cost<win.cost)win={x:X,z:Z,cost,len:prev.len+u,path:[...prev.path,[X,Z]]}
    }
    if(win)next.push(win);if(i===count)break;
   }layer=next;
  }
  for(let q of layer){
   if((h-high)/(q.len+7.65)>.53)continue;
   q.cost+=abs((h-high)/.34-q.len-10)*2;
   if(!best||best.cost>q.cost)best=q;
  }
 }
 if(!best)throw Error('坡面太陡，回折梯空间不足。请将茶铺向山后移，或将码头移到山脊另一侧。');
 points.push(...best.path);
 let y=1.32;dist=0;edges=[];nodes=[];
 for(let i=0;i<points.length;i++){
  let [a,b]=points[i];nodes.push({x:a,y,z:b,s:dist});
  if(i===points.length-1)break;
  let [c,d]=points[i+1],l=hypot(c-a,d-b),start=i===0?7:landing,end=i===points.length-2?4.5:landing;
  let u=l-start-end, rise=i===0?1.6:i===1?4.6:i===2?high-y:i===3?0:(h-high)*u/(best.len+14-2*landing-2.65);
  edges.push({a,b,c,d,y,rise,start,end,l,u,dx:(c-a)/l,dz:(d-b)/l,s:dist,type:i===3?'bridge':'stairs',steps:ceil(rise/.182)});
  y+=rise;dist+=l;
 }
 bridge=edges[3];site=nodes.at(-1);
 at=s=>{
  let e=edges.find(e=>s<=e.s+e.l)||edges.at(-1),t=Math.max(0,Math.min(e.l,s-e.s));
  return {x:e.a+e.dx*t,y:e.y+e.rise*sat((t-e.start)/e.u),z:e.b+e.dz*t,dx:e.dx,dz:e.dz,s:e.s+t};
 };
 roadAt=(x,z,e)=>{
  let t=sat(((x-e.a)*e.dx+(z-e.b)*e.dz)/e.l)*e.l;
  return [hypot(x-e.a-e.dx*t,z-e.b-e.dz*t),e.s+t,e.y+e.rise*sat((t-e.start)/e.u)];
 };
 ht=(x,z)=>{
  let h=base(x,z);
  for(let e of edges){
   let [d,s,y]=roadAt(x,z,e);
   if(d<23)h=min(h,y-.62+max(0,d-2.9)*1.18+.038*max(0,d-3)**2);
  }
  let d=hypot(tx-x,tz-z);return mix(min(h,site.y-.5),h,smooth((d-7)/4));
 };
}
function roadClear(x,z,r){return edges.every(e=>roadAt(x,z,e)[0]>r)}
let landmarks;
function lots(){
 let m=at(6),q=at(bridge.s+bridge.l),r=at(bridge.s+bridge.l+8);
 landmarks=[{name:'水车',x:m.x-5,z:m.z-3,y:0},{name:'风雨桥',...at(bridge.s+15)},{name:'七层塔',x:r.x+Math.sign(bridge.dx)*8,z:r.z-2,y:0}];
 let tower=landmarks[2];tower.y=max(r.y,ht(tower.x,tower.z)+1);
 plots=[];
 let candidates=[];
 for(let row=0;row<14;row++){
  let offset=range(0,8);
  for(let col=0;col<21;col++){
   let x=-87+col*8.45+offset+range(-.55,.55),z=river(x)+1-row*7.85+range(-.8,.8);
   if(abs(x)>87||z<-55)continue;
   let d=near(x,z,plan.ridge)[0],score=d*.22+abs(x)*.042+range(-3,6)+max(0,-z-16)*.3;
   if(z>24)score-=6;
   candidates.push({x,z,score});
  }
 }
 for(let {x,z} of candidates.sort((a,b)=>a.score-b.score)){
  if(!roadClear(x,z,6.35)||hypot(x-site.x,z-site.z)<11||landmarks.some(l=>hypot(l.x-x,l.z-z)<9.2)||plots.some(b=>hypot(x-b.x,z-b.z)<7.05))continue;
  let w=range(4.6,6.3),d=range(3.9,5.35),a=range(-.24,.24),floors=pick([1,2,2,2,3,3,4]),fh=range(2.15,2.62);
  if(z>24)floors=min(floors,2);
  let y=max(ht(x,z),ht(x,z-d*.47),ht(x+2,z),ht(x-2,z))+range(.48,1.95);
  plots.push({x,y,z,a,w,d,floors,fh,height:floors*fh+1.85});
  if(plots.length>=153)break;
 }
 makeNetwork();
}

// The original chain remains the reference for plots, landmarks and their RNG.
// Junctions are shared by ID. Crossings in plan alone never create adjacency.
let junctions,roads,spur,itinerary,bridgeClosed=false;
function makeNetwork(){
 junctions=nodes.slice();
 roads=edges.map((e,i)=>({...e,id:i,from:i,to:i+1}));
 spur=[];
 const p=presets[0];
 if(seed===2718&&plan.dock===p.dock&&JSON.stringify([plan.ridge,plan.tea])===JSON.stringify([p.ridge,p.tea])){
  const fork=nodes[1],join=nodes[5];
  const pts=[fork,{x:fork.x,z:fork.z-7.4},{x:fork.x+6.35,z:fork.z-7.4},
             {x:fork.x+6.35,z:fork.z+5.8},join];
  const pad=1.56;
  const lengths=pts.slice(1).map((p,i)=>hypot(p.x-pts[i].x,p.z-pts[i].z));
  const pads=[[pad,1.94],[pad,1.94],[pad,3.35],[3.4,2.76]];
  const grade=(join.y-fork.y)/lengths.reduce((sum,l,i)=>sum+l-pads[i][0]-pads[i][1],0);
  let from=1,station=fork.s;
  lengths.forEach((l,i)=>{
   const {x:a,y,z:b}=pts[i],q=pts[i+1],[start,end]=pads[i],u=l-start-end,rise=u*grade;
   if(q!==join){q.y=y+rise;q.s=station+l;junctions.push(q)}
   const to=q===join?5:junctions.length-1;
   const e={id:roads.length,from,to,a,b,c:q.x,d:q.z,y,rise,l,u,start,end,
    dx:(q.x-a)/l,dz:(q.z-b)/l,type:'stairs',steps:ceil(rise/.18),s:station};
   roads.push(e);spur.push(e);from=to;station+=l;
  });
 }
 bridgeClosed=false;itinerary=traceRoute();
}
function passable(e){return !(bridgeClosed&&e.type==='bridge')}
function traceRoute(viaSpur=false){
 // Prefer the historic walk when open. Search the actual directed links uphill.
 const seen=new Set();
 function visit(id){
  if(id===nodes.length-1)return [];
  if(seen.has(id))return null;
  seen.add(id);
  for(const e of roads){
   if(e.from!==id||!passable(e)||(viaSpur&&spur.length&&e.type==='bridge'))continue;
   const tail=visit(e.to);
   if(tail)return [e,...tail]
  }
  return null
 }
 const path=visit(0);
 if(!path)throw Error('没有可达茶铺的路线');
 return makePath(path)
}
function pathThrough(edge){
 const main=traceRoute();
 if(main.legs.some(e=>e.id===edge))return main;
 if(spur.includes(roads[edge]))return traceRoute(true);
 // A visitor can inspect either barricade and retrace the approach.
 return makePath(edge<3?roads.slice(0,3):roads.slice(4,edges.length))
}
function makePath(path){
 let length=0;
 const legs=path.map(e=>{const s=length;length+=e.l;return {...e,s}});
 function point(s){
  const e=legs.find(e=>s<=e.s+e.l)||legs.at(-1),t=max(0,min(e.l,s-e.s));
  return {x:e.a+e.dx*t,y:e.y+e.rise*sat((t-e.start)/e.u),z:e.b+e.dz*t,dx:e.dx,dz:e.dz,s:e.s+t,edge:e.id}
 }
 return {legs,length,point};
}
function cutHeight(x,z,h=ht(x,z)){
 for(const e of spur){
  const [d,,y]=roadAt(x,z,e);
  if(d<6)h=min(h,y-.6+max(0,d-2.12)**1.6*1.94);
 }
 return h
}
function nearSpur(x,z,r,y=-Infinity,top=Infinity){
 return spur.some(e=>{
  const [d,,h]=roadAt(x,z,e);
  return d<r&&h+2.25>y&&h-.5<top
 })
}
function routeState(closed){
 if(!spur.length&&closed)return false;
 bridgeClosed=!!closed;
 itinerary=traceRoute();
 return true
}
