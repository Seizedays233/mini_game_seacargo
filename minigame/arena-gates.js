'use strict'
// 每扇门都从水道两边的 x=±104 收口。b.gate 是碰合进度，锁扣和水花才用碰合后的时间。
module.exports=function(c,{box,line,ring,gradient}){
 const {PI,sin,cos}=Math,ink='#07182b',brass='#ecab50',light='#ffe49b'
 const clamp=v=>Math.min(1,Math.max(0,v))
 function shape(fill,edge=ink,w=1.6){
   c.closePath();c.fillStyle=fill;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function stud(x,y,r,color){
   ring(x,y,r,color,ink,1.5)
   line(x-r*.42,y-r*.38,x+r*.14,y-r*.47,light,1.3)
 }
 // 蟹不让：两条警戒杆从装甲套筒内滑出，末端的红螯勾住中央的铜销。
 function customs(k,lamp,lock){
   const x=104*(1-k)
   c.save();c.beginPath();c.rect(-1,-21,114,42);c.clip()
   c.translate(x,0)
   box(0,-11,125,22,4,gradient(-11,22,'#86b1b9','#2d495c'),ink,2.5)
   box(5,-7,115,14,2,'#142737',ink)
   for(let i=0;i<5;i++){
     const v=i*18+19
     c.beginPath();c.moveTo(v,-6);c.lineTo(v+10,-6);c.lineTo(v+3,6);c.lineTo(v-7,6)
     shape('#efab39',null)
     line(v+1,-4,v+6,-4,'#ffdc73',2)
   }
   line(6,-9,110,-9,'#c4e2d8',1.3)
   c.translate(14,0);c.rotate((1-lock)*.35)
   c.beginPath();c.moveTo(3,-7);c.quadraticCurveTo(-2,-19,-14,-16)
   c.lineTo(-13,-11);c.lineTo(-7,-7);c.lineTo(-7,4);c.lineTo(-14,6)
   c.quadraticCurveTo(-12,16,-3,15);c.quadraticCurveTo(4,13,5,4)
   shape(gradient(-16,31,'#ff8d3f','#b43127'),ink,2)
   line(-10,-14,-5,-12,'#ffd47a',2)
   stud(0,1,3.4,brass)
   c.restore()
   box(102,-16,30,32,6,'#214860',ink,2.4)
   box(105,-18,10,36,3,gradient(-18,36,'#92c2c3','#35667c'),ink,1.7)
   for(const y of [-12,12])ring(110,y,1.6,'#17334c')
   box(118,-10,10,20,4,'#041927','#63899a')
   box(121,-7,4,14,2,lamp)
 }
 // 灯母：逆序展开的玻璃百叶，透镜的扫光只在玻璃内部移动。
 function beacon(k,lamp,lock,t){
   if(k>0){
     const x=104*(1-k)
     box(x,-7,104*k+2,14,2,'#182952',ink,2)
     for(let i=0;i<5;i++){
       const u=clamp(k*5-i)
       if(!u)break
       c.save();c.translate(105-21*i,0);c.scale(u,.6+.4*u)
       const h=10+4*(i%2)
       c.beginPath();c.moveTo(0,-7);c.lineTo(-10.5,-h);c.lineTo(-21,-7)
       c.lineTo(-21,7);c.lineTo(-10.5,h);c.lineTo(0,7)
       shape(gradient(-h,2*h,'#82e0de','#284e9b'),'#101f48',2)
       line(-19,-6,-11,0,'#88b9de',1.7);line(-11,0,-2,-6,'#d8ffec',1.4)
       line(-11,2,-11,h-2,'#314875',1.5)
       ring(-10,-3,1.8,'rgba(225,255,255,'+(.5+.44*cos(2.5*t+i))+')')
       c.restore()
     }
   }
   box(104,-12,26,24,7,'#295474','#102641',2)
   box(108,-16,18,32,8,gradient(-15,30,'#d9fcf9','#5b71ca'),ink,2)
   for(const v of [-1,1]){
     box(106,v*10-2,22,4,2,'#699fa3','#12274c',1.4)
     box(111,v*16-2,12,4,2,brass,ink)
   }
   ring(117,0,7,'#113564',ink);ring(117,0,4.7,lamp)
   ring(116,-2,1.6,'#fcffff')
 }
 // 卷师傅：线盘收放时辐轮跟着转，横向距离由绳网的菱格一起消化。
 function reel(k,lamp){
   if(k>0){
     const x=104*(1-k),step=k*20.8
     for(const v of [-1,1]){
       line(x,10*v,107,10*v,ink,6);line(x,10*v,107,10*v,'#bc8b4f',3)
       c.beginPath()
       for(let i=0;i<5;i++){
         const a=x+step*i
         c.moveTo(a,8*v);c.lineTo(a+step,-8*v)
       }
       c.strokeStyle=ink;c.lineWidth=4.6;c.stroke()
       c.strokeStyle=v>0?'#d7b16c':'#a87845';c.lineWidth=2.2;c.stroke()
     }
     for(let i=0;i<5;i++)ring(x+step*(i+.5),0,2.1,'#e4c78c',ink)
     box(x,-14,7,28,2,'#6b8a7b',ink,2)
     box(x+2,-6,3,12,1,brass)
   }
   c.save();c.translate(119,0)
   ring(0,0,17,'#244752',ink,2.4);ring(0,0,13,'#10343a',brass,2)
   c.rotate(k*PI*1.7)
   for(let i=0;i<6;i++){
     c.rotate(PI/3);line(0,0,11,0,'#bc8245',3.5);ring(11,0,1.6,light)
   }
   ring(0,0,6,ink,'#e7ab57',2);ring(0,0,3.2,lamp)
   c.restore()
 }
 // 万响：两侧的暗礁向内蔓延，荧光骨齿上下交错生长。没有金属门框。
 function maw(k,lamp,lock,t){
   const x=104*(1-k)
   if(k>0){
     for(const v of [-1,1]){
       c.save();c.scale(1,v)
       c.beginPath();c.moveTo(111,3);c.quadraticCurveTo((111+x)/2,9,x,3)
       c.lineTo(x,11);c.quadraticCurveTo((111+x)/2,20,111,11)
       shape('#38376b','#100f2e',2)
       for(let i=0;i<6;i++){
         const a=103-i*17-(v===1?4:12),q=clamp((a-x+6)/12)
         if(q<=0)break
         const y=10+4*sin(PI*a/104),len=(i%3===1?20:16)*q
         c.beginPath();c.moveTo(a+6*q,y)
         c.quadraticCurveTo(a+5*q,y-len*.63,a-3*q,y-len)
         c.quadraticCurveTo(a-2*q,y-len*.44,a-6*q,y)
         shape(i%3===1?'#b3deed':'#7c9dd2','#100e33',1.45)
         ring(a,y+1,1.6,'#b499fa')
       }
       c.restore()
     }
   }
   for(const v of [-1,1]){
     c.beginPath();c.moveTo(102,0);c.quadraticCurveTo(99,v*12,110,v*19)
     c.lineTo(115,v*12);c.lineTo(128,v*16);c.lineTo(126,v*8)
     c.lineTo(137,v*4);c.lineTo(132,0)
     shape('#302553','#0c1030',2)
     line(110,12*v,116,7*v,'#675397',2)
     ring(126,6*v,1.6,'#7e9fd7')
   }
   ring(114,0,7,'#070d26','#6852a0',1.5)
   ring(114,0,3.8+.6*sin(t*2),k?'#a0dcff':lamp)
 }
 // 三件皮箱从门柱后面随滚轮送出，箱签随着滚轮的起伏摇晃。
 function luggage(i,x,k){
   c.save();c.translate(x,-2+sin(k*PI)*sin(k*34+i)*1.3)
   const blue=i===1,shade=blue?'#153458':'#632537'
   box(-7,-14,14,7,2,'#162238',ink,2)
   line(-5,-13,5,-13,'#d39859',1.8)
   box(-16,-10,32,21,4,gradient(-10,21,blue?'#62bdcf':'#ffad54',blue?'#245184':'#a63e26'),ink,2)
   box(-13,-8,26,16,2,null,shade,1)
   line(-14,-1.5,14,-1.5,shade,1.6)
   line(-12,-7,12,-7,blue?'#afece8':'#ffdc8a',1.6)
   for(const d of [-1,1]){
     box(d*9-1.8,-10,3.6,21,1,'#472e32')
     box(d*9-2.5,-3,5,5,1,brass,ink)
     for(const y of [-8,9])ring(d*14,y,1.45,brass,shade,.7)
   }
   c.rotate((i%2?.22:-.24)+.42*sin(k*PI)*sin(k*17+i))
   line(0,-7,0,-2,'#ffe6ac',1.2)
   box(-5,-3,10,9,1,'#f4dfb8',shade)
   ring(0,-1.5,1,shade)
   line(-2,2,2,2,'#c45230',1.6)
   c.restore()
 }
 function baggage(k,lamp){
   if(k>0){
     const x=104*(1-k)
     c.save();c.beginPath();c.rect(0,-20,110,40);c.clip()
     box(x,6,110,10,4,'#11283a',ink,2)
     for(let i=0;i<9;i++){
       const a=x+7+i*12
       ring(a,11,3.6,'#5f7c94',ink)
       ring(a+1.8*cos(k*20),11+1.8*sin(k*20),1,'#a5b9c4')
     }
     for(let i=0;i<3&&x+i*35<105;i++)luggage(i,x+i*35+17,k)
     c.restore()
   }
   // 两侧收件箱的黄铜滚轮与输送带同速启停。
   box(104,-17,30,34,5,gradient(-17,34,'#cd7040','#522a42'),ink,2)
   box(107,-16,23,30,4,'#213154','#e4a75e',1.6)
   c.save();c.translate(118.5,3);c.rotate(k*20)
   ring(0,0,8.5,'#573031',brass,2)
   for(let i=0;i<5;i++){
     c.rotate(PI*.4);line(0,0,0,7,'#df9447',2)
   }
   ring(0,0,3.4,brass,ink,1.5);c.restore()
   box(102,-19,33,6,2,gradient(-19,6,'#ffe89a','#bf713f'),ink,1.7)
   box(110,-12,17,6,2,'#142340',ink)
   line(113,-9,124,-9,lamp,3)
   box(102,13,33,6,2,gradient(13,6,'#dda756','#855440'),ink,1.7)
 }
 // 釉下的梅枝从门上透出，红木屏逐扇展开。靠门柱一侧先舒展。
 function lattice(k,lamp,lock,t,still){
   if(k>0){
     let u=104
     for(let i=0;i<4;i++){
       // 四扇宽度总和为 104*k，收口始终与碰合进度一致。
       const w=26*k*(1+(.81-i*.54)*(1-k))
       u-=w
       box(u,-13,w,26,1,gradient(-13,26,'#c7552b','#63213c'),'#301927',1.7)
       if(w<5)continue
       c.save();c.translate(u+w/2,0);c.scale(w/26,1)
       box(-10.4,-9.5,20.8,19,1,gradient(-10,20,'#ecffff','#73b1d3'),'#3e1b28',1.9)
       // 邻扇的花枝隔着窗棂首尾相接。
       c.save();if(i%2)c.scale(1,-1)
       c.beginPath();c.moveTo(-9,5);c.quadraticCurveTo(-1,5,4,-1)
       c.lineTo(9,-4);c.lineTo(9,-6);c.lineTo(1,-1);c.quadraticCurveTo(-4,3,-9,2)
       shape('#193980',null)
       line(-4,2,-5,-3,'#193980',1.3)
       if(i===1||i===2){
         for(let n=0;n<5;n++)ring(-4+cos(n*PI*.4)*2.7,-3+sin(n*PI*.4)*2.7,1.75,'#194b9d')
         ring(-4,-3,1.4,'#ffd861')
       }else ring(-5,-4,2.1,'#286db0')
       line(4,4,7,3,'#2761a0',2.4)
       c.restore()
       for(const v of [-1,1])line(-12,11*v,12,11*v,'#efaa57',1.2)
       c.restore()
     }
   }
   box(103,-16,30,30,4,'#642138',ink,2)
   for(const v of [103,129])box(v,-16,4,30,2,'#b44829','#3b1e2c')
   box(101,11,34,6,2,gradient(11,6,brass,'#884734'),ink,2)
   // 翘檐与窑山的蓝瓦相接。
   c.beginPath();c.moveTo(99,-18);c.quadraticCurveTo(118,-11,137,-18)
   c.lineTo(133,-10);c.quadraticCurveTo(118,-6,103,-10)
   shape(gradient(-18,10,'#6cbdda','#1d4377'),ink,2)
   line(108,-14,107,-11,'#90d7eb',2);line(128,-14,129,-11,'#90d7eb',2)
   if(!still)lantern(k,lamp,t)
 }
 function lantern(k,lamp,t,stamp){
   c.save();c.translate(118,-11);c.rotate(.21*sin(k*2*PI)+.065*sin(2*t))
   if(stamp)c.drawImage(stamp,stamp.width-64,0,64,80,-16,-4,32,40)
   else paintLantern(lamp)
   c.restore()
 }
 function paintLantern(lamp){
   line(0,21,0,32,'#8e2831',5);line(0,22,0,31,'#ff9e37',1.7)
   box(-12,1,24,21,10,gradient(1,21,'#ff7d2f','#b01a34'),'#421932',2)
   box(-8,2,16,19,8,gradient(2,19,'#ffbe3b','#e23821'),'#b4352a',1.2)
   box(-4,2,8,19,4,gradient(2,19,'#ffdc62','#f04a19'),'#d54f25',1)
   line(-5,6,-6,9,'#ffdf90',1.8)
   for(const v of [1,21])box(-6,v-2,12,4,2,brass,'#3a1e32',1.4)
   ring(0,25,2.5,lamp,ink)
 }
 const gates={2:customs,4:beacon,7:reel,9:maw,13:baggage,17:lattice}
 const sill={2:'#102f41',4:'#1d3054',7:'#133b40',9:'#161536',13:'#172438',17:'#112e43'}
 function seal(id,lock,t){
   if(lock<=0)return
   c.save();c.scale(lock,lock)
   if(id===2){
     stud(0,0,9,brass);ring(0,-1,2.8,ink);line(0,-1,0,4,ink,3)
   }else if(id===4){
     ring(0,0,14,'#163956',ink,2);ring(0,0,11,'#4e7291','#94c7bf',2)
     c.rotate(t*.5)
     c.beginPath()
     for(let i=0;i<8;i++){
       const r=i%2?3:10
       c.lineTo(cos(i*PI/4)*r,sin(i*PI/4)*r)
     }
     shape('#d1ffff',null)
   }else if(id===17){
     ring(0,0,16,'#431929',ink,2);ring(0,0,13,'#8e2f29',brass,2)
     for(let i=0;i<5;i++){ring(0,-6,4.6,'#f7c76c','#8e3024');c.rotate(PI*.4)}
     ring(0,0,3.6,'#e96737','#fff0ba',1.4)
   }
   c.restore()
 }
 function gate(b,y,t=b.clock||0,still=false){
   const id=b.tea||b.deep||(b.big?4:2),draw=gates[id]||customs
   const k=b.gate||0,closing=b.active&&b.state!=='dying',dt=(b.doorTime||0)-.72
   const lock=closing?clamp(dt*7):clamp(k*8-7)
   const lamp=!closing?'#6cfbd8':k<1&&sin(dt*28)>0?'#ffd485':'#ff6944'
   c.save();c.translate(0,y);c.lineCap='round';c.lineJoin='round'
   // 门洞露出原水道，一直等到碰合声响起才施加震动。
   const edge=y<0?-1:1
   if(b.tea&&k<1){
     // 水巷在敞开的门洞里连续过渡，避免空门看起来仍被横闩挡住。
     const wake=c.createLinearGradient(0,-21*edge,0,19*edge)
     wake.addColorStop(0,'rgba(9,58,123,0)')
     wake.addColorStop(.57,id===13?'#16477d':'#05537b')
     wake.addColorStop(1,'rgba(22,147,186,0)')
     box(-110,-21,220,42,3,wake)
     for(const d of [-1,1])for(let i=0;i<3;i++){
       const x=d*(70+i*11+sin(t+2*i)*5),a=cos(t*1.6+i)*6
       line(x,a,x+d*4,a+2,'rgba(138,238,255,'+(.36*(1-k))+')',1.4)
     }
   }else{
     box(-110,-16,220,32,3,gradient(16*edge,-32*edge,'#166a6c',sill[id]||sill[2]))
     if(k<1)for(const v of [-12,12])line(-110,v,110,v,'rgba(127,209,216,'+(.24*(1-k))+')')
   }
   if(k>0){
     c.save();c.globalAlpha*=k;box(-110,-16,220,32,3,sill[id]||sill[2]);c.restore()
   }
   if(closing&&dt>=0&&dt<.2)c.translate(0,sin(dt*88)*2.7*(1-dt*5))
   for(const sign of [-1,1]){
     c.save();c.scale(sign,1);draw(k,lamp,lock,t,still)
     if(closing&&dt>=0&&dt<.62){
       const q=dt/.62
       c.globalAlpha*=1-q
       for(let i=0;i<5;i++){
         const x=7+q*(13+i*10)+2*sin(q*12+i),h=-q*(38+(i*17)%32)
         ring(x,h+(i%2)*7,1.6+i*.48,'rgba(115,221,244,.2)','#affaff')
       }
     }
     c.restore()
   }
   seal(id,lock,t)
   c.restore()
 }
 gate.paintLantern=paintLantern
 gate.lanterns=function(y,t,stamp){
   c.save();c.translate(0,y);c.lineCap=c.lineJoin='round'
   for(const d of [-1,1]){
     c.save();c.scale(d,1);lantern(1,'#ff6944',t,stamp);c.restore()
   }
   c.restore()
 }
 return gate
}
