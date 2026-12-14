// Local PCM synthesis, shared by the player and the WAVE exporter.
const Score=(()=>{
 const rate=24000,TAU=Math.PI*2,{sin,cos,exp,pow,min,max}=Math;
 const pitch=k=>440*pow(2,(k-69)/12);
 function strike(a,t,key,amp,dur,type=0){
 let freq=pitch(key),start=Math.round(t*rate),end=min(start+Math.floor(dur*rate),a.length);
 let attack=type===1?.32:type===2?.001:.009;
 for(let i=start;i<end;i++){
 let u=(i-start)/rate,x=TAU*freq*u,p=u/dur;
 let e=min(1,u/attack)*(1-p);
 let z=type===1?(sin(x+.13*sin(u*19))+sin(x*1.004)*.48+sin(x*2)*.27+sin(x*3.005)*.13)*e*e:
 type===2?(sin(x+7*sin(x*.37)*exp(-42*u))+.34*sin(2.85*x))*exp(-6*p)*e:
 (sin(x)+.52*sin(2.003*x)*exp(-4*p)+.28*sin(4.011*x)*exp(-10*p)+.12*sin(6.82*x)*exp(-11*p))*exp(-3*p)*e;
 a[i]+=amp*z
 }}
 const register=[[45,53],[50,65],[53,69],[57,72],[60,77],[62,81]];
 const chords=[[38,45,53,57,64,69],[34,41,50,57,60,65],[41,48,53,60,64,69],[36,43,52,55,62,67],[31,38,46,53,57,62],[34,41,50,53,60,65],[33,40,48,55,60,64],[36,43,52,57,62,67],[34,41,50,57,60,65],[38,45,53,57,64,69]];
 function generate(mode){
 let len=rate*(mode==='manual'?8:40),sea=new Float32Array(len),music=new Float32Array(len),mech=new Float32Array(len);
 let r=68324,a=0,b=0;
 for(let i=0;i<len;i++){
 let t=i/rate,x=(r=r*16807%2147483647)/1073741824-1;
 a+=.027*(x-a);b+=.27*(x-b);
 sea[i]=(.28*a+.035*b)*(.76+.27*sin(t*TAU/4)+.21*cos(t*TAU/8))+.012*sin(55*t*TAU)+.008*sin(82.5*t*TAU);
 }
 if(mode==='film'){
 for(let j=0;j<24;j++){
 let t=j<15?j*1.21:18.1+(j-15)*.65;
 if(t<24){strike(mech,t,39,.103,.63,2);strike(mech,t+.038,73,.041,.51,2)}
 }
 for(let j=0;j<9;j++)strike(mech,j*2.1+.63,33+7*(j%2),.067,4,1);
 strike(mech,18,28,.29,2.3,2);strike(mech,19.92,81,.09,3.65);
 for(let j=0;j<6;j++){let t=20.12+.6*j;for(let k of register[j])strike(mech,t+.018,k,.044,2.4);strike(mech,t,[50,57,62,65,69,76][j],.114,4);strike(mech,t+.06,[62,69,74,77,81,88][j],.047,3)}
 }
 if(mode!=='manual'){
 let start=mode==='film'?24:0;
 for(let n=0;n<(40-start)/4;n++){
 let row=chords[mode==='film'?[0,1,3,9][n]:n],t=start+4*n;
 row.forEach((key,j)=>strike(music,t+j*.032,key,.101/(1+j*.25),6.7,1));
 strike(music,t,row[0]-12,.112,4.75,1);
 let notes=n%2?[4,3,5,2,4,1]:[2,3,4,5,3,4];
 notes.forEach((k,j)=>strike(music,t+[0,.5,1,1.75,2.5,3][j],row[k]+(j%3?12:0),.084-j*.004,3.36));
 strike(music,t+2,row[1],.075,2.75);
 }}
 return [sea,mech,music]
 }
 // Cutoff, stage pan, early reflection amount, surf, mechanism, organ.
 const seats=[[7100,0,.21,.76,.88,.85],[2850,.36,.34,.46,1,.83],[8200,0,.13,1.64,.73,.92],[1640,-.43,.51,.42,.57,.72]];
 function render(tracks,seat,loop=false){
 let [hz,pan,wet,w,m,o]=seats[seat],len=tracks[0].length;
 return [0,1].map(side=>{
 let y=0,a=new Float32Array(len),k=1-exp(-TAU*hz/rate),p=Math.sqrt(1+(side?pan:-pan)),d=side?3917:3043;
 for(let i=0;i<len;i++){
 let x=tracks[0][i]*w+(tracks[1][i]*m+tracks[2][i]*o)*p;
 y+=(x-y)*k;
 let echo=i>d?a[i-d]:0,late=i>8411?a[i-8411]:0;
 let fade=loop?1:min(1,i/4200,(len-i)/30000);
 a[i]=Math.tanh(1.45*y+wet*(echo+.57*late))*fade
 }
 return a
 })}
 return {generate,render,rate,strike,register}
})();
if(typeof module!=='undefined')module.exports=Score;
