'use strict'
// 第二章 · 海沟接驳舱。画面由航程进度唯一确定，跳过和定格不需要维护独立粒子时钟。
const water=require('./transit-water')
const createGlass=require('./diving-glass')
const {diveSeconds}=require('./docking')
const {sin,cos,PI}=Math,tau=PI*2
const ink='#04162d',ice='#edffff',cream='#fff4ad',mint='#6ffff0'
const names=['潜入海沟','打开滤网','冷却卸压','沿缆下放','穿过盐湖']
const accent=['#88ffdf','#a0f6ff','#ffcb61','#ffdd75','#e2c5ff']
const clamp=v=>Math.max(0,Math.min(1,v))
function ease(a,b,t){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
function noise(i){const v=sin(i*1287.1+631.2)*43168;return v-Math.floor(v)}
// 海沟接驳舱与货站缆舱共用一套金属、灯具和驾驶舱，阿驰的头盔和身形在两章保持一致。
function transitPen(c){
 function paint(f,k,b=1.5){
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=b;c.stroke()}
 }
 function oval(x,y,w,h,f,k,b,a=0){
   c.beginPath()
   if(c.ellipse)c.ellipse(x,y,w,h,a,0,tau)
   else{c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(w,h);c.arc(0,0,1,0,tau);c.restore()}
   paint(f,k,b)
 }
 function dot(x,y,r,f,k,b){c.beginPath();c.arc(x,y,r,0,tau);paint(f,k,b)}
 function arc(x,y,r,a,z,k,b){c.beginPath();c.arc(x,y,r,a,z);paint(null,k,b)}
 function line(x,y,u,v,k,b=1.5){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,b)}
 function poly(points,f,k,b){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.closePath();paint(f,k,b)
 }
 function box(x,y,w,h,r,f,k,b){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
   c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
   c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();paint(f,k,b)
 }
 function grad(x,y,u,v,...stops){
   const g=c.createLinearGradient(x,y,u,v)
   stops.forEach((k,i)=>g.addColorStop(i/(stops.length-1),k))
   return g
 }
 function glow(x,y,r,color){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color);g.addColorStop(1,'rgba(22,77,116,0)')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function rivet(x,y,r=3){
   dot(x,y,r,'#688293',ink,1.1)
   dot(x-.24*r,y-.28*r,r*.57,'#d4f6ff')
 }
 function star(x,y,r,k=cream){
   poly([x,y-r,x+r*.23,y-r*.23,x+r*.76,y,x+r*.23,y+r*.23,x,y+r,x-r*.23,y+r*.23,x-r*.76,y,x-r*.23,y-r*.23],k)
 }
 function bubble(x,y,r){
   dot(x,y,r,'rgba(101,220,255,.17)','rgba(170,248,255,.77)',1)
   dot(x-r*.34,y-r*.39,r*.26,ice)
 }
 function pair(draw){
   for(const side of [-1,1]){c.save();c.scale(side,1);draw(side);c.restore()}
 }
 const brass=(y,h)=>grad(0,y,0,y+h,'#fffaba','#ffd84a','#ffa012','#b2490e')
 const chrome=(y,h)=>grad(0,y,0,y+h,'#f4ffff','#98d2e5','#49749c','#223557')
 const tube=(x,w)=>grad(x,0,x+w,0,'#355278','#8bc9e4','#e3feff','#629ebf','#152e51')
 const red=(x,w)=>grad(x,0,x+w,0,'#9e1b1b','#ff4334','#ff7450','#ef2418','#971135')
 const gold=(y,h)=>grad(0,y,0,y+h,'#fff385','#ffc222','#f1820c','#bd410c')
 function beacon(x,y,r,on,t){
   dot(x,y,r+3,ink);dot(x,y,r,on?'#19c5bb':'#ed3725')
   dot(x,y-1,r*.68,on?mint:'#ffbf3a')
   glow(x,y,r*(3+.8*sin(t*11)),on?'rgba(0,255,226,.73)':'rgba(255,116,16,.74)')
   dot(x-1,y-2,r*.37,ice)
 }
 function badge(y){
   // 与第一章潜艇同一枚红底信封徽记。
   box(-25,y-12,50,25,7,gold(y-12,25),ink,2.8)
   box(-17.5,y-9,35,18,3,'#ffecc2','#992123',2)
   for(const d of [-1,1])line(0,y+2,16*d,y-8,'#bc351d',2.2)
   dot(0,y+2,4.2,'#ed2717','#8e1913',1.3);dot(-1,y+.5,1.45,'#ff9b80')
 }
 function lamps(x,y,t,ready){
   pair(()=>{
     box(x-14,y-10,28,20,8,chrome(y-10,20),ink,2.4)
     box(x-10,y-6,20,12,5,ink)
     for(const b of [-6,0,6])line(x+b,y-2,x+b,y+2,ready?mint:cream,3)
     glow(x,y,16,ready?'rgba(38,255,238,.58)':'rgba(255,209,66,.5)')
   })
 }
 function lightCone(x,y,angle,power){
   c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=power
   poly([-7,0,7,0,94,290,-93,290],grad(0,0,0,280,'rgba(255,253,166,.64)','rgba(181,251,234,.18)','rgba(126,229,255,0)'))
   c.restore()
 }
 const glass=createGlass({c,dot,oval,arc,box,line,poly,glow,grad,rivet,ink,cream,ice,mint,
   gold:gold(-40,67),metal:chrome(-78,155),tau,ease})
 return {ink,ice,cream,mint,paint,oval,dot,arc,line,poly,box,grad,glow,rivet,star,bubble,pair,
   brass,chrome,tube,red,gold,beacon,badge,lamps,lightCone,glass}
}
module.exports=function createLift(c){
 const {paint,oval,dot,arc,line,poly,box,grad,glow,rivet,star,bubble,pair,
   brass,chrome,tube,red,gold,beacon,badge,lamps,lightCone,glass}=transitPen(c)
 function towEye(y){
   oval(0,y,27,21,null,ink,14);oval(0,y,27,21,null,'#f29613',8)
   oval(0,y-1,27,20,null,'#ffe17a',3)
   box(-35,y+6,70,16,7,chrome(y+6,16),ink,2.8)
   for(const x of [-24,24])rivet(x,y+14)
 }
 // 由岸边转入深海：测潮柱的红白浮筒、刻度、相机遗留的空扣。
 function buoy(p,t){
   const ready=p>.76
   box(-86,-92,172,191,52,chrome(-92,191),ink,5)
   box(-82,-87,164,181,50,grad(0,-88,0,94,'#9affff','#20acbc','#12617e','#092e50'),ink,2)
   box(-45,-109,90,30,9,brass(-109,30),ink,3)
   box(-27,-124,54,19,6,chrome(-124,19),ink,3)
   beacon(0,-125,11,ready,t)
   pair(()=>{
     box(70,-65,34,132,7,chrome(-66,132),ink,3)
     for(const y of [-53,42])box(69,y,42,15,5,brass(y,15),ink,2.2)
     box(90,-106,44,214,22,red(90,44),ink,4)
     c.save();c.clip()
     for(let n=-1;n<=1;n++){
       const y=n*56
       poly([86,y-19,139,y-10,139,y+17,86,y+8],tube(84,57))
     }
     line(103,-97,103,93,'rgba(255,239,204,.55)',3)
     for(let j=-7;j<=7;j++)line(116,j*10,j%3?121:127,j*10,'#5b2330',2)
     c.restore()
     for(const y of [-83,82])box(86,y-7,52,14,5,chrome(y-7,14),ink,2.6)
     rivet(112,82,4);beacon(112,-83,5,ready,t)
   })
   for(const [k,b] of [[ink,6],['#fbbb43',3]]){
     c.beginPath();c.moveTo(113,-86);c.bezierCurveTo(158,-71,123,-33,152+6*sin(5*t),-16+8*cos(6*t));paint(null,k,b)
   }
   oval(152+6*sin(5*t),-11+8*cos(6*t),5,8,null,ink,5,.3)
   oval(152+6*sin(5*t),-11+8*cos(6*t),5,8,null,'#ffe3a3',2,.3)
   badge(88)
 }
 // 六片铰接的兜网按顺序弹开，骨架不随网眼拉伸。
 function snow(p,t){
   const opened=ease(.12,.66,p)
   for(let j=0;j<6;j++){
     c.save();c.rotate(j*PI/3)
     const q=ease(.12+.048*j,.44+.048*j,p)
     const reach=98+55*q+4*sin(q*PI),half=25+14*q
     const rim=grad(0,-reach,0,-78,'#bafaff','#419fc7','#0b5686','#073052')
     c.beginPath();c.moveTo(-22,-70);c.lineTo(-half,-reach+24)
     c.bezierCurveTo(-half-3,-reach-10,half+3,-reach-10,half,-reach+24)
     c.lineTo(22,-70);c.closePath();paint(rim,ink,10)
     paint(null,'#68e9fa',5.4);paint(null,'#e0ffff',1.8)
     c.save();c.clip()
     for(let m=-6;m<=6;m++){
       line(m*14-34,-72,m*14+34,-reach,'#19577d',2.6)
       line(m*14-34,-73,m*14+34,-reach,'#8bdeeb',1.3)
       line(m*14+34,-72,m*14-34,-reach,'#9defff',1.4)
     }
     c.restore()
     line(0,-79,0,3-reach,ink,6);line(0,-79,0,3-reach,'#f5ac2e',3.3)
     dot(0,2-reach,6,'#ffa71e',ink,2);dot(-1,-reach,2,cream)
     if(q>.3)for(let i=0;i<4;i++){
       const x=(noise(j*6+i)-.5)*41,y=-reach+18+noise(j+i)*13
       star(x,y,(2+noise(j+i)*3)*q,ice)
     }
     c.restore()
   }
   dot(0,0,99,grad(0,-98,0,100,'#dbffff','#26dcd1','#0089a9','#005275','#10284b'),ink,4)
   arc(0,0,94,3.86,5.54,ice,2.7)
   for(let i=0;i<6;i++){
     c.save();c.rotate(i*PI/3)
     box(-17,-102,34,17,7,brass(-102,17),ink,2.5)
     for(const x of [-9,9])rivet(x,-94)
     c.restore()
   }
   pair(()=>{
     box(81,-51,35,100,16,tube(81,35),ink,3)
     box(86,-43,25,83,11,'#07274b',ink,1.6)
     const fill=39+38*opened
     box(89,37-fill,19,fill,9,grad(0,37-fill,0,37,'#d2ffef','#1df6df','#02a59a'),ink,1)
     for(let i=0;i<4;i++)dot(98+4*cos(i+t*4),29-(i*13+t*36)%(fill-18),i%2+1.2,'#d0ffff')
     line(93,-30,93,11,'rgba(255,255,255,.68)',2.5)
     for(const y of [-41,40])box(80,y-7,37,14,5,brass(y-7,14),ink,2.4)
     beacon(98,40,4,p>.76,t)
   })
   // 通话中提到的红色腕尖，从右上方网眼里探出来。
   const tip=ease(.40,.64,p)
   if(tip>0){
     c.save();c.translate(90,-65);c.rotate(sin(t*6)*.1)
     for(const [k,b] of [[ink,13],['#ff5149',9]]){
       c.beginPath();c.moveTo(0,0);c.bezierCurveTo(17*tip,-31*tip,27*tip,2*tip,37*tip,-24*tip);paint(null,k,b)
     }
     for(let i=0;i<3;i++)dot((12+i*7)*tip,-(6+i*.6)*tip,2,'#ffdf85')
     c.restore()
   }
   badge(90)
 }
 // 冷凝炉。陶红炉膛的铜箍咬合后，蒸汽从两侧喷嘴斜上方排走。
 function condenser(p,t){
   const cool=ease(.35,.77,p),valve=ease(.17,.58,p)
   const burst=ease(.3,.43,p)*(1-ease(.61,.88,p))
   pair(()=>{
     for(const [k,b] of [[ink,25],['#c45e23',18],['#ffbd4c',9],['#fff5b7',2.2]]){
       c.beginPath();c.moveTo(72,48);c.lineTo(113,48);c.quadraticCurveTo(131,48,131,26)
       c.lineTo(131,-26);c.quadraticCurveTo(131,-45,103,-45);c.lineTo(84,-45);paint(null,k,b)
     }
     box(118,-19,26,36,8,chrome(-19,36),ink,2.5)
     for(let j=-1;j<=1;j++)line(124,j*9,138,j*9,cool>.65?mint:cream,3)
     c.save();c.translate(83,-60);c.rotate(.56+.12*valve)
     box(-13,-59,26,78,8,tube(-13,26),ink,3.3)
     for(let j=0;j<3;j++)box(-18,-31+10*j,36,7,2,brass(-31+10*j,7),ink,1.9)
     if(burst){
       const a=c.globalAlpha
       c.globalAlpha=a*burst
       poly([-7,-51,-34,-169,40,-158,8,-51],grad(0,-52,0,-169,'#f9fffa','rgba(104,240,255,0)'))
       for(let j=0;j<35;j++){
         const q=(noise(j)+2.25*t)%1
         const x=(noise(j+39)-.5)*(12+75*q)+sin(q*8+t*7)*4,y=-51-125*q
         c.globalAlpha=a*burst*(1-q)
         if(j%4===0)bubble(x,y,2+q*6)
         else dot(x,y,4+q*15,'rgba(181,242,255,.58)')
       }
       c.globalAlpha=a
     }
     box(-22,-55,44,16,5,brass(-55,16),ink,3)
     line(-16,-49,16,-49,'#ffefae',1.8);c.restore()
     c.save();c.translate(61,78);c.rotate(-.42)
     box(-15,-13,30,46,8,red(-15,30),ink,3)
     box(-22,17,44,18,7,chrome(17,18),ink,3);c.restore()
   })
   dot(0,0,110,grad(0,-106,0,108,'#ffcd52','#f45c21','#ce3113','#6c1920'),ink,4)
   arc(0,0,106,3.45,5.78,'#ffdf92',2.6)
   c.save();c.rotate(valve*PI)
   dot(0,0,92,null,ink,22)
   dot(0,0,92,null,'#9d4a1c',17)
   for(let i=0;i<12;i++){
     c.rotate(PI/6)
     arc(0,0,92,-.195,.195,'#ffbc44',13)
     arc(0,0,94,-.18,.18,'#fff2a9',3.3)
     rivet(0,-92)
   }
   c.restore()
   pair(()=>{
     box(84,-31,32,62,9,chrome(-31,62),ink,3)
     box(88,-26,24,52,5,ink)
     for(let j=0;j<5;j++){
       const y=19-9.5*j,k=cool>(j+.1)/5?mint:j<2?'#ff542a':'#ffbd42'
       line(93,y,107,y-2,k,5)
     }
   })
   // 半圆压力表。指针落入冷区的同时，底部泄压锁转绿。
   dot(0,-100,25,brass(-125,50),ink,3);dot(0,-100,19,'#ffefc7',ink,2)
   arc(0,-100,14,3.2,4.42,'#00a5a6',5);arc(0,-100,14,4.69,6.12,'#f43c20',5)
   const a=-.3-cool*2.34+sin(t*44)*(1-cool)*.07
   line(0,-97,13*cos(a),-99+13*sin(a),ink,2.6);dot(0,-97,3,ink)
   lamps(49,83,t,p>.76);badge(95)
 }
 function pulley(x,y,a){
   c.save();c.translate(x,y)
   dot(0,1,26,chrome(-24,50),ink,3)
   dot(0,0,21,ink);dot(0,0,18,'#2f5071')
   c.rotate(a)
   for(let i=0;i<6;i++){
     c.rotate(tau/6);line(0,4,0,16,ink,7);line(0,6,0,16,'#ffc231',4)
     arc(0,0,22,-.12,.11,cream,2)
   }
   dot(0,0,9,'#f79020',ink,2);rivet(0,0,5)
   c.restore()
 }
 function cable(x,y,h,travel){
   box(x-5,y,10,h,2,tube(x-5,10),ink,2)
   for(let j=0;j<h+10;j+=12){
     const z=y+j-travel%12
     line(x-4,z,x+4,z+5,'#18354e',2)
   }
 }
 function winch(p,t,travel,span,brake){
   const on=p>.76
   for(const d of [-1,1])cable(132*d,-span,2*span,travel*1060)
   towEye(-107)
   box(-116,-107,232,218,32,grad(0,-107,0,111,'#fff380','#ffbe13','#dd6711','#7d2817'),ink,4)
   box(-111,-101,222,205,27,grad(0,-100,0,100,'#ffa400','#ffde46','#fe8b16'),cream,1.8)
   box(-102,-84,204,167,22,grad(0,-84,0,84,'#163450','#2f6281','#0b253f'),ink,4)
   for(const y of [-94,93]){
     box(-69,y-9,138,18,6,'#382537',ink,1.7)
     for(let n=-3;n<=3;n++)poly([n*18-8,y+7,n*18,y-7,n*18+9,y-7,n*18+1,y+7],'#ffbd20')
   }
   pair(d=>{
     for(const y of [-78,77])pulley(105,y,d*1.6+travel*31)
     box(86,-49,39,97,11,tube(86,39),ink,3)
     box(94,-42,22,84,7,ink)
     for(let i=0;i<5;i++){
       const y=28-i*14
       poly([99,y-5,105,y-1,111,y-5,111,y,105,y+5,99,y],on?mint:i<1+(travel*13)%5?'#ffcd3d':'#415069')
     }
     const gap=5*(1-ease(.69,.77,p))
     box(122-gap,-27,9,55,4,brass(-27,55),ink,2)
     box(138+gap,-27,9,55,4,brass(-27,55),ink,2)
     if(brake>0)for(let i=0;i<14;i++){
       const q=(t*3+noise(i))%1,x=136+q*(5+noise(i*31)*37),y=18-q*noise(i+8)*75
       c.save();c.globalAlpha*=brake*(1-q)
       line(x,y,x-4*q,y+7*q,cream,1.8);c.restore()
     }
     box(63,99,33,20,4,chrome(99,20),ink,3)
     beacon(65,-97,5,on,t)
   })
   badge(94)
 }
 // 翻镜潜钟：玻璃穹顶、宽裙铜箍和扇贝翼。沉入盐层时先撞见自己的倒影。
 function bell(p,t){
   const fins=ease(.12,.44,p)*(1-ease(.58,.82,p))
   towEye(-119)
   pair(()=>{
     c.save();c.translate(86,20);c.rotate(-.24+.37*fins)
     for(let i=0;i<3;i++){
       c.rotate(-.42)
       c.beginPath();c.moveTo(0,3);c.quadraticCurveTo(38,-20,64+8*fins,-5)
       c.quadraticCurveTo(45,13,0,16);c.closePath()
       paint(grad(0,-13,0,14,'#c4ffff','#8d94ff','#6e44bc','#41245d'),ink,3)
       line(13,4,53,-4,'#befaff',2.4)
     }
     c.restore()
   })
   // 外壳高光沿着钟肩的弧线，内层保留透光的蓝紫玻璃。
   c.beginPath();c.moveTo(-126,82)
   c.bezierCurveTo(-91,39,-128,-110,0,-110)
   c.bezierCurveTo(128,-110,91,39,126,82)
   c.quadraticCurveTo(0,118,-126,82);c.closePath()
   paint(grad(-81,-86,71,81,'#ecfeff','#9a9fff','#6547bc','#352264','#170f4c'),ink,4.4)
   c.beginPath();c.moveTo(-96,0);c.quadraticCurveTo(-89,-104,1,-104);paint(null,'#c5fdff',5.2)
   c.beginPath();c.moveTo(86,-46);c.quadraticCurveTo(99,-16,100,28);paint(null,'#ae92ff',3)
   oval(0,-99,51,12,chrome(-110,23),ink,3)
   oval(0,-105,39,9,brass(-114,17),ink,2)
   beacon(0,-105,8,p>.76,t)
   for(const y of [97,83]){
     oval(0,y,133,y===97?24:23,y===97?grad(0,78,0,119,'#879dd8','#362056','#101838'):chrome(65,41),ink,3)
   }
   oval(0,78,132,19,grad(0,63,0,99,'#754499','#262056','#111433'),ink,2.5)
   pair(()=>{
     c.save();c.translate(89,-1);c.rotate(-.13)
     box(-10,-52,20,110,9,brass(-51,108),ink,3)
     box(-6,-48,12,101,6,'#123555',ink,1.8)
     box(-4,-44,8,94,4,grad(0,-46,0,50,'#9c8ffd','#daffff','#10dada','#946af7'))
     for(let i=-2;i<=2;i++)line(-4,i*15,4,i*15,ice,1.5)
     const q=80*((t*.64)%1)-38
     glow(0,q,16,'rgba(146,255,255,.86)');dot(0,q,3,ice)
     c.restore()
     for(const x of [40,62,84,106])rivet(x,111-x*x*.0013)
     line(95,78,120,73,'#aeb6ff',2)
     oval(82,82,18,7,'#88cafa',ink,2,-.08)
     oval(82,82,14,4,ice);glow(82,82,24,'rgba(138,255,253,.7)')
   })
   dot(0,0,82,null,'#cfb7ff',3)
   badge(94)
   const y=132+3*sin(t*4)
   line(0,111,0,y,'#fde796',3)
   dot(0,y,10,brass(y-10,20),ink,2)
   glow(0,y,34,'rgba(255,196,69,.82)');star(0,y,8)
 }
 // 静止盐层与镜像同用一个世界高度。触面后，反射随涟漪破开，换成透射的冷光。
 function brine(w,h,x,y,z,angle,p,t,plane,vehicle){
   const contact=clamp((plane-y-48*z)/(86*z))
   if(contact>0&&plane<h){
     c.save();c.beginPath();c.rect(0,plane,w,h-plane);c.clip()
     c.globalAlpha*=.54*contact
     c.translate(x,2*plane-y);c.scale(z,-z);c.rotate(angle)
     vehicle();c.restore()
   }
   if(plane>h+40)return
   c.save()
   c.fillStyle=grad(0,plane,0,plane+130,'rgba(164,226,255,.32)','rgba(56,69,197,.18)','rgba(26,29,98,.13)')
   c.fillRect(0,plane,w,h-plane)
   c.translate(x,plane)
   const splash=ease(.27,.36,p)*(1-ease(.61,.78,p))
   const gap=clamp(1-Math.abs(plane-y)/(145*z))
   for(let j=0;j<4;j++){
     const v=(p*3+j*.25)%1
     oval(0,4+v*14,42+185*v,6+25*v,null,'rgba(132,218,255,'+(1-v)*splash*.65+')',1.7)
   }
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     for(let k=0;k<3;k++){
       const from=gap*115*z
       c.beginPath();c.moveTo(from,-2+k*3)
       for(let i=from;i<w;i+=6)c.lineTo(i,k*4+(1.4+k)*sin(i*.07+t*6+k*2))
       paint(null,['#e8ffff','#99f2ff','#9581f2'][k],3-k*.6)
     }
     c.globalAlpha*=splash
     for(let i=0;i<20;i++){
       const q=(noise(i)+t*(1+noise(i+42)))%1
       const u=gap*96*z+q*(37+noise(i+17)*73),v=-q*(1-q)*noise(i+64)*142
       if(i%4===0)star(u,v,2+4*(1-q),ice)
       else dot(u,v,1+3*(1-q),'#c6ffff')
     }
     c.restore()
   }
   c.restore()
 }
 function caption(s,w,top,use,p,z,id){
   const k=accent[id],mid=w/2,at=top+use*.146,offset=Math.min(13,top+use*.146)
   const alpha=ease(.075,.20,p)*(1-ease(.83,.94,p))
   if(alpha<=0)return
   c.save();c.globalAlpha*=alpha;c.translate(mid,at-(1-alpha)*offset)
   c.scale(z,z)
   const name=s.home.name,edge=name.length*13+15
   c.font='bold 25px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle='#031833';c.fillText(name,0,2)
   if(c.strokeText){c.lineWidth=4;c.strokeStyle='#051832';c.strokeText(name,0,0)}
   c.fillStyle='#fff7df';c.fillText(name,0,0)
   pair(()=>{
     line(edge+4,1,edge+34,1,ink,4)
     line(edge+4,0,edge+34,0,k,1.9)
     star(edge,0,6,k)
   })
   c.restore()
   const y=top+Math.min(use*.815,use-108*z)+6*(1-alpha)
   c.save();c.globalAlpha*=alpha;c.translate(mid,y);c.scale(z,z)
   box(-111,-20,222,42,21,'#03172d',ink,2.6)
   box(-110,-21,220,40,20,grad(0,-22,0,21,'#215377','#092646','#07192e'),k,1.65)
   rivet(-98,0,2.6);rivet(98,0,2.6)
   c.font='bold 15px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=ice;c.fillText(names[id],-51,-.3)
   line(-8,-10,-8,8,'#618faa',1.2)
   for(let i=0;i<2;i++){
     const v=-7+6*i+1.5*sin(14*p)
     line(4,v,8,v+3.5,k,1.8);line(8,v+3.5,12,v,k,1.8)
   }
   c.fillStyle=k;c.fillText(s.route.depth+' 米',55,-.4)
   c.restore()
 }
 return function lift(s,w,h,top,bottom,p){
   if(p<=0||p>=1)return
   const id=s.level-5,t=p*diveSeconds[id],use=h-top-bottom
   const scale=Math.min(w/390,use/600),cy=top+use*.47
   const travel=ease(.06,.92,p),enter=ease(0,.155,p),out=ease(.865,1,p)
   const speed=sin(PI*travel),brake=ease(.69,.77,p)*(1-ease(.78,.90,p))
   const stop=brake*sin((p-.69)*43)
   const move=travel*2-1
   const z=scale*(id===3?1:.88+.12*sin(p*PI))
   const x=w*.5+(id===3?0:scale*(10*sin(p*tau-.3)+move*6))
   const y=cy+scale*(32*move+5*sin(9*p)+stop*(id===3?10:4)-41*(1-enter)+52*out)
   const angle=id===3?0:sin(t*2.7+id)*.046+stop*.026
   const vehicle=()=>{
     if(id===0)buoy(p,t)
     if(id===1)snow(p,t)
     if(id===2)condenser(p,t)
     if(id===3)winch(p,t,travel,h/z,brake)
     if(id===4)bell(p,t)
     glass(id,p,t,stop)
   }
   c.save();c.lineCap=c.lineJoin='round'
   // 虹膜转场只裁剪一次，避免逐件降低透明度时把舱内的结构透到前面。
   const iris=enter*(1-out),r=(Math.hypot(w*.5,Math.max(cy,h-cy))+8)*iris
   if(iris<1){
     c.beginPath();c.arc(w*.5,cy,r,0,tau);c.clip()
   }
   water(c,id,w,h,p,travel,cy,scale)
   c.save();c.translate(x,y);c.scale(z,z);c.rotate(angle)
   for(const side of [-1,1]){
     lightCone(side*78,76,-side*(.22+.06*sin(4*t)),.55+.42*speed)
     // 阀门排出的气泡留在身后，不随接驳舱一起垂直平移。
     for(let i=0;i<19;i++){
       const a=(noise(i+25*side)+t*(.6+.5*noise(i+45)))%1
       const bx=side*(85+sin(a*7+i)*11+55*a),by=-48-264*a
       c.save();c.globalAlpha*=(1-a)*(.35+.65*speed)
       bubble(bx,by,1.5+4.6*noise(i+side));c.restore()
     }
   }
   vehicle();c.restore()
   if(id===4)brine(w,h,x,y,z,angle,p,t,cy+use*(.46-travel),vehicle)
   if(id===1)for(let j=0;j<17;j++){
     const u=noise(j+135),v=(noise(j+59)+travel*.91)%1
     const px=w*u,py=h*(1-v)
     if(Math.abs(px-x)>82*z||Math.abs(py-y)>97*z)star(px,py,2+3*noise(j),'#ccffff')
   }
   caption(s,w,top,use,p,Math.min(1,use/548),id)
   if(iris<1){
     dot(w*.5,cy,r,null,ink,11)
     dot(w*.5,cy,r,null,accent[id],5)
   }
   c.restore()
 }
}
module.exports.pen=transitPen
