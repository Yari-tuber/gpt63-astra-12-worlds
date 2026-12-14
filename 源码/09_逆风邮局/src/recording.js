import tape from '../run.json' with {type:'json'}
import {start,step} from './logic.js'
// Only key changes are stored. The courier never teleports between checkpoints.
export function playback(){
 const frames=[],state=start()
 let index=0,k=''
 for(let i=0;i<tape.frames;i++){
  frames.push({...state})
  if(tape.changes[index]?.[0]===i)k=tape.changes[index++][1]
  step(state,{move:k.includes('→')?1:k.includes('←')?-1:0,sail:k.includes('Space'),up:k.includes('↑'),down:k.includes('↓'),use:k.includes('E')})
 }
 return frames
}
