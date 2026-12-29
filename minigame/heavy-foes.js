'use strict'
// 货箱按地面的滑行位置判定，炭球只在固定的落点爆开。两者都用 s.darts，
// 切房、复活、暂停和已出膛后击败发射者的行为与普通敌弹保持一致。
const {enemies:units}=require('./studio-stats')
const {clearLane}=require('./armed')
const {cos,sin,hypot,min,max,atan2}=Math
const gap=.18,backTime=.42,stoke=.26,ventTime=.68,blastAt=.31
const steamReach=100,steamAngle=.66,coalTime=.77
function state(e,name,time){e.state=name;e.wait=time}
function rest(e){state(e,'rest',units[e.type].cool)}
function step(e,s,dt,api,dx,dy,dist){
 const u=units[e.type],truck=e.type===10,p=s.p
 const {hurt,slide,blocked,powder,sound}=api
 if(dist<e.r+p.r)hurt(u.touch,e)
 if(e.state==='rest'){
   if(e.wait>1e-8)return
   e.state='patrol'
 }
 if(e.state==='patrol'){
   if(dist>290)return
   const a=atan2(dy,dx)
   if(clearLane(e,a,5,dist,blocked)<dist-1e-6)return
   e.angle=a
   // 把蓄力和第一轮攻击都留在可见画面内，给横向避让留出时间。
   if(dist>(truck?201:232)||Math.abs(dx+40*s.lookX)>174||Math.abs(dy+62*s.lookY)>209){
     if(truck&&hypot(e.x-e.ox,e.y-e.oy)<95)slide(e,cos(a)*dt*u.speed,sin(a)*dt*u.speed)
     return
   }
   state(e,'wind',u.wind)
   e.range=dist
   sound(truck?'gateLock':'fuse')
   return
 }
 const x=cos(e.angle),y=sin(e.angle)
 if(e.state==='wind'){
   if(e.wait>1e-8)return
   if(truck){
     state(e,'rush',min(102,max(24,e.range-65))/u.rush)
     sound('attack')
   }else{state(e,'kiln',0);e.rounds=3}
 }
 if(e.state==='rush'){
   if(slide(e,u.rush*x*dt,u.rush*y*dt)||powder.strike(e,'enemy')||e.wait<=1e-8){
     state(e,'unload',.10);e.rounds=3
     sound('chainDrop')
   }
   return
 }
 if(e.state==='unload'){
   if(e.wait>1e-8)return
   const index=3-e.rounds
   // 先滑出最远的一箱。后两箱在同一路线上依次刹停，横向留出闪避通道。
   s.darts.push({cargo:true,x:e.x,y:e.y,r:9,a:e.angle,index,range:179-52*index,
     speed:330-48*index,life:1.1,inCut:e.inCut})
   sound('load')
   if(--e.rounds)e.wait=gap
   else state(e,'reverse',backTime)
   return
 }
 if(e.state==='reverse'){
   if(slide(e,-x*86*dt,-y*86*dt)||e.wait<=1e-8)rest(e)
   return
 }
 if(e.state==='kiln'){
   if(e.wait>1e-8)return
   const index=3-e.rounds
   // 三次投射锁定点炉时的方向，第二颗落在当时的玩家位置，绝不追踪。
   const d=clearLane(e,e.angle,5,min(262,max(52,e.range+(index-1)*54)),blocked)
   if(d>=38){
     s.darts.push({cinder:true,x:e.x+x*d,y:e.y+y*d,fromX:e.x+x*index*8,fromY:e.y+y*index*8,
       a:e.angle,r:26,index,life:coalTime,inCut:e.inCut})
     sound('barrage')
   }
   if(--e.rounds)e.wait=stoke
   else{state(e,'vent',ventTime);e.puffed=false}
   return
 }
 if(e.state==='vent'){
   if(!e.puffed&&e.wait<=ventTime-blastAt){
     e.puffed=true
     sound('gillVent')
     if(dist<=steamReach+s.bulletRadius&&dx*x+dy*y>=dist*cos(steamAngle)&&
       clearLane(e,atan2(dy,dx),3,dist,blocked)>=dist-1e-6)hurt(u.vent,e)
   }
   if(e.wait<=1e-8)rest(e)
 }
}
function round(b,s,dt,{hurt,powder,blocked,effect,visible}){
 b.life-=dt
 if(!visible(b)){b.life=0;return}
 const unit=units[b.cargo?10:11]
 if(b.cargo){
   const d=min(b.range,b.speed*dt)
   b.x+=d*cos(b.a);b.y+=d*sin(b.a);b.range-=d
   b.speed=max(90,b.speed-220*dt)
   if(blocked(b)||powder.strike(b,'enemy'))b.life=0
   else if(b.range>0&&hypot(s.p.x-b.x,s.p.y-b.y)<s.bulletRadius+b.r){
     hurt(unit.projectile,b.a+Math.PI,unit.name)
     b.life=0
   }
   if(b.range<=1e-6)b.life=0
   if(b.life<=0)effect('pop',b.x,b.y,['#ff9165','#ffd766','#7abaff'][b.index],.24,21)
 }else if(b.life<=0){
   const dx=s.p.x-b.x,dy=s.p.y-b.y,d=hypot(dx,dy)
   if(d<b.r+s.bulletRadius&&clearLane(b,atan2(dy,dx),2,d,blocked)>=d-1e-6)hurt(unit.projectile,b,unit.name)
   powder.wave(b,b.r,'enemy')
   effect('pop',b.x,b.y,'#ff9843',.28,b.r)
   for(let i=0;i<8;i++)effect('spark',b.x,b.y,i%2?'#fff6ae':'#ff702f',.32,2+i%2,{a:i*Math.PI/4,v:65+i*5})
 }
}
function impact(e,n,shot){
 return e.type===11&&shot&&(e.state==='rest'||e.state==='vent')?Math.round(n*units[11].weak):n
}
module.exports={step,round,impact,gap,backTime,stoke,ventTime,blastAt,steamReach,steamAngle,coalTime}
