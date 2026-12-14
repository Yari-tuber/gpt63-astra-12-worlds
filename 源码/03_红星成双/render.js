// The sky is a static local plate. Only the red disk varies in brightness.
const skyImage=new Image();
skyImage.src=window.skyURI;
delete window.skyURI;
const vert=`attribute vec2 xy; void main(){gl_Position=vec4(xy,0.,1.);}`;
const frag=`
precision highp float;
uniform sampler2D plate;
uniform vec2 size,center,beta,drift;
uniform float unit,rho,light,halo,side,map,ui;

vec3 sky(vec2 s){
  vec2 uv=.5+(s+drift)*vec2(.125,-1./4.5);
  uv=1.-abs(mod(uv,2.)-1.);
  vec3 c=texture2D(plate,uv).rgb;
  return pow(c,vec3(1.09,1.06,1.06))*vec3(1.24,1.23,1.17);
}
float gauss(float x){return exp(-x*x);}

vec3 red(vec2 s,vec2 p,float r,float lensed){
  vec2 ds=s-beta;
  float b=length(beta),d=length(ds);
  float aa=(1.+lensed*.6)/unit;
  float x=d/rho;
  float edge=1.-smoothstep(rho-aa*.72,rho+aa*.72,d);
  vec3 core=mix(vec3(1.,.043,.049),vec3(1.1,.82,.68),gauss(x*2.45));
  vec3 color=core*edge*(.78+.36*light);
  if(halo>.5){
    float dr=max(0.,d-rho*.4);
    float factor=mix(1.,.43+.57*smoothstep(.015,.39,b),lensed);
    float haze=gauss(dr/(rho*.74+.021))*.92+gauss(dr/(rho+.071))*.45
               +gauss(dr/(rho+.19))*.24+gauss(dr/.44)*.086;
    color+=vec3(1.,.047,.024)*haze*factor*(.35+1.35*light);
    color+=vec3(.68,.23,.17)*gauss(x*1.34)*light;
    // A screen-space optical glint, faded out as an image becomes an arc.
    if(b>.04){
      float t=(b+sqrt(b*b+4.))*.5;
      vec2 off=p-mix(beta,beta*(r<1.?(-1./t):t)/b,lensed);
      float len=length(off);
      float spike=exp(-abs(off.y)*260.-abs(off.x)*5.5)
                +.58*exp(-abs(off.x)*315.-abs(off.y)*10.)
                +.25*exp(-min(abs(off.x-off.y),abs(off.x+off.y))*450.-len*12.);
      if(lensed>.5&&r<1.&&1./t<.78)spike=0.;
      color+=vec3(1.,.27,.19)*spike*(.28+light)*mix(1.,smoothstep(.04,.36,b),lensed);
    }
  }
  return color*(.55+.5*light);
}
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=(gl_FragCoord.xy-center)/unit;
  float r=length(p),a=atan(p.y,p.x);
  // Inverse thin-lens map. The dark disk covers the singularity.
  vec2 s=p*(1.-1./max(dot(p,p),.48));
  vec3 c=sky(s);
  float dist=r-.78;
  float lit=.5+.5*cos(2.*a-4.62);
  float wisps=.84+.085*sin(a*17.+r*7.)+.04*sin(a*43.-r*22.)+.021*sin(97.*a);
  float rim=(.24+.76*pow(lit,2.))*wisps;
  vec3 blue=vec3(.34,.61,1.);
  c*=.78+.22*smoothstep(.78,.96,r);
  if(halo>.5){
    c+=blue*rim*(.42*exp(-abs(dist)*14.)+.23*exp(-abs(dist)*4.6));
    c+=vec3(.55,.76,1.)*(.024+.052*lit)*gauss((r-1.)*22.);
  }
  if(light>=0.) {
    vec3 emission=red(s,p,r,1.);
    c=c*(1.-.74*smoothstep(.07,1.,emission.r))+emission;
  }
  vec3 ball=vec3(.002,.005,.013)+vec3(.014,.031,.063)*pow(min(1.,r/.78),3.)*(.35+.65*lit);
  ball+=blue*halo*rim*.16*exp(-abs(dist)*36.);
  c=mix(ball,c,smoothstep(-.7/unit,.7/unit,dist));
  c+=vec3(.63,.8,1.)*(.15+rim*(.34+halo*.51))*gauss(dist*unit/1.34);
  c+=blue*rim*.29*halo*exp(-abs(dist)*85.);
  vec3 bg=sky(p)*.47;
  if(map>0.) {
    vec3 m=bg;
    if(light>=0.){
      vec3 emission=red(p,p,r,0.);
      m=m*(1.-.74*smoothstep(.07,1.,emission.r))+emission;
    }
    c=mix(c,m,map);
  }
  c=mix(c,bg*.48+vec3(.011,.024,.051),side);
  c*=1.-.35*pow(clamp(length(uv-.5)*1.49,0.,1.),3.);
  c*=1.-ui*(.61*smoothstep(.31,.515,abs(uv.y-.5)));
  // Subtle static dither keeps dark gradients smooth.
  c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.004;
  gl_FragColor=vec4(c,1.);
}`;
function createSpace(canvas){
 const gl=canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:true});
 if(!gl)return cpuSpace(canvas);
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(program,'xy');
 gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const loc={};
 for(const k of 'size center beta drift unit rho light halo side map ui'.split(' '))loc[k]=gl.getUniformLocation(program,k);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 let plate=skyImage;
 if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<skyImage.naturalWidth){
  plate=document.createElement('canvas');plate.width=1920;plate.height=1080;
  plate.getContext('2d').drawImage(skyImage,0,0,1920,1080);
 }
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,plate);
 return params=>{
  gl.viewport(0,0,canvas.width,canvas.height);
  for(const [key,v] of Object.entries(params)){
   if(Array.isArray(v))gl.uniform2f(loc[key],...v);
   else gl.uniform1f(loc[key],v);
  }
  gl.drawArrays(gl.TRIANGLES,0,3);
 };
}

// Low-resolution CPU path for browsers with GPU / WebGL disabled.
function cpuSpace(canvas){
 const target=canvas.getContext('2d'),buf=document.createElement('canvas'),ctx=buf.getContext('2d',{willReadFrequently:true});
 buf.width=1920;buf.height=1080;ctx.drawImage(skyImage,0,0,1920,1080);
 const src=ctx.getImageData(0,0,1920,1080).data;
 let frame;
 function reflect(v,n){v=Math.abs(Math.floor(v))%(2*n);return v<n?v:2*n-v-1}
 return ({size,center,beta,unit,rho,light,halo,drift,side,map,ui})=>{
  const k=Math.min(1,900/size[0],640/size[1]),w=Math.round(size[0]*k),h=Math.round(size[1]*k);
  if(!frame||buf.width!==w||buf.height!==h){buf.width=w;buf.height=h;frame=ctx.createImageData(w,h)}
  const out=frame.data;
  for(let j=0,f=0;j<h;j++)for(let i=0;i<w;i++,f+=4){
   const x=(i/k-center[0])/unit,y=(size[1]-j/k-center[1])/unit,r=Math.sqrt(x*x+y*y);
   const straight=map+side>.5,mask=!straight&&r<.78;
   const m=straight?1:1-1/Math.max(.48,r*r),u=x*m,v=y*m;
   const index=4*(reflect(960+(u+drift[0])*240,1920)+1920*reflect(540-(v+drift[1])*240,1080));
   const glow=straight?0:Math.exp(-Math.abs(r-.78)*19)*(mask?23:67)*halo+145*Math.exp(-Math.abs(r-.78)*unit*k);
   let red=0,hot=0;
   if(!mask&&light>=0&&side<.5){
    const d=Math.sqrt((u-beta[0])**2+(v-beta[1])**2);
    const core=Math.max(0,Math.min(1,.5+(rho-d)*unit*k*.8));
    red=(200*core+halo*(185*Math.exp(-d*10)+55*Math.exp(-d*3)))*(.6+light);
    hot=core*175*light*Math.exp(-d*d/(rho*rho)*2);
   }
   const a=(1-.8*side-.55*map)*(1-ui*.48*Math.pow(2*j/h-1,6));
   out[f]=(mask?1:src[index]*a)+glow*.42+red;
   out[f+1]=(mask?2:src[index+1]*a)+glow*.74+red*.06+hot;
   out[f+2]=(mask?6:src[index+2]*a)+glow+red*.07+hot;
   out[f+3]=255;
  }
  ctx.putImageData(frame,0,0);target.drawImage(buf,0,0,canvas.width,canvas.height);
 };
}
