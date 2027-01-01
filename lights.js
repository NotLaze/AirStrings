import {dist} from './strings.js'
const c=document.querySelector('canvas').getContext('2d')
const tones={88:'#62eaff',87:'#7adeff',85:'#99ceff',81:'#adabff',80:'#a6a1ff',78:'#b5a2ff',76:'#c7a1ff',75:'#dc97ff',73:'#f099ff'}
const fingers=['#ff9559','#ff568d','#d384ff','#68cfff','#e7faff']
const sprites=new Map()
function glow(p,color,r,alpha=1){
 if(!sprites.has(color)){
  const cvs=document.createElement('canvas')
  cvs.width=cvs.height=128
  const g=cvs.getContext('2d'),fade=g.createRadialGradient(64,64,0,64,64,64)
  for(const [n,a] of [[0,'ff'],[.12,'d8'],[.3,'6a'],[.62,'21'],[1,'00']])fade.addColorStop(n,color+a)
  g.fillStyle=fade;g.fillRect(0,0,128,128)
  sprites.set(color,cvs)
 }
 c.globalAlpha=alpha;c.drawImage(sprites.get(color),p.x-r,p.y-r,r*2,r*2);c.globalAlpha=1
}
function circle(p,r,color,width=0){
 c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2)
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function stroke(color,w,alpha){
 c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=w;c.stroke();c.globalAlpha=1
}
const dust=Array.from({length:84},()=>[Math.random()*1280,Math.random()*720,Math.random()*6.28])
export function backdrop(now){
 c.save()
 for(const [x,y,k] of dust){
  c.globalAlpha=.16+.11*Math.sin(k+now*.00072)
  circle({x,y:y+6*Math.sin(k+now*.00031)},.6+.6*Math.cos(k),'#daf7ff')
 }
 for(let j=0;j<13;j++){
  c.beginPath()
  for(let x=0;x<=1280;x+=8){
   const y=664+Math.sin(x*.006+j*.07+now*.00018)*32+Math.sin(x*.009-j*.1)*15+j*2
   c.lineTo(x,y)
  }
  stroke('#a8b4c4',1,.066)
 }
 c.restore()
}
function text(str,x,y,size,color){
 c.save();c.textAlign='center';c.font='italic '+size+'px Playfair,serif'
 c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#09091e99';c.strokeText(str,x,y)
 c.fillStyle=color;c.fillText(str,x,y);c.restore()
}
export function wire(s,now,preview=false){
 const {a,b,hit=-1e5,power=0}=s
 const len=dist(a,b),age=Math.max(0,(now-hit)/1000)
 const color=preview?'#80ffef':tones[s.midi]||'#cba5ff'
 const flash=Math.exp(-age*5)*power
 const wave=30*flash*Math.sin(age*66)
 c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));c.lineCap='round'
 c.beginPath()
 c.moveTo(0,0)
 if(flash<.004)c.lineTo(len,0)
 else c.bezierCurveTo(len*.32,wave*1.33,len*.68,wave*1.33,len,0)
 for(const [w,o] of [[18,.055],[10,.12],[5,.44]])stroke(color,w+flash*6,o)
 stroke('#ffffff',2.3+flash*3,1)
 c.restore()
 for(const p of [a,b]){
  glow(p,color,21+flash*14,.83)
  circle(p,4.8,color);circle(p,3.1,'white')
 }
 if(age<.6&&s.strike){
  const rad=age*148
  c.save();c.globalAlpha=(1-age/.6)*.75
  circle(s.strike,rad+3,color,1.6)
  for(let i=0;i<14;i++){
   const a=i*2.4,d=rad*(.4+(i%5)*.2)
   circle({x:s.strike.x+Math.cos(a)*d,y:s.strike.y+Math.sin(a)*d+age*age*35},1.7,'white')
  }
  c.restore()
 }
 const x=Math.min(1242,Math.max(38,(a.x+b.x)/2)),y=(a.y+b.y)/2
 text(s.label,x,y<90?y+40:y-20,preview?36:27+flash*6,'#fbf9ff')
}
export function hand(h,now){
 const {pts,trail}=h
 c.save();c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='lighter'
 for(const [j,i] of [4,8,12,16,20].entries()){
  const color=fingers[j],p=pts[i],path=trail[i]
  const tail=path[0],strength=Math.max(0,1-(now-path.at(-1).time)/85)
  if(path.length>1&&strength&&dist(tail,p)>1.2){
   const fade=c.createLinearGradient(tail.x,tail.y,p.x,p.y)
   fade.addColorStop(0,color+'00');fade.addColorStop(1,color+'af')
   c.beginPath();c.moveTo(tail.x,tail.y)
   for(let k=1;k<path.length-1;k++){
    const q=path[k],r=path[k+1]
    c.quadraticCurveTo(q.x,q.y,(q.x+r.x)/2,(q.y+r.y)/2)
   }
   c.lineTo(p.x,p.y)
   stroke(fade,4.2,.21*strength)
   stroke(fade,1.55,.68*strength)
  }
  glow(p,color,25,.65)
  circle(p,3.1,'#fffdf7')
 }
 if(h.pinch){
  glow(h.center,'#ffbded',29,.52)
  circle(h.center,9,'#fffdf7',1.35)
 }
 c.restore()
}
export function empty(){
 c.save();c.textAlign='center';c.fillStyle='white';c.font='bold 40px Space,sans-serif'
 c.fillText('Stretch your first string',640,334)
 c.font='23px Space,sans-serif';c.fillStyle='#cbd7ee';c.fillText('Pinch, pull apart and release',640,378);c.restore()
}
