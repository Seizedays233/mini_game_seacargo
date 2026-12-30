'use strict'
// 珊瑚窄峡的双窗小潜艇。前舷窗同时是登艇口，局部原点与泊位的角色坐标重合。
module.exports=function createSubmarine(c){
 const tau=Math.PI*2,ink='#071934',cream='#fff8b5',mint='#76ffe0',ice='#e0fffe'
 function paint(f,k,w=1.5){
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 }
 function line(x,y,u,v,k,w=1.5){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,w)
 }
 function shape(x,y,parts,f,k,w){
   c.beginPath();c.moveTo(x,y)
   for(const a of parts){
     if(a.length===2)c.lineTo(...a)
     else if(a.length===4)c.quadraticCurveTo(...a)
     else c.bezierCurveTo(...a)
   }
   if(f)c.closePath()
   paint(f,k,w)
 }
 function dot(x,y,r,f,k,w){
   c.beginPath();c.arc(x,y,r,0,tau);paint(f,k,w)
 }
 function oval(x,y,a,b,f,k,w){
   c.save();c.translate(x,y);c.scale(a/b,1);dot(0,0,b,f,k,w);c.restore()
 }
 function arc(x,y,r,a,b,k,w){
   c.beginPath();c.arc(x,y,r,a,b);paint(null,k,w)
 }
 function grad(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v)
   colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
   return g
 }
 function wake(t,speed){
   if(speed<.01)return
   c.save()
   const alpha=c.globalAlpha*speed
   c.globalAlpha=alpha
   shape(-133,-5,[[-208,-13,-358,-67],[-358,22],[-196,8,-133,5]],grad(-133,0,-326,0,'rgba(117,246,255,.58)','rgba(29,214,240,0)'))
   for(let i=0;i<40;i++){
     const u=(i*.618+t*(.92+.08*(i%4)))%1
     const x=-135-184*u*(1.5-.5*u),y=Math.sin(i*73+u*5)*(8+19*u)-33*u*u,r=1.4+(i%5)*.67
     c.globalAlpha=alpha*(1-u*u)
     if(i%4===0)line(x,y,x+12-8*u,y+1,mint,1.45)
     else{
       dot(x,y,r,'rgba(112,228,250,.45)','#a7f8ff',1)
       dot(x-r*.28,y-r*.37,.37*r,ice)
     }
   }
   c.restore()
 }
 function tail(t,speed){
   wake(t,speed)
   for(const s of [-1,1]){
     c.save();c.scale(1,s)
     shape(-127,2,[[-134,-40,-129,-48,-107,-47],[-99,-46,-88,-13],[-94,0]],
       grad(-130,-40,-104,-22,cream,'#ffcd13','#df7309'),ink,4)
     line(-126,-36,-125,-17,'#fff487',3)
     c.restore()
   }
   line(-133,0,-92,0,ink,25);line(-132,0,-91,0,grad(0,-11,0,9,cream,'#ffc632','#a05112'),17)
   for(let i=0;i<3;i++){
     const a=t*(6+13*speed)+i*tau/3,v=Math.cos(a),u=Math.sin(a)
     shape(-137,0,[[-148+6*u,25*v,-144+7*u,31*v],[-129+4*u,32*v,-132,0]],
       v>0?'#dd8318':'#fff093',ink,2.5)
   }
   line(-147,0,-131,0,ink,15);line(-147,0,-131,0,grad(0,-5,0,5,'#dbeefa','#81b7d6','#314764'),9)
 }
 function tower(){
   const bend=[[-7,-95],[-7,-111,9,-111],[39,-111]]
   for(const [color,w] of [[ink,20],['#d97a03',12],['#ffcf0f',9]])shape(-7,-64,bend,null,color,w)
   shape(-10,-91,[[-10,-114,9,-114],[30,-114]],null,cream,3)
   oval(39,-111,9.5,13,grad(0,-124,0,-98,cream,'#ffcd16','#ed800b'),ink,4)
   oval(42,-111,3.3,7,'#0d3f67');dot(42,-114,1.8,ice)
   line(-26,-42,20,-42,ink,55);line(-26,-42,20,-42,grad(0,-66,0,-23,cream,'#fab020','#ae460e'),46)
   for(const x of [-30,23])line(x,-65,x,-50,ink,9)
   line(-44,-70,37,-70,ink,14);line(-44,-70,37,-70,'#ffce21',7)
   line(-41,-72,32,-72,cream,2)
 }
 function hull(){
   shape(-63,33,[[-58,53],[-53,61,-36,61],[52,61],[60,61,73,46],[66,32]],
     grad(0,43,0,62,'#102751','#4285a5'),ink,4)
   line(37,47,42,58,ink,3)
   shape(-110,0,[[-110,-30,-87,-50,-56,-50],[53,-50],[115,-50,116,49,53,49],[-56,49],[-87,49,-110,31,-110,0]],
     grad(0,-50,0,49,'#ffec6e','#ffcf09','#ffde12','#ffba0f','#df730a'),ink,4.5)
   shape(-106,1,[[-94,22,-80,29,-48,29],[64,29],[79,29,94,16],[84,39,66,47,50,47],[-56,47],[-85,47,-105,33,-106,1]],
     'rgba(172,78,12,.31)')
   shape(-97,-23,[[-85,-41,-71,-43,-54,-43],[52,-43]],null,cream,5)
   line(-44,-42,-29,-42,'#fffceb',5);line(-16,-42,7,-42,'#fffceb',5)
   for(const x of [-72,-35,-23,10,22,35]){
     dot(x,34,1.9,'#a15217');dot(x,33.2,1,'#ffe479')
   }
   shape(67,-48,[[121,-46,125,45,67,48],[52,48],[32,45,32,-44,53,-49]],
     grad(43,-49,56,48,cream,'#ffca07','#ffdd23','#e27800'),ink,4)
   shape(52,-41,[[80,-44,92,-34,101,-19]],null,cream,4)
 }
 function headlamp(){
   const beam=grad(95,0,423,0,'rgba(255,252,163,.92)','rgba(255,243,132,.46)','rgba(255,228,145,0)')
   shape(109,-15,[[433,-68],[433,125],[109,15]],beam)
   shape(109,-10,[[433,-25],[433,83],[109,10]],beam)
   oval(87,0,28,35,grad(0,-35,0,35,cream,'#ffc509','#e26e00'),ink,4.5)
   oval(95,0,23,28,'#dc7100',ink,3.3)
   oval(100,0,20,24,'#ffdf23')
   const g=c.createRadialGradient(105,0,4,105,0,57)
   g.addColorStop(0,'#ffffee');g.addColorStop(.39,'rgba(255,243,80,.6)');g.addColorStop(1,'rgba(255,192,87,0)')
   dot(105,0,57,g)
   oval(104,0,15,19,'#ffffdc')
   arc(85,-1,26,3.5,4.22,cream,3.2)
 }
 function port(x,open){
   c.save();c.translate(x,0)
   dot(0,1,25.5,'#9e560c',ink,3.5)
   dot(0,0,24,grad(0,-24,0,24,'#fffcdc','#a0cde4','#30679d'),ink,2)
   dot(0,0,19.6,grad(0,-20,0,20,'#0b2e55','#116285'),ink,2.5)
   if(open>0){
     arc(0,0,16,0,tau,'#219db4',1.7)
     line(-7,0,7,0,mint,4);line(0,-7,0,7,mint,4)
     for(let j=0;j<4;j++)arc(0,0,22,tau*j/4-.52,tau*j/4+.52,mint,3)
   }
   // 玻璃舱门向上滑入艇壳，露出的入口始终对齐玩家出入舱的位置。
   if(open<1){
     c.save();c.beginPath();c.arc(0,0,19,0,tau);c.clip()
     c.translate(0,-41*open)
     c.fillStyle=grad(0,-20,0,20,'#3275bc','#58b3fb','#a3f3ff');c.fillRect(-20,-20,40,40)
     shape(-20,2,[[2,-20],[13,-20],[-20,13]],'rgba(214,255,255,.42)')
     line(-17,17,19,-19,'rgba(225,255,255,.16)',3)
     arc(0,0,15.5,3.45,4.45,ice,3.3)
     dot(3,-15,1.7,ice)
     if(open>0)line(-21,20,21,20,ink,2.5)
     c.restore()
   }
   c.restore()
 }
 return function submarine(t,open,speed){
   c.save();c.lineCap='round';c.lineJoin='round'
   tail(t,speed);tower();hull();port(-58,0);port(0,open);headlamp()
   c.restore()
 }
}
