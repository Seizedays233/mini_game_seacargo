'use strict'
const assert=require('node:assert/strict')
// 跳过跨章动画和迅速重开海图时，旧图不得覆盖新一轮加载。
{
 const callbacks=[],atlas=require('../minigame/atlas').create((path,done)=>callbacks.push(done))
 let closed=0
 atlas.image('trench');atlas.image('trench')
 assert.equal(callbacks.length,1)
 atlas.release();atlas.image('trench')
 const fresh={close(){closed++}}
 callbacks[1](fresh);callbacks[0]({close(){closed++}})
 assert.equal(atlas.image('trench'),fresh)
 atlas.release();atlas.release()
 assert.equal(closed,2)
}
const create=require('../minigame/core')
const {progress}=require('../minigame/atlas-progress')
const {albums}=require('../minigame/collection')
const {bossLevels,enemyThresholds}=require('../minigame/archive')

// 和实战走同一个读档路径，所有读写只在内存中进行。
function load(data={}){
 const disk={...data}
 return create({read:k=>disk[k],write:(k,v)=>disk[k]=v})
}
{
 const s=load(),first=progress(s,0)
 assert(first.arrived&&!first.cleared&&!first.allRelics&&!first.complete)
 assert.deepEqual(first.stages.map(r=>r.locked),[false,true,true,true,true])
 assert.deepEqual(first.stages[0],{level:0,delivered:false,found:0,relics:1,standard:false,locked:false})
 for(const chapter of [1,2,3,-1]){
   const p=progress(s,chapter)
   assert(!p.arrived&&!p.cleared&&!p.allRelics&&!p.complete)
   assert(p.stages.every(row=>row.locked))
 }
 s.cacheMask=1
 assert.equal(progress(s,0).found,0,'本趟还没入柜的藏品不算')
}
{
 // 旧版最终关开放序号为 4，最佳用时可证明送达。相遇不等于解锁或击破。
 const s=load({'harbor-v1-open':4,'harbor-v1-bestBoss4':60,'harbor-v1-stamps1':1,
   'harbor-v1-bossMet':1<<2,'harbor-v1-album2':15,'harbor-v1-enemyLog':'[{"a":2,"b":3},{"a":2}]'})
 const p=progress(s,0)
 assert.equal(p.delivered,2)
 assert.equal(p.enemies,1)
 assert.equal(p.bosses,0)
 assert.equal(p.found,3,'没有拾信记录，孤立的蟹信位不计入')
 assert(!p.cleared&&progress(s,1).arrived)
 assert.deepEqual(progress(s,1).stages.map(r=>r.locked),[false,true,true,true,true])
}
{
 const disk={'harbor-v1-open':17,'harbor-v1-crabMail':1,
   'harbor-v1-enemyLog':JSON.stringify(enemyThresholds.map(n=>({device:n})))}
 albums.forEach((items,i)=>{
   disk['harbor-v1-stamps'+i]=1
   disk['harbor-v1-album'+i]=(1<<items.length)-1
 })
 for(const i of bossLevels)disk['harbor-v1-bossLog'+i]=JSON.stringify({counts:{device:2},best:30})
 const s=load(disk)
 assert.deepEqual([0,1,2].map(i=>{
   const p=progress(s,i)
   assert(p.cleared&&p.allRelics&&!p.complete)
   assert.equal(p.standard,0,'仅普通送达不能解锁动态')
   return [p.delivered,p.total,p.found,p.relics,p.enemies,p.enemyTotal,p.bosses,p.bossTotal]
 }),[[5,5,13,13,5,5,2,2],[5,5,9,9,5,5,2,2],[8,8,10,10,2,2,2,2]])
 const stages=albums.map(()=>({bestChallengeMs:70000,challengeClears:3}))
 disk['harbor-account-clears-guest-head']=JSON.stringify({stats:{stages}})
 const full=load(disk)
 for(const i of [0,1,2]){
   const p=progress(full,i)
   assert(p.complete)
   assert.equal(p.standard,p.total)
   assert.deepEqual(progress(full,i,stages),p,'大厅复用的记录与实时读取结果一致')
 }
 assert.deepEqual(progress(full,2).stages.map(r=>r.level),[10,11,12,13,14,15,16,17])
 stages[15]={bestNormalMs:60000}
 assert.equal(progress(full,2,stages).standard,7)
 assert(!progress(full,2,stages).complete)
 full.album[17]&=~2
 assert.equal(progress(full,2).found,9)
 assert(progress(full,2).cleared&&!progress(full,2).allRelics&&!progress(full,2).complete)
 full.album[17]|=2
 full.enemyCounts[11]--
 assert(!progress(full,2).complete&&progress(full,1).complete)
 full.enemyCounts[11]++
 full.bossRecords[13].kills=0
 assert(!progress(full,2).complete)
}
console.log('海图进度检查通过')
