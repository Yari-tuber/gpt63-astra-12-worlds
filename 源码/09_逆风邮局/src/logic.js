export const R=12,C=2*Math.PI*R,DT=1/60,TURN=.64,END=57.2
const clamp=(a,b=0,c=1)=>Math.min(c,Math.max(a,b)),smooth=t=>(t=clamp(t),t*t*(3-2*t))
export function depth(s){
 const u=Math.atan(Math.tan(4.6/R)/Math.cos(TURN))
 const d=R*Math.asin(Math.sin(u)*Math.sin(TURN))
 if(s<37.4)return -d*smooth((s-33.4)/4)
 if(s>46.6)return d*(1-smooth((s-46.6)/4))
 return R*Math.asin(Math.sin(Math.atan(Math.tan((s-42)/R)/Math.cos(TURN)))*Math.sin(TURN))
}
export const wind=s=>s<13?1:s<21.2?-1:s<31?.22:s<48?1:-.55
export function start(){return {t:0,s:0,flow:1,gust:0,v:0,d:0,walk:0,act:0,sail:0,turn:0,blue:false,fall:0,win:0,face:1,begun:false,press:false}}
export function step(g,{move=0,sail=false,use=false,up=false,down=false}){
 const click=use&&!g.press
 g.press=use;g.t+=DT
 g.flow+=(wind(g.s)-g.flow)*.127
 g.gust+=g.flow*DT
 if(g.fall){g.fall+=DT;return}
 if(g.win){g.win+=DT;g.sail*=.9;return}
 if(move||use||sail)g.begun=true
 if(click&&g.s>=30.7&&g.s<=34.7&&!g.turn)g.turn=DT
 if(g.turn)g.turn+=DT
 if(g.turn&&g.s<=33.7){if(up)g.blue=true;if(down)g.blue=false}
 if(click&&g.s>=56.05){g.win=DT;return}
 let w=wind(g.s)
 g.sail+=(+sail-g.sail)*.13
 let v=move*(w===-1?1.48:2.04)+g.sail*w*(w===1?1.97:3.75)
 if(g.s>7&&g.s<11.7&&move>0)v-=2.32
 if(g.s>7&&g.s<11.7&&move===0)v-=.65
 if(g.turn&&g.turn<2.4&&g.s>=33.25)v=Math.min(0,v)
 if(g.blue)v/=Math.hypot(1,(depth(g.s+.03)-depth(g.s-.03))/.06)
 g.v+=(v-g.v)*.142
 let prev=g.s
 g.s=clamp(g.s+g.v*DT,-.5,END)
 if(g.s===prev)g.v=0
 if(move)g.face=move
 g.d=g.blue?depth(g.s):0
 g.walk+=Math.abs(g.s-prev)*7.6
 g.act+=(Math.min(1,Math.abs(g.v)*2)-g.act)*.17
 if(g.s>36.96&&g.turn&&!g.blue)g.fall=DT
}
export function demo(onFrame){
 let g=start(),frames=[],pause=0,stage=0
 for(let i=0;i<90*60;i++){
 frames.push({...g})
 let k={}
 if(g.t>2.65&&!g.win){
 if(stage===0&&g.s>=5.45){stage++;pause=52}
 if(stage===1&&g.s>=12.82){stage++;pause=44}
 if(stage===2&&g.s>=24.1){stage++;pause=45}
 if(stage===3&&g.s>=32.45){stage++;pause=70}
 if(stage===4&&pause===0){stage++;k.use=true;pause=181}
 if(stage===5&&g.s>=43){stage++;pause=35}
 if(stage===6&&g.s>=56.92){stage++;pause=74}
 if(stage===7&&pause===0)k.use=true
 if(pause>0)pause--
 else k.move=1
 k.up=stage>=5;k.sail=stage===1&&pause<22||stage===2&&pause>31||stage===5&&g.s>37.7&&g.s<41
 }
 if(onFrame)onFrame(i,k)
 step(g,k)
 if(g.win>15.4)break
 }
 return frames
}
