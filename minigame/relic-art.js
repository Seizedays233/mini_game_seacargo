'use strict'
// 剪影和分享卡各有独立的画布，画笔必须跟随目标画布，不能复用主场景的闭包。
function pens(c){
 function finish(fill,stroke,width){
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function ring(x,y,r,fill,stroke,width=1){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);finish(fill,stroke,width)
 }
 function line(x,y,a,b,color,width=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);finish(null,color,width)
 }
 function box(x,y,b,d,r,fill,stroke,width=1){
   r=Math.max(0,Math.min(r,b/2,d/2))
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+b-r,y);c.quadraticCurveTo(x+b,y,x+b,y+r)
   c.lineTo(x+b,y+d-r);c.quadraticCurveTo(x+b,y+d,x+b-r,y+d)
   c.lineTo(x+r,y+d);c.quadraticCurveTo(x,y+d,x,y+d-r);c.lineTo(x,y+r)
   c.quadraticCurveTo(x,y,x+r,y);c.closePath();finish(fill,stroke,width)
 }
 return {ring,line,box}
}
// 每件藏品以包围盒中心为原点。场景、图鉴和分享卡由同一套轮廓缩放，细描线只在大图出现。
module.exports=function createRelicArt(c,{box,ring,line}=pens(c)){
 const ink='#062037',blue='#1265a4',cream='#fff2c5',white='#fffef0',rim='#a84b22'
 const gold='#ffba16',sun='#ffe554',burnt='#ef6811',aqua='#4ce7dd',teal='#067284'
 const rose='#fb4136',red='#a91d30',tau=2*Math.PI
 const palette={ink,blue,cream,white,gold,sun,burnt,aqua,teal,rose,red}
 // 2 个坐标为直线，4 个为圆滑转角，6 个为三次曲线。
 function shape(points,fill,stroke=null,width=4){
   c.beginPath();c.moveTo(...points[0])
   for(let i=1;i<points.length;i++){
     const p=points[i]
     if(p.length===2)c.lineTo(...p)
     else if(p.length===4)c.quadraticCurveTo(...p)
     else c.bezierCurveTo(...p)
   }
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 const curve=(points,color,w)=>shape(points,null,color,w)
 function arc(x,y,r,a,b,color,w){
   c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 function oval(x,y,w,h,k,b,l){
   c.save();c.translate(x,y);c.scale(1,h/w);ring(0,0,w,k,b,l);c.restore()
 }
 function spark(x,y,r,color=white){
   c.save();c.translate(x,y);c.scale(r,r)
   shape([[0,-1],[.16,-.13,.91,0],[.15,.16,0,1],[-.15,.16,-.91,0],[-.16,-.13,0,-1]],color)
   c.restore()
 }
 function bolt(x,y,r){
   ring(x,y,r,burnt,rim,1.9);ring(x-.4,y-.9,r*.76,sun);ring(x-1,y-1.6,r*.33,white)
 }
 function gem(x,y,r){
   ring(x,y,r,teal,ink,2.7);ring(x,y-r*.15,r*.76,aqua)
   ring(x-r*.29,y-r*.36,r*.26,white)
 }
 function wave(x,y,w,color,l){
   curve([[x,y],[x+w*.21,y-7,x+w*.5,y],[x+w*.78,y+6,x+w,y]],color,l)
 }
 // 邮票上的日落和灯塔，和守灯人徽章使用同一座航标。
 function tower(x,y,z){
   c.save();c.translate(x,y);c.scale(z,z)
   shape([[-10,12],[-6,-6],[6,-6],[10,12]],white,ink,2.4)
   shape([[-6,-2],[6,-2],[7.5,3],[-7.5,3]],rose)
   box(-2.6,6,5.2,6,2,blue)
   box(-6,-14,12,8,2,sun,ink,2.5)
   shape([[-9,-14],[0,-21],[9,-14]],rose,ink,2.4)
   line(-9,-5,9,-5,ink,2.6)
   c.restore()
 }
 function stamp(fine){
   c.rotate(-.14)
   // 连续齿孔和纸边连成轮廓，透出背景。
   c.beginPath();c.moveTo(-33,-41)
   for(let i=0;i<6;i++)c.quadraticCurveTo(-27.5+11*i,-48,-22+11*i,-41)
   for(let i=0;i<8;i++)c.quadraticCurveTo(40,-35.875+10.25*i,33,-30.75+10.25*i)
   for(let i=0;i<6;i++)c.quadraticCurveTo(27.5-11*i,48,22-11*i,41)
   for(let i=0;i<8;i++)c.quadraticCurveTo(-40,35.875-10.25*i,-33,30.75-10.25*i)
   c.closePath();c.fillStyle=cream;c.fill();c.strokeStyle=ink;c.lineWidth=5;c.stroke()
   box(-27,-35,54,67,5,'#45cafa',ink,3)
   c.save();c.clip()
   ring(13,-21,10,sun);ring(13,-22,8,'#fff27e')
   shape([[-27,9],[2,6],[12,0,27,2],[29,34],[-27,34]],blue)
   tower(20,3,.45)
   shape([[-30,10],[-17,4,-3,12],[14,19,29,11],[29,33],[-30,33]],'#0b9fbb')
   wave(-21,21,33,aqua,3.2);line(15,22,21,22,cream,2.2)
   if(fine){line(-23,-26,-11,-26,white,2);line(-6,27,16,27,'#b0ffff',1.9)}
   // 圆肚海鸥叼着半根早餐。
   c.save();c.translate(-3.6,-2.1)
   shape([[-5,-4],[-13,-23,-22,-18,-19,-11],[-21,-14,-25,-12,-21,-8],[-17,-1,-11,0,-5,0]],white,ink,2.7)
   shape([[-19,1],[-6,-1],[-2,-14,6,-13,8,-6],[9,5,0,9,-10,6]],white,ink,2.8)
   shape([[6,-7],[15,-4],[6,-2]],gold,rim,1.8)
   ring(2,-7,1.65,ink)
   curve([[-13,2],[-6,5,-3,2]],'#6eb9e0',2.3)
   if(fine){
     c.translate(11,-3);c.rotate(-.23)
     box(-1.7,-1,3.9,12.2,1.9,'#ffa52d','#703924',1.45)
     line(.4,1,.4,8,sun,1.1)
   }
   c.restore()
   c.restore()
   box(-27,-35,54,67,5,null,ink,3)
   if(fine)for(let i=-1;i<=1;i++)line(i*9-2,37,i*9+2,37,'#e19346',2)
 }
 function wax(x,y,z,crab){
   c.save();c.translate(x,y);c.scale(z,z)
   ring(0,2,15,red,'#641c26',3.3);ring(0,-1,15,rose,'#831e2e',2.6)
   ring(0,-1,11,'#cb1730','#ff7960',2.4)
   arc(0,-1,13.3,3.65,4.48,'#ffdd98',2.6)
   if(crab){
     oval(0,1,5.9,4.2,sun)
     for(const i of [-1,1]){
       ring(i*7,-4,2.5,cream)
       line(i*5,2.5,i*7.1,4,sun,1.5)
       line(i*3,4,i*4.1,6.2,sun,1.5)
       ring(i*2.2,.25,1.15,red)
     }
   }else shape([[0,6],[-13,-2,-4,-10,0,-4],[4,-10,13,-2,0,6]],cream)
   c.restore()
 }
 function envelope(crab,fine){
   c.rotate(crab?.14:-.19)
   const paper=crab?'#eafaff':'#ffe09b',trim=crab?'#5088af':'#ab5c2b'
   if(!crab){
     c.save();c.rotate(.31);box(-31,-30,63,50,4,'#ffae4b',ink,4)
     box(-28,-27,56,39,3,cream);line(-20,-22,14,-22,'#cf7c34',2)
     c.restore()
   }
   box(-43,-27,86,59,7,crab?'#69bde8':'#e58733',ink,5)
   box(-41,-25,82,51,5,paper)
   shape([[-40,21],[-1,-11],[40,21],[40,25],[-40,25]],crab?'#bfeaf5':'#ffc35f')
   for(const i of [-1,1])line(i*39,21,i*6,-3,trim,2.8)
   shape([[-40,-21],[40,-21],[40,-15],[5,10,-5,10,-40,-15]],crab?'#a5d1e7':'#f09335')
   shape([[-40,-21],[40,-21],[4,7,0,7,-4,6]],crab?white:cream)
   curve([[-40,-20],[-5,5],[-1,9,5,5],[40,-20]],trim,3.3)
   if(crab){
     for(const y of [-22,23])for(let j=-3;j<=3;j++)line(j*10-2,y+2,j*10+2,y-2,j%2?rose:blue,4.5)
     if(fine){
       c.save();c.translate(24,-9);c.rotate(.18)
       ring(0,0,10,null,'#224e83',1.7);ring(0,0,7,null,'#224e83',1)
       for(const v of [-3,0,3])line(-15,v,2,v,'#224e83',1.4)
       c.restore()
     }
     wax(0,4,1.08,true);spark(-33,-24,8)
   }else{
     line(-27,-23,-27,25,'#e18f36',5);line(-27,-23,-27,24,cream,2)
     if(fine)for(let i=0;i<3;i++)line(24-i*4,14+i*3,30-i*4,14+i*3,trim,1.8)
     wax(-1,4,.93,false)
   }
 }
 function seal(fine){
   c.rotate(.16)
   box(-36,19,72,22,6,red,ink,5);box(-32,24,64,11,3,rose)
   line(-25,32,20,32,'#ff9175',3.1)
   shape([[-31,20],[-31,6,-13,13,-12,2],[-12,-14],[12,-14],[12,2],[12,13,31,6,31,20]],burnt,ink,5)
   shape([[-25,17],[-24,12,-9,13,-9,3],[-9,-6],[5,-6],[5,8,11,11,17,17]],gold)
   box(-38,13,76,14,5,gold,ink,5);line(-32,17,16,17,sun,3.3);line(-29,17,-18,17,white,3)
   box(-18,-12,36,13,6,gold,ink,4);line(-12,-7,7,-7,sun,3)
   ring(0,-25,21,red,ink,5)
   ring(-2,-28,16.7,rose);arc(-2,-27,13.5,3.38,4.44,'#ff9772',5)
   oval(-10,-35,5,2.9,white);ring(1,-39,2,cream)
   if(fine)for(const x of [-31,31])bolt(x,20,2.5)
 }
 function book(fine){
   c.rotate(.18)
   box(-33,-34,67,75,8,'#146483',ink,5)
   box(-29,-28,59,65,6,'#e39135',ink,3)
   box(-28,-29,58,62,6,cream)
   line(-22,31,25,31,'#cb7832',1.8)
   shape([[7,15],[20,15],[20,43],[13,39],[7,44]],rose,ink,3.1)
   box(-34,-41,68,67,8,'#109d9e',ink,5)
   box(-30,-38,60,56,5,'#22cbbb')
   box(-32,-39,12,63,5,'#087689')
   line(-21,-38,-21,23,ink,3.2)
   for(const y of [-27,12])line(-32,y,-22,y,gold,5)
   for(const i of [-1,1]){
     c.save();c.translate(32,-7+30*i);c.scale(1,-i)
     shape([[0,0],[-13,0],[0,13]],sun,rim,2.4)
     c.restore()
   }
   if(fine){
     for(let i=-2;i<=2;i++)line(i*5+2,-33,i*5+4,-33,cream,1.4)
     line(-27,-17,-27,2,aqua,2.4)
   }
   // 书封上的月亮和卷起的浪。
   ring(11,-15,12,sun,teal,2)
   ring(16,-20,9.2,'#22cbbb')
   shape([[-16,8],[-5,6,-8,-11,3,-10],[9,-10,10,-4,5,-1],[4,-6,-1,-3,1,1],[5,8,15,-3,24,4],[17,15,2,16,-16,8]],'#177bd4',teal,2.4)
   curve([[-15,6],[-7,4,-7,-10,2,-10],[8,-10,9,-4,6,-3]],white,3.6)
   wave(-9,9,31,aqua,3);ring(-12,-10,2.4,white)
 }
 function coral(fine){
   const stems=[
     [[-7,34],[0,14,3,-6],[-1,-22,4,-39]],
     [[-3,14],[-29,11,-33,-16]],
     [[-21,5],[-11,-7,-19,-26]],
     [[-14,-11],[-4,-19,-10,-34]],
     [[-31,-6],[-43,-8,-39,-17]],
     [[0,-13],[21,-13,19,-32]],
     [[0,6],[35,4,34,-17]],
     [[19,2],[19,-7,24,-10]],
     [[12,-18],[28,-20,29,-30]]
   ]
   for(const [color,w] of [[ink,16.4],['#c92a35',11],[rose,8.8]]){
     c.save()
     if(color===rose)c.translate(-.95,-1)
     for(const s of stems)curve(s,color,w)
     c.restore()
   }
   for(const s of stems){
     const p=s[s.length-1]
     ring(p[p.length-2]-1,p[p.length-1]-1.8,2.9,'#ff9e66')
   }
   curve([[-3.6,10],[2,-1,-3,-14]],'#ff914d',3.3)
   curve([[-23,2],[-28,-2,-29,-10]],'#ff9e66',3)
   curve([[16,0],[27,-3,29,-9]],'#ff9e66',3)
   if(fine)for(const [x,y] of [[-2,-24],[6,-15],[-13,7],[-5,15],[3,1],[-17,-19],[25,-22]])ring(x,y,1.55,cream)
   shape([[-36,36],[-36,25,-26,27],[-22,14,-10,21],[4,14,15,24],[29,19,35,35],[22,46,-17,45,-36,36]],teal,ink,4)
   curve([[-31,32],[-27,28,-23,31],[-19,21,-12,25]],aqua,3.8)
   c.translate(17,25);c.rotate(-.17)
   shape([[-21,-11],[-7,-16],[6,-11],[22,-15],[22,12],[7,16],[-7,11],[-21,16]],cream,ink,4)
   shape([[-6,-14],[6,-9],[6,13],[-6,10]],'#ffba5c')
   if(fine){
     shape([[-19,1],[-12,-3,-9,10],[-19,13]],'#56c9bc')
     for(const [x,y] of [[-14,-4],[-9,-6],[-4,-5],[-1,0],[3,4],[8,3]])ring(x,y,1.45,'#853724')
   }
   line(10,-6,17,1,rose,3.5);line(10,1,17,-6,rose,3.5)
 }
 function pearl(fine){
   c.rotate(-.09)
   const shell=[[-17,30],[-47,6,-47,-6,-37,-11],[-42,-26,-25,-27],[-21,-41,-10,-36],[-2,-47,12,-36],[24,-39,28,-25],[44,-24,39,-9],[52,1,18,29],[0,37]]
   shape(shell,'#9f51cd',ink,5)
   shape([[-37,-9],[-39,-24,-24,-23],[-19,-37,-10,-33],[1,-43,11,-33],[21,-36,27,-22],[41,-22,37,-10],[28,11,0,28]],'#fa85c4')
   for(const x of [-36,-23,-10,12,26,38]){
     let y=-36+x*x*.019
     curve([[x,y],[x*.81,-3,x*.23,21]],'#a33787',3)
     if(fine)curve([[x-4,y+4],[x*.64-3,-5,x*.2,18]],'#ffc6e5',2.7)
   }
   oval(0,24,36,15,'#562274',ink,5.5)
   ring(0,4,25,'#264edc',ink,4.8);ring(-1,1,22.3,'#138fdc')
   ring(-3,-2,18.9,'#2ee0f7')
   arc(0,4,21,.52,1.87,'#97aaff',4)
   arc(-1,2,16.7,3.38,5.25,'#a3fff5',5)
   oval(-10,-7,6.3,5.6,white);ring(-14,2,2.3,white)
   spark(12,7,7.8,white);spark(28,-23,11.5,sun);spark(29,-23,6,white)
   shape([[-40,15],[-28,13,-21,22],[-5,17,0,25],[10,18,22,22],[29,14,39,14],[39,29,24,32],[14,42,0,42],[-25,40,-40,15]],'#c964c0',ink,4.8)
   curve([[-36,19],[-25,19,-21,26],[-5,20,0,29],[12,21,22,26],[30,18,35,18]],'#ffbae3',5)
   if(fine){
     for(const x of [-20,-10,0,10,20])ring(x,34-x*x*.012,1.8,cream)
     spark(-34,-27,6)
   }
 }
 function compass(fine){
   c.rotate(-.19)
   // 旧船票卡在罗盘边上。
   c.save();c.translate(22,-22);c.rotate(.6)
   shape([[-14,-21],[14,-21],[14,-16],[8,-12,14,-8],[14,19],[6,15],[1,20],[-4,15],[-14,18],[-14,-8],[-8,-12,-14,-16]],cream,ink,3.8)
   line(-7,-16,8,-16,rose,3);line(-5,-10,9,-10,teal,2.3)
   c.restore()
   ring(-1,-33,11,gold,ink,4.5);ring(-1,-33,5,teal,ink,2.5)
   c.translate(-2,5)
   ring(0,2,39,burnt,ink,5)
   ring(0,-1,38,gold,rim,2.2)
   arc(0,-1,34.8,2.74,4.74,sun,5);arc(0,-1,34.8,3.85,4.34,white,3)
   ring(0,-1,29.8,'#08537d',ink,3.8);ring(0,-1,22.5,teal)
   c.translate(0,-1)
   for(let i=0;i<8;i++){
     const r=i%2?16:23
     shape([[-4,-6],[0,-r],[0,-3]],aqua)
     shape([[0,-r],[4,-6],[0,-3]],'#1095a1')
     if(fine)line(0,-25.7,0,-23,cream,2.2)
     c.rotate(Math.PI/4)
   }
   c.rotate(.74)
   shape([[-8,0],[0,27],[8,0]],cream,ink,3.2)
   shape([[-8,0],[0,-27],[8,0]],rose,ink,3.2)
   shape([[0,-22],[0,-4],[-5,-3]],'#ff9665')
   shape([[0,22],[0,4],[5,3]],'#82d4ec')
   ring(0,0,6,gold,ink,3.3);ring(-1,-1.7,2.1,white)
   c.rotate(-.74);spark(32,-14,7.5)
 }
 function key(fine){
   c.rotate(.51)
   box(-11,-11,19,57,5,burnt,ink,4.6)
   box(-8,-11,12,54,2,gold)
   shape([[0,16],[22,16],[22,26],[15,26],[15,31],[23,31],[23,41],[0,41]],gold,ink,4)
   line(0,18,0,39,gold,5)
   line(-4,-1,-4,38,sun,4)
   line(-4,13,-4,26,white,2.3)
   if(fine){line(16,21,10,21,cream,2.5);line(18,36,12,36,cream,2.5)}
   ring(0,-22,23,burnt,ink,5);ring(0,-24,20.5,gold)
   arc(0,-23,18.8,3.06,5.65,sun,4.2);arc(0,-23,18.8,3.68,4.29,white,3.7)
   ring(0,-22,11,teal,ink,4)
   box(-14,-4,26,11,4,gold,ink,4)
   line(-8,0,2,0,sun,2.4)
   curve([[-6,-21],[-40,-23,-42,-3,-29,4]],ink,8)
   curve([[-6,-21],[-40,-23,-42,-3,-29,4]],rose,4)
   c.translate(-27,11);c.rotate(-.68)
   shape([[-13,-4],[-14,-17,-10,-16,-4,-10],[0,-12,6,-10],[14,-18,14,-11,13,-5],[22,19,-23,18,-13,-4]],aqua,ink,3.8)
   for(const i of [-1,1])oval(i*6,0,1.7,2.8,ink)
   curve([[-3,4],[0,8,3,4]],teal,2)
 }
 function bell(fine){
   c.rotate(.16)
   ring(0,-33,12,gold,ink,4.6);ring(0,-33,5,teal,ink,3)
   const dome=[[-35,19],[-20,9,-31,-27,0,-27],[31,-27,20,9,35,19]]
   shape(dome,burnt,ink,5)
   shape([[-31,18],[-19,3,-28,-24,0,-24],[19,-22,9,8,20,18]],gold)
   curve([[-18,7],[-18,-13,-10,-16]],sun,7)
   line(-17,-7,-14,-13,white,4.5)
   box(-13,-30,26,9,4,gold,ink,3.5)
   line(-7,-27,5,-27,sun,2.5)
   curve([[-26,9],[-10,3,0,5],[20,5,26,9]],rim,3.2)
   curve([[-30,14],[0,6,30,14]],sun,3.1)
   if(fine){spark(0,-5,8,cream);for(const i of [-1,1])ring(i*10,-4,1.7,cream)}
   oval(0,22,39,10,gold,ink,5.4)
   oval(0,25,33,6.4,'#6b3027',rim,3.5)
   line(-29,19,2,16,sun,2.8)
   line(0,25,0,34,ink,6)
   ring(0,35,10,red,ink,4.1);ring(-1,33,7.2,rose);ring(-4,31,2.6,cream)
   for(const i of [-1,1]){
     line(i*34,-7,i*41,-13,sun,4.2)
     line(i*35,1,i*44,0,gold,3.6)
   }
 }
 function star(fine){
   for(const i of [-1,1]){
     c.save();c.scale(i,1)
     shape([[0,14],[20,6],[33,40],[21,37],[13,46]],red,ink,4.6)
     shape([[5,19],[19,16],[28,36],[19,33],[13,40]],rose)
     line(16,24,20,33,gold,3)
     c.restore()
   }
   c.translate(0,-5)
   const pts=[]
   for(let i=0;i<10;i++){
     const r=i%2?25:43,a=i*Math.PI/5
     pts.push([r*Math.sin(a),-r*Math.cos(a)])
   }
   shape(pts,burnt,ink,5)
   for(let i=0;i<10;i++)shape([[0,-1],pts[i],pts[(i+1)%10]],i%2?gold:sun)
   curve([...pts,pts[0]],ink,4.6)
   ring(0,0,23,burnt,rim,2.6)
   ring(0,-1,20,blue,ink,3.2)
   shape([[-17,-11],[16,-3],[16,-9],[-16,-5]],aqua)
   tower(0,2,.87)
   wave(-14,10,27,aqua,2.8)
   if(fine)for(let i=0;i<5;i++){ring(0,-29,2.4,cream);c.rotate(tau/5)}
   spark(-31,-12,7)
 }
 function lens(fine){
   c.rotate(-.13)
   box(-29,25,58,16,5,'#075f80',ink,4.6)
   box(-35,35,70,10,4,gold,ink,4.1)
   for(const i of [-1,1]){
     box(39*i-7,-13,14,24,4,burnt,ink,4)
     line(41*i,-8,41*i,-1,sun,3)
   }
   c.translate(0,-3)
   ring(0,0,40,burnt,ink,5);ring(0,-1.5,37.7,gold)
   arc(0,0,37,3.3,4.85,sun,4.4)
   ring(0,0,31.5,'#193f94',ink,4.4)
   ring(-2,-2,27.6,'#1a8de0')
   ring(-5,-5,22,'#40dbf9')
   c.save();ring(0,0,29);c.clip()
   shape([[-30,14],[-16,2,0,10],[13,16,29,4],[31,31],[-30,30]],'#0d509d')
   wave(-24,17,40,aqua,3);line(5,22,16,20,'#85ecff',2)
   c.rotate(.13)
   box(-6,-13,6,8,1.2,rose,ink,1.9)
   box(-10,-7,18,11,1.8,white,ink,2.4)
   shape([[-15,3],[16,2],[9,12],[-8,12]],'#ed4a25',ink,2.7)
   for(const i of [-6,-1,4])box(i-1.3,-4,2.8,4,1,blue)
   line(-9,6,6,6,gold,1.8)
   ring(13,-2,3.7,'#0b69fe',white,1.4);ring(12.5,-2.6,1.35,white)
   c.restore()
   arc(-2,-2,21.7,3.34,4.18,white,5.5)
   arc(-2,-2,21.7,4.5,4.8,white,3.7)
   arc(0,0,26,.3,1.06,'#90efff',3.3)
   if(fine)for(let i=0;i<6;i++){bolt(0,-35.7,2.3);c.rotate(tau/6)}
   spark(28,-29,10)
 }
 function gear(fine){
   c.rotate(.14)
   const cog=[]
   for(let i=0;i<9;i++){
     for(const [off,r] of [[-.35,35],[-.2,35],[-.16,44],[.16,44],[.2,35]]){
       const a=off+tau*i/9;cog.push([r*Math.sin(a),-r*Math.cos(a)])
     }
   }
   c.save();c.translate(0,3);shape(cog,burnt,ink,5);c.restore()
   shape(cog,gold,ink,4.5)
   for(let i=0;i<9;i++){
     line(-4,-40,4,-40,sun,3)
     line(-6,-37,-4,-40,cream,2.4)
     c.rotate(tau/9)
   }
   ring(0,0,31,sun)
   ring(0,0,26,'#124564',rim,3);ring(0,1,24,'#083855',ink,3)
   const coil=[]
   for(let i=0;i<=54;i++){
     const a=i*.228,r=22-i*.26
     coil.push([r*Math.cos(a),r*Math.sin(a)])
   }
   curve(coil,'#328cbd',6);curve(coil,aqua,3.2)
   gem(0,0,8.7)
   if(fine)for(let j=0;j<6;j++){bolt(0,-30.6,2.5);c.rotate(tau/6)}
   spark(-22,-22,9)
 }
 function reelComb(fine){
   c.rotate(-.37)
   for(let i=0;i<8;i++){
     const x=-35+i*10
     if(i===4){
       shape([[x-4,-9],[x+4,-9],[x+4,13],[x,8],[x-4,14]],gold,ink,3.3)
       line(x,-2,x,3,sun,2.6)
       continue
     }
     const len=27+4*Math.sin(Math.PI*i/7)
     box(x-4.5,-10,9,len+10,4.5,burnt,ink,3.6)
     box(x-3,-8,5.7,len+5,2.7,gold)
     line(x-1,0,x-1,len-9,sun,2.6)
   }
   box(-43,-28,86,25,8,teal,ink,5)
   box(-40,-25,80,16,6,'#18d6bc')
   line(-32,-22,6,-22,'#acfff1',3)
   c.save();c.translate(-8,-16);c.rotate(.055)
   box(-17,-8,34,16,2.2,cream,ink,2)
   line(-12,-3,0,-3,rim,1.8);line(-12,2,3,2,rim,1.8)
   ring(10,2,4.4,rose);ring(10,2,2.1,sun)
   c.restore()
   for(const x of [-32,32])bolt(x,-16,4.2)
   for(const x of [17,23]){
     line(x-4,-28,x+3,-3,ink,7)
     line(x-4,-28,x+3,-3,rose,4.3)
   }
   ring(20,-17,6,red,ink,2.3);ring(19,-18,3.6,'#ff7851')
   for(const i of [-1,1])line(5+i*2,17,5+i*4,20,cream,2.1)
 }
 function starScale(fine){
   c.rotate(.19)
   const scale=[[0,-43],[7,-31,39,-26,39,-1],[39,28,13,39,0,44],[-13,39,-39,28,-39,-1],[-39,-26,-7,-31,0,-43]]
   shape(scale,'#5243ae',ink,5)
   shape([[0,-39],[12,-24,36,-23,36,0],[33,19,15,29,0,34],[-19,29,-37,15,-36,0],[-36,-22,-10,-26,0,-39]],'#208cdc')
   shape([[0,-38],[13,-24,33,-22,34,-4],[19,-18,8,-22,0,-20],[-15,-20,-29,-11,-34,-2],[-34,-20,-10,-27,0,-38]],'#44e7dc')
   for(const i of [-1,1]){
     c.save();c.scale(i,1)
     curve([[1,35],[27,22,32,6]],'#b192ff',3.4)
     curve([[4,26],[20,17,23,8]],aqua,3.8)
     curve([[5,-28],[18,-20,23,-16]],'#dcffed',3.4)
     c.restore()
   }
   shape([[0,-24],[4,-6,22,-2],[6,0,0,21],[-5,1,-22,-2],[-5,-6,0,-24]],gold,ink,3.8)
   spark(0,-2,17,sun);spark(0,-2,10,white)
   spark(34,-23,9,sun);spark(-32,20,7,cream)
   if(fine)for(const i of [-1,1]){ring(27*i,-8,2.1,white);ring(i*15,5,1.5,sun)}
 }
 function echoRecord(fine){
   c.save();c.translate(-3,4)
   ring(0,0,41,'#152f57',ink,5)
   ring(0,0,37,null,'#3262a2',2.2)
   for(let i=0;i<2;i++){
     shape([[0,0],[-37,-6],[-34,-24,-18,-33]],'#375ab2')
     shape([[0,0],[-28,-25],[-24,-29,-18,-33]],'#75d7f9')
     shape([[0,0],[-7,-37],[3,-38,9,-36]],'#534d94')
     c.rotate(Math.PI)
   }
   for(let i=0;i<4;i++)ring(0,0,22+i*4.4,null,i%2?'#081933':'#4975ad',1.5)
   ring(0,0,18,rose,ink,3.3)
   ring(0,-1,15.3,'#ff7835')
   ring(-2,-2,10.7,sun)
   ring(2,-5,9.6,'#ff7835')
   ring(0,0,3.6,ink,cream,1.7)
   if(fine){spark(7,-8,4,white);arc(0,0,39,3.28,3.98,aqua,2.6)}
   c.restore()
   c.translate(28,-21);c.rotate(-.13)
   for(const [w,col] of [[11,ink],[4.8,aqua]]){
     curve([[-10,3],[-10,-16],[11,-19],[11,1]],col,w)
     for(const x of [-15,6])oval(x,x<0?4:1,8.6,7,col,col,w===11?5:0)
   }
   line(-9,-11,10,-14,aqua,4.8);line(-6,-16,7,-18,white,2.3)
   spark(-32,-26,8,sun)
 }
 const icons={stamp,letter:f=>envelope(false,f),crabMail:f=>envelope(true,f),seal,book,coral,pearl,compass,key,bell,star,lens,gear,reelComb,starScale,echoRecord}
 const teaPens={ring,line,box,shape,curve,oval,spark,arc,bolt,wave,gem,palette}
 return function drawRelic(x,y,type,z=1){
   c.save();c.translate(x,y);c.scale(z*.34,z*.34)
   c.lineCap=c.lineJoin='round'
   if(type==='claimTicket'||type==='teapotLid')require('./tea-art').relic(c,type,92)
   else if(/^tea[0-7]$/.test(type))require('./tea-relics')(c,+type.slice(3),teaPens,z>=1.28)
   else icons[type]?.(z>=1.28)
   c.restore()
 }
}
module.exports.pens=pens
