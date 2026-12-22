'use strict'
const {radius,fuse}=require('./explosives')
module.exports=function createPowderArt(c,{box,ring,line}){
 const tau=Math.PI*2,rim='#231829',orange='#ff8737',hot='#fff7b1'
 function arc(r,a,b,color,w){
   c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function shape(points,fill,edge,width=1){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.closePath();c.fillStyle=fill;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
 }
 // 只在进入危险区附近或引信点燃时显示半径，始终以真实爆点为圆心。
 function warning(armed,progress){
   if(armed){
     ring(0,0,radius,'rgba(255,46,15,'+(.13+.11*progress)+')','#ff642e',2)
     arc(radius-3,-Math.PI/2,-Math.PI/2+tau*progress,hot,2.6)
   }
   for(let i=0;i<16;i++){
     const a=tau*i/16
     arc(radius,a-.077,a+.077,armed?'#fff0b7':'rgba(255,167,74,.74)',armed?2.1:1.4)
   }
 }
 function barrel(b,t,near=false){
   c.save();c.translate(b.x,b.y)
   const armed=b.fuse>0,progress=armed?1-b.fuse/fuse:0
   if(near||armed)warning(armed,progress)
   ring(1,4,16,'rgba(1,19,30,.42)')
   c.rotate(-.15+(armed?.065*Math.sin(36*progress):0))
   const flash=armed&&Math.sin(22*progress)>0
   box(-13,-15,26,30,6,flash?'#ffbb43':'#a62429',rim,2)
   box(-11,-14,18,27,5,flash?'#ffec8c':'#f34831')
   line(-9,-9,-9,8,'#ff9261',1.55)
   box(-5,-18,10,4,1.5,'#73899c',rim,1.25)
   for(const v of [-13,9]){
     box(-14,v,28,5,2,'#253042',rim,1.5)
     for(let j=-11;j<=7;j+=6)shape([j,v+.5,j+3.2,v+.5,j+5,v+4,j+1.8,v+4],'#ffcc42')
     line(-12,v,-3,v,'#ffe5ae',.86)
   }
   // 白色菱形危险品标签与黑色火苗。
   shape([0,-8.5,9,0,0,8.6,-9,0],flash?'#fffef7':'#fff2c9','#7a1a25',1)
   c.beginPath();c.moveTo(-1,-5.4);c.bezierCurveTo(-1,-2,3,-2.1,2,-3.6)
   c.bezierCurveTo(7,2.4,1,6.2,-2.7,3.5);c.quadraticCurveTo(-5,1,-2.8,-2.1)
   c.lineTo(-2.7,.5);c.closePath();c.fillStyle=rim;c.fill()
   ring(0,2.5,1.36,'#ff8025')
   ring(0,-16.4,2.1,armed||Math.sin(t*5)>.3?hot:'#f44a28','#702121',.8)
   if(armed){
     for(let j=0;j<5;j++){
       const a=-2.73+j*.58,u=(progress*4+j*.64)%1
       const x=Math.cos(a),y=Math.sin(a),r=4+13*u
       line(4*x,-17+4*y,x*r,-17+y*r,j%2?hot:orange,1.6-u)
     }
   }
   c.restore()
 }
 // 冲击波先到，白热核心收缩后，只剩碎片和上浮的泡沫。
 function detonation(f,q){
   c.save();c.translate(f.x,f.y)
   const r=f.size*(1-(1-Math.min(1,q*1.8))**3)
   const peak=Math.max(0,1-q*1.6)
   if(peak){
     const glow=c.createRadialGradient(0,0,0,0,0,r+8)
     glow.addColorStop(0,'#fffcd9');glow.addColorStop(.34,'#ffc235')
     glow.addColorStop(.74,'rgba(255,86,23,.56)');glow.addColorStop(1,'rgba(255,56,0,0)')
     ring(0,0,r+8,glow)
     for(let i=0;i<9;i++){
       const a=i*tau/9,d=r*(.19+.12*Math.cos(i*5))
       const x=d*Math.cos(a),y=d*Math.sin(a)-q*23
       ring(x,y,peak*(16+i%3*5),'#ff7523')
       ring(x*.74,y*.74,peak*(13+i%3*4),'#ffe172')
     }
     ring(0,-q*15,peak*19,'#fffce2')
   }
   if(r>1){
     ring(0,0,r,null,'#ffbe54',4*(1-q)+.3)
     for(let j=0;j<9;j++){
       const a=j*tau/9
       arc(r*.96,a,a+.42,'#fffcdc',2.7-2*q)
     }
   }
   for(let j=0;j<20;j++){
     const a=j*2.4,d=r*(.46+.51*(j*13%19)/19)
     const x=Math.cos(a),y=Math.sin(a),lift=q*q*(18+j%5*9)
     if(j%3){
       ring(x*d,y*d-lift,1+(1-q)*(j%5+1),'rgba(190,243,255,.45)','#f4ffff',.85)
     }else{
       line(x*d*.74,y*d*.74-lift,x*d,y*d-lift,orange,3.6*(1-q))
       line(x*d*.83,y*d*.83-lift,x*d,y*d-lift,hot,1.7*(1-q))
     }
   }
   c.restore()
 }
 return {barrel,detonation}
}
