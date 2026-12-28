'use strict'
// 试射水域。礁石、海试站和水面折光只烘焙一次，动态光带与浮游物不参与命中检测。
module.exports=function createSea(c){
 const W=720,H=432,tau=Math.PI*2
 const buffer=typeof document==='undefined'?new OffscreenCanvas(2*W,2*H):document.createElement('canvas')
 buffer.width=2*W;buffer.height=2*H
 const a=buffer.getContext('2d')
 a.scale(2,2);a.lineJoin=a.lineCap='round'
 let seed=237
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const stops=(g,colors)=>{colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g}
 const fade=(x,y,X,Y,...colors)=>stops(a.createLinearGradient(x,y,X,Y),colors)
 function rect(x,y,w,h,k){a.fillStyle=k;a.fillRect(x,y,w,h)}
 function draw(f,s,w){
   if(f){a.fillStyle=f;a.fill()}
   if(s){a.lineWidth=w;a.strokeStyle=s;a.stroke()}
 }
 function oval(x,y,w,h,k,s,l=1){a.beginPath();a.ellipse(x,y,w,h,0,0,tau);draw(k,s,l)}
 function path(p,f,s,w=1){
   a.beginPath();a.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)a.lineTo(p[i],p[i+1])
   if(f)a.closePath()
   draw(f,s,w)
 }
 function glow(x,y,r,k){
   const g=stops(a.createRadialGradient(x,y,0,x,y,r),[k,k.slice(0,7)+'00'])
   rect(x-r,y-r,r*2,r*2,g)
 }

 // 向阳的一侧通向海面。波纹远近的间距不同，避免同一图案反复平铺。
 rect(0,0,W,H,fade(0,0,0,H,'#137d94','#0c4c69','#0c3856','#0a2b48','#09223a'))
 a.save();a.translate(435,-8);a.scale(1,.52);glow(0,0,365,'#43e9e195');a.restore()
 for(let j=0;j<85;j++){
   const x=rnd()*816-100,y=rnd()**2*72,u=12+rnd()*81
   a.beginPath();a.moveTo(x,y)
   a.bezierCurveTo(x+u*.4,y-5,x+u*.7,y+2,x+u,y-3)
   a.quadraticCurveTo(x+u*.35,y+(2+rnd()*5),x,y)
   a.globalAlpha=(1-y/72)*(.03+rnd()*.23)
   draw(j%3?'#a4fff1':'#024269')
 }
 a.globalAlpha=1
 for(const [x,w,z] of [[130,13,102],[235,31,170],[287,9,103],[361,82,276],[448,19,187],[501,41,205],[603,9,121]]){
   path([x,0,x+w,0,x+w-z*.37,z,x-z*.59,z],fade(x,0,x,z,'#a7fff424','#75f6ff00'))
 }
 rect(0,0,W,H,fade(0,0,W,0,'#021e3b99','#041d3800','#041d3800','#041d3800','#021b3a91'))

 function blade(x,y,w,h,dx,k,highlight){
   a.beginPath();a.moveTo(x,y)
   a.bezierCurveTo(x-w,y-h*.36,x+dx-w,y-h*.67,x+dx,y-h)
   a.bezierCurveTo(x+dx+2*w,y-h*.59,x+w*.15,y-h*.33,x,y)
   draw(k)
   if(highlight){
     a.beginPath();a.moveTo(x,y)
     a.bezierCurveTo(x,y-h*.33,x+dx+w*.52,y-h*.6,x+dx,y-h)
     draw(null,highlight,1)
   }
 }
 function grass(x,y,z,colors){
   for(let i=-3;i<=3;i++)blade(x+rnd()*7,y,(3+rnd()*5)*z,(19+rnd()*33)*z,i*8*z,colors[(i+3)&1],colors[2])
 }
 // 远处的海崖与海带林。留白集中在玩家和靶子之间。
 for(let side=0;side<2;side++){
   a.save()
   if(side){a.translate(W,0);a.scale(-1,1)}
   a.globalAlpha=.34
   for(let i=0;i<9;i++){
     const x=i*30+7,y=145+27*i+55*rnd()+side*25
     path([x-55,H,x-40,y+14,x-23,y,x+12,y-6,x+28,y+9,x+41,H],'#072b46')
     grass(x-7,y+1,.85+rnd(),['#092f4d','#0d3650'])
   }
   a.globalAlpha=.5
   path([-2,112,12,132,16,189,47,194,50,238,62,257,64,291,76,300,80,335,127,340,219,H,-2,H],'#051f38')
   a.restore()
 }
 // 半埋在远海丘陵后的观测舱和输送管线。
 a.save();a.globalAlpha=.55
 for(const [x,y,r] of [[147,373,32],[577,342,21]]){
   const ink='#061d36'
   path([x-r*.5,y,x-r*.5,y-r*1.55,x-r*.2,y-r*1.55],null,ink,3)
   path([x+r*.61,y,x+r*.61,y-r*1.3],null,ink,1.7)
   oval(x+r*.61,y-r*1.3,1.7,1.7,'#51878f')
   oval(x,y,r,r,ink)
   oval(x,y-5,r*.82,r*.73,'#10374e')
   rect(x-r,y-5,r*2,50,ink)
   for(let j=-2;j<=2;j++)rect(x+j*r*.37-2,y,4,3,'#296176')
   path([x-r-1,y-6,x+r+1,y-6],null,'#14485c',3)
   const dir=x>360?-1:1
   a.beginPath();a.moveTo(x,y+12);a.bezierCurveTo(x+dir*67,y+12,x+dir*88,H-42,x+dir*144,H)
   draw(null,ink,8)
 }
 for(const x of [489,618]){
   rect(x,318,4,54,'#031a32')
   rect(x-2,314,8,6,'#05213b')
   rect(x,315,4,2,'#407388')
   a.beginPath();a.moveTo(x+2,320)
   a.quadraticCurveTo(x<500?524:607,346,577,335);draw(null,'#051b31',1.8)
 }
 a.restore()
 for(let j=0;j<2;j++){
   const pts=[-24,H]
   for(let i=-1;i<32;i++)pts.push(i*24,362+25*Math.sin(i*.15)+j*23+rnd()*14)
   path(pts.concat([750,H]),j?'#061d33':'#092340')
 }
 for(let i=0;i<38;i++){
   const x=rnd()*W,y=H-10-rnd()*20
   grass(x,y,.2+rnd()*.61,['#082539','#061c33'])
 }

 // 前景设备有铆钉、隔水管套和小型泛光灯，仅贴边布置。
 const ink='#03182d'
 function bolt(x,y){
   oval(x,y,1.9,1.9,ink);oval(x,y-.3,1,1,'#53829a')
 }
 function lamp(x,y,w,h){
   rect(x-2,y-2,w+4,h+4,ink);rect(x,y,w,h,'#27888f')
   rect(x+1,y+1,w-2,h-2,'#8afbeb')
   glow(x+w/2,y+h/2,22,'#4ffff43e')
 }
 for(const dir of [1,-1]){
   a.save()
   if(dir<0){a.translate(W,0);a.scale(-1,1)}
   a.beginPath();a.moveTo(0,12);a.quadraticCurveTo(46,53,105,-9);draw(null,ink,3)
   a.beginPath();a.moveTo(0,34);a.quadraticCurveTo(40,50,66,-9);draw(null,'#05243b',2)
   rect(-4,0,14,H,fade(-3,0,10,0,'#0f394f','#367089','#0b2c4b',ink))
   for(const y of [12,86,154,230,306]){
     path([-2,y,10,y,15,y+4,15,y+15,11,y+19,-2,y+19],'#153a54',ink,2)
     rect(0,y+1,10,2,'#326176');bolt(10,y+10)
     if(y===86||y===230)lamp(0,y+6,6,7)
   }
   a.restore()
 }
 rect(0,H-16,W,16,ink)
 for(let x=-4;x<W;x+=104){
   path([x,432,x,422,x+5,418,x+96,418,x+101,422,x+101,433],'#12334b',ink,2)
   rect(x+7,419,87,1.5,'#2f596f')
   for(const dx of [10,91])bolt(x+dx,426)
   if(x%208===100)lamp(x+33,424,35,4)
   else for(let i=0;i<6;i++){
     const u=x+26+i*8
     path([u,429,u+5,423],null,'#071c31',3)
   }
 }
 function rock(x,y,z){
   a.save();a.translate(x,y);a.scale(z,z)
   const v=rnd()*10
   path([-25,6,-22,-7,-11,-14,5,-18,19,-11,25,6,14,18,-19,18],'#092337',ink,2)
   path([-22,-7,-11,-14,5,-18,19,-11,6-v,-5,-6-v,-1],'#225776')
   path([-22,-7,-6-v,-1,-1,16,-17,9],'#143758')
   path([19,-11,6-v,-5,4,12,18,5],'#0a2948')
   path([-19,-9,-11,-14,4,-17],null,'#448092',1.5)
   for(let i=0;i<4;i++)oval(-6+rnd()*12,-8+rnd()*9,1.3,.9,'#09283c')
   a.restore()
 }
 function coral(x,y,z,colors,lean){
   a.save();a.translate(x,y);a.scale(z,z);a.rotate(lean)
   const branches=[[0,1,1,-9,-4,-19,-2,-29,-7,-37],[-3,-23,5,-27,7,-40],[0,-6,11,-10,18,-21,17,-32],[12,-13,24,-14,28,-23],[-3,-14,-14,-18,-19,-30],[-14,-18,-15,-24,-12,-30],[1,-9,-19,-9,-26,-16]]
   for(let i=0;i<3;i++){
     a.translate(-.37,-.45)
     for(const b of branches)path(b,null,colors[i],[7,4.5,2.2][i])
   }
   for(const b of branches)oval(b[b.length-2],b[b.length-1],2.4,2.4,colors[3])
   a.restore()
 }
 const orange=['#391f39','#b44952','#f58159','#ffbf89']
 const lilac=['#101d42','#514a9c','#9180d6','#cac3ff']
 const leaves=['#095164','#0e7b7e','#22a99f']
 for(const dir of [1,-1]){
   a.save()
   if(dir<0){a.translate(W,0);a.scale(-1,1)}
   grass(5,330,dir>0?1.26:1.57,leaves)
   rock(2,362,2.3);rock(38,399,1.5);rock(86,430,1.4)
   grass(34,384,dir>0?1.3:1,leaves)
   grass(84,423,.89,leaves)
   coral(18,381,dir>0?1.16:1.42,dir>0?lilac:orange,.25)
   coral(64,423,dir>0?1:.89,dir>0?orange:lilac,.41)
   for(const [x,y,r] of [[0,404,1.4],[30,411,1.1],[47,432,1.45],[79,435,.87],[116,432,.53]])rock(x,y,r)
   grass(11,432,.92,leaves)
   a.restore()
 }
 const particles=Array.from({length:86},()=>[rnd()*W,rnd()*H,.42+rnd()*.83,2+rnd()*7])
 const light=c.createLinearGradient(0,0,0,180)
 light.addColorStop(0,'#8cffee17');light.addColorStop(1,'#8cffee00')
 return function drawSea(t=0){
   c.save()
   c.drawImage(buffer,0,0,W,H)
   c.fillStyle=light
   for(let i=0;i<5;i++){
     const x=130+113*i+Math.sin(t*.25+i)*20,u=16+9*Math.cos(.56*t+i)
     c.beginPath();c.moveTo(x,0);c.lineTo(x+u,0);c.lineTo(x+u-59,180);c.lineTo(x-94,180);c.fill()
   }
   c.fillStyle='#8fefe9';c.beginPath()
   for(const [u,v,r,speed] of particles){
     const x=u+Math.sin(t*.43+v)*6,y=H-((v+speed*t)%H)
     c.moveTo(x+r,y);c.arc(x,y,r,0,tau)
   }
   c.globalAlpha=.29;c.fill()
   for(let i=0;i<15;i++){
     const d=(particles[i][1]+t*(12+i%5))%212
     const x=(i%2?32:W-30)+Math.sin(d*.083+i)*7+12*Math.cos(i),y=370-d,r=1.3+i%4*.78
     c.globalAlpha=.52*Math.sin(Math.PI*d/212)
     c.strokeStyle='#6bd1df';c.lineWidth=.9;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
     c.fillStyle='#bffffe';c.beginPath();c.arc(x-r*.36,y-r*.32,r*.24,0,tau);c.fill()
   }
   c.restore()
 }
}
