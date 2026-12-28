'use strict'
const {muzzle:gunTip,windTime}=require('./armed')
const deepArt=require('./deep-art')
const createWeaponArt=require('./weapon-art')
function createSprites(c){
 const trench=deepArt(c)
 const tau=Math.PI*2
 function line(x,y,a,b,k,w){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function dot(x,y,r,f,k,w=1){c.beginPath();c.arc(x,y,r,0,tau);if(f){c.fillStyle=f;c.fill()}if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}}
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function ball(x,y,r,a,b,edge='#032637'){
   const z=c.createRadialGradient(x-r*.36,y-r*.5,.4,x,y,r);z.addColorStop(0,'#fff8ce');z.addColorStop(.24,a);z.addColorStop(.77,a);z.addColorStop(1,b);dot(x,y,r,z,edge,1.2)
 }
 function shadow(x,y,w,h){c.save();c.translate(x+3,y+6);c.scale(w,h);dot(0,0,1,'rgba(0,23,39,.42)');c.restore()}
 const tint=['#ffc15a','#6dffcf','#87dfff','#dc9dff','#ff9469','#67efff','#ffdb73'],ink='#022437'
 const hot='#fffbd8',edge='#4a142b',rim='#ffb563',flare='#ff4331'
 function plate(p,fill,stroke,w=1){
   c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function arc(x,y,r,a,b,k,w){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function halo(r,color){const h=c.createRadialGradient(0,0,2,0,0,r);h.addColorStop(0,color);h.addColorStop(1,'rgba(0,50,70,0)');dot(0,0,r,h)}
 function bubble(x,y,t){
   c.save();c.translate(x+Math.sin(t*2),y+2*Math.cos(t*3));halo(34,'#2fffdc')
   const a=c.createRadialGradient(-4,-6,1,0,0,15)
   a.addColorStop(0,'#0b8cac');a.addColorStop(.68,'#075e82');a.addColorStop(1,'#adfff4')
   dot(0,0,15,a,'#bafff8',1.2);arc(0,0,12,3.73,4.48,'#f3ffff',2);dot(-11,-3,1,'#fff')
   c.font='bold 14px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText('O₂',0,1)
   dot(13,-12+Math.sin(t*3),2.2,'#6cbeca','#d8ffff',1);dot(8,-18+Math.cos(t*3),1.3,'#d8ffff');c.restore()
 }
 const gun=createWeaponArt(c)
 function cache(x,y,t,i){
   const shine=(1+Math.sin(t*3+i))*.5,k=tint[i];shadow(x,y+10,28,10)
   c.save();c.translate(x,y+2*Math.cos(t*3+i));halo(43+shine*5,k)
   plate([-26,-12,-20,-18,20,-18,26,-12,26,13,20,19,-20,19,-26,13],ink,k,1.6)
   plate([-22,-10,-17,-15,17,-15,22,-10,22,10,17,14,-17,14,-22,10],'#113a53','#527b8a')
   for(const j of [-1,1]){line(j*25,-8,j*25,8,'#71939d',3);line(j*25,-6,j*25,4,k,2.1);line(j*19,-15,j*22,-12,'#e1ffff',1.6);dot(j*17,12,1,k)}
   rect(-6,15,12,3,k);gun(0,0,i);const v=-23-4*shine
   for(const j of [-1,1])line(6*j,v-4,0,v,k,3)
   c.restore()
 }
 function portrait(x,y,r,who){
   const robot=who==='dispatch'
   c.save();c.translate(x,y);c.scale(r/20,r/20);dot(0,0,19,robot?'#145968':'#834c32',robot?'#7dffe2':'#ffcd68',1.5)
   if(robot){
     arc(0,1,14.45,3.1,6.32,'#92ead9',2);line(-4,0,4,0,ink,21);line(-4,-1,4,-1,'#bbfff0',18);line(-5,0,5,0,'#063249',12)
     for(const i of [-1,1]){line(i*14,-1,i*14,4,'#ffae42',4);line(4.7*i,-1.5,4.7*i,1.2,'#75ffe1',2.9)}
     arc(0,1,2.35,.55,2.59,'#83ffed',1.1);line(14,5,10,9,ink,2.6);line(10,9,6,9,ink,2.6);dot(5,9,2,'#ffd475',ink)
   }else{
     ball(0,-1,14.6,'#ffc348','#b54712',ink);rect(-4,-15,8,4,ink);line(-2,-13,2,-13,'#fff798',2.4);line(-4,0,4,0,ink,15);line(-4,-1,4,-1,'#0c5669',12)
     for(const i of [-1,1])line(i*4.5,-1,i*4.5,1,'#fff3bd',2.55)
     dot(0,9,5.2,'#3e7282',ink,1.3);for(const i of [-2,0,2])line(i,7,i,11,ink,1.2)
   }
   c.restore()
 }
 // 小兵轮廓。每段按坐标数绘制直线、二次曲线或三次曲线，不依赖 Path2D。
 function contour(x,y,parts,fill,stroke,width=1){
   c.beginPath();c.moveTo(x,y)
   for(const a of parts){
     if(a.length===2)c.lineTo(...a)
     else if(a.length===4)c.quadraticCurveTo(...a)
     else c.bezierCurveTo(...a)
   }
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function enamel(y,h,light,base,deep){
   const g=c.createLinearGradient(0,y,0,y+h)
   g.addColorStop(0,light);g.addColorStop(.48,base);g.addColorStop(1,deep)
   return g
 }
 // 触腕随每一发摆动，背上的六颗亮珠逐发熄灭，冷却时收起喷口。
 function squid(e,t){
   const active=e.state==='burst',rest=e.state==='rest'
   const left=rest?0:active?e.rounds:6,flash=e.flash>.028
   const f=e.freeze>0?0:Math.sin(t*7+e.x*.1),tip=active?15:rest?10:12+f
   c.rotate((e.angle==null?Math.PI/2:e.angle)-Math.PI/2)
   const body=flash?hot:enamel(-18,26,'#dda2ff',rest?'#585694':'#7556ed','#312473')
   const wing=flash?hot:enamel(-10,16,'#6de7ff','#626cef','#422589')
   for(const j of [-1,1]){
     c.save();c.scale(j,1)
     const x=active?10:14+f*j*2,w=16.5+f
     // 小触须贴住喷口，外腕在射击时向内卷住炮管。
     contour(3,6,[[4,10,10,9,8,15+f]],null,ink,3.5)
     c.strokeStyle='#b77dfe';c.lineWidth=1.7;c.stroke()
     contour(7,4,[[6,14+f,x-4,18+f,x,tip],[x+2,tip-4,x-1,tip-4]],null,ink,5.2)
     c.lineWidth=2.8;c.strokeStyle='#9381ff';c.stroke()
     dot(x,tip,1.25,'#a7fbff');dot(x-2,tip+2,.7,'#b9fffd')
     // 两翼由外翅、折光边和内侧暗褶组成。
     contour(1,-16,[[9,-13,w-1,-9,w,-4],[w+1,0,10,2,8,4],[5,-4]],wing,ink,1.8)
     contour(6,-11,[[w-2,-8,w-1,-4],[w-6,-8,8,-7]],'#b6faff')
     line(11.8,-3.5,14,-4.9,'#323781',1.2)
     c.restore()
   }
   line(0,5,0,tip,ink,10);line(0,5,0,tip,'#534489',7)
   for(let i=0;i<2;i++)line(-3,tip-2.5-i*2.4,3,tip-2.5-i*2.4,'#9e8eff',.9)
   line(-3,tip,3,tip,ink,5);line(-2.5,tip,2.5,tip,active?'#ffb347':'#95eaff',2.4)
   if(active)dot(0,tip+1,4,hot,'#ff802d',1.5)
   contour(-11,0,[[-10,-10,-6,-14,-1,-18.5],[0,-19.4,1,-18.5],[6,-14,10,-10,11,0],
     [12,8,7,9.7,0,9.7],[-7,9.7,-12,8,-11,0]],body,ink,1.9)
   contour(-9,-5,[[-6,-13,-1,-16.2]],null,'#d3fbff',1.4)
   contour(8,-6,[[6,-11,3,-13.6]],null,'#c599ff',1)
   // 保留两排六颗独立的弹数指示灯，空槽只留暗杯和一缕反光。
   for(let i=0;i<6;i++){
     const x=(i%3-1)*(i<3?4.5:5.45),y=(i<3?-11.7:-6.5)+(i%3===1?-1:1)
     dot(x,y,2.15,i<left?'#ff8828':'#27316b',i<left?'#ffe193':'#533c9e',.85)
     if(i<left)dot(x-.35,y-.4,active?1.42:1.06,hot)
     else arc(x,y,1.5,.72,2.3,'#8578d7',.65)
   }
   line(-5.4,3,5.4,3,ink,10.9)
   for(const j of [-1,1]){
     dot(j*5,3,3.85,'#adfaff')
     dot(j*4.9,2.65,3.45,'#faffff')
     dot(j*4.4,3.65,2.52,active?'#e95229':'#27195a')
     dot(j*4.4-.65,2.76,.88,hot)
     if(active)line(j*.6,.8,j*7.2,-1.2,ink,2)
   }
   plate([-1.7,7,0,5.7,1.7,7,0,8.7],'#ffb456',ink,.7)
 }
 function jelly(e,t,flash){
   const f=Math.sin(t*5),fire=e.gun==null&&e.fireFlash>0?e.fireFlash/.16:0
   if(fire){
     // 喷针瞬间伞盖收缩，随后回弹；持枪水母沿用枪口后坐。
     c.translate(-Math.cos(e.angle)*4*fire,-Math.sin(e.angle)*4*fire)
     c.scale(1+.2*fire,1-.26*fire)
   }
   const ribbon=flash?hot:enamel(5,13,'#8b4cbe','#ff84de','#ffc4f2')
   for(let j=-2;j<=2;j++){
     const sway=Math.sin(t*5.8+j*1.26),u=j*4.6,v=17.3-Math.abs(j)*1.5+f
     const dx=u+1.8*sway+j*1.65,dy=v-2.4-fire*1.6
     contour(u,4,[[u-sway*4,11,dx+2.4*sway,11,dx,dy]],null,ink,j%2?3.6:4.8)
     c.lineWidth=j%2?1.8:2.9;c.strokeStyle=ribbon;c.stroke()
     if(j%2===0){
       plate([dx-1.95,dy-1,dx,dy+3.1,dx+1.95,dy-1,dx,dy-2.6],fire?hot:'#ffb3ea',ink,.9)
       dot(dx-.25,dy-.65,.7,hot)
     }
   }
   c.scale(1-.04*f,1+.075*f)
   const shell=flash?hot:enamel(-17,27,'#ffcff5','#ff65b9','#8c2c9c')
   for(const j of [-1,1]){
     c.save();c.scale(j,1)
     contour(6,-9,[[12,-14.5,14,-13.7],[12,-9,13,-5],[7,-5]],'#ef86ff',ink,1.4)
     line(10,-10,12,-11.8,hot,.8)
     c.restore()
   }
   contour(-15,.5,[[-15,-10,-8,-17,0,-17],[8,-17,15,-10,15,.5],[15,7,10,9,7,7.5],
     [4,12,-4,12,-7,7.5],[-10,9,-15,7,-15,.5]],shell,ink,2)
   // 半透明伞骨、冠顶的折光和伞沿的荧光颗粒。
   for(const j of [-1,1]){
     c.save();c.scale(j,1)
     contour(1,-16,[[8,-14,10,-9,9,-1],[13,-1],[13,-10,9,-15,1,-16]],'rgba(255,230,247,.4)')
     contour(6,-13,[[11,-8,10,-3]],null,'#ffb9e5',.95)
     contour(6.8,6.2,[[11,8.5,13,4]],null,'#ffcce6',1.35)
     dot(11,-4,1.1,'#fffae0');dot(8.5,-5.2,.65,'#ffe8fb')
     c.restore()
   }
   contour(-10,-9,[[ -7.8,-13,-3.5,-13.8]],null,'#fff8e9',2.4)
   dot(.3,-14,1,'#fffcec')
   plate([-3,-6.8,0,-10.5,3,-6.8,0,-4.1],fire?hot:'#be388d','#ffbcd5',.85)
   plate([-1,-7,0,-8.7,1,-7,0,-6],'#ffefc7')
   line(-9.1,1.25,9.1,1.25,'#73186c',9)
   line(-9.5,.85,9.5,.85,ink,7.5)
   for(const j of [-1,1]){
     const x=4.5*j
     line(x,.25,x,1.6,fire?hot:'#ffc34a',4.2)
     dot(x-.38,-.2,1,'#fff4b4')
     dot(10.5*j,1.2,.8,'#ff86cf')
   }
   contour(-3.9,7.2,[[0,9.7,3.9,7.2]],null,'#ffc1e9',1.1)
 }
 function ray(e,t,flash){
   const rush=e.state==='rush',flap=Math.sin(t*(rush?24:11)),tail=Math.sin(t*8)
   const tip=rush?9+2.6*flap:3+5*flap
   c.rotate(e.angle+Math.PI/2)
   contour(0,7,[[7*tail,17,4*tail,21]],null,ink,5.1)
   c.strokeStyle='#ffb836';c.lineWidth=2.55;c.stroke()
   const x=4*tail
   plate([x-1,17.2,x+2.8,19.4,x+.8,20.5,x+1.1,25,x-3,20.6,x-1,19.8],rush?hot:'#ffde43',ink,1.1)
   const wing=flash?hot:enamel(-10,22,'#fff275','#ffb415','#e25816')
   const belly=flash?hot:enamel(-15,28,'#fffbd3','#ffda42','#f47c13')
   for(const j of [-1,1]){
     c.save();c.scale(j,1)
     contour(0,-15,[[10,-9,15,tip-5,23,tip-1],[24.5,tip+2,20,tip+3,17,tip+3],
       [8,tip+4,10,11,0,14],[0,-15]],wing,ink,2)
     contour(5,8,[[10,tip*.6,16,tip+2,22,tip],[20,tip+1.7,17,tip+1.7],
       [9,tip+2,9,9,2,11]],flash?hot:'#c54817')
     plate([5,-6,17,tip-1.8,12,tip-1.1,15,tip+.9,6,2,10.5,tip-2.5],rush?'#fff':'#fff68b','#a84323',.65)
     contour(3,-11,[[9,-8,13,tip-5]],null,hot,1.35)
     c.restore()
   }
   contour(-1,-15.8,[[0,-16.7,1,-15.8],[3,-14,11,-9,9,0],[8.6,7,2,13,0,14],
     [-2,13,-8.6,7,-9,0],[-11,-9,-3,-14,-1,-15.8]],belly,ink,1.6)
   contour(-5.6,-8.3,[[-4,-11,-.6,-13.1]],null,hot,1.5)
   contour(-6,2,[[0,6,6,2],[4,9,0,10],[-4,9,-6,2]],'#f8830b')
   for(const j of [-1,1]){
     dot(j*4.45,-3.3,3.85,ink)
     dot(j*4.2,-4.7,1.28,hot)
     dot(j*5.2,-2.35,.7,'#63d7ff')
     if(rush)line(j*1,-4.5,j*7,-7.9,'#983521',1.9)
     line(j*3,1,j*6,1.3,'#fc8847',1.35)
   }
   plate([-3,5,1.3,4,-.4,6,2.9,6,-1.4,11,-.4,7,-2.7,7],hot)
 }
 function enemyBody(e,t){
   const {x,y,type}=e
   if(type>=5)return trench.enemy(e,t)
   // 所有种类的血条都留在装枪后画，避免与枪口重叠。
   if(type<2)return crab(x,y,e.angle,t,e.state,type===1,1,e.freeze>0,e.flash>.028)
   c.save();shadow(x,y,type===3?18:16.5,10);c.translate(x,y);c.lineCap=c.lineJoin='round'
   const flash=e.flash>.028,time=e.freeze>0?0:t
   if(type===4)squid(e,time)
   else if(type===2)jelly(e,time,flash)
   else ray(e,time,flash)
   if(e.freeze>0)dot(0,0,20,'rgba(118,247,255,.47)','#c7fff7',1.5)
   c.restore()
 }
 // 潮压枪的冷色线圈逐圈收拢，红色弹芯在枪口变亮。预警跟随敌人计时，冻结时一同暂停。
 function windUp(q){
   halo(12+12*q,'rgba(72,236,255,.75)')
   for(let j=0;j<3;j++){
     const u=(q*1.9+j/3)%1,a=q*4+j*tau/3
     const x=17*(1-u),y=Math.sin(a)*13*(1-u)
     line(x,y,x+4,y*1.2,'#82eeff',1.6)
     dot(x,y,1.35,hot)
   }
   arc(0,0,10,0,tau,ink,3)
   arc(0,0,10,-tau/4,tau*(q-.25),q>.8?rim:tint[5],2)
   dot(0,0,2+5*q,flare,edge,1.5);dot(0,0,1+4*q,hot)
   if(q>.8)plate([-5,0,-1,-2,0,-13,1,-2,5,0,1,2,0,13,-1,2],hot)
 }
 // 解除本体的旋转和伸缩后再装枪。枪口在碰撞半径外 15–16 像素，开火时有轻微后坐。
 function enemy(e,t,clean=false){
   const {x,y,gun:i}=e
   // 挂索蠕虫保留闪白反馈，受击不能带动绳索两端的固定铆钉。
   const recoil=e.flash>0&&!e.wire
   if(recoil){
     const force=Math.sin(Math.PI*e.flash/.075)*(e.heavyHit?5:3)*(e.elite?.6:1)
     const a=e.impactAngle||0
     c.save();c.translate(x+force*Math.cos(a),y+force*Math.sin(a))
     c.rotate(a);c.scale(1-force*.042,1+force*.033);c.rotate(-a);c.translate(-x,-y)
   }
   enemyBody(e,t)
   let bar=y-24
   if(i!=null){
     const a=e.angle==null?Math.PI/2:e.angle,k=tint[i],fire=e.fireFlash>0
     const muzzle=gunTip(e)-(fire?1:0)
     // 随瞄准角度平滑抬起血条，为朝上开火的枪焰留出空间。
     bar-=Math.min(1,Math.max(0,(-Math.sin(a)-.54)*3))*(e.r+5)
     c.save();c.translate(x,y);c.rotate(a)
     if(Math.cos(a)<0)c.scale(1,-1)
     // 炮座握爪与枪管底色，浅色水道上也能看清轮廓。
     line(e.r-3,6,e.r+3,3,ink,6)
     line(e.r-3,6,e.r+3,3,'#789aa8',3.5)
     line(e.r-1,0,muzzle-(i===3?9:1),0,ink,i===0?6:4.4)
     c.save()
     // 图鉴图标自带倾角，抵消倾角，并按每把枪的实际枪口对齐。
     // 雪鳍鱼的脸紧挨枪托，缩短枪身以留出眼睛，枪口不动。
     const width=e.type===5?.48:.58
     c.translate(muzzle-[16,18,18,15,17,17,15][i]*width,(i===0?1.5:i===1?2:0)*.76)
     c.scale(width,.76);c.rotate(.23);gun(0,0,i)
     c.restore()
     dot(e.r+1,4,2.1,k,ink,1.1)
     c.translate(muzzle,0)
     if(i===5&&e.state==='charge')windUp(Math.min(1,Math.max(0,1-e.wait/windTime)))
     if(fire){
       const burst=e.fireFlash/.08
       halo(11+burst*5,k)
       if(i===3){
         for(let j=0;j<2;j++)arc(-5,0,9+4*j+3*(1-burst),-.88,.88,j?k:hot,1.8)
       }else if(i===4){
         for(let j=-1;j<=1;j+=2){
           c.save();c.translate(0,j*2.3);c.rotate(j*.22)
           plate([0,-2,9,-5,7,-2,5+13*burst,0,8,2,9,5,0,2],'#ff8334',rim)
           line(0,0,4+7*burst,0,hot,2.7)
           arc(-1,0,22-7*burst,j*.48-.34,j*.48+.34,'#b4ffff',1.6)
           c.restore()
         }
       }else if(i===6){
         for(let j=-1;j<=1;j+=2)arc(0,0,14-6*burst,j*1.3-.89,j*1.3+.89,k,2.1)
       }else{
         const len=(i===5?21:i===2?17:i===1?12:10)*burst
         plate([-1,0,2,-3-3*burst,4,-2,4+len,0,4,2,2,3+3*burst],k,'#fff3bf',.9)
         line(0,0,3+len*.5,0,hot,2)
       }
     }
     c.restore()
   }
   if(recoil)c.restore()
   if(!clean&&e.hp<e.max){line(x-12,bar,x+12,bar,e.type<2?'#052436':ink,4);line(x-12,bar,x-12+24*e.hp/e.max,bar,'#ff875c',2)}
 }
 // 敌弹的红橙外壳标明威胁，弹芯对齐判定中心，冷色尾流只在弹后展开。
 function skin(fill,outline=rim){
   c.closePath();c.fillStyle=fill;c.fill()
   c.strokeStyle=edge;c.lineWidth=2.7;c.stroke()
   c.strokeStyle=outline;c.lineWidth=1.05;c.stroke()
 }
 // 水流从弹壳向后卷起，拖尾末端逐渐变细。每发的波动只由已飞出的距离决定。
 function plume(l,w,y,color){
   c.beginPath();c.moveTo(-2,-w)
   c.bezierCurveTo(-l*.44,-w,-l*.55,y*.5,-l,y)
   c.bezierCurveTo(-l*.67,y*.5,-l*.39,w,-2,w)
   c.closePath();c.fillStyle=color;c.fill()
 }
 function foam(x,y,r){
   dot(x,y,r,'rgba(70,196,225,.22)','rgba(176,242,255,.75)',.68)
   dot(x-r*.3,y-r*.3,r*.38,'#ecffff')
 }
 function rivet(p){
   plume(23,3,p,'rgba(255,86,25,.39)');plume(18,1.7,0,'#ff993a')
   for(let i=-1;i<=1;i+=2)line(-13,3*i,-16+p,4*i,'#ffb541',1.1)
   plate([-6,-3.4,1,-3.4,4.7,-1.2,4.7,1.2,1,3.4,-6,3.4],flare,edge,1.65)
   plate([-4,-2.5,1,-2.5,4,0,1,1,-4,1],'#ffa625')
   line(-3.5,-1,1.5,-1,hot,1.7);line(3,-.85,3,.85,hot,1.3)
   line(-7,-3.2,-7,3.2,edge,4.2);line(-7,-3.2,-7,3.2,'#ff7315',2.6)
   line(-7.3,-3.2,-7.3,.2,'#ffea8b',1.45)
 }
 function tide(p){
   // 两道弯曲的水纹围住短焰，三连发之间始终留出空隙。
   plume(25,3.4,p*1.8,'rgba(255,69,39,.48)')
   plume(20,2.25,p*1.3,'#ff5b27');plume(15,1.25,p,'#ffda66')
   for(let i=-1;i<=1;i+=2){
     c.beginPath();c.moveTo(-4,i*2)
     c.bezierCurveTo(-10,i*6,-13,i*3+p,-20+i*p*2,i*5+p)
     c.quadraticCurveTo(-14,i*4+p,-8,i*.8)
     c.fillStyle=i<0?'#96fff2':'#31d5d2';c.fill()
   }
   foam(-21+p*2,-4.6+p,1.05);foam(-16-p,5+p*.7,.76)
   c.beginPath();c.moveTo(4.6,0)
   c.bezierCurveTo(3.7,-4.5,-1.2,-5.7,-7,-2.8)
   c.lineTo(-10,0);c.lineTo(-7,2.8)
   c.bezierCurveTo(-1.2,5.7,3.7,4.5,4.6,0);skin('#f72b24')
   c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(1,-5.3,3.4,0)
   c.quadraticCurveTo(1,4.2,-8,0);c.fillStyle='#ff9b24';c.fill()
   dot(.4,0,2.05,hot);line(-4.7,-.25,0,-.25,hot,1.25)
   arc(-1,.1,3.5,4.14,5.29,'#fff9d7',.9)
 }
 function harpoon(p){
   plume(40,4,0,'rgba(52,179,255,.34)');plume(36,2.1,0,'#59c9ff');plume(30,.9,0,'#eeffff')
   for(let i=-1;i<=1;i+=2){
     line(-10,i*3.3,-28+p*3,i*3.3,'#8be2ff',1.06)
     line(-21,i*5,-26,i*5,'#d7faff',.75)
   }
   c.beginPath();c.moveTo(6,0);c.lineTo(-4,-4.7);c.lineTo(-12,-5.4)
   c.lineTo(-8,0);c.lineTo(-12,5.4);c.lineTo(-4,4.7);skin('#ef3343','#ffa27b')
   plate([-11,-3.4,3.5,0,-11,3.4,-7,0],'#54ceff')
   plate([-9,-.9,-1,-1.4,4.4,0,-1,1.4,-9,.9],'#fff')
 }
 function sonicOrb(d,p){
   plume(25,4.5,0,'rgba(206,66,255,.33)')
   // 波峰从弹体两侧向后扩散，完整的爆炸圈只在命中时出现。
   for(let i=0;i<3;i++){
     const u=(d/24+i/3)%1,r=8+u*5,x=-1-u*19-r
     arc(x,0,r,-1.04,1.04,'rgba(223,125,255,'+(.95-.8*u)+')',3-u*2)
     arc(x+.45,0,r,-.77,.77,'rgba(255,240,255,'+(1-u)+')',1)
   }
   dot(0,0,7,'#692972',edge,2.5);arc(0,0,7,0,tau,'#ff7971',1.45)
   dot(0,0,5.65,'#f32860');dot(0,0,3.3+p*.45,'#ffb74a')
   arc(0,0,5,3.77,5.11,'#ffddf4',1.4)
   arc(0,0,8.6,-.86,.86,'#f7bcff',1.35)
   plate([-5,0,-1.5,-1.6,0,-3.8,1.6,-1.5,4.4,0,1.6,1.5,0,3.8,-1.5,1.6],hot)
 }
 // 棘刺水母喷出的毒刺。以弹心为原点，半透明触丝只沿已走过的路径展开。
 function venom(b){
   const d=(2.24-b.life)*178
   if(d<4)return
   const pulse=Math.sin(d*.15),tail=Math.min(1,Math.max(0,(d-18)/24))
   c.save();c.translate(b.x,b.y);c.rotate(b.a)
   if(d<43){c.beginPath();c.rect(12-d,-15,46,30);c.clip()}
   halo(13+pulse,'rgba(255,70,160,.74)')
   if(tail>0){
     const len=25*tail
     plume(len,4.5,2*pulse,'rgba(251,47,137,.42)')
     for(const j of [-1,1]){
       const bend=j*3+2.3*pulse
       c.beginPath();c.moveTo(-3,j*2)
       c.bezierCurveTo(-len*.38,j*6,-len*.65,-j*1.5-pulse,-len+j*2,bend)
       c.strokeStyle=j===1?'#ff6ebe':'#ffb4ea';c.lineWidth=1.2;c.stroke()
       const u=(d/28+(j+1)*.23)%1
       dot(-7-u*len,j*(3+u*2)+pulse,u*.45+.65,'#ffc4f3')
     }
   }
   // 后掠的双倒钩、毒囊和白热尖端与水母同色，避免与补氧泡混淆。
   plate([-8,-6,-1,-5,9,0,-1,5,-8,6,-4,0],'#a51a75','#351535',1.65)
   plate([-6,-4,-1,-4,9,0,-1,4,-6,4,-3,0],'#ff439c','#ff93ce',1)
   plate([-5,0,-1,-3.2,7.5,0,-1,3.2],'#fff4f4')
   plate([-3,0,-.7,-1.7,3,0,-.7,1.7],'#ff84d3')
   line(-4,-3.7,.1,-3.1,'#ffddf4',1.05)
   c.restore()
 }
 function venomHit(f,q){
   c.save();c.translate(f.x,f.y);c.rotate(f.a)
   const r=3+f.size*(1-(1-q)**2)
   arc(0,0,r*.66,1.24,5,'#ff92d2',1.6*(1-q)+.3)
   for(let j=-2;j<=2;j++){
     const a=Math.PI+j*.81,d=r*(j%2?.74:1),x=Math.cos(a),y=Math.sin(a)
     line(x*d*.6,y*d*.6,x*d,y*d,'#ff55ac',2.5*(1-q)+.45)
     dot(x*d,y*d,1.25-q,'#ffebfa')
   }
   c.restore()
 }
 // 霰弹保持一颗一条短尾，近处不连成一面墙，远处能看清弹隙。
 function pellet(r,p){
   plume(16,2,p,'rgba(255,95,37,.63)')
   line(-10,p*.45,-2,0,rim,1.6)
   dot(0,0,r,flare,edge,2.6);dot(0,0,r,null,rim,1.1)
   dot(.28,-.4,r*.54,hot)
   arc(0,0,r+1.8,-.78,.78,'#b6faff',.9)
 }
 function pressure(r,charged,p){
   const len=charged?34:17
   plume(len,r*.8,0,'rgba(57,231,255,.53)')
   plume(len*.84,r*.32,0,'#ddffff')
   if(charged)for(let j=-1;j<=1;j+=2){
     arc(-13,0,r*1.2,j*1.52-.7,j*1.52+.7,tint[5],1.6)
     foam(-24+p*2,j*(5+p),1.2)
   }
   dot(0,0,r,flare,edge,2.8);dot(0,0,r,null,rim,1.15)
   const h=r*(.59+.04*p)
   plate([-r,0,0,-h,h,0,0,h],hot)
   arc(0,0,r+2,-1.18,1.18,'#b8fcff',1.6)
 }
 // 往程金刃、回程玫红刃。两段共用红色危险弹芯，回程的双折线指向真实飞行方向。
 function blade(r,back,d){
   const k=back?'#ff81ba':tint[6]
   for(let j=-1;j<=1;j+=2){
     line(-6,r*.61*j,-17,r*.61*j,k,1.3)
     if(back)for(let x=-23;x<=-17;x+=6)line(x,j*3.5,x+4,0,k,1.8)
   }
   dot(0,0,r-1,edge,edge,2)
   c.save();c.rotate(d*.085)
   for(let j=0;j<3;j++){
     c.rotate(tau/3)
     c.beginPath();c.moveTo(.28*r,-.44*r)
     c.quadraticCurveTo(.97*r,-.56*r,1.14*r,.05*r)
     c.quadraticCurveTo(.82*r,-.12*r,.52*r,.55*r)
     c.closePath();c.fillStyle=k;c.fill();c.strokeStyle=edge;c.lineWidth=1.1;c.stroke()
     arc(0,0,r,-.87,-.08,k,2.15)
     arc(0,0,r,-.72,-.25,hot,1)
   }
   c.restore()
   dot(0,0,r*.62,'#ec2842',k,1.3)
   dot(0,0,r*.31,hot)
 }
 function enemyRound(b){
   const k=b.gun,d=b.muzzleRange-b.range
   const back=k===6&&b.back,clip=!back&&d<42
   c.save();c.translate(b.x,b.y);c.rotate(b.a)
   // 只绘制已经飞出枪口的部分，避免弹尾盖住射手。出膛时的闪光盖在切口上。
   if(back||d>-b.r-2){
     if(clip){c.save();c.beginPath();c.rect(-d,-17,58,34);c.clip()}
     const p=Math.sin(d*.16)
     halo(11+b.r*.6+p,k===3?'rgba(255,77,164,.65)':'rgba(255,81,26,.71)')
     if(k===1)tide(p)
     else if(k===0)rivet(p)
     else if(k===2)harpoon(p)
     else if(k===3)sonicOrb(Math.max(0,d),p)
     else if(k===4)pellet(b.r,p)
     else if(k===5)pressure(b.r,b.charge>0,p)
     else if(k===6)blade(b.r,back,d)
     if(clip)c.restore()
   }
   if(d<12&&k!==4&&!back){
     c.translate(-d,0)
     c.globalAlpha*=Math.min(1,(12-d)/12)
     halo(13,tint[k])
     const r=4.5+.6*Math.cos(d*.35)
     plate([-3,0,-1,-1.5,0,-r,1.4,-1.5,6,0,1.4,1.5,0,r,-1,1.5],hot,tint[k],1.25)
   }
   c.restore()
 }
 // 碎片按来弹方向回弹，声爆的外圈止于实际爆炸半径。
 function enemyImpact(f,q){
   const k=f.gun,r=f.size*(1-(1-q)**3),fade=1-q
   c.save();c.translate(f.x,f.y);c.rotate(f.a)
   if(k===3){
     dot(0,0,r,'rgba(234,62,170,.14)','#ff7b9c',1+2*fade)
     dot(0,0,r*.76,null,'#f4baff',1.8)
     dot(0,0,r*.49,null,'#d891ff',1.4)
     for(let i=0;i<6;i++){
       const a=i*tau/6+.35*q
       arc(0,0,r,a,a+.36,hot,1.3)
     }
   }else if(k===6){
     for(let j=0;j<3;j++){
       const a=tau*j/3+q*2
       arc(0,0,r,a,a+.94,tint[6],2.6*fade+.3)
       arc(0,0,r*.76,a+.4,a+1.38,flare,2*fade+.3)
     }
   }else{
     if(k===1){
       for(let i=-1;i<=1;i+=2){
         arc(-r*.46,0,r*.85,i*1.19-.58,i*1.19+.58,'#81fff0',1.8*fade)
         foam(-r*.86,i*r*.56,1.6*fade)
       }
     }
     if(k===5){
       arc(0,0,r,-1.35,1.35,tint[5],2.4*fade+.3)
       arc(0,0,r*.78,-.98,.98,hot,1.7*fade+.3)
     }
     const count=k===4?1:2
     for(let i=-count;i<=count;i++){
       const a=i*(k===2?.48:.77),l=r*(i%2?.72:1),x=-Math.cos(a)*l,y=Math.sin(a)*l
       line(x*.41,y*.41,x,y,i%2?f.color:'#ff8b43',2.8*fade)
       line(x*.55,y*.55,x*.91,y*.91,hot,1.25*fade)
     }
   }
   const s=fade*7
   plate([-s*1.42,0,-s*.3,-s*.25,0,-s,s*.28,-s*.3,s,0,s*.3,s*.28,0,s,-s*.25,s*.23],hot,k===3?'#ff95f3':flare,fade)
   c.restore()
 }
 // 俯视双管的枪口与 scatter-art 中两束短焰同轴。后坐结束时护木向后拉，再推回。
 function scatterBarrel(burst){
   const age=burst?burst.max-burst.life:0
   const slide=age>.07&&age<.29?3*Math.sin((age-.07)*Math.PI/.22):0
   plate([-6,-12,-7,-21,-5,-26,5,-26,7,-21,6,-12],'#85342e',ink,1.8)
   for(const j of [-1,1]){
     const x=j*3.4
     line(x,-23,x,-34,ink,7)
     line(x,-23,x,-34,'#467798',4.4)
     line(x-.6,-27,x-.6,-34,'#95cfe5',3)
     line(x-1.3,-30,x-1.3,-33,'#ecfcff',1.3)
     // 两道珊瑚色管箍紧靠枪管，保留双管中缝。
     line(x-1.1,-35,x+1.1,-35,ink,6)
     line(x-1.1,-35,x+1.1,-35,'#ff5c3f',3.2)
     line(x-1.2,-35.5,x,-35.5,'#ffe6a3',1.55)
   }
   c.save();c.translate(0,slide)
   contour(-7,-16,[[-7,-24],[-7,-27.8,-3.5,-27.8],[3.5,-27.8],[7,-27.8,7,-24],[7,-16]],'#ff6240',ink,1.7)
   line(-4.7,-24.7,-4.7,-19,'#ffaf55',2.6)
   line(-4.2,-26,1,-26,'#ffe697',1.4)
   for(let j=0;j<2;j++)line(-2.5,-23.6+j*2.7,4.3,-23.6+j*2.7,'#922626',1.6)
   c.restore()
   return slide
 }
 // 能量始终沿枪身中轴积累。三段电容依次点亮，蓄满时双侧线圈转金并扫过白光。
 function pressureBarrel(t,charge,flash){
   const q=Math.max(0,Math.min(1,charge)),full=q===1,pulse=(1+Math.sin(8*t))*.5
   const aqua='#53fff5',core=full?'#fffde2':aqua,coil=full?'#ffbd30':'#328baf'
   plate([-6,-12,-7,-22,-5,-27,-5,-33,5,-33,5,-27,7,-22,6,-12],'#185173',ink,1.8)
   rect(-3.8,-33,7.6,17,ink)
   for(const j of [-1,1]){
     const x=j*5.3
     line(x,-19,x,-30,ink,4.5)
     line(x,-19,x,-30,coil,2.5)
   }
   for(let i=0;i<3;i++){
     const f=Math.max(0,Math.min(1,q*3-i)),y=-19.2-i*4.5
     rect(-2.55,y-3.4,5.1,3.4,'#28516a')
     if(f)rect(-2.55,y-3.4*f,5.1,3.4*f,core)
     for(const j of [-1,1]){
       const x=j*5.6
       line(x-1,y-1.5,x+1,y-1.5,ink,4.4)
       line(x-1,y-1.5,x+1,y-1.5,full?'#ffb72f':f===1?core:'#7cdaff',2.6)
       dot(x-.6,y-1.9,.72,'#fff')
     }
   }
   line(-3.2,-33,3.2,-33,ink,6)
   line(-3.2,-33,3.2,-33,full?'#ffd35c':'#28bbeb',3.5)
   line(-3.6,-33.6,-1.4,-33.6,hot,1.5)
   line(0,-33.8,0,-32.1,full?hot:ink,2.8)
   if(q>0){
     c.save()
     c.translate(0,-19-12*q)
     c.globalAlpha*=q*(full?.28+.15*pulse:.46)
     halo(14,full?'#fff9bb':aqua)
     c.restore()
   }
   if(full){
     const y=-19-(t*18%13)
     plate([-5,y,0,y-1.8,5,y,0,y+1],'#ffffff')
   }
   if(flash>0){
     const d=Math.min(1,flash/.068)
     plate([-5,-36,-2,-39,0,-37-22*d,2,-39,5,-36],aqua)
     plate([-2.5,-36,0,-37-16*d,2.5,-36],'#fff')
   }
 }
 // 从战斗俯视姿势连续翻到三分之二侧面。原点是包心，初始每 2.37 单位等于游戏内 1 像素。
 function suspendedDiver(p,side,weapon,t){
   const {roll:q,bend:b,kick:k,swing:u,grip,light,release,drift,settle}=p
   const navy='#04213a',orange='#ff810c',sun='#ffbe25',honey='#ffea80'
   const mix=(a,z,e=q)=>a+(z-a)*e
   function oval(x,y,w,h,fill,stroke,lw=1){
     c.save();c.translate(x,y);c.scale(1,h/w)
     dot(0,0,w,fill,stroke,lw);c.restore()
   }
   function goldBolt(x,y,r){
     dot(x,y,r,'#f4a20a','#63240e',1.25);dot(x-r*.23,y-r*.29,r*.58,'#ffed7d')
   }
   // 前后两脚各有一点相位差，失速后还会漂一小段，卷扬时再轻轻蹬两下。
   function leg(near){
     const sign=near?1:-1
     const trail=drift*(near?.24:-.12)+.31*settle+.45*b+.21*u
     c.save()
     c.translate(mix(-4,near?16:14),mix(sign*12,13+6*b+(near?4:-3)))
     c.rotate(mix(.18*sign,.07+sign*.31+trail+sign*k*.2))
     line(0,0,21,0,navy,17+10*q)
     line(0,0,21,0,near?orange:'#b74c12',12+9*q)
     if(near)line(4,-4-2*q,15,-4-2*q,sun,4)
     c.translate(18,0);c.rotate(q*(.26+.16*b-.13*sign*k+.09*u))
     line(-2,0,11,0,navy,19);line(0,0,11,0,near?'#296181':'#194462',13)
     c.translate(10+sign*2*Math.sin(4*t)*(1-q),0)
     c.rotate(q*(-.13-.24*b+sign*k*.28+u*.18))
     // 圆头短脚蹼，厚底与鞋帮连成一体。
     line(-1,0,11,0,navy,23)
     line(-1,0,11,0,near?'#ff9812':'#c4580d',17)
     line(6,-3,11,-3,near?'#ffdc46':'#ff9c13',9)
     arc(10,0,6.5,4.57,5.9,near?'#fff6bc':'#ffca49',2.6)
     line(0,-8,0,8,navy,9);line(0,-7,0,7,near?'#5485a4':'#285274',4)
     c.restore()
   }
   function arm(near){
     const sign=near?1:-1
     const a=1.1+.27*settle+.10*b+.16*u+sign*(.26*drift+.14*k)
     // 放开武器时两只手先松开，再朝下收拢。远侧的手从头盔后方绕过。
     const angle=mix(sign*(Math.PI-.06-1.39*release),near?a:a+.56-tau)
     c.save();c.translate(mix(-17,near?-5:-26),mix(28*sign,19+(near?9:10)*b))
     c.rotate(angle)
     line(0,0,16,0,navy,23+4*q)
     line(0,0,16,0,near?orange:'#ae420d',17+4*q)
     if(near)line(2,-6,12,-6,sun,4)
     c.translate(13,0)
     c.rotate(mix(sign*(.67-.55*release),.14+.22*u+.15*drift))
     const forearm=mix(23,near?9:13)
     line(0,0,forearm,0,navy,20)
     line(0,0,forearm,0,near?sun:'#d5650c',14)
     c.translate(forearm,0)
     const r=9+4.5*q
     dot(3,0,r,near?'#253e80':'#172e57',navy,3)
     dot(1,6+3*q,r*.45,near?'#37528a':'#193561',navy,2)
     if(near)arc(3,0,r-4,4.91,6.03,'#688fce',3.7)
     line(-7,-9,-7,9,navy,10);line(-7,-9,-7,9,near?sun:'#c36515',5)
     if(near)line(-7.5,-7,-7.5,-3,honey,2.7)
     c.restore()
   }
   leg(false);arm(false);leg(true)
   // 背包下露出一小截圆滚滚的潜水服。肩带受力时，衣服和头盔稍晚才跟上来。
   c.save();c.translate(0,q*(10+8*b+3*settle))
   oval(0,1,31,28,orange,navy,3.4)
   arc(0,0,25,.31,1.84,'#da4506',4)
   line(16,-5,11,21,navy,10);line(16,-5,11,21,'#27728c',4.5)
   line(-14,-4,-18,18,navy,10);line(-14,-4,-18,18,'#cc261c',5)
   c.restore()
   if(release<1){
     c.save();c.translate(-9*2.37,0);c.rotate(-Math.PI/2)
     c.scale(2.37*side,2.37);c.rotate(1.76*release);c.scale(1,1-.7*release)
     c.globalAlpha*=1-release*release
     heldGun(weapon,t,0,0)
     c.restore()
   }
   // 黄铜大头盔。视窗从俯视的窄缝逐渐转开，提起后目光朝下。
   c.save()
   c.translate(mix(-33.2,-55+5*b),q*(13+9*settle+19*b+p.nod*4))
   c.rotate(q*(-.23-.25*settle-.59*b-.12*p.nod))
   const radius=31.5+11.5*q
   c.scale(radius/43,radius/43)
   const shell=c.createRadialGradient(-8,-23,2,0,0,44)
   shell.addColorStop(0,'#ffde6a');shell.addColorStop(.33,'#ffab12');shell.addColorStop(.78,'#ff7504');shell.addColorStop(1,'#c93606')
   dot(0,0,43,shell,navy,3.4)
   arc(0,0,40.1,3.82,5.96,'#ffdd62',2.5)
   arc(0,0,36.6,4.2,4.7,'#fff4b3',5.9)
   dot(6,-36,2.8,'#fffdd8')
   arc(0,0,39.6,.63,2,'#a33010',3.3)
   c.save();c.translate(32*q,2*q)
   c.globalAlpha*=q
   oval(0,0,12.4,15.8,'#ffae16',navy,2.7)
   oval(0,0,8.7,11.9,'#371c23',honey,1.6)
   for(const i of [-1,1])line(3*i,-10,3*i,10,sun,2.1)
   line(-9,0,9,0,sun,2.4);arc(0,0,12,3.53,5.12,'#fff9bc',2.4)
   c.restore()
   // 视窗、表情和呼吸阀共用一个透视变换，不切换人物贴图。
   c.save();c.translate(mix(-22,-11),4*q);c.scale(.29+.71*q,1)
   oval(0,0,32,27,'#efa113','#692613',3.2)
   oval(-.5,-.6,29.7,24.7,'#ffcc29','#ffef97',1.8)
   const glass=c.createLinearGradient(-8,-22,6,22)
   glass.addColorStop(0,'#316599');glass.addColorStop(.42,'#071634');glass.addColorStop(1,'#0c365f')
   oval(0,0,26,20.8,glass,navy,2.8)
   arc(-2,-2,18,3.94,4.49,'#c0faff',3.4)
   dot(1,-18,1.6,'#dcfaff')
   c.save();c.globalAlpha*=q
   for(const i of [-1,1]){
     // 打捞全程保持两枚叉眼，随面罩一起转动。
     c.save();c.translate(i*10.5-1.5,1+settle);c.lineCap='round'
     for(const [color,width] of [['#12637e',6.6],['#80ffed',3.9]]){
       line(-4.6,-4.9,4.6,4.9,color,width)
       line(-4.6,4.9,4.6,-4.9,color,width)
     }
     c.restore()
     goldBolt(i*28,0,1.65);goldBolt(i*18,-19.6,1.55)
   }
   c.translate(-4,23)
   dot(0,0,9,'#f7a315','#702810',1.8);dot(0,0,6.6,'#2d1d25','#ffe992',1.4)
   for(const x of [-2.4,2.4])line(x,-6,x,6,sun,1.8)
   line(-6,0,6,0,sun,1.8)
   c.restore();c.restore()
   // 舱顶圆阀在翻身时沿头盔曲面移动。
   c.translate(3-3*q,-39*q)
   line(0,3,0,-9*q,navy,12);line(0,3,0,-9*q,sun,7)
   oval(0,0,11,6,'#ffad04','#673608',2)
   c.translate(0,-12*q);c.scale(1,1-.55*q)
   const wheel=14.5+3*q
   dot(0,0,wheel,'#40190b',navy,4.6)
   for(let j=0;j<3;j++){
     const a=j*tau/3+p.wheel
     line(0,0,wheel*Math.cos(a),wheel*Math.sin(a),sun,3.6)
   }
   dot(0,0,wheel,null,sun,4.3);arc(0,0,wheel,3.46,5.91,hot,2.2)
   goldBolt(0,0,4)
   c.restore()
   arm(true)
   // 红邮包及顶部加固提手。背带、缝线、扣环都和包共用受力点。
   c.save();c.translate(0,1.6*grip);c.rotate((q-1)*Math.PI/2)
   c.scale(1+.026*grip,1-.048*grip)
   for(const i of [-1,1]){
     line(i*19,11,i*24,21+b*7,navy,9)
     line(i*19,11,i*24,21+b*7,'#922816',5)
   }
   line(-9,-5,9,-5,navy,41);line(-9,2,9,2,navy,41)
   line(-9,-5,9,-5,'#ff472e',35);line(-9,2,9,2,'#b01912',35)
   rect(-26,-10,52,17,'#e72a16')
   line(-19,-18,19,-18,'#ff8d53',2.8)
   for(let j=-2;j<=2;j++)line(j*6-1,15,j*6+1,15,'#ff9361',1.3)
   for(const i of [-1,1]){
     line(i*21,-16,i*21,15,'#6b1518',7);line(i*21,-16,i*21,15,'#a62419',3)
     for(const y of [-14,14])goldBolt(i*21,y,4.1)
   }
   plate([-15,-11,15,-11,15,9,-15,9],'#ffe6b9','#8c2016',1.6)
   for(const i of [-1,1])line(i*14,8,0,-4,'#dc841c',1.25)
   plate([-14,-10,14,-10,0,1],'#fffde9','#d65315',1.65)
   dot(0,1,3.7,'#e52322','#861d14',1.1);dot(-1,.1,1.3,'#ff9f63')
   if(light>0){
     c.save();c.globalAlpha*=light
     line(-18,-19,17,-19,'#fff5bc',2.5);c.restore()
   }
   c.restore()
   c.save();c.globalAlpha*=q
   for(const i of [-1,1]){
     line(i*13,-19,i*13,-30,navy,8);line(i*13,-19,i*13,-30,'#cb6421',4)
   }
   line(-14,-30,14,-30,navy,9);line(-14,-30,14,-30,sun,5)
   line(-11,-31,9,-31,honey,1.5)
   c.restore()
 }
 // 俯视持枪沿准星中轴绘制，枪口和动作仍对应各自的开火位置。
 function rivetBarrel(){
   line(0,-22,0,-27,ink,8);line(0,-22,0,-27,'#5087a3',5)
   line(-2.3,-28.5,2.3,-28.5,ink,5.4);line(-2.3,-28.5,2.3,-28.5,'#94d4e9',2.7)
   line(-2.4,-28.9,-.5,-28.9,'#fff',1.5)
   contour(-6.2,-13,[[-6.2,-23],[-6.2,-27,-2.3,-27],[2.3,-27],[6.2,-27,6.2,-23],[6.2,-13]],'#f27815',ink,1.8)
   contour(-5.3,-20,[[-5.3,-23],[-5.3,-26.1,-2,-26.1],[1,-26.1],[3.8,-26,3.8,-23],[3.8,-20]],'#ffbf27')
   line(-3.4,-24.5,.7,-24.5,'#fff6ad',1.6)
   for(const x of [-3,0,3])line(x,-22,x,-20.5,'#713315',1.7)
 }
 function tideBarrel(){
   plate([-6,-13,-6,-24,-3,-29,-3,-33,3,-33,3,-29,6,-24,6,-13],'#08767a',ink,1.9)
   line(-2.4,-31.5,2.4,-31.5,ink,5.2);line(-2.4,-31.5,2.4,-31.5,'#6bffde',2.5)
   for(const j of [-1,1]){
     plate([j*1.7,-17,j*1.7,-25,j*4.7,-29,j*6.3,-28,j*6.3,-21],'#28efba',ink,1.25)
     line(j*4,-26,j*4,-23.5,'#cefff4',1.4)
   }
   plate([0,-29,1.75,-26,0,-22,-1.75,-26],'#d2ffef')
   line(-1.6,-20,1.6,-20,'#5cffd9',1.4)
 }
 function pierceBarrel(){
   line(0,-16,0,-35,ink,6.5);line(0,-16,0,-35,'#4895ce',3.6)
   line(-.75,-26,-.75,-35,'#92eaff',1.5)
   line(-2,-35.5,2,-35.5,ink,5.3);line(-2,-35.5,2,-35.5,'#bcf8ff',2.7)
   plate([-6,-13,-6,-23,-3,-27,3,-27,6,-23,6,-13],'#64cfff',ink,1.8)
   line(-3.7,-22,-3.7,-19,'#defbff',1.7)
   // 金边瞄准镜装在枪侧，保留细长枪管的轮廓。
   line(5,-26,5,-21,ink,6.6);line(5,-26,5,-21,'#2973ae',4)
   line(4.4,-26,4.4,-22,'#b4f5ff',1.4)
   line(3.6,-28,6.4,-28,ink,5.1);line(3.6,-28,6.4,-28,'#ffbf21',2.8)
   dot(4,-28.3,.93,hot);line(3.3,-20,6.7,-20,'#ffbc28',1.8)
 }
 function sonicBarrel(){
   contour(-4.5,-14,[[-4.5,-21],[-4.5,-24,-8.4,-29],[8.4,-29],[4.5,-24,4.5,-21],[4.5,-14]],'#834cbd',ink,1.8)
   contour(-3.5,-21,[[-3.5,-23,-6,-27],[3.2,-27],[1.1,-23,1.1,-21]],'#d184ff')
   line(-3.7,-26,-2.6,-23.2,'#fee1ff',1.6)
   line(-6.9,-28.2,6.9,-28.2,ink,5.6);line(-6.9,-28.2,6.9,-28.2,'#ffecff',3)
   line(-6,-27.7,6,-27.7,'#edabff',1.4)
   line(-3.7,-20,3.7,-20,ink,4.3);line(-3.7,-20,3.7,-20,'#f8aef7',1.9)
 }
 function returnBlade(t){
   line(0,-14,0,-24,ink,11);line(0,-14,0,-24,'#e89724',7)
   c.save();c.translate(0,-26);c.rotate(6*t)
   dot(0,0,7.4,'#146277',ink,1.7)
   for(let i=0;i<3;i++){
     c.rotate(tau/3)
     contour(-6,2,[[-10,-3,-4,-11,4,-9.3],[1,-8,.9,-5.4],[-2,-5,-3,-3,-4,0]],'#ffb320',ink,1.25)
     contour(-6.3,-2.6,[[-5.3,-6,-2.6,-7,-.6,-7.7]],null,'#fff8b1',1.2)
   }
   dot(0,0,4.8,'#3fffe5',ink,1.6);dot(0,0,2.5,ink)
   arc(0,0,3.5,3.8,5.25,'#ebffff',1.45)
   c.restore()
 }
 function heldGun(weapon,t,charge,flash,burst){
   let slide=0
   c.save();c.lineJoin=c.lineCap='round'
   if(weapon===1)tideBarrel()
   else if(weapon===2)pierceBarrel()
   else if(weapon===3)sonicBarrel()
   else if(weapon===4)slide=scatterBarrel(burst)
   else if(weapon===5)pressureBarrel(t,charge,flash)
   else if(weapon===6)returnBlade(t)
   else rivetBarrel()
   c.restore()
   return slide
 }
 function diver(x,y,angle,t,moving,weapon,inv,dash,shield=0,deflect=0,charge=0,flash=0,burst){
   shadow(x,y,20,16)
   c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
   if(shield>0){
     // 三片水盾随身旋转，挡住伤害时边缘亮白。收盾时不使用受击闪烁。
     const flash=deflect/.105,r=25+3*flash
     c.save();c.globalAlpha*=Math.min(1,shield/.075)
     dot(0,0,r,'rgba(42,234,250,.2)','#a3fff8',1.4)
     for(let i=0;i<3;i++){
       const a=tau*i/3-shield*7
       arc(0,0,r,a,a+1.63,'#078ca9',5)
       arc(0,0,r,a,a+1.63,flash?'#ffffff':'#57ffea',3.2)
       arc(0,0,r+1,a+.16,a+.81,'#f3ffff',1.5)
       dot(r*Math.cos(a),r*Math.sin(a),2.1,'#defffb')
     }
     if(flash)dot(0,0,r+9*(1-flash),null,'rgba(199,255,255,'+flash+')',2)
     c.restore()
   }else if(inv)c.globalAlpha*=.82+.18*Math.cos(22*t)
   for(const i of [-1,1]){
     const a=18+i*(moving?Math.sin(17*t)*4:Math.sin(4*t))
     line(i*5,4,i*7,a,'#061f32',7);line(i*5,4,i*7,a,'#106080',4)
     line(i*6,a-1,i*8,a+4,'#dd7913',8);line(i*6,a-1,i*8,a+3,'#ffce32',6);line(i*6,a,i*6,a+3,'#fff6b5',1)
     if(dash)line(i*7,a+7,i*9,a+28,'#b2fff2',3)
   }
   line(0,3,0,8,'#043143',25);line(0,3,0,8,'#176581',21)
   const slide=heldGun(weapon,t,charge,flash,burst)
   for(let i of [-1,1]){
     line(i*12,2,i*13,-6,'#032030',10);line(i*12,2,i*13,-6,'#ec841d',7)
     // 双手托枪，前手扣住护木，后手抵住机匣，不让枪体看起来长在头盔上。
     const x=i*(weapon===4||weapon===5?8.6:7.8),y=i<0?-20.6+slide:-16.8
     line(i*13,-6,x,y,'#103546',8);line(i*13,-6,x,y,'#feb52d',5)
     dot(x,y,3.6,'#193a59',ink,1.4)
     arc(x,y,2.2,3.8,5.3,'#6cb6da',1.35)
   }
   for(let i of [-1,1])dot(i*12,-4,4,'#ffe173','#5c431d')
   ball(0,-5,13.3,'#ffbe21','#be4b05')
   line(-8,-12,8,-12,'#523210',7.5);line(-7,-12,7,-12,'#053b52',5);line(-5,-13,2,-13,'#8be3fa',1.7)
   dot(0,-4,5.3,'#e68b11','#8b5410',1.1);dot(0,-4,4.1,'#ffb41d','#ffe874',1);line(-3,-5,3,-5,'#835024',1)
   for(let i of [-1,1])dot(i*10,-5,1.4,'#ffe795','#583414')
   line(-5,9,5,9,'#05263a',18);line(-5,9,5,9,'#ba460d',15);rect(-10,2,20,13,'#ff7c1c');rect(-10,2,20,2,'#ffc45c')
   rect(-6.5,5,13,8,'#fff6dd');line(-6,5.6,0,9.5,'#e95b18',1.5);line(0,9.5,6,5.6,'#e95b18',1.5)
   c.restore()
 }
 // 邮局的双桨打捞艇。船头朝下，绞盘出口在 (0,56)，警灯在夹紧邮包后转绿。
 function recoverySub(t,thrust,locked,look=0){
   const gold='#ffc338',milk='#fff8cd',blue='#123b58',glass='#03243f',ice='#c8fcff'
   function grad(y,h,...colors){
     const g=c.createLinearGradient(0,y,0,y+h)
     colors.forEach((q,i)=>g.addColorStop(i/(colors.length-1),q))
     return g
   }
   function bolt(x,y){
     dot(x,y,2.6,gold,'#7e4312',1)
     dot(x-.7,y-.7,1,milk)
   }
   // 螺旋桨反转时，艇身下游才有白色尾流。护罩、叶轮和传动轴分开绘制。
   for(const i of [-1,1]){
     c.save();c.translate(i*66,-1)
     line(-i*9,-14,-i*27,-14,ink,18);line(-i*9,-14,-i*27,-14,'#679098',12)
     plate([-11,-22,-17,-51,9,-44,12,-22],'#f44728',ink,3)
     const tail=16+65*thrust
     const jet=grad(10,tail,'rgba(123,255,241,.72)','rgba(81,201,244,0)')
     plate([-9,9,-18,10+tail,18,10+tail,9,9],jet)
     for(let j=0;j<12;j++){
       const u=(j*.618+t*(2.1+.12*(j%4))+.16*i+1)%1
       const x=Math.sin(3.7*j+t*6)*(9+7*u),y=12+u*tail
       c.save();c.globalAlpha*=1-u
       dot(x,y,1+j%3,'#a9fffb')
       c.restore()
     }
     line(0,-21,0,10,ink,34)
     line(0,-21,0,10,grad(-37,65,'#ffe170','#ff7c16','#c52712'),28)
     line(-9,-18,-9,7,'#ffed8d',2.4)
     line(-13,10,13,10,ink,10);line(-13,9,13,9,'#76b9c7',5)
     dot(0,-12,19,'#97d7d9',ink,3)
     dot(0,-12,14,'#05283b','#18647e',2.5)
     c.translate(0,-12);c.rotate(t*i*22)
     for(let k=0;k<4;k++){
       c.rotate(tau/4)
       c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(-7,-11,0,-13)
       c.quadraticCurveTo(9,-13,0,-1);c.fillStyle='#77e5e7';c.fill()
     }
     dot(0,0,5,gold,ink,2)
     c.restore()
   }
   // 搪瓷艇体与防撞橡胶圈。
   line(0,-15,0,9,ink,112)
   line(0,-17,0,7,grad(-68,124,'#fff5a2','#ffbf19','#ff9d09','#e15509','#ad2c19'),105)
   arc(0,-16,48,3.37,5.46,milk,3.3)
   arc(0,4,50,.21,2.92,'#ae3414',3.5)
   arc(0,6,38,.35,2.78,'#ffcf35',2.5)
   for(const i of [-1,1]){
     // 船尾警示灯和前探灯。
     const x=i*36,y=-48,k=locked?'#63ffe4':'#ff3922',pulse=.5+.5*Math.cos(t*24+i*1.58)
     dot(x,y,10,blue,ink,2.5);dot(x,y,7,k,'#ffc363',1.5)
     c.save();c.translate(x,y);c.globalAlpha*=.34+.66*pulse
     halo(18+16*pulse,k);dot(0,0,4,milk);c.restore()
     for(const v of [-13,-7,-1])line(i*41,v,i*46,v-1,'#9e4114',2.5)
     dot(i*36,32,11.3,'#7c9eb1',ink,2.7)
     dot(i*36,32,8,gold,'#704216',1.6)
     c.save();c.translate(i*36,32);halo(20,'#ffda6b');dot(0,0,5.5,milk);c.restore()
   }
   // 邮局的封蜡信标识。白信封和红色封蜡在小屏上也能看清。
   c.save();c.translate(0,-33)
   for(const i of [-1,1]){
     line(i*17,-4,i*31,-4,'#934318',5);line(i*17,-4,i*31,-4,milk,2.5)
     line(i*18,3,i*28,3,'#934318',5);line(i*18,3,i*28,3,milk,2.5)
   }
   plate([-22,-14,22,-14,22,14,-22,14],'#ffe0a5','#66271d',3)
   for(const i of [-1,1])line(i*20,12,0,-2,'#dd8339',1.5)
   plate([-21,-13,21,-13,0,4],'#fffce3','#bf4a1b',2)
   dot(0,3,5.5,'#dc1926','#892122',1.6);arc(0,3,3,3.5,5.2,'#ff9687',1.4)
   c.restore()
   // 驾驶舱内露出调度员的耳机和麦克风。
   const rim=grad(-15,53,ice,'#56889e','#274662')
   line(-13,12,13,12,ink,57);line(-13,12,13,12,rim,51)
   for(const i of [-1,1])for(const j of [-1,1])bolt(i*29,12+16*j)
   line(-13,12,13,12,ink,40);line(-13,12,13,12,grad(-6,35,'#10718b',glass,'#081833'),36)
   arc(0,10,16,3.32,6.09,'#5fcfd1',2)
   for(const i of [-1,1]){
     line(i*16,10,i*16,16,ink,9);line(i*16,10,i*16,16,'#fda630',5)
     const x=i*6+look*2.1
     if(t>=1.105&&t<1.255){
       line(x+i*2,11,x-i*1.3,13,'#85ffea',2.1)
       line(x+i*2,15,x-i*1.3,13,'#85ffea',2.1)
     }else if(locked&&t<1.66)arc(i*6,15,3.4,3.35,6.12,'#92fff9',2.6)
     else if(Math.abs(t-.81)<.036)line(x-2,14,x+2,14,'#7bffec',2.3)
     else{
       line(x,11,x,15,'#84ffed',4.3)
       if(!locked)line(x+i*3,7,x-i*1.6,5,'#95fffd',1.9)
     }
   }
   line(15,16,10,22,'#a8e3e8',2.2);line(10,22,6,22,'#a8e3e8',2.2);dot(6,22,2.6,gold,ink,1)
   if(t<1.255)arc(0,22,3.2,3.84,5.58,'#84ffed',1.6)
   else arc(0,17,4,.58,2.55,'#84ffed',1.5)
   arc(-13,12,16,3.53,4.82,ice,2.6);line(-8,-4,0,-4,ice,2)
   line(-12,53,12,53,ink,18);line(-12,52,12,52,'#669eae',11)
   line(-10,51,10,51,ink,6)
   const roll=(t<=.63?0:t<1.03?1-(t-.63)*7.5:t<1.22?0:t<1.67?(t-1.22)*8.9:0)
   for(let j=-8;j<=8;j+=8){
     const x=j+3*Math.sin(roll*tau)
     line(x-1,49,x+1,53,gold,2.3)
   }
 }
 // 冲撞时抬高并张开双钳。重甲型号用钢盔、铆接护爪与青色缓冲板区分。
 function crab(x,y,a,t,state,elite,hp,frozen,flash){
   shadow(x,y,20,12);c.save();c.translate(x,y);c.rotate(a+Math.PI/2)
   c.lineJoin=c.lineCap='round'
   if(elite)c.scale(1.14,1.14)
   if(frozen)t=0
   const rush=state==='rush',rest=state==='rest'
   const red=frozen?'#62ecf7':flash?hot:'#ff5a25',shade=frozen?'#0c73ad':flash?'#ffbd8a':'#a12331'
   const gold=frozen?'#cffdff':'#ffb53f'
   const carapace=enamel(-12,23,flash?hot:gold,red,shade)
   const steel=enamel(-14,10,hot,'#9cdfff','#395d93')
   const pincer=enamel(-8,14,flash?hot:gold,red,shade)
   for(const s of [-1,1]){
     c.save();c.scale(s,1)
     // 弯折的机械足，脚尖随着髋部齿轮交替收拢。
     for(let j=2;j>=0;j--){
       const step=Math.sin((rush?23:13)*t+j*2+s)
       const dx=16-j*.55,dy=j*5.5-1+step*1.45
       line(7,dy+1,dx,dy-2,ink,6.1)
       line(9,dy,dx,dy-2,red,3.4)
       contour(dx-2,dy-1,[[dx,dy-6,dx+3,dy-1],[dx+6-step,dy+3,dx+4-step,dy+6],
         [dx+1,dy+1]],elite?'#8dcbe1':shade,ink,1.35)
       line(dx+1,dy-1,dx+2,dy+.4,flash?hot:gold,1.25)
       dot(dx,dy-1,1.85,gold,ink,.9)
     }
     const f=Math.sin(t*5+s),lift=rush?-14:rest?-7:-9+f*.85
     line(9,-2,16,lift,ink,7)
     line(9,-2,16,lift,elite?'#84b8d9':'#e24f1c',3.2)
     c.translate(16.2,lift);c.rotate(.13+.09*f+(rush?-.26:0))
     c.save();c.rotate(rush?-.52:-.1-.07*f)
     contour(-1,4,[[-8,2,-8,-5,-4,-8],[-4,-5,-1,-4],[-2,-3],[1,-2]],red,ink,1.55)
     line(-5,-3,-4.4,-.8,gold,1)
     c.restore()
     contour(-4,3,[[-4,-2,-1,-2],[0,-4],[1,-4],[2,-7,-.8,-9.3],
       [6.3,-8,8,-2,6.2,2.6],[4,7,-2,7,-4,3]],pincer,ink,1.75)
     contour(2.5,-6,[[5,-4,4,-2]],null,hot,1.4)
     dot(2,-1,.78,hot)
     if(elite){
       contour(-4.5,.8,[[0,3,6.3,-.9],[6.3,3.5,3,5.4],[-3,6,-4.5,3]],'#5984aa',ink,1.15)
       line(-3,2,4,1.3,'#c2fcff',1.1)
     }
     dot(.5,3,1.3,gold,ink,.8)
     c.restore()
   }
   contour(-12.6,-2,[[-12,-10,-8,-12,0,-12],[8,-12,12,-10,12.6,-2],
     [13.5,7,9,13,0,13],[-9,13,-13.5,7,-12.6,-2]],carapace,ink,1.9)
   for(const s of [-1,1]){
     c.save();c.scale(s,1)
     contour(6,-1,[[10,3,9,8],[7,11,3,11],[6,6,6,-1]],shade)
     line(8.5,0,10.4,4.8,gold,1.2)
     dot(10,1,.75,hot)
     c.restore()
   }
   // 亮着的双灯眼在冷却时缩成横线；重甲蟹保留厚护额和蓝色胸灯。
   line(-5.5,-3.7,5.5,-3.7,ink,10.5)
   line(-5,-4.7,5,-4.7,'#1a4059',6.7)
   for(const s of [-1,1]){
     const px=s*4.6
     if(rest)line(px-1.7,-3.6,px+1.7,-3.6,gold,1.9)
     else{
       dot(px,-3.6,3.1,rush?'#ff6425':'#fc9336',ink,.8)
       dot(px,-3.85,2.25,rush?hot:'#ffdc55')
       dot(px-.6,-4.45,1,hot)
       if(rush)line(s*.4,-4.9,s*8,-7.9,ink,2.3)
     }
   }
   if(elite){
     contour(-12,-6,[[-11,-11,-7,-14],[-1,-15,7,-14],[11,-11,12,-6],[1,-8.2],[0,-7],[-1,-8.2]],steel,ink,1.65)
     plate([-3,-13.6,3,-13.6,0,-9],'#155371',ink,.9)
     for(const s of [-1,1])dot(s*7.2,-10.9,1,hot,ink,.7)
     contour(-11,.7,[[0,3,11,.7],[11,9,6,11],[0,14,-6,11],[-11,9,-11,.7]],enamel(1,11,'#ddffff','#719dbb','#293c61'),ink,1.65)
     line(-5,6.5,5,6.5,ink,7.7);line(-5,6.5,5,6.5,'#1fe4fc',5)
     line(-4.5,5.8,4.5,5.8,'#dfffff',1.55)
     for(const s of [-1,1])line(s*2.7,4.5,s*3.6,8.5,'#1086ac',.7)
   }else{
     contour(-7.8,-8.2,[[-4,-11,1,-10.5]],null,hot,1.45)
     dot(4,-10,.8,hot)
     plate([-5,2,0,3.8,5,2,3,6,0,7,-3,6],gold,ink,1)
     for(const j of [-1,0,1])line(2.2*j,8.6,2.2*j,10.3,ink,1.25)
   }
   if(frozen)dot(0,0,21,'rgba(118,247,255,.32)','#c7fff7',1.6)
   c.restore()
   if(hp<1){line(x-12,y-24,x+12,y-24,'#052436',4);line(x-12,y-24,x-12+24*hp,y-24,'#ff875c',2.4)}
 }
 function bottle(x,y,t){
   const bob=Math.sin(t*3+x),navy='#041b34',white='#f7ffff'
   shadow(x,y+7,10,5)
   c.save();c.translate(x,y+bob*2);c.rotate(.23);c.lineCap=c.lineJoin='round'
   const r=30+bob*2,z=c.createRadialGradient(0,0,3,0,0,r)
   z.addColorStop(0,'#50ffec');z.addColorStop(1,'rgba(59,245,244,0)');dot(0,0,r,z)
   // 瓶肩和瓶身用一条连续外轮廓，十字在小尺寸下保持醒目。
   contour(-9.1,11.5,[[-9.1,-.2],[-9.1,-12.5,9.1,-12.5,9.1,-.2],[9.1,11.5],[8.7,16,-8.7,16,-9.1,11.5]],'#04647c',navy,1.7)
   contour(-8.2,10.8,[[-8.2,.1],[-8.2,-6.7,-3,-8.5,1.5,-8.3],[5.1,-6.6,5.25,-1.9],[5.25,6.2],[5.1,14.8,-3.6,13.1],[-7.4,12.4,-8.2,10.8]],'#00b3bc')
   contour(-8.2,9.6,[[-8.2,.1],[-8.2,-7.1,-2.9,-10.4,2.95,-7.7],[-6,-7.8,-6.7,1],[-6.8,11.9],[-8.2,11]],'#30f4e0')
   contour(-6.4,-1.2,[[-5.7,-5.4,-3.1,-6.2]],null,'#c6ffff',1.6)
   dot(-2.6,-4.6,.75,'#85fffa')
   line(-5.45,3.1,4.55,3.1,white,3.55);line(-.45,-1.96,-.45,8.16,white,3.55)
   // 防撞底座
   contour(-9.2,10.75,[[-5.4,13.35,5.4,13.35,9.2,10.75],[9.9,16.9,4.4,17.3],[0,18,-4.4,17.3],[-9.9,16.9,-9.2,10.75]],'#496791',navy,1.65)
   contour(-7.65,12.65,[[-1.6,14.6,7.8,12.6]],null,'#95bde4',1)
   line(-7,13.1,-4.7,13.68,white,1.15)
   for(const dx of [-4.7,4.7])line(dx,15,dx,16.9,'#173757',1.63)
   // 黄铜阀门、侧装压力表
   line(0,-12.3,8.7,-12.3,navy,4.3);line(0,-12.6,8,-12.6,'#688aab',1.8)
   line(0,-16.3,0,-10.4,navy,4.6);line(-.25,-16.3,-.25,-10.4,'#80a0c5',2)
   line(-2.15,-9.25,2.15,-9.25,navy,4.2);line(-2.1,-9.25,2.1,-9.25,'#ffbc19',2.35)
   line(-1.6,-10,-1.6,-8.7,'#fffa99',1.17)
   line(-3.65,-17,3.65,-17,navy,5.1);line(-3.65,-17,3.65,-17,'#ffb815',3.5)
   line(-3.8,-17.7,3.9,-17.7,'#ffe347',1.6);line(-3.8,-17.8,-2.1,-17.8,white,1.1)
   dot(8.45,-12.65,4.28,'#ffc42f',navy,1.5);dot(8.45,-12.65,3,'#fff7d8',navy,.8)
   line(8.45,-12.3,10,-14.1,'#f13825',1.16);dot(8.45,-12.3,.88,navy)
   for(const [bx,by,br] of [[-9.9,-10.5,2.25],[-11.4,-6.15,1.28]]){
     const dy=by+.88*Math.sin(t*3+bx)
     dot(bx,dy,br,'#43dbe6',navy,.88);dot(bx-br*.32,dy-br*.37,br*.33,white)
   }
   c.restore()
 }
 return {diver,suspendedDiver,recoverySub,crab,bottle,bubble,gun,cache,portrait,enemy,venom,venomHit,enemyRound,enemyImpact}
}
module.exports=createSprites
