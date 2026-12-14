// Back-painted horizon of the imaginary island. All silhouettes are constructed here.
function panorama(canvas,W,H,horizon,offset,clock){
 const c=canvas.getContext('2d'),u=W/1600
 c.setTransform(u,0,0,u,offset, horizon-294*u)
 let seed=186
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const rect=(color,...a)=>{c.fillStyle=color;c.fillRect(...a)}
 function fill(col,p){
  c.beginPath();for(const xy of p)c.lineTo(...xy);c.closePath();c.fillStyle=col;c.fill()
 }
 function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 function grad(ya,yb,stops){let g=c.createLinearGradient(0,ya,0,yb);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
 rect(grad(-90,300,['#344e80','#7978a0','#d77f89','#ffab78','#ffeaa7']),-3000,-5000,8000,5400)
 const sx=1150,sy=Math.max(104,294-(horizon-50*u)/u)
 let g=c.createRadialGradient(sx,sy,1,sx,sy,500)
 ;['#fffed9','#ffcb71bb','#ffa15b66','#ff936600'].forEach((s,i)=>g.addColorStop([0,.15,.54,1][i],s))
 rect(g,400,-430,1500,810)
 for(let j=0;j<56;j++){
  let x=r()*2300-340,y=r()*254-68,w=r()*190+12
  const p=[]
  for(let k=0;k<35;k++)p.push([x+w*k/33,y-(2+4*r()+7*Math.sin(k*.21)**2)*Math.sin(k/35*3.14)])
  p.push([x+w*.75,y+1],[x+w*.38,y+3])
  fill(y>88?'#fff0bd54':r()>.5?'#ffbf9f66':'#82547d42',p)
 }
 circle(sx,sy,41,'#fffed7')
 for(let i=0;i<9;i++)rect('#ffcc8677',sx-72+r()*80,sy+18+i*6,70+r()*110,1+r()*3)
 rect(grad(294,448,['#ffbb85','#d38274','#425879','#183350']),-3500,294,9000,7000)
 for(let i=0;i<1550;i++){
  let x=r()*2600-480,y=r()*156+294
  rect(Math.abs(x-sx)<r()*180?'#ffeca996':'#ffe4c538',x,y,4+r()*39,.5+r()*1.6)
 }
 function island(x,w,y,h,color,phase){
  const p=[[x,y]]
  for(let i=0;i<=140;i++){let f=i/140;p.push([x+f*w,y-Math.sin(f*Math.PI)*h*(.68+.22*Math.sin(f*12+phase)+.1*Math.sin(f*23)+.04*Math.cos(f*40)+.038*r())])}
  p.push([x+w,y]);fill(color,p)
 }
 island(-460,1100,295,140,'#b96d79',0)
 island(260,870,295,66,'#d38177',2)
 island(1070,1020,296,136,'#cb7874',3)
 island(-550,1070,313,152,'#754d69',4)
 island(1220,970,309,175,'#91536c',.1)
 island(600,360,303,54,'#a5626b',3)
 for(let i=0;i<320;i++){let x=r()*2100-250;if(x>510&&x<1410)continue;rect('#674863',x,316-r()*18,r()*8+1,19);rect('#ffc888',x,313,2,1)}
 for(const [x,y,s] of [[1065,313,1],[1120,328,.6],[703,331,.85]]){
  fill('#ffe4af',[[x,y-22*s],[x,y-3*s],[x-12*s,y-3*s]])
  fill('#8e5360',[[x-13*s,y],[x+9*s,y],[x+5*s,y+3*s],[x-9*s,y+3*s]])
 }
 // Control tower and apron.
 const tc='#453853'
 c.save();c.translate(184,87)
 fill(tc,[[-15,214],[-5,40],[6,40],[13,214]])
 fill(tc,[[-26,20],[27,20],[19,44],[-19,44]])
 fill('#ffa774',[[-22,24],[23,24],[19,33],[-18,33]])
 for(let i=-16;i<=16;i+=8)rect(tc,i,23,1.5,12)
 rect(tc,-29,18,58,4);rect(tc,-18,12,36,6);rect(tc,-6,5,12,9);rect(tc,-1,-26,1.5,37);circle(0,-26,2,'#ff5a43')
 c.restore()
 rect(grad(366,592,['#60506b','#232f4a','#111e31']),-3000,366,8000,4500)
 for(let k=0;k<80;k++){rect('#ffcc7a',-360+k*34,369,4,2);rect('#8c6975',-360+k*51,386,33,2)}
 for(const [x,y,s] of [[-15,328,1.5],[60,339,1],[1495,338,1.3],[1550,340,1.85],[1640,350,1.7]]){
  c.save();c.translate(x,y);c.scale(s,s)
  fill('#402e49',[[-4,0],[5,0],[2,-51],[5,-93],[1,-96],[-3,-54]])
  for(let j=0;j<12;j++){
   c.save();c.translate(3,-94);c.rotate(j*.51)
   let w=22+r()*28
   for(let k=0;k<11;k++){let f=k/11;fill('#402e49',[[w*f,w*f*f*.48],[w*(f+.21),w*f*f*.48+4+r()*7],[w*(f+.16),w*f*f*.48-1]])}
   c.restore()
  }c.restore()
 }
 c.setTransform(1,0,0,1,0,0)
}
function airliner(c,x,y,size,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
 const body='#392e48'
 function shape(p,col=body){c.fillStyle=col;c.beginPath();for(let v of p)c.lineTo(...v);c.closePath();c.fill()}
 shape([[-68,0],[-86,-26],[-77,-26],[-48,-5],[32,-5],[45,-3],[55,1],[56,4],[47,6],[-42,6],[-72,2]])
 shape([[-20,1],[-47,-27],[-40,-27],[13,0],[21,3],[-41,38],[-52,38],[-20,6]])
 shape([[-60,1],[-86,11],[-93,11],[-74,0]])
 shape([[-66,0],[-45,3],[53,3],[42,6],[-35,6]],'#794458')
 c.fillStyle=body;c.fillRect(-13,16,17,6);c.fillRect(-16,-16,14,6)
 c.fillStyle='#ffbf75'
 for(let i=0;i<19;i++)c.fillRect(31-i*4,-1,1.7,1.5)
 c.fillRect(-52,37,3,2);c.restore()
}
