'use strict'
const createArt=require('./boss-art')
module.exports=function createBattleView(c,{box,line,label,ring,gradient}){
 const creature=createArt(c),tau=2*Math.PI
 const white='#f2fffe',mint='#6cfbd8',amber='#ffd485',ink='#061e32'
 const color=b=>!b.big?'#ff9450':[null,'#a597ff','#ff71bf','#ff623c'][b.phase]
 const title=b=>!b.big?'窄峡守卫':['','一阶段','二阶段','三阶段 · 暴怒'][b.phase]
 function floor(b,t){
   const open=b.state==='dead',active=b.active,lamp=open?mint:color(b),dir=b.dir
   c.save();c.translate(b.cx,b.cy)
   box(-194,-211,388,422,35,'#041825','#315163',3)
   box(-185,-205,370,410,26,gradient(-200,400,b.big?'#182950':'#103450',b.big?'#0b1832':'#062738'),'#497087',1.5)
   const center=c.createRadialGradient(0,dir*80,4,0,0,215)
   center.addColorStop(0,b.big?'rgba(85,91,180,.46)':'rgba(32,150,150,.34)');center.addColorStop(1,'rgba(3,16,35,.06)')
   box(-180,-200,360,400,23,center)
   // 深海圆闸、刻度、透光格栅。地板上的标线不使用攻击预警色。
   for(const side of [-1,1]){
     for(let j=-3;j<=3;j++){
       const x=side*175,y=j*51
       box(x-12,y-19,24,38,6,'#0a2035','#375773')
       for(let k=-1;k<=1;k++)line(x-6,y+k*7,x+6,y+k*7,'#27445e',3)
       box(x-2+side*10,y-12,4,24,2,j%2?lamp:'#71cbe4')
     }
     for(const v of [-1,1]){
       const x=side*146,y=v*166
       line(x,y,side*90,v*110,'#0a1b31',11);line(x,y,side*90,v*110,'#335675',2)
       ring(x,y,17,'#0a2339','#416481',2);ring(x,y,11,'#122c4a','#294e65',2)
       for(let i=-1;i<=1;i++)line(x-6,y+4*i,x+6,y+4*i,'#52728b',1.5)
       box(x-13,y+v*22-2,26,4,2,'#6cdce5')
     }
   }
   ring(0,0,142,null,'rgba(3,22,38,.35)',19)
   for(const r of [152,133,96,60])ring(0,0,r,null,'rgba(101,177,195,.27)',1.4)
   c.beginPath()
   for(let i=0;i<60;i++){
     const a=i*tau/60,u=Math.cos(a),v=Math.sin(a),r=i%5?140:135
     c.moveTo(u*r,v*r);c.lineTo(u*147,v*147)
   }
   c.strokeStyle='rgba(131,191,213,.32)';c.lineWidth=2;c.stroke()
   for(let i=0;i<8;i++){
     const a=t*.09+i*tau/8
     c.beginPath();c.arc(0,0,89,a,a+.34);c.strokeStyle='rgba(92,163,180,.22)';c.lineWidth=3;c.stroke()
   }
   for(const end of [-1,1]){
     const y=dir*end*197
     const locked=active||end===1&&!open
     if(locked){
       box(-95,y-12,190,24,6,'#081a28','#557289',2)
       for(let j=-4;j<=4;j++)line(j*19-4,y+6,j*19+4,y-6,lamp,5)
     }else{
       box(-67,y-14,134,28,9,'#123951')
       for(let j=0;j<2;j++){
         const h=y+dir*(j*11-5)
         line(-10,h-dir*5,0,h,mint,3);line(0,h,10,h-dir*5,mint,3)
       }
     }
   }
   if(!active){
     const y=open?0:-dir*123
     box(-80,y-17,160,34,11,ink,lamp,1.4)
     label(open?'已解锁  ·  '+(dir>0?'向下游':'向上游'):'警戒区  ·  '+b.name,0,y+1,14,lamp,true)
   }else if(b.state==='fight'&&b.spawn<=1&&b.side){
     const x=b.side*154,y=-dir*54
     ring(x,y,21,'#0c5365',mint,2)
     ring(x,y,12+9*b.spawn,null,mint,2)
     label('O₂',x,y,13,white,true)
   }
   c.restore()
 }
 function paint(s){
   const b=s.boss,t=b.clock,lit=b.after>0
   for(const h of b.hazards){
     const k=lit?1:1-b.wind/b.telegraph
     const fill=lit?'rgba(255,103,61,.68)':'rgba(255,68,55,'+(.12+k*.2)+')',outline=lit?'#fff3b5':'#ff8063'
     if(h.kind==='lane'){
       const y=b.cy-b.halfY
       box(h.x-h.w/2,y,h.w,400,3,fill,outline,1.8)
       for(const side of [-1,1])line(h.x+side*h.w*.5*(1-k),y,h.x+side*h.w*.5*(1-k),y+400,outline,lit?11:1.4)
     }else{
       ring(h.x,h.y,h.r,fill,outline,2)
       ring(h.x,h.y,Math.max(2,h.r*(1-k)),null,lit?white:amber,lit?7:1.8)
       for(const j of [-1,1]){line(h.x+j*10,h.y,h.x+j*20,h.y,outline,2);line(h.x,h.y+j*10,h.x,h.y+j*20,outline,2)}
     }
   }
   if(b.wind>0&&!b.hazards.length){
     const a=b.aim,dx=Math.cos(a),dy=Math.sin(a)
     for(let i=b.r;i<310;i+=16)line(b.x+i*dx,b.y+i*dy,b.x+(i+6)*dx,b.y+(i+6)*dy,'rgba(255,204,127,.64)',2)
     ring(b.x,b.y,b.r+7+18*b.wind,null,'#ffc87c',1.5)
   }
   creature(b,t)
   for(const u of b.bolts){
     line(u.x,u.y,u.x-u.vx*.087,u.y-u.vy*.087,'#bd3862',6)
     ring(u.x,u.y,u.r+2,'#ff4344','#ff9753',1)
     ring(u.x,u.y,u.r-.9,'#fff5b7')
   }
 }
 function hud(s,y,mid){
   const b=s.boss,p=b.hp/b.max,d=b.state==='dying',col=d?mint:color(b)
   box(12,y+55,366,52,14,'#041729','#3a5971',1.2)
   label(b.name,26,y+71,15,white,true,'left')
   label(d?'击败':title(b),153,y+71,12,col,true)
   label(Math.ceil(b.hp)+' / '+b.max,362,y+71,13,white,true,'right')
   box(26,y+85,336,12,6,'#30354c')
   if(p>0)box(26,y+85,p*336,12,6,gradient(y+85,12,b.flash?white:col,b.big&&b.phase!==3?'#bb4fbe':'#de4338'))
   if(b.big)for(const cut of [.2,.6]){
     const x=26+336*cut
     line(x,y+85,x,y+97,ink,3);line(x,y+84,x,y+88,white,2)
   }
   if(b.state==='fight'){
     const warning=b.wind>0
     const txt=warning?b.skill+'  ·  '+(b.hazards.length?'离开红区':'准备躲避'):s.noticeTime>0?s.notice:'击败守卫，靠近氧气泡补氧'
     label(txt,195,y+121,13,warning?'#ffbd83':mint,true)
     return
   }
   const ready=s.mode==='ready',shift=b.state==='shift'
   const heading=d?b.name+'已被击败':shift?(b.phase===2?'二阶段 · 雷潮':'三阶段 · 暴怒'):b.name
   const text=d?'补氧 +18%  ·  出口正在开启':shift?'击败持枪守卫，拾取弹药':ready?'拖动左摇杆开战  ·  右摇杆射击':'满氧满弹  ·  击败守卫拾取氧气泡'
   if(d&&b.progress<.58)return
   const q=mid-b.dir*(b.big?46:19)
   box(49,q-33,292,66,16,'rgba(3,18,35,.94)',col,1.5)
   label(heading,195,q-11,19,col,true)
   label(text,195,q+14,13,white,true)
 }
 return {floor,paint,hud}
}
