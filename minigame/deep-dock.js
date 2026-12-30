'use strict'

// 舱体朝局部 -y 开门。六个站点的外壳、通话转场和航道内画面共用编号与机械结构。
const colors=['#a1eef2','#8fddff','#ff994e','#ffd462','#d8c0ff','#f4f3d1']
const ink='#061627',ice='#dcf9ff',mint='#72ffdf',gold='#ffe171',cream='#ffefba',tau=Math.PI*2
const clamp=v=>Math.max(0,Math.min(1,v))
function ease(a,b,p){const v=clamp((p-a)/(b-a));return v*v*(3-2*v)}
// 航程特写在 diving-lift 中绘制，这里只保留俯视地图的泊位与安全区。
function deepDock(c){
 function line(x,y,u,v,k,w=1.5){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=w;c.stroke()
 }
 function disk(x,y,r,k,s,w=1.5){
   c.beginPath();c.arc(x,y,r,0,tau)
   if(k){c.fillStyle=k;c.fill()}
   if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
 }
 function panel(x,y,w,h,r,f,k,l=1.5){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
   c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
   c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=l;c.stroke()}
 }
 function grad(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v)
   colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k))
   return g
 }
 function light(x,y,r,k){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,k);g.addColorStop(1,'rgba(0,0,0,0)');disk(x,y,r,g)
 }
 function wheel(x,y,r,k,q){
   c.save();c.translate(x,y);c.rotate(q)
   disk(0,0,r,ink,k,3);disk(0,0,r-5,'#254151','#6d8590',1.4)
   for(let a=0;a<8;a++){
     c.rotate(tau/8);line(0,5,0,r-6,'#132334',5)
     disk(0,r-4,1.7,ice)
   }
   disk(0,0,6,k,ink,2);disk(0,0,2,'#676259');c.restore()
 }
 function oxygen(x,y,r,t,fill){
   c.save();c.translate(x,y);c.scale(r,r)
   panel(-14,-33,28,66,13,grad(-13,0,13,0,'#226178','#71b0bf','#255772'),ink,3)
   panel(-10,-29,20,58,10,'#163851','#94d6df',1.5)
   const h=48*fill
   if(h>2){
     panel(-8,25-h,16,h,Math.min(h*.4,6),grad(0,26,0,25-h,'#108192','#45eac9','#bbffed'))
     for(let j=0;j<4;j++)disk(Math.cos(j*8+t)*4,24-(j*11+t*12)%h,1+j%2*.8,'#cefeff')
   }
   line(-6,-18,-6,9,'rgba(222,255,255,.72)',2)
   for(const a of [-1,1])panel(-13,31*a-4,26,8,3,'#7d96a0',ink,2)
   c.restore()
 }
 function stripes(x,y,w){
   panel(x,y,w,13,3,ink,'#d4942d')
   for(let j=5;j<w-4;j+=12)line(x+j-2,y+10,x+j+3,y+3,'#ffbc38',5)
 }
 function shell(id,t,open,fill){
   const tint=colors[id]
   if(id===0){
     // 测潮桩、红白浮筒和断在桩上的相机系绳。
     panel(-103,-91,206,184,31,'#184354',ink,7)
     panel(-100,-89,200,176,29,'#276075',tint,3)
     for(const x of [-92,92]){
       panel(x-15,-110,30,216,14,'#df694a',ink,4)
       for(let j=-2;j<=2;j++)panel(x-14,j*43-13,28,23,3,'#ffeacc')
       for(let j=0;j<17;j++)line(x-12,-84+10*j,x-7+(j%4?0:7),-84+10*j,'#533c38',2)
       for(const y of [-83,73])disk(x,y,12,'#596d78',ink,3)
       disk(x,-83,6,ice)
     }
     c.beginPath();c.moveTo(92,-82);c.bezierCurveTo(147,-57,104,-2,139,17+Math.cos(t)*6)
     c.strokeStyle=gold;c.lineWidth=3;c.stroke()
   }else if(id===1){
     // 兜雪篮的六瓣滤网在舱门闭合时逐瓣收起。
     disk(0,0,100,'#0f455b',ink,6)
     for(let n=0;n<6;n++){
       c.save();c.rotate(Math.PI/6+n*tau/6)
       const reach=116+25*ease(n*.09,n*.09+.55,open)
       c.beginPath();c.moveTo(-38,71);c.quadraticCurveTo(-54,reach-2,0,reach)
       c.quadraticCurveTo(54,reach-2,38,71);c.closePath()
       c.fillStyle=grad(0,71,0,reach,'#184161','#39719b','#82c4e0');c.fill()
       c.strokeStyle=ink;c.lineWidth=7;c.stroke();c.strokeStyle=tint;c.lineWidth=3;c.stroke()
       c.clip()
       for(let j=-5;j<=5;j++){
         line(j*13-24,70,j*13+24,reach,'#77a9cb',1.6)
         line(j*13+24,70,j*13-24,reach,'#5286ad',1.6)
       }
       line(0,73,0,reach,'#d5f8ff',3.5)
       disk(0,reach-8,3,ice);c.restore()
     }
     disk(0,0,93,'#276385',ice,3)
     for(const x of [-94,94])oxygen(x,-3,1.22,t,fill)
   }else if(id===2){
     // 三脚红陶炉的冷凝铜环转动半圈。
     for(let n=0;n<3;n++){
       c.save();c.rotate(n*tau/3)
       panel(-11,56,22,71,9,'#af582c',ink,4);panel(-24,114,48,14,4,'#826551',ink,4);c.restore()
     }
     disk(0,0,113,grad(-110,0,104,0,'#873726','#d96635','#893522'),ink,6)
     c.save();c.rotate((1-open)*Math.PI)
     disk(0,0,97,null,'#4c3126',17);disk(0,0,97,null,'#db9256',10)
     disk(0,0,101,null,'#f7c886',2)
     for(let n=0;n<16;n++){c.rotate(tau/16);panel(-6,87,12,21,4,'#824529',ink);disk(0,97,3,tint)}
     c.restore()
     for(const s of [-1,1]){
       panel(90*s-14,-25,28,50,9,'#562b25',ink,3)
       for(let j=-2;j<=2;j++)line(90*s-9,j*8,90*s+9,j*8,j<1?gold:'#db5b31',4)
     }
   }else if(id===3){
     // 导缆、刹车轮和伸缩踏板。
     for(const x of [-91,91])for(const dx of [-4,4])line(x+dx,-149,x+dx,149,'#90a2a1',3)
     panel(-111,-101,222,202,17,'#a35b1a',ink,6)
     panel(-107,-96,214,189,13,'#e7a833',gold,2)
     panel(-102,-78,204,151,8,'#26323d',ink,4)
     for(const x of [-90,90]){
       for(const y of [-83,73])wheel(x,y,24,tint,t*.62+open*Math.PI)
       stripes(x-15,-35,30);stripes(x-15,24,30)
       for(let j=-1;j<=1;j++)disk(x,j*13,4,j===1?gold:mint,ink,2)
     }
     stripes(-63,76,126)
   }else if(id===4){
     // 潜钟的两层反光玻璃与宽银裙。
     disk(0,0,111,grad(-88,-82,66,90,'#bfccff','#6654a5','#302859'),ink,6)
     disk(0,0,102,null,tint,3);disk(0,0,98,null,'#7988cb',2)
     for(const x of [-87,87]){
       panel(x-12,-48,24,96,12,'#393869',tint,3)
       panel(x-8,-40,16,80,8,grad(0,-37,0,38,'#c6fdff','#9497ff','#664f9e'))
       for(let j=-2;j<=2;j++)line(x-5,j*12,x+5,j*12,ice,1.3)
     }
     for(const y of [-78,78]){
       panel(-95,y-11,190,22,8,grad(0,y-11,0,y+11,'#c5dfff','#716ba4','#414678'),ink,3)
       for(const x of [-81,-67,67,81])disk(x,y,3,ice)
     }
     light(0,-121+Math.cos(t*2)*4,30,'rgba(255,194,47,.55)')
     disk(0,-121+Math.cos(t*2)*4,4.3,gold)
   }else{
     // 零号回收井的白色回收架和邮戳齿。
     disk(0,0,109,'#516478',ink,7);disk(0,0,98,null,tint,10)
     for(let n=0;n<24;n++){
       c.save();c.rotate(n*tau/24);panel(-5,96,10,21,4,tint,ink,1.8);c.restore()
     }
     for(const x of [-87,87]){
       panel(x-15,-81,30,162,9,'#d9dfd4',ink,3)
       for(const y of [-60,60])wheel(x,y,15,'#cc7750',t*.7)
       oxygen(x,0,1,t,fill)
     }
     panel(-48,75,96,19,6,'#9c4337',ink,2)
     for(let j=-4;j<=4;j++)disk(j*10,85,3,mint)
   }
 }
 function cabin(id,start,t,inside,open){
   c.save()
   const tint=colors[id]
   shell(id,t,open,start?1:1-open*.69)
   // 舱门内的安全区域在六个站都保持一致，与 channels.inside 的边界相符。
   panel(-70,-89,140,166,19,'#091d2e',ink,4)
   panel(-64,-85,128,156,15,grad(0,-85,0,69,'#26505d','#113f51','#245563'),tint,2)
   panel(-50,-96,100,32,6,'#25505c')
   for(const x of [-54,54])for(let j=-4;j<=4;j++)line(x-3,j*14,x+3,j*14,'#54838d',2)
   disk(0,0,44,'#0c3549','#668f9b',3)
   disk(0,0,37,'#185765',inside?mint:tint,2)
   for(let j=0;j<16;j++)disk(Math.cos(j*tau/16)*41,Math.sin(j*tau/16)*41,1.2,j%4?'#648896':ice)
   panel(-6,-19,12,38,2,mint);panel(-19,-6,38,12,2,mint)
   for(const side of [-1,1]){
     panel(side*59-8,-96,16,40,4,'#396070',ink,2)
     line(side*59,-88,side*59,-65,open>.95?mint:gold,4)
   }
   c.restore()
 }
 // 海沟的舱口永远朝本段水道，闸柱内沿与 channels.base 的 54 半宽相合。
 // 向下出舱时保留舱体正立，只换开口，烟柱、卷筒和邮筒不会倒挂。
 function berth(atlas,id,t,angle,inside,open){
   const z=atlas.width/3,u=id%3*z,v=Math.floor(id/3)*z,reverse=Math.sin(angle)>.5
   c.save()
   c.beginPath();c.moveTo(-157,-157);c.lineTo(-54,-157);c.lineTo(-54,-55)
   c.lineTo(-64,-36);c.lineTo(64,-36);c.lineTo(54,-55);c.lineTo(54,-157)
   c.lineTo(157,-157);c.lineTo(157,157);c.lineTo(-157,157);c.closePath();c.clip()
   if(reverse)c.rotate(Math.PI)
   c.drawImage(atlas,u,v,z,z,-156,-156,312,312)
   instruments(id,t,open)
   c.restore()
   if(reverse){
     // 复用舱背的原装金属弧，翻向时仍然保留本舱的铆钉和底座。
     c.save();c.beginPath();c.arc(0,0,94,1.01,Math.PI-1.01)
     c.lineTo(-48,43);c.lineTo(48,43);c.closePath();c.clip()
     c.drawImage(atlas,u+101*z/312,v+200*z/312,110*z/312,112*z/312,-55,44,110,112)
     c.restore()
     for(const d of [-1,1]){
       c.save();c.translate(d*49,62);c.rotate(-d*.56)
       panel(-5.5,-14,11,29,3,grad(-5,0,5,0,'#c26a15','#ffef95','#e7a31e','#693312'),ink,1.4)
       disk(0,-5,2,cream,'#9a510d',1);disk(0,6,1.8,cream,'#9a510d',1)
       c.restore()
     }
   }
   const throat=c.createLinearGradient(0,-113,0,-23)
   throat.addColorStop(0,'rgba(4,35,65,0)')
   throat.addColorStop(.57,'#03263e');throat.addColorStop(.86,'#031d33')
   throat.addColorStop(1,'rgba(3,29,49,0)')
   c.fillStyle=throat;c.beginPath();c.moveTo(-55,-124);c.lineTo(55,-124)
   c.lineTo(55,-56);c.lineTo(65,-36);c.lineTo(63,-23);c.lineTo(-63,-23)
   c.lineTo(-65,-36);c.lineTo(-55,-56);c.closePath();c.fill()
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     for(const [w,col] of [[15,ink],[12,'#75678a'],[10,'#aba7c4'],[6,'#d8d3e8'],[2,ice]]){
       c.beginPath();c.moveTo(61,-73);c.quadraticCurveTo(59,-53,68,-35)
       c.strokeStyle=col;c.lineWidth=w;c.stroke()
     }
     disk(68,-35,5,'#db871f','#1a1428',1.5)
     disk(67,-36,2.5,cream)
     c.restore()
   }
   airPool(t,angle,inside)
   bulkhead(t,open,angle)
 }
 // 亮点只落在仪表、玻璃和饰件上，舱外的水流不随机关旋转。
 function instruments(id,t,open){
   const pulse=Math.sin(t*3)
   for(const d of [-1,1]){
     if(id===0){
       light(103*d,-8,22+pulse*3,'rgba(255,202,63,.51)')
       for(let j=0;j<3;j++)disk(103*d+Math.sin(t*3+j)*2,50-(t*12+j*14)%42,1+j*.35,'#c6ffff')
     }else if(id===1){
       // 三层滤网中的海雪缓慢下沉。
       for(let n=0;n<3;n++)for(let j=0;j<4;j++){
         const u=(t*.64+n*.29+j*.25)%1
         const x=96+Math.sin(n*7+j*2.3+u)*12
         const y=(n-1)*39+u*20-8
         disk(d*x,y,1.9*Math.sin(Math.PI*u),'#e7ffff')
       }
     }else if(id===2){
       light(d*99,50,29+pulse*5,'rgba(255,135,18,.52)')
       light(d*91,-76,14+pulse*3,'rgba(255,128,20,.57)')
     }else if(id===3){
       light(d*67,-96,24+3*pulse,'rgba(255,202,63,.57)')
       const a=t*.46+open*Math.PI
       for(let j=0;j<3;j++){
         const q=a+j*tau/3
         disk(d*(92+Math.cos(q)*16),-44+Math.sin(q)*16,1.7,cream)
       }
     }else if(id===4){
       const v=(t*.33+d*.15+1)%1
       light(d*(94+v*23),-11,21,'rgba(94,251,255,.42)')
       light(d*111,35,15+pulse*3,'rgba(255,198,76,.58)')
     }else{
       light(d*79,-98,27+pulse*4,'rgba(153,97,255,.5)')
       if(d<0)light(-94,-46,32+4*pulse,'rgba(255,211,81,.55)')
     }
   }
 }
 // 充氧池用玻璃绿，和海雪、硫磺、盐湖的环境光拉开明度。
 function airPool(t,angle,inside){
   const r=(inside?36:30)+Math.sin(3*t)
   light(0,0,70,inside?'rgba(21,255,196,.57)':'rgba(16,189,180,.47)')
   c.save();c.rotate(-angle-Math.PI/2);c.lineCap='round'
   if(inside){
     disk(0,0,r,'rgba(3,52,68,.45)','#228791',1)
     for(let k=0;k<2;k++){
       c.rotate(Math.PI)
       c.beginPath();c.arc(0,0,r,.26,1.24)
       c.strokeStyle=ice;c.lineWidth=2.2;c.stroke()
     }
   }else{
     // 补氧标志封在一颗气泡里，进舱后让出角色轮廓。
     const g=c.createRadialGradient(-2,-6,4,0,0,r)
     g.addColorStop(0,'#063853');g.addColorStop(.7,'#08536b');g.addColorStop(1,'#35c5cb')
     disk(0,0,r,g,'#adfff1',1.4)
     c.beginPath();c.arc(0,0,r-4,3.79,4.34);c.strokeStyle='#f1ffff';c.lineWidth=3.5;c.stroke()
     disk(-24,-7,1.5,ice)
     for(const [w,k] of [[13,'#062838'],[9,mint]]){
       line(0,-12,0,12,k,w);line(-12,0,12,0,k,w)
     }
     disk(24,-20,5,'#167c95','#8dffeb',1.3);disk(23,-22,1.4,ice)
   }
   c.restore()
   for(const d of [-1,1]){
     c.save();c.translate(49*d,8);c.rotate(-angle-Math.PI/2)
     for(let j=0;j<4;j++){
       const q=(t*.57+j*.25+d*.14+1)%1
       c.globalAlpha=.83*Math.sin(q*Math.PI)
       disk(4*Math.sin(9*q+j),-37*q,1.3+j*.56,'rgba(120,255,255,.2)','#aafff7',.88)
     }
     c.restore()
   }
 }
 function bulkhead(t,q,angle){
   const moving=q>0&&q<1,signal=moving?gold:q?mint:'#ff804a'
   const nickel=grad(-10,0,10,0,'#554b6e','#afb6dc','#fffdf6','#c1bcd1','#847494','#5a5374','#c3b7bb')
   const bronze=grad(-7,0,7,0,'#8a440b','#ffc537','#fff299','#f8ac1c','#b56211','#f8b932')
   c.save();c.translate(0,-92)
   if(q<1){
     // 密封轮装在左门，整只转开后随左门退入锁座。
     c.save();c.beginPath();c.rect(-56,-20,112,40);c.clip()
     const leaf=grad(0,-11,0,11,'#efe6f6','#9189a6','#493957')
     for(const d of [-1,1]){
       c.save();c.scale(d,1);c.translate(q*73,0)
       panel(-1,-11,70,22,4,leaf,ink,2)
       panel(2,-7,60,14,3,'#0d3d53','#433749',1.2)
       line(5,-5,56,-5,'#32899d',1.8)
       for(let j=0;j<4;j++)disk(22+j*9,0,1.6,signal)
       c.restore()
     }
     c.translate(-q*73,0);c.rotate(-q*4)
     disk(0,0,15,bronze,ink,2);disk(0,0,11,'#233044','#ffe89d',1.4)
     for(let k=0;k<6;k++){c.rotate(tau/6);line(0,0,0,10,'#e5993c',2.4)}
     disk(0,0,5,nickel,ink,1.2);disk(0,0,2.1,signal)
     c.restore()
   }
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     c.translate(63,6)
     panel(-10,-24,20,51,9,nickel,ink,2)
     panel(-8,-16,16,32,7,bronze,'#56313a',1.4)
     panel(-5.5,-13.5,11,27,5,'#062736',ink,1.4)
     panel(-3.3,-11,6.6,22,3,signal)
     line(-1,-9,-1,2,ice,1.3)
     for(const y of [-19.5,20]){
       disk(0,y,3.2,'#dc8125','#3b2533',1.2)
       disk(-.6,y-.8,2.1,'#ffce39');disk(-1.1,y-1.3,1,cream)
     }
     light(0,-1,18,signal+'61')
     if(moving){
       c.translate(-11,-9);c.rotate(-d*(angle+Math.PI/2))
       for(let j=0;j<6;j++){
         const u=(t*1.6+j/6)%1
         disk(Math.sin(j+u*4)*7,-28*u,(1+j%3)*Math.sin(q*Math.PI),'rgba(140,250,255,.3)',ice,.8)
       }
     }
     c.restore()
   }
   c.restore()
 }
 return {cabin,berth}
}
module.exports=deepDock
module.exports.colors=colors
