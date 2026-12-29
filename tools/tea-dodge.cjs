'use strict'
// 只读本帧画出来的预警、增援和飞弹。决策间隔、抖枪、换弹和射击由航程脚本处理。
const tea=require('../minigame/tea-battle')
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])
directions.push([0,0])
const {abs,hypot,min,max}=Math
const clamp=(x,h)=>min(h,max(-h,x))
function warning(e,x,y){
 const dx=x-e.x,dy=y-e.y
 switch(e.kind){
 case 'rack':return max(abs(dy)-47,abs(x-e.gap)<32?32-abs(x-e.gap):-100)
 case 'belt':return abs(dy)-28
 case 'carousel':return max(13-hypot(x-e.px,y-e.py),hypot(x-e.px,y-e.py)-112)
 case 'kiln':return hypot(max(0,abs(dx)-19),max(0,abs(dy)-19))-14
 case 'skip':return hypot(dx,dy)-e.reach-14
 case 'blend':{
   const i=Math.floor(dx/60),j=Math.floor(dy/(400/6))
   const gap=min(30-abs(dx-(i+.5)*60),(200/6)-abs(dy-(j+.5)*(400/6)))
   return ((i+j)&1)===e.parity?-gap-1:gap
 }
 default:return hypot(dx,dy)-e.r-9
 }
}
module.exports=function dodge(s,step,d,style,primary){
 const b=s.boss,p=s.p
 if(!b?.tea)return step
 const safe=style===4,casual=style===3
 const marks=[]
 tea.field(b,e=>{
   if(e.k===1&&!e.hot||e.kind==='carousel'&&e.id!==0)return
   marks.push(e)
 })
 const enemies=s.enemies.filter(o=>o.hp>0&&o.reinforcement)
 const guard=enemies[0],immune=s.immunity(),stuck=tea.trapped(b)
 const shots=s.darts.filter(o=>d(o)<(casual?80:safe?185:140)).map(o=>{
   const v=o.v??(o.burst?200:178)
   return {x:o.x,y:o.y,vx:v*Math.cos(o.a),vy:v*Math.sin(o.a),r:o.r+9}
 })
 const loot=s.items.filter(o=>!o.gone&&(o.kind==='bubble'&&s.air<76||
   o.dropped&&s.ammo[o.gun]<s.capacity[o.gun]))
 const target=guard&&(d(guard)<115||s.air<58||tea.room(b)===0)?guard:b
 const gun=s.guns[s.weapon]??primary
 const range=gun===4?110:gun===6?130:178
 const speed=96*(s.gear.speed??1),margin=safe?10:casual?3:7
 // 横向行李传送带之间留有细缝。看到灯亮时先找最近的缝，抵达后松摇杆。
 const belts=marks.filter(e=>e.kind==='belt')
 let lane=null
 if(belts.length>=2&&!casual){
   const candidates=[belts[0].y-40,...belts.map(e=>e.y+36)]
   lane=candidates.filter(y=>abs(y-b.cy)<b.halfY-p.r&&abs(y-b.y)>b.r+p.r+6)
     .sort((a,c)=>abs(a-p.y)-abs(c-p.y))[0]??null
 }
 let best=Infinity,answer=step
 // 先游开。只有游动来不及或被扣住时才用冲刺。
 for(const dash of [false,true]){
   if(dash&&(p.boost||s.air<=s.dashRules.cost+2||!stuck&&(immune||best<210)))break
   for(let i=0;i<directions.length;i+=safe?1:2){
     const [dx,dy]=directions[i]
     if(!dx&&!dy&&dash)continue
     const dist=t=>dash?min(t,.22)*500+max(0,t-.22)*speed:speed*t
     const X=t=>b.cx+clamp(p.x-b.cx+dist(t)*dx,b.halfX-p.r)
     const Y=t=>b.cy+clamp(p.y-b.cy+dist(t)*dy,b.halfY-p.r)
     const u=X(.39),v=Y(.39)
     const near=hypot(u-b.x,v-b.y)
     let score=abs(near-range)*.51+abs(u-b.cx)*.11+max(0,v-b.cy-20)*.5
     if(lane!=null)score+=abs(Y(.18)-lane)*5
     score-=10*(dx*s.mx+dy*s.my)
     if(loot.length)score+=min(...loot.map(o=>hypot(o.x-u,o.y-v)))*(s.air<52?.87:.35)
     if(stuck&&!dash)score+=2000
     if(dash)score+=65
     const inv=dash?.34:immune
     let worst=100
     for(const t of [.11,.22,.34,.48,.62]){
       const x=X(t),y=Y(t)
       worst=min(worst,hypot(x-b.x,y-b.y)-b.r-p.r-8)
       if(t<inv)continue
       for(const o of shots)worst=min(worst,hypot(x-o.x-o.vx*t,y-o.y-o.vy*t)-o.r)
       if(guard){
         const travel=guard.state==='rush'?(guard.type===3?410:235)*t:0
         worst=min(worst,hypot(x-guard.x-travel*Math.cos(guard.angle),y-guard.y-travel*Math.sin(guard.angle))-guard.r-p.r)
       }
       for(const e of marks){
         if(e.kind==='belt'&&lane!=null){
           if(e.hot&&abs(x-e.x-e.dir*300*t)<38)worst=min(worst,abs(y-e.y)-28)
           continue
         }
         if(!e.hot&&t<min(.62,(1-e.k)*.78))continue
         const gap=warning(e,x,y)
         worst=min(worst,gap)
       }
     }
     score+=max(0,margin-worst)*4+max(0,2-worst)*54
     if(score<best){best=score;answer={move:[dx,dy],dash,e:target}}
   }
 }
 return answer
}
