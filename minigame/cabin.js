'use strict'
// 同一站换向后保留颜色、编号和设施。局部 -y 为本段航道，+y 为另一侧的水闸。
const createDeepDock=require('./deep-dock')
const kiln=require('./kiln-art')
const colors=['#9bdae9','#75f7ce','#ffc182','#ffda53','#9fc6ff','#fff0ad',...createDeepDock.colors,...kiln.colors]
module.exports=function createCabin(c,makeCanvas){
 const dock=createDeepDock(c)
 // 港区与库区的墙板、补氧台和货架只在进出舱时变色。动态门板和茶街摇灯保留实时绘制。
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
 function gauge(x,y){
   dot(x,y,11,'#1b3948',ink,3);dot(x,y,8,'#ecf4cd','#91b2b3',2)
   for(let i=-3;i<=3;i++)line(x+5*Math.sin(i*.6),y-5*Math.cos(i*.6),x+7*Math.sin(i*.6),y-7*Math.cos(i*.6),i===3?'#f75338':'#3e6473',1.1)
   line(x,y,x+4,y-4,'#b8371d',2);dot(x,y,1.6,ink)
 }
 // 后方的水道只延伸到雾中，不参与地图、探索或碰撞。按所属航段还原地面和边轨。
 function channel(id,start){
   const i=start?id-1:id,coral=i===2,dock=i===3,tile=dock?34:i===0?50:52
   const floor=['#226d72','#236074','#1a7977','#315466','#265579'][i]
   const edge=['#ffe196','#ffc667','#95cdab','#ff9557','#55ede2'][i]
   const r=tile*2
   rect(-r-14,76,r*2+28,308,ink)
   rect(-r,76,r*2,308,floor)
   for(let y=110;y<348;y+=tile){
     for(let j=-2;j<2;j++){
       const x=j*tile
       if(coral){
         dot(x+17,y+20,9+Math.sin(y+j)*7,'rgba(87,186,152,.27)')
         for(let n=0;n<4;n++)dot(x+24+16*Math.sin(j+y+n*7),y+19+13*Math.cos(y+n),2,'#78bda4')
       }else{
         rect(x,y,tile-2,tile-2,j%2?'rgba(110,216,210,.13)':'rgba(1,48,70,.19)')
         rect(x,y,tile-2,1,'#75a7a1');rect(x,y+tile-2,tile,2,'#10394d')
         dot(x+5,y+6,1.6,'#99baab')
         if(dock&&j%2||i===1&&j===0){
           if(!dock)dot(x+25,y+25,14,'#102f44','#76a4a3')
           for(let n=-2;n<=2;n++)line(x+tile/2-8,y+tile/2+n*4,x+tile/2+8,y+tile/2+n*4,dock?'#133448':'#498193',2.4)
         }
       }
     }
   }
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     rect(r,84,8,300,dock?'#8a4930':'#265466');rect(r,84,2,300,edge)
     for(let y=122;y<345;y+=52){
       if(coral){
         for(let j=-2;j<=2;j++){
           const x=r-33+7*Math.sin(j*2+y),v=y+j*7
           line(r-4,y,x,v,'#e38062',4);line(x+10,v,x+4,v+5,'#e38062',3);dot(x,v,2,cream)
         }
         dot(r-4,y,5,'#417975',edge)
       }else{
         rect(r-14,y,6,32,ink);rect(r-12,y+2,2.5,26,edge)
         if(i===0)panel(r-1,y-7,12,14,3,'#9a5835',ink)
         if(dock)for(let j=0;j<4;j++)line(r-7,y+j*7,r-2,y+5+j*7,edge,2)
       }
     }
     c.restore()
   }
   const mist=c.createLinearGradient(0,104,0,384)
   mist.addColorStop(0,start?'rgba(4,19,39,.50)':'rgba(4,25,42,.12)')
   mist.addColorStop(.48,start?'rgba(4,19,39,.83)':'rgba(4,25,42,.54)')
   mist.addColorStop(1,ink)
   rect(-r-14,104,r*2+28,590,mist)
 }
 function gate(angle,start,t){
   if(!start){
     rect(-46,70,92,42,'#155065')
     for(const side of [-1,1]){
       panel(side*47-6,73,12,40,4,ink,steel)
       rect(side*47-2,78,4,29,aqua)
       for(let j=0;j<2;j++)line(0,90+9*j,side*10,83+9*j,aqua,3.3)
     }
     return
   }
   panel(-72,75,144,33,7,'#293847',ink,3)
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     panel(2,79,63,24,4,'#793c34','#e58355')
     rect(5,83,55,16,'#302432')
     for(let j=0;j<5;j++)line(12+j*10,85,6+j*10,96,'#ff9d44',5)
     panel(58,74,16,35,4,'#365369',ink)
     panel(63,80,6,22,2,Math.sin(t*4)>0?'#ff8b6b':'#fc584d')
     c.restore()
   }
   c.save();c.translate(0,91);c.rotate(-angle-Math.PI/2)
   dot(0,0,17,ink);dot(0,0,14,'#a6322b','#ff997f',2)
   panel(-4,-8,8,12,4,null,'#fff3ca',2.5)
   panel(-7,-2,14,10,2,'#fff3ca');dot(0,2,1.7,'#963625');rect(-1,3,2,3,'#963625')
   c.restore()
 }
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
 // 潜艇停靠在水中，泊位只在水道这一面留出栈桥，不向对面延伸。
 function berth(start,t){
   const rail=start?'#fca05e':'#95d6bd',rim=start?'#3d6377':'#31636b'
   panel(-108,-97,216,198,31,'#072335',ink,4)
   panel(-104,-93,208,190,28,rim,rail,2)
   const pool=c.createRadialGradient(0,0,8,0,0,99)
   pool.addColorStop(0,'#155466');pool.addColorStop(1,'#06283f')
   panel(-87,-75,174,152,16,pool,ink,3)
   for(const r of [45,55,67])dot(0,0,r,null,'rgba(136,230,220,.16)',1.5)
   // 远端止挡梁与橡胶缓冲块。
   panel(-71,78,142,18,5,'#26455a',ink,2)
   panel(-57,81,114,12,2,'#112938')
   for(let j=-5;j<=5;j++)line(10*j-2,90,10*j+2,84,'#ffc352',4.2)
   // 近端导向栈桥与水道齐平，沿护栏依次亮灯。
   rect(-50,-103,100,50,'#244e5e')
   for(let j=0;j<5;j++){
     const v=-102+j*10
     rect(-49,v,98,8,'#366775');rect(-49,v,98,1.5,'#50848c')
     for(const x of [-41,41])dot(x,v+4,1.4,'#153248')
   }
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     panel(47,-106,14,58,4,'#294459',ink,2)
     for(let j=0;j<4;j++){
       const on=Math.cos(t*5+(start?1:-1)*j*1.28)>.14
       panel(51,-101+j*13,6,9,2,on?aqua:'#47858a')
     }
     // 系缆柱和轮胎护舷。
     for(const y of [-78,81]){
       dot(85,y,11,'#183342',ink,2)
       dot(85,y,8,steel,ink,1.4)
       dot(85,y,5,'#233646')
       line(82,y-4,88,y-4,'#c4e0d9',1.7)
       dot(70,y,4,colors[3],ink,1.5)
     }
     panel(88,-58,13,116,5,'#1e3c51',ink,1.5)
     for(const y of [-46,0,46]){
       panel(79,y-15,24,30,9,'#102432',ink,2)
       for(let i=-1;i<=1;i++)line(84,y+i*7,98,y+i*7,'#3f5361',3.5)
       line(81,y-6,81,y+6,'#556875',1)
     }
     for(const y of [-23,23])panel(92,y-5,5,10,2,aqua)
     c.restore()
   }
 }
 // 靠泊设施始终在壁龛内，避免和实际可拾取的补给混淆。
 function fixture(id,t){
   if(id===1){
     dot(0,0,15,'#e46230',ink,2)
     for(let i=0;i<4;i++){
       const a=i*Math.PI/2
       line(9*Math.cos(a),9*Math.sin(a),13*Math.cos(a),13*Math.sin(a),'#fff6cd',5)
     }
     dot(0,0,7,'#144155',ink)
   }else if(id===2){
     for(let i=-1;i<=1;i++){
       panel(-16,i*20-9,32,18,3,'#93512b','#ffd197')
       rect(-10,i*20-6,20,12,'#fff1bf')
       for(const j of [-1,1])line(j*10,i*20-6,0,i*20+1,'#c56338',1.6)
     }
   }else if(id===4){
     for(let j=-2;j<=2;j++)panel(-6,10*j-6,12,12,4,null,'#78a0bf',3)
     panel(-17,-12,34,24,3,'#283249','#e9883d')
     for(let j=0;j<3;j++)line(j*9-6,-7,j*9-12,7,'#ffb343',5)
   }else if(id===5){
     panel(-13,-21,26,42,9,'#d78c28',ink,3)
     panel(-9,-16,18,31,7,'#fff9b6')
     for(let j=-1;j<2;j++)line(-10,j*11,10,j*11,'#ecac50',2)
     dot(0,0,6+2*Math.sin(4*t),'#fff')
   }
 }
 return function draw(x,y,angle,start,t,inside,id=0,open=1){
   c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
   if(id>=6){
     const q=Math.max(0,Math.min(1,open))
     if(id>=12)cargoDock(id-12,start,t,inside)
     else dock.cabin(id-6,start,t,inside,q)
     hatch(q,t,angle)
     c.restore();return
   }
   if(id===3){berth(start,t);c.restore();return}
   const tint=colors[id]
   if(id>0&&id<5)channel(id,start)
   panel(-123,-103,246,215,27,'#071f30',ink,4)
   panel(-118,-99,236,201,24,'#31586b',tint,3)
   panel(-110,-92,220,184,19,'#102f47','#041e31',3)
   panel(-66,-100,132,190,13,'#387379','#689ba1',2)
   for(let i=-2;i<=2;i++)for(let j=-2;j<=1;j++){
     const x=j*31,y=i*32-17
     panel(x+1,y+1,30,31,3,(i+j)%2?'#306673':'#396f75','#214f60',1)
     line(x+4,y+3,x+28,y+3,'#62908d',1);dot(x+5,y+26,1,'#1b4050')
   }
   const lamp=inside?aqua:'#68e6bb'
   dot(0,0,48,'#1f5360','#0d3447',4);dot(0,0,44,'#14505b',lamp,1.8);dot(0,0,36,'#216469','#508983',2)
   for(let i=0;i<12;i++){const a=i*Math.PI/6;dot(40*Math.cos(a),40*Math.sin(a),1.6,i%3?'#7caeb1':tint)}
   panel(-6,-21,12,42,2,'#65c4af');panel(-21,-6,42,12,2,'#65c4af')
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     panel(65,-86,42,172,10,'#163449','#598491',2)
     for(let j=0;j<4;j++){
       const u=-62+j*40
       panel(108,u-12,9,24,3,'#1a4559',ink);line(113,u-6,113,u+6,tint,3)
     }
     for(let i=0;i<7;i++){const x=5+15*i;panel(x-4,94,9,3,1,i%2?cream:'#173746')}
     for(let i=-1;i<2;i++)dot(100,i*78,1.7,'#c6d8cb')
     panel(54,-104,49,22,6,'#224457',ink,2)
     for(let j=0;j<4;j++)line(61+j*10,-88,66+j*10,-98,tint,4)
     panel(49,-107,12,47,5,'#176260',ink,2);panel(51,-103,7,36,3,lamp)
     dot(55,-59,4.7,'#ecfff1','#37726e',2)
     c.restore()
   }
   for(let j=0;j<2;j++){
     const x=-96+j*18
     panel(x-3,-58,6,11,2,'#e4a343',ink)
     line(x-5,-58,x+5,-58,'#f16732',3)
     panel(x-7,-50,14,56,7,j?'#7bdce6':'#42a0c5',ink,2)
     panel(x-4,-45,3,40,1,'#d9fdff')
     for(const y of [-39,-7])panel(x-7,y,14,5,1,'#335d71')
     dot(x,-27,3.1,cream)
   }
   for(const y of [-18,6])panel(-105,y,39,5,2,steel,ink)
   gauge(-87,-71)
   if(id===0||id===2)for(let j=0;j<2;j++){
     const x=-94+j*16
     panel(x-5,22,10,20,4,'#173e52','#efbc50',2)
     c.beginPath();c.moveTo(x-4,35);c.lineTo(x-7,67);c.lineTo(x+7,67);c.lineTo(x+4,35);c.closePath()
     c.fillStyle='#ef933d';c.fill();line(x,39,x,63,cream,2)
   }
   for(const y of [-57,52]){
     dot(86,y,16,ink,'#729dae',2)
     dot(86,y,12,'#1d87a2','#b4dae0',1.7)
     dot(83,y-4,4,'#72f1e1');dot(91,y+3,2,'#b0ffff')
   }
   if(id){
     c.save();c.translate(86,0);fixture(id,t);c.restore()
     if(id!==2){
       c.save();c.translate(-86,45);fixture(id,t);c.restore()
     }
   }else{
     c.beginPath();c.arc(86,3,16,0,Math.PI*1.81);c.strokeStyle='#112534';c.lineWidth=7;c.stroke();c.strokeStyle='#738a8d';c.lineWidth=3;c.stroke()
     panel(70,-27,32,19,8,'#f5aa38',ink,2)
     for(const x of [78,94]){
       panel(x-6,-24,12,12,4,'#275672',ink);line(x-4,-20,x,-22,'#c5ffff',2)
     }
     gauge(86,15)
   }
   if(id>0&&id<5)gate(angle,start,t)
   else{
     for(const x of [-44,44]){panel(x-14,70,28,17,5,ink,steel);for(let j=-1;j<=1;j++)line(x+j*7,75,x+j*7,82,j===0?lamp:'#589391',3)}
     panel(-24,71,48,14,4,ink,steel)
     for(let i=0;i<7;i++)panel(-20+i*6,75,4,6,1,inside||i<=3?lamp:'#387a81')
   }
   hatch(Math.max(0,Math.min(1,open)),t,angle)
   c.restore()
 }
}
module.exports.colors=colors
