'use strict';
const mainCanvas=document.querySelector('#scene');
const gl=mainCanvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
if(!gl)throw Error('需要开启 WebGL 2 硬件加速');
function program(vs,fs){
 let p=gl.createProgram();
 for(let [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
 let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
let mainProg=program(vertex,frag),depthProg=program(vertex,'#version 300 es\nprecision highp float;void main(){}'),quadProg=program(quadVert,quadFrag),prog;
function uni(n){return gl.getUniformLocation(prog,n)}
function use(p){prog=p;gl.useProgram(p)}
function bindData(d,dynamic=false){
 let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b
}
function attrib(id,size,stride,ofs,div=0){
 gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,stride*4,ofs*4);gl.vertexAttribDivisor(id,div)
}
function mesh(g,moving=false){
 let vao=gl.createVertexArray();gl.bindVertexArray(vao);
 let buf=bindData(new Float32Array(g.v));
 for(let i=0;i<4;i++)attrib(i,i===3?4:3,13,3*i)
 let index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(g.ind),gl.STATIC_DRAW);
 let count=g.ind.length,ins=moving?bindData(80000,true):null;
 if(moving)for(let i=4;i<=8;i++)attrib(i,4,20,(i-4)*4,1)
 g=null;
 return {vao,buf,index,count,ins,release(){gl.deleteVertexArray(vao);gl.deleteBuffer(buf);gl.deleteBuffer(index);if(ins)gl.deleteBuffer(ins)}}
}
const stage=[mesh(theatre()),mesh(district())],star=mesh(character(true),true),near=mesh(character(false),true),far=mesh(distant(),true);
const lightVA=gl.createVertexArray();gl.bindVertexArray(lightVA);bindData(new Float32Array(lights.flat()));attrib(0,4,4,0,1);
const aoVA=gl.createVertexArray();gl.bindVertexArray(aoVA);let aoBuf=bindData(16000,true);attrib(0,4,4,0,1);
let emptyVA=gl.createVertexArray();
const corners=bindData(new Float32Array([-1,-1,3,-1,-1,3]));
for(const vao of [lightVA,aoVA,emptyVA]){
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,corners);attrib(1,2,2,0)
}
let shadowFBO=gl.createFramebuffer(),depthTex=gl.createTexture(),noiseTex=gl.createTexture(),size=2048;
gl.bindTexture(gl.TEXTURE_2D,depthTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
for(let [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFBO);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depthTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
gl.bindFramebuffer(gl.FRAMEBUFFER,null);
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noiseTex);
const noiseRandom=rng(6281);
gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>noiseRandom()*256));gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
const choices=(list,u)=>rgb(list[floor(u*list.length)]);
for(const a of agents){
 let edge=abs(a.x)/27,hot=a.hue*.65+.53*edge+.19*sin(a.z*.69+a.x*.21)+.06;
 a.fabric=a.hero?rgb(0xff6812):a.warm?choices([0xffe39a,0xffc254,0xffb42b,0xff9621,0xff7c15,0xff5714,0xf44317,0xdf3720],clamp(hot*.78,0,.999)):choices([0x152d43,0x193649,0x142033,0x304658,0x1a3147,0x152738,0x3c535e,0x19384b,0x193144,0x1d263a,0x314156,0x2f4b56],a.hue);
 a.coat=a.hero?rgb(0x283245):choices([0x363044,0x523939,0x384454,0x816655,0x494557,0x31505a,0x29303e,0x98603e,0x222b34,0x574c4b],a.off2);
}
const farData=new Float32Array(20000),nearData=new Float32Array(20000),heroData=new Float32Array(20),shadows=new Float32Array(4000);
let nearN=0,farN=0;
function pose(t,path,cam){
 nearN=farN=0;
 for(const a of agents){
 let i=a.id,x=sample(path,t,i),z=sample(path,t,i,1),y=feet(z),h=a.hero;
 let dx=sample(path,t+.29,i)-sample(path,t-.29,i),dz=sample(path,t+.29,i,1)-sample(path,t-.29,i,1);
 let rot=atan2(dx,-dz+.12);
 let distance=(x-cam.eye[0])**2+(y+1.5-cam.eye[1])**2+(z-cam.eye[2])**2;
 let close=distance<18**2;
 let data=h?heroData:close?nearData:farData,idx=h?0:20*(close?nearN++:farN++);
 let phase=a.phase,cyc=t*a.freq+phase;
 let opening=.105+.895*smooth((t-a.open)/a.speed);
 let twist=h?.18*sin(t*1.45)-rot*.9:phase+.58*sin(t*.67+phase)+.167*cos(cyc*.5);
 let lean=h?-.035+.038*sin(cyc*.6)-.225*(1-smooth((t-1)/2)):.215*(a.off-.42)+.117*sin(t*1.83+phase);
 let roll=h?.13+.037*sin(t*3.1):.124+.123*cos(t*1.92+phase);
 data.set([x,y,z,rot,cyc,a.height,a.radius,phase,twist,lean,roll,opening,...a.fabric,1,...a.coat,1],idx);
 shadows.set([x,Motion.ground(z),z,1],4*i)
 }
 for(let [b,d,n] of [[near.ins,nearData,nearN*20],[far.ins,farData,farN*20],[star.ins,heroData,20],[aoBuf,shadows,4000]]){
 if(!n)continue;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,n)
 }}
function hermite(keys,t){
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 let a=keys[max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[min(keys.length-1,i+2)],dt=c[0]-b[0],s=clamp((t-b[0])/dt),u=s*s*(3-2*s);
 return b.slice(1).map((v,j)=>{j++;return v+(c[j]-v)*u+dt*s*(1-s)*((1-s)*(c[j]-a[j])/(c[0]-a[0])-s*(d[j]-b[j])/(d[0]-b[0]))})
}
const rad=Math.PI/180;
function camera(t,path,opt={},aspect=16/9){
 let x=sample(path,t,hero),z=sample(path,t,hero,1),y=clamp((z-16.6)*.155/.6,0,8.37);
 let eye,pitch,yaw,fov;
 if(opt.mode==='top'){
 let d=clamp(opt.tilt??90,30,90)*rad,r=43.8*(opt.zoom||1)*min(1.97,max(1,1.77/aspect));
 yaw=(opt.yaw||0)*rad;pitch=d;fov=43;
 eye=[r*cos(d)*sin(yaw),r*sin(d)+1.72,(opt.center??along(t))+r*cos(d)*cos(yaw)];
 }else if(opt.mode==='lock'){
 yaw=((opt.yaw||0)+12*sin(.44*t))*rad;pitch=(opt.tilt??29)*rad;
 let r=4.96*(opt.zoom||1);fov=43;
 // Follow beneath the same arch as the orange umbrella.
 if(abs(z-15.8)<12){
 let crossing=1-smooth((abs(z-15.8)-5)/6);
 yaw+=crossing*atan2(-x*.49,r);pitch=min(pitch,(43+47*(1-crossing))*rad);
 r=min(r,4.65+3*(1-crossing))
 }
 eye=[x+sin(yaw)*cos(pitch)*r,y+1.56+sin(pitch)*r,z+cos(yaw)*cos(pitch)*r];
 }else{
 let [a,b,c,d,e,f]=hermite([
 [0,.388,1.495,1.197,-21.8,12.5,39],
 [1.45,.405,1.535,1.447,-17.5,12.4,39],
 [2.8,.032,2.76,2.86,9.2,1,40],
 [4.6,1.25,4.13,5.27,17,9,43],
 [6.3,2.08,7.23,6.56,23,10,46],
 [7.8,2.43,15.8,5.15,39,6,49],
 [9.4,1.41,31.8,9.8,62.3,3.4,48.2],
 [10.7,.6,40.6,10.8,73,1.9,45.5],
 [12.4,.18,43.8,1.8,87.5,0,43.5],
 [13.6,0,44.1,0,90,0,43.5],
 [15.1,-.04,44.94,.52,89.1,-2,43.5],
 [17.8,-2.5,46.32,9.72,77,-8,45],
 [21.4,-3.6,48.7,14.36,71.3,-9,48],
 [25,-1.34,48.46,19.55,66.3,-3.4,50.6]
 ],t);
 let mix=smooth((t-6.4)/5.3);
 eye=[a+x*(1-mix),b+y*(1-mix),c+z*(1-mix)+along(t)*mix];
 pitch=d*rad;yaw=e*rad;fov=f;
 }
 let rt=[cos(yaw),0,-sin(yaw)],fw=[-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)],up=cross(rt,fw),s=1/Math.tan(fov*rad/2);
 return {eye,fw,up,rt,lens:[s/aspect,s]}
}
let pot=null,former=null;
function render(t,path,opt,obstacle,viewport){
 const [X,Y,w,h]=viewport,cam=camera(t,path,opt,w/h);
 if(obstacle&&former!==obstacle){
 if(pot)pot.release();pot=obstacle?mesh(flowerbed(obstacle)):null;former=obstacle
 }
 pose(t,path,cam);
 function set(p){
 use(p);for(let key of ['eye','rt','up','fw'])gl.uniform3fv(uni(key),cam[key]);
 gl.uniform2fv(uni('lens'),cam.lens);gl.uniform1f(uni('time'),t)
 }
 function draw(depth){
 set(depth?depthProg:mainProg);
 if(!depth){gl.uniform1i(uni('noiseTex'),1);gl.uniform1i(uni('depthTex'),0)}
 gl.uniform1i(uni('depthOnly'),depth?1:0);
 gl.uniform1i(uni('moving'),0);
 for(let item of [...stage,obstacle?pot:null]){
 if(!item)continue;gl.bindVertexArray(item.vao);gl.drawElements(gl.TRIANGLES,item.count,gl.UNSIGNED_INT,0)
 }
 gl.uniform1i(uni('moving'),1);
 for(let [item,n] of [[near,nearN],[far,farN],[star,1]]){
 if(!n)continue;gl.bindVertexArray(item.vao);gl.drawElementsInstanced(gl.TRIANGLES,item.count,gl.UNSIGNED_INT,0,n)
 }}
 function quad(kind,vao=emptyVA,n=1){
 set(quadProg);gl.uniform1i(uni('kind'),kind);gl.uniform2f(uni('res'),w,h);gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLES,0,3,n)
 }
 gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
 gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFBO);
 gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2);draw(true);gl.disable(gl.POLYGON_OFFSET_FILL);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,depthTex);
 gl.viewport(X,Y,w,h);gl.enable(gl.SCISSOR_TEST);gl.scissor(X,Y,w,h);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthMask(false);quad(0);gl.depthMask(true);draw(false);
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);quad(1,aoVA,1000);
 gl.blendFunc(gl.ONE,gl.ONE);quad(2,lightVA,lights.length);
 gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);quad(3);gl.disable(gl.SCISSOR_TEST);
 return cam
}
