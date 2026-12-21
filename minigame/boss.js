'use strict'
// 关底场地与最后一段主路共用世界坐标。转阶段、登场和退场都按游戏帧计时。
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const tau=Math.PI*2
function createEncounter(s,{sound,music,notice,hurt,controlsOff,effect}){
 function setup(){
   const big=s.level===4
   if(!big&&s.level!==2){s.boss=null;return}
   const dir=big?1:-1,cx=s.goal.x,cy=s.goal.y-dir*365,max=big?330:172
   s.boss={big,dir,cx,cy,halfX:180,halfY:200,x:cx,y:cy+dir*96,r:big?68:39,
     name:big?'深渊灯母':'礁甲钳王',phase:1,hp:max,max,active:false,state:'waiting',
     progress:0,time:0,clock:0,flash:0,wind:0,bolts:[],hazards:[],serial:0,spawn:1.45,step:0}
 }
 function cut(b,state,span){
   b.state=state;b.progress=0;b.span=span;b.wind=0;b.volley=null;b.skill=''
   b.bolts.length=b.hazards.length=0;s.shots=[];s.darts=[];s.effects=[]
   s.p.dash=0;s.knock=0;s.noticeTime=0;s.flash=0
   // 转阶段保留摇杆方向，让玩家不必重新按下。
   if(state!=='shift')controlsOff()
   sound(state==='dying'?'bossFall':'bossCall')
 }
 function enter(preview=false){
   const b=s.boss
   if(!b||b.state!=='waiting')return
   b.active=true
   b.route={items:s.items,enemies:s.enemies}
   s.enemies=[];s.items=[]
   const p=s.p
   Object.assign(p,{x:b.cx,y:b.cy-b.dir*150,face:b.dir*Math.PI/2,angle:b.dir*Math.PI/2,boost:0,inv:0})
   s.air=100;s.protected=false;s.ammo=s.capacity.slice();s.owned.fill(true);s.weapon=1
   s.cd.fill(0);s.reload=s.findLeft=s.pickupTime=0;s.lastGun=-1
   cut(b,'intro',1.85)
   if(!preview)music()
 }
 function hit(n){
   const b=s.boss
   if(!b||b.state!=='fight'||n<=0)return
   const floor=b.big?[0,.6,.2,0][b.phase]*b.max:0
   b.hp=Math.max(floor,b.hp-n);b.flash=.075
   if(b.hp>floor)return
   b.flash=0
   if(b.hp===0){
     s.kills++;s.enemies=[];cut(b,'dying',b.big?2.55:1.95)
   }else{
     b.phase++;b.step=0
     cut(b,'shift',1.48)
     // 射线消退，小兵取消冲撞，给下一轮留出反应时间。
     for(const e of s.enemies){e.state='rest';e.wait=1.3}
   }
 }
 function leave(b){
   b.active=false;b.state='dead'
   s.enemies=b.route.enemies;s.items=b.route.items;b.route=null
   s.p.inv=1.2;s.lookX=0;s.lookY=b.dir
   s.air=Math.min(100,s.air+18)
   effect('pop',s.p.x,s.p.y,'#7affdf',.5,53)
   notice('闸门已开，向'+(b.dir>0?'下':'上')+'游往'+s.goal.name,2.8)
   music();sound('oxygen')
 }
 function spawn(b){
   if(s.enemies.length>=(b.big?3:2))return
   // 远离潜水员的一侧亮起舱灯，再放出守卫；同屏数量和掉落均有上限。
   const side=b.side,bx=b.cx+side*154,by=b.cy-b.dir*54
   const type=b.big&&b.phase>1&&b.serial%3===2?3:0
   // 轮流派出武装守卫和冲锋守卫，补给由玩家打落和拾取。
   const gun=(b.big?[2,null,1,null,3,null,1,null]:[1,null,2,null])[b.serial%(b.big?8:4)]
   const hp=s.units[type][1],id=10000+b.serial++
   s.enemies.push({x:bx,y:by,ox:bx,oy:by,r:s.units[type][2],id,hp,max:hp,type,gun,group:-1,reinforcement:true,
     state:'rest',wait:.55,freeze:0,flash:0,phase:0,angle:side>0?Math.PI:0})
   effect('pop',bx,by,'#76ffd8',.45,31)
 }
 const attacks={
   claw:['钳击','碎礁散射','双钳重击','刺环'],
   one:['扇形弹幕','落雷','星环','触须横扫'],
   two:['雷幕','交错弹幕','连环落雷','双重星环'],
   three:['螺旋弹幕','雷狱','追猎','暴雨']
 }
 function windup(b){
   const list=!b.big?attacks.claw:[null,attacks.one,attacks.two,attacks.three][b.phase]
   b.skill=list[b.step++%list.length]
   const q=b.skill,p=s.p
   b.aim=Math.atan2(p.y-b.y,p.x-b.x)
   b.wind=b.telegraph=([0,.92,.84,.74][b.phase])
   const blast=(x,y,r)=>b.hazards.push({kind:'blast',x,y,r})
   const lane=(x,w)=>b.hazards.push({kind:'lane',x,w})
   if(q==='钳击'||q==='落雷')blast(p.x,p.y,44)
   if(q==='双钳重击'||q==='连环落雷'){
     blast(p.x,p.y,45)
     blast(b.cx+(p.x>=b.cx?-1:1)*88,p.y-b.dir*34,43)
   }
   if(q==='触须横扫')lane(p.x,76)
   if(q==='雷幕'||q==='雷狱'){
     const sign=p.x>=b.cx?-1:1
     lane(p.x,54);lane(b.cx+sign*104,54)
     if(q==='雷狱')lane(b.cx-sign*136,48)
   }
   if(b.hazards.length)b.wind=b.telegraph=b.phase===3 ? .96 : 1.13
 }
 function bolt(b,a,speed){
   const vx=Math.cos(a),vy=Math.sin(a)
   b.bolts.push({x:b.x+vx*b.r*.77,y:b.y+vy*b.r*.77,vx:vx*speed,vy:vy*speed,r:b.phase===3?5.5:5})
 }
 function burst(b){
   const v=b.volley,i=v.i++,a=b.aim,phase=b.phase
   const speed=b.big?[0,122,143,161][phase]:119
   if(v.ring){
     for(let j=0;j<v.n;j++)bolt(b,a+j*tau/v.n+i*v.spin,speed*.83)
   }else{
     for(let j=0;j<v.n;j++)bolt(b,a+(j-(v.n-1)/2)*v.spread+i*v.spin,speed)
   }
   if(i===0||v.gap>=.35)sound('barrage')
   if(v.i===v.count)b.volley=null
   else v.wait=v.gap
 }
 function release(b){
   const damage=b.big?[0,8,11,14][b.phase]:7
   if(b.hazards.length){
     for(const h of b.hazards){
       const p=s.p
       if(h.kind==='lane'?Math.abs(p.x-h.x)<h.w/2+p.r:dist(h,p)<h.r+p.r)hurt(damage+3)
     }
     b.after=.32;sound('barrage')
   }else{
     // 弹数、波数、每波间隔、转角、扇面间距；环形弹按整圆等分。
     const [n,count,gap,spin,spread]={
       '碎礁散射':[5,1,0,0,.31],'刺环':[11,1,0,0,0],
       '扇形弹幕':[7,1,0,0,.24],'星环':[15,1,0,0,0],
       '交错弹幕':[6,2,.48,.14,.31],'双重星环':[12,2,.55,.26,0],
       '螺旋弹幕':[6,6,.21,.17,0],'追猎':[3,3,.28,-.16,.34],'暴雨':[9,2,.43,.15,.3]
     }[b.skill]
     b.volley={n,count,gap,spin,spread,ring:!spread,i:0};burst(b)
   }
   b.cooldown=b.big?[0,1.83,1.53,1.35][b.phase]:1.94
 }
 function step(dt){
   const b=s.boss
   b.clock+=dt
   if(b.state!=='fight'){
     b.progress=Math.min(1,b.progress+dt/b.span)
     if(b.progress>=1-1e-8){
       if(b.state==='dying')leave(b)
       else{
         b.state='fight';b.cooldown=.72;b.progress=1;s.p.inv=.85
         b.spawn=Math.min(b.spawn,1.5)
       }
     }
     return false
   }
   b.time+=dt;b.flash=Math.max(0,b.flash-dt)
   if(b.after>0){b.after-=dt;if(b.after<=0)b.hazards.length=0}
   if(b.spawn>1&&b.spawn-dt<=1)b.side=s.p.x>b.cx?-1:1
   if((b.spawn-=dt)<=0){
     spawn(b)
     b.spawn=b.big?[0,3.55,3.15,2.85][b.phase]:4.1
   }
   if(b.wind>0){
     b.wind=Math.max(0,b.wind-dt)
     if(!b.wind)release(b)
   }else if(b.volley){
     if((b.volley.wait-=dt)<=0)burst(b)
   }else{
     b.motion=(b.motion||0)+dt*(b.big ? .83 : 1.23)
     b.x=b.cx+Math.sin(b.motion)*(b.big?53:93)
     b.y=b.cy+b.dir*(96+Math.sin(b.motion*1.78)*13)
     if((b.cooldown-=dt)<=0)windup(b)
   }
   for(const u of b.bolts){
     u.x+=dt*u.vx;u.y+=dt*u.vy
     if(dist(u,s.p)<s.p.r+u.r){hurt(b.big?[0,8,11,14][b.phase]:7);u.done=true}
   }
   b.bolts=b.bolts.filter(u=>!u.done&&Math.abs(u.x-b.cx)<b.halfX&&Math.abs(u.y-b.cy)<b.halfY)
   const p=s.p,d=dist(p,b),radius=b.r+p.r
   if(d<radius){
     hurt(b.big?8+b.phase*3:9)
     const a=Math.atan2(p.y-b.y,p.x-b.x)
     p.x=clamp(b.x+Math.cos(a)*radius,b.cx-b.halfX+p.r,b.cx+b.halfX-p.r)
     p.y=clamp(b.y+Math.sin(a)*radius,b.cy-b.halfY+p.r,b.cy+b.halfY-p.r)
   }
   return true
 }
 return {setup,enter,step,hit}
}
module.exports=createEncounter
