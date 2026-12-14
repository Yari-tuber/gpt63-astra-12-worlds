import * as T from 'three'
export function sky(scene){
 const uniforms={t:{value:0},night:{value:0},orbit:{value:0},high:{value:0},aspect:{value:1}}
 const m=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 v;
 uniform float t,night,orbit,high,aspect;
 float hash(vec2 p){
 vec3 r=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 r+=dot(r,r.yzx+33.33);
 return fract((r.x+r.y)*r.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){return .53*n(p)+.26*n(p*2.13)+.14*n(p*4.31)+.07*n(p*9.3);}
 float disk(float r,float d){return 1.-smoothstep(r-.0008,r+.0008,d);}
 void main(){
 vec2 p=(v-.5)*vec2(aspect,1.);
 vec2 q=p+vec2(orbit*.08,0.);
 float y=v.y+p.x*p.x*.23;
 float k=smoothstep(.13,1.05,y);
 vec3 day=mix(vec3(1.,.865,.615),vec3(.30,.782,.828),smoothstep(.13,.61,y));
 day=mix(day,vec3(.022,.225,.39),smoothstep(.48,1.16,y));
 vec3 dusk=mix(vec3(1.,.42,.24),vec3(.108,.16,.42),smoothstep(.15,.87,y));
 vec3 dark=mix(vec3(.27,.42,.63),vec3(.032,.045,.174),smoothstep(.07,.85,y));
 vec3 c=mix(mix(day,dusk,smoothstep(.03,.56,night)),dark,smoothstep(.53,1.,night));
 float dust=fb(q*vec2(4.,6.)+t*.004);
 c+=vec3(.14,.075,.114)*dust;
 c=mix(c,vec3(.024,.056,.151)+vec3(.13,.21,.29)*dust+vec3(.11,.045,.088)*fb(q*4.),high*.85);
 vec2 sun=p-vec2(.46-.25*orbit,.07-night*.59-high*.48);
 float l=length(sun);
 c+=vec3(1.,.64,.259)*(.63*exp(-3.8*l)+.54*exp(-13.*l)+disk(.057,l));
 float cloud=fb(vec2(q.x*3.7+t*.012,y*21.))+fb(vec2(q.x*6.+t*.018,y*49.))*.3;
 float layer=(smoothstep(.68,.73,cloud)*.48+smoothstep(.78,.81,cloud)*.42)*(1.-smoothstep(.36,.76,y));
 c=mix(c,mix(vec3(1.,.959,.838),vec3(.32,.35,.56),night),layer*(1.-high));
 for(int i=0;i<2;i++){
 float f=float(i);
 vec2 st=q*(31.+f*43.);
 vec2 h=floor(st);
 float b=hash(h+11.);
 vec2 off=fract(st)-.15-.7*vec2(hash(h),hash(h+31.563));
 float a=length(off);
 float r=.018+.03*hash(h+13.);
 float s=1.-smoothstep(r*.23,r*1.7,a);
 if(b>.984&&i==0)s+=.74*max(0.,1.-min(length(off*vec2(6.,1.)),length(off*vec2(1.,6.)))/.18);
 c+=vec3(1.,.89,.62)*(s+.17*exp(-a*9.))*step(.887,b)*(.55+.42*sin(b*454.+t*2.))*(.45+.53*max(night,high)+.4*k);}
 vec2 m=p-vec2(.273*aspect-.16*sin(orbit*.91),.256+.073*sin(orbit*1.5));
 m=mat2(.942,.336,-.336,.942)*m;
 float dist=length(m);
 float ds=.089;
 float ring=length(m*vec2(1.,5.));
 float ringA=(smoothstep(.109,.112,ring)-smoothstep(.149,.152,ring))*.55+.42*(disk(.16,ring)-disk(.156,ring));
 vec3 rc=vec3(1.,.859,.62);
 if(m.y>=0.)c=mix(c,rc,ringA);
 vec3 norm=normalize(vec3(m,sqrt(max(.0,ds*ds-dot(m,m)))));
 float light=dot(norm,normalize(vec3(-.69,.41,.46)));
 vec3 pl=mix(vec3(.36,.29,.46),vec3(1.,.621,.326),smoothstep(-.13,.32,light));
 pl+=vec3(.2,.13,.08)*light+vec3(.18,.15,.09)*(fb(m*vec2(13.,169.))-.45);
 pl+=vec3(.4,.28,.2)*pow(1.-max(norm.z,0.),3.);
 c=mix(c,pl,disk(ds,dist)*(.68+.24*night));
 if(m.y<0.)c=mix(c,rc,ringA);
 c+=vec3(.92,.68,.42)*disk(.016,length(m-vec2(-.164,.046)));
 gl_FragColor=vec4(c,1.);}`})
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),m);mesh.renderOrder=-1000;mesh.frustumCulled=false;scene.add(mesh)
 return (time,light,a,h,w)=>{uniforms.t.value=time;uniforms.night.value=light;uniforms.orbit.value=a;uniforms.high.value=h;uniforms.aspect.value=w}
}
