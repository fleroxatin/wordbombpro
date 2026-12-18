const levelKey='wbpVolume'
let level=Number(localStorage.getItem(levelKey)??.5),context,gain
let muted=localStorage.wbpMuted==='1'
const samples=new Map()
const source={pass:'pass.wav',error:'miss.wav',boom:'blast.wav'}
const files=Object.entries(source).map(async ([key,file])=>{
 const response=await fetch(import.meta.env.BASE_URL+file)
 if(!response.ok)throw Error('Missing sound: '+file)
 return [key,await response.arrayBuffer()]
})
const loaded=Promise.allSettled(files)

export const volume=()=>muted?0:level
export function unlock(){
 if(!window.AudioContext)return
 if(!context){
  context=new AudioContext()
  gain=context.createGain()
  gain.gain.value=volume()*2
  gain.connect(context.destination)
  for(const file of files){
   const decoded=file.then(([,bytes])=>context.decodeAudioData(bytes)).catch(()=>null)
   file.then(([key])=>samples.set(key,decoded)).catch(()=>{})
  }
 }
 if(context.state==='suspended')context.resume().catch(()=>{})
}
export function setVolume(value){
 unlock()
 level=Math.max(0,Math.min(1,value))
 muted=!level
 localStorage.setItem(levelKey,String(level))
 localStorage.wbpMuted=muted?'1':'0'
 if(gain)gain.gain.setTargetAtTime(volume()*2,context.currentTime,.005)
}
export function toggle(){
 if(!level){setVolume(.5);return}
 muted=!muted
 localStorage.wbpMuted=muted?'1':'0'
 if(gain)gain.gain.setTargetAtTime(volume()*2,context.currentTime,.005)
}
export async function sound(key){
 if(!context||volume()===0||!Object.hasOwn(source,key))return
 if(!samples.has(key))await loaded
 const buffer=await samples.get(key)
 if(!buffer||volume()===0)return
 const track=context.createBufferSource()
 track.buffer=buffer
 track.connect(gain)
 track.start()
}
