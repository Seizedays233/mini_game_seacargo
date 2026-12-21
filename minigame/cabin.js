'use strict'
// 同一站换向后保留颜色、编号和设施。局部 -y 为本段航道，+y 为另一侧的水闸。
const colors=['#9bdae9','#75f7ce','#ffc182','#ffda53','#9fc6ff','#fff0ad']
module.exports=function createCabin(c){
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
   // 已经过的水道指示灯熄灭，箭头仍指向当前站。
   for(let y=127;y<340;y+=82)for(let j=0;j<2;j++){
     const v=y+9*j,d=start?1:-1,k=start?'#97c6ba':aqua
     line(-10,v+d*7,0,v,k,3);line(10,v+d*7,0,v,k,3)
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
   }else if(id===3){
     c.save();c.rotate(Math.PI/2)
     line(-27,0,-19,0,steel,4);line(-28,-5,-28,5,'#bccaca',3)
     line(-4,-10,-4,-16,steel,3);line(-4,-16,0,-16,cream,3)
     line(-14,13,14,13,steel,3)
     panel(-23,-11,50,22,11,'#ffbd22',ink,2)
     line(-13,-7,4,-7,'#fff8a2',2)
     line(-12,7,6,7,'#ce5a1f',3)
     dot(11,-1,8,'#096384',ink,2);dot(9,-3,2.8,'#8efffa')
     dot(-8,0,4,'#2a8dbd',ink);dot(25,2,2,cream)
     c.restore()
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
 return function draw(x,y,angle,start,t,inside,id=0){
   c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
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
   if(id===0||id===2||id===3)for(let j=0;j<2;j++){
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
     if(id!==2&&id!==3){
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
   c.restore()
 }
}
module.exports.colors=colors
