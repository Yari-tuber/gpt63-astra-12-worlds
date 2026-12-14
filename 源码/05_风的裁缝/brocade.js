// All paths are drawn in loom coordinates. R = gilt, G = kingfisher silk, B = cinnabar.
function randomStream(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
function brocade(){
 const cv=document.createElement('canvas');cv.width=3072;cv.height=2560;
 const c=cv.getContext('2d'),r=randomStream(573),tau=Math.PI*2;
 c.scale(1.28,1.28);c.lineJoin='round';c.lineCap='round';
 const gold='#ff0000',bronze='#ac1200',dark='#000500',blue='#007500',jade='#00be00',red='#1000fb';
 function path(d,s=gold,w=4,f=null){let p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
 function line(x,y,X,Y,s=gold,w=3){path('M'+[x,y]+'L'+[X,Y],s,w)}
 function circle(x,y,R,s=gold,w=3,f=null){c.beginPath();c.arc(x,y,R,0,tau);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
 function rect(x,y,w,h,f,s,k=3){if(f){c.fillStyle=f;c.fillRect(x,y,w,h)}if(s){c.strokeStyle=s;c.lineWidth=k;c.strokeRect(x,y,w,h)}}
 function local(x,y,s,fn,sy=s){c.save();c.translate(x,y);c.scale(s,sy);fn();c.restore()}
 rect(0,0,2400,2000,'black');
 c.save();c.beginPath();c.rect(94,94,2212,1812);c.clip();
 for(let i=0;i<490;i++){let x=r()*2400,y=r()*1070,a=r()**3*3.8+.5;circle(x,y,a,null,0,i%3?bronze:gold);if(i%17===0){line(x-9,y,x+9,y);line(x,y-10,x,y+10)}}
 // Solar medallion and radiating couching stitches
 local(1070,579,1,()=>{
  for(let i=0;i<120;i++){c.rotate(tau/120);line(0,223,0,i%5?232:257,bronze,i%5?2:4)}
  circle(0,0,212,gold,6);circle(0,0,199,gold,3,red);
  for(let y=-194;y<198;y+=5){let x=Math.sqrt(196**2-y*y);line(-x,y,x,y,'#4700c9',2)}
  circle(0,0,184,'#ba0045',2)
 });
 function peak(x,y,w,h,g,ink){
  local(x,y,w/400,()=>{
   let points=[];
   for(let i=-80;i<=80;i++){let t=i/80;let v=Math.abs(t)**.8+Math.sin(t*12)*.058+Math.sin(t*37)*.025+Math.cos(t*90)*.011+r()*.042;points.push([t*400,v*600])}
   path('M'+points.join('L')+'L400 1750H-400Z',null,0,g);
   for(let k=0;k<32;k++){
    let d='';for(let i=0;i<points.length;i++){let [a,b]=points[i];d+=(i?'L':'M')+[a+k*(1.8+Math.sin(i/18)*2),b+k*(9+3*Math.sin(i/13+k/8))+k*k*.43]}
    path(d,k===0?ink:k%6?blue:bronze,k?1.6:5)
   }
  },h/600)
 }
 for(let a of [[190,590,620,680],[654,393,480,690],[1975,322,565,820],[1640,534,466,637],[2170,608,380,550],[388,695,490,542],[882,772,660,520]])peak(...a,'#002c00',bronze);
 function cloud(x,y,s){
  local(x,y,s,()=>{
   for(let j=0;j<3;j++)local(0,0,1-j*.105,()=>path('M-370 16 H-75 C-114 9 -100 -29 -68 -26 C-45 -75 25 -70 30 -22 C55 -50 99 -29 83 0 H252 M-260 33 H120 Q156 34 151 17 H371',j?bronze:gold,j?2:4),1-j*.26)
  })
 }
 for(let a of [[320,354,1.06],[715,628,.79],[1670,342,1],[2180,705,1.2],[1430,759,.73],[231,910,.8],[1614,560,.52]])cloud(...a);
 // Flock in flight
 for(let [x,y,s] of [[641,293,1],[775,245,.69],[831,307,.5],[1668,214,.6],[1790,281,.7],[978,551,.85],[1050,508,.47]])local(x,y,s,()=>path('M-71 -9 Q-37 -15 0 12 Q23 -27 76 -26 Q33 -17 6 20 L24 16 27 20 -3 27 Q-40 -5 -71 -9Z',gold,2,gold))
 function hall(x,y,s,n=1,wide=1){
  local(x,y,s,()=>{
   const height=n*95;
   if(n>1){line(0,-height-144,0,-height,gold,6);for(let i=0;i<6;i++)circle(0,-height-73-i*10,10-i,null,0,gold)}
   for(let j=0;j<n;j++)local(0,-95*j,1-j*.064,()=>{
    rect(-73,-68,146,68,j%2?dark:'#003a00',gold,4);
    for(let i=-60;i<=60;i+=20){
     rect(i-4,-46,8,29,i%40?bronze:red,gold,2);line(i+10,-56,i+10,-1,gold,2.4)
    }
    rect(-86,-8,172,9,dark,gold,3);
    for(let i=-80;i<=80;i+=16)line(i,-21,i,-6,gold,2.3);
    line(-84,-18,84,-18,gold,2.5);
    let top=j===n-1;
    path('M-126 -83 Q-98 -64 -40 -101 L'+(top&&n>1?'0 -154 40 -101':'-35 -108 35 -108 40 -101')+' Q98 -64 126 -83 Q108 -58 73 -54 H-73 Q-108 -58 -126 -83Z',gold,5,dark)
    for(let i=-9;i<=9;i++){let t=i/9;line(104*t,-64,65*t,-95+15*Math.abs(t),i%3?bronze:gold,2.6)}
    path('M-123 -81 Q-84 -61 0 -74 Q84 -61 123 -81',gold,3)
    for(let f of [-1,1]){line(f*105,-67,f*105,-43);circle(f*105,-41,5,gold,2,red)}
   },1)
  },s)
 }
 function cliff(x,y,w,h){
  local(x,y,1,()=>{
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#007200');g.addColorStop(1,'#001400');
   let d='M0 '+h+'L0 0';for(let i=1;i<=30;i++)d+='L'+[i*w/30,r()*22];path(d+'V'+h+'Z',bronze,4,g);
   for(let i=0;i<w;i+=5+r()*6){let z=r()*h*.64;path('M'+[i,18]+'l-6 34 8 11 -14 '+z+' 3 '+z*.4,i%5<2?blue:bronze,2)}
  })
 }
 for(let i=0;i<15;i++){let x=i*161+92,y=1056+94*Math.cos(x/222);hall(x,y,.55+r()*.35,i%5===1?3:1)}
 cliff(40,1060,2310,525);
 hall(1362,1082,1.09,5);hall(1110,1095,.87,2,1.4);hall(1681,1117,1,2,1.42);
 hall(588,1138,.84,4);hall(820,1134,1.04,1,1.3);hall(2096,1069,.85,3);
 for(let j=0;j<3;j++){
  let x=50;
  while(x<2300){
   let w=148+r()*174,y=1150+j*138+60*Math.sin(x/191+j)+r()*90;
   if(j<2||x<685||x>1590){
    cliff(x,y,w+25,333);hall(x+w*.53,y,.69+r()*.37,r()<.22?2:1,w/183)
   }
   x+=w
  }
 }
 // River, arched stone causeway and lantern piers
 path('M20 1570H2390V2000H20Z',null,0,dark)
 for(let i=0;i<510;i++){let x=r()*2400,y=1552+r()*410;line(x,y,x+8+r()*129,y,(x>800&&x<1540&&r()<.48)?bronze:blue,r()*3+1)}
 local(1190,1593,1,()=>{
  path('M-680 0 Q0 -494 680 0 L490 0 Q408 -173 330 0 H275 C204 -255 -204 -255 -275 0 H-330 Q-408 -173 -490 0 Z',gold,7,'#003400');
  for(let j of [0,12,39])path('M-680 '+(-j)+' q680 -494 1360 0',gold,4)
  for(let i=-16;i<=16;i++){let x=i*40,y=247*(x*x/680**2-1);line(x,y,x,y-46,gold,5);circle(x,y-47,5,gold,2,gold)}
  path('M-267 10 C-200 -236 200 -236 267 10',bronze,3)
 })
 for(let [x,y,s] of [[1779,1760,.7],[846,1694,.42],[1400,1834,.45]])local(x,y,s,()=>{
  path('M-117 -23 Q0 -11 128 -30 L91 0 H-77Z M-54 -21 Q-16 -105 50 -24Z',gold,5,dark);line(11,-57,11,-163,gold,5);path('M17 -158 L92 -60 H16Z',gold,4,red)
 })
 function pine(x,y,s,f){
  local(x,y,s*f,()=>{
   path('M-36 49 Q-70 -84 32 -201 Q97 -272 61 -400 Q100 -279 51 -202 Q-37 -97 11 52Z',gold,5,dark)
   for(let j=0;j<10;j++){
    let Y=-112-j*34,X=(j%2?-1:1)*(220-j*14)*r()+55;
    line(j<3?-4:65,Y+58,X,Y,bronze,8);
    for(let i=0;i<28;i++){
     let a=X+(r()-.5)*(206-j*9),b=Y-r()*36+Math.abs(a-X)*.17;
     path('M'+[a-22,b]+'q17 -28 44 1Z',r()<.35?gold:jade,2.7,dark)
    }
   }
  },s)
 }
 for(let f of [-1,1])local(f===1?0:2400,0,f,()=>{
  peak(180,1476,625,555,dark,gold);
  pine(245,1644,1.43,1);pine(492,1765,.88,1);pine(160,1870,1,-1);
  cloud(393,1808,.95)
 },1)
 c.restore();
 // Woven key fret & double selvedge
 for(let d of [12,23,77,88,103])rect(d,d,2400-2*d,2000-2*d,null,d===23||d===88?gold:bronze,d===23?8:4)
 for(let i=0;i<4;i++){
  for(let j=0;j<(i%2?1900:2300);j+=50)local(j+51,50,1,()=>path('M-25 -16 H14 V6 H-4 V-5 H4 M25 16 H-15 V-6 H-25 M25 16 V-16 H15',bronze,4));
  local(135,135,1,()=>path('M-26 140 V-26 H140 M-26 57 H31 V31 H57 V-26 M-26 29 H2 V2 H29 V-26',gold,6))
  c.translate(i%2?2000:2400,0);c.rotate(Math.PI/2)
 }
 return cv
}
