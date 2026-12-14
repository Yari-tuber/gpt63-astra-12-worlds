import fs from 'node:fs'
import {playback as demo} from './src/recording.js'
import {Score} from './src/audio.js'
const frames=demo(),rate=24000,s=new Score(rate),N=rate*frames.length/60
const b=Buffer.alloc(44+2*N)
b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22)
b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34)
b.write('data',36);b.writeUInt32LE(2*N,40)
let peak=0,sum=0
for(let i=0;i<N;i++){
 const g=frames[Math.floor(i/400)]
 if(i%400===0)s.cue(g)
 let a=s.sample(g)*Math.min(1,i/600,(N-i)/34000)
 peak=Math.max(Math.abs(a),peak);sum+=a*a
 b.writeInt16LE(Math.round(a*32767),44+2*i)
}
fs.writeFileSync('post.wav',b)
console.log({seconds:N/rate,peak,rms:Math.sqrt(sum/N)})
