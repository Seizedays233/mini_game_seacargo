'use strict'
// 48 单位方形内的装备实物。中心锚点，透明底，所有变换均留在图标内部。
module.exports=function equipmentArt(c,art,ui){
 const {box,ring,line,gradient}=ui
 const ink='#03182e',edge='#123d54',white='#f0ffff',ice='#97eaff',mint='#61ffdc',gold='#ffcb49',cream='#fff3ae'
 const gunKeys=['damage','rifle','pierce','sonic','scatter','charged','disc']
 const ramp=(y,h,mid,light,deep)=>{
   const g=gradient(y,h,light,deep)
   g.addColorStop(.38,mid);g.addColorStop(.7,mid)
   return g
 }
 const brass=(y,h)=>ramp(y,h,'#ffb92e','#fff391','#c35812')
 const steel=(y,h)=>ramp(y,h,'#79b6ca','#e6fcff','#276185')
 const jade=(y,h)=>ramp(y,h,'#13c4b1','#91fff0','#086582')
 const coral=(y,h)=>ramp(y,h,'#ff5940','#ffb666','#b3222a')
 function shell(x,w,a,b,d){
   const g=c.createLinearGradient(x,0,x+w,0)
   g.addColorStop(0,d);g.addColorStop(.22,a);g.addColorStop(.4,b);g.addColorStop(.74,b);g.addColorStop(1,d)
   return g
 }
 function plate(p,fill,stroke=ink,w=2){
   c.beginPath();c.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
   c.closePath();c.fillStyle=fill;c.fill()
   if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
 }
 function arc(x,y,r,a,b,k,w){
   c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()
 }
 function pair(fn){
   for(const sign of [-1,1]){c.save();c.scale(sign,1);fn(sign);c.restore()}
 }
 function air(x,y,r){
   ring(x,y,r,gradient(y-r,2*r,'#48e4ee','#07678e'),'#b9fffa',1.25)
   arc(x,y,r*.6,3.7,4.5,white,1.5)
 }
 function bolt(x,y,r=1.5){
   ring(x,y,r,gold,ink,.9);ring(x-.38,y-.55,.56,white)
 }
 function gun(i){
   const k=[1.34,1.2,1.23,1.32,1.2,1.21,1.28][i]
   c.translate(1.5,0);c.rotate(-.35);c.scale(k,k)
   art.gun(0,0,i)
   if(i>=4)return
   c.rotate(-.23)
   if(!i){
     line(-10,2,6,2,'#d56618',1.5);line(-10,5,-7,5,gold,1.3)
     line(8,-3,12,-3,white,1.4);line(15,-4,15,.6,'#0e5774',1.5);bolt(-12,-2,1.2)
   }else if(i===1){
     line(-15,-2,-12,-2,white,1.4);line(-7,.6,7,-.2,'#12887d',1.1)
     line(1.6,4,5,4,ink,1.25);line(15,-3,17,-3,white,1.2)
   }else if(i===2){
     line(-7,-6.5,1,-6.5,white,1.2);line(-15,.2,-10,.2,'#2382b1',1.4)
     line(3,-8,3,-4,mint,1.5);line(13,-1,17,-1,white,1.1)
   }else{
     line(-14,-3,-9,-3,'#ffe8ff',1.4);line(-14,1,-4,1,'#8e48ba',1)
     arc(2,0,5,-.46,.46,white,1.1)
   }
 }
 function tank(){
   c.rotate(.32)
   box(-4,-19,8,8,2,steel(-19,8),ink,2)
   box(-8,-22,16,5,2,brass(-22,5),ink,1.8)
   box(-12,-14,24,35,10,shell(-12,24,'#bfffee','#13cdba','#076686'),ink,2.2)
   box(-11,14,22,7,3,steel(14,7),ink,2)
   box(-12,-9,24,5,2,brass(-9,5),ink,1.6)
   line(-8,-11,-5,-12,white,1.8);line(-8,-1,-8,9,white,1.6)
   line(-4,5,4,5,white,3.3);line(0,1,0,9,white,3.3)
   ring(10,-11,5.4,brass(-17,11),ink,1.7)
   ring(10,-11,3.45,edge);line(10,-11,12,-13,mint,1.55)
 }
 function drain(){
   c.translate(0,1.5);c.rotate(-.13)
   box(14,-19,6,25,3,steel(-19,25),ink,2)
   box(13,-20,8,7,2,coral(-20,7),ink,1.8)
   box(-22,-6,44,12,5,steel(-6,12),ink,2.1)
   plate([-13,-12,13,-12,18,-8,17,5,13,10,6,10,0,5,-6,10,-13,10,-17,5,-18,-8],brass(-12,22),ink,2.2)
   box(-14,-8,28,14,5,gradient(-8,14,'#09214f','#00cbce'),ink,1.7)
   line(-11,0,-6,-5,'#d1ffff',2.7);line(-5,1,0,-4,'#5cdfff',1.6);line(7,2,11,-2,'#8ffff8',2.1)
   line(-11,-10,5,-10,cream,1.5)
   ring(0,11,8.2,steel(3,16),ink,2);ring(0,11,5.6,ink)
   for(const i of [-3,0,3])line(i,9,i,13,i?ice:mint,1.5)
 }
 function critical(){
   c.rotate(-.64)
   box(-18,-7,31,14,3,steel(-7,14),ink,2.3)
   box(-20,-9,6,18,2,brass(-9,18),ink,1.8)
   box(-13,-4,18,8,2,ink)
   line(-12,-1,6,-1,'#ff5a26',4.5);line(-12,-2,6,-2,cream,1.5)
   for(const x of [-11,-5,1])box(x,-8,3.6,16,1,steel(-8,16),ink,1.1)
   plate([6,-9,15,-12,15,12,6,9],brass(-11,22))
   line(8,-6,14,-7,cream,1.7)
   c.save();c.translate(14,0);c.scale(.62,1)
   ring(0,0,11.6,brass(-12,24),ink,2.3);ring(0,0,8,ink)
   ring(0,0,5.6,'#ff4d27','#ff9e30',1.3);ring(0,0,3,cream)
   c.restore()
 }
 function combo(){
   c.translate(1.5,2);c.rotate(-.34)
   box(-21,-6,31,14,3,steel(-6,14),ink,2)
   box(-21,-9,6,20,2,brass(-9,20),ink,2)
   box(-3,-20,12,9,2,steel(-20,9),ink,2)
   box(-5,-21,16,5,1.5,brass(-21,5),ink,1.7)
   c.translate(3,2);c.rotate(.34)
   ring(0,0,16.4,brass(-16,32),ink,2.2)
   ring(0,0,12.6,gradient(-13,25,'#122f60','#03c6c5'),ink,2.1)
   arc(0,0,9.6,3.55,4.17,white,2.3)
   for(let i=0;i<4;i++){line(0,4,0,12,mint,1.8);c.rotate(Math.PI/2)}
   ring(0,0,2.3,'#ff6543',cream,1)
 }
 function reload(){
   c.translate(2.5,1);c.rotate(.3)
   for(const x of [-7,0,7]){
     box(x-3,-21,6,15,3,shell(x-3,6,cream,gold,'#c55911'),ink,1.6)
     line(x-1,-18,x-1,-15,white,1.2)
   }
   plate([-12,-13,12,-13,11,3,6,18,-15,18,-11,2],steel(-13,31),ink,2.2)
   box(-13,-13,26,6,2,jade(-13,6),ink,1.8)
   for(const i of [-6,0,6]){
     line(i,-3,i-1,4,edge,2.8);line(i-1,4,i-3,11,edge,2.8)
     line(i+.6,-3,i-.2,2,ice,1)
   }
   box(-17,14,25,6,2,brass(14,6),ink,2)
 }
 function magnet(){
   c.translate(2,0);c.rotate(.24)
   box(-13,-10,27,26,9,brass(-10,26),ink,2)
   for(let i=0;i<4;i++){
     const x=i*6.7-13,y=[-17,-21,-19,-15][i]
     box(x,y,6.8,-y-3,3.3,brass(y,-y-3),ink,1.8)
     line(x+1.6,y+6,x+5,y+6,'#774028',1.5)
   }
   line(-9,8,-18,-2,ink,11);line(-9,8,-18,-2,'#ffb432',7)
   line(-17,-3,-15,-1,cream,2)
   box(-12,12,24,8,3,steel(12,8),ink,2.2)
   line(-5,16,5,16,mint,2.5)
   ring(1,3,10,edge,ink,1.5)
   arc(1,3,5.4,0,Math.PI,'#ff4f43',4.3)
   for(const x of [-4.4,6.4]){line(x,3,x,.5,'#ff4f43',4.3);box(x-2.1,-3,4.2,4,.5,white)}
 }
 function bubble(){
   c.translate(1,1);c.rotate(-.22)
   box(-14,-13,25,31,5,shell(-14,25,'#bafff7','#0888aa','#043e69'),ink,2.2)
   box(-11,-19,18,6,2,steel(-19,6),ink,1.8)
   for(const y of [-15,13])box(-15,y,27,6,2,brass(y,6),ink,1.8)
   for(const x of [-9,-4,1,6])line(x,5,x,11,'#64fbdc',2)
   line(-10,-6,-10,0,white,1.5)
   air(-2,-1,5.5);air(10,-8,6.4);air(17,-17,3.2)
 }
 function speed(){
   c.translate(3,0);c.rotate(.33)
   pair(sign=>{
     c.translate(7,sign>0?-2:2);c.rotate(-.13)
     plate([-6,-7,-1,-11,6,-7,9,18,1,16,-7,19],brass(-7,26),ink,2.2)
     plate([-3,-2,3,-2,5,14,1,12,-3,14],'#fd7918',null)
     line(1,1,2,11,cream,1.8)
     box(-6.5,-19,13,18,6.5,steel(-19,18),ink,2.1)
     box(-4,-16,8,11,4,ink)
     box(-6,-8,12,5,2,jade(-8,5),ink,1.25)
   })
 }
 function armor(){
   plate([-9,-15,9,-15,17,13,11,19,-11,19,-17,13],steel(-15,34),ink,2)
   pair(()=>{
     plate([1,-8,6,-19,15,-17,16,-6,20,-2,16,15,3,18,1,12],brass(-17,35),ink,2)
     line(7,-16,12,-15,cream,2)
     box(6,-13,7,8,1,edge,ink,1.2)
     line(7,-10,12,-10,mint,2.2)
     box(4,-2,13,7,2,coral(-2,7),ink,1.5)
     box(5,6,11,6,1.8,coral(6,6),ink,1.5)
   })
   box(-17,10,34,6,2,edge,ink,1.8)
   box(-5,9,10,8,2,brass(9,8),ink,1.6)
   box(-2.5,11.5,5,2.8,1,ink)
 }
 function reserve(){
   c.rotate(-.22)
   for(const [k,w] of [[ink,6],['#8cc7d7',2.5]]){
     c.beginPath();c.moveTo(0,-14);c.bezierCurveTo(-10,-24,-18,-17,-18,-8);c.lineTo(-18,4);c.strokeStyle=k;c.lineWidth=w;c.stroke()
   }
   box(-4,-20,10,10,2,steel(-20,10),ink,2)
   box(-6,-21,14,5,2,brass(-21,5),ink,1.6)
   box(-15,-13,33,32,12,coral(-13,32),ink,2.4)
   box(-11,-10,25,25,10,'#ff663b','#bd2631',1.5)
   line(-8,-6,-4,-8,'#ffc498',2.1)
   line(-5,3,8,3,white,4.3);line(1.5,-3.5,1.5,9.5,white,4.3)
   box(-21,0,7,8,2,brass(0,8),ink,1.6)
 }
 function current(){
   c.translate(1,0);c.rotate(-.56)
   box(-19,-9,30,18,5,steel(-9,18),ink,2)
   box(-21,-12,7,24,3,brass(-12,24),ink,1.8)
   c.translate(4,0)
   ring(0,0,17.6,brass(-18,36),ink,2.3)
   ring(0,0,14,edge,ink,1.9)
   for(let i=0;i<3;i++){
     c.beginPath();c.moveTo(-2,-2);c.quadraticCurveTo(-9,-11,1,-12)
     c.quadraticCurveTo(11,-11,6,-7);c.lineTo(2,-1);c.closePath()
     c.fillStyle=jade(-12,11);c.fill();c.lineWidth=1.2;c.strokeStyle=ink;c.stroke()
     line(-2,-9,1,-10,white,1.45);c.rotate(Math.PI*2/3)
   }
   ring(0,0,4.6,brass(-5,10),ink,1.8);bolt(0,0,1.7)
 }
 function last(){
   c.translate(1.5,1.5);c.scale(.97,.97);c.rotate(-.16)
   pair(()=>{
     plate([9,-7,22,-16,21,-9,18,-6,21,-6,18,-1,13,2,10,3],brass(-16,20),ink,1.9)
     line(13,-6,19,-11,cream,2)
   })
   box(-15,-9,30,23,3,brass(-9,23),ink,2.2)
   box(-12.5,-6.8,25,18,1.5,gradient(-7,18,white,'#ffe49d'))
   pair(()=>{line(1,1,12,10,'#dd8831',1.4);line(0,3,13,-6,'#aa421d',2.1)})
   ring(0,4,6.3,coral(-2,12),'#8d2619',1.5)
   ring(0,4,3.7,'#c51e2b','#ff9961',1.3)
   plate([-2,4,0,1,2,4,0,7],cream,null)
 }
 const draw={tank,drain,critical,combo,reload,magnet,bubble,speed,armor,reserve,current,last}
 return function icon(key,x,y,size=40){
   c.save();c.translate(x,y);c.scale(size/48,size/48)
   c.lineJoin=c.lineCap='round'
   const index=gunKeys.indexOf(key)
   if(index>=0)gun(index)
   else if(Object.prototype.hasOwnProperty.call(draw,key))draw[key]()
   c.restore()
 }
}
