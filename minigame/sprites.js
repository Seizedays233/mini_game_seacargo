'use strict'
const {muzzle:gunTip,windTime}=require('./armed')
const deepArt=require('./deep-art')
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
 function gun(x,y,i){
   const k=tint[i];c.save();c.translate(x,y);c.rotate(-.23)
   if(i===0){
     plate([-11,0,-4,1,-6,10,-12,10],'#d47c32',ink);plate([-15,-5,-11,-7,6,-7,8,-4,8,3,-14,3],k,ink)
     rect(7,-4,9,5,'#cae6e7');rect(13,-5,2,7,'#80b7c8');line(-10,-5,4,-5,'#fff2b0',1.6);for(let j=-9;j<2;j+=4)line(j,-2,j,0,'#704020',1.8)
   }else if(i===1){
     plate([-17,-4,-11,-4,-7,-2,-7,1,-16,5,-17,5],'#8adbbf',ink);plate([-6,1,-2,1,-4,8,-9,8],'#a6cbd2',ink);plate([0,1,5,1,7,9,2,9],'#4cd8b0',ink)
     rect(6,-3,10,2.5,'#c6e9ee');rect(14,-4,4,4,k);plate([-9,-3,-6,-6,4,-6,8,-4,10,-4,10,1,-9,2],k,ink)
     rect(-6,-7,6,2,'#afded9');rect(-4,-4,4,2,'#fff');for(let j=2;j<=6;j+=2)rect(j,-3,1.3,2.7,'#09605d')
   }else if(i===2){
     line(2,0,17,0,'#a4e9ff',2.6);rect(14,-2,4,4,'#c6f3ff');plate([-17,-3,-9,-3,-6,-1,-4,-2,8,-2,6,2,-3,2,-7,9,-10,9,-8,2,-13,3,-17,6],k,ink)
     rect(-4,-5,4,3,'#72aad7');line(-9,-6,3,-6,'#96dbfa',3);rect(-10,-8,2.3,4.5,'#56a9ec');rect(1,-8.5,4,5,'#e5fcff')
   }else if(i===4){
     plate([-17,-4,-5,-4,-2,0,-8,9,-12,8,-10,3,-17,5],k,ink)
     for(const j of [-1,1]){
       line(1,0,16,j*3,'#c9e7ea',3.2);rect(13,j*3-2,4,4,k);line(16,j*3-1.7,16,j*3+1.7,ink,1.1)
     }
     plate([-8,-5,4,-5,7,-2,5,4,-8,4],k,ink)
     for(let j=-5;j<4;j+=3)line(j,-3,j,2,'#79322a',1.4)
     line(-6,-4,3,-4,'#ffeaaa',1.1)
   }else if(i===5){
     plate([-15,-5,4,-5,9,0,4,4,-5,4,-8,9,-13,9,-11,3,-15,3],'#367797',ink)
     for(const j of [-1,1])line(1,j*3,16,j*3,k,2.5)
     for(let j=2;j<14;j+=4)line(j,-4.3,j,4.3,'#d6ffff',1.6)
     dot(-6,-1,6,k,ink);dot(-6,-1,4,'#137496');dot(-6,-1,2.5,'#faffff')
     dot(17,0,1.8,'#e1ffff')
   }else if(i===6){
     plate([-16,-4,-5,-5,6,0,-5,5,-13,9,-12,4,-16,4],'#eba13b',ink)
     line(-14,-2,-3,-2,'#fff0aa',1.6)
     dot(6,0,9,ink,k,2);dot(6,0,5,null,'#7cfff1',1.5)
     for(let j=0;j<3;j++){const a=j*tau/3;arc(6,0,8,a,a+1,'#fffada',2.5)}
   }else{
     plate([-13,0,-7,1,-8,8,-14,8],'#b586da',ink);plate([-16,-4,-9,-5,-3,-4,3,-8,3,7,-3,3,-16,3],k,ink)
     for(let j=-10;j<-4;j+=4)line(j,-3,j,2,'#7747aa',2.4)
     line(2,-7,2,6,'#fbe5ff',2.3);for(let j=0;j<3;j++)arc(2,0,5+j*4.1,-.58,.58,k,2)
   }
   c.restore()
 }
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
 // 触腕随每一发摆动，背上的六颗亮珠逐发熄灭，冷却时收起喷口。
 function squid(e,t){
   const active=e.state==='burst',rest=e.state==='rest'
   const left=rest?0:active?e.rounds:6,flash=e.flash>.028
   const f=e.freeze>0?0:Math.sin(t*7+e.x*.1),tip=active?15:rest?10:12+f
   c.rotate((e.angle==null?Math.PI/2:e.angle)-Math.PI/2)
   for(let j=-1;j<=1;j+=2){
     const dx=j*(active?10:14+f*2)
     c.beginPath();c.moveTo(j*7,4);c.quadraticCurveTo(j*5,19+f,dx,tip)
     c.strokeStyle=ink;c.lineWidth=6;c.stroke()
     c.strokeStyle='#9691ff';c.lineWidth=3;c.stroke()
     dot(dx,tip,1.8,'#a8faff')
   }
   line(0,5,0,tip,ink,10);line(0,5,0,tip,'#5955ba',7)
   line(-3,tip,3,tip,ink,5);line(-2.5,tip,2.5,tip,active?'#ffb347':'#95d7ff',2.4)
   if(active)dot(0,tip+1,4,'#fff7b8','#ff802d',1.5)
   const wing=16+f
   plate([0,-19,wing,-5,11,-2,11,5,6,9,-6,9,-11,5,-11,-2,-wing,-5],flash?'#fff':'#7970ef',ink,2)
   plate([0,-17,9,-6,8,6,-8,6,-9,-6],flash?'#fff':rest?'#4d508e':'#49359d')
   line(-11,-5,-1,-15,'#9ceaff',2.1);line(-1,-15,8,-7,'#b7aaff',1.4)
   line(-6,3,6,3,ink,9)
   for(let j=-1;j<=1;j+=2){
     dot(j*5,3,3.2,'#edffff');dot(j*4.5,4,1.8,active?'#ee4c1a':'#172154')
   }
   for(let i=0;i<6;i++){
     const x=(i%3-1)*(i<3?4.3:5.2),y=(i<3?-11:-6)+(i%3===1?-1:1)
     dot(x,y,1.88,i<left?'#ff8a24':'#28325d',i<left?'#ffdc79':'#737bbe',.85)
     if(i<left)dot(x-.3,y-.3,active?1.25:.7,'#fffbd4')
   }
 }
 function enemyBody(e,t){
   const {x,y,type}=e
   if(type>=5)return trench.enemy(e,t)
   // 所有种类的血条都留在装枪后画，避免与枪口重叠。
   if(type<2)return crab(x,y,e.angle,t,e.state,type===1,1,e.freeze>0,e.flash>.028)
   c.save();shadow(x,y,18,10);c.translate(x,y);const flash=e.flash>.028
   if(type===4)squid(e,t)
   else if(type===2){
     // 喷出毒刺的同一帧伞盖收缩，随后回弹。持枪水母沿用枪口火光。
     if(e.gun==null&&e.fireFlash>0){
       const recoil=e.fireFlash/.16
       c.translate(-Math.cos(e.angle)*4*recoil,-Math.sin(e.angle)*4*recoil)
       c.scale(1+.2*recoil,1-.26*recoil)
     }
     for(let j=-2;j<=2;j++){
       const u=j*5,f=Math.sin(t*6+j)*4
       line(u,0,u+f,11,'#e38bff',3);line(u+f,11,u-f,18-Math.abs(j)*2,'#ffb5f0',2)
     }
     c.scale(1,1+.1*Math.sin(t*5));ball(0,-3,15,flash?'#fff':'#fa75d1','#7c2e85')
     line(-10,1,10,1,ink,7);dot(-4,0,2,'#ffe477');dot(4,0,2,'#ffe477');arc(0,-4,11,3.8,4.8,'#ffe0f2',2.3)
   }else{
     c.rotate(e.angle+Math.PI/2)
     line(0,6,Math.sin(t*8)*6,23,'#ffd457',3)
     const h=e.state==='rush'?6+Math.sin(t*24)*3:Math.sin(t*12)*5
     plate([0,-16,23,4+h,10,7,0,14,-10,7,-23,4+h],flash?'#fff':'#ffbc37',ink,2)
     for(let j of [-1,1]){line(j*7,2,j*15,3+h,'#bd5225',3);dot(j*4,-4,3,ink);dot(j*4,-5,1,'#fff')}
   }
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
 function enemy(e,t){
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
   if(e.hp<e.max){line(x-12,bar,x+12,bar,e.type<2?'#052436':ink,4);line(x-12,bar,x-12+24*e.hp/e.max,bar,'#ff875c',2)}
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
 function diver(x,y,angle,t,moving,weapon,inv,dash,shield=0,deflect=0){
   const k=['#ffa51d','#41efcf','#69cafa','#c585ff'][weapon]||tint[weapon]
   shadow(x,y,20,16);c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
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
   line(6,-10,3,-26,'#022231',10);line(6,-10,3,-26,'#7895ab',7)
   rect(1,-31,6,7,'#073e55');rect(1,-31,6,2,k);line(2,-16,2,-25,k,5)
   for(let i=0;i<3;i++)line(3,-19-i*3,6,-19-i*3,'#222c41',1)
   if(weapon===1){rect(-1,-34,8,14,k);for(let i=0;i<3;i++)line(3,-22-i*3,6,-22-i*3,'#087065',1.15)}
   if(weapon===2){line(3,-20,3,-37,ink,5.5);line(3,-21,3,-36,k,2.8);rect(0,-38,6,4,'#d1f6ff');line(8,-20,8,-27,k,4)}
   if(weapon===3){plate([-1,-18,-1,-23,-5,-30,11,-30,7,-23,7,-18],k,ink,1.3);line(-3,-30,9,-30,'#f1d5ff',2)}
   if(weapon===4)for(const j of [-1,1]){line(3,-19,3+5*j,-32,ink,7);line(3,-19,3+5*j,-32,k,4);rect(1+5*j,-34,4,2,hot)}
   if(weapon===5){for(let j=0;j<4;j++)line(-1,-23-j*3,7,-23-j*3,k,2);dot(3,-20,4,hot,ink);dot(3,-20,3,k)}
   if(weapon===6){dot(3,-26,8,ink,k,2.6);dot(3,-26,4,null,'#78fff0',1.4);arc(3,-26,8,t*6,t*6+1.6,hot,2.6)}
   for(let i of [-1,1]){
     line(i*12,2,i*13,-6,'#032030',10);line(i*12,2,i*13,-6,'#ec841d',7)
     line(i*13,-6,i*7+2,-15,'#103546',8);line(i*13,-6,i*7+2,-15,'#feb52d',5)
     dot(i*7+2,-15,3.6,'#18475e','#041d32')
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
 function crab(x,y,a,t,state,elite,hp,frozen,flash){
   shadow(x,y,20,12);c.save();c.translate(x,y);c.rotate(a+Math.PI/2)
   if(elite)c.scale(1.14,1.14)
   const red=frozen?'#45d3d9':flash?'#fffdf3':'#ed4c25',shell=frozen?'#11749c':flash?'#ffe3a6':'#902d1d',rushing=state==='rush'
   for(let i of [-1,1]){
     for(let j=0;j<3;j++){
       const cy=7*j-4,py=cy+(frozen?1:Math.sin(13*t+j*2+i)*2)
       line(i*6,cy,i*15,py,'#0b2734',5);line(i*14,py,i*18,py+5,'#092236',3.5)
       line(i*10,cy,i*15,py,red,3.2);dot(i*15,py,1.4,'#ffc198')
     }
     const z=rushing?-17:-10
     line(9*i,-4,16*i,z,'#0b2232',6);ball(16*i,z,6,red,shell)
     line(16*i,z-1,14*i,z-6,'#092634',2.6)
   }
   ball(0,0,12,red,shell)
   for(let i of [-1,1])line(6*i,-4,9*i,6,'#782821',1.4)
   line(-5,-5,5,-5,'#2c1820',10);line(-5,-5,5,-5,'#062c38',7)
   for(let i of [-1,1])dot(i*4.5,-5,2.1,rushing?'#fff8eb':'#ffcb51','#dd5723')
   if(elite){plate([-12,-6,-8,-14,7,-14,12,-6,7,-8,0,-10,-8,-8],'#a6cce0',ink,1.5);line(-6,7,6,7,'#03283d',10);line(-6,7,6,7,'#4bedff',7);line(-4,5,4,5,'#edffff',1.4)}
   if(frozen)dot(0,0,21,'rgba(118,247,255,.32)','#c7fff7',1.6)
   c.restore()
   if(hp<1){line(x-12,y-24,x+12,y-24,'#052436',4);line(x-12,y-24,x-12+24*hp,y-24,'#ff875c',2.4)}
 }
 function bottle(x,y,t){
   shadow(x,y,12,7);c.save();c.translate(x,y+Math.sin(t*3+x)*2);c.rotate(.23)
   const z=c.createRadialGradient(0,0,2,0,0,28);z.addColorStop(0,'#50ffec');z.addColorStop(1,'rgba(59,245,244,0)');dot(0,0,28,z)
   line(-4,-15,4,-15,'#ffe389',3.5);rect(-3,-14,6,6,'#2e5e72')
   line(0,-5,0,7,'#95fff7',19);line(0,-5,0,7,'#065071',16);line(-1,-4,-1,6,'#03aeba',13)
   line(-5,-4,-5,7,'#5cfffa',1.8);line(-4,1,4,1,'#fff',2.7);line(0,-3,0,5,'#fff',2.7);c.restore()
 }
 return {diver,crab,bottle,bubble,gun,cache,portrait,enemy,venom,venomHit,enemyRound,enemyImpact}
}
module.exports=createSprites
