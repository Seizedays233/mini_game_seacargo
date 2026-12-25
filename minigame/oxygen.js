'use strict'
// 与 voyage.units 的编号对应。伤害来源不改变掉落，武器编号 0 也算持枪。
const base=require('./studio-stats').enemies.map(e=>e.air)
const guardBonus=9
function reward(e){
  return base[e.type]+(e.gun!=null?1:0)+(e.reinforcement?guardBonus:0)
}
// 老复活快照没有记录气泡的补氧量，按对应场景的基础气泡恢复。
function amount(item){
  return item.amount??(base[0]+(item.reinforcement?guardBonus:0))
}
// 面积随补氧量增长，保留最小气泡的可读性，避免守卫气泡遮挡弹道。
function scale(value){return Math.sqrt((value+2)/(base[0]+2))}
const min=Math.min(...base),max=Math.max(...base)
// 蟹不让只召机械蟹，灯母可能派出闪电鳐，海沟的增援为雪鳞鱼。
const guardMin=Math.min(base[0],base[3],base[5])+guardBonus
const guardMax=Math.max(base[0],base[3],base[5])+guardBonus+1
const guards='+'+guardMin+'–'+guardMax+'%'
const guardRange=i=>'+'+(base[i]+guardBonus)+'–'+(base[i]+guardBonus+1)+'%'
const crabGuards=guardRange(0),trenchGuards=guardRange(5)
const queenGuards='+'+(Math.min(base[0],base[3])+guardBonus)+'–'+(Math.max(base[0],base[3])+guardBonus+1)+'%'
module.exports={base,reward,amount,scale,min,max,guardMin,guardMax,guards,crabGuards,queenGuards,trenchGuards}
