'use strict'
// 固定装备和操作策略，同种子对比普通航程调整前后四场首领战。只在开战前构建配装，
// 交战中按 60Hz 运行原游戏的弹道、冷却、增援、耗氧和伤害判定，不改血量或时钟。
const assert=require('node:assert/strict')
const create=require('../minigame/core'),encounter=require('../minigame/boss')
const deep=require('../minigame/deep-battle')
const {gear,parts}=require('../minigame/workshop')
const {bosses}=require('../minigame/studio-stats')
const {seeded}=require('./balance.cjs')
const levels=[2,4,7,9]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function setup(level,focus,legacy,seed){
 const s=create({read:()=>null,write:()=>{},rogueStart:{mode:'stage',level},bossPreview:level+1,random:seeded(seed)})
 const b=s.boss,r=s.rogue
 assert(b.active&&r)
 assert(b.max>bosses[level].hp&&b.attackScale>1)
 const control={level,goal:s.goal,items:[],challenge:true}
 encounter(control,{}).setup()
 assert.equal(control.boss.max,bosses[level].hp)
 assert(!control.boss.attackScale)
 if(legacy){
   b.hp=b.max=control.boss.max
   b.attackScale=1;b.guardSpan=0
 }
 // 万响只统计躲过诱灯后的正式战斗，潜伏时的一击吞食与普通攻击倍率无关。
 if(b.state==='ambush')Object.assign(b,{state:'fight',cooldown:.72})
 s.lure=null;s.dock.call=null;s.dock.aboard=false;s.dock.photoIntro=-1
 s.begin()
 const order=focus?b.deep?[1,0,2,3]:[2,1,0,3]:[1,2,0,3]
 const stars=focus?b.big?[9,9,3,0]:[9,0,0,0]:b.big?[6,6,6,3]:[3,3,3,0]
 if(focus)s.gear=gear({mods:['reserve','last'],levels:parts.map(()=>5)})
 r.level=r.cap;r.free=0
 order.forEach((k,j)=>{
   const id=s.guns[k],g=r.guns[id],n=stars[j]/3
   delete g.perks
   g.stars=stars[j];g.evos=(id===2?[2,2,2]:id===4?[1,0,2]:[0,0,0]).slice(0,n)
   s.capacity[k]+=n*(id===0?4:Math.max(1,Math.round(s.capacity[k]/4)))
   s.cadence[k]/=1+.12*n
   s.ammo[k]=s.capacity[k]
   s.owned[k]=true
 })
 return {s,b,order}
}
// 对照同一招的实际入伤。独立抽取一帧，不受玩家受击保护、护甲和自然耗氧干扰。
function attack(s,b){
 let hit=0
 const step=encounter(s,{hurt:n=>{hit+=n;return true},sound:()=>{},random:()=>.5}).step
 if(b.deep===7)b.cast={move:'snare',center:{...s.p},lock:.74,tight:2.04,radius:94,age:2.035,span:2.71}
 else if(b.deep===9){
   Object.assign(s.p,{x:b.x,y:b.y})
   b.cast={move:'breath',age:1.05,span:3.65}
 }else b.bolts.push({x:s.p.x,y:s.p.y,vx:0,vy:0,r:5})
 step(1/60)
 return hit
}
function rules(level){
 const {s,b}=setup(level,false,false,1)
 const old=setup(level,false,true,1)
 const previous=attack(old.s,old.b),current=attack(s,b)
 assert(previous>0&&current>previous,'首领招式实际伤害须提升')
 const battle=encounter(s,{sound:()=>{}})
 assert.equal(battle.hit(12,{k:0}),12)
 battle.hit(Math.round(b.max*.21),{k:2})
 const overflow=battle.hit(100,{k:2})
 assert(overflow>0&&overflow<100,'高频命中收益递减且始终扣血')
 b.time+=1.2
 assert.equal(battle.hit(18,{k:0}),18)
 b.time=b.guardSpan+.05
 assert.equal(battle.hit(300,{k:2}),300,'阶段起手后恢复全部伤害')
}
// 对比同一记下砸的三种结果，验证真实扣氧才失去这招的奖励，下一招会恢复。
function counterTest(){
 const sound=()=>{}
 for(const mode of ['hit','dash','challenge']){
   const {s,b}=setup(7,false,false,3)
   if(mode==='challenge'){s.rogue=null;s.challenge=true;delete b.attackScale}
   const drop=()=>s.items.filter(t=>t.kind==='bubble'&&t.amount===5).length
   const start=drop(),target={x:s.p.x,y:s.p.y}
   let hits=0
   const impact={sound,hurt:()=>{hits++;return mode!=='dash'}}
   b.cast={move:'slam',age:1.99,land:2,span:3,target,lock:1.1}
   deep.step(b,s,.02,impact)
   assert.equal(hits,1)
   assert.equal(deep.hit(b,100,sound,{k:0},'body'),mode==='hit'?100:145)
   deep.step(b,s,1,impact)
   assert.equal(drop()-start,mode==='hit'?0:1)
   assert.equal(b.cast,null)
   b.cast={move:'slam',age:1.99,land:2,span:3,target:{...target,x:target.x+100},lock:1.1}
   deep.step(b,s,.02,impact)
   assert.equal(deep.hit(b,100,sound,{k:0},'body'),145)
 }
 const {b}=setup(9,false,false,2)
 b.cast={move:'trio',age:2,hits:2,hitDiver:true}
 assert.equal(deep.hit(b,100,sound,{k:0},'lamp'),145,'主动破灯始终奖励反击')
 for(const challenge of [false,true]){
   const {s,b}=setup(2,false,false,2)
   if(challenge){s.rogue=null;s.challenge=true}
   b.time=b.guardSpan+1
   const battle=encounter(s,{sound}),start=s.items.length
   battle.hit(b.max,{k:2})
   assert.equal(b.phase,2)
   battle.hit(10,{k:2})
   const drops=s.items.slice(start)
   assert.deepEqual(drops.map(t=>t.amount),challenge?[]:[12,12])
   if(!challenge)assert(drops[0].x<b.cx&&drops[1].x>b.cx)
 }
}
counterTest()
function fight(level,focus,legacy,seed){
 const {s,b,order}=setup(level,focus,legacy,seed)
 const p=s.p,range=o=>distance(o,p),casts=[0,0,0]
 let side=1,lampFinish=false
 for(let frame=0;frame<60*145&&s.mode==='play'&&b.hp>0;frame++){
   if(frame%7===0&&!p.dash){
     const low=s.air<57,dx=p.x-b.cx
     if(Math.abs(dx)>113)side=-Math.sign(dx)
     let x=b.cx+side*135,y=b.cy-b.dir*80
     if(focus&&b.deep){
       x=b.x+side*64
       y=b.y+(b.y>b.cy?-72:72)
     }
     const bubble=low&&s.items.filter(o=>o.kind==='bubble'&&!o.gone).sort((a,c)=>range(a)-range(c))[0]
     if(bubble){x=bubble.x;y=bubble.y}
     for(const h of [...b.clawTargets,...b.laneTargets,...b.hazards]){
       if(h.kind==='lane'?Math.abs(h.x-p.x)<h.w/2+20:range(h)<h.r+18){
         side=Math.abs(dx)>95?-Math.sign(dx):Math.sign(p.x-h.x)||side;x=p.x+side*110;y=p.y
       }
     }
     s.move(x-p.x,y-p.y)
     if(!s.immunity()&&!p.boost&&b.bolts.some(o=>range(o)<43)&&Math.abs(dx)<115)s.dash()
     const guard=s.enemies.find(e=>e.hp>0&&range(e)<(low?130:70))
     const target=guard||b
     const gun=order.find(k=>s.owned[k])
     if(s.weapon!==gun){s.off();s.choose(gun)}
     if(s.aimLock)s.off()
     if(s.guns[gun]===5&&s.charge<.58)s.off()
     else s.aim(target.x-p.x,target.y-p.y,42)
   }
   const cast=b.cast,prep=b.prep,phase=b.phase
   s.tick(1/60)
   // 第一章统计完成前摇并出手的次数，第二章统计完整播放的长动作。
   if(b.deep?cast&&cast.age>=cast.span:prep>0&&b.prep===0&&b.strike>0)casts[phase-1]++
   // 万响的真灯被打破后，真身在 0.65 秒内复位，剩余时间是给玩家反击的窗口。
   // 只对已完成破灯复位、直接在这次虚弱中击杀的末段单独计数，不把它算成长招完整播放。
   if(!b.hp&&level===9&&phase===3&&cast?.move==='trio'&&cast.broken!=null&&
      cast.age>=cast.broken+.65&&cast.age<cast.span)lampFinish=true
 }
 if(!b.hp){
   assert.equal(s.bossDamage,b.max)
   assert.equal(s.air,100,'击败首领立即自动满氧')
   assert(!b.mailTank)
 }
 return {time:+b.time.toFixed(1),lampFinish,casts:casts.slice(0,b.big?3:2),left:b.hp,hits:s.hits,air:Math.round(s.air)}
}
for(const level of levels){
 rules(level)
 for(const focus of [true,false]){
   const rows=[]
   for(let i=0;i<10;i++){
     const seed=1234+level+i*7721
     const old=fight(level,focus,true,seed),now=fight(level,focus,false,seed)
     assert.equal(now.left,0,'配置应能打完全部阶段')
     assert(now.casts.every((n,i)=>n>0||i===2&&now.lampFinish),'每阶段至少有一次完整出手或成功破灯后的终结')
     assert(now.time>old.time&&now.time<85,'更耐打，且模拟航程能在合理时间内打完')
     rows.push({old,now})
   }
   const range=key=>{const a=rows.map(o=>o[key].time);return Math.min(...a)+'–'+Math.max(...a)+'s'}
   console.log(level+1,focus?'满改专精':'基础分配',range('old'),'→',range('now'),'共',rows.length,'组，破灯反击终结',rows.filter(x=>x.now.lampFinish).length,'组')
 }
}
