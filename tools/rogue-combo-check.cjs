'use strict'
// 固定靶验证触发条件与伤害路径，每次 launch 都按真实顺序先扣弹。
const assert=require('node:assert/strict')
const arsenal=require('../minigame/arsenal')
const {create}=require('../minigame/rogue-fire')
const target=(x=120)=>({x,y:90,r:12,hp:10000})
const near=(n,want)=>assert(Math.abs(n-want)<.001,n+' vs '+want)
function range(id,evos=[],perks=[]){
 const slots=id?[0,id]:[0,1]
 const s={rogue:{guns:arsenal.weapons.map(()=>({stars:0,evos:[],perks:[]}))},shots:[],ammo:[12,12],shotCounts:[0,0],fired:0,enemies:[target()]}
 arsenal.assign(s,slots)
 Object.assign(s.rogue.guns[id],{perks,evos,stars:Math.max(perks.length,evos.length*3)})
 const shots=create(s,{damage:(e,n)=>e.hp-=n,effect:()=>{},bulletWall:()=>false,visible:()=>true,canFight:()=>true,sound:()=>{}})
 const first=s.enemies[0]
 function shot(gun=id,remaining=4){
   const k=slots.indexOf(gun)
   s.ammo[k]=remaining;s.shotCounts[k]++;s.fired++
   const b={k:gun,x:120,y:90,hit:[0],charge:0,len:200,a:0}
   shots.launch(b,k)
   return b
 }
 function hit(b=shot()){shots.direct(b,first,100,'body');return b}
 return {s,first,hit,shot}
}
// 测试 8 种属性在不同星级下生效，包含两个属性只加一星的存档。
for(let p=0;p<8;p++){
 const level=1,entry={v:1,level,slots:[0,1,2,3],owned:[true,true,true,true],recovery:0,xp:0,
   guns:arsenal.weapons.map((_,i)=>i?{stars:0,evos:[],perks:[]}:{stars:1,evos:[],perks:[p]})}
 const game=require('../minigame/core')({read:()=>null,write:()=>{},rogueStart:{mode:'stage',level,entry}})
 assert.equal(game.rogue.level,1)
 near(game.capacity[0],p===2?16:12)
 near(game.cadence[0],arsenal.cadence[0]/(p===1?1.12:1))
 near(game.rogue.reloadSpeed[0],p===3?1.3:1)
}
{
 const {s,shot}=range(0,[],[0,4,5,6,7])
 near(shot(0,11).scale,1.75)
 near(shot(0,4).scale,1.15)
 near(shot(0,3).scale,1.51)
 shot(1);s.rogue.dashReady=true
 near(shot(0,4).scale,2.75)
 near(shot(0,4).scale,1.15)
}
for(let id=0;id<7;id++)for(let level=1;level<=3;level++){
 {
   const {hit,first}=range(id,Array(level).fill(3))
   const b=hit();hit(b)
   near(first.hp,9800)
   if(level<3)hit()
   hit()
   near(first.hp,10000-(level===3?300:400)-[0,90,135,160][level])
 }
 {
   const {shot,hit,first}=range(id,Array(level).fill(4))
   hit();hit()
   assert.equal(first.parcel.id,id);near(first.hp,9800)
   hit(shot(id?0:1));near(first.hp,9700-[0,100,160,220][level])
   assert.equal(first.parcel,null)
   hit(shot(id?0:1));near(first.hp,9600-[0,100,160,220][level])
 }
 {
   const {s,shot,hit,first}=range(id,Array(level).fill(5))
   const boost=[0,40,65,90][level]
   hit(shot(id,1));near(first.hp,9900)
   hit(shot(id,0));near(first.hp,9800-boost)
   const other=target(140);s.enemies.push(other)
   hit(shot(id,arsenal.capacity[id]-1))
   near(first.hp,9700-boost);near(other.hp,10000-boost)
 }
}
console.log('PASS 8 项随机属性、换枪/冲刺消耗、7 把枪 × 3 条联动进阶 × 3 级，重复命中防连锁')
