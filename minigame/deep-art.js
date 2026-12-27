'use strict'
const {rocks,clam,wireY,pullTime}=require('./deep-battle')
const createTrenchFX=require('./trench-fx')
// 图鉴、世界和首领战共用一套矢量造型，统一按世界尺寸绘制。
module.exports=function deepArt(c){
 const tau=2*Math.PI,ink='#031c32',white='#fffeed',gold='#ffc34d',aqua='#81fdf4',red='#ff6739'
 const clamp=v=>Math.max(0,Math.min(1,v))
 function paint(fill,edge,w=1.6){
   if(fill){c.fillStyle=fill;c.fill()}
   if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 }
 function dot(x,y,r,fill,edge,w){
   c.beginPath();c.arc(x,y,r,0,tau);paint(fill,edge,w)
 }
 function oval(x,y,u,v,fill,edge,w){
   c.save();c.translate(x,y);c.scale(1,v/u);dot(0,0,u,fill,edge,w);c.restore()
 }
 function line(x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,w)}
 function path(points,fill,k=ink,w=1.5){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.closePath();paint(fill,k,w)
 }
 function arc(x,y,r,from,to,k,w){
   c.beginPath();c.arc(x,y,r,from,to);paint(null,k,w)
 }
 function curve(x,y,u,v,l,h,k,w){
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,l,h);paint(null,k,w)
 }
 function shade(y,h,...colors){
   const g=c.createLinearGradient(0,y,0,y+h)
   colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g
 }
 function glow(x,y,r,k){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,k);g.addColorStop(1,'rgba(34,80,123,0)');dot(x,y,r,g)
 }
 function eye(x,y,r,k=gold){
   dot(x,y,r,k,ink,1.5);dot(x+.1*r,y,.61*r,ink);dot(x-.22*r,y-.29*r,.23*r,white)
 }
 function warning(e){
   if(e.type===7&&e.wire){
     const [l,r]=e.wire,on=e.state==='pull',q=on?clamp(1-e.wait/pullTime):0
     const m=(r+l)*.5,y=e.oy,sag=e.sag||0
     for(const k of [ink,on?gold:'#7995a0'])curve(l,y,m,y+sag*2,r,y,k,k===ink?4:1.8)
     for(const x of [l,r]){dot(x,y,5,ink,'#6c97a6');dot(x,y,2,gold)}
     if(on)for(let i=1;i<=3;i++){
       const u=i/4
       dot(l+u*(r-l),wireY(e,u),4.5,q>i*.24?white:'#3d445e',red,1.7)
     }
   }
   if(e.state==='echo'||e.state==='flank'){
     c.save();c.translate(e.x,e.y);c.rotate(e.angle)
     const last=e.state==='echo'?339:151
     for(let i=20;i<last;i+=13)line(i,0,i+6,0,e.state==='echo'?'#ffa378':'#d5fbff',1.5)
     c.restore()
   }
 }
 function shell(e,t,hit){
   // 转轴在后端。蓄势、吐弹和吐弹后的硬直都露出内珠，直到判定恢复无敌才扣紧。
   const wind=e.state==='inhale',spit=e.state==='spit',open=wind||spit
   const charge=wind?clamp(1-e.wait/clam.wind):0
   const burst=spit?clamp(1-(clam.exposed-e.wait)/.2):0
   const block=!open&&e.blockGlow>0?clamp(e.blockGlow/.16):0
   const gap=wind ? .55+.45*(1-(1-charge)**2)
     :spit ? .57+.43*clamp(e.wait/.19)+.12*burst : 0
   const angle=gap*.48
   dot(-12,0,7,'#77567c',ink,2);dot(-12,0,3,block?white:gold)
   if(open){
     glow(8,0,28+8*charge+10*burst,spit?'#ff9852':'#ff5438')
     oval(2,0,15,13*gap,'#551733',ink,2)
     arc(5,0,8.5,1,5.3,'#ff6651',2.3)
     const r=5.7+charge+.55*Math.sin(t*8)
     dot(6,0,r+1.2,'#ed4936',ink,1.4)
     dot(6,0,r,hit?white:shade(-r,r*2,'#fffbc5','#ffc53e','#fc6719'),white,1.2)
     dot(4,-2,1.9,'#fff')
   }
   for(const side of [-1,1]){
     c.save();c.translate(-11,0);c.scale(1,side);c.rotate(angle);c.scale(1,1-.29*gap)
     const fill=hit&&open?white:shade(0,17,'#ffd06b','#bb5372','#582e58')
     path([0,0,2,10,11,17,22,17,29,11,30,4,27,0],fill,ink,2)
     if(block){
       c.save();c.globalAlpha*=Math.min(1,block*1.8)
       paint(shade(0,17,'#f1ffff','#72daed','#506e9d'),ink,2)
       c.restore()
     }
     for(let j=0;j<4;j++)line(1+5*j,2,6+6*j,8+j%2*5,block>.28?'#477595':'#78364e',1.8)
     line(1,1,27,1,block>.28?white:'#ffda94',2)
     c.restore()
   }
   eye(-3-4*gap,-7-3*gap,3.5)
   if(block){
     c.save();c.globalAlpha*=Math.sqrt(block)
     if(Number.isFinite(e.impactAngle))c.rotate((e.impactAngle+Math.PI-e.angle)*(Math.cos(e.angle)<0?-1:1))
     arc(0,0,19+5*(1-block),-.93,.93,'#93f5fa',2.4)
     arc(0,0,18+5*(1-block),-.44,.44,white,1.4)
     c.restore()
   }else if(wind){
     // 五个亮点只在唇边聚起，提示扇射，不把弹道画在水道上。
     for(let j=-2;j<=2;j++){
       const x=17+5*charge-j*j*.7,y=j*(3+charge)
       dot(x,y,1+charge,charge>.78?white:gold,'#ad342c',1)
     }
   }else if(burst){
     arc(6,0,11+13*(1-burst),-1,1,'#fff0a4',burst*3)
   }
 }
 function enemy(e,t){
   c.save();c.lineJoin=c.lineCap='round';warning(e)
   c.translate(e.x,e.y)
   oval(2,6,e.r||15,10,'rgba(0,11,29,.4)')
   c.rotate(e.angle||0)
   const hit=e.flash>.028,lit=e.blockGlow>0,wiggle=Math.sin(t*9)
   if(Math.cos(e.angle)<0)c.scale(1,-1)
   if(e.type===5){
     const y=3*wiggle
     path([-7,0,-18,-8+y,-16,y,-18,8+y],aqua)
     path([-9,-5,-6,-13,4,-7],'#91acfe')
     if(e.state==='flank')glow(0,0,25,'#eeffff')
     path([-13,0,-7,-6,3,-9,12,-4,14,1,5,7,-6,6],
       hit||e.state==='flank'?white:shade(-9,16,'#e2ffff','#6aabdf','#ccefff'))
     for(let j=-8;j<=-2;j+=4)path([j,0,j+2,-4,j+4,0,j+2,3],white,'#87c6e3',.6)
     eye(6,-2,3.8)
   }else if(e.type===6){
     shell(e,t,hit)
   }else if(e.type===7){
     for(let i=4;i>=0;i--){
       const x=11-6.6*i,y=i?2.5*Math.sin(t*9-i):0
       for(const d of [-1,1])line(x,y,x-4,y+d*10,'#f6ac68',1.6)
       dot(x,y,i?6:8,hit?white:i===4&&e.state==='pull'?gold:shade(-7,14,aqua,'#368994','#173451'),ink)
       if(i===4)dot(x,y,3.5,e.state==='pull'?white:'#ff7044',red,1)
       else if(i)line(x-2,y-3,x-2,y+3,'#83d9bd',1.4)
     }
     for(const d of [-1,1]){
       path([13,d*3,22,d*9,20,d*2],gold)
       eye(11,d*3,2.9)
     }
   }else if(e.type===8){
     path([-7,0,-23,-13+wiggle*3,-20,0,-23,13+wiggle*3],'#b599fc')
     path([-13,0,-9,-14,6,-11,15,0,5,13,-10,12],hit?white:shade(-15,27,'#a57cd3','#47358d','#dafbff'),ink,2)
     for(const d of [-1,1])path([-3,d*5,-16,d*14,-13,d*5],'#997ce6')
     path([0,-14,11,-17,18,-7,19,6,12,16,2,14,6,0],
       lit?white:shade(-15,30,'#fcfaff','#798ddb','#d5f7ff','#6ca3dc'),ink,1.9)
     path([6,0,14,-10,18,0,12,10],aqua,'#f3feff',1)
     eye(0,-3,4.5,'#fca763')
   }else{
     const on=e.state==='echo',k=on?gold:aqua
     for(const d of [-1,1]){
       c.save();c.scale(1,d)
       path([-12,0,-11,11,8,17,5,6],hit?white:'#815fc6',ink,2)
       oval(6,12,4,6,'#322c61','#d69bff')
       c.restore()
     }
     path([-16,-6,-6,-13,10,-9,17,-11,17,11,8,9,-7,12,-17,4],hit?white:shade(-12,24,'#f7a2dd','#8358b6','#3a327d'),ink,2)
     oval(15,0,6,12,ink,k,2.3);oval(16,0,3,on?9:6,on?red:'#34627b')
     if(on)glow(17,0,29,'#ff8345')
     for(let i=0;i<3;i++)dot(-12+i*4,2+Math.sin(i*4)*5,1.7,'#633a87')
     eye(2,-5,4,k)
   }
   if(e.freeze>0)dot(0,0,19,'rgba(118,247,255,.47)','#c7fff7')
   c.restore()
 }
 const {boss,floor}=createTrenchFX(c,rocks)
 return {enemy,boss,floor}
}
