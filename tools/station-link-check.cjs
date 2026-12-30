'use strict'
// 同种子独立选关、连续过站、教学直道和补给站重进，共用同一条出舱水道。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {inside,base}=require('../minigame/channels')
function start(level,seed,mode='stage',disk={},entry){
 return create({rogueStart:{mode,level,seed,entry},read:k=>disk[k],write:(k,v)=>{disk[k]=v;return true}})
}
function connects(goal,s){
 const {home,sea}=s
 assert.equal(goal.station,home.station)
 assert(goal.ux===-home.ux&&goal.uy===-home.uy,'中转站 '+goal.station+' 种子 '+s.rogue.seed)
 assert(inside(home,s.p.x,s.p.y))
 assert.equal(s.p.angle,home.angle)
 assert.equal(s.p.face,home.angle)
 assert.equal(sea.main[0].angle,home.angle)
 for(let d=0;d<=150;d+=3){
   assert(base(s,home.x+d*home.ux,home.y+d*home.uy,s.p.r,'player'))
 }
 if(s.boss)assert.equal(sea.main.at(-1).uy,s.boss.dir)
}
const seeds=[0,...Array.from({length:48},(_,k)=>123450+k*7931)]
const directions=new Set()
let n=0
for(const seed of seeds){
 for(const route of [[0,1,2],[3,4],[10,11,12],[13,14],[15,16,17]]){
   let prev
   for(const level of route){
     const s=start(level,seed)
     if(prev){connects(prev,s);n++}
     if(level===2)directions.add(s.home.angle)
     if(level===3)assert.equal(s.home.ux,-1)
     prev=s.goal
   }
 }
}
assert.equal(directions.size,4)
function arrive(s){
 // 清空战场后沿路抵达，走正式补选、经验、升星及结算逻辑。
 s.skipTransit();s.dock.call=null;s.dock.aboard=false;s.dock.open=1;s.begin()
 s.enemies=[];s.items=[];s.boss=null;s.rogue.combat=100
 s.tick(1/60)
 if(s.rogue.free)assert(s.rogueInput(-2))
 Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
 for(let j=0;j<80&&s.mode!=='win';j++){
   if(s.mode==='rogue')assert(s.rogueInput(0))
   else s.tick(1/60)
 }
 assert.equal(s.mode,'win');assert.equal(s.rogue.level,s.rogue.cap)
 return JSON.stringify(s.rogue.guns)
}
for(const training of [false,true]){
 const disk={},seed=123450
 const s=start(0,seed,'fresh',disk)
 if(training){
   const cp=JSON.parse(disk['rogue-checkpoint-1'])
   disk['rogue-checkpoint-1']=JSON.stringify({...cp,trainingPath:true})
   s.reset(0,false,false,'ready','continue')
   assert(!s.sea)
 }
 for(const level of [1,2,3]){
   const stars=arrive(s),goal=s.goal
   s.next()
   const resume=start(level,seed,'continue',disk)
   for(const g of [s,resume]){
     assert.equal(g.level,level);assert.equal(g.rogue.free,0)
     assert.equal(JSON.stringify(g.rogue.guns),stars)
     if(level!==3)connects(goal,g)
     const nodes=g.sea.nodes
     g.reset(level,false,false,'ready','retry')
     assert.deepEqual(g.sea.nodes,nodes)
     assert.equal(JSON.stringify(g.rogue.guns),stars)
   }
 }
 assert.equal(s.rogue.level,10)
}
console.log('PASS',n,'处同向中转，覆盖四向舱门、教学和普通航程的连续升星、续关与重试')
