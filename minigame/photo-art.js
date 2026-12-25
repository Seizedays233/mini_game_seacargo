'use strict'
const story=require('./photo-story')
const {drawReel,drawEcho}=require('./trench-actors')
const ink='#061a2c',ivory='#fff2d4',aqua='#73efdd',gold='#ffd06b',coral='#fc7668'
function disc(c,x,y,r,k){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=k;c.fill()
}
function path(c,pts,k,w){
 c.beginPath();c.moveTo(pts[0],pts[1])
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 if(w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}else{c.closePath();c.fillStyle=k;c.fill()}
}
function rect(c,x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(12,100,126,0)')
 disc(c,x,y,r,g)
}
function camera(c,x,y,z,wide=false){
 c.save();c.translate(x,y);c.scale(z,z)
 for(const k of [-1,1]){disc(c,k*55,0,12,ink);disc(c,k*55,0,7,gold)}
 rect(c,-48,-37,22,12,ink);rect(c,-46,-36,18,8,'#87ced0')
 rect(c,wide?14:26,-38,wide?34:20,12,coral)
 path(c,[-58,-21,-50,-30,50,-30,58,-21,58,23,49,31,-49,31,-58,23],ink)
 rect(c,-53,-24,106,49,'#be712c');rect(c,-52,-24,104,42,'#f4ad4f')
 rect(c,-51,-11,102,23,'#26485a');rect(c,-51,-22,102,4,gold)
 for(let i=0;i<5;i++)rect(c,36+i*3,-7,1,16,ink)
 for(const [r,color] of [[32,ink],[28,gold],[24,'#90573b'],[22,ink],[18,'#33849c'],[13,'#1c415e'],[9,ink]])disc(c,0,1,r,color)
 disc(c,-8,-8,5,ivory);disc(c,10,10,3,aqua)
 disc(c,-41,0,4,coral);c.restore()
}
function friend(c,x,y,z,t,device=true){
 c.save();c.translate(x,y+3*Math.sin(t*2));c.scale(z,z)
 c.lineCap='round'
 for(let i=0;i<8;i++){
   const k=i%2?1:-1,u=i>>1
   const curl=9*Math.sin(t*2+u+2*k)
   c.beginPath();c.moveTo(k*28,-12)
   c.bezierCurveTo(k*(85-u*12),12,k*(38-u*17),76,k*(91-23*u),37+curl+u*7)
   c.bezierCurveTo(k*(111-23*u),16+curl+u*7,k*(89-23*u),11+curl+u*7,k*(89-23*u),22+curl+u*7)
   for(const [k,w] of [[ink,18],['#cf4849',14],['#ff9880',6]]){c.lineWidth=w;c.strokeStyle=k;c.stroke()}
 }
 disc(c,0,-39,55,ink);disc(c,0,-40,51,coral);disc(c,-15,-50,35,'#ff8872')
 for(const [x,y,r] of [[-23,-73,5],[-35,-61,3],[25,-65,6],[34,-55,3]])disc(c,x,y,r,'#ffb98c')
 for(const k of [-1,1]){
   const v=k*22
   disc(c,v,-32,16,ink);disc(c,v,-33,13,ivory);disc(c,v-k*3,-31,9,ink);disc(c,v-k*3-3,-35,3,'white')
   disc(c,k*40,-21,5,'#f15c57')
 }
 if(device){
   camera(c,0,18,.79)
   for(const k of [-1,1]){disc(c,k*44,13,10,ink);disc(c,k*44,13,8,coral);disc(c,k*45,11,3,'#ffb484')}
 }else disc(c,0,-9,6,ink)
 c.restore()
}
function fish(c,x,y,z,col){
 c.save();c.translate(x,y);c.scale(z,z)
 path(c,[-10,0,-18,-6,-17,6],col)
 path(c,[-11,0,-4,-6,4,-6,12,0,4,6,-4,6],col)
 disc(c,5,-1,1.8,ink);c.restore()
}
// 结尾底片沿用实战的轮廓。梳子嵌进卷须，熟睡的万响从嘴角吹出气泡。
function groom(c){
 c.save();c.translate(-5,-4);c.scale(1.18,1.18)
 drawReel(c,{phase:1,t:2.16})
 c.translate(28,12);c.rotate(-.39)
 for(let j=0;j<8;j++)rect(c,-17+j*4,-6,2.4,10,ivory)
 path(c,[-19,4,22,4],ink,9);path(c,[-19,4,22,4],coral,5)
 c.restore()
}
function nap(c){
 c.save();c.translate(-8,9);c.rotate(-.13)
 drawEcho(c,{phase:1,t:1.54,asleep:true,lamp:{x:2,y:-65}})
 for(const [x,y,r] of [[28,7,10],[48,-14,7],[61,-31,4]]){
   disc(c,x,y,r,'#96faff9e')
   disc(c,x-r*.3,y-r*.4,r*.25,ivory)
 }
 c.restore()
}
function photo(c,i,x,y,w,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w/200,w/200);c.lineCap='round'
 rect(c,-99,-81,203,180,'rgba(2,13,28,.55)');rect(c,-100,-86,200,180,ivory)
 c.beginPath();c.rect(-91,-77,182,146);c.clip()
 const g=c.createLinearGradient(0,-77,20,69)
 g.addColorStop(0,['#3db0c7','#602950','#2d6376','#24586c','#114056','#267489'][i]);g.addColorStop(1,ink)
 rect(c,-91,-77,182,146,g)
 for(let j=0;j<36;j++)disc(c,(j*51%181)-90,(j*61%145)-76,j%4*.55+.6,'#ffffff62')
 if(i===0){
   for(let j=0;j<7;j++)fish(c,-59+(j%4)*37,j>3?22:-13,1,j===0?gold:aqua)
   disc(c,-59,-24,6,ivory)
 }else if(i===1){
   for(let j=0;j<5;j++){
     const x=-78+j*39,y=10+22*Math.cos(j*4)
     path(c,[x-16,72,x-8,y,x+7,y,x+19,72],ink);glow(c,x,y,41,'#f97f42')
     for(let a=0;a<9;a++)path(c,[x,y,x+Math.cos(a*2)*17,y-13+Math.sin(a*2)*11],a%2?gold:coral,4)
     disc(c,x,y,6,ivory)
   }
 }else if(i===2)groom(c)
 else if(i===3){
   for(const d of [-1,1]){
     c.globalAlpha=d>0?.46:1
     fish(c,42,d*23,2,ivory)
     for(let j=0;j<3;j++)fish(c,-68+j*27,d*(20+4*Math.sin(j*2)),.75,aqua)
   }
   c.globalAlpha=1;rect(c,-91,0,182,2,'#c0fffa')
 }else if(i===4)nap(c)
 else{
   disc(c,3,3,66,ink);disc(c,3,3,61,'#f77824');disc(c,3,3,52,gold);disc(c,3,3,48,ink)
   for(const k of [-1,1]){disc(c,k*18+3,0,14,ivory);disc(c,k*18+3,0,5,ink)}
   disc(c,3,25,7,aqua);disc(c,3,-56,15,ink);disc(c,3,-56,11,ivory)
   path(c,[-93,64,-71,50,-64,29],coral,21)
 }
 c.restore()
}
function scene(c,i,t,label){
 if(i===0)friend(c,0,20,1.42,t)
 else if(i===1)photo(c,5,0,0,244,-.08)
 else if(i===2||i===3){
   for(let k=0;k<3;k++)photo(c,k+(i===3?2:0),-82+k*82,k===1?30:-22,147,k*.24-.24)
 }else if(i===4){
   rect(c,-98,-124,203,264,ink);rect(c,-100,-130,195,260,'#227684');rect(c,-88,-130,183,260,'#155364')
   rect(c,-85,-130,2,260,gold);rect(c,-75,-111,158,2,gold)
   label('深海居民',4,-77,28,ivory,true);friend(c,4,32,.82,t,false)
   label('−  3 6 0 0  m  −',4,108,11,gold,true)
 }else{
   if(i===5){camera(c,0,-49,1.15,true);for(let j=0;j<5;j++){rect(c,-84+34*j,-8,26,54,ink);rect(c,-84+34*j,0,26,35,gold)}}
   else{rect(c,-109,-67,218,78,'#a96234');rect(c,-105,-67,210,9,gold);rect(c,-12,-67,24,78,ivory)}
   rect(c,-109,0,218,96,'#ce8542');rect(c,-109,0,218,10,'#eab368');rect(c,-12,0,24,96,ivory)
   path(c,[-109,43,109,43],ink,4);rect(c,-66,22,132,49,ivory)
   label(i===7?'−3600 m':'联合摄影师',0,47,18,ink,true)
 }
}
// 横纵布局共用同一套安全区，底片画面和翻页热区随可用高度缩放。
function slide(c,H,top,bottom,ui,i,age,t){
 const {label,box,register}=ui,deck=story.finale
 i=Math.min(i,deck.length-1)
 const [caption,actor,...lines]=deck[i]
 const h=H-top-bottom,mid=top+(h-95)/2,z=Math.min(1,Math.max(.40,(h-307)/310))
 const g=c.createLinearGradient(0,0,0,H)
 g.addColorStop(0,'#061e34');g.addColorStop(.45,'#104862');g.addColorStop(1,'#020e21')
 rect(c,0,0,390,H,g)
 glow(c,195,mid,220,'#137482')
 for(let k=0;k<59;k++)disc(c,(k*161)%390,H-((k*47+t*(k%5+3))%H),.6+k%4*.52,'#a6eefa4a')
 label('第二章   /   海沟里的摄影师',24,top+34,14,aqua,true,'left')
 box(294,top+16,75,35,17,'#082438','#537c8b',1)
 label('跳过  ›',331,top+34,13,ivory,true)
 register('skipFinale',283,top+7,98,54)
 label(caption,195,top+80,Math.min(21,363/caption.length),ivory,true)
 c.save();c.translate(195,mid+Math.sin(t*1.7)*3);c.scale(z,z)
 for(const a of [-1,1])for(const b of [-1,1])path(c,[a*145,b*117,a*145,b*139,a*123,b*139],'#93e5dd92',2)
 c.save();c.scale(.95+.05*Math.min(1,age*3),.95+.05*Math.min(1,age*3))
 scene(c,i,t,label);c.restore();c.restore()
 const y=top+h-196
 box(19,y,352,174,20,'#041c31','#467b90',1.3)
 label(actor,42,y+29,17,gold,true,'left')
 label((i+1)+'  /  '+deck.length,346,y+29,13,'#b8cbdc',true,'right')
 lines.forEach((line,j)=>label(line,42,y+61+j*25,15.5,ivory,false,'left'))
 label(i===deck.length-1?'结束  ›':'点击继续  ›',345,y+150,13,aqua,true,'right')
 for(let k=0;k<deck.length;k++)rect(c,42+k*15,y+149,10,3,k<=i?aqua:'#285064')
 register('nextPier',0,0,390,H)
 if(age<.35&&i===1)rect(c,0,0,390,H,'rgba(240,255,250,'+(.82*(1-age/.35))+')')
}
module.exports={photo,friend,slide,camera}
