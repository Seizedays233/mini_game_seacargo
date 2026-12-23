'use strict'

// 舱体朝局部 -y 开门。六个站点的外壳、通话转场和航道内画面共用编号与机械结构。
const colors=['#a1eef2','#8fddff','#ff994e','#ffd462','#d8c0ff','#f4f3d1']
const ink='#061627',ice='#dcf9ff',mint='#72ffdf',gold='#ffe171',tau=Math.PI*2
const clamp=v=>Math.max(0,Math.min(1,v))
function ease(a,b,p){const v=clamp((p-a)/(b-a));return v*v*(3-2*v)}
const rand=v=>{const x=Math.sin(v*619.17+724)*19417;return x-Math.floor(x)}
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
 function port(id,p){
   // 圆窗中随舱同行的潜水员。
   disk(0,0,62,ink,colors[id],4);disk(0,0,52,grad(0,-48,0,53,'#3e8e9e','#173d57'),ice,2)
   for(let j=0;j<12;j++)disk(57*Math.cos(j*tau/12),57*Math.sin(j*tau/12),2.2,'#b8cdd2')
   c.save();c.translate(0,Math.sin(7*p)*2)
   panel(-23,17,46,24,10,'#ce6c26',ink,3);panel(-6,24,12,15,2,'#f9b443',ink,2)
   disk(0,-4,33,'#ea8f2f',ink,4)
   for(const x of [-33,33])panel(x-5,-15,10,22,3,'#ad5928',ink,3)
   panel(-27,-21,54,36,13,grad(0,-23,0,17,'#19516c','#0a223b'),ink,3)
   for(const x of [-8,8])panel(x-2,-10,5,11,2,mint)
   line(-20,-9,-13,-15,ice,3);line(-21,-2,-18,-5,ice,2)
   panel(-9,9,18,11,3,'#678293',ink,2);c.restore()
 }
 function transit(s,w,h,top,bottom,p){
   const id=s.level-5,usable=h-top-bottom,tint=colors[id],size=Math.min(w/390,usable/545)
   const enter=ease(0,.14,p),leave=ease(.81,1,p),shift=ease(.13,.87,p)
   const bgs=['#174768','#17415b','#3c2930','#10283d','#302c62']
   const end=['#0c2a43','#773336','#213846','#564985','#041527']
   c.save();c.globalAlpha=enter*(1-leave)
   c.fillStyle=grad(0,0,0,h,'#041329',bgs[id],end[id]);c.fillRect(0,0,w,h)
   const cx=w*.5,cy=top+usable*.5
   for(const side of [-1,1]){
     const x=cx+side*143*size
     if(id===3){
       for(const k of [-4,4])line(x+k,0,x+k,h,'#69838b',3)
       for(let j=-1;j<h/96+1;j++){
         const y=j*96-(shift*900)%96
         panel(x-19,y,38,11,2,'#956d38',ink,2);disk(x,y+6,3,gold)
       }
     }else{
       for(let j=0;j<9;j++){
         const y=(j/9*h+h-shift*137)%h
         disk(x+side*(28+Math.sin(j*13)*41),y,42+rand(j)*49,'rgba(2,17,32,.39)')
       }
     }
   }
   if(id===0){
     // 测潮桩下潜，海面在镜头上方消失。
     const y=cy-usable*(.18+.46*shift)
     c.fillStyle='#5bb5c9';c.fillRect(0,0,w,Math.max(0,y))
     for(let j=0;j<=w/24;j++)disk(24*j,y,14,'#74cbdb')
     line(cx,0,cx,cy,'#dbad6d',4)
   }
   for(let j=0;j<64;j++){
     const x=rand(j+1)*w,y=(rand(j+80)*h+h*2-(.55+.7*rand(j+3))*h*shift)%h
     if(id===1)disk(x,y,1+rand(j)*2.4,'rgba(207,243,255,.72)')
     else disk(x,y,1+rand(j)*4,null,'rgba(158,222,250,.38)',1.2)
   }
   c.save()
   c.translate(cx,cy+(id===3?Math.sin(shift*7)*14:Math.sin(shift*6)*5))
   c.scale(size,size)
   if(id===3)for(const x of [-90,90])line(x,-500,x,500,'#92a2a7',4)
   if(id===2)c.rotate(shift*.09)
   shell(id,shift*9,shift,1)
   port(id,p)
   c.restore()
   if(id===2){
     for(let j=0;j<36;j++){
       const x=w*(shift*2-.6+rand(j)*.24),y=cy+(rand(j+41)-.5)*usable*.65
       disk(x,y,23+30*rand(j+1),'rgba(211,237,255,.19)')
     }
   }
   if(id===4){
     const y=cy+usable*(.52-shift)
     const g=grad(0,y-6,0,y+56,'rgba(199,228,255,.66)','rgba(138,134,255,0)')
     c.fillStyle=g;c.fillRect(0,y,w,56);line(0,y,w,y,ice,3)
     light(cx,cy+147*size,45,'rgba(255,214,80,.86)')
     disk(cx,cy+147*size,5,gold)
   }
   const title=['潜入海沟','打开滤网','冷却卸压','沿缆下放','穿过盐湖'][id]
   c.textAlign='center';c.textBaseline='middle'
   c.font='bold 23px sans-serif'
   for(const d of [2,0]){
     c.fillStyle=d?ink:ice;c.fillText(s.home.name,cx,cy-usable*.339+d)
   }
   c.font='bold 15px sans-serif'
   const y=cy+usable*.346
   panel(cx-100,y-18,200,36,18,'#0b233a',tint,1.5)
   c.fillStyle=tint;c.fillText(title+'  ·  '+s.route.depth+' 米',cx,y)
   c.restore()
 }
 return {cabin,transit}
}
module.exports=deepDock
module.exports.colors=colors
