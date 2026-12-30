'use strict'
// 同一站换向后保留颜色、编号和设施。局部 -y 为本段航道，+y 为另一侧的水闸。
const createDeepDock=require('./deep-dock')
const kiln=require('./kiln-art')
const createKilnDock=require('./kiln-dock')
const colors=['#9bdae9','#75f7ce','#ffc182','#ffda53','#9fc6ff','#fff0ad',...createDeepDock.colors,...kiln.colors]
module.exports=function createCabin(c,makeCanvas,coast){
 const dock=createDeepDock(c),kilnDock=createKilnDock(c,{dot,line,panel,light,brass})
 // 窑山贴图未到或解码失败时复用旧货站，墙板和货架只在进出舱时变色。
 let still,station=-1,lit,canCache=!!makeCanvas&&!!c.drawImage
 function cargoDock(id,start,t,inside){
   if(canCache){
     try{
       if(!still)still=makeCanvas(544,496)
       if(!still||still===c.canvas)throw Error('需要独立画布')
       if(still.width!==544)still.width=544
       if(still.height!==496)still.height=496
       if(station!==id||lit!==inside){
         const ctx=still.getContext('2d')
         ctx.setTransform(2,0,0,2,272,232)
         ctx.clearRect(-136,-116,272,248)
         kiln.cabin(ctx,id,start,t,inside,true)
         station=id;lit=inside
       }
       c.drawImage(still,-136,-116,272,248)
       if(id>=6)kiln.cabinLights(c,t)
       return
     }catch(_){still=null;canCache=false}
   }
   kiln.cabin(c,id,start,t,inside)
 }
 const ink='#041c31',steel='#6391a2',aqua='#82ffe0',cream='#ffe49e'
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function panel(x,y,w,h,r,k,s,l=1.5){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
   if(k){c.fillStyle=k;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}
 }
 function line(x,y,u,v,k,w=1.3){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function dot(x,y,r,k,s,l=1.5){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(k){c.fillStyle=k;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}}
 // 门板滑进两侧的密封槽，锁舌在门板相接后才咬合。
 function hatch(open,t,angle){
   const moving=open>0&&open<1,lock=Math.max(0,1-8*open)
   const light=moving?(Math.sin(20*t)>0?'#ffbd44':cream):open?aqua:'#ff674a'
   c.save();c.translate(0,-92)
   const plate=c.createLinearGradient(0,-12,0,12)
   plate.addColorStop(0,'#b6d0d0');plate.addColorStop(.27,'#698797')
   plate.addColorStop(.74,'#315064');plate.addColorStop(1,'#1e3549')
   // 开门时露出与地板齐平的门槛。
   rect(-51,-13,102,29,'#276366')
   for(const y of [-11,12])line(-51,y,51,y,'#518787',1.7)
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     if(open<1){
       c.save();c.beginPath();c.rect(-1,-16,53,33);c.clip()
       c.translate(open*52,0)
       panel(0,-12,57,25,3,plate,ink,2)
       line(3,-9,52,-9,'#b4d2d1',1)
       panel(9,-6,45,13,2,'#18232e',ink,1)
       for(let j=0;j<4;j++)line(13+j*11,4,18+j*11,-3,'#ffbf43',4.6)
       panel(0,-14,9,29,2,'#405867',ink,2)
       for(const y of [-10,11])dot(4.5,y,1.5,'#a5bdc8')
       panel(1,-6,6,13,2,'#152736',ink,1)
       if(lock>0){
         panel(0,-5,6*lock,11,lock,'#e38c24',ink,1)
         line(0,-2,4*lock,-2,cream,1.4)
       }
       c.restore()
     }
     panel(50,-17,17,38,4,'#47667b',ink,2)
     panel(53,-10,11,22,3,ink,steel,1)
     panel(56,-7,5,16,2,light)
     for(const y of [-13,17])dot(58.5,y,1.5,'#a1c8ce',ink,1)
     if(moving){
       const pulse=Math.sin(Math.PI*open)
       // 舱口朝向随航道改变，水泡始终向水面浮起。
       c.translate(48,-10);c.rotate(-side*(angle+Math.PI/2))
       for(let i=0;i<6;i++){
         const k=(t*1.8+i/6)%1
         const x=-k*(6+i*2)+Math.sin(9*k+i*3)*3
         dot(x,-29*k,(1+i%3)*pulse,'rgba(155,237,245,.24)','#bcfffb',pulse)
       }
     }
     c.restore()
   }
   c.restore()
 }
 // 舱身正反两端共用一个水池，侧壁保持正立。舱口单独旋转，岸上的灯塔和气瓶不会倒挂。
 function shell(id,angle){
   const atlas=coast?.stations
   const upright=Math.abs(Math.sin(angle))>.5?0:Math.PI/2
   c.save();c.rotate(upright-angle-Math.PI/2)
   if(atlas){
     // 只展宽中间的净水区，使闸门、灯柱和潜水员通过的范围一致。
     const z=atlas.width/3,u=id%3*z,v=Math.floor(id/3)*z
     const h=276,sy=-h*.5-(id<3?4:2),a=Math.round(z*.425)
     c.drawImage(atlas,u,v,a,z,-135,sy,96,h)
     c.drawImage(atlas,u+a,v,z-2*a,z,-39.5,sy,79,h)
     c.drawImage(atlas,u+z-a,v,a,z,39,sy,96,h)
   }else{
     dot(0,0,88,'#074253',ink,5);dot(0,0,72,'#075965',cream,3)
     for(const d of [-1,1]){
       panel(94*d-29,-64,58,128,26,ink,steel,3)
       for(const y of [-33,33])dot(94*d,y,16,'#144967',colors[id],3)
     }
   }
   c.restore()
 }
 function light(x,y,r,color){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)')
   dot(x,y,r,g)
 }
 function brass(y,h){
   const g=c.createLinearGradient(0,y,0,y+h)
   g.addColorStop(0,'#ffefab');g.addColorStop(.18,'#ffcb47')
   g.addColorStop(.54,'#d17a16');g.addColorStop(.8,'#894018');g.addColorStop(1,'#fba52a')
   return g
 }
 // 水闸只在通过的一侧开合，远端返程锁永远面朝屏幕。
 function sluice(open,angle,t,back,locked,berth){
   const q=locked?0:open,moving=q>0&&q<1
   const glow=moving?'#ffcf50':q>0?aqua:'#ff6f46'
   c.save()
   if(back)c.rotate(Math.PI)
   c.translate(0,-89)
   const rim=brass(-17,34)
   const fade=c.createLinearGradient(0,-19,0,19)
   fade.addColorStop(0,'rgba(5,112,133,0)');fade.addColorStop(.51,'#075d6c');fade.addColorStop(.8,'#054d57');fade.addColorStop(1,'rgba(4,74,79,.62)')
   rect(-44,-19,88,38,fade)
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     if(q<1){
       // 两扇铜包边门板退入侧槽，开门时中间不留横梁。
       c.save();c.beginPath();c.rect(-1,-18,51,36);c.clip()
       c.translate(q*53,0)
       panel(-1,-11,57,22,4,'#112d47',ink,2)
       panel(1,-9,53,18,3,brass(-9,18))
       panel(3,-5.8,51,11.6,3,back?'#83382b':'#12576a',ink,1.5)
       for(let j=0;j<3;j++)line(15+j*12,-3,11+j*12,3,back?'#ffa344':'#55d9d3',3)
       panel(0,-12,7,24,2,rim,ink,1.4)
       dot(3.5,0,1.8,cream,ink,1)
       c.restore()
     }
     panel(41,-16,18,37,7,rim,ink,2)
     panel(45.5,-10,11,23,5,'#0c3447',ink,1.2)
     panel(48,-8,6,18,3,glow)
     line(50,-6,50,2,'#ffffdf',1.4)
     for(const y of [-13,16])dot(51,y,1.6,cream,'#6e4019')
     light(51,0,18,glow+'72')
     if(moving||berth){
       const pulse=moving?Math.sin(Math.PI*q):.55
       c.translate(45,-8);c.rotate(-d*(angle+Math.PI/2+(back?Math.PI:0)))
       for(let j=0;j<4;j++){
         const u=(t*1.3+j*.25)%1
         dot(3*Math.sin(7*u+j)+j-2,-30*u,(1+j%3)*pulse,'rgba(130,244,255,.22)','#bfffff',.75)
       }
     }
     c.restore()
   }
   if(locked){
     c.rotate(-angle-Math.PI*1.5)
     dot(0,0,13.5,'#e89832',ink,1.8);dot(0,0,11,'#a8362b','#ffdf8c',1)
     panel(-3.5,-7,7,10,3,null,'#fff5ce',2)
     panel(-6,-2,12,8,2,'#fff5ce');dot(0,1.5,1.4,'#8e3522')
   }
   c.restore()
 }
 function stationPool(id,start,t,angle,inside,open){
   const berth=id===3,through=id===1||id===2||id===4
   shell(id,angle)
   const beat=Math.sin(t*3)
   if(!berth){
     const tint=inside?'#adffdf':'#72ffda'
     light(0,0,56,'rgba(42,255,190,'+(.24+.05*beat)+')')
     dot(0,0,29,'rgba(1,45,68,.38)','rgba(151,255,227,.49)',1.35)
     for(const w of [13,9]){
       const col=w===13?'#084558':tint
       line(0,-13,0,13,col,w);line(-13,0,13,0,col,w)
     }
   }
   // 气泡脱离侧壁后在屏幕坐标中上浮。
   for(const d of [-1,1]){
     c.save();c.translate(56*d,0);c.rotate(-angle-Math.PI/2)
     for(let j=0;j<3;j++){
       const a=(t*.45+j/3+.1*d)%1
       c.globalAlpha=Math.sin(a*Math.PI)*.85
       dot(Math.sin(6*a+j)*4,-35*a,1.2+j*.6,'rgba(111,250,255,.2)','#c5ffff',.9)
     }
     c.restore()
   }
   if(through)sluice(1,angle,t,true,start,false)
   else{
     panel(-48,69,96,14,6,brass(69,14),ink,2)
     panel(-41,72,82,7,3,ink)
     for(let j=-3;j<=3;j++)panel(j*11-3,73.5,6,4,2,berth?cream:colors[id])
   }
   sluice(berth?1:open,angle,t,false,false,berth)
 }
 return function draw(x,y,angle,start,t,inside,id=0,open=1){
   const q=Math.max(0,Math.min(1,open))
   c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
   if(id<6)stationPool(id,start,t,angle,inside,q)
   else if(id<12&&coast?.trenchStations)dock.berth(coast.trenchStations,id-6,t,angle,inside,q)
   else if(id>=12&&coast?.kilnStations)kilnDock(coast.kilnStations,id-12,t,angle,inside,q,start)
   else{
     if(id>=12)cargoDock(id-12,start,t,inside)
     else dock.cabin(id-6,start,t,inside,q)
     hatch(q,t,angle)
   }
   c.restore()
 }
}
module.exports.colors=colors
