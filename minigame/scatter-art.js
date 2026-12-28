'use strict'
// 在枪口和各弹道的局部坐标中绘制。所有动画仅使用战斗帧的剩余寿命，
// 不改变玩家、准星、碰撞体或随机数序列。每次齐射生成枪口效果和每枚弹丸的尾迹。
module.exports=function createScatterArt(c){
 const tau=2*Math.PI,white='#fffce1',ice='#beffff',gold='#ffc94a',fire='#ff713a'
 const clamp=x=>Math.max(0,Math.min(1,x))
 function arc(x,y,r,a,b,k,w){
   c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()
 }
 function drop(x,y,r,k){
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=k;c.fill()
 }
 function bubble(x,y,r){
   arc(x,y,r,0,tau,'rgba(116,234,255,.65)',.85)
   arc(x,y,r*.78,3.54,4.88,ice,1)
 }
 // 中央粗两端薄的高光，模拟水中空化留下的短梭形气穴。
 function wake(tail,head,width,k){
   const x=head-(head-tail)*.15
   c.beginPath();c.moveTo(tail,0);c.lineTo(x,-width)
   c.quadraticCurveTo(head+width*1.5,0,x,width)
   c.closePath();c.fillStyle=k;c.fill()
 }
 // 进阶连发会同时留下多个退壳效果，后坐和护木只跟随最新一次。
 function latest(effects){
   for(let i=effects.length-1;i>=0;i--)if(effects[i].type==='scatterBurst')return effects[i]
 }
 function kick(f){
   const t=f.max-f.life
   if(t<.033)return Math.sin(t/.033*Math.PI/2)*4.6
   if(t<.185)return 4.6*Math.cos((t-.033)*22)*(1-(t-.033)/.152)**2
   return 0
 }
 function burst(f){
   const t=f.max-f.life,u=clamp(t/.19),q=1-(1-u)**2,hot=clamp(1-t/.105)
   c.save();c.translate(f.x,f.y);c.rotate(f.a)
   // 橙色双管同时喷出高亮短焰，外缘是被推开的冷色水花。
   if(hot){
     const x=38-kick(f),r=36+11*q
     const halo=c.createRadialGradient(x+8,0,2,x+8,0,r)
     halo.addColorStop(0,'#fff6be');halo.addColorStop(.32,'rgba(255,181,54,.86)')
     halo.addColorStop(1,'rgba(255,91,34,0)')
     c.globalAlpha=hot;drop(x+8,0,r,halo)
     for(let d=-1;d<=1;d+=2){
       c.save();c.translate(x,3.4*d);c.rotate(.17*d)
       const z=(.55+.45*hot)*(d<0?1:.83)
       c.scale(z,z)
       c.beginPath();c.moveTo(-2,-3);c.lineTo(9,-6);c.lineTo(4,-15)
       c.lineTo(23,-6);c.lineTo(18,-10);c.lineTo(51,0);c.lineTo(23,5)
       c.lineTo(31,12);c.lineTo(9,5);c.lineTo(3,9);c.lineTo(-2,3)
       c.closePath();c.fillStyle='#ff943a';c.fill()
       wake(-4,40,4.8,white);drop(2,0,4,white)
       c.restore()
     }
   }
   if(u<1){
     const r=16+q*45
     for(let d=-1;d<=1;d+=2){
       c.save();c.translate(27,2);c.scale(1,d)
       c.globalAlpha=(1-u)*.85
       arc(0,0,r,.19,.85,'rgba(88,227,255,.43)',6-4*u)
       arc(0,0,r,.28,.85,ice,2.5-2*u)
       arc(0,0,r*.78,.73,1.14,'#76e7ff',1.6-u)
       c.restore()
     }
   }
   // 单次齐射退出一个红铜弹壳，向右抛出后因水阻减速，逐渐下沉。
   const fade=f.life/f.max,drag=1-fade**3,sink=29*(1-fade)**2
   c.save()
   c.translate(20-24*drag+Math.sin(f.a)*sink,9+39*drag+Math.cos(f.a)*sink)
   c.rotate(.37+6.7*drag)
   c.globalAlpha=clamp(fade*2.4)
   c.fillStyle='#362433';c.fillRect(-5,-3,10,6)
   c.fillStyle='#ed5d38';c.fillRect(-4,-2,8,4)
   c.fillStyle=gold;c.fillRect(-4,-2,3,4)
   c.fillStyle=white;c.fillRect(-4,-1.5,7,1)
   c.restore()
   c.globalAlpha=fade
   for(let j=0;j<12;j++){
     const side=j%2?1:-1,spd=7+(j*31)%28
     const rise=18*(1-fade)**2
     const x=31+spd*(1-fade*fade)+j%3*3-Math.sin(f.a)*rise
     bubble(x,3+side*(5+(12+j%5*4)*drag)-Math.cos(f.a)*rise,
       (1+j%4*.7)*(.56+fade*.5))
   }
   c.restore()
 }
 function pellet(f){
   const t=f.max-f.life,i=f.i,seed=((i+21)%17)*11,range=f.range
   // 弹丸飞得越远，屏幕停留时间越长；准星两翼的弹道有少许速度差。
   const start=Math.min(32,range),v=2110-((seed*17)%310)
   const travel=(range-start)/v,d=t-travel
   const head=Math.min(range,start+v*t),tail=Math.min(head,Math.max(start,start+v*t-46-(seed%24)))
   c.save();c.translate(f.x,f.y);c.rotate(f.a);c.translate(-range,0)
   if(head>tail){
     c.globalAlpha=.90*clamp(1-d/.035)
     wake(tail,head,4.5,'rgba(255,118,47,.28)')
     wake(tail,head,2.35,fire)
     wake(tail*.75+head*.25,head,1.3,white)
   }
   if(d<.012&&range>start){
     c.globalAlpha=clamp(1-d/.012)
     drop(head,0,4.2,'#ab452d');drop(head,0,3.4,gold);drop(head+.65,-.35,2.15,white)
     arc(head,0,5.8,-.91,.91,ice,1.05)
   }
   // 气泡生成在弹丸实际经过的位置，远端逐颗浮起，避免绘制持久直线。
   const span=range-start
   for(let j=0;j<4;j++){
     const n=seed+j*31,x=start+span*(.08+.24*j+(n%13)/120)
     const q=(t-(x-start)/v)/.18
     if(span<24||q<=0||q>=1)continue
     c.globalAlpha=(1-q)*.9
     const y=(n%2?1:-1)*(1+n%5)*(1+q)
     const r=.7+(n%7)*.22
     const rise=q*q*17
     if(j===1||j===3)bubble(x-Math.sin(f.a)*rise,y-Math.cos(f.a)*rise,r)
     else drop(x-Math.sin(f.a)*rise,y-Math.cos(f.a)*rise,r,ice)
   }
   // 击中表面才向后溅射，射程耗尽时只留下余泡。近身多弹重叠时减少碎屑。
   if(f.stop&&d>=0&&d<.158&&range>12){
     c.translate(range,0)
     const q=d/.158,fade=1-q,hit=f.stop==='hit'
     c.globalAlpha=fade
     if(q<.42){
       drop(0,0,6*fade,hit?'#ff9f48':'#75d9fc')
       drop(0,0,3.6*fade,white)
     }
     for(let j=0;j<(range<46?1:3);j++){
       const distance=12+((seed*5+j*19)%18)
       const a=(j-1)*.74+.13*(seed%7-3)
       c.save();c.rotate(Math.PI+a)
       const x=distance*(1-fade**3)
       wake(Math.max(0,x-12*fade),x,1.55*fade,hit?gold:ice)
       c.restore()
     }
   }
   c.restore()
 }
 return {burst,pellet,kick,latest}
}
