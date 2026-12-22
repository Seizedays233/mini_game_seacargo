'use strict'
// node tools/clear-review-check.cjs。只用合成记录，不读写玩家数据。
const assert=require('node:assert/strict')
const {review}=require('./clear-review.cjs')
const run=(id,fields={})=>({id,user:'p'+id,stage:5,rules:'demo-v1',elapsedMs:150000,towerMs:100000,
 revives:0,retries:0,noHit:true,collected:3,newCount:3,total:3,verified:false,...fields})
const baseline=Array.from({length:30},(_,i)=>{
 const d=i%2?2000:-2000
 return run('v'+i,{verified:true,elapsedMs:150000+d,towerMs:100000+d})
})
const a=run('a',{elapsedMs:139000}),b=run('b',{towerMs:89000})
const other=run('other',{verified:true,user:'pv0',elapsedMs:180000,towerMs:130000})
const sample=[...baseline,other,a,b,run('near',{elapsedMs:140000}),run('slow',{elapsedMs:290000}),a,
 run('retry',{retries:1,noHit:false}),run('revive',{revives:1,noHit:false}),run('legacy',{rules:'demo-v0'}),
 run('dock',{stage:4,towerMs:0}),run('bad',{verified:1}),run('bad-time',{towerMs:160000})]
const {groups,invalid,duplicates}=review(sample)
assert.equal(invalid,2);assert.equal(duplicates,1)
assert.equal(groups.length,7)
const [elapsed,tower]=groups
assert.equal(elapsed.metric,'elapsedMs');assert.equal(tower.metric,'towerMs')
for(const g of [elapsed,tower]){
 assert.equal(g.verifiedPlayers,30);assert.equal(g.madMs,2000)
 assert.equal(g.status,'已筛查');assert.equal(g.candidates.length,1)
 assert(g.candidates[0].modifiedZ < -3.5)
}
assert.equal(elapsed.candidates[0].id,'a');assert.equal(tower.candidates[0].id,'b')
assert(groups.slice(2).every(g=>g.status==='样本不足'&&!g.candidates.length))
assert.equal(groups.find(g=>g.assisted).runs,2)
const after=review([run('after',{revives:1,towerRevives:0,noHit:false})]).groups
assert.equal(after[0].assisted,true);assert.equal(after[1].assisted,false)
const incomplete=run('oldAlbum',{elapsedMs:125000,newCount:1})
const hurt=run('hurt',{elapsedMs:126000,noHit:false})
const selected=options=>review([...baseline,incomplete,hurt],options).groups[0].candidates.map(r=>r.id)
assert.deepEqual(selected(),['oldAlbum','hurt'])
assert.deepEqual(selected({full:true}),['hurt'])
assert.deepEqual(selected({noHit:true}),['oldAlbum'])
assert.deepEqual(selected({full:true,noHit:true}),[])
const status=rows=>review(rows).groups[0].status
assert.equal(status([a,b]),'样本不足')
assert.equal(status([...baseline.slice(0,-1),other,a]),'样本不足')
assert.equal(status([...baseline.map(r=>({...r,elapsedMs:150000})),a]),'MAD 为零，无法判定')
assert.throws(()=>review({}),/JSON 数组/)
console.log('PASS 版本、关卡、救援分组，单局全收集和无伤筛选，双计时，逐人最佳，单侧 MAD 与样本保护')
