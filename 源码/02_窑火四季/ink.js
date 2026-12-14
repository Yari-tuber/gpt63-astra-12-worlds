// All distances in the scroll are brush units (760 per metre).
const Ink = (() => {
 const W=8192,P=W/3,H=2304, top=1390, PI=Math.PI, {sin,cos,abs,pow}=Math;
 let c, seed, rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296), r=(a,b)=>a+(b-a)*rand();
 const pick=a=>a[Math.floor(rand()*a.length)];
 function sheet(w,h,scale=1){let a=document.createElement('canvas');a.width=w;a.height=h;c=a.getContext('2d'); c.scale(scale,scale);c.lineCap=c.lineJoin='round';return a}
 function path(v){c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))}
 function fill(v,col,a=1){path(v);c.fillStyle=col;c.globalAlpha=a;c.fill()}
 function line(v,col,w=1,a=1){path(v);c.lineWidth=w;c.strokeStyle=col;c.globalAlpha=a;c.stroke()}
 function dot(x,y,w,h,col,a=1,t=0){c.beginPath();c.ellipse(x,y,w,h,t,0,2*PI);c.fillStyle=col;c.globalAlpha=a;c.fill()}
 const black='#07294e',blue='#134780', mid='#23609b',pale='#6391b5', white='#faf9ef';
 function rough(x,y,u,v,amp,n=5){if(n===0)return [[x,y],[u,v]];let h=(x+u)/2+r(-amp,amp)*.4,k=(y+v)/2+r(-amp,amp);return rough(x,y,h,k,amp*.54,n-1).slice(0,-1).concat(rough(h,k,u,v,amp*.54,n-1))}
 // Split bristles leave narrow channels between neighbouring strokes.
 function dry(x,y,u,v,w,col,a){
 let dx=u-x,dy=v-y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
 for(let i=0;i<9;i++){let f=r(-.5,.5)*w,h=r(.33,1.09),b=r(-2,2),k=x+dy*f,l=y-dx*f;
 line([[k,l],[k+(u-x)*.35+b,l+(v-y)*.35+b],[k+(u-x)*h+dy*b,l+(v-y)*h]],col,w*r(.025,.17),a*r(.2,.92))}
 }
 function pine(x,y,s,col){
 c.save();c.translate(x,y);c.scale(s,s);let lean=r(-17,16);
 let a=[[0,0],[lean*.6,-37],[lean*.4,-53],[lean,-108]];
 line(a,col,4,.89);line(a,white,1,.39);
 for(let i=0;i<9;i++){let k=i%2?1:-1,h=i/10,u=lean*(.5+h*.46),v=-30-h*83,b=u+k*(1-h)*r(25,65),g=v-r(6,22);
 line([[u,v],[b-k*6,g+5],[b,g-3]],col,2.1);
 for(let j=0;j<6;j++){let m=b+r(-19,19),n=g+r(-6,6);dot(m,n,r(5,19),r(2,6),col,.82,r(-.23,.23));for(let z=0;z<5;z++)line([[m,n],[m+r(-14,14),n-r(2,10)]],col,1.1,.85)}
 }c.restore()
 }
 function ridge(x,y,w,h,depth){
 let col=[pale,mid,blue,black][depth], pts=[],k=r(-.22,.22);
 for(let i=0;i<=18;i++){let z=i/9-1,hh=h*(1-pow(abs(z),r(.48,1.6)))*r(.72,1.1);let m=x+z*w+k*hh,n=y-hh;
 if(i){let [u,v]=pts[pts.length-1];pts.push(...rough(u,v,m,n,w*.052,4).slice(1))}else pts.push([m,n])}
 let g=c.createLinearGradient(x,y-h,x,y);g.addColorStop(0,col);g.addColorStop(.66,[ '#d8e4e8','#a9c5dc','#739fbe','#305f90'][depth]);g.addColorStop(1,'#f4f5ee');
 fill(pts,g,[.45,.72,.88,1][depth]);line(pts,col,r(.6,2),.49);
 c.save();c.clip();
 for(let i=0;i<pts.length;i+=2){let [u,v]=pts[i],len=r(.06,.8)*(y-v),q=u-k*len-len*.24;
 if(i%6===0)fill([[u-20,v-9],[u+24,v+7],[q+r(-20,20),v+len],[u-7,v+len*.26]],i%4?col:white,r(.04,.24));
 if(depth>0)dry(u,v,q,v+len,r(3,21),i%8===0?white:col,r(.23,.75));
 if(depth>0&&i%4===0)line(rough(u,v,q,v+len*.65,9,3),col,r(.45,2.6),.33);
 }
 c.restore();
 for(let i=4;i<pts.length-3;i+=4){
 let [u,v]=pts[i];if(rand()<.58){for(let j=0;j<6;j++)dot(u+r(-10,10),v+r(-5,7),r(.8,4),r(.6,3.3),col,r(.2,.86))}
 if(rand()<.06*depth&&v<y-h*.32)pine(u,v,r(.05,.2)*depth,col)}
 }
 function pavilion(x,y,s,n){
 c.save();c.translate(x,y);c.scale(s,s);
 for(let j=0;j<n;j++){let w=46-4*j,b=-34*j;
 fill([[-w*.68,b],[-w*.65,b-30],[w*.65,b-30],[w*.68,b]],white);
 for(let i=-3;i<=3;i++)line([[w*i*.214,b],[w*i*.214,b-25]],black,3);
 let roof=[[-w-8,b-38],[-w+2,b-31],[-w*.55,b-33],[0,b-56],[w*.56,b-33],[w,b-31],[w+8,b-38],[w,b-25],[0,b-20],[-w,b-25]];
 fill(roof,black);line(roof,blue,2);line(roof.slice(0,7),white,1.8,.95);
 for(let k=-5;k<=5;k++)line([[k*w*.09,b-53+abs(k)*4],[k*w*.18,b-27]],white,1,.45)
 }line([[0,-34*n-12],[0,-34*n-43]],black,3);dot(0,-34*n-29,4,5,black);c.restore()
 }
 const arch=x=>140*(x/480)**2;
 function bridge(){
 let deck=[],base=[];for(let i=-480;i<=480;i+=4){deck.push([i,arch(i)]);base.push([i,40+146*(i/385)**2])}
 let v=deck.concat([[480,199],[390,194]],base.filter(([x])=>abs(x)<398).reverse(),[[-480,197]]);
 fill(v,blue);line(v,black,4);
 c.save();c.clip();
 for(let i=-480;i<480;i+=12){let h=arch(i);dry(i,h+2,i-r(-8,8),h+78,12,pick([black,mid,white]),.65)}
 for(let i=-400;i<=400;i+=20){let h=40+146*(i/385)**2;line([[i,h],[i+i*.035,h-18]],white,1.6,.82)}
 c.restore();line(base.filter(([x])=>abs(x)<397),black,9,.73);
 for(let l of [0,7,12])line(deck.map(([x,y])=>[x,y+l]),l===7?white:black,l===0?5:2,.91);
 for(let i=-473;i<475;i+=43){
 let h=arch(i),b=arch(i+43);
 line([[i,h],[i,h-33]],black,6);dot(i,h-34,4.3,5,blue);line([[i+1,h],[i+1,h-29]],white,1.8,.86);
 for(let k of [11,23])line([[i,h-k],[i+43,b-k]],blue,k===23?4:2,.97)
 }
 for(let i=0;i<370;i++){let x=r(-480,480),y=387-arch(x)+r(-27,21);line([[x,y],[x+r(1,36),y+r(-2,2)]],blue,r(.6,3.8),r(.06,.28))}
 }
 function boat(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 fill([[-71,-9],[58,-7],[77,-14],[49,0],[-53,1]],black);
 fill([[-22,-10],[-14,-27],[22,-30],[36,-11]],blue);line([[-19,-10],[-9,-24],[22,-27]],white,2);
 line([[-41,-9],[-39,-37],[-36,-24],[-48,-25],[-72,8]],black,3);dot(-39,-40,4,5,black);
 for(let j=0;j<30;j++){let z=r(-59,40),b=r(4,29);line([[z,b],[z+r(3,45),b]],blue,2,.3)}c.restore()
 }
 // Regenerate the same plum skeleton for the four pigment passes.
 function plum(x,y,s,flip,season){
 c.save();c.translate(x,y);c.scale(flip*s,s);let ends=[];
 function branch(x,y,ang,len,w,n){
 let a=ang+r(-.34,.34),u=x+cos(a)*len,v=y+sin(a)*len,m=(x+u)/2+r(-8,8),b=(y+v)/2+r(-6,6);
 if(season<0){line([[x,y],[m,b],[u,v]],black,w);let rng=seed;dry(x,y,u,v,w*.86,mid,.77);seed=rng;line([[x-w*.28,y],[m-w*.23,b],[u-w*.32,v]],white,w*.095,.61)}
 if(n<=2)ends.push([u,v,x,y]);
 if(n>0){branch(u,v,a+r(-.39,.31),len*r(.63,.92),w*.68,n-1);branch(m,b,a+(rand()<.5?-1:1)*r(.48,1.05),len*r(.55,.92),w*.51,n-1)}
 }
 // Keep branch randomness independent from the brush.
 let state=seed;branch(0,0,-1.71,107,33,7);seed=state;
 if(season>=0){for(let [u,v,x,y] of ends){
 if(season===0){if(rand()<.64)line([[x,y-3],[u,v-4]],'#fefeff',r(3,8),.95);continue}
 let col=pick([[],['#c33844','#e77368','#ffbca1','#95182c'],['#03545b','#447a62','#356d56','#779353'],['#af271b','#dd4e21','#ed802a','#8c191e']][season]);
 let z=season===1?1:1.6;
 for(let j=0;j<7;j++){let h=u+r(-13,13)*z,k=v+r(-12,12)*z;
 dot(h,k,r(2,7)*z,r(2,5),col,r(.56,1),r(-2,2));if(j%3===0)dot(h+1,k-2,2,1.7,'#ffdb90',.83)}
 }}
 c.restore()
 }
 function trees(i,season){seed=991+i*113;plum(592,116,1.2,1,season);seed=72+i;plum(737,104,.76,-1,season);seed=321+i;plum(-624,115,.81,-1,season);seed=123+i;plum(-845,108,1.31,1,season)}
 function landscape(){
 seed=1723;let a=sheet(W,H);c.fillStyle='#f6f6ee';c.fillRect(0,0,W,H);c.translate(0,top);
 for(let i=0;i<3;i++){
 c.save();c.translate(P*(i+.5),0);c.beginPath();c.rect(-P/2-1,-top,P+2,H);c.clip();
 seed=423+((i+3)%3)*81;
 for(let k=0;k<10;k++)ridge(-1490+k*330,r(-120,74),r(320,760),r(490,980),0);
 for(let k=-2;k<=2;k++)ridge(k*540+r(-160,160),r(-50,120),r(310,610),r(390,760),1);
 ridge(-750,125,640,880,2);ridge(-372,76,299,487,2);ridge(792,132,607,790,2);
 let g=c.createLinearGradient(0,-500,0,166);g.addColorStop(0,'#f8f8ed00');g.addColorStop(.69,'#f8f8efe7');g.addColorStop(1,'#c9dfe680');
 c.globalAlpha=1;c.fillStyle=g;c.fillRect(-1400,-500,2800,710);
 for(let k=0;k<128;k++){let y=r(-633,36);dot(r(-1300,1300),y,r(70,400),r(2,16),white,r(.05,.24),-.042)}
 for(let k=0;k<1000;k++){let x=r(-1470,1400),y=r(151,820);line([[x,y],[x+r(6,180),y+r(-4,2)]],pick([pale,blue,white]),r(.6,3.5),r(.07,.34))}
 boat(-281,281,.78);boat(187,430,1.25);boat(819,321,.88);
 for(let j=0;j<9;j++){let x=13+j*24,y=-242-abs(j-5)*r(8,17),s=r(5,12);line([[x-s,y-s*.62],[x-s*.3,y-s*.4],[x,y],[x+s*.34,y-s*.74],[x+s,y-s]],black,2.3,.9)}
 pavilion(-505,-87,.67,4+i%3);pavilion(838,-120,1.3,2);
 for(let k of [-1,1]){
 ridge(k*1108,173,695,623,2);ridge(k*668,164,359,270,2);
 for(let j=0;j<14;j++)pine(k*r(520,1160),r(27,135),r(.56,2.1),blue)
 }
 bridge();
 for(let k of [-1,1]){
 for(let j=0;j<7;j++){let x=k*(527+154*j);ridge(x,211,r(100,212),r(70,148),3)}
 for(let j=0;j<85;j++){let x=k*r(447,1420),y=r(139,219);dry(x,y,x+r(6,87),y-r(2,11),r(3,19),pick([white,black,mid]),.65)}
 for(let j=0;j<3;j++)pine(k*(775+j*208),122,r(1.5,3.72),black)
 dry(k*466,133,k*1222,128,16,black,.74)
 }
 trees((i+3)%3,-1);
 for(let k=-3;k<=3;k++)ridge(k*437,973,510,k===0?335:r(360,629),3);
 for(let j=0;j<15;j++)pine(r(-1350,1350),r(594,903),r(.6,2.84),black)
 for(let k of [-1,1]){
 let g=c.createLinearGradient(k*(P/2-280),0,k*(P/2-1),0);g.addColorStop(0,'#f6f6ee00');g.addColorStop(1,'#f6f6ee');
 c.fillStyle=g;c.globalAlpha=1;c.fillRect(k*(P/2-282),-top,k*287,H)}
 c.restore()}
 for(let i=0;i<=3;i++){
 c.save();c.translate(i*P,0);seed=323+i%3;
 ridge(0,103,333,634,1);ridge(-76,173,223,448,2);
 for(let k=-4;k<=4;k++){let x=k*57;ridge(x,230,r(55,149),r(95,146),3);dry(x-54,130,x+77,130,18,black,.91)}
 for(let k=-1;k<=1;k++)ridge(k*109,990,374,r(360,593),3);c.restore()}
 return a
 }
 function leaves(s){let a=sheet(3072,432,.375);for(let i=0;i<3;i++){c.save();c.translate((i+.5)*P,815);trees(i,s);
 if(s===0){for(let sign of [-1,1])for(let j=0;j<138;j++){let x=sign*r(470,1000),y=r(119,140)+9*sin(x*.027);dry(x,y,x+sign*r(13,83),y-5,r(3,16),'#fffef7',.95)}}
 c.restore()}return a}
 function walker(){
 let a=sheet(256,320),ctx=c;
 return {a,draw(t,wind){
 c=ctx;c.resetTransform();c.clearRect(0,0,256,320);
 let p=2*PI*t,step=sin(p),up=3*abs(step);
 c.translate(128,286);c.scale(2.14,2.14);
 for(let j of [-1,1]){let x=j*step*20,y=-Math.max(0,cos(p)*j)*9;
 line([[0,-47-up],[7+x*.46,-24-up],[x,y-3],[x+8,y-2]],black,7);line([[x*.5+4,-17],[x,y-4]],'#728595',3)}
 c.translate(0,-up);
 fill([[-10,-87],[11,-85],[17,-58],[24,-39],[-9,-24],[-33,-29],[-21,-41]],black);
 fill([[-10,-84],[6,-83],[-5,-51],[-25,-33]],blue);line([[-19,-39],[1,-65],[7,-83]],pale,1.6);
 line([[42+step*8,-78],[32-step*13,up]],'#5b3523',2.3);line([[7,-78],[18,-55],[40+step*4,-65]],black,8);
 dot(39+step*4,-65,4,4,'#92421f');dot(7,-93,11,15,'#542e21');dot(14,-93,5,8,'#d99c62');
 fill([[-23,-95],[4,-115],[35,-98],[10,-96]],'#362923');fill([[-21,-97],[4,-115],[32,-99]],'#b0844b');
 for(let i=-18;i<=28;i+=5)line([[4,-114],[i,-98]],'#653c25',1,.86);
 line([[-23,-95],[34,-98]],black,2.5);
 fill([[-3,-87],[-26,-84],[-48,-90+wind],[-55,-85+wind],[-46,-83+wind],[-22,-78],[1,-82]],'#dc2a12');
 dot(-19,-69,20,23,'#871711');dot(-21,-72,18,20,'#e52e10');dot(-24,-76,11,14,'#ff471a');line([[-31,-86],[-19,-75],[-17,-53]],'#9c140b',2);
 line([[-34,-77],[-29,-85],[-17,-88]],'#ff9863',1.6);
 }}
 }
 function pattern(){
 let a=sheet(2304,1152,.75);seed=884;
 c.fillStyle='#f7f6ec';c.fillRect(0,0,3072,1536);
 function band(y,h,col=blue){c.fillStyle=col;c.globalAlpha=1;c.fillRect(0,y,3072,h)}
 for(let j of [48,147,881,980,1132,1480]){band(j,10);band(j+15,3);band(j+26,4)}
 band(85,52);band(910,67);band(1168,38);
 for(let j=0;j<48;j++){let x=j*64;line([[x,125],[x+50,125],[x+50,94],[x+13,94],[x+13,111],[x+34,111]],white,5);
 for(let i=0;i<3;i++){let v=[];for(let b=0;b<=16;b++)v.push([x+b*4,936+i*9+14*sin(b*PI/8)]);line(v,white,3)}
 dot(x+16,1187,7,7,white)}
 for(let j=0;j<16;j++){let x=j*192+96;c.save();c.translate(x,0);
 for(let k of [-1,1]){
 c.save();c.scale(k,1);
 line([[0,191],[22,250],[41,264],[47,297],[85,314],[78,384],[21,485],[0,578]],blue,8);
 let v=[];for(let i=0;i<51;i++){let t=i*.16;v.push([39+(.8*i+3)*cos(t),354+(.9*i+4)*sin(t)])}line(v,blue,10);
 for(let i=0;i<10;i++)dry(4,485-i*12,10+i*2,378-i*6,7,blue,.9);
 line([[0,606],[39,658],[84,687],[93,779],[91,874]],blue,9);
 fill([[0,632],[47,715],[72,822],[43,793],[0,874]],blue,.84);
 line([[0,655],[28,715],[39,805]],white,5);
 fill([[0,1228],[86,1293],[78,1445],[0,1466]],blue,.96);
 for(let i=0;i<5;i++)line([[5,1256],[21+i*10,1331],[6,1444]],white,3,.8);
 c.restore()}
 dot(0,317,13,23,blue);dot(0,220,7,10,blue);dot(0,515,8,14,blue);dot(0,935,6,6,white);c.restore()}
 return a}
 function mark(){
 let a=sheet(1536,320);c.strokeStyle=blue;c.lineWidth=5;
 c.strokeRect(17,18,1502,284);c.lineWidth=12;c.strokeRect(36,36,1464,248);
 // Hand-cut seal strokes. No dependency on a local Chinese font.
 const glyphs=[
 [[[6,50],[35,48],[94,48]]],
 [[[47,6],[53,11]],[[10,30],[12,17],[89,17],[85,28]],[[36,23],[20,34]],[[64,23],[81,33]],[[32,35],[19,53]],[[30,42],[79,42]],[[9,60],[92,60]],[[51,42],[51,85]],[[18,70],[18,88],[82,88],[82,70]]],
 [[[49,7],[49,37],[43,60],[32,77],[9,92]],[[48,44],[56,62],[71,80],[92,90]],[[17,26],[29,47]],[[82,24],[63,46]]],
 [[[8,91],[8,14],[90,14],[90,90]],[[9,83],[89,83]],[[39,15],[38,43],[32,57],[19,68]],[[59,15],[59,57],[66,63],[80,63]]],
 [[[9,82],[9,16],[37,16],[37,79]],[[10,45],[36,45]],[[10,74],[36,74]],[[45,30],[94,30]],[[77,7],[77,85],[72,91],[60,87]],[[48,48],[58,65]]],
 [[[10,88],[10,32]],[[50,6],[50,84]],[[11,84],[89,84],[89,31]],[[89,80],[89,90]]]
 ];
 glyphs.forEach((glyph,i)=>{c.save();c.translate(118+i*225,74);c.scale(1.72,1.87);
 glyph.forEach(v=>{line(v,black,5.4,.96);line(v,mid,2.4,.33)});c.restore()});
 for(let x of [82,1454])for(let y of [87,160,233])dot(x,y,11,11,blue)
 return a}
 return {landscape,leaves,walker,pattern,mark}
})();
