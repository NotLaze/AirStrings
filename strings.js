export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function crossing(a,b,s){
 const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y
 const side=p=>(p.x-s.a.x)*dy-(p.y-s.a.y)*dx
 const u=side(a),v=side(b)
 if(u*v>0||u===v)return false
 const t=u/(u-v),x=a.x+t*(b.x-a.x),y=a.y+t*(b.y-a.y)
 const pos=((x-s.a.x)*dx+(y-s.a.y)*dy)/(dx*dx+dy*dy)
 return pos>0&&pos<1
}
// Coordinates measured on the 720 x 376 instrument area in the clip.
export const layout=[
 [88,175,82,234,75],[87,155,127,241,123],[85,132,188,249,178],[81,124,259,269,245],
 [76,388,72,610,73],[75,392,122,626,124],[73,394,172,650,174],[80,382,242,565,242]
]
export const tuning=[88,87,85,81,80,78,76,75,73]
const lengths=[59,86,117,146,183,204,222,234,256].map(x=>x*1280/720)
export function note(midi){
 return {midi,hz:440*2**((midi-69)/12),label:'C C# D D# E F F# G G# A A# B'.split(' ')[midi%12]+(Math.floor(midi/12)-1)}
}
export function pitch(a,b,free=false){
 const length=dist(a,b)
 if(free){
  const scale=[48,50,52,55,57,60,62,64,67,69,72,74,76,79,81]
  return note(scale[Math.max(0,Math.min(14,Math.round(15-length/50)))])
 }
 const i=lengths.findIndex((v,i)=>i===lengths.length-1||length<(v+lengths[i+1])/2)
 return note(tuning[i])
}
export function preset(){
 const point=(x,y)=>({x:x*1280/720,y:y*720/376})
 return layout.map(([m,x,y,u,v])=>({a:point(x,y),b:point(u,v),...note(m)}))
}
export function gesture(){
 let draft=null,blocked=false
 return (pins,lost=false)=>{
  if(lost){blocked=true;draft=null}
  if(!pins.length)blocked=false
  if(blocked)return {}
  if(draft&&pins.length<(draft.dual?2:1)){
   const done=draft
   draft=null;blocked=pins.length>0
   return dist(done.a,done.b)>=65?{done}:{}
  }
  if(pins.length) draft={a:pins.length===2?pins[0]:draft?.a||pins[0],b:pins.at(-1),dual:pins.length===2}
  return {draft}
 }
}
