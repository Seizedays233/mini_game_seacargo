'use strict'
// 与 voyage.units 的编号对应。伤害来源不改变掉落，武器编号 0 也算持枪。
const base=[3,6,5,4,7,3,6,5,6,5] // 第一章五种、雪鳞鱼、滤壳蚌、剪线蠕虫、镜甲鱼、拟声海绵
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
const min=base[0],max=Math.max(...base),guardMin=min+guardBonus
// 蟹不让只召唤机械蟹，灯母还会召唤闪电鳐，两种守卫都可能持枪。
const guardMax=base[3]+guardBonus+1
const guards='+'+guardMin+'–'+guardMax+'%'
const crabGuards='+'+guardMin+'–'+(guardMin+1)+'%'
module.exports={base,reward,amount,scale,min,max,guardMin,guardMax,guards,crabGuards}
