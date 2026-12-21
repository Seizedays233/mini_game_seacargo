'use strict'
// 按目标中心与爆心距离衰减，半径外无伤害。
const sonic={radius:78,peak:6}
function blastDamage(distance){
 return Math.max(0,sonic.peak-Math.floor(distance*sonic.peak/sonic.radius))
}
module.exports={sonic,blastDamage}
