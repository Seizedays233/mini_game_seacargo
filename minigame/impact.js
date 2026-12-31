'use strict'
// 同一目标独立记连击，按战斗帧倒计时。命中和暴击都不消耗首领的随机数。
const comboWindow=1
const {weapons,plugins}=require('./studio-stats')
const shotDamage=weapons.map(w=>w.damage)
const weaponStats=['damage','rifle','pierce','sonic','scatter','charged','disc']
const fractions=['powerFraction','rifleFraction','pierceFraction','sonicFraction','scatterFraction','chargedFraction','discFraction']
// 每 10 个逻辑单位为 1 米。保留 1-4 起长航段的少量提速，首领房回到基础档。
function swimSpeed(level,boss=false){return level>=3&&!boss?108:104}
// 面板和弹体共用未取整伤害。声爆炮默认显示中心值，命中时传入所在衰减环的威力。
function weaponDamage(gear,k,crit=false,base=shotDamage[k]){
 // 暴击奖励按旧伤害档位向上取整：10→20、30→50、120→180。
 if(crit)base=(k>=4?base*1.5:base+Math.ceil(base/20)*10)*gear.critical
 return base*(gear[weaponStats[k]]??1)
}
function createImpact(s,sound,effect){
 function combo(target){
   const count=target.comboLeft>0?target.chain+1:1
   target.comboLeft=s.gear.combo
   target.chain=count%3
   return !target.chain
 }
 // 按命中目标和弹体所属武器分别留存取整余数。换枪后仍按在途子弹的原配置结算。
 function power(target,base,crit,k=0){
   const gear=s.gear
   const boost=s.air<plugins.lastAt&&gear.mods.includes('last')?1+plugins.last/100:1
   const rest=fractions[k]
   const raw=weaponDamage(gear,k,crit,base)*boost+(target[rest]||0)
   const value=Math.round(raw+1e-8)
   target[rest]=raw-value
   return value
 }
 function age(dt){
   const list=s.hitNumbers
   for(let j=list.length-1;j>=0;j--)if((list[j].life-=dt)<=0)list.splice(j,1)
 }
 function number(e,amount,crit,boss){
   if(!s.numbers)return
   const id=boss?'boss':e.id,list=s.hitNumbers
   // 每次命中共用头顶的起点。前一发沿同一列上浮淡出，不累加连射伤害。
   const x=e.x,y=e.y-(boss?e.r+6:e.type>=10?e.r*1.4+15:40+(e.gun!=null?e.r+5:0))
   for(let i=list.length-1;i>=0;i--){
     const prev=list[i]
     if(prev.id!==id)continue
     if(prev.older)list.splice(i,1)
     else Object.assign(prev,{x,y,older:true,life:Math.min(prev.life,.16)})
   }
   const max=crit?.52:.4
   if(list.length>=10)list.shift()
   list.push({x,y,id,value:amount,crit,max,life:max})
 }
 function strike(target,shot,amount,critical,boss){
   const crit=!!critical
   if(!shot){number(target,amount,false,false);return}
   const a=shot.k===3?Math.atan2(target.y-shot.y,target.x-shot.x):shot.a
   const x=shot.k===3?target.x:shot.x,y=shot.k===3?target.y:shot.y
   if(!boss)target.flash=.075
   target.impactAngle=a;target.heavyHit=crit||shot.k>=2
   // 首领最后一击接战败动画，不能把普通火花和数字冻结在退场画面上。
   if(!boss||target.hp>0){
     effect('strike',x,y,crit?'#ffbd43':s.colors[shot.k],crit?.23:.145,crit?17:boss?13:10,{a,crit})
     number(target,amount,crit,boss)
   }else s.hitNumbers.length=0
   if(crit&&!s.critSound){sound('critical');s.critSound=.16;s.hitSound=.14}
   else if(!s.hitSound&&target.hp>0){sound('impact');s.hitSound=.14}
 }
 return {combo,power,strike,age}
}
module.exports={createImpact,comboWindow,weaponStats,shotDamage,swimSpeed,weaponDamage}
