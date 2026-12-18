let ctx,master,noise,muted=localStorage.wbpMuted==='1'
export const silent=()=>muted
export function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  master=ctx.createGain()
  master.gain.value=muted?0:.5
  master.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
export function toggle(){
 unlock()
 muted=!muted
 localStorage.wbpMuted=muted?'1':'0'
 if(master)master.gain.setTargetAtTime(muted?0:.5,ctx.currentTime,.006)
 if(!muted)sound('pass')
}
function tone(start,end,dur,vol,wave='sine',dt=0){
 const osc=ctx.createOscillator(),t=ctx.currentTime+dt
 osc.type=wave
 osc.frequency.setValueAtTime(start,t)
 osc.frequency.exponentialRampToValueAtTime(end,t+dur)
 envelope(osc,osc,t,dur,vol)
}
function envelope(src,node,t,dur,vol){
 const gain=ctx.createGain()
 gain.gain.setValueAtTime(.0001,t)
 gain.gain.linearRampToValueAtTime(vol,t+.003)
 gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
 node.connect(gain).connect(master)
 src.start(t)
 src.stop(t+dur+.01)
}
function hiss(hz,dur,vol,dt=0,end=hz){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),t=ctx.currentTime+dt
 src.buffer=noise
 filter.type='lowpass'
 filter.frequency.setValueAtTime(hz,t)
 filter.frequency.exponentialRampToValueAtTime(end,t+dur)
 src.connect(filter)
 envelope(src,filter,t,dur,vol)
}
export function sound(key){
 if(!ctx||muted||ctx.state!=='running')return
 switch(key){
  case 'tap':tone(650,360,.065,.19,'triangle');hiss(2600,.045,.1);break
  case 'type':hiss(3400,.052,.17);tone(560+Math.random()*95,220,.054,.12,'triangle');break
  case 'turn':tone(392,408,.14,.32);tone(587,604,.26,.24,'sine',.074);break
  case 'tick':tone(950,770,.06,.18,'triangle');hiss(3200,.035,.17);break
  case 'danger':tone(1240,1030,.078,.32,'triangle');hiss(4800,.06,.21);break
  case 'pass':tone(740,745,.2,.32);tone(1110,1120,.39,.26,'sine',.065);break
  case 'bonus':case 'win':
   ;[523,659,784,1046,1318].forEach((f,i)=>tone(f,f,.45,.22,'triangle',i*.085));break
  case 'error':tone(185,125,.17,.2,'sawtooth');tone(143,98,.18,.15,'triangle',.086);break
  case 'boom':hiss(8000,.24,.8,0,220);hiss(1200,1.45,1.6,.016,65);tone(158,32,.9,.84)
   tone(67,25,1.12,.6,'triangle',.025)
   for(let i=0;i<7;i++)hiss(3600,.125,.14,.055*i+Math.random()*.06,130)
 }
}
