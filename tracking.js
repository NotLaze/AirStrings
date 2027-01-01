import {dist,gesture,crossing} from './strings.js'
const palm=[0,5,9,13,17], tips=[4,8,12,16,20]
const lerp=(a,b,k)=>({x:a.x+k*(b.x-a.x),y:a.y+k*(b.y-a.y)})
const center=pts=>palm.reduce((p,i)=>({x:p.x+pts[i].x/5,y:p.y+pts[i].y/5}),{x:0,y:0})
const span=p=>Math.max(32,dist(p[5],p[17]),.86*dist(p[0],p[9]))
function smooth(a,b,dt){
 const speed=dist(a,b)/dt
 const tau=4+62/(1+(speed/.215)**2)
 return lerp(a,b,1-Math.exp(-dt/tau))
}
// Score the two possible assignments together. Handedness is only a hint.
function assign(frames,old,now){
 const cost=frames.map(f=>old.map(h=>{
  const dt=Math.min(now-h.time,70)
  let score=0
  for(const i of palm){
   const p=h.pts[i]
   score+=dist(f.raw[i],{x:p.x+h.v.x*dt,y:p.y+h.v.y*dt})/5
  }
  score+=Math.abs(span(f.raw)-span(h.pts))*.32
  if(f.side&&h.side&&f.side!==h.side)score+=57
  return score
 }))
 let best=Infinity,result=[]
 function visit(i,total,path){
  if(i===frames.length){if(total<best){best=total;result=path}return}
  for(let j=0;j<old.length;j++)if(!path.includes(j)&&cost[i][j]<220)
   visit(i+1,total+cost[i][j],[...path,j])
  visit(i+1,total+220,[...path,-1])
 }
 visit(0,0,[])
 return result
}
export function tracking(){
 let old=[],serial=0,step=gesture(),lastDraft=null
 return (result,now,strings,play)=>{
  const frames=result.landmarks.slice(0,2).map((list,i)=>({
   raw:list.map(p=>({x:(1-p.x)*1280,y:p.y*720})),
   side:(result.handednesses||result.handedness)?.[i]?.[0]?.categoryName
  }))
  const expired=old.some(h=>now-h.time>155&&h.pinch)
  old=old.filter(h=>now-h.time<=155)
  const match=assign(frames,old,now)
  const hands=frames.map(({raw,side},j)=>{
   const prev=old[match[j]],dt=prev?Math.max(1,now-prev.time):33
   const pts=prev&&dt<90?raw.map((p,i)=>smooth(prev.pts[i],p,dt)):raw
   const pos=center(pts)
   const v=prev?lerp(prev.v,{x:(pos.x-prev.pos.x)/dt,y:(pos.y-prev.pos.y)/dt},.64):{x:0,y:0}
   const ratio=dist(pts[4],pts[8])/span(pts)
   const wanted=ratio<(prev?.pinch ? .49 : .29)
   const count=wanted===prev?.wanted?prev.count+1:1
   const pinch=count>=2?wanted:!!prev?.pinch
   const trail={}
   for(const i of tips){
    const history=prev && dt<80 && dist(pts[i],prev.pts[i])<120 ? prev.trail[i] : []
    const path=[{...pts[i],time:now}]
    let remaining=43
    for(let k=history.length-1;k>=0&&path.length<5;k--){
     const q=history[k],d=dist(path[0],q)
     if(now-q.time>78)break
     if(d<.9)continue
     if(d>remaining){
      const part=remaining/d
      path.unshift({...lerp(path[0],q,part),time:path[0].time+(q.time-path[0].time)*part})
      break
     }
     path.unshift(q);remaining-=d
     if(remaining<1)break
    }
    trail[i]=path
   }
   return {pts,raw,side,pos,v,id:prev?.id??serial++,time:now,pinch,count,wanted,trail,
    center:pinch&&!wanted?prev.center:lerp(pts[4],pts[8],.5),prev,anchors:prev?.anchors||new Map()}
  }).sort((a,b)=>a.id-b.id)
  const missing=old.filter((_,j)=>!match.includes(j))
  const pins=hands.filter(h=>h.pinch).map(h=>h.center)
  const held=missing.some(h=>h.pinch)&&!expired
  const res=held?{draft:lastDraft}:step(pins,expired)
  lastDraft=res.draft
  const drawing=held||expired||pins.length||res.done||hands.some(h=>h.wanted)
  for(const h of hands){
   const prev=h.prev
   delete h.prev
   if(drawing||!prev||prev.pinch||prev.wanted||now-prev.time>155){h.anchors.clear();continue}
   for(const i of tips){
    const a=prev.pts[i],b=h.pts[i],speed=dist(a,b)
    const open=dist(b,h.pts[0])>dist(h.pts[i-2],h.pts[0])
    if((!open&&i!==8)||speed>Math.max(230,span(h.pts)*2.4)){h.anchors.delete(i);continue}
    if(!h.anchors.has(i))h.anchors.set(i,new Map())
    const map=h.anchors.get(i)
    // Keep the last point outside a narrow band. Slow sweeps still register.
    for(const s of strings){
     const side=p=>((p.x-s.a.x)*(s.b.y-s.a.y)-(p.y-s.a.y)*(s.b.x-s.a.x))/dist(s.a,s.b)
     const last=map.get(s)??a
     if(crossing(last,b,s)||crossing(prev.raw?.[i]??a,h.raw[i],s)){
      play(s,Math.min(1,.5+speed/60),b);map.set(s,b);continue
     }
     if(Math.abs(side(b))>=1.5)map.set(s,b)
    }
   }
  }
  old=[...hands,...missing].slice(0,4)
  return {hands,...res}
 }
}
