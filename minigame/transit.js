'use strict'
const sprites=require('./sprites')
const {colors}=require('./cabin')

// 用归一化航程驱动整段镜头，停帧、跳过和重新进入不会留下单独的粒子状态。
module.exports=function createTransit(c){
 const art=sprites(c),ink='#031a30',ice='#d9fffd',mint='#7affda',gold='#ffcf49',tau=2*Math.PI
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
 const rand=i=>{const v=4439.23*Math.sin(i*761.14+12.7);return v-Math.floor(v)}
 function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function label(v,x,y,size,k){
   c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=k;c.fillText(v,x,y)
 }
 function path(a,f,k,w=1){
   c.beginPath();c.moveTo(a[0],a[1])
   for(let j=2;j<a.length;j+=2)c.lineTo(a[j],a[j+1])
   if(f){c.closePath();c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 }
 function line(x,y,u,v,k,w=1){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function dot(x,y,r,f,k,w=1){
   c.beginPath();c.arc(x,y,r,0,tau)
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 }
 function grad(x,y,u,v,...stops){
   const g=c.createLinearGradient(x,y,u,v)
   stops.forEach((k,i)=>g.addColorStop(i/(stops.length-1),k))
   return g
 }
 function glow(x,y,r,k){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,k);g.addColorStop(1,'rgba(35,165,204,0)')
   dot(x,y,r,g)
 }
 function bubble(x,y,r){
   dot(x,y,r,'rgba(126,234,255,.12)','rgba(180,250,255,.56)',.95)
   dot(x-.32*r,y-.46*r,r*.25,ice)
 }
 // 两段滑闸合拢，密封灯由橙变绿，开闸后露出新水道。
 function lock(s,w,h,y,p){
   const q=ease(0,.32,p)*(1-ease(.61,1,p)),open=ease(.39,.56,p)
   const light=open>.5?mint:gold,tint=colors[s.level]
   rect(0,0,w,h,'rgba(3,23,42,'+q*.52+')')
   for(const side of [-1,1]){
     c.save();c.translate(w*.5+side*(1-q)*(w*.5+16),y);c.scale(side,1)
     rect(0,-y,w/2,h,grad(0,-y,0,h-y,'#082d45','#19536a','#072038'))
     for(let i=-Math.ceil(y/92);i<(h-y)/92;i++){
       const v=i*92
       rect(25,v+1,w/2-27,88,'#092839');rect(28,v+4,w/2-33,80,'#17465c')
       path([42,v+8,w/2,v+8,w/2,v+71,114,v+71,42,v+30],'#20556a')
       for(const u of [36,w/2-18])for(const a of [12,76])dot(u,v+a,2.5,'#6e929a',ink)
     }
     rect(0,-y,24,h,ink);rect(3,-y,3,h,tint)
     for(let v=-Math.ceil(y/24)*24;v<h-y;v+=24)line(11,v,20,v-10,'#ffb24e',6)
     c.restore()
   }
   c.save();c.globalAlpha=ease(.19,.33,p)*(1-ease(.64,.79,p))
   c.translate(w/2,y)
   dot(0,0,63,ink,'#517f8d',3);dot(0,0,54,'#0d4055',tint,2)
   c.save();c.rotate(open*tau/6)
   for(let i=0;i<6;i++){c.rotate(tau/6);line(0,40,0,49,light,5)}
   c.restore()
   line(-112,0,112,0,ink,54);line(-112,0,112,0,'#0b3144',48)
   dot(-113,0,4,light);dot(113,0,4,light)
   label(s.home.name+'  ·  '+(s.level===4?'升降就位':'水闸开启'),0,1,18,ice)
   c.restore()
   for(let i=0;i<24;i++){
     const k=(p*.92+rand(i+31))%1
     c.globalAlpha=.8*q*Math.sin(Math.PI*k)
     bubble(rand(i)*w,h*(1-k),2+i%6)
   }
   c.globalAlpha=1
 }
 // 分三层平移峭壁。固定世界坐标的岩脊和枝珊瑚从艇下依次掠过。
 function trench(w,h,y,d,t){
   rect(0,0,w,h,grad(0,0,0,h,'#087086','#075369','#062c46','#03152b','#020e22'))
   const ray=grad(0,0,0,y+86,'rgba(134,255,218,.19)','rgba(62,189,227,0)')
   for(let i=0;i<8;i++){
     const x=127*i-d*.12+7*Math.sin(t*.7+i)
     path([x,0,x+41,0,x-125,y+86,x-215,y+86],ray)
   }
   for(let layer=0;layer<3;layer++){
     const z=[.2,.44,.84][layer],step=87+layer*22,shift=z*d
     for(let i=Math.floor(shift/step)-1;i<(shift+w)/step+1;i++){
       const x=i*step-shift,n=rand(87*layer+i)
       const v=y+(layer===0?32:layer===1?86:128)+95*n
       const a=['#0b4257','#082b46','#041b31'][layer],b=['#17566a','#0b3a52','#08283e'][layer]
       path([x-20,h,x-15,v+58,x+9,v+42,x+22,v-9,x+62,v-14,x+step-7,v+40,x+step+20,h],a)
       path([x+8,v+45,x+22,v-9,x+62,v-14,x+37,v+6,x+27,v+43,x-5,v+84],b)
       if(layer!==2||n<.26)continue
       for(let j=-3;j<=3;j++){
         const u=x+42+j*9,m=v-16-34*rand(i+j*17)-14
         line(x+40,v-11,u,m,'#13505b',4);line((u+x+40)/2,(v-11+m)/2,u+7,m+4,'#155c67',3)
         dot(u,m,2.3,'#68e0be')
       }
     }
   }
   // 逆流游动的小鱼群与远处的光尘。
   for(let i=0;i<14;i++){
     const x=w+38-((d*.48+48*t+i*17)%(w+90)),v=y-123+Math.sin(i*31+t*1.7)*22
     path([x-10,v,x,v-3,x+6,v,x+11,v-4,x+11,v+4,x+6,v,x,v+3],'#082d42')
   }
   for(let i=0;i<95;i++){
     const z=rand(3*i+1),x=(rand(i)*w-d*(z+.2)+w*5)%w
     const v=(rand(i+315)*h-t*11*z+h)%h
     line(x,v,x+z*z*5,v-1,'rgba(172,255,251,.34)',.6+z)
   }
 }
 // 离港和到港使用相同轨距，固定钳落下后推进器才推动艇身。
 function dock(x,y,z,side,closed,t){
   c.save();c.translate(x,y);c.scale(z*side,z)
   const tint=side===1?colors[3]:colors[4]
   for(const u of [-24,96]){
     rect(u-18,16,36,720,ink);rect(u-12,16,24,720,'#214a5c')
     for(let v=34;v<574;v+=44){
       rect(u-20,v,40,10,'#3c6370');rect(u-20,v,40,2,'#759196')
       dot(u-13,v+5,2,ink);dot(u+13,v+5,2,ink)
       line(u-6,v+18,u+6,v+31,'#0c3049',5)
     }
   }
   for(let i=0;i<2;i++){
     const u=-141-i*42
     rect(u-11,-790,22,830,'#0b3546');rect(u-6,-790,4,830,'#528598')
     for(let v=-380;v<5;v+=61)rect(u-15,v,30,15,'#092337')
   }
   rect(-204,-184,119,55,ink);rect(-202,-179,111,45,'#184457')
   rect(-192,-175,94,3,tint);rect(-192,-136,94,3,tint)
   c.save();c.scale(side,1);label(side>0?'03':'04',-125*side,-154,22,tint);c.restore()
   rect(-204,0,319,30,ink);rect(-204,3,314,5,tint);rect(-204,11,312,13,'#263e4b')
   for(let i=-17;i<8;i++)line(i*12,22,i*12+6,13,'#ffb367',4)
   for(const u of [-68,68]){
     const v=-9-18*closed
     rect(u-5,v,10,-v,'#97adb2');rect(u-9,v-3,18,11,ink);rect(u-6,v,12,3,gold)
   }
   const lit=closed>.9?mint:Math.sin(t*12)>0?gold:'#f16f37'
   for(const u of [-110,106]){dot(u,-4,7,ink);glow(u,-4,24,lit);dot(u,-4,4,ice)}
   c.restore()
 }
 function submarine(t,spin,speed){
   // 艉部气泡在水中减速、上浮，推进器叶片绕水平轴转动。
   const fade=c.globalAlpha
   for(let i=0;i<35;i++){
     const u=(rand(i+5)+spin*.095)%1,r=1.3+3.4*rand(i+33)
     const x=-97-(1-(1-u)**2)*138,v=5+Math.sin(i*7.2+t*4)*u*24-32*u*u
     c.globalAlpha=fade*(1-u)*speed
     bubble(x,v,r)
   }
   c.globalAlpha=fade
   path([-52,-17,-83,-38,-91,-37,-83,0,-91,32,-76,31,-50,16],'#e9821c',ink,3)
   line(-80,-30,-55,-13,'#ffcf42',4)
   line(-94,0,-46,0,ink,16);line(-94,0,-46,0,'#6d98a4',9)
   for(let i=0;i<3;i++){
     const a=spin+tau*i/3,v=19*Math.cos(a)
     line(-95,0,-95+4*Math.sin(a),v,'#112f41',9)
     line(-95,0,-95+4*Math.sin(a),v,'#92b3b9',5)
   }
   dot(-95,0,5,gold,ink,2)
   // 双滑橇、潜望镜和潜航灯。
   for(const u of [-37,29])line(u,25,u+9,43,ink,8)
   line(-45,44,51,44,ink,9);line(-45,44,51,44,'#74939e',4)
   line(-10,-24,-10,-59,ink,12);line(-10,-33,-10,-58,'#82aab4',6)
   line(-10,-59,2,-59,ink,12);line(-10,-59,2,-59,'#9bc4c7',6)
   line(3,-63,3,-55,mint,3)
   path([-35,-25,-26,-47,8,-47,19,-28],gold,ink,3)
   line(-21,-41,4,-41,'#885626',3)
   const flash=Math.sin(t*11)>.18
   dot(-21,-49,5,flash?'#fff7be':'#ff7440',ink,2)
   if(flash)glow(-21,-49,22,'#ffb232')
   // 探照灯随俯仰照亮前方，挡风玻璃内是本局的潜水员。
   path([79,3,259,-48,259,99,79,16],grad(79,0,259,0,'rgba(255,246,163,.57)','rgba(255,242,140,0)'))
   const hull=grad(0,-38,0,37,'#fff19c','#ffce29','#f89417','#ac4416')
   c.beginPath();c.moveTo(-77,-8);c.quadraticCurveTo(-61,-35,-16,-36)
   c.lineTo(34,-36);c.quadraticCurveTo(79,-36,86,-2);c.quadraticCurveTo(88,36,33,36)
   c.lineTo(-12,36);c.quadraticCurveTo(-56,36,-77,10);c.closePath()
   c.fillStyle=hull;c.strokeStyle=ink;c.lineWidth=3;c.fill();c.stroke()
   line(-34,-27,17,-30,'#fff2ab',3)
   path([-71,9,18,17,61,14,67,20,26,29,-42,25],'#d04e1d')
   for(let i=0;i<5;i++)line(-59+i*5,-10,-61+i*5,4,'#73381f',2.7)
   line(-71,1,-55,11,ink,6);line(-71,1,-55,11,gold,3)
   dot(-21,-4,13,'#104269',ink,2);dot(-21,-4,10,'#116685','#86b0be',2)
   dot(-24,-7,3,'#80e8ea')
   rect(-6,-6,21,16,'#873420');rect(-4,-4,17,12,'#fff5c9')
   path([-4,-3,4,3,13,-3],null,'#e16426',1.8)
   for(let j=0;j<6;j++)dot(-39+j*11,19,1.6,'#ffd881')
   dot(47,-3,29,'#345169',ink,2.5);dot(47,-3,25,'#095478','#88b3b4',2)
   for(let j=0;j<8;j++){
     const a=j*tau/8
     dot(47+27*Math.cos(a),-3+27*Math.sin(a),1.25,ice)
   }
   c.save();c.beginPath();c.arc(47,-3,23,0,tau);c.clip()
   rect(22,-28,50,50,grad(22,-28,67,16,'#42bcc7','#074663','#062035'))
   art.portrait(48,0,20,'diver')
   path([21,-8,43,-31,54,-31,22,2],'rgba(197,253,255,.38)')
   line(28,9,62,13,ink,7)
   c.restore()
   dot(81,9,7,'#fff6b8',ink,2);glow(82,9,23,'#fff488')
   dot(-82,-32,3,flash?'#ff594b':'#ffd8a0')
 }
 function voyage(w,h,top,bottom,p){
   const use=h-top-bottom,y=top+use*.50,t=p*4
   const dist=w*2.8,run=ease(.085,.91,p),d=run*dist
   const release=ease(.01,.12,p),arrival=ease(.88,.95,p),thrust=release-arrival
   const spin=164*(p<.1?5*p*p:p<.88?p-.05:.83+(p-.88)*(1-(p-.88)/.24))
   const z=Math.min(1,w/382,use/540),x=w*(.40+.19*run)
   const depth=thrust*(Math.sin(run*tau-Math.PI/2)*.5+.5)
   const drop=depth*92-36*thrust,tilt=.20*Math.sin(run*tau)
   c.save();c.globalAlpha=1-ease(.945,1,p)
   const fade=c.globalAlpha
   trench(w,h,y,d,t)
   if(d<w)dock(w*.40-d,y+z*48,z,1,1-release,t)
   if(dist-d<w)dock(w*.59+dist-d,y+z*48,z,-1,arrival,t)
   // 横向航迹和纵向下潜分别驱动船位、俯仰与气泡。
   c.save();c.translate(x,y+z*(drop+thrust*2*Math.sin(t*7)))
   c.rotate(tilt-.12*Math.sin(release*Math.PI)+.1*Math.sin(arrival*Math.PI))
   c.scale(z,z);submarine(t,spin,thrust);c.restore()
   for(let i=0;i<33;i++){
     const u=(rand(i+15)+t*.15)%1
     const bx=(rand(i+319)*w-d*.65+4*w)%w
     c.globalAlpha=fade*.7*Math.sin(Math.PI*u)
     bubble(bx,(1-u)*h,1.3+3.35*rand(i))
   }
   c.globalAlpha=fade
   const header=top+use*.19,footer=top+use*.79
   const title=p<.22?'潜艇离舱':p<.76?'穿越海沟':'抵达船坞'
   label(title,w/2+1,header+2,27,ink);label(title,w/2,header,27,ice)
   line(w/2-107,header,w/2-77,header,mint,1.7)
   line(w/2+77,header,w/2+107,header,mint,1.7)
   rect(0,footer-72,w,h-footer+72,grad(0,footer-72,0,footer+18,'rgba(3,21,40,0)','rgba(3,21,40,.84)'))
   line(w/2-105,footer,w/2+105,footer,'#375b75',3)
   line(w/2-105,footer,w/2-105+210*run,footer,gold,3)
   for(const side of [-1,1]){
     const u=w/2+105*side
     dot(u,footer,5,ink,ice,2)
     label(side<0?'潜艇补给舱':'沉船船坞',u,footer+24,14,ice)
   }
   dot(w/2-105+210*run,footer,6,gold,ink,2)
   c.restore()
 }
 return function transit(s,w,h,top=0,bottom=0){
   const p=clamp(s.transit)
   if(p>=1)return
   c.save();c.lineJoin='round';c.lineCap='round'
   if(s.level===3)voyage(w,h,top,bottom,p)
   else lock(s,w,h,(h+top-bottom)*.5,p)
   c.restore()
 }
}
