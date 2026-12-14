// 散场之前 — 两条等长声轨。无样本，全部在时域合成。
'use strict'
const fs=require('node:fs'),path=require('node:path');
const sr=44100,N=sr*75,pi=Math.PI,tau=2*pi,{sin,cos,exp,abs,min,max}=Math
const L=new Float32Array(N),R=new Float32Array(N)
let state=91734
function rnd(){return (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296}
function add(start,dur,gain,pan,f){
 let l=gain*Math.sqrt(.5-.47*pan),r=gain*Math.sqrt(.5+.47*pan),a=Math.round(start*sr),len=Math.min(N-a,Math.round(sr*dur))
 for(let i=0;i<len;i++){
  let v=f(i/sr,i/len,i)*min(1,(len-i)/396)
  L[i+a]+=v*l;R[i+a]+=v*r
 }
}
function wav(name,target,wet){
 let peak=0
 for(let i=0;i<N;i++){
  if(i>14818){L[i]+=wet*(.28*R[i-6757]+.19*L[i-14818]+.13*R[i-4883]);R[i]+=wet*(.22*L[i-8131]+.21*R[i-13391]+.16*L[i-3227])}
  let q=min(1,i/880,(N-i)/33600);L[i]*=q;R[i]*=q;peak=max(peak,abs(L[i]),abs(R[i]))
 }
 let data=Buffer.alloc(N*4+44);data.write('RIFF');data.writeUInt32LE(36+N*4,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(2,22);data.writeUInt32LE(sr,24);data.writeUInt32LE(sr*4,28);data.writeUInt16LE(4,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(N*4,40)
 for(let i=0;i<N;i++){data.writeInt16LE(Math.round(32765*target*L[i]/peak),44+4*i);data.writeInt16LE(Math.round(32765*target*R[i]/peak),46+4*i)}
 fs.mkdirSync(path.join(__dirname,'audio'),{recursive:true});fs.writeFileSync(path.join(__dirname,'audio',name+'.wav'),data)
 L.fill(0);R.fill(0)
}
function noise(t,d,v,p,lo=.142,hi=.008,fall=3){
 let a=0,b=0;add(t,d,v,p,(x,u)=>{let q=rnd()*2-1;a+=lo*(q-a);b+=hi*(a-b);return (a-b)*min(1,x*330)*exp(-u*fall)})
}
function ping(t,d,v,p,hz,decay=7,end=0){
 add(t,d,v,p,(x,u)=>sin(tau*(hz*x+end*x*u/2))*min(1,1200*x)*exp(-decay*u))
}
function clack(t,v,p,h=1){noise(t,.065,v*.32,p,.786);ping(t,.062,v*.48,p,785*h,8,-120);ping(t,.111,v*.22,p,1612*h);ping(t,.052,v*.28,p,243*h)}
function sweep(t,d,v,p,h){noise(t,d,v,p,.061,.017,1.1);add(t,d,v*.066,p,(x,u)=>sin(pi*u)**2*sin(tau*(h*x-39*x*u)+1.68*sin(37*x)))}
function step(t,p,v,h){
 noise(t-.09,.17,v*.33,p,.22,.047,2);ping(t,.196,v*.63,p,135*h,6,-79);noise(t,.14,v*.45,p,.54,.018);clack(t+.031,v*.58,p,.52*h);noise(t+.074,.21,v*.41,p,.109,.023)
}
// Passage air, insects and the after-ring of a distant bell.
for(let j of [-1,1]){
 let a=0,b=0;add(0,75,.486,j*.78,(x,u)=>{a+=.0113*(2*rnd()-1-a);b+=.0023*(a-b);return (a-b)*(.47+.21*sin(.792*x+j)+.17*sin(1.39*x))})
}
for(let i=0;i<82;i++){let t=rnd()*74;for(let r=0;r<3;r++)ping(t+r*.073,.064,.003+rnd()*.005,sin(i*3),3580+57*sin(i),3,260)}
for(let i=0;i<3;i++)ping(8.63,4.2,.016/(i+1),-.62,[279,567,842][i],5);
function gate(t,v,p){
 clack(t,v,p,1+(rnd()-.5)*.11);noise(t+.026,.046,v*.21,p,.74,.18);ping(t+.031,.028,.19*v,p,2282)
}
for(let i=0;i<94;i++){let t=i/12;gate(t,(t<3.5?.117:.048)*(1+.21*(i%3)),t<3.5?.12:-.27)}
for(let i=0;i<3;i++)ping(0,7.81,.021/(i+1),-.08,96*(i+1),.15)
clack(7.81,.346,-.35,.47);noise(7.82,.253,.248,0,.112);ping(7.827,.28,.08,0,164,6,-115)
for(let i=0;i<13;i++){let t=9.38+rnd()*10,p=rnd()*2-1;sweep(t,.51,.091,p,297);clack(t+.15,.041,p,.43)}
sweep(10.67,1.66,.29,-.32,183);step(11.14,-.21,.117,.8);step(12.07,.06,.102,1)
clack(13.41,.239,.3,1.36);clack(13.56,.121,.33,1.62);ping(14.33,.651,.054,.27,1419)
sweep(16.34,3.37,.28,-.15,309)
for(let i=0;i<29;i++)clack(16.39+i*.109,.035+i*.0016,.32,.65+i*.007)
step(19.58,-.19,.24,.625)
for(let i=1;i<=10;i++)step(20.5+.55*i,-.48+i*.091,.244+(i%2)*.05,.91+rnd()*.18)
for(let i=0;i<7;i++){let t=26+i*.779;sweep(t,.68,.213,.125,319+25*sin(i));clack(t,.117,.17,.37);ping(t+.059,.515,.026,.11,711,4,61)}
step(31.26,.06,.309,.714);noise(32.4,4.55,.21,.11,.084,.022,1);
for(let i=0;i<5;i++){let t=32.59+i*.841;sweep(t,.461,.16,.54,186);clack(t,.063,.56,1.1)}
for(let i=0;i<11;i++)step(37.778+.553*i,(-1)**i*.147,.157,.664+rnd()*.08)
for(let i=0;i<4;i++)noise(37.824+i*1.295,.83,.15,.41*(i%2?1:-1),.19,.02,2)
ping(44.21,.72,.042,.17,1422);sweep(44.78,2.38,.206,-.36,446);clack(46.98,.309,-.074,.615);clack(47.117,.174,-.14,1.42)
step(52.428,.41,.134,.67);step(53.214,.19,.092,1);noise(53.931,1.652,.137,.4,.142,.02,1.86)
clack(56.58,.338,.12,.815);ping(56.634,1.156,.085,.25,1299);clack(56.74,.116,.131,1.62)
for(let i=0;i<187;i++){let q=i/12,t=58.9+(q<.5?Math.sqrt(2*q):q+.5);gate(t,(t<64?.098:t<70?.043:.129)*(1+.25*sin(q*5.25)),.229)}
for(let t=59.27;t<74.96;t+=tau/5.25){sweep(t,.707,.098,.262,494);clack(t+.238,.079,.28,.43)}
wav('foley',.68,.51)
// Felt keys, bowed harmonics and a small celesta. The sixth in the first
// phrase resolves only after the film moves again.
function note(t,m,v=1,d=3.32,p=0,type=0){
 let hz=440*2**((m-69)/12),w=tau*hz,det=(rnd()-.5)*.003
 if(type===1){add(t,d,v*.134,p,(x,u)=>{let a=w*x+.17*sin(x*30);return sin(pi*u)**1.66*(sin(a)+.51*sin(a*(1.003+det))+.246*sin(a*2)+.142*sin(a*3.001))});return}
 let bell=type===2;add(t,d,.214*v,p,(x,u)=>{
 let a=w*x,env=min(1,x*(bell?350:129))*exp(-u*(bell?4.9:5.7))
 return env*(sin(a)+.377*sin(1.0016*a)+exp(-u*5)*(.376*sin((bell?2.731:2.002)*a)+.14*sin(3.01*a)+.095*sin(4.018*a)))
 })
 noise(t,.083,.043*v,p,.352,.037,6)
}
function pad(t,d,a,v){a.forEach((m,i)=>note(t+.08*i,m,v,d,(i-1)*.58,1))}
function arpeggio(t,beats,notes,v=.6,bell=0){notes.forEach((m,i)=>{if(m)note(t+beats*i+.021*sin(2*i),m,v*(i%3===0?1:.72),3.45,sin(i*2.18)*.335,bell)})}
pad(0,7.64,[38,57,64],.491);arpeggio(.11,.686,[50,57,64,69,71,0,76,74,0,69,64],.52)
arpeggio(13.62,1.36,[76,0,71,69],.263,2)
pad(18.69,8,[35,50,57],.422);arpeggio(20.51,.55,[47,0,54,59,0,62,66,0,69,66],.452)
pad(25.37,7.29,[31,50,59],.58);arpeggio(26.04,.778,[43,50,59,62,0,66,0,71],.4)
pad(31.77,7.1,[40,55,62],.512);arpeggio(32.59,.84,[71,74,78,81,78,0],.326,2)
arpeggio(37.75,.553,[45,0,57,61,64,0,66,69,71],.47);pad(39,7.96,[45,57,64],.392)
note(47.11,74,.79,5.38,.1,2);note(47.14,50,.563,6.69,-.19);pad(46.72,7.08,[38,57,66],.46)
note(52.247,69,.224,3.2);note(56.66,64,.267,3.22)
for(let [i,ch] of [[0,[35,54,62]],[1,[31,50,59]],[2,[38,54,64]],[3,[33,52,61]],[4,[38,57,66]]])pad(58.74+i*2.997,4.32,ch,.494)
arpeggio(59.41,.5984,[50,57,64,69,71,0,76,74,69,71,74,78,81,78,76,73,69,64,66,69,74],.599)
arpeggio(64.19,1.1968,[83,81,78,76,73,74],.293,2);note(71.419,50,.651,3.581,-.161);note(71.51,66,.353,3.45,.244);note(72.28,81,.248,2.65,.14,2)
wav('score',.459,.916)
