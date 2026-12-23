'use strict'
// 用真实输入检查到站和进入首领房前的水路，首领房内的招式与结算另测。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {base}=require('../minigame/channels')
const {drive,path,seeded}=require('./balance.cjs')

function start(level){
 const local={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const s=create({read:k=>local[k],write:(k,v)=>local[k]=v,random:seeded(13)})
 s.reset(level)
 for(let n=0;n<4&&s.awaitingRadio();n++)s.advanceRadio(true)
 assert.equal(s.mode,'play')
 return s
}
function swim(level,cut=false,branch=false){
 const s=start(level),{sea}=s
 assert.equal(s.route.number,level-4)
 assert.equal(s.route.chapter.id,2)
 assert.equal(sea.branches.length,1)
 assert(sea.cuts.length>0)
 for(const o of [...s.enemies,...s.items,...s.barrels]){
   assert(base(s,o.x,o.y,o.r||8),'布点超出航道 '+[s.route.name,o.type??o.kind,o.x,o.y])
 }
 assert(s.enemies.every(o=>o.type>=5&&o.type<=9&&(o.gun==null||o.type===5&&s.guns.includes(o.gun))))
 assert.deepEqual([...new Set(s.enemies.filter(e=>e.gun!=null&&!e.inCut).map(e=>e.gun))].sort(),[4,5,6])
 assert(s.enemies.some(e=>e.type===5&&e.gun==null))
 assert.deepEqual(s.guns,[0,4,5,6])
 assert.equal(s.account.load('arsenalBits'),7)
 const supplies=s.items.filter(o=>o.kind==='gun')
 assert.deepEqual([...new Set(supplies.map(o=>o.gun))].sort(),[1,2,3])
 if(level===5){
   const early=supplies.filter(o=>o.x===s.home.x&&sea.locate(o).d<sea.cuts[0].a.d)
   assert.deepEqual(early.map(o=>o.gun),[1,2,3])
 }
 for(const target of path(s,cut,branch)){
   let frames=0
   while(Math.hypot(target.x-s.p.x,target.y-s.p.y)>2&&s.mode!=='win'&&!s.boss?.active){
     assert.notEqual(s.mode,'lost',s.route.name+' 耗氧过快')
     assert(++frames<2100,s.route.name+' 水道无法通过 '+[target.x,target.y])
     drive(s,target)
   }
   if(s.mode==='win'||s.boss?.active)break
 }
 if(level===5)assert.deepEqual(s.owned,[true,true,true,true])
 assert.equal(s.nets,cut?sea.cuts.length:0)
 assert.equal(s.cacheMask&1,branch?1:0)
 assert(s.tanks>0)
 if(level===7||level===9){
   if(level===9){
     assert.equal(s.boss.state,'ambush')
     for(let i=0;i<360&&s.boss.state==='ambush';i++)drive(s,s.goal)
   }
   assert.equal(s.boss.state,'fight')
   assert.equal(s.boss.dir,1)
   assert.equal(s.boss.cx,s.goal.x)
   assert.equal(s.boss.cy,s.goal.y-365)
   assert(s.air>=90)
 }else{
   assert.equal(s.mode,'win')
   for(let n=0;n<62;n++)s.tick(1/60)
   assert.equal(s.dock.close,1)
   assert.equal(s.air,100)
 }
 return s.elapsed
}
for(let level=5;level<10;level++){
 const main=swim(level),shortcut=swim(level,true),photo=swim(level,false,true)
 assert(shortcut<main&&main<photo)
 console.log('PASS 2-'+(level-4),'主路 / 破网 / 照片',...[main,shortcut,photo].map(n=>n.toFixed(1)+'s'))
}
for(const level of [6,7,8]){
 const s=start(level),{sea}=s,z=sea.zones[0]
 const run=(t,off=0)=>{
   let damage=0,motion=0
   s.elapsed=t
   Object.assign(s.p,{x:z.x-z.axis.uy*off,y:z.y+z.axis.ux*off})
   sea.hazards(s,1/60,n=>{damage+=n},(p,x,y)=>{motion+=y*z.axis.ux-x*z.axis.uy})
   return {damage,motion}
 }
 if(level===8){
   const speed=run(1).motion
   assert(speed>0)
   s.gear={...s.gear,mods:['current']}
   assert.equal(run(1).motion,speed*.5)
 }else{
   assert.equal(run(2.8).damage,0)
   assert(run(3.2).damage>0)
   if(level===6)assert.equal(run(3.2,-z.axis.r*.75).damage,0)
   else{
     s.enemies=s.enemies.map(o=>({...o}))
     assert(run(3.2).damage>0)
     s.enemies=s.enemies.filter(o=>o.type!==7)
     assert.equal(run(3.2).damage,0)
   }
 }
}
console.log('PASS 热泉预警、避流带、绷索松开、横流与减流插件')
for(const hz of [30,60,120]){
 const s=start(6),{sea,p}=s,z=sea.zones[0]
 Object.assign(p,sea.at(480,-z.axis.r*.75))
 const calls=[]
 for(let i=1;i<=hz*8;i++){
   s.elapsed=i/hz
   sea.hazards(s,1/hz,()=>assert.fail('安全水道误伤'),null,k=>calls.push(k))
 }
 assert.deepEqual(calls,['thermalJet','thermalJet'])
 Object.assign(p,sea.at(480));p.dash=.05;s.elapsed=3
 let n=0
 sea.hazards(s,1/hz,()=>assert.fail('冲刺期间误伤'),null,()=>n++)
 assert.equal(n,1)
 p.dash=0
 for(const [offset,expected] of [[32.99,9],[33.01,0]]){
   Object.assign(p,sea.at(480+offset))
   let damage=0
   sea.hazards(s,1/hz,value=>damage+=value)
   assert.equal(damage,expected)
 }
}
console.log('PASS 30/60/120Hz 近处热泉每次喷发只播一次，冲刺免伤和预警边界一致')
