'use strict'

const {chargeTime}=require('./arsenal')

// 按实际武器 ID 取固定初级参数，不经过玩家改装、暴击或插件计算。增援兵进一步减伤。
const guns=[
 {range:215,v:170,r:4,damage:7,light:5,rest:1.60,shots:1},
 {range:225,v:195,r:4,damage:5,light:3,rest:2.10,shots:3},
 {range:250,v:230,r:5,damage:12,light:8,rest:2.45,shots:1},
 {range:220,v:155,r:7,damage:9,light:6,rest:2.80,shots:1},
 {range:190,v:165,r:3,damage:5,light:3,rest:2.55,shots:1},
 {range:245,v:245,r:6,damage:12,light:8,rest:2.20,shots:1,windup:.95},
 {range:156,v:185,r:7,damage:7,light:4,rest:3.10,shots:1}
]

// 以敌人中心为起点，按弹丸实际半径测到第一处遮挡。穿甲弹也受地形限制。
function clearLane(e,angle,r,limit,blocked){
 const ux=Math.cos(angle),uy=Math.sin(angle),probe={x:e.x,y:e.y,r}
 let len=0
 while(len<limit){
   const d=Math.min(len+4,limit)
   probe.x=e.x+ux*d;probe.y=e.y+uy*d
   if(blocked(probe))break
   len=d
 }
 return len
}

// 静止时的枪口位置和弹丸显现位置共用同一段距离。仅用于绘制，不改变命中检测。
function muzzle(e){return e.r+16}
function fire(e,s,gun,sound,blocked){
 // 霰弹的每一条射线单独测距，外侧两颗会提前碰到弯道和掩体。
 const fan=e.gun===4?2:0
 for(let i=-fan;i<=fan;i++){
   const a=e.angle+i*Math.PI/18
   const range=i?clearLane(e,a,gun.r,gun.range,blocked):e.lane
   if(!range)continue
   const b={x:e.x,y:e.y,a,gun:e.gun,r:gun.r,life:range/gun.v,v:gun.v,
     damage:e.reinforcement?gun.light:gun.damage,inCut:e.inCut,range,
     muzzleRange:Math.max(0,range-muzzle(e))}
   if(e.gun===5)b.charge=chargeTime
   if(e.gun===6)Object.assign(b,{back:false,origin:{x:e.x,y:e.y},hit:false})
   s.darts.push(b)
 }
 e.fireFlash=.08
 sound(e.gun===3?'barrage':e.gun===4?'scatter':e.gun===5?'charged':e.gun===6?'disc':'sting')
 e.rounds--
 e.state=e.rounds?'burst':'rest'
 e.wait=e.rounds?.20:gun.rest+(e.reinforcement?1:0)
}

module.exports=function armed(e,s,dt,{blocked,slide,sound}){
 const gun=guns[e.gun],guard=e.reinforcement
 if(e.state==='rest'){
   e.rounds=0
   if(e.wait>1e-8)return
   e.state='patrol'
 }
 const p=s.p,dx=p.x-e.x,dy=p.y-e.y,dist=Math.hypot(dx,dy)
 if(e.state==='burst'||e.state==='charge'){
   if(e.wait>1e-8)return
   // 只复查目标是否退到射程外或躲进掩体。横移和冲刺不会改变整轮弹道。
   if(dist>gun.range||clearLane(e,Math.atan2(dy,dx),gun.r,dist,blocked)<dist){
     e.state='rest';e.wait=.55;e.rounds=0
     return
   }
   return fire(e,s,gun,sound,blocked)
 }

 // 支路守卫只在哨位附近移动。首领房间内由 slide 约束到房间边界。
 const angle=Math.atan2(dy,dx),home=Math.hypot(e.x-e.ox,e.y-e.oy)
 const lane=guard||dist<=gun.range+85?clearLane(e,angle,gun.r,Math.max(dist,gun.range),blocked):0
 const sight=dist>0&&lane>=dist
 const inFrame=guard||!s.sea||Math.abs(dx+40*s.lookX)<=178&&Math.abs(dy+62*s.lookY)<=210
 if(sight&&inFrame&&dist<=gun.range&&dist>e.r+p.r&&!p.dash&&e.wait<=1e-8){
   e.angle=angle;e.lane=lane;e.rounds=gun.shots
   if(gun.windup){e.state='charge';e.wait=gun.windup;return}
   return fire(e,s,gun,sound,blocked)
 }
 if(sight){
   e.angle=angle
   if(dist>gun.range||!inFrame){
     const reach=guard?Infinity:e.inCut?42:96
     const d=Math.min((guard?45:37)*dt,Math.max(0,reach-home))
     if(d>0)slide(e,dx/dist*d,dy/dist*d)
   }
   return
 }
 const tx=e.ox+Math.sin(e.phase*1.2+e.id)*20,ty=e.oy+Math.sin(e.phase*.8+e.id)*9
 const x=tx-e.x,y=ty-e.y,k=Math.min(1,24*dt/Math.max(1,Math.hypot(x,y)))
 if(x*x+y*y>1)e.angle=Math.atan2(y,x)
 slide(e,x*k,y*k)
}
module.exports.clearLane=clearLane
module.exports.muzzle=muzzle
module.exports.windTime=guns[5].windup
