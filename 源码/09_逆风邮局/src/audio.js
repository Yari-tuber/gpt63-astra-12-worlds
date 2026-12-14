// A sample clock shared by the game and the offline score.
const TAU=Math.PI*2
export class Score{
 constructor(rate){
 this.rate=rate;this.notes=[];this.count=0;this.seed=1378;this.lo=0;this.hi=0
 this.prev={walk:0,sail:0,turn:0,fall:0,win:0,s:0}
 }
 voice(f,d,a,delay=0,mode=0){
 this.notes.push({f,d,a,age:-delay,mode})
 }
 bell(f,v=.065,d=1.7,delay=0){
 this.voice(f,d,v,delay)
 this.voice(f*2.005,d*.52,v*.36,delay)
 this.voice(f*3.012,d*.27,v*.15,delay)
 this.voice(f,d*.93,v*.19,delay+.234)
 }
 cue(g){
 let p=this.prev,cave=g.s>21&&g.s<31
 if(!g.win&&!g.fall&&Math.floor(g.walk/Math.PI)>Math.floor(p.walk/Math.PI)){
 let f=g.s>36&&g.s<48?171:cave?422:284
 this.voice(f,.107,.051,0,1);this.voice(1230,.041,.022,0,1)
 if(cave)this.bell(f*1.5,.012,.92,.128)
 }
 if((g.sail>.24)!==(p.sail>.24))this.voice(89,.49,.09,0,2)
 if(!p.turn&&g.turn){this.voice(112,.27,.086,0,1)
 for(let j=0;j<18;j++)this.voice(209+j%3*36,.13,.047,.18+j*.116,1)
 this.bell(523,.064,1.25,2.32)}
 if(g.fall&&!p.fall)this.voice(540,.9,.14,0,1)
 if(!p.win&&g.win)[392,494,587,784,988,1175].forEach((f,j)=>this.bell(f,.081,2.8,j*.292))
 if(p.win<10.45&&g.win>=10.45)[523,659,784,988,1318,1568,2093].forEach((f,j)=>this.bell(f,.064,3.2,j*.175))
 if(p.s<21.2&&g.s>=21.2)[784,659,494].forEach((f,j)=>this.bell(f,.048,2.61,j*.37))
 this.prev={...g}
 }
 sample(g){
 let i=this.count++,r=this.rate,b=Math.round(.486*r)
 if(i%b===0){
 let j=Math.floor(i/b),key=[0,-5,-9,-7,0,-5,-4,-7][(j>>3)%8]
 const base=196*2**(key/12)
 if(j%8===0){this.voice(base*.5,5,.054,0,3);this.voice(base*1.5,4,.02,0,3)}
 const motif=[0,7,14,-1,12,7,-1,19,16,-1,14,7,12,-1,-1,-1,7,12,19,-1,16,14,12,-1,7,-1,2,7,14,-1,-1,-1]
 let m=motif[j%32]
 if(m>=0)this.bell(base*2**(m/12),g.win?.027:.044,2.1)
 }
 this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
 let noise=this.seed/2147483648-1
 this.lo+=(noise-this.lo)*2100/r;this.hi+=(noise-this.hi)*430/r
 let out=(this.lo-this.hi)*(.032+.054*g.sail+.011*Math.sin(i/r*1.8))
 for(let j=this.notes.length-1;j>=0;j--){
 let n=this.notes[j],a=n.age+=1/r
 if(a<0)continue
 if(a>n.d){this.notes.splice(j,1);continue}
 let u=a/n.d,phase=TAU*n.f*a
 if(n.mode===3)out+=n.a*Math.sin(phase+.21*Math.sin(5*a))*Math.sin(Math.PI*u)
 else if(n.mode===2)out+=n.a*this.lo*Math.sin(Math.PI*u)*(1+.7*Math.sin(46*a))
 else out+=n.a*Math.min(1,a*420)*Math.exp(-5*u)*(n.mode===1?.65*Math.sin(phase*(1-.43*u))+.32*noise:Math.sin(phase))
 }
 return Math.tanh(1.62*out)
 }
}
export function player(get){
 let ctx,node,score,on=true
 function enable(){
 if(!on)return
 if(!ctx){
 const AC=window.AudioContext||window.webkitAudioContext
 if(!AC)return
 ctx=new AC();score=new Score(ctx.sampleRate)
 node=ctx.createScriptProcessor(1024,0,1)
 node.onaudioprocess=e=>{
 let g=get(),data=e.outputBuffer.getChannelData(0)
 if(!g||!on){data.fill(0);return}
 score.cue(g)
 for(let j=0;j<data.length;j++)data[j]=score.sample(g)
 }
 node.connect(ctx.destination)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 return {enable,reset(){if(ctx)score=new Score(ctx.sampleRate)},toggle(){on=!on;if(on)enable();else if(ctx)ctx.suspend();return on}}
}
