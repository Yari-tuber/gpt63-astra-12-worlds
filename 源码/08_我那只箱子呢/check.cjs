'use strict'
// Independent flight recorder reader. No simulator, renderer or shared graph code.
const fs=require('node:fs'),assert=require('node:assert/strict')
function audit(file){
 const doc=JSON.parse(fs.readFileSync(file,'utf8'))
 const {bags,edges,actions,nodes,flights,through}=doc
 assert(doc.complete&&doc.hz===10&&doc.format==='SIO-1','需要完整回放')
 assert.equal(bags.length,1500);assert.equal(flights.length,12)
 assert.equal(new Set(flights.map(f=>f.id)).size,12)
 const key=Object.fromEntries(edges.map(e=>[e.id,e])),ids=new Set(),ports=flights.map(f=>f.gate)
 assert.equal(new Set(ports).size,12)
 const timeline=new Map()
 function at(t){if(!timeline.has(t))timeline.set(t,{depart:[],arrive:[],ops:[],finish:[]});return timeline.get(t)}
 for(let e of edges){
  assert.deepEqual(e.points[0],nodes[e.a]);assert.deepEqual(e.points.at(-1),nodes[e.b])
  let metres=0
  for(let j=1;j<e.points.length;j++)metres+=Math.hypot(...e.points[j].map((x,k)=>x-e.points[j-1][k]))
  assert.equal(e.len,Math.round(metres*1000));assert.equal(e.cap,1+Math.floor(e.len/1300))
  assert(e.v>0&&e.v<=420)
 }
 assert.equal(edges.length,26)
 for(let i=0;i<actions.length;i++){
  const a=actions[i];assert(a[0]>=(actions[i-1]?.[0]??0))
  at(a[0]).ops.push(a)
 }
 let loaded=0,held=0,departures=0,zero=0,frozen=0,unreachable=0
 for(const b of bags){
  assert(/^#\d{4}$/.test(b.id)&&Number(b.id.slice(1))>=1&&Number(b.id.slice(1))<=1500&&!ids.has(b.id));ids.add(b.id)
  b.fi=flights.findIndex(x=>x.id===b.flight);assert(b.fi>=0)
  assert(['I1','I2'].includes(b.entry)&&b.path[0][0]===b.entry&&b.path[0][1]>=b.release)
  for(let i=0;i<b.path.length;i++){
   const [node,t,edge,d,m]=b.path[i]
   assert(Number.isInteger(t)&&nodes[node])
   at(t).arrive.push([node,b])
   if(i===b.path.length-1){
    assert.equal(b.path[i].length,2);assert.deepEqual([node,t],b.end)
    at(t).finish.push([node,b]);break
   }
   const e=key[edge];assert.equal(e.a,node);assert.equal(e.b,b.path[i+1][0])
   assert(Number.isInteger(d)&&d>t&&m.length%2===0&&m.length>0)
   let n=d,dist=0
   for(let k=0;k<m.length;k+=2){
    const count=m[k],v=m[k+1]
    assert(Number.isInteger(count)&&count>0&&Number.isInteger(v)&&v>=0&&v<=e.v)
    dist+=v*count;n+=count
    if(!v)zero+=count
   }
   assert.equal(n,b.path[i+1][1]);assert.equal(dist,e.len,'断带跳跃 '+b.id+' '+edge)
   at(d).depart.push({e,b,m,k:0,left:m[0],s:0});departures++
  }
 }
 const occupancy={},active=new Set(),off=new Set(),q=new Map(edges.map(e=>[e,[]]))
 function reachable(a,b){
  let seen=new Set([a])
  for(let n of seen){
   if(n===b)return true
   for(const e of edges)if(e.a===n&&!off.has(e.id))seen.add(e.b)
  }
  return false
 }
 const dest=(b,t)=>t>=flights[b.fi].cut?'H':ports[b.fi]
 for(let t=Math.min(...timeline.keys());t<=through;t++){
  const event=timeline.get(t)
  if(event){
   function operate([,kind,u,v]){
    if(kind==='swap'){assert(ports[u]&&ports[v]&&u!==v);[ports[u],ports[v]]=[ports[v],ports[u]]}
    else{assert(key[u]&&['start','stop'].includes(kind));kind==='stop'?off.add(u):off.delete(u)}
   }
   for(let a of event.ops)if(a[4]!=="post")operate(a)
   for(const [n,b] of event.arrive){
    assert(!occupancy[n],'节点冲突 '+n+' '+t)
    occupancy[n]=b
   }
   for(const [n,b] of event.finish){
    assert.equal(dest(b,t),n,'错误的装载口 '+b.id)
    assert.equal(occupancy[n],b);delete occupancy[n]
    if(n==='H'){held++;assert.equal(b.final,'待办')}else{loaded++;assert.equal(b.final,'装载')}
   }
   for(const a of event.depart){
    let {e,b}=a
    assert.equal(occupancy[e.a],b);delete occupancy[e.a]
    assert(!off.has(e.id)&&reachable(e.b,dest(b,t)),'驶入失效路径 '+b.id+' '+e.id+' '+t)
    active.add(a);q.get(e).push(a)
   }
   for(let a of event.ops)if(a[4]==="post")operate(a)
  }
  if(off.size)for(const [n,b] of Object.entries(occupancy))if(!reachable(n,dest(b,t)))unreachable++
  for(let e of edges){
   const line=q.get(e)
   assert(line.length<=e.cap)
   for(let i=1;i<line.length;i++)assert(line[i-1].s-line[i].s>=1300,'间距 '+e.id)
  }
  for(let a of active){
   const v=a.m[a.k+1]
   if(off.has(a.e.id)){assert.equal(v,0,'停带移动 '+a.e.id+' '+t);frozen++}
   a.s+=v
   if(--a.left===0){a.k+=2;a.left=a.m[a.k]}
   if(a.s===a.e.len){
    assert.equal(a.k,a.m.length)
    assert.equal(q.get(a.e).shift(),a);active.delete(a)
   }
  }
 }
 assert.equal(active.size,0);assert.equal(Object.keys(occupancy).length,0)
 assert.equal(loaded,doc.loaded);assert.equal(held,doc.pending);assert.equal(held+loaded,1500)
 assert.equal(Math.max(...bags.map(b=>b.end[1])),through)
 console.log('PASS',file,JSON.stringify({loaded,held,departures,zero,frozen,unreachable,through,hero:bags.find(b=>b.id==='#0001').end}))
}
for(let file of process.argv.length>2?process.argv.slice(2):['replays/run1.json','replays/run2.json'])audit(file)
