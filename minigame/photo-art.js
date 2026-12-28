'use strict'
const story=require('./photo-story')
const {drawReel,drawEcho}=require('./trench-actors')
const createDeepArt=require('./deep-art')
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
// 底片用统一的 200 单位相纸坐标。照片里的居民沿用战斗造型，水景是快门按下的那一刻。
const tau=2*Math.PI
function grad(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
}
function paint(c,f,k,w=1.5){
 if(f){c.fillStyle=f;c.fill()}
 if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
}
function oval(c,x,y,rx,ry,f,k,w){
 c.save();c.translate(x,y);c.scale(1,ry/rx)
 c.beginPath();c.arc(0,0,rx,0,tau);paint(c,f,k,w);c.restore()
}
function curve(c,x,y,s,f,k,w){
 c.beginPath();c.moveTo(x,y)
 for(const a of s){
   if(a.length===2)c.lineTo(...a)
   else if(a.length===4)c.quadraticCurveTo(...a)
   else c.bezierCurveTo(...a)
 }
 if(f)c.closePath()
 paint(c,f,k,w)
}
function spark(c,x,y,r,k='#fff8c2'){
 path(c,[x,y-r*1.4,x+r*.23,y-r*.21,x+r,y,x+r*.23,y+r*.21,x,y+r*1.4,x-r*.23,y+r*.21,x-r,y,x-r*.23,y-r*.21],k)
}
function bubble(c,x,y,r){
 oval(c,x,y,r,r,'rgba(95,223,255,.15)','#a4f8ff',Math.min(1,r*.18))
 disc(c,x-r*.33,y-r*.4,r*.23,'#f9ffff')
 curve(c,x-.3*r,y+.74*r,[[x+.4*r,y+r,x+.76*r,y+.2*r]],null,'#66ddff',r*.12)
}
function water(c,i,detail){
 const hues=[
   ['#b9fff4','#339dc3','#193675'],['#403067','#8c3856','#170f29'],['#73dace','#287a8b','#11355a'],
   ['#4fe4d9','#2c94a6','#152b64'],['#342d75','#101d54','#070c29'],['#13c7d1','#095892','#082044']
 ][i]
 rect(c,-94,-80,188,154,grad(c,-80,154,...hues))
 if(i!==1){
   const rays=grad(c,-80,123,'rgba(238,255,239,.27)','rgba(152,251,255,0)')
   for(const u of [-61,-43,11,22,75])path(c,[u,-79,u+8+u*u%19,-79,u-24,50,u-59,50],rays)
 }
 for(let j=0;j<2;j++){
   const v=13+j*27
   const p=[-95,75]
   for(let k=0;k<=11;k++){
     const x=-94+k*17,y=v+Math.sin(k*1.7+i+j*4)*11-22*(x/90)**2
     p.push(x,y,x+7,y-2)
   }
   p.push(96,75);path(c,p,j?'#061731af':'#0c274862')
 }
 if(detail)for(let n=0;n<58;n++){
   const x=(n*49+n*n*7+13*i)%181-90,y=(n*23+n*n*3)%137-76
   disc(c,x,y,.42+(n%4)*.35,i===1?'#ffaa6899':'#ccffff66')
 }
}
function frond(c,x,y,z,purple){
 c.save();c.translate(x,y);c.scale(z,z)
 for(let n=-2;n<=2;n++){
   c.save();c.rotate(n*.38)
   const h=27+7*Math.sin(n*6.87+4)
   curve(c,0,0,[[-11,-9,1,-h+4,3,-h],[11,-h+8,0,-10,4,0]],purple?
     grad(c,-h,h,'#e08bea','#864dc4','#24184c'):grad(c,-h,h,'#56f6e7','#20939d','#0c3953'),ink,1.4)
   curve(c,1,-4,[[0,-10,3,-h+6]],null,'#ebffff72',1.1);c.restore()
 }
 c.restore()
}
function snow(c,enemy,detail){
 // 落在队尾的小鱼近在镜头前，头顶还堆着一团海雪。
 for(let n=0;n<3;n++){
   const y=33+11*n
   curve(c,-94,y,[[-75,y-13,-56,y+4,-29,y-5],[5,y-13,47,y+6,97,y-12],[97,74],[-94,74]],['#388dbc','#4167aa','#162d63'][n])
   curve(c,-94,y,[[-75,y-13,-56,y+4,-29,y-5],[5,y-13,47,y+6,97,y-12]],null,n?'#93f8ff':'#e5ffff',2.8)
 }
 frond(c,80,70,1.13,false);frond(c,-83,76,.96,true)
 for(let i=0;i<4;i++){
   const x=[-52,-3,32,64][i],y=[4,-6,-14,-23][i],s=[1.65,1.08,.89,.79][i]
   c.save();c.translate(x,y);c.scale(s,s)
   enemy({x:0,y:0,type:5,angle:-.12},i*.39)
   if(i===0){
     curve(c,-6,-9,[[-7,-14,-3,-16,0,-14],[3,-19,9,-16,9,-13],[13,-12,9,-8,7,-9],[4,-7,-3,-11,-6,-9]],'#a8def2','#11456a',1.1)
     for(const [a,b,r] of [[-3,-12,3],[2,-13,3],[5,-14.5,3.4],[8,-12,2.1]])disc(c,a,b,r,'#fffff6')
     disc(c,3,-20,1.15,'#fff')
   }
   c.restore()
 }
 if(detail)for(let j=0;j<40;j++){
   const x=(j*31+89)%179-89,y=(j*j*17+j*9)%137-74
   if(y<-35||y>21||Math.abs(x)>80)disc(c,x,y,1+(j%5)*.36,'#f1ffffce')
 }
 for(const [x,y,r] of [[-69,-48,3],[10,-41,4],[40,18,3],[-13,41,2.3]])spark(c,x,y,r,'#deffff')
}
function vent(c,x,y,z,detail){
 c.save();c.translate(x,y);c.scale(z,z)
 glow(c,0,0,45,'#ff702d')
 // 热泉口的黑色烟囱和硫黄色岩脉。
 curve(c,-23,100,[[-15,34,-10,6],[-6,-1],[7,0],[14,9],[17,34],[31,100]],grad(c,3,40,'#d85c26','#632439','#170f28'),ink,2)
 path(c,[-14,46,-7,24,-11,17,-5,7,-6,17,-2,24],'#ff932e')
 path(c,[15,26,5,18,9,9,9,18],'#ffae31')
 for(let n=0;n<10;n++){
   c.save();c.rotate((n-4.5)*.46)
   const h=n%2?22:29
   curve(c,0,1,[[-10,-5,-8,-h+6,0,-h],[8,-h+9,8,-6,0,1]],grad(c,-h,h,'#ffdf71','#ff6840','#da2755'),'#621b3c',1.65)
   curve(c,-1,-5,[[-4,-12,0,-h+4]],null,'#ffe98b',1.25)
   if(detail&&n%2===0){
     disc(c,0,-h-4,1.1,'#fff7b6')
     disc(c,-2,-h-7,1,'#ffac45')
   }
   c.restore()
 }
 for(let n=0;n<7;n++){
   c.save();c.rotate((n-3)*.53)
   curve(c,0,2,[[-7,-7,-2,-9,1,-18],[6,-12,5,-5,0,2]],'#ffcc43','#ff7222',1)
   c.restore()
 }
 glow(c,0,-6,14,'#fff345')
 oval(c,0,-3,7,5,'#fff9b4','#ffae38')
 for(let i=-2;i<=2;i++){
   path(c,[i,-4,i*4,-11+Math.abs(i)*2],'#fffddb',1.5)
   disc(c,i*4,-11+Math.abs(i)*2,1.65,'#fff')
 }
 c.restore()
}
function lights(c,detail){
 for(const side of [-1,1]){
   for(let j=0;j<8;j++){
     const x=side*(52+18*Math.sin(j*1.23)),y=20-j*15
     disc(c,x,y,11+j*2,'#1b1033a0')
     disc(c,x-9,y-3,10+j*1.3,'#16132c80')
   }
 }
 vent(c,-68,21,.68,false);vent(c,64,-8,.62,false)
 vent(c,-16,-16,1.42,detail);vent(c,37,37,.97,false)
 vent(c,-46,52,.86,false)
 if(detail)for(let j=0;j<13;j++)spark(c,j*43%173-85,j*j*11%127-68,1.4+j%3*.75,'#fff1a8')
}
function groom(c,detail){
 // 起重机的钢架遮住一角晨光，梳齿刚好插在卷师傅右边打结的胡子里。
 glow(c,-52,-59,72,'#ffe28c')
 for(const x of [-79,72]){
   path(c,[x,-78,x,73],'#163344',17)
   for(let y=-71;y<72;y+=20)path(c,[x-7,y,x+7,y+10,x-7,y+20],'#336473',3)
   for(const k of [-7,7])path(c,[x+k,-79,x+k,74],'#52818a',1.3)
 }
 path(c,[-94,-28,-71,-64,95,-64],'#113349',7)
 for(let j=0;j<6;j++)path(c,[39+j*8,-66,36+j*8,-62],j%2?'#23405c':'#ffbc36',4)
 curve(c,-71,-62,[[-57,-23,13,-80,61,-34]],null,ink,2.5)
 if(detail)for(let j=0;j<6;j++)oval(c,56,-66+8*j,3,5,null,'#132a43',2.1)
 c.save();c.translate(-4,0);c.scale(1.17,1.17)
 drawReel(c,{phase:1,t:2.16})
 c.translate(31,13);c.rotate(-.33)
 for(let j=0;j<9;j++){
   const x=-16+j*4
   path(c,[x,3,x,j===3?-1:-8],ink,4);path(c,[x,3,x,j===3?-1:-8],ivory,2.1)
 }
 for(const [k,w] of [[ink,5.5],['#ffdc7a',3.1],[ivory,1.3]]){
   curve(c,-20,-14,[[-10,-6,-3,1,5,-4],[9,-7,3,-11,2,-8]],null,k,w)
 }
 for(const [k,w] of [[ink,10],[gold,7.4],['#119792',5],['#7ee9cb',1.4]])path(c,[-19,4,19,4],k,w)
 for(const x of [-18,18])disc(c,x,4,1.5,gold)
 c.restore()
 spark(c,59,1,4);spark(c,68,9,2.8)
 for(const [x,y,r] of [[-68,37,4],[-59,25,2.6],[-77,-38,3.5]])bubble(c,x,y,r)
}
function family(c,enemy,detail){
 // 盐湖水面是精确的镜轴，倒影和本体共用一个姿态。三条幼鱼正低头看自己。
 const surface=1
 for(const side of [-1,1]){
   c.save();c.translate(0,surface);c.scale(1,side)
   if(side<0)rect(c,-91,-74,182,74,grad(c,-74,74,'#152154','#594594','#56cdea'))
   for(let i=0;i<4;i++){
     const x=[-70,-39,-7,51][i],y=[-28,-19,-26,-35][i],z=[.63,.61,.69,1.55][i]
     c.save();c.translate(x,y);c.scale(z,z)
     enemy({x:0,y:0,type:8,angle:i===3?-.15:.28+.12*i},i*.26);c.restore()
   }
   c.restore()
 }
 rect(c,-91,1,182,68,grad(c,1,68,'#4fe0ff44','#51318099'))
 rect(c,-91,-1.5,182,5,'#aaffff58')
 for(let i=0;i<16;i++){
   const x=i*41%176-92,y=3+Math.sin(i*5)*4
   path(c,[x,y,x+12+i%4*5,y],i%2?'#f8ffff':'#92ebfe',1.3)
 }
 if(detail){
   for(const [x,y,r] of [[-40,3,3],[7,1,5],[67,0,3]])spark(c,x,y,r,'#efffff')
   for(const [x,y,r] of [[-78,-44,2.6],[-69,-51,1.8],[-19,-47,3],[-13,-53,1.8]])bubble(c,x,y,r)
 }
}
function nap(c,detail){
 glow(c,-21,-22,78,'#693fd2')
 for(const x of [-78,75])frond(c,x,61,1.25,true)
 c.save();c.translate(-6,10);c.rotate(-.12);c.scale(.88,.88)
 glow(c,-8,-63,34,'#ffba47')
 drawEcho(c,{phase:1,t:1.54,asleep:true,lamp:{x:-8,y:-63},fold:.44})
 c.restore()
 for(const [x,y,r] of [[10,17,7],[21,6,4],[38,-12,10],[49,-31,4],[65,-48,7]])bubble(c,x,y,r)
 if(detail)for(const [x,y,r] of [[-69,-34,3],[-47,-53,2],[8,-57,4],[72,-18,3]])spark(c,x,y,r,'#ffd57d')
 for(const [x,y,z] of [[-89,74,.96],[84,79,1.32],[-65,81,.69]])frond(c,x,y,z,true)
}
function photo(c,i,x,y,w,angle=0,shot5){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w/200,w/200);c.lineCap=c.lineJoin='round'
 const detail=w>=42
 // 尾声抓拍是方片。保留头顶阀门、手套和左下角的腕足，单独调整相纸。
 const square=i===5
 c.save()
 if(square)c.scale(162/182,162/145)
 // 冲印相纸的内阴影、双色航空边，右下角的蜡印是摄影师的八腕图记。
 rect(c,-97,-81,201,180,'rgba(2,13,28,.52)')
 rect(c,-101,-87,202,182,ink)
 rect(c,-99,-85,198,178,grad(c,-85,178,'#ffebbe','#fffef3','#fff2cd'))
 rect(c,-93,-79,186,149,'#9e6942')
 for(let j=0;j<12;j++){
   const a=-90+j*11
   path(c,[a,85,a+5,76,a+11,76,a+6,85],j%2?'#2183a1':'#ef644b')
 }
 if(detail){
   for(let j=0;j<3;j++)curve(c,46,77+j*4,[[54,73+j*4,60,83+j*4,69,77+j*4]],null,'#9b6547',1)
   disc(c,81,80,10.5,'#ae2834');disc(c,81,79,9,'#ed5149')
   oval(c,81,79,7.4,7.4,null,'#ffc484',.8)
   disc(c,81,78,4.1,ivory)
   for(const j of [-1,1]){disc(c,81+j*1.6,77.7,.84,'#b82c31');disc(c,81+j*4.3,81.4,1.2,ivory)}
   disc(c,81,82.6,1.2,ivory)
 }
 c.restore()
 if(square){
   const top=-77*162/145
   if(shot5)c.drawImage(shot5,-81,top,162,162)
   else{rect(c,-81,top,162,162,ink);camera(c,0,-5,.85)}
   c.restore();return
 }
 c.beginPath();c.rect(-91,-77,182,145);c.clip()
 water(c,i,detail)
 if(i===0)snow(c,createDeepArt(c).enemy,detail)
 else if(i===1)lights(c,detail)
 else if(i===2)groom(c,detail)
 else if(i===3)family(c,createDeepArt(c).enemy,detail)
 else if(i===4)nap(c,detail)
 c.restore()
}
function scene(c,i,t,label,shot5){
 if(i===0)friend(c,0,20,1.42,t)
 else if(i===1)photo(c,5,0,0,244,-.08,shot5?.())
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
 scene(c,i,t,label,ui.shot5);c.restore();c.restore()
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
