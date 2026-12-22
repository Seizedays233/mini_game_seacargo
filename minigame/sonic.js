'use strict'
// 按目标中心与爆心距离衰减，半径外无伤害。
const sonic={radius:78,peak:60,bands:6}
function blastDamage(distance){
 const band=Math.floor(distance*sonic.bands/sonic.radius)
 return Math.max(0,sonic.peak-band*(sonic.peak/sonic.bands))
}
module.exports={sonic,blastDamage}
