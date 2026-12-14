import * as T from 'three'
export {T}
export const V=(...a)=>new T.Vector3(...a),PI=Math.PI,tau=PI*2, R=12,C=R*tau,{sin,cos,pow,abs,min,max,sqrt}=Math
export const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
let seed=133721
export function rnd(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return mix(a,b,seed/4294967296)}
export const pick=a=>a[Math.floor(rnd(0,a.length))], col=c=>new T.Color(c)
export const navy=0x173045,teal=0x177579,patina=0x39aca2,bronze=0x8d4932,copper=0xd8793d,gold=0xffb849,red=0xe83d29,ivory=0xfff0c8,lamp=0xffec8a
export function point(s,d=0,h=0){return V(sin(s/R)*cos(d/R),cos(s/R)*cos(d/R),sin(d/R)).multiplyScalar(R+h)}
export function place(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
export const group=(...a)=>place(a[0],new T.Group(),...a.slice(1))
export function align(o,s,d=0,h=0){o.position.copy(point(s,d,h));o.rotation.set(d/R,0,-s/R,'ZXY');return o}
export const anchor=(p,s,d,h)=>align(group(p),s,d,h)
const mats=new Map()
export function mat(c,type=0){
 if(c?.isMaterial)return c
 let id=c+'_'+type
 if(!mats.has(id))mats.set(id,type===2?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:type===1?.38:.87,metalness:type===1?.32:.02,flatShading:type!==1}))
 return mats.get(id)
}
export function mesh(p,g,c,x=0,y=0,z=0,k=0){let o=place(p,new T.Mesh(g,mat(c,k)),x,y,z);o.castShadow=o.receiveShadow=k!==2;return o}
const shapes=new Map()
function geom(C,...a){let id=C.name+'/'+a.join(',');if(!shapes.has(id))shapes.set(id,new C(...a));return shapes.get(id)}
export function box(p,c,x,y,z,w,h,d,k){let o=mesh(p,geom(T.BoxGeometry,1,1,1),c,x,y,z,k);o.scale.set(w,h,d);return o}
export function ball(p,c,x,y,z,w,h=w,d=w,k=0,n=16){let o=mesh(p,geom(T.SphereGeometry,1,n,Math.ceil(n*.65)),c,x,y,z,k);o.scale.set(w,h,d);return o}
export function rock(p,c,x,y,z,w,h,d,detail=0){let o=mesh(p,geom(T.DodecahedronGeometry,1,detail),c,x,y,z);o.scale.set(w,h,d);o.rotation.set(rnd(-.25,.25),rnd(0,6),rnd(-.5,.5));return o}
export function cyl(p,c,x,y,z,b,h,t=b,n=16,k=0){return mesh(p,geom(T.CylinderGeometry,t,b,h,n),c,x,y,z,k)}
export function ring(p,c,x,y,z,r,b,k=1){return mesh(p,geom(T.TorusGeometry,r,b,7,32),c,x,y,z,k)}
export function line(p,c,a,b,r=.02,k=0,n=7){let u=V(...a),v=V(...b),mid=u.clone().lerp(v,.5),o=cyl(p,c,...mid.toArray(),r,u.distanceTo(v),r,n,k);o.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize());return o}
export function chain(p,c,points,r,k=0){for(let i=1;i<points.length;i++)line(p,c,points[i-1],points[i],r,k)}
export function geo(pos,colors,idx){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 if(idx)g.setIndex(idx)
 g.computeVertexNormals()
 return g
}
const merged=[0,1,2].map(k=>{let m=mat(0xffffff,k).clone();m.vertexColors=true;return m})
export function batch(p){
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert(),data=merged.map(()=>({pos:[],color:[],normal:[],idx:[]}))
 let list=[]
 p.traverse(o=>{
 if(!o.isMesh||o.material.transparent||o.material.vertexColors||o.material.map)return
 list.push(o)
 let m=o.material,k=m.isMeshBasicMaterial?2:m.metalness>.2?1:0,{pos,color,normal,idx}=data[k],A=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),N=new T.Matrix3().getNormalMatrix(A)
 let g=o.geometry,{position:d,normal:n}=g.attributes,base=pos.length/3,v=V()
 for(let i=0;i<d.count;i++){
 v.fromBufferAttribute(d,i).applyMatrix4(A);pos.push(v.x,v.y,v.z)
 v.fromBufferAttribute(n,i).applyMatrix3(N).normalize();normal.push(v.x,v.y,v.z)
 color.push(m.color.r,m.color.g,m.color.b)}
 if(g.index)for(let i of g.index.array)idx.push(i+base)
 else for(let i=0;i<d.count;i++)idx.push(i+base)
 })
 for(let o of list)o.removeFromParent()
 data.forEach(({pos,color,normal,idx},k)=>{
 if(!pos.length)return
 const g=new T.BufferGeometry()
 for(let [s,v] of Object.entries({position:pos,color,normal}))g.setAttribute(s,new T.Float32BufferAttribute(v,3))
 g.setIndex(idx);mesh(p,g,merged[k],0,0,0,k)
 })
}
function blur(){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const x=cv.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64)
 for(let [d,a] of [[0,1],[.14,.68],[.3,.34],[.55,.105],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')')
 x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(cv)
}
const bloom=blur()
export function glow(p,c,x,y,z,size,alpha=.6){let o=place(p,new T.Sprite(new T.SpriteMaterial({color:c,map:bloom,blending:T.AdditiveBlending,transparent:true,opacity:alpha,depthWrite:false})),x,y,z);o.scale.setScalar(size);return o}
export function shadow(p,x,y,z,w,d){let o=mesh(p,geom(T.PlaneGeometry,1,1),new T.MeshBasicMaterial({transparent:true,opacity:.72,map:bloom,color:0x172036,depthWrite:false}),x,y,z);o.scale.set(w,d,1);o.rotation.x=-PI/2;o.castShadow=o.receiveShadow=false;return o}
export function mail(p,x,y,z,w,bright=false){
 let g=group(p,x,y,z),h=w*.64
 box(g,bright?0xfffbb4:ivory,0,0,0,w,h,.045,2)
 chain(g,bright?0xe79026:red,[[-w*.5,h*.44,.029],[0,-h*.1,.029],[w*.5,h*.44,.029]],w*.031,2)
 ball(g,red,0,-h*.12,.04,w*.081,w*.081,.02,2)
 if(bright)glow(g,0xff9d14,0,0,.07,w*2.5,.63)
 return g
}
