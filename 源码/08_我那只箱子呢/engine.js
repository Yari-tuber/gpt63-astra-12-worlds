// SIYU • discrete event ordering and continuous belt coordinates (millimetres, 10 Hz).
(function(root){
'use strict'
const P={}, E=[], by={}, out={}, incoming={}, gates=[], GAP=1300, START=-750
function place(n,x,y,z,label){P[n]=[x,y,z];out[n]=[];incoming[n]=[];return n}
function link(id,a,b,speed,via=[],type='belt'){
  const points=[P[a],...via,P[b]], arc=[0]
  for(let i=1;i<points.length;i++) arc.push(arc[i-1]+Math.hypot(...points[i].map((x,k)=>x-points[i-1][k])))
  const len=Math.round(arc.at(-1)*1000)
  const e={id,a,b,points,arc,len,v:Math.round(speed*100),cap:Math.floor(len/GAP)+1,type}
  E.push(e);by[id]=e;out[a].push(e);incoming[b].push(e)
}
place('S',0,8,4)
for(const [i,d] of [[1,-1],[2,1]]){
  place('I'+i,26*d,14.4,4);place('U'+i,17*d,14.4,4);place('D'+i,17*d,8,4)
  link('A'+i,'I'+i,'U'+i,1.8)
  link('V'+i,'U'+i,'D'+i,1.6,[],'lift')
  link('B'+i,'D'+i,'S',3.6)
  link('C'+i,'D'+i,'S',3,[[17*d,8,0],[16*d,8,-2],[14*d,8,-3],[4*d,8,-3],[2*d,8,-2],[0,8,1]])
  place('J'+i,11*d,1.4,4)
  link('R'+i,'S','J'+i,2.8,[[2*d,7.8,4],[10*d,1.6,4]],'ramp')
}
const gate=i=>'G'+String(i+1).padStart(2,'0')
for(let i=0;i<12;i++)gates.push(place(gate(i),[-23,-17,-7,-2.4,2.4,7,17,23,18,6,-6,-18][i],1.4,i<8?4:-4))
place('W',0,1.4,-4);place('H',0,1.4,-9)
const loop=['G01','G02','J1','G03','G04','G05','G06','J2','G07','G08','G09','G10','W','G11','G12']
for(let i=0;i<loop.length;i++){
  const a=loop[i],d=a==='G08'?1:a==='G12'?-1:0, pts=[]
  if(d) for(let k=0;k<=16;k++){
    const t=k*Math.PI/16
    pts.push([d*(24+4*Math.sin(t)),1.4,d*4*Math.cos(t)])
  }
  link('T'+String(i+1).padStart(2,'0'),a,loop[(i+1)%loop.length],4.2,pts,'ring')
}
link('Q1','W','H',2.4)
function sample(e,s){
 const t=Math.max(0,Math.min(1,s/e.len))*e.arc.at(-1)
 let i=1
 while(i<e.arc.length-1 && t>e.arc[i])i++
 const a=e.points[i-1],b=e.points[i],f=(t-e.arc[i-1])/(e.arc[i]-e.arc[i-1])
 return a.map((x,k)=>x+(b[k]-x)*f)
}
const flights='云鲸湾 雾砂岛 海盐町 鸣沙港 鲸落岬 风铃屿 青潮湾 星汐岛 岚叶港 流萤湾 蓝礁岛 月白岬'.split(' ').map((city,i)=>({city,id:'SY'+(216+13*i),gate:gate(i),cut:8850+i*75}))
const runs=[
 {seed:271828, name:'常规运行', actions:[]},
 {seed:271828, name:'改道演练', actions:[[34,'swap',7,2],[58,'stop','B1'],[145,'stop','R1'],[218,'start','B1'],[355,'start','R1'],[490,'swap',7,2],[620,'stop','R2'],[690,'stop','R1'],[1120,'start','R2'],[1220,'start','R1'],[2050,'stop','T06'],[2330,'start','T06'],[3100,'swap',0,9],[4520,'swap',0,9],[5020,'stop','V2'],[5300,'start','V2']]}
]
function manifest(seed){
 let s=seed>>>0
 function rand(n){s=(Math.imul(1664525,s)+1013904223)>>>0;return Math.floor((s/4294967296)*n)}
 const all=Array.from({length:1500},(_,i)=>i%12)
 for(let i=1499;i>0;i--){let j=rand(i+1);[all[i],all[j]]=[all[j],all[i]]}
 const hero=100
 const k=all.indexOf(7);[all[hero],all[k]]=[all[k],all[hero]]
 return all.map((f,i)=>({id:i===hero?1:i<hero?i+2:i+1,f,entry:i%2?'I2':'I1',release:Math.floor((i-hero)*(i<hero?7.5:6.2)),path:[],end:null}))
}
// Reverse shortest paths. Closed links are absent even if they still hold bags.
function routes(off){
 const table={}
 for(const dest of [...gates,'H']){
  const cost={[dest]:0}
  for(let k=0;k<30;k++){
   let any=false
   for(const e of E)if(!off[e.id]&&cost[e.b]!=null){
    let v=cost[e.b]+e.len/e.v+1
    if(cost[e.a]==null || cost[e.a]>v){cost[e.a]=v;any=true}
   }
   if(!any)break
  }
  table[dest]=cost
 }
 return table
}
const tag=b=>'#'+String(b.id).padStart(4,'0')
class Sim{
 constructor(run=runs[0]){
  this.seed=run.seed;this.script=run.actions.map(a=>a.slice());this.ai=0
  this.t=START;this.ports=flights.map(f=>f.gate);this.off={};this.dist=routes(this.off)
  this.bags=manifest(this.seed);this.hero=this.bags[100];this.next=0
  this.nodes={};this.belts={};this.active=new Set();this.log=[];this.total=0;this.hold=0;this.count=flights.map(()=>0);this.ring=0
  this.pending={I1:[],I2:[]}
  for(const e of E)this.belts[e.id]={...e,q:[],ticks:0,waiting:0}
  this.settle()
 }
 event(msg,tone=''){this.log.push([this.t,msg,tone])}
 get done(){return this.total+this.hold===1500}
 action(a){
  let [,kind,i,j]=a
  if(kind==='swap'){
   ;[this.ports[i],this.ports[j]]=[this.ports[j],this.ports[i]]
   this.event(flights[i].id+' ⇄ '+flights[j].id+'  装载口互换','gold')
  }else{
   this.off[i]=kind==='stop';this.dist=routes(this.off)
   this.event(i+(this.off[i]?' 停带 · 锁定 '+this.belts[i].q.length+' 件':' 恢复运行'),this.off[i]?'red':'green')
  }
 }
 edit(...args){
  const a=[this.t,...args];a[4]="post";this.script.splice(this.ai++,0,a);this.action(a);this.plan()
 }
 dest(b){return this.t>=flights[b.f].cut?'H':this.ports[b.f]}
 arrive(b,n){
  b.node=n;b.since=this.t;b.path.push([n,this.t]);this.nodes[n]=b;b.e=null
  if(b.id===1)this.event('红围巾 '+tag(b)+' 到达 '+n,'gold')
 }
 finish(b,n){
  b.end=[n,this.t];delete this.nodes[n];this.active.delete(b)
  if(n==='H'){this.hold++;this.event(tag(b)+' 错过 '+flights[b.f].id+' · 进入待办','red')}
  else {this.ring--;this.total++;this.count[b.f]++;this.event(tag(b)+' → '+n+' · '+flights[b.f].id+' 已装载','green')}
 }
 options(b){
  const cost=this.dist[this.dest(b)]
  return out[b.node].filter(e=>!this.off[e.id]&&cost[e.b]!=null).sort((a,c)=>cost[a.b]+a.len/a.v-cost[c.b]-c.len/c.v)
 }
 free(e){
  const q=this.belts[e.id].q
  return !(e.type==='ramp'&&this.ring>=50) && q.length<e.cap && (!q.length || q.at(-1).s>=GAP)
 }
 settle(){
  while(this.ai<this.script.length&&this.script[this.ai][0]===this.t&&this.script[this.ai][4]!=="post")this.action(this.script[this.ai++])
  while(this.next<1500&&this.bags[this.next].release<=this.t){
   const b=this.bags[this.next++];this.pending[b.entry].push(b)
  }
  for(const n of ['I1','I2'])if(!this.nodes[n]&&this.pending[n].length){
   const b=this.pending[n].shift();this.active.add(b);this.arrive(b,n)
   if(b.id!==1)this.event(tag(b)+' 从 '+n+' 入场 · '+flights[b.f].id)
  }
  for(let i=0;i<12;i++)if(this.t===flights[i].cut)this.event(flights[i].id+' 关闭装载 · '+this.count[i]+'/125','gold')
  for(const n in this.nodes){
   const b=this.nodes[n]
   if(this.dest(b)===n){this.finish(b,n);continue}
   if(b.since===this.t)continue
   const e=this.options(b).find(x=>this.free(x))
   if(!e)continue
   delete this.nodes[n];b.node=null;b.e=this.belts[e.id];b.s=0;b.e.q.push(b)
   if(e.type==='ramp')this.ring++
   if(e.id==='Q1')this.ring--
   b.path.at(-1).push(e.id,this.t,[])
   if(b.id===1)this.event(tag(b)+' 进入 '+e.id+' → '+e.b,'gold')
  }
  while(this.ai<this.script.length&&this.script[this.ai][0]===this.t)this.action(this.script[this.ai++])
  this.plan()
 }
 plan(){
  for(const e of Object.values(this.belts)){
   let limit=e.len
   if(this.nodes[e.b])limit-=GAP
   for(const x of out[e.b]){
    const tail=this.belts[x.id].q.at(-1)
    if(tail&&!this.off[x.id])limit=Math.min(limit,e.len-GAP+tail.s)
   }
   // Only moving lanes can claim the merge. A stopped lane retains its
   // own position, but cannot win arbitration against the bypass.
   for(const x of incoming[e.b])if(e.id!==x.id&&!this.off[x.id]){
    const h=this.belts[x.id].q[0],m=e.q[0]
    if(!h||!m)continue
    const left=x.len-h.s, mine=e.len-m.s
    const earlier=h.path.at(-1)[3]<m.path.at(-1)[3] ||
       (h.path.at(-1)[3]===m.path.at(-1)[3]&&x.id<e.id)
    if(left<GAP+x.v && (mine>=GAP+e.v || (left<GAP&&mine>=GAP) ||
       ((left<GAP)===(mine<GAP)&&earlier)))limit=Math.min(limit,e.len-GAP)
   }
   e.waiting=0
   for(const b of e.q){
    b.ds=this.off[e.id]?0:Math.max(0,Math.min(e.v,limit-b.s))
    if(!b.ds)e.waiting++
    limit=b.s-GAP
   }
  }
 }
 step(){
  if(this.done)return
  this.t++
  for(const e of Object.values(this.belts)){
   if(!this.off[e.id])e.ticks++
   for(const b of e.q){
    const m=b.path.at(-1)[4]
    if(m.at(-1)===b.ds)m[m.length-2]++
    else m.push(1,b.ds)
    b.s+=b.ds
   }
   if(e.q.length&&e.q[0].s===e.len)this.arrive(e.q.shift(),e.b)
  }
  this.settle()
 }
 to(t){while(!this.done&&this.t<t)this.step();return this}
 pos(b,f=0){return b.e?sample(b.e,b.s+b.ds*f):P[b.node||b.entry]}
 export(){
  return {format:'SIO-1',hz:10,seed:this.seed,through:this.t,complete:this.done,flights,actions:this.script,nodes:P,edges:E.map(({id,a,b,len,v,cap,points})=>({id,a,b,len,v,cap,points})),loaded:this.total,pending:this.hold,
  bags:this.bags.map(b=>({id:tag(b),flight:flights[b.f].id,entry:b.entry,release:b.release,path:b.path,end:b.end,final:b.end?(b.end[0]==='H'?'待办':'装载'):b.e?.id||b.node||'待入场'}))}
 }
}
const api={Sim,flights,tag,P,E,by,out,gates,runs,sample,START,GAP}
if(typeof module!=='undefined')module.exports=api
else root.SIO=api
})(globalThis)
