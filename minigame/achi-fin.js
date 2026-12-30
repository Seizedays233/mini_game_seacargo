'use strict'
// 原点是脚踝，+Y 指向蹼尖。蹼面随打水轻压，脚套不参与形变。
module.exports=function fin(c,x,y,angle,size,flex=0,far=false,wake=null){
 const ink='#180f24'
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
 c.lineJoin=c.lineCap='round'
 function paint(color,w){
   c.fillStyle=color;c.fill()
   if(w){c.lineWidth=w;c.strokeStyle=ink;c.stroke()}
 }
 function curve(x,y,b,d,u,v,col,w){
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(b,d,u,v)
   c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 c.beginPath();c.moveTo(-9,-2);c.quadraticCurveTo(-8,-9,0,-9)
 c.quadraticCurveTo(9,-9,9,-2);c.lineTo(10,9)
 c.lineTo(-10,9);c.closePath();paint(far?'#171935':'#2c2862',3.2)
 curve(-5,-4,-3,-6,1,-5,far?'#455499':'#828bde',2.6)
 c.save();c.scale(1,1-.13*Math.abs(flex))
 const u=2.4*flex
 // 让尾流从蹼尖下方伸出，随脚踝转动、打水和蹼面压缩一起变形。
 if(wake){
   c.save();c.translate(u,20);wake(Math.sign(x));c.restore()
 }
 const g=c.createLinearGradient(0,1,0,22)
 g.addColorStop(0,far?'#f19c00':'#fff064');g.addColorStop(.44,far?'#ffbf18':'#ffcf09')
 g.addColorStop(.87,far?'#ff9e03':'#ffbe00');g.addColorStop(1,'#e87600')
 c.beginPath();c.moveTo(-9,3);c.quadraticCurveTo(0,.5,9,3)
 c.bezierCurveTo(10,8,15+u,14,15+u,18)
 c.quadraticCurveTo(15+u,23,9+u,23);c.quadraticCurveTo(u,24,-9+u,23)
 c.quadraticCurveTo(-15+u,23,-15+u,18)
 c.bezierCurveTo(-15+u,14,-10,8,-9,3)
 c.closePath();paint(g,3.2)
 curve(-7,6,-1,4,7,6,far?'#ffe064':'#fff5ae',2.2)
 for(const i of [-1,1]){
   curve(i*4,10,i*5+u,14,i*6+u,18,'#dd7500',2.05)
   curve(i*4-1,10,i*5+u-1,14,i*6+u-1,18,'#ffea68',1.25)
 }
 c.restore();c.restore()
}
