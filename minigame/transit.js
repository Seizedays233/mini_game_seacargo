'use strict'
const sprites=require('./sprites')
const {colors}=require('./cabin')
const {voyageSeconds,lockTiming}=require('./docking')
const createSubmarine=require('./submarine')
const createLift=require('./diving-lift')

// 用归一化航程驱动整段镜头，停帧、跳过和重新进入不会留下单独的粒子状态。
module.exports=function createTransit(c){
 const art=sprites(c),ink='#031a30',ice='#d9fffd',mint='#7affda',gold='#ffcf49',tau=2*Math.PI
 const submarine=createSubmarine(c,art)
 const lift=createLift(c)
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
 function bubble(x,y,r){
   dot(x,y,r,'rgba(126,234,255,.12)','rgba(180,250,255,.56)',.95)
   dot(x-.32*r,y-.46*r,r*.25,ice)
 }
 // 两段滑闸合拢，密封灯由橙变绿，开闸后露出新水道。
 function lock(s,w,h,y,p){
   const q=ease(0,lockTiming.closed,p)*(1-ease(lockTiming.reopen,1,p)),open=ease(.39,.56,p)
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
 // 登艇和入坞都发生在关卡水道内。过场只表现中间的海沟航程。
 function voyage(w,h,top,bottom,p){
   const q=p,t=voyageSeconds*p,use=h-top-bottom,y=top+use*.5
   const dist=w*2.3*q,z=Math.min(.82,w/410,use/550)
   const x=w*.49-335*(1-ease(0,.39,q))+350*ease(.64,1,q)
   const depth=68*Math.sin(q*Math.PI)-31
   c.save();c.globalAlpha=1-ease(.91,1,q)
   // 与离港、靠泊一样向左航行。水流、鱼群和峭壁一同反向，字幕保留原方向。
   c.save();c.translate(w,0);c.scale(-1,1)
   trench(w,h,y,dist,t)
   c.save();c.translate(x,y+depth+3*Math.sin(t*4))
   c.rotate(.18*Math.cos(q*Math.PI));c.scale(z,z)
   submarine(t,0,1,true);c.restore()
   const fade=c.globalAlpha
   for(let i=0;i<33;i++){
     const u=(rand(i+15)+t*.15)%1
     const bx=(rand(i+319)*w-dist*.65+4*w)%w
     c.globalAlpha=fade*.7*Math.sin(Math.PI*u)
     bubble(bx,(1-u)*h,1.3+3.35*rand(i))
   }
   c.restore()
   const header=top+use*.19
   label('穿越海沟',w/2+1,header+2,25,ink);label('穿越海沟',w/2,header,25,ice)
   line(w/2-94,header,w/2-68,header,mint,1.7)
   line(w/2+68,header,w/2+94,header,mint,1.7)
   c.restore()
 }
 return function transit(s,w,h,top=0,bottom=0){
   const p=clamp(s.transit)
   if(p>=1)return
   c.save();c.lineJoin='round';c.lineCap='round'
   if(s.level>=10)require('./tea-film').ferry(c,s,w,h,top,bottom,p)
   else if(s.level>=5)lift(s,w,h,top,bottom,p)
   else if(s.level===3)voyage(w,h,top,bottom,p)
   else lock(s,w,h,(h+top-bottom)*.5,p)
   c.restore()
 }
}
