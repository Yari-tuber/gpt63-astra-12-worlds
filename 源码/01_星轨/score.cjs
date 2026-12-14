// 128 BPM / 8 bars. 48 kHz stereo. No samples, plug-ins or render engine.
const fs=require('node:fs'),path=require('node:path')
const rate=48000,length=15*rate,beat=60/128,tau=2*Math.PI
let randomSeed=140817
function random(){return ((randomSeed=Math.imul(randomSeed,1664525)+1013904223>>>0)/4294967296)*2-1}
const buf=()=>[new Float32Array(length),new Float32Array(length)]
const mix=buf(),tracks=['01_escapement','02_glass','03_drift','04_orbit']
let layer
function voice(start,seconds,pan,f){
 const offset=Math.round(rate*start),end=Math.min(length-offset,seconds*rate)
 for(let j=0;j<end;j++){
  let p=typeof pan==='function'?pan(j/rate):pan
  const val=f(j/rate,j)
  if(j+offset<0)continue
  layer[0][j+offset]+=val*Math.sqrt(.5-.5*p);layer[1][j+offset]+=val*Math.sqrt(.5+.5*p)
 }
}
const sin=Math.sin,exp=Math.exp,tone=(f,t)=>sin(tau*f*t)
function pluck(start,hz,amp,pan,decay,metal){
 let phases=[1,2.003,metal?2.74:3.002,metal?4.23:4.02,6.82,9.1]
 phases.forEach((m,i)=>{
  let d=decay/(1+i*.48),gain=amp*[1,.39,.21,.19,.09,.038][i]
  voice(start,d*8,pan,t=>gain*(1-exp(-t*1550))*exp(-t/d)*tone(hz*m,t))
 })
}
function tick(t,w,a,p){
 let prev=0
 voice(t,.064,p,x=>{
  const n=random(),d=n-prev;prev=n
  return a*(.82*d*exp(-x*651)+.34*exp(-x*122)*tone(w,x)+.22*tone(2.48*w,x)*exp(-x*200))
 })
}
function thump(t,a){
 voice(t,1.6,0,x=>a*(1-exp(-x*220))*exp(-4.8*x)*sin(tau*(48.999*x+2.7*(1-exp(-31*x)))))
}
function wind(start,end,a,pan,center){
 let low=0,band=0
 voice(start,end-start,pan,t=>{
  let u=t/(end-start),env=sin(u*Math.PI)**2
  let c=2*sin(Math.PI*center*(.38+env*.84)/rate)
  low+=c*band;band+=c*(random()-low-.43*band)
  return band*env*a
 })
}
function reverb(wet){
 for(let j=0;j<8;j++){
  let d=Math.round(rate*(.039+.0141*j+.003*random())),v=new Float32Array(d),l=layer[j%2],r=layer[1-j%2],lp=0
  for(let i=0;i<length;i++){
   let p=i%d,x=v[p];lp+=.42*(x-lp);v[p]=l[i]+lp*.71;r[i]+=wet*lp*.23
  }
 }
}
function save(id,channels){
 let out=Buffer.alloc(44+length*4);out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8)
 ;[16,1,2,rate,rate*4,4,16].forEach((x,i)=>out[i===0||i===3||i===4?'writeUInt32LE':'writeUInt16LE'](x,[16,20,22,24,28,32,34][i]))
 out.write('data',36);out.writeUInt32LE(length*4,40)
 let peak=0,power=0
 for(let i=0;i<length;i++)for(let c=0;c<2;c++){
  let x=channels[c][i];peak=Math.max(peak,Math.abs(x));power+=x*x;out.writeInt16LE(Math.round(32767*x),44+i*4+c*2)
 }
 console.log(id,'peak',peak.toFixed(3),'rms dB',10*Math.log10(power/(length*2)))
 fs.writeFileSync(path.join(__dirname,'sound',id+'.wav'),out)
}
const stems=tracks.map((name,i)=>{
 layer=buf()
 if(i===0){
  for(let k=0;k<51;k++){
   let t=k*beat/2,a=(k%4===0?.33:.17)*(k<14?1:k<32?.085:.58)
   let p=.39*sin(k*1.68)
   tick(t,1170+random()*182,a,p);tick(t+.028,534+random()*42,a*.73,p+.17)
   if(k%4===0)pluck(t,293.66,a*.33,-p,.17,true)
  }
  reverb(.34)
 }
 if(i===1){
  for(let [at,f,a,p,d] of [[0,1174.66,.11,-.55,.62],[2,783.99,.09,.18,.5],[5,880,.083,.4,.8],[7,1567.98,.065,.7,.42],[8,587.33,.17,-.2,1.15],[11,1174.66,.042,.47,.6],[14,146.83,.11,.1,.66],[16,392,.16,.32,1.5],[19,440,.07,-.43,.67],[22,587.33,.075,-.55,.72],[24,293.66,.154,.17,1.13],[26,587.33,.13,-.32,1.1],[27,783.99,.115,.34,.85],[28,1174.66,.12,0,.55]])pluck(at*beat,f,a,p,d,true)
  for(let i=0;i<63;i++)pluck(3.7+Math.pow((i+1)/64,1.9)*2.72,1800+random()*1070,.011+random()*.006,random()*.88,.045,false)
  reverb(.76)
 }
 if(i===2){
  for(let side of [-1,1]){
   wind(-.58,1.44,.064,t=>side*.3+.58*sin(2*t),2560)
   wind(1.68,5.73,.106,side*.69,621);wind(3.11,4.93,.065,side*.85,6300)
   wind(5.88,9.89,.173,side*.59,253);wind(6.97,8.56,.045,side*.7,3700)
   wind(9.81,13.8,.103,side*.65,997)
  }
  reverb(.34)
 }
 if(i===3){
  for(let [a,d,base,chord] of [[-.12,4.95,73.416,[2,3,4,6]],[3.56,5.34,49,[2,3,4,6,9]],[7.32,5.2,58.27,[2,3,4,5,8]],[10.97,4,73.416,[2,3,4,6,8]]]){
   for(let k of [1,...chord])for(let j of [-1,1]){
    let f=base*k+j*.211*k
    voice(a,d,j*.65,t=>.146/Math.pow(k,.92)*sin(Math.PI*t/d)**1.34*tone(f,t))
   }
  }
  thump(0,.15);thump(3.75,.36);thump(7.5,.44);thump(9.375,.16);thump(11.25,.23);thump(12.65625,.29)
  reverb(.24)
 }
 return layer
})
let peak=0
for(let i=0;i<length;i++)for(let c=0;c<2;c++){
 let env=Math.min(1,i/390,(length-1-i)/27000)
 for(let tr of stems)mix[c][i]+=(tr[c][i]*=env)
 peak=Math.max(peak,Math.abs(mix[c][i]))
}
;[...stems,mix].forEach((tr,i)=>{for(let ch of tr)for(let j=0;j<length;j++)ch[j]*=.883/peak;save(tracks[i]||'master',tr)})
