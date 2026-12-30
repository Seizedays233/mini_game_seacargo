'use strict'
// node tools/no-hit-check.cjs [每场种子数] [起始种子] [操作间隔帧数]
// 使用正式首领试玩入口、正常弹药和碰撞。控制器不调用 tick，不修改世界，不复制或回滚局面。
const assert=require('node:assert/strict')
const createDive=require('../minigame/core')
const {swim}=require('./balance.cjs')
const count=Number(process.argv[2]||50),baseSeed=Number(process.argv[3]||1),interval=Number(process.argv[4]||9)
assert(Number.isInteger(count)&&count>0&&Number.isInteger(baseSeed)&&Number.isInteger(interval)&&interval>=8)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])
directions.push([0,0])
function chooseMove(g,side){
 const p=g.p,b=g.boss,{duration,grace,speed}=g.dashRules,shield=g.immunity(),pace=swim(g)
 // 只按画面上已飞出的实弹、冲刺中的敌人和已标记的落点估算可通行空间。
 const threats=b.bolts.map(u=>({x:u.x,y:u.y,vx:u.vx,vy:u.vy,r:u.r}))
 for(const u of g.darts){
   const speed=u.v??(u.burst?200:178)
   threats.push({x:u.x,y:u.y,vx:speed*Math.cos(u.a),vy:speed*Math.sin(u.a),r:u.r})
 }
 for(const e of g.enemies){
   const speed=e.state==='rush'?(e.type===3?410:235):0
   threats.push({x:e.x,y:e.y,vx:speed*Math.cos(e.angle),vy:speed*Math.sin(e.angle),r:e.r+4})
 }
 const marks=b.flight?b.hazards:[...b.clawTargets,...b.laneTargets]
 const due=b.flight?b.flight*b.travel:(b.prep||b.after)+.8
 const limitX=b.halfX-p.r,limitY=b.halfY-p.r
 const at=(v,m)=>Math.max(-m,Math.min(m,v))
 const loot=g.items.filter(o=>!o.gone&&(o.kind==='bubble'?g.air<87:o.kind==='buff'))
 let best=Infinity,move
 for(const dash of [false,true]){
   if(dash&&(best<180||p.boost||shield||g.air<6))break
   for(const [dx,dy] of directions){
     if(dash&&!dx&&!dy)continue
     let score=0,safe=1e4
     const travel=t=>dash?Math.min(t,duration)*speed+Math.max(0,t-duration)*pace:t*pace
     const x=t=>b.cx+at(p.x-b.cx+dx*travel(t),limitX),y=t=>b.cy+at(p.y-b.cy+dy*travel(t),limitY)
     for(let i=1;i<=14;i++){
       const t=i*.05,X=x(t),Y=y(t)
       if(t<(dash?duration+grace:shield))continue
       for(const u of threats){
         const a=u.x+u.vx*t-X,d=u.y+u.vy*t-Y
         const gap=Math.sqrt(a*a+d*d)-p.r-u.r
         safe=Math.min(safe,gap+t*11)
       }
     }
     for(const h of marks){
       const t=Math.min(.76,due),d=h.kind==='lane'?Math.abs(x(t)-h.x)-h.w/2:Math.hypot(x(t)-h.x,y(t)-h.y)-h.r
       if(due>(dash?duration+grace:shield))safe=Math.min(safe,d-p.r)
     }
     const X=x(.43),Y=y(.43),u=X-b.cx,v=(b.cy-Y)*b.dir
     score+=Math.max(0,Math.abs(u)-119)*1.7+Math.abs(v-115)*.53
     score+=Math.max(0,69-v)*7+Math.max(0,172-Math.hypot(X-b.x,Y-b.y))*.6
     score-=dx*side*24+(dx*g.mx+dy*g.my)*7
     if(loot.length)score+=Math.min(...loot.map(o=>Math.hypot(o.x-X,o.y-Y)))*.19
     if(safe<23)score+=(23-safe)*3
     if(safe<10)score+=(10-safe)*53
     if(dash)score+=62
     if(score<best){best=score;move={dx,dy,dash}}
   }
 }
 return move
}
function play(g,side){
 const p=g.p,b=g.boss
 if(!b.active){
   g.off()
   // 和正常操作一样，击杀后仍需向出口游到结算。
   g.move(g.goal.x-p.x,g.goal.y-p.y)
   if(!p.boost&&g.air>7&&distance(p,g.goal)>150)g.dash()
   return
 }
 if(!g.canFight()||p.dash)return
 const {dx,dy,dash}=chooseMove(g,side)
 g.move(dx,dy)
 if(dash){g.dash();return}
 const guard=g.enemies.slice().sort((a,b)=>distance(a,p)-distance(b,p))[0]
 const target=guard||b,d=distance(target,p)
 // 连射打守卫，穿甲枪优先命中首领，其他枪换弹时可用铆钉枪。
 let gun
 if(guard&&g.ammo[3]&&!g.cd[3]&&d<208)gun=3
 else if(!guard&&g.ammo[2])gun=2
 else if(g.ammo[1])gun=1
 else if(g.ammo[2])gun=2
 else if(g.ammo[3]&&!g.cd[3]&&d<245)gun=3
 else gun=0
 if(gun!==g.weapon){g.off();g.choose(gun)}
 if(g.aimLock)g.off()
 g.aim(target.x-p.x,target.y-p.y,40)
}
function run(stage,seed){
 let state=seed
 // 连续种子经混合，避免相邻序列首个随机数过于接近。控制器无法访问随机流。
 const random=()=>{
   state=(state+0x6d2b79f5)>>>0
   let x=Math.imul(state^(state>>>15),1|state)
   x^=x+Math.imul(x^(x>>>7),61|x)
   return ((x^(x>>>14))>>>0)/4294967296
 }
 const save={'harbor-v1-open':4,'harbor-v1-last':stage-1,'harbor-v1-guide':'off'}
 const g=createDive({read:k=>save[k],write:(k,v)=>save[k]=v,bossPreview:stage,random})
 const b=g.boss,phases=new Set(),skills=new Set(),hits=[]
 let low=g.air,dashes=0,frame=0,side=1
 g.begin()
 for(;g.mode==='play'&&frame<60*100;frame++){
   if(frame%interval===0){
     if(Math.abs(g.p.x-b.cx)>119)side=Math.sign(b.cx-g.p.x)
     const boosting=g.p.dash
     play(g,side)
     if(!boosting&&g.p.dash)dashes++
   }
   const oldHits=g.hits,bolts=b.bolts,darts=g.darts
   g.tick(1/60)
   if(g.hits>oldHits){
     // 已起手下一招时，画面上仍可能有上一招的残弹。
     const dart=darts.find(u=>u.life<=0&&distance(u,g.p)<g.p.r+(u.gun===3?44:u.r))
     const cause=bolts.find(u=>u.done)?.move||(dart?g.weapons[dart.gun]||'守卫':b.after===.32?b.skill:'接触')
     hits.push([frame,b.active?cause:'离场',Math.round(g.p.x-b.cx),Math.round(g.p.y-b.cy)])
   }
   if(b.state==='fight')phases.add(b.phase)
   if(b.skill&&b.strike===1)skills.add(b.skill)
   low=Math.min(low,g.air)
 }
 assert.equal(g.revives,0)
 assert.equal(g.hits,hits.length)
 const clear=g.mode==='win'&&b.state==='dead'&&g.medals[2]&&!g.hits&&phases.size===(stage===3?2:3)
 return {seed,clear,mode:g.mode,hits,seconds:+(frame/60).toFixed(1),low:+low.toFixed(1),shots:g.fired,dashes,bubbles:g.bubbles,skills:[...skills]}
}
for(const stage of [3,5]){
 const runs=Array.from({length:count},(_,i)=>run(stage,baseSeed+i))
 const clean=runs.filter(r=>r.clear),skills=new Set(clean.flatMap(r=>r.skills))
 if(process.env.TRACE)console.table(runs.map(r=>({seed:r.seed,mode:r.mode,hits:r.hits.length,first:r.hits[0]?.join(','),steps:r.skills.join(' '),air:r.low,dashes:r.dashes,time:r.seconds})))
 console.log(stage,'操作间隔',interval,'帧，无伤通关',clean.length+'/'+count,'通关',runs.filter(r=>r.mode==='win').length,'无伤局遇到',skills.size,'种技能', [...skills].join('、'))
 const combat=runs.filter(r=>r.hits.every(h=>h[1]==='离场'))
 const avg=key=>clean.length?(clean.reduce((n,r)=>n+r[key],0)/clean.length).toFixed(1):'—'
 console.log('种子',baseSeed,'至',baseSeed+count-1,'战斗期零受击',combat.length,'无伤通关均值', '用时', avg('seconds'),'秒，最低氧气',avg('low'),'%，冲刺',avg('dashes'),'次，拾泡',avg('bubbles'),'枚，开火',avg('shots'),'发')
 if(clean.length)console.log('无伤复现示例',clean[0])
 if(process.env.TRACE)console.log('全部受击记录',JSON.stringify(runs.filter(r=>r.hits.length).map(r=>[r.seed,r.hits])))
 assert(clean.length>0,'没有实际无伤进舱的实例')
 if(count>=50)assert.equal(skills.size,stage===3?8:12,'无伤场次需覆盖全部首领招式')
}
