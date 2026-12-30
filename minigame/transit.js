'use strict'
const {colors}=require('./cabin')
const {voyageSeconds,lockTiming,crossesSea}=require('./docking')
const createSubmarine=require('./submarine')
const createAtlasTransit=require('./atlas-transit')
const createLift=require('./diving-lift')

// 用归一化航程驱动整段镜头，停帧、跳过和重新进入不会留下单独的粒子状态。
module.exports=function createTransit(c){
 const ink='#031a30',ice='#d9fffd',mint='#7affda',gold='#ffcf49',tau=2*Math.PI
 const submarine=createSubmarine(c)
 const atlasTransit=createAtlasTransit(c,submarine)
 const lift=createLift(c)
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
 const rand=i=>{const v=4439.23*Math.sin(i*761.14+12.7);return v-Math.floor(v)}
 function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function label(v,x,y,size,k){
   c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=k;c.fillText(v,x,y)
 }
 function path(a,f,k,w=1){
   c.beginPath();c.moveTo(a[0],a[1])
   for(let j=2;j<a.length;j+=2)c.lineTo(a[j],a[j+1])
   if(f){c.closePath();c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 }
 function line(x,y,u,v,k,w=1){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function dot(x,y,r,f,k,w=1){
   c.beginPath();c.arc(x,y,r,0,tau)
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 }
 function grad(x,y,u,v,...stops){
   const g=c.createLinearGradient(x,y,u,v)
   stops.forEach((k,i)=>g.addColorStop(i/(stops.length-1),k))
   return g
 }
 function bubble(x,y,r){
   dot(x,y,r,'rgba(126,234,255,.12)','rgba(180,250,255,.56)',.95)
   dot(x-.32*r,y-.46*r,r*.25,ice)
 }
 // 两段滑闸合拢，密封灯由橙变绿，开闸后露出新水道。
 function lock(s,w,h,y,p){
   const q=ease(0,lockTiming.closed,p)*(1-ease(lockTiming.reopen,1,p)),open=ease(.39,.56,p)
   const light=open>.5?mint:gold,tint=colors[s.level]
   rect(0,0,w,h,'rgba(3,23,42,'+q*.52+')')
   for(const side of [-1,1]){
     c.save();c.translate(w*.5+side*(1-q)*(w*.5+16),y);c.scale(side,1)
     rect(0,-y,w/2,h,grad(0,-y,0,h-y,'#082d45','#19536a','#072038'))
     for(let i=-Math.ceil(y/92);i<(h-y)/92;i++){
       const v=i*92
       rect(25,v+1,w/2-27,88,'#092839');rect(28,v+4,w/2-33,80,'#17465c')
       path([42,v+8,w/2,v+8,w/2,v+71,114,v+71,42,v+30],'#20556a')
       for(const u of [36,w/2-18])for(const a of [12,76])dot(u,v+a,2.5,'#6e929a',ink)
     }
     rect(0,-y,24,h,ink);rect(3,-y,3,h,tint)
     for(let v=-Math.ceil(y/24)*24;v<h-y;v+=24)line(11,v,20,v-10,'#ffb24e',6)
     c.restore()
   }
   c.save();c.globalAlpha=ease(.19,.33,p)*(1-ease(.64,.79,p))
   c.translate(w/2,y)
   dot(0,0,63,ink,'#517f8d',3);dot(0,0,54,'#0d4055',tint,2)
   c.save();c.rotate(open*tau/6)
   for(let i=0;i<6;i++){c.rotate(tau/6);line(0,40,0,49,light,5)}
   c.restore()
   line(-112,0,112,0,ink,54);line(-112,0,112,0,'#0b3144',48)
   dot(-113,0,4,light);dot(113,0,4,light)
   label(s.home.name+'  ·  '+(s.level===4?'升降就位':'水闸开启'),0,1,18,ice)
   c.restore()
   for(let i=0;i<24;i++){
     const k=(p*.92+rand(i+31))%1
     c.globalAlpha=.8*q*Math.sin(Math.PI*k)
     bubble(rand(i)*w,h*(1-k),2+i%6)
   }
   c.globalAlpha=1
 }
 // 近岸只有出发的珊瑚礁和抵达的沉船；两岸之间留出不见陆地的开阔水域。
 function coral(x,y,z){
   c.save();c.translate(x,y);c.scale(z,z)
   for(const [color,width] of [['#291c43',15],['#dc4161',10],['#ff9060',5]]){
     const a=width===5?-2:0
     c.beginPath()
     c.moveTo(a,8);c.bezierCurveTo(0,-22,-15,-28,-6+a,-78)
     c.moveTo(-7,-46);c.quadraticCurveTo(-38,-47,-32+a,-76)
     c.moveTo(-6,-28);c.quadraticCurveTo(29,-23,23+a,-65)
     c.moveTo(24,-45);c.quadraticCurveTo(41,-44,42+a,-56)
     c.moveTo(-10,-58);c.quadraticCurveTo(7,-57,9+a,-75)
     c.lineWidth=width;c.strokeStyle=color;c.stroke()
   }
   for(const [u,v] of [[-7,-78],[-33,-76],[22,-65],[41,-56],[8,-75]])dot(u,v,3.6,'#ffe391')
   c.restore()
 }
 function reef(w,h,y,d){
   const x=w*.73-d
   if(x<-120)return
   c.save();c.translate(x,y)
   coral(-57,-3,1.29);coral(9,31,.72);coral(-153,-18,.83)
   path([-w,h,-w,-29,-175,-28,-121,-11,-81,-16,-36,-6,-19,20,28,23,44,50,31,82,54,126,43,h],'#303359',ink,4)
   path([-w,-29,-181,-28,-121,-11,-81,-16,-36,-6,-19,20,28,23,44,50,10,35,-17,39,-53,15,-87,20,-144,4,-w,2],'#825b8f')
   path([-w,-29,-181,-28,-121,-11,-81,-16,-36,-6,-19,20,28,23,37,39,-24,27,-46,1,-120,-4,-w,-20],'#f98e83')
   path([-152,18,-93,37,-46,35,-9,65,-27,106,-75,88,-88,154,-134,192,-161,147],'#484272')
   for(let i=0;i<8;i++){
     const u=-i*24,v=56+rand(i+4)*68
     line(u,v,u+8,v-2,'#655082',5)
   }
   c.restore()
 }
 // 船坞以倾斜的船头、缆索和点亮的舷窗识别，轮廓从水雾里逐渐显现。
 function wreck(w,h,y,p){
   const x=w*(.15+(1-p)*2.27)
   if(x>w+32)return
   c.save();c.translate(x,y);c.rotate(-.18)
   const steel='#122e46',rim='#527382'
   line(147,-3,147,-167,steel,9)
   line(115,-132,179,-132,steel,6)
   line(34,-1,147,-145,steel,2.7)
   line(149,-145,279,-2,steel,2.7)
   path([147,-169,201,-169,183,-158,190,-149,147,-151],'#aa5749',steel,3)
   path([76,0,76,-46,177,-46,185,-77,270,-77,270,0],'#28516a',steel,4)
   for(let i=0;i<5;i++)rect(89+i*16,-34,10,14,i%2?'#ffd276':steel)
   for(let i=0;i<7;i++)line(9+i*24,-12,9+i*24,-31,steel,3)
   line(9,-31,153,-31,steel,3)
   path([0,-12,408,-12,408,h,97,h,86,113,52,67],'#183951',steel,4)
   path([0,-12,408,-12,407,21,23,21],'#96574d',steel,3)
   line(4,-10,403,-10,'#efb670',4)
   for(let i=0;i<6;i++){
     const u=60+i*41
     dot(u,44,10,steel,rim,2)
     if(i%3===1)dot(u,44,6,'#ffcd70')
   }
   c.restore()
 }
 function trench(w,h,y,p,t){
   const d=w*3.2*p
   rect(0,0,w,h,grad(0,0,0,h,'#1cd1de','#0589b0','#075780','#053456','#041633'))
   const ray=grad(0,0,0,h*.76,'rgba(178,255,246,.175)','rgba(82,204,251,0)')
   for(let i=0;i<13;i++){
     const x=(i*.145-.1+.12*rand(i+2))*w-d*.092+7*Math.sin(t*.7+i)
     const r=3+50*rand(i+16)**2,foot=x-w*.48+.05*x
     path([x,0,x+r,0,foot+r*1.7,h*.76,foot,h*.76],ray)
   }
   for(let i=0;i<32;i++){
     const x=rand(i)*w*1.66-d*.09-48,v=h*(.01+.104*rand(i+43))
     const l=20+40*rand(i+7)
     c.beginPath();c.moveTo(x,v);c.quadraticCurveTo(x+l*.42,v+6*Math.sin(t*3+i),x+l,v-3)
     c.lineWidth=1+i%3;c.strokeStyle='rgba(181,254,255,.27)';c.stroke()
   }
   // 两道远处山脊缓慢后移，海沟中央的谷底沉入深蓝。
   const valley=Math.sin(p*Math.PI)
   for(let j=0;j<2;j++){
     const step=58+j*21,shift=d*(.14+j*.21),base=y+h*(.1+.11*j+.14*valley)
     c.beginPath();c.moveTo(-step,h)
     for(let i=Math.floor(shift/step)-1;i<(shift+w)/step+1;i++){
       const x=i*step-shift,v=base+rand(j*100+i)*63
       c.bezierCurveTo(x-7,v+46,x+step*.12,v-13,x+step*.42,v-6)
       c.lineTo(x+step*.56,v-13);c.quadraticCurveTo(x+step*.86,v-11,x+step*.87,v+19)
     }
     c.lineTo(w+step,h);c.closePath();c.fillStyle=j?'#062042':'#0b4064';c.fill()
   }
   // 近处的鱼群和光尘比山脊移动得更快，远景只剩水色和成群的小鱼。
   for(let j=0;j<2;j++)for(let i=0;i<15;i++){
     const x=w*(.64+j*1.38)-d*.65+i*17,v=y+h*(j?.16:-.15)+Math.sin(i*31+t*1.7)*12+rand(i*17+31)*42-21
     if(x<-18||x>w+20)continue
     const r=(.5+rand(i+14)*.5)*(j?.82:1)
     path([x-10*r,v,x,v-3*r,x+6*r,v,x+11*r,v-4*r,x+11*r,v+4*r,x+6*r,v,x,v+3*r],j?'#032944':'#0b5373')
     line(x-5*r,v-r,x,v-2*r,'#5ab4cd',1)
   }
   wreck(w,h,y+h*.145,p)
   reef(w,h,y+h*.21,d*.94)
   for(let i=0;i<84;i++){
     const z=rand(3*i+1),x=(rand(i)*w-d*(z+.2)+w*5)%w
     const v=(rand(i+315)*h-t*11*z+h)%h
     line(x,v,x+z*z*5,v-1,'rgba(172,255,251,.45)',.7+z)
   }
 }
 // 离港近景拉远至海沟中部，再跟回入坞的艇首。沿途航向始终向右。
 function voyage(w,h,top,bottom,p){
   const t=voyageSeconds*p,use=h-top-bottom,y=top+use*.5
   const wide=ease(.2,.5,p)*(1-ease(.52,.79,p))
   const z=Math.min(.84,w/404,use/476)*(1-.485*wide)
   const x=w*(.42+.18*p)-(.46*w+126*z)*(1-ease(0,.208,p))+(.42*w+224*z)*ease(.78,1,p)
   const depth=use*(.119*Math.sin(p*Math.PI)-.056)
   c.save();c.globalAlpha=1-ease(.91,1,p)
   trench(w,h,y,p,t)
   c.save();c.translate(x,y+depth+3*Math.sin(t*4))
   c.rotate(.16*Math.cos(p*Math.PI));c.scale(z,z)
   submarine(t,0,1);c.restore()
   const fade=c.globalAlpha
   c.save()
   for(let i=0;i<31;i++){
     const u=(rand(i+15)+t*.15)%1
     const bx=(rand(i+319)*w-w*p*2.86+4*w)%w
     c.globalAlpha=fade*.7*Math.sin(Math.PI*u)
     bubble(bx,(1-u)*h,1.3+3.35*rand(i))
   }
   c.restore()
   const header=top+use*.19
   label('穿越海沟',w/2+1,header+2,25,ink);label('穿越海沟',w/2,header,25,ice)
   line(w/2-94,header,w/2-68,header,mint,1.7)
   line(w/2+68,header,w/2+94,header,mint,1.7)
   c.restore()
 }
 return function transit(s,w,h,top=0,bottom=0,atlas){
   const p=clamp(s.transit)
   if(p>=1)return
   c.save();c.lineJoin='round';c.lineCap='round'
   if(crossesSea(s.level))atlasTransit(s,w,h,top,bottom,p,atlas)
   else if(s.level>=10)require('./tea-film').ferry(c,s,w,h,top,bottom,p)
   else if(s.level>=5)lift(s,w,h,top,bottom,p)
   else if(s.level===3)voyage(w,h,top,bottom,p)
   else lock(s,w,h,(h+top-bottom)*.5,p)
   c.restore()
 }
}
