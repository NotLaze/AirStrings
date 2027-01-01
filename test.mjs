import assert from 'node:assert/strict'
import {gesture,crossing,pitch} from './strings.js'
const a={x:0,y:10},b={x:200,y:10},g=gesture()
g([a]);g([b]);assert.deepEqual(g([]).done.b,b)
g([a,b]);assert(g([a]).done.dual);assert(!g([a]).draft);g([])
g([a,b]);assert(!g([],true).done)
assert(crossing({x:80,y:0},{x:80,y:20},{a,b}))
assert(!crossing({x:300,y:0},{x:300,y:20},{a,b}))
assert(pitch(a,b).hz>pitch(a,{x:600,y:10}).hz)
console.log('Gesture, pitch and crossing checks passed')
import {preset} from './strings.js'
import {tracking} from './tracking.js'
assert.deepEqual(preset().map(s=>s.label),['E6','D#6','C#6','A5','E5','D#5','C#5','G#5'])
for(const s of preset())assert.equal(pitch(s.a,s.b).midi,s.midi)
function mock(x,y=200,pinch=false){
 const p=Array.from({length:21},()=>({x,y:290}))
 p[0]={x,y:380};p[5]={x:x-50,y:270};p[17]={x:x+50,y:270}
 p[8]={x,y};p[4]={x:x+(pinch?9:80),y:pinch?y:247}
 return p.map(q=>({x:1-q.x/1280,y:q.y/720}))
}
const track=tracking()
let time=0,triggers=0
const wires=[{a:{x:20,y:200},b:{x:450,y:200}}]
const tick=(...landmarks)=>track({landmarks},time+=33,wires,()=>triggers++)
tick(mock(300,189),mock(850))
let f=tick(mock(855),mock(305,192))
assert(f.hands[0].pos.x<400)
for(const y of [196,199,202,199,202,198,201])tick(mock(304,y))
assert.equal(triggers,0)
tick(mock(304,218));assert.equal(triggers,1)
assert(!tick(mock(304,220,true)).draft)
assert(tick(mock(304,220,true)).draft)
tick(mock(390,220,true));tick(mock(469,220,true))
assert(tick().draft)
tick(mock(469,220,true))
tick(mock(469,220));assert(tick(mock(469,220)).done)
assert.equal(triggers,1)
tick(mock(469,220,true));tick(mock(469,220,true));tick(mock(560,220,true))
for(let i=0;i<7;i++)assert(!tick().done)
assert(!tick(mock(565,220)).done)
console.log('Layout, hand association, jitter, pinch and dropout checks passed')
const trace=tracking()
for(let t=0;t<=192;t+=16){
 const x=200+t*1.4
 const h=trace({landmarks:[mock(x)]},t,[],()=>{}).hands[0]
 const path=h.trail[8]
 assert(Math.abs(h.pts[8].x-x)<2)
 assert(t-path[0].time<=78)
 assert(path.at(-1).x-path[0].x<=43.01)
}
assert.equal(trace({landmarks:[mock(490)]},300,[],()=>{}).hands[0].trail[8].length,1)
console.log('Fast sweep and trail limits passed')
