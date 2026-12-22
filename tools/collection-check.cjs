'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {startDive}=require('./balance.cjs')
const {albums,loadAlbum,crabMailBit}=require('../minigame/collection')
const {capture,restore}=require('../minigame/rescue-snapshot')
const fresh=()=>({'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14})
function dive(st,i){
 const g=create({read:k=>st[k],write:(k,v)=>st[k]=v})
 g.reset(i);startDive(g)
 return g
}
function at(g,p){
 // 本组只测收藏结算，进舱前使用战后场景。实战通关另由 balance 和 boss-check 验证。
 if(p===g.goal&&g.boss){
   g.boss.state='dead'
   if(g.route.parAtBoss){g.approachTime=g.elapsed;g.approachRevives=g.revives}
 }
 g.p.x=p.x;g.p.y=p.y;g.tick(1/60)
}
assert.equal(new Set(albums.flat().map(k=>k.name)).size,13)
const mail=albums[2][3]
assert.deepEqual([mail.id,mail.key,mail.bit,mail.name,mail.rarity],[3,'crab-mail',8,'未送达的信','稀有'])
assert.equal(mail.bit,crabMailBit)
assert.equal(crabMailBit,require('../minigame/archive').crabMailBit)
assert.equal(loadAlbum(k=>k==='album2'?15:0)[2],7)
// 先限时全收集、再不限时无伤投递。每次都重新读档，累计分不能回退。
{
 const save=fresh(),fast=dive(save,4)
 for(const k of fast.relics)at(fast,k)
 fast.elapsed=117;fast.hits=28;at(fast,fast.goal)
 assert.equal(fast.progress().score,90)
 const clean=dive(save,4)
 clean.elapsed=190;at(clean,clean.goal)
 assert.deepEqual(clean.medals,[true,false,true])
 assert.equal(clean.progress().added,0)
 assert.equal(clean.progress().score,100)
 const later=dive(save,4)
 later.elapsed=200;later.hits=2;at(later,later.goal)
 assert.equal(later.progress().score,100)
}
let gates=0,weapons=0,bottles=0
for(let i=0;i<5;i++){
 const state=fresh(),g=dive(state,i)
 if(i){
   const nets=g.walls.filter(w=>w.k==='net')
   assert.equal(nets.length,g.sea.cuts.length)
   for(const w of nets){
     assert.equal(w.axis.kind,'cut');gates++
     const u=w.axis.ux,v=w.axis.uy
     g.p.x=w.x-u*62;g.p.y=w.y-v*62
     g.move(u,v)
     for(let j=0;j<52;j++)g.tick(1/60)
     assert(!w.gone);assert(g.nearNet()===w)
     assert((w.x-g.p.x)*u+(w.y-g.p.y)*v>=19)
     g.dash();for(let j=0;j<15;j++)g.tick(1/60)
     assert(w.gone);assert((g.p.x-w.x)*u+(g.p.y-w.y)*v>0)
     g.move(0,0);g.p.boost=0
   }
   const legacy=dive({...fresh(),'harbor-v1-letters':1<<i},i)
   assert.equal(legacy.progress().found,1);assert(legacy.relics[0].gone)
   assert.equal(legacy.progress(i-1).found,0)
 }
 const r=dive(fresh(),i)
 at(r,r.relics[0]);at(r,r.relics[0]);assert.equal(r.progress().found,1)
 assert.equal(r.progress(i,false).found,0)
 r.air=0;r.tick(1/60);assert.equal(r.mode,'lost')
 r.revive();for(let j=0;j<185;j++)r.tick(1/60);r.closeDemo()
 assert.equal(r.progress().found,1);assert.equal(r.mode,'play')
 at(r,r.goal);assert.equal(r.progress().score,50+30/r.progress().total)
 const z=dive(state,i)
 at(z,z.relics[0]);z.reset();assert.equal(z.progress().found,0)
 startDive(z);z.hits=2;z.elapsed=500;at(z,z.goal);assert.equal(z.progress().score,50)
 z.reset();startDive(z);at(z,z.goal);assert.equal(z.progress().score,70)
 for(let j=0;j<z.relics.length;j++){
   const g=dive(state,i)
   assert.equal(g.items.filter(a=>a.kind==='relic').length,z.relics.length-j)
   assert(g.items.includes(g.relics[j]))
   at(g,g.relics[j]);g.hits=1;g.elapsed=500;at(g,g.goal)
   assert.equal(g.progress().added,1)
   assert.equal(g.progress().score,70+30*(j+1)/g.progress().total)
 }
 if(i===2){
   const before=dive(state,i)
   assert.equal(before.relics.length,3)
   assert(!before.items.some(k=>k.key===mail.key))
   assert.equal(before.progress().score,92.5)
   // 旧存档中已拾取的信单独恢复，地图上的普通藏品保持原来的三个位。
   state['harbor-v1-bossLog2']=JSON.stringify({counts:{legacy:1},best:22})
   state['harbor-v1-crabMail']='1'
 }
 const done=dive(state,i)
 assert(done.relics.every(k=>k.gone));assert.equal(done.progress().score,100)
 assert.equal(done.progress().added,0)
 // 已入柜物件原位变成单次补给，领取不增加藏品数。复活保留已领和未领的状态。
 const original=dive(fresh(),i)
 assert.equal(done.items.length,original.items.length)
 assert(!done.items.some(a=>a.kind==='relic'))
 for(const relic of original.relics){
   const replay=dive(state,i),index=original.items.indexOf(relic),reward=replay.items[index]
   assert.deepEqual([reward.x,reward.y],[relic.x,relic.y])
   assert(!reward.hidden&&!reward.gone&&!reward.dropped)
   replay.air=50
   at(replay,reward)
   assert(reward.gone)
   if(reward.kind==='gun'){
     weapons++
     assert(reward.gun>0&&replay.owned[reward.gun])
     assert.equal(replay.ammo[reward.gun],replay.capacity[reward.gun])
   }else{
     bottles++
     assert.equal(reward.kind,'tank')
     assert.equal(replay.air,100)
     assert(original.items.every(a=>a.kind!=='tank'||Math.hypot(a.x-reward.x,a.y-reward.y)>250))
   }
   assert.equal(replay.cacheMask,0)
   assert.equal(replay.progress().added,0)
   assert.equal(replay.progress().score,100)
   replay.air=0;replay.tick(1/60)
   const snap=capture(replay)
   assert(restore(replay,snap),relic.key)
   assert(replay.items[index].gone)
   assert.equal(replay.items[index].kind,reward.kind)
   assert.equal(replay.items[index].gun,reward.gun)
   for(const other of original.relics)if(other!==relic)assert(!replay.items[original.items.indexOf(other)].gone)
   assert(replay.relics.every(k=>k.gone))
   assert.equal(replay.progress().added,0)
 }
 done.revives=1;done.hits=5;at(done,done.goal);assert.equal(done.progress().score,100)
}
const run=dive(fresh(),2)
at(run,run.relics[1])
run.account.defeated(2,26)
run.boss.state='dead';run.boss.mailDrop={x:run.p.x,y:run.p.y}
run.tick(1/60)
assert.equal(run.progress().added,2)
assert.equal(run.progress().found,2)
assert.equal(run.progress().score,15)
assert.equal(run.progress(2,false).mask,crabMailBit)
run.reset()
assert.equal(run.progress().found,1)
assert.equal(run.progress().added,0)
assert.equal(run.progress().score,7.5)
assert.equal(gates,7)
assert.deepEqual([weapons,bottles],[8,4])
console.log('PASS 7 shortcut gates, 12 map relics, 1 rare letter, 8 replay weapons, 4 replay tanks, revive, migration, score accumulation across saves')
