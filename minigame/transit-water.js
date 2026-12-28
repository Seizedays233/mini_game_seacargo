'use strict'

// 五段海沟共用同一条下潜时间轴。远处山脊、近壁、浮游物分别按深度移动，
// 以世界坐标标记岩架和生物，回放、跳帧时不会突然换景。
const {diveSeconds}=require('./docking')
const tau=Math.PI*2
const noise=i=>{const v=Math.sin(i*372.751+21.5)*39274.12;return v-Math.floor(v)}
const wrap=(x,m)=>x-Math.floor(x/m)*m
const zones=[
 ['#127fc0','#08a7bf','#085994','#1089af','#092f52','#12486f','#196894','#75ffe1'],
 // 上层海水、谷底、远山、山脊、岩石背光、受光、棱面、轮廓高光
 ['#061a4a','#079cc4','#062b62','#094c7c','#081e4a','#113872','#155491','#42d9f4'],
 ['#14163a','#8c3750','#271d3c','#73314a','#15182f','#3d2444','#753448','#ff874c'],
 ['#051735','#12628e','#07274b','#0c3c60','#071632','#102949','#1c4262','#50b9d2'],
 ['#0f1243','#6046a4','#171c5c','#3b3482','#0b1040','#1e2360','#343582','#a999ff']
]
module.exports=function water(c,id,w,h,p,travel,cy,size){
 const z=zones[id],T=p*diveSeconds[id],ink='#040f2c'
 const span=h/size,mid=w/size/2
 c.save();c.scale(size,size)
 c.lineJoin=c.lineCap='round'
 const alpha=c.globalAlpha
 function style(f,k,d){
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=d;c.stroke()}
 }
 function disk(x,y,r,f,k,d=1){
   c.beginPath();c.arc(x,y,r,0,tau);style(f,k,d)
 }
 function stroke(x,y,X,Y,k,d){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);style(null,k,d)
 }
 function shape(f,k,d,...points){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
   c.closePath();style(f,k,d)
 }
 function sky(a,b,...colors){
   const g=c.createLinearGradient(0,a,0,b)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
   return g
 }
 function fill(k){c.fillStyle=k;c.fillRect(0,0,mid*2,span)}
 function halo(x,y,r,tone){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,tone);g.addColorStop(1,'rgba(0,0,0,0)')
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function place(x,y,s=1,angle=0){
   c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(s,s)
 }
 // 从前一片水域的主色，逐渐潜入下一片水域的反光。
 const depth=cy/size,edge=depth+span*(.92-.78*travel)
 fill(sky(-span*.08,span*1.12,z[0],z[1]))
 fill(sky(edge-span*.74,edge,'rgba(0,0,0,0)',['#042050','#853046','#08345d','#423586','#020e24'][id]))
 halo(mid,depth-52*travel,mid*1.28,['rgba(82,255,234,.56)','rgba(42,231,253,.31)','rgba(255,104,40,.36)','rgba(32,208,248,.25)','rgba(151,106,255,.38)'][id])
 // 逐层向上掠过的海底阶地。每层的内缘相互错开，保留中间的水道。
 function ridge(side,layer){
   const step=layer?162:125,dy=travel*(layer?242:92)+side*33
   const base=layer?42:80,start=Math.floor(dy/step)-1,last=Math.ceil((span+dy)/step)
   const ridgeX=j=>base+noise(side*531+j*7+id*37+layer*82)*67
   c.beginPath();c.moveTo(-2,-step)
   for(let j=start;j<=last;j++){
     const y=j*step-dy,x=ridgeX(j),next=ridgeX(j+1)
     c.lineTo(x-20,y)
     c.bezierCurveTo(x+9,y+4,x+4,y+30,x-9,y+61)
     c.lineTo(x-14,y+step-25);c.quadraticCurveTo(x-12,y+step-8,next-20,y+step)
   }
   c.lineTo(-2,span+step*2);c.closePath();style(layer?z[4]:z[2])
   for(let j=start;j<=last;j++){
     const y=j*step-dy,x=ridgeX(j)
     c.beginPath();c.moveTo(x-31,y-3)
     c.quadraticCurveTo(x+5,y,x-2,y+33)
     c.quadraticCurveTo(x-4,y+9,x-31,y-3);style(layer?z[2]:z[3])
   }
 }
 for(const side of [0,1]){
   c.save();if(side){c.translate(2*mid,0);c.scale(-1,1)}
   c.globalAlpha=alpha*.44;ridge(side,0)
   c.globalAlpha=alpha*.45;ridge(side,1);c.restore()
 }
 const rays=sky(-10,depth+120,id===0?'rgba(146,255,226,.38)':id===4?'rgba(156,183,255,.23)':'rgba(128,249,255,.18)','rgba(63,217,255,0)')
 for(let j=0;j<6;j++){
   const x=mid-96+33*j+8*Math.cos(j*12+T)
   const fan=32*(j-3)+56
   const a=6+31*noise(j+201)
   shape(rays,null,0,x,-1,x+a,-1,x+a+fan+22,depth+120,x+fan-25,depth+120)
 }
 // 雪鳞鱼只留远处游动的剪影与背鳞，不和近景敌人混淆。
 if(id===0||id===1||id===4){
   c.save();c.globalAlpha=alpha*(id===4?.36:.72)
   for(let j=0;j<12;j++){
     const x=mid+68-96*T+(j%4)*27+12*noise(j+3)
     const y=depth-93-188*travel+Math.floor(j/4)*20+Math.sin(j*14+T*3)*7
     const s=.45+.63*noise(j+31)
     place(x,y,s,Math.cos(T*3+j)*.12)
     const tail=7+4*Math.cos(12*T+j)
     c.beginPath();c.moveTo(-10,1);c.quadraticCurveTo(-4,-7,5,-1)
     c.lineTo(tail,-4);c.quadraticCurveTo(tail-2,0,tail,4)
     c.lineTo(5,1);c.quadraticCurveTo(-4,6,-10,1);style('#092958')
     stroke(-6,-1,-1,-2,'#4388b8',1);c.restore()
   }
   c.restore()
 }
 // 绞索深井远景：被海水浸没的检修栈桥和稀疏的黄色导航灯。
 if(id===3){
   c.save();c.globalAlpha=alpha*.62
   for(let j=0;j<4;j++){
     const y=193+j*328-travel*326
     if(y<-32||y>span+40)continue
     const x=mid*2
     for(let k=0;k<x;k+=39){
       stroke(k,y,k+19,y+18,'#071f40',3)
       stroke(k+19,y+18,k+39,y,'#071f40',3)
     }
     stroke(0,y,x,y,'#071832',8);stroke(0,y-3,x,y-3,'#275170',1.5)
     stroke(0,y+19,x,y+19,'#072240',4)
     for(const dx of [-101,101]){disk(mid+dx,y,2.4,'#ffd076');halo(mid+dx,y,12,'rgba(255,179,44,.62)')}
   }
   c.restore()
 }
 function coral(x,y,s,blue){
   place(x,y,s,Math.sin(T*1.9+x)*.08)
   const tip=blue?'#74e5ff':'#99ffed',stem=blue?'#228bd5':'#0ccab5'
   const branches=[[0,0,3,-27,-5,-48],[1,-12,14,-17,19,-28],[1,-20,-12,-25,-14,-35],[1,-28,6,-34,9,-42]]
   for(const [d,k] of [[10,'#041c39'],[7,stem],[3,tip]]){
     c.beginPath()
     for(const b of branches){c.moveTo(b[0],b[1]);c.quadraticCurveTo(b[2],b[3],b[4],b[5])}
     style(null,k,d)
   }
   c.restore()
 }
 function sponge(x,y,s){
   place(x,y,s,.27)
   c.beginPath();c.moveTo(-8,1);c.lineTo(-8,-12)
   c.quadraticCurveTo(0,-19,8,-12);c.lineTo(7,1);c.closePath();style('#7566d6',ink,2)
   stroke(-5,-9,-5,-3,'#bcaaff',2.8)
   c.scale(1,.55);disk(0,-23,8,'#af9dfa',ink,3);disk(0,-23,4.5,'#261b69');c.restore()
 }
 function chimney(x,y,s,k){
   place(x,y,s,(noise(k)-.4)*.32)
   shape('#31203a',ink,3,-19,0,-16,-28,-9,-34,-8,-67,8,-67,10,-40,15,-32,14,-17,23,0)
   shape('#783347',null,0,1,-65,7,-66,8,-41,13,-31,8,-32,3,-21)
   shape('#ac462f',null,0,-10,-57,-9,-66,9,-66,8,-55,5,-60,0,-57,-3,-48,-5,-57)
   stroke(-9,-67,9,-67,'#bc452c',9);stroke(-8,-68,8,-68,'#ff8b35',6)
   stroke(-5,-69,6,-69,'#ffef93',3)
   halo(0,-69,38+4*Math.sin(k+T*6),'rgba(255,103,30,.7)')
   for(let i=0;i<5;i++){
     const f=wrap(noise(k*8+i)+T*.71,1)
     disk(5*Math.sin(i*31+f*8),-74-44*f,1.7*(1-f)+.25,i%2?'#ffb347':'#fffac6')
   }
   c.restore()
 }
 function crystal(x,y,s,r){
   place(x,y,s,r)
   shape('#584fce',ink,3,-11,3,-13,-44,-2,-66,12,-46,10,3)
   shape('#b4edff',null,0,-12,-44,-2,-65,11,-46,-4,-39)
   shape('#e0f8ff',null,0,-12,-44,-2,-65,-4,-39)
   shape('#9586ff',null,0,-11,-43,-4,-39,-5,2,-9,1)
   shape('#323395',null,0,-4,-39,11,-46,1,-22,-5,-18)
   stroke(-11,-40,-10,-26,'#e3d7ff',2.3)
   c.restore()
 }
 function marker(x,y){
   place(x,y)
   stroke(0,-3,0,-31,ink,7);stroke(-1,-3,-1,-31,'#40657d',2.5)
   stroke(-7,-29,7,-29,ink,12);stroke(-4,-29,4,-29,'#f4a13a',6)
   halo(0,-29,21,'rgba(255,197,36,.6)');disk(-3,-30,1.7,'#fff7bd')
   c.restore()
 }
 // 上一道岩架的底部收进下一道的轮廓内，连续下潜时看不到接缝。
 function ledge(x,k,kind){
   if(kind===0){
     coral(x*.63,1,.71+noise(k)*.66,false)
     if(noise(k+7)>.46)coral(x*.25,-2,.9,true)
     else sponge(x*.27,-2,1.1)
   }else if(kind===1){
     if(noise(k+5)>.41){coral(x*.42,-5,.61+noise(k+6)*.52,false);coral(x*.68,1,.55,true)}
     else{sponge(x*.58,-1,.97);sponge(x*.33,-2,.75)}
   }else if(kind===2){
     if(noise(k+7)>.3)chimney(x*.27,-1,.7+noise(k+5)*.67,k)
     if(noise(k+7)<.81)chimney(x*.65,3,.43+noise(k+3)*.44,k+2)
   }else if(kind===3){
     if(noise(k+3)>.37)marker(x*.69,-1)
   }else if(kind===4){
     halo(x*.38,-31,65,'rgba(111,78,246,.46)')
     if(noise(k+4)>.43){
       crystal(x*.18,1,.56,-.18);crystal(x*.4,2,.84+noise(k+7)*.55,.14)
       crystal(x*.6,4,.42,.63)
     }else{
       crystal(x*.26,2,.3+noise(k+5)*.46,.48)
       if(noise(k+2)<.5)crystal(x*.21,1,.46,-.23)
     }
   }
   const depth=192+noise(k+6)*22
   c.beginPath();c.moveTo(-4,-7);c.bezierCurveTo(x*.66,-8,x+5,5,x,24)
   c.quadraticCurveTo(x,35,x-13,50);c.lineTo(x*.48,79)
   c.quadraticCurveTo(x*.3,depth*.68,9,depth+31)
   c.lineTo(-4,depth+31);c.closePath();style(z[4],ink,3.2)
   c.beginPath();c.moveTo(-4,-7);c.quadraticCurveTo(x*.93,-9,x-1,22)
   c.quadraticCurveTo(x-9,32,x*.6,37);c.lineTo(x*.29,61);c.lineTo(-4,50);style(z[5])
   c.beginPath();c.moveTo(-4,-6);c.quadraticCurveTo(x*.95,-8,x-1,22)
   c.quadraticCurveTo(x*.95,14,x*.52,10);c.lineTo(-4,26);style(z[6])
   c.beginPath();c.moveTo(-4,-6);c.quadraticCurveTo(x*.97,-7,x-1,22)
   c.quadraticCurveTo(x*.83,3,-4,-2);style(kind===2?'#ff9146':kind===4?'#aaaeff':z[7])
   c.beginPath();c.moveTo(x*.53,10);c.quadraticCurveTo(x*.56,21,x*.29,41)
   c.lineTo(x*.19,65);c.lineTo(-4,77);style(null,'rgba(3,13,41,.6)',2)
   if(kind===2){
     shape('#b23e32',null,0,-2,33,17,32,26,49,39,47,20,57,12,40,-2,41)
     stroke(0,37,14,36,'#ffae3d',2.6)
   }
 }
 for(let side=0;side<2;side++){
   c.save()
   if(side){c.translate(mid*2,0);c.scale(-1,1)}
   const step=159,offset=travel*(id===3?771:535)+side*93
   for(let i=Math.floor(offset/step)-2;i*step-offset<span+164;i++){
     const k=111*i+side*31+id*273,y=i*step-offset+noise(k+1)*35
     if(y<-260||y>span+150)continue
     const zone=id===0&&i*step>depth+364?1:id===1&&i*step>depth+472?2:id===2&&i*step>depth+529?-1:id===3&&i*step>depth+742?4:id
     place(0,y);c.scale(1,.95+noise(k+11)*.23)
     ledge(31+noise(k)*38,k,zone);c.restore()
   }
   c.restore()
 }
 // 各自以独立速度上浮，亮边与小高光在深水里仍能读出形状。
 for(let j=0;j<78;j++){
   const z=noise(j+94),x=noise(j+631)*mid*2+Math.sin(T*2+j)*3
   const y=wrap(noise(j+216)*(span+26)-travel*(100+340*z)-T*25*z,span+26)-13
   if(j%8===0){
     const r=2+z*4
     disk(x,y,r,'rgba(77,190,252,.14)','rgba(154,236,255,.46)',.9)
     disk(x-.35*r,y-.42*r,.22*r,'#ceffff')
   }else{
     const r=.46+z*(id===1?1.37:.88)
     disk(x,y,r,id===1?'rgba(199,249,255,.76)':'rgba(161,241,255,.48)')
   }
 }
 if(id===0){
   // 一簇近海碎浪在镜头上缘消失，背光波纹逐渐退成海雪。
   const y=depth-span*(.285+.45*travel)
   if(y>-72){
     c.save();c.translate(0,y)
     c.beginPath();c.moveTo(0,-span);c.lineTo(0,0)
     for(let x=0;x<2*mid;x+=32){
       const a=4.5*Math.sin(x*.1+T*4)
       c.quadraticCurveTo(x+16,10+a,x+32,a)
     }
     c.lineTo(2*mid+32,-span);c.closePath()
     style(sky(-span*.25,9,'#2a98d8','#93edff','#81fff1'),'#b4fff6',2.4)
     for(let j=0;j<41;j++){
       const x=2*mid*noise(j+255)+9*Math.sin(T*3+j),b=noise(j+327)
       const y=(j%4===0?41:-span*.24)*b
       stroke(x,y,x+(j%4===0?19:7)+noise(j+264)*32,y-1,'rgba(219,255,254,.54)',1.3+b*1.8)
     }
     c.restore()
   }
 }
 fill(sky(0,span,id===0?'rgba(2,9,30,.32)':'rgba(2,9,30,.64)','rgba(2,11,30,0)','rgba(2,11,30,0)','rgba(2,10,29,.76)'))
 c.restore()
}

