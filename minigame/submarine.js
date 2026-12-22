'use strict'
// 本地坐标原点是登艇口，艇首朝右。航向、进出港和潜水员的运动由场景控制。
module.exports=function createSubmarine(c,art){
 const tau=Math.PI*2,ink='#041d32',cream='#fff6b0',mint='#76ffe0',ice='#e0fffe'
 const {sin,cos}=Math
 function paint(f,k,w=1.5){
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 }
 function line(x,y,u,v,k,w=1.5){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,w)
 }
 function plate(p,f,k,w){
   c.beginPath();c.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
   c.closePath();paint(f,k,w)
 }
 function dot(x,y,r,f,k,w){
   c.beginPath();c.arc(x,y,r,0,tau);paint(f,k,w)
 }
 function arc(x,y,r,a,b,k,w){
   c.beginPath();c.arc(x,y,r,a,b);paint(null,k,w)
 }
 function grad(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v)
   colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
   return g
 }
 function glow(x,y,r,col){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,col);g.addColorStop(1,'rgba(0,55,77,0)')
   dot(x,y,r,g)
 }
 function bolts(x,y,r,n){
   for(let i=0;i<n;i++){
     const a=tau*(i+.5)/n,u=x+r*cos(a),v=y+r*sin(a)
     dot(u,v,1.7,ink);dot(u-.25,v-.45,.95,ice)
   }
 }
 function wake(t,speed){
   if(speed<.01)return
   c.save()
   const alpha=c.globalAlpha*speed
   c.globalAlpha=alpha
   plate([-135,-8,-300,-36,-300,38,-135,10],grad(-135,0,-282,0,'rgba(106,254,244,.5)','rgba(29,214,240,0)'))
   for(let i=0;i<28;i++){
     const u=(i*.618+t*(.97+.13*(i%4)))%1
     const x=-142-152*u*(1.6-.6*u),y=sin(i*73+u*5)*(10+17*u)-37*u*u,r=1.2+(i%5)*.7
     c.globalAlpha=alpha*(1-u)
     if(i%3===0)line(x,y,x+14-9*u,y+1,mint,1.3)
     else{
       dot(x,y,r,'rgba(80,224,244,.27)','#a7f8ff',1)
       dot(x-r*.28,y-r*.37,.3*r,ice)
     }
   }
   c.restore()
 }
 function tail(t,speed){
   wake(t,speed)
   for(const s of [-1,1]){
     c.save();c.scale(1,s)
     plate([-116,5,-129,48,-112,48,-71,20,-74,5],grad(-127,46,-93,7,'#fc691b','#ffd23f','#d65e14'),ink,3)
     line(-121,42,-111,42,cream,2)
     line(-117,32,-113,17,'#a53e12',3)
     c.restore()
   }
   line(-145,0,-91,0,ink,19);line(-142,0,-91,0,grad(0,-7,0,7,'#c4f5fb','#5e8397','#173b52'),12)
   for(let i=0;i<3;i++){
     const a=t*12+i*tau/3,v=cos(a),u=sin(a)
     c.beginPath();c.moveTo(-141,0)
     c.quadraticCurveTo(-145+6*u,26*v,-137+7*u,29*v)
     c.quadraticCurveTo(-128+4*u,26*v,-135,0)
     paint(v>0?'#73a8b4':'#c4ebf1',ink,2.1)
   }
   dot(-139,0,7,'#ea7619',ink,2.5);dot(-140,-1,4,'#ffdb5e')
   line(-126,-10,-126,10,ink,8);line(-126,-9,-126,8,'#62829a',4)
 }
 function tower(t){
   for(const [color,w] of [[ink,17],['#63829a',11],['#acd7dc',5]]){
     c.beginPath();c.moveTo(-17,-57);c.lineTo(-17,-77)
     c.quadraticCurveTo(-17,-83,-10,-83);c.lineTo(3,-83);paint(null,color,w)
   }
   line(2,-90,2,-76,ink,8);line(5,-88,5,-78,mint,3)
   plate([-59,-33,-46,-63,-40,-67,-7,-67,3,-63,21,-39],grad(0,-67,0,-43,cream,'#ffb517','#ca551a'),ink,3)
   line(-38,-61,-8,-61,cream,2)
   line(-37,-55,-7,-55,ink,5);line(-34,-56,-23,-56,'#4ad6d8',1.6)
   for(let x=-19;x<-5;x+=5)line(x,-57,x,-53,'#ffb32c',1.6)
   const pulse=.5+.5*sin(t*8)
   line(-42,-66,-42,-71,ink,14);dot(-42,-72,6,'#ed4828',ink,2)
   glow(-42,-72,11+12*pulse,'rgba(255,109,48,'+(.5+.5*pulse)+')')
   dot(-42,-73,2+2*pulse,cream)
 }
 function hull(){
   for(const x of [-55,43]){
     line(x,37,x+8,61,ink,12);line(x,37,x+8,61,'#598096',6)
   }
   line(-68,62,74,62,ink,11);line(-68,61,74,61,'#91b8bd',5)
   line(-64,60,68,60,ice,1.3)
   c.beginPath();c.moveTo(-117,-10)
   c.quadraticCurveTo(-93,-46,-14,-48);c.lineTo(70,-48)
   c.bezierCurveTo(101,-48,135,-31,135,3)
   c.bezierCurveTo(135,34,110,49,69,49);c.lineTo(-14,49)
   c.quadraticCurveTo(-96,46,-117,10);c.closePath()
   paint(grad(0,-48,0,49,'#fff49b','#ffce36','#ffb014','#f58213','#b33d18'),ink,3.6)
   // 烤漆高光与水线下的红色护板。
   c.beginPath();c.moveTo(-99,-21);c.quadraticCurveTo(-67,-44,0,-43);c.lineTo(78,-43)
   c.quadraticCurveTo(105,-42,119,-24);paint(null,cream,3)
   c.beginPath();c.moveTo(-106,10);c.quadraticCurveTo(-63,31,-5,29)
   c.lineTo(102,29);c.quadraticCurveTo(117,29,127,18)
   c.quadraticCurveTo(114,44,68,45);c.lineTo(-10,45)
   c.quadraticCurveTo(-80,43,-106,10);paint('#c24a18')
   for(let i=0;i<5;i++)line(-101+i*4,-7-i*1.5,-104+i*4,4-i*.4,'#873e18',2.4)
   for(let i=0;i<6;i++)dot(43+i*11,39-i*i*.15,1.6,'#f8ab34')
   line(-107,7,-85,16,ink,8);line(-107,7,-85,16,'#f97e24',4)
   // 封蜡色邮袋标记。
   c.save();c.translate(-63,0);c.rotate(-.09)
   plate([-19,-14,18,-14,18,13,-19,13],'#d75019','#8d3614',2)
   plate([-15,-10,14,-10,14,9,-15,9],'#fff9d8')
   line(-15,-9,0,2,'#db5624',2.4);line(0,2,14,-9,'#db5624',2.4)
   c.restore()
 }
 function windowGlass(aboard){
   dot(81,-3,36,grad(81,-39,81,33,'#effeea','#799ca6','#29536c'),ink,3)
   bolts(81,-3,32.5,12)
   dot(81,-3,29,grad(81,-32,81,26,'#42e8fc','#0c88b0','#075177','#062a44'),ink,2)
   c.save();c.beginPath();c.arc(81,-3,27.5,0,tau);c.clip()
   if(aboard)art.portrait(81,-2,21,'diver')
   plate([51,-16,72,-36,89,-36,51,5],'rgba(204,255,255,.44)')
   plate([52,11,92,-34,99,-34,55,16],'rgba(204,255,255,.19)')
   line(62,12,102,19,'#052d47',8)
   arc(81,-3,26.7,3.43,4.8,'#d9ffff',2.8)
   arc(81,-3,26.7,5,5.22,ice,2)
   c.restore()
   dot(131,7,11,'#384a57',ink,2.5);dot(134,7,8,'#ffe75b',ink,1.5)
   glow(137,7,35,'rgba(255,238,125,.86)');dot(136,7,5,'#fffddc')
 }
 function hatch(t,open){
   const light=open>.98?mint:open<.02?'#ff7846':sin(t*18)>0?cream:'#ffac3c'
   dot(0,1,43,'#a74e17',ink,2.5)
   dot(0,0,41,grad(0,-41,0,41,'#d4e6e0','#7294a4','#203e53'),ink,1.5)
   bolts(0,0,38,12)
   dot(0,0,34,grad(0,-32,0,32,'#04172a','#06324b','#116e7e'),ink,2.5)
   dot(0,0,28,null,'#176579',2)
   for(let j=0;j<8;j++)arc(0,0,25,j*tau/8-.12,j*tau/8+.12,'#5bd8cd',2)
   line(-9,0,9,0,mint,6);line(0,-9,0,9,mint,6)
   // 两片门扇沿轨道退到外壳下，不拉伸门上的加强筋和锁扣。
   c.save();c.beginPath();c.arc(0,0,33,0,tau);c.clip()
   for(const side of [-1,1]){
     c.save();c.scale(side,1);c.translate(36*open,0)
     plate([0,-35,35,-35,35,35,0,35],grad(0,-35,0,35,'#95c9cd','#416781','#213e58'),ink,2)
     plate([7,-23,28,-23,28,23,7,23],'#1a4056','#9eb3b3',1.3)
     for(let j=0;j<4;j++)line(12,-17+j*10,20,-11+j*10,'#ffb527',5)
     line(2,-32,2,32,'#8ba6b3',2.5)
     for(const y of [-23,23])line(9,y,20,y,ink,4)
     c.restore()
   }
   c.restore()
   // 锁盘先松脱再退让；合拢时按反向过程扣紧。
   if(open<.24){
     const q=1-open/.24
     c.save();c.rotate(q*Math.PI/2);c.scale(q,q)
     dot(0,0,14,'#eb9119',ink,3);dot(0,0,10,ink,'#ffe681',1.8)
     for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(0,3,0,10,'#ffe681',2.5)}
     dot(0,0,4,'#e8a638',ink,1.5);c.restore()
   }
   for(let j=0;j<4;j++)arc(0,0,38,tau*j/4-.16,tau*j/4+.16,light,3)
 }
 return function submarine(t,open,speed,aboard){
   c.save();c.lineCap='round';c.lineJoin='round'
   plate([131,0,292,-44,292,81,131,14],grad(131,0,292,0,'rgba(255,247,168,.51)','rgba(255,248,178,0)'))
   tail(t,speed);tower(t);hull();windowGlass(aboard);hatch(t,open)
   c.restore()
 }
}
