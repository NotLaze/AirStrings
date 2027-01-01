import {tuning} from './strings.js'
const clips=new Map()
let ctx,bus,volume,delayLevel,feedback,room
const volumeInput=document.querySelector('#volume'),echoInput=document.querySelector('#echo')
function update(){
 if(!ctx)return
 const mix=+echoInput.value/100
 const set=(gain,value)=>gain.gain.setTargetAtTime(value,ctx.currentTime,.018)
 set(volume,+volumeInput.value/100)
 set(delayLevel,.53*mix)
 set(feedback,.12+.56*mix)
 set(room,.46*mix)
}
volumeInput.oninput=echoInput.oninput=update
export function sound(){
 if(ctx){if(ctx.state==='suspended')ctx.resume();return}
 ctx=new AudioContext({latencyHint:'interactive'})
 bus=ctx.createGain()
 volume=ctx.createGain()
 volume.gain.value=0
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-15
 limiter.ratio.value=8
 limiter.attack.value=.003
 bus.connect(volume).connect(limiter).connect(ctx.destination)
 const delay=ctx.createDelay(1),tone=ctx.createBiquadFilter()
 tone.frequency.value=3400
 delay.delayTime.value=.275
 delayLevel=ctx.createGain()
 feedback=ctx.createGain()
 feedback.gain.value=0
 bus.connect(delay).connect(tone).connect(delayLevel).connect(volume)
 tone.connect(feedback).connect(delay)
 // A diffuse stereo tail under the distinctly audible repeats.
 room=ctx.createGain()
 const impulse=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*2.45),ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
  const p=impulse.getChannelData(ch)
  for(let i=Math.round(ctx.sampleRate*.021);i<p.length;i++)
   p[i]=(Math.random()*2-1)*Math.exp(-6*i/p.length)
 }
 const hall=ctx.createConvolver()
 hall.buffer=impulse
 bus.connect(hall).connect(room).connect(volume)
 update()
 if(ctx.state==='suspended')ctx.resume()
}
// Preload before the first interaction, including when the camera is off.
const decoder=new OfflineAudioContext(1,1,44100)
for(const m of tuning)fetch(m+'.wav').then(r=>r.arrayBuffer())
 .then(bytes=>decoder.decodeAudioData(bytes)).then(buf=>clips.set(m,buf))
 .catch(()=>console.warn('Using synthesized fallback for MIDI',m))
export function pluck(s,power){
 if(!ctx)return
 const t=ctx.currentTime
 const pan=ctx.createStereoPanner()
 pan.pan.value=((s.a.x+s.b.x)/1280-1)*.45
 pan.connect(bus)
 const sample=clips.get(s.midi)
 if(sample){
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=sample
  gain.gain.value=.78*power
  src.connect(gain).connect(pan)
  src.onended=()=>pan.disconnect()
  src.start(t)
 }else{
  for(const [i,amp] of [1,.39,.14,.068].entries()){
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.value=s.hz*(i+1)
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(.19*power*amp,t+.004)
   const end=t+2.5/(1+i*.52)
   g.gain.exponentialRampToValueAtTime(.00001,end)
   o.connect(g).connect(pan)
   if(!i)o.onended=()=>pan.disconnect()
   o.start(t);o.stop(end+.02)
  }
 }
}
