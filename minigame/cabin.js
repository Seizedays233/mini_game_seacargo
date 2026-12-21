'use strict'
// 气闸、氧气固定架与深潜设备。装备全部画在壁龛中，不会生成任何场内道具。
module.exports=function createCabin(c){
 const ink='#041c31',steel='#6391a2',aqua='#82ffe0',cream='#ffe49e'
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
 return function draw(x,y,angle,start,t,inside){
   c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
   panel(-123,-103,246,215,27,'#071f30',ink,4)
   panel(-118,-99,236,201,24,'#31586b','#a3c5c0',3)
   panel(-110,-92,220,184,19,'#102f47','#041e31',3)
   panel(-66,-100,132,190,13,'#387379','#689ba1',2)
   for(let i=-2;i<=2;i++)for(let j=-2;j<=1;j++){
     const x=j*31,y=i*32-17
     panel(x+1,y+1,30,31,3,(i+j)%2?'#306673':'#396f75','#214f60',1)
     line(x+4,y+3,x+28,y+3,'#62908d',1);dot(x+5,y+26,1,'#1b4050')
   }
   const lamp=inside?aqua:'#68e6bb'
   dot(0,0,48,'#1f5360','#0d3447',4);dot(0,0,44,'#14505b',lamp,1.8);dot(0,0,36,'#216469','#508983',2)
   for(let i=0;i<12;i++){const a=i*Math.PI/6;dot(40*Math.cos(a),40*Math.sin(a),1.6,i%3?'#7caeb1':cream)}
   panel(-6,-21,12,42,2,'#65c4af');panel(-21,-6,42,12,2,'#65c4af')
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     panel(65,-86,42,172,10,'#163449','#598491',2)
     for(let j=0;j<4;j++){
       const u=-62+j*40
       panel(108,u-12,9,24,3,'#1a4559',ink);line(113,u-6,113,u+6,j%2?lamp:cream,2.5)
     }
     for(let i=0;i<7;i++){const x=5+15*i;panel(x-4,94,9,3,1,i%2?cream:'#173746')}
     for(let i=-1;i<2;i++)dot(100,i*78,1.7,'#c6d8cb')
     panel(54,-104,49,22,6,'#224457',ink,2)
     for(let j=0;j<4;j++)line(61+j*10,-88,66+j*10,-98,j%2?'#ffbd4d':'#9a6526',4)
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
   for(let j=0;j<2;j++){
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
   c.beginPath();c.arc(86,3,16,0,Math.PI*1.81);c.strokeStyle='#112534';c.lineWidth=7;c.stroke();c.strokeStyle='#738a8d';c.lineWidth=3;c.stroke()
   panel(70,-27,32,19,8,'#f5aa38',ink,2)
   for(const x of [78,94]){
     panel(x-6,-24,12,12,4,'#275672',ink);line(x-4,-20,x,-22,'#c5ffff',2)
   }
   gauge(86,15)
   for(const x of [-44,44]){panel(x-14,70,28,17,5,ink,steel);for(let j=-1;j<=1;j++)line(x+j*7,75,x+j*7,82,j===0?lamp:'#589391',3)}
   panel(-24,71,48,14,4,ink,steel)
   for(let i=0;i<7;i++)panel(-20+i*6,75,4,6,1,inside||i<=3?lamp:'#387a81')
   c.restore()
 }
}