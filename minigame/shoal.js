'use strict'
// 关卡和创作台里保存的是原有守卫。地形、武装、机关和侧翼落位后再按相邻鱼点补群，
// 不改守卫编号，不复制枪、触发器和清场奖励，也不消耗地图或升级卡的随机序列。
const {base}=require('./channels')
const near=(a,b,r)=>(a.x-b.x)**2+(a.y-b.y)**2<r*r
const specified=e=>Number.isInteger(e.schoolSize)&&e.schoolSize>=5&&e.schoolSize<=8
const route=edge=>edge?.branch||edge?.cut||null

function count(s,e){
 if(specified(e))return e.schoolSize
 let n=(s.rogue?.seed||0)^Math.imul(s.level+1,2654435761)^Math.imul(e.id+1,2246822519)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 const draw=(n^(n>>>15))>>>0
 // 海沟前两关的主路和岔路布点密集，优先小群，给低星武器留些空隙。
 return 5+(s.level===5||s.level===6?Math.floor((draw%16)**2/64):draw%4)
}

// 补位鱼和随机航线原先增加的侧翼都是轻型鱼，初级铆钉枪一发就能打掉。
const lightHP=e=>Math.max(1,Math.round(e.max*.43))
function companion(lead,id,p,index){
 const hp=lightHP(lead)
 return {...p,ox:p.x,oy:p.y,id,hp,max:hp,type:5,r:lead.r,angle:lead.angle,
   schoolId:lead.schoolId,schoolMate:true,schoolBubble:index===3&&!lead.reinforcement,
   group:-1,inCut:lead.inCut,reinforcement:lead.reinforcement,areaId:lead.areaId,
   state:'rest',wait:lead.reinforcement?.55+.8*index:.32*index,phase:0,freeze:0,flash:0}
}

function clear(s,p,r){
 if(!base(s,p.x,p.y,r+3,'enemy')||near(p,s.home,206)||near(p,s.goal,206))return false
 for(const w of s.walls){
   if(w.axis){
     const x=p.x-w.x,y=p.y-w.y
     if(Math.abs(x*w.axis.ux+y*w.axis.uy)<r+12&&Math.abs(x*w.axis.uy-y*w.axis.ux)<w.half+r)return false
   }else if(near(p,{x:Math.max(w.x,Math.min(p.x,w.x+w.w)),y:Math.max(w.y,Math.min(p.y,w.y+w.h))},r+5))return false
 }
 return !s.enemies.some(e=>near(p,e,r+e.r+5))&&!s.items.some(t=>near(p,t,r+17))&&
   !s.barrels.some(t=>near(p,t,r+t.r+8))&&!s.pumps.some(t=>near(p,t,r+31))&&!s.sea?.zones?.some(t=>near(p,t,r+37))
}

// 以原鱼群的中心向外逐圈找空位。错列的鱼阵保留一侧泳道，不从捷径跨墙补到主路。
function fill(s,fish,edge,size,nextId,lanes){
 const lead=fish[0],{ux,uy}=edge||{ux:0,uy:-1}
 const x=fish.reduce((n,e)=>n+e.x,0)/fish.length,y=fish.reduce((n,e)=>n+e.y,0)/fish.length
 const lateral=edge?(y-edge.a.y)*ux-(x-edge.a.x)*uy:0
 const side=Math.sign(lateral)||1
 const cut=route(edge)
 const light=s.level===8&&s.lure
 const first=light&&edge===s.sea.main[0]
 const last=first&&Math.max(...fish.map(e=>s.sea.locate(e).d))
 let added=0
 function tryPoint(u,v){
   const p={x:x+ux*u-uy*v,y:y+uy*u+ux*v}
   if(edge&&side*(lateral+v)<-edge.r+47)return
   for(const lane of lanes){
     const dx=p.x-lane.x,dy=p.y-lane.y
     if(Math.abs(dx*lane.ux+dy*lane.uy)<112&&Math.abs(dy*lane.ux-dx*lane.uy)<28)return
   }
   if(!clear(s,p,lead.r))return
   const loc=s.sea?.locate(p)
   if(route(loc?.edge)!==cut||s.boss&&loc?.remain<590)return
   // 盐湖第一群止于原有最后一条鱼的位置，留足初遇阅读和星灯急报的距离。
   if(light&&(near(p,light,390)||first&&loc.d>last))return
   const mate=companion(lead,nextId++,p,++added)
   s.enemies.push(mate);fish.push(mate)
 }
 for(let k=0;k<=6&&fish.length<size;k++){
   for(let i=-k;i<=k&&fish.length<size;i++){
     for(let j=-k;j<=k&&fish.length<size;j++){
       if(Math.max(Math.abs(i),Math.abs(j))===k)tryPoint(30*i+(j%2)*15,side*27*j)
     }
   }
 }
 if(fish.length<size){
   const where=lead.areaId||'鱼点 '+lead.id
   // 人工布防过密时不挤进墙体，也不删掉绑定清场奖励或掉落的关键守卫。
   const skip=fish.length<5&&!fish.some(e=>e.group>=0||s.items.some(t=>t.guardId===e.id))
   const hint=skip?'空间不足 5 条，已跳过该群':'仅放下 '+fish.length+' / '+size+' 条'
   ;(s.mapNotices??=[]).push(where+' 的雪鳞鱼群'+hint+'，请移到开阔水域或减少周边布防')
   if(skip)for(const e of fish)s.enemies.splice(s.enemies.indexOf(e),1)
 }
 for(const e of fish)e.schoolSize=fish.length
 return nextId
}

// 肉鸽的额外侧翼总给对面留出一条路，鱼群和守桶补兵都沿用这条避让区。
function flankLanes(s){
 return s.enemies.filter(e=>e.flank).map(e=>{
   const {edge,u}=s.sea.locate(e),{ux,uy,a,r}=edge
   const off=Math.sign((e.y-a.y)*ux-(e.x-a.x)*uy)*(r-26)
   return {x:a.x+u*ux+off*uy,y:a.y+u*uy-off*ux,ux,uy}
 })
}
function build(s){
 const pending=s.enemies.filter(e=>e.type===5&&!e.training&&e.schoolId==null)
 if(!pending.length)return
 const lanes=flankLanes(s)
 let nextId=5000
 // 手工指定数量的鱼点独立成群，不占用默认地图上的鱼。其余近邻只归入一群。
 pending.sort((a,b)=>Number(specified(b))-Number(specified(a))||a.id-b.id)
 for(const lead of pending){
   if(lead.schoolId!=null)continue
   const edge=s.sea?.locate(lead).edge,size=count(s,lead)
   const fish=[lead]
   lead.schoolId='snow-'+lead.id
   if(!specified(lead))for(const other of pending){
     if(fish.length>=size)break
     if(other.schoolId!=null||specified(other)||!fish.every(e=>near(e,other,204)))continue
     if(route(s.sea?.locate(other).edge)!==route(edge))continue
     other.schoolId=lead.schoolId;fish.push(other)
   }
   nextId=fill(s,fish,edge,size,nextId,lanes)
   // 保留侧翼原本的经验与掉落。等完成补群再调整，防止领队为侧翼时重复折算血量。
   for(const e of fish)if(e.flank)e.hp=e.max=lightHP(e)
 }
}

// 舱灯亮起的位置就是领队。增援从同侧分两列游入，等前一群离场才再增派。
function reinforce(s,b,lead){
 lead.schoolId='guard-'+lead.id
 lead.schoolSize=5
 for(const [i,y] of [-34,34,-17,17].entries()){
   const p={x:lead.x-(i<2?0:32*b.side),y:lead.y+y}
   const e=companion(lead,20000+b.serial*4+i,p,i+1)
   e.schoolSize=5;s.enemies.push(e)
 }
}
module.exports={build,reinforce,flankLanes}
