'use strict'

// 舷窗内的阿驰和片头共用比例。把头、阀轮、眼睛和两只手分开，握柄不随头盔晃动。
module.exports=function pilotGlass(pen){
 const {c,dot,oval,arc,box,line,poly,glow,grad,rivet,ink,cream,ice,mint,gold,metal,tau,ease}=pen
 const {sin,cos}=Math
 function helmet(look,blink,shock){
   const shell=grad(0,-34,0,32,'#fff28c','#ff9a08','#ff6a00','#f44508','#a3240a')
   const rim=grad(-27,-16,18,28,'#ff9c00','#fff9a9','#ffcd23','#ffad0a','#ffec62')
   // 上宽下收的橘色头盔，珐琅反光和金色进气罩。
   oval(0,1,36,33,shell,ink,2.6)
   arc(0,1,31.6,3.92,5.78,'#ffd173',1.3)
   oval(-18,-22,6.7,2.8,'#fffbdb',null,0,-.66)
   oval(-9,-22,3.6,1.8,'#ffeac2',null,0,-.48)
   for(const side of [-1,1]){
     const x=35*side
     oval(x,4,9,15.5,grad(x-7,0,x+7,0,'#df7500','#fff875','#ffbb0b','#ab4907'),ink,2.1)
     oval(x+side*1.1,4,5.4,11.8,'#10122c','#974002',1)
     line(x+side*2,-7,x+side*2,15,'#ffbd09',2)
     for(const y of [1,8])line(x-3.1,y,x+4.4,y,'#ffcf16',1.7)
     line(x-3,-8,x-1,-9,cream,1.5)
   }
   // 头顶的阀轮是扁圆环，留出中间的海水色负形。
   oval(0,-29,13,4.7,gold,ink,2)
   box(-5,-40,10,10,2,gold,ink,1.8)
   oval(0,-40,20,7,null,ink,7.2)
   oval(0,-40,20,7,null,gold,4.2)
   oval(0,-41.4,19.9,6.6,null,cream,1.25)
   oval(0,-41,5.2,2.6,'#ffdb21',ink,1.5)
   oval(0,-41.5,3.4,1.1,'#ed7f00')
   // 护目镜、黄铜铆圈与网格呼吸器。
   c.save();c.translate(look*2,0)
   oval(0,4,29.7,23.6,rim,ink,1.8)
   oval(0,4,24.6,18.4,grad(0,-14,0,22,'#0a3676','#020d31','#032753'),ink,1.9)
   for(let j=0;j<10;j++){
     const a=tau*(j+.5)/10
     dot(27*cos(a),4+20.8*sin(a),1.1,'#ffae04','#6a3006',.7)
     dot(27*cos(a)-.16,3.5+20.8*sin(a),.55,cream)
   }
   oval(-11,-8,6.5,2.2,'#98c9ff',null,0,-.47)
   dot(-18,-3,1.15,'#659ce7')
   for(const side of [-1,1]){
     const x=side*10.6+look*3,y=4+shock*1.6
     glow(x,y,11,'rgba(44,255,221,.38)')
     const ry=.8+(1-blink)*(5.9+shock)
     oval(x,y,4.1+shock,ry,'#94ffdb',null,0,side*.32*(1-blink))
   }
   dot(0,22,9.7,rim,ink,1.9)
   dot(0,22,7,'#181128','#bc5f00',.9)
   for(const v of [-2.5,2.5]){
     line(v,16,v,28,'#ffbf00',1.75)
     line(-6,22+v,6,22+v,'#ffbf00',1.75)
   }
   c.restore()
 }
 function arms(t,lean){
   box(-24,18,48,47,13,'#ff7717',ink,2)
   box(-28,20,11,38,5,'#df1f23',ink,1.8)
   box(17,20,11,38,5,'#df1f23',ink,1.8)
   box(-8,32,16,18,5,'#ffa806',ink,1.5)
   line(0,34,0,49,'#843815',2)
   // 伸出的双臂始终搭在操纵杆上。
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     const wobble=d*lean
     line(25,26,29,43+wobble,ink,17)
     line(25,26,29,43+wobble,'#ff7711',13)
     line(29,30,31,36+wobble,'#ffc223',3)
     line(22,59,25,40+wobble,ink,7)
     line(22,59,25,40+wobble,'#80c6ce',3)
     oval(30,38+wobble,7.4,9,gold,ink,1.7,.6)
     oval(24,37+wobble,8,8.6,grad(0,28,0,45,'#585eb1','#212564','#141641'),ink,1.9)
     oval(19,39+wobble,4,3.7,'#24295f',ink,1.3)
     oval(24,33+wobble,3,1.4,'#7d98df',null,0,-.3)
     c.restore()
   }
   box(-42,49,84,16,6,grad(0,48,0,58,'#7aa9be','#346081','#0d203a'),ink,2)
   for(let j=-2;j<=2;j++)box(j*8-2.5,52,5,2.5,1,cos(t*2+j)>.1?mint:cream)
 }
 return function windowGlass(id,p,t,stop){
   const look=sin(p*tau-.7)*(id===1?-1:1)
   const blinkAt=[.42,.65,.46,.71,.55][id]
   const blink=1-ease(0,.044,Math.abs(p-blinkAt))
   const shock=ease(.4,.49,p)*(1-ease(.58,.75,p))
   dot(0,4,78,'#04162e',ink,3)
   dot(0,0,77,metal,ink,3)
   arc(0,0,75,3.66,5.46,ice,1.8)
   dot(0,0,69,grad(-60,-39,43,56,'#b85314','#fff279','#ffb800','#b84a07'),ink,2.2)
   dot(0,0,64,grad(0,-64,0,64,'#04253f','#04608b','#2dc7da','#a7ffef'),ink,2.8)
   for(let j=0;j<14;j++){
     const a=(j+.5)*tau/14
     rivet(72.5*cos(a),72.5*sin(a),2.65)
   }
   c.save();c.beginPath();c.arc(0,0,62.7,0,tau);c.clip()
   arc(0,3,58,Math.PI,2*Math.PI,'#092e4e',5)
   for(const d of [-1,1]){
     box(d*54-6,-22,12,52,5,'#032941','#3881a0',1.3)
     for(let j=0;j<6;j++)box(d*54-3,-16+6*j,6,3.5,1,j>1+sin(j+t)?mint:'#136581')
   }
   c.save();c.translate(0,1+Math.sin(t*2)*1.5+stop*2)
   arms(t,sin(t*2)*1.35)
   c.translate(look*2,-5+stop*2)
   c.rotate(look*.083+stop*.035)
   helmet(look,blink,shock)
   c.restore()
   const pane=grad(0,-62,0,57,'rgba(109,249,255,.24)','rgba(14,72,158,0)','rgba(18,82,157,0)','rgba(62,224,255,.27)')
   dot(0,0,64,pane)
   c.save();c.translate(-11+19*p,0)
   poly([-80,-18,-28,-79,-3,-79,-72,9],'rgba(229,255,255,.19)')
   poly([7,74,81,-31,81,-22,18,73],'rgba(225,255,255,.13)')
   c.restore()
   arc(0,0,59,3.53,4.07,'#c6faff',3.8)
   arc(0,0,59,4.16,4.26,ice,2.6)
   arc(0,0,60,.04,.59,'#7feaff',1.9)
   c.restore()
 }
}
