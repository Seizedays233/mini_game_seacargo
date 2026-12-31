'use strict'
// 货箱按地面的滑行位置判定，炭球只在固定的落点爆开。两者都用 s.darts，
// 切房、复活、暂停和已出膛后击败发射者的行为与普通敌弹保持一致。
const {enemies:units}=require('./studio-stats')
const {clearLane}=require('./armed')
const {cos,sin,hypot,min,max,atan2}=Math
const gap=.14,backTime=.38,stoke=.21,ventTime=.78,blastAt=.43
const steamReach=158,steamAngle=.81,coalTime=.68
const cargoAngles=[0,-1.04,1.04],cargoRadius=16,cargoSpeed=388,cargoReach=224
const coalRadius=35,coalReach=262
const rushLength=range=>min(168,max(0,range-48))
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
   if(dist>320&&e.hp===e.max)return
   const a=atan2(dy,dx)
   if(clearLane(e,a,5,dist,blocked)<dist-1e-6)return
   e.angle=a
   // 把蓄力和第一轮攻击都留在可见画面内，给横向避让留出时间。
   if(dist>232||Math.abs(dx+40*s.lookX)>168||Math.abs(dy+62*s.lookY)>204){
     // 超出视野先游近再起手，避免隔着半个屏幕挨打不还手。
     if(hypot(e.x-e.ox,e.y-e.oy)<260){
       const v=dt*(truck?u.speed:51)
       slide(e,cos(a)*v,sin(a)*v)
     }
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
     state(e,'rush',rushLength(e.range)/u.rush)
     sound('attack')
   }else{state(e,'kiln',0);e.rounds=3}
 }
 if(e.state==='rush'){
   const travel=u.rush*min(dt,max(0,e.wait+dt))
   if(slide(e,travel*x,travel*y)||powder.strike(e,'enemy')||e.wait<=1e-8){
     state(e,'unload',.16);e.rounds=3
     sound('chainDrop')
   }
   return
 }
 if(e.state==='unload'){
   if(e.wait>1e-8)return
   const index=3-e.rounds
   // 正中压退，左右两箱分叉封住平移路线，绕到车尾即可避开整扇。
   const a=e.angle+cargoAngles[index]
   s.darts.push({cargo:true,x:e.x,y:e.y,r:cargoRadius,a:atan2(sin(a),cos(a)),index,
     range:cargoReach,speed:cargoSpeed,life:1.1,inCut:e.inCut})
   sound('load')
   if(--e.rounds)e.wait=gap
   else state(e,'reverse',backTime)
   return
 }
 if(e.state==='reverse'){
   if(slide(e,-x*152*dt,-y*152*dt)||e.wait<=1e-8)rest(e)
   return
 }
 if(e.state==='kiln'){
   if(e.wait>1e-8)return
   const index=3-e.rounds
   // 首颗压脚下，第二颗拦截泳向，最后一颗再瞄一次。每颗离炉后落点固定。
   const side=index===1?62:0
   const moving=hypot(s.mx,s.my)>.05
   const vx=dx+side*(moving?s.mx:-y),vy=dy+side*(moving?s.my:x)
   const a=atan2(vy,vx),reach=min(coalReach,max(52,hypot(vx,vy)))
   const d=clearLane(e,a,5,reach,blocked)
   if(d>=38){
     // 从对应的炉口抛出，旋转和左右镜像与绘制保持一致。
     const along=(index*10-12)*e.r/26,across=(x<0?1:-1)*(20+index*1.6)*e.r/26
     s.darts.push({cinder:true,x:e.x+cos(a)*d,y:e.y+sin(a)*d,fromX:e.x+x*along-y*across,fromY:e.y+y*along+x*across,
       a,r:coalRadius,index,life:coalTime,inCut:e.inCut})
     sound('barrage')
   }
   if(--e.rounds)e.wait=stoke
   else{state(e,'vent',ventTime);e.puffed=false;e.angle=atan2(dy,dx)}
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
function exposed(e){
 return e.state==='rest'||(e.type===10?e.state==='unload'||e.state==='reverse':e.state==='vent')
}
function impact(e,n,shot){
 if(!shot)return n
 const open=exposed(e)
 if(e.type===11&&open)n=Math.round(n*units[11].weak)
 // 普通弹丸按原伤害结算。同一发的高额爆发由甲壳逐渐吸收，卸货和散热时放宽。
 const hp=units[e.type].hp,base=hp*(open?.40:.21),span=hp*(open?.36:.12)
 const hits=shot.eliteHits,prior=hits?.[e.id]||0
 if(hits)hits[e.id]=prior+n
 if(prior+n<=base)return n
 const start=max(0,prior-base),end=prior+n-base
 const dealt=Math.max(1,Math.round(n-(end-start)+span*(end/(span+end)-start/(span+start))))
 if(dealt<n&&!e.training)e.armorFlash=e.phase+.11
 return dealt
}
module.exports={step,round,impact,exposed,gap,backTime,stoke,ventTime,blastAt,steamReach,steamAngle,coalTime,
 cargoAngles,cargoRadius,cargoSpeed,cargoReach,coalRadius,coalReach,rushLength}
