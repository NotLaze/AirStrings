import {dist,crossing,pitch,preset} from './strings.js'
import {tracking} from './tracking.js'
import {sound,pluck} from './sound.js'
import {wire,hand,empty,backdrop} from './lights.js'
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d')
const video=$('video'),info=$('#info'),start=$('#start'),help=$('#help'),original=help.textContent
let tracker,live=false,frame=-1,strings=[],hands=[],draft,mouse,drag,step=tracking()
let frameCallback=null, stamp=0, lastVideoFrame=0
// Track only newly presented camera frames, even on high-refresh screens.
function markFrame(_,meta){
 if(!live)return
 stamp=meta.presentedFrames
 lastVideoFrame=performance.now()
 frameCallback=video.requestVideoFrameCallback(markFrame)
}
document.addEventListener('pointerdown',sound)
function play(s,power=.8,pos){
 const now=performance.now()
 if(now-s.hit<130)return
 s.hit=now;s.power=power
 const {a,b}=s,dx=b.x-a.x,dy=b.y-a.y
 const u=pos?Math.max(0,Math.min(1,((pos.x-a.x)*dx+(pos.y-a.y)*dy)/(dx*dx+dy*dy))):.5
 s.strike={x:a.x+u*dx,y:a.y+u*dy}
 pluck(s,power)
}
const tune=(a,b)=>pitch(a,b,$('#mode').value==='free')
function count(){
 $('#count').textContent=strings.length+(strings.length===1?' string':' strings')
}
function add(a,b){
 if(dist(a,b)<65)return
 const s={a,b,...tune(a,b),hit:-1e5,power:0}
 strings.push(s);count();play(s,.65)
}
function reset(next){
 strings=next;hands=[];draft=drag=mouse=null;step=tracking();count()
}
$('#clear').onclick=()=>reset([])
$('#undo').onclick=()=>reset(strings.slice(0,-1))
$('#rack').onclick=()=>reset(preset())
reset(preset())
document.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!/^\d$/.test(e.key)||e.target.tagName==='SELECT')return
 const s=strings[Number(e.key)-1]
 if(s){sound();play(s)}
})
function point(e){
 const r=canvas.getBoundingClientRect()
 return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*720/r.height}
}
function nearest(p){
 let best,d=23
 for(const s of strings){
  const {a,b}=s,dx=b.x-a.x,dy=b.y-a.y
  const u=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)))
  const gap=dist(p,{x:a.x+u*dx,y:a.y+u*dy})
  if(gap<d){best=s;d=gap}
 }
 return best
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);mouse=drag=point(e)}
canvas.onpointermove=e=>{
 const p=point(e)
 if(!drag&&mouse)for(const s of strings)if(crossing(mouse,p,s))play(s,Math.min(1,.55+dist(mouse,p)/55),p)
 mouse=p
}
canvas.onpointerup=e=>{
 if(drag){
  const p=point(e),s=nearest(p)
  if(s&&dist(drag,p)<24)play(s,.85,p)
  else add(drag,p)
 }
 drag=null
}
canvas.onpointercancel=canvas.onpointerleave=()=>{mouse=drag=null}
function stop(){
 if(frameCallback!==null)video.cancelVideoFrameCallback(frameCallback)
 frameCallback=null;stamp=0
 document.body.classList.remove('live')
 live=false;video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
 hands=[];draft=null;step=tracking();frame=-1;$('#start span').textContent='Start camera'
 info.textContent='Mouse mode';help.textContent=original
}
start.onclick=async()=>{
 if(live)return stop()
 sound();start.disabled=true
 let stage='Hand tracker download failed. Check internet access and retry.'
 try{
  info.textContent='Loading hand tracker…'
  if(!tracker){
   const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
   const {FilesetResolver,HandLandmarker}=await import(base+'/vision_bundle.mjs')
   tracker=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(base+'/wasm'),{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2,
    minHandDetectionConfidence:.63,minHandPresenceConfidence:.59,minTrackingConfidence:.60})
  }
  stage='Camera unavailable. Allow camera access and close other camera apps.'
  info.textContent='Waiting for camera permission…'
  video.srcObject=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false})
  await video.play();live=true
  document.body.classList.add('live')
  lastVideoFrame=performance.now()
  if(video.requestVideoFrameCallback)frameCallback=video.requestVideoFrameCallback(markFrame)
  $('#start span').textContent='Stop camera'
  help.textContent='Pinch, stretch and release to draw. Sweep your fingers across the strings to play.'
  video.srcObject.getVideoTracks()[0].onended=stop
 }catch(err){console.error(err);stop();info.textContent=stage}
 finally{start.disabled=false}
}
function track(now){
 const res=step(tracker.detectForVideo(video,now),now,strings,play)
 hands=res.hands;draft=res.draft
 if(res.done)add(res.done.a,res.done.b)
 const message=draft?'Release to set':hands.length?hands.length+(hands.length===1?' hand tracked':' hands tracked'):'Show your hands'
 if(info.textContent!==message)info.textContent=message
}
function render(now){
 c.clearRect(0,0,1280,720)
 if(live&&video.readyState>=2){
  c.save();c.translate(1280,0);c.scale(-1,1);c.drawImage(video,0,0,1280,720);c.restore()
  c.fillStyle='rgba(8,6,20,.39)';c.fillRect(0,0,1280,720)
  const fallback=frameCallback===null||now-lastVideoFrame>160
  const id=fallback?video.currentTime:stamp
  if(id!==frame&&(fallback||stamp>0)){
   frame=id
   try{track(now)}catch(e){console.error(e);stop();info.textContent='Tracking interrupted · Restart camera'}
  }
 }else backdrop(now)
 if(!strings.length&&!drag&&!draft)empty()
 for(const s of strings)wire(s,now)
 const next=drag?{a:drag,b:mouse}:draft
 if(next&&dist(next.a,next.b)>=6)wire({...next,...tune(next.a,next.b)},now,true)
 for(const h of hands)hand(h,now)
 requestAnimationFrame(render)
}
for(const slider of document.querySelectorAll('input[type=range]')){
 const update=()=>{
  slider.style.setProperty('--level',slider.value+'%')
  document.querySelector('#'+slider.id+'Value').textContent=slider.value
 }
 slider.addEventListener('input',update)
 update()
}
document.fonts.load('italic 27px Playfair')
requestAnimationFrame(render)
