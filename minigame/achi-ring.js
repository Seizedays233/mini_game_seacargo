'use strict'
// 阿驰的头环。正俯视到侧视使用同一组轮廓。外圈从不填色，短柱只连接盔顶。
// r 为外环中心线半径，tilt 从俯视 0 过渡到正侧面 1，原点在盔顶底座。
module.exports=function headRing(c,x,y,r,tilt=1,light=0){
 const ink='#220f1c',k=tilt,h=1-.65*k
 c.save();c.translate(x,y);c.scale(r/20,r/20)
 c.lineJoin=c.lineCap='round'
 function cap(a,b,w,d,fill,stroke,sw){
   c.save();c.translate(a,b);c.scale(1,d/w)
   c.beginPath();c.arc(0,0,w,0,2*Math.PI)
   c.fillStyle=fill;c.fill()
   if(stroke){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke()}
   c.restore()
 }
 if(k>.02){
   const b=4+7.2*k
   cap(0,0,b,b*h,'#e6860b',ink,3.4)
   cap(0,-1.5*k,b-1.3,(b-1.3)*h,'#ffca26')
   cap(-b*.51,-2.3*k,1.8,1,'#fff8bf')
 }
 c.translate(0,-13*k)
 const a=.08*light
 function rim(start,end,width,color,off=0){
   c.beginPath();c.save();c.translate(0,off);c.scale(1,h)
   c.arc(0,0,20,start,end);c.restore()
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 // 最远的半圈、中心短柱、最近的半圈。镂空区直接露出当前海水或盔壳。
 rim(0,Math.PI*2,8.4,ink,1.1*k)
 rim(0,Math.PI*2,5.2,'#b95b02',1.2*k)
 rim(0,Math.PI*2,7.7,ink,-.5*k)
 rim(0,Math.PI*2,4.5,'#ffbd17',-.5*k)
 rim(3.46+a,5.62+a,1.9,'#fffac8',-k)
 if(k>.02){
   c.fillStyle=ink;c.fillRect(-5.45,0,10.9,13*k)
   c.fillStyle='#df7906';c.fillRect(-3.45,0,6.9,13*k)
   c.fillStyle='#ffdf38';c.fillRect(-2.6,0,2.8,12*k)
 }
 cap(0,0,4.45,4.45*h,'#ffbe0f',ink,2.6)
 cap(-.55,-.55,2.8,2.8*h,'#fff5a2')
 rim(.18,Math.PI-.18,8.4,ink,1.1*k)
 rim(.15,Math.PI-.15,5.2,'#d97900',1.1*k)
 rim(.11,Math.PI-.11,4.55,'#ffc323',-.52*k)
 rim(1.64+a,2.82+a,1.55,'#fffbc7',-1.35*k)
 c.restore()
}
