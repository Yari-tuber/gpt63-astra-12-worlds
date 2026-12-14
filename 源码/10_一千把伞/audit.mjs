// Regenerate the two trajectory logs and the per-person continuity report.
import m from './motion.js'
import {mkdirSync,createWriteStream,writeFileSync} from 'node:fs'
import {createGzip} from 'node:zlib'
import {pipeline} from 'node:stream/promises'
import assert from 'node:assert/strict'
process.chdir(new URL('.',import.meta.url).pathname.split('/').map(decodeURIComponent).join('/'))
mkdirSync('evidence',{recursive:true})
const {N,frames,rate,agents,stride,feet,sample}=m
const bed={t:4.25,x:-1.1,z:-3,r:2.55},A=m.generate(),B=m.generate(bed,A)
assert.equal(new Set(agents.map(a=>a.id)).size,1000)
assert.deepEqual(A,m.generate())
assert.deepEqual(A.subarray(0,(bed.t*rate+1)*stride),B.subarray(0,(bed.t*rate+1)*stride))
const removal={...bed,t:12.65,remove:true},C=m.generate(removal,A,B)
assert.deepEqual(C.subarray(0,(Math.ceil(removal.t*rate)+1)*stride),B.subarray(0,(Math.ceil(removal.t*rate)+1)*stride))
function* csv(P){
 yield 't_s,id,x_m,y_m,z_m,warm,street\n'
 for(let f=0;f<=frames;f++){
 const t=(f/rate).toFixed(6)
 let out=''
 for(const a of agents){
 let k=f*stride+2*a.id,x=P[k],z=P[k+1];
 out+=t+','+a.id+','+x.toFixed(4)+','+feet(z).toFixed(4)+','+z.toFixed(4)+','+Number(a.warm)+','+(a.street+1)+'\n'
 }
 yield out
 }}
const round=v=>Number(v.toFixed(6))
let minimum=Infinity,changed=0,report='id,warm,street,opening_s,duration_s,A_length_m,B_length_m,A_max_step_m,B_max_step_m,max_deviation_m\n'
function stats(P,i){
 let length=0,largest=0;
 for(let f=1;f<=frames;f++){
 let k=stride*f+i*2,l=k-stride,d=Math.hypot(P[k]-P[l],P[k+1]-P[l+1],feet(P[k+1])-feet(P[l+1]))
 assert.ok(d<.2);length+=d;largest=Math.max(largest,d)
 }
 return [round(length),round(largest)]
}
let maxima=[0,0],streets=[0,0,0,0,0,0]
for(let a of agents){
 let i=a.id,sa=stats(A,i),sb=stats(B,i),delta=0;
 for(let f=0;f<=frames;f++){
 let k=stride*f+2*i;
 delta=Math.max(delta,Math.hypot(A[k]-B[k],A[k+1]-B[k+1]))
 if(f>=bed.t*rate)minimum=Math.min(minimum,Math.hypot(B[k]-bed.x,B[k+1]-bed.z))
 }
 if(delta>.35)changed++;
 for(let P of [A,B]){
 let x=sample(P,25,i),z=sample(P,25,i,1);assert.ok(z< -15&&Math.abs(x-m.street(a.street,z))<3.61)
 }
 streets[a.street]++
 maxima=[Math.max(maxima[0],sa[1]),Math.max(maxima[1],sb[1])]
 report+=[i,+a.warm,a.street+1,round(a.open),round(a.speed),sa[0],sb[0],sa[1],sb[1],round(delta)].join(',')+'\n'
}
assert.ok(minimum>bed.r)
const info={seed:'0x'+m.SEED.toString(16),heroID:m.hero,agents:N,warm:agents.filter(a=>a.warm).length,seconds:25,hz:rate,samplesPerAgent:frames+1,rowsPerRun:(frames+1)*N,bed,stepMax3D_m:{A:maxima[0],B:maxima[1]},minGardenCenterDistance_m:round(minimum),deviationOver35cm:changed,arrivalsByStreet:streets}
writeFileSync('evidence/continuity.csv',report)
writeFileSync('evidence/summary.json',JSON.stringify(info,null,2)+'\n')
for(let [label,P] of [['A',A],['B',B]])await pipeline(csv(P),createGzip({level:5}),createWriteStream('evidence/'+label+'.csv.gz'))
console.log(info)
