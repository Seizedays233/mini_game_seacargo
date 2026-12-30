'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {isChest,openChest}=require('../minigame/arsenal')
const {startDive}=require('./balance.cjs')
const {albums,loadAlbum,crabMailBit,starScale,bossDrops}=require('../minigame/collection')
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
assert.equal(new Set(albums.flat().map(k=>k.name)).size,32)
const mail=albums[2][3]
assert.deepEqual([mail.id,mail.key,mail.bit,mail.name,mail.rarity],[3,'crab-mail',8,'未送达的信','稀有'])
assert.equal(mail.bit,crabMailBit)
assert.equal(crabMailBit,require('../minigame/archive').crabMailBit)
assert.equal(loadAlbum(k=>k==='album2'?15:0)[2],7)
// 真实退场与游近拾取；只把输出伤害换成快速跳阶段，防止和关卡路线、招式随机性耦合。
for(const i of [7,9]){
 const {makeRun,validRun,addRun}=require('../minigame/clear-record')
 const save={...fresh(),'harbor-v1-open':9},trophy=bossDrops[i],bit=i===7?2:4
 assert.equal(trophy.bit,bit)
 assert.equal(trophy.key,i===7?'reel-comb':'echo-record')
 assert.equal(trophy.rarity,'稀有')
 function defeat(g){
   const e=require('../minigame/boss')(g,{effect(){},controlsOff:g.controlsOff,notice(){},sound(){},music(){},
     recordBoss(t){g.account.defeated(i,t);g.bossRecords=g.account.records()}})
   e.enter(true)
   if(i===9)e.awaken(true)
   e.step(.01)
   for(let n=0;n<(i===7?2:3);n++)e.hit(5000)
   assert.equal(g.boss.state,'dying')
   assert(!g.items.some(a=>a.key===trophy.key))
   for(let f=0;f<180&&g.boss.active;f++)e.step(1/60)
   assert.equal(g.boss.state,'dead')
   return g.items.filter(a=>a.key===trophy.key&&!a.gone)
 }
 const g=dive(save,i)
 assert(!g.items.some(a=>a.key===trophy.key))
 const [prize,...extra]=defeat(g)
 assert(prize&&!extra.length)
 assert.equal(g.album[i],0,'只击败不拾取不能入柜')
 assert(Math.hypot(prize.x-g.p.x,prize.y-g.p.y)>34*g.gear.magnet)
 const cold=capture({...g,mode:'lost'})
 const backup=dive({...save},i)
 assert(restore(backup,cold),'未领取的战利品能随快照恢复')
 assert.deepEqual(backup.items.find(a=>a.key===trophy.key),prize)
 assert(!restore(backup,{...cold,trophy:{x:g.boss.cx+200,y:prize.y}}))
 const missed=dive({...save},i)
 assert.equal(defeat(missed).length,1,'上次漏拾，这次仍掉落')
 at(missed,missed.goal)
 assert.equal(missed.mode,'win','漏拾藏品也能送达')
 assert(!(missed.album[i]&bit))
 at(g,prize)
 assert(prize.gone)
 assert.equal(g.album[i],bit,'游近即入柜，不必先送达')
 const owned=dive({...save},i)
 assert.equal(owned.album[i],bit)
 assert.equal(defeat(owned).length,0,'已拾取不再重复掉落')
 assert(!restore(backup,capture({...g,mode:'lost'})),'其他档案不能通过复活解锁物品')
 assert(restore(owned,capture({...g,mode:'lost'})))
 assert.equal(owned.cacheMask,bit)
 assert(!owned.items.some(a=>a.key===trophy.key))
 at(g,g.relics[0]);at(g,g.goal)
 assert.equal(g.mode,'win');assert.equal(g.album[i],bit*2-1);assert.equal(g.progress().score,100)
 const run=makeRun(g,g.runId,123456)
 assert(validRun(run))
 assert.equal(run.newCount,albums[i].length)
 assert(!validRun({...run,rules:'photo-v4'}))
 const legacy={...run,v:4,rules:'photo-v4',total:run.total-1,album:bit-1,picked:bit-1,newCount:run.total-1,collected:run.total-1}
 assert(validRun(legacy),'旧存档的照片数仍有效')
 assert.equal(addRun(addRun(null,run),legacy).stages[i].score,100)
}
console.log('PASS 第二章首领稀有掉落、游近入柜、漏拾重战、复活快照、旧版照片与新版结算')
// 盐湖鳞片由躲避战动态生成，与支路相片分别计数，回到潜艇才入柜。
{
 const {merge}=require('../minigame/archive'),{makeRun,validRun,addRun}=require('../minigame/clear-record')
 const save={...fresh(),'harbor-v1-open':9},g=dive(save,8)
 assert.deepEqual([starScale.id,starScale.key,starScale.bit,starScale.rarity],[1,'star-scale',2,'稀有'])
 assert.deepEqual(g.relics.map(a=>a.key),['mirror-family'])
 assert.deepEqual(g.items.filter(a=>a.kind==='relic'),g.relics)
 function avoid(s){
   at(s,s.lure);s.dash()
   for(let frame=0;frame<100;frame++)s.tick(1/60)
   return s.items.filter(a=>a.key===starScale.key)
 }
 const scales=avoid(g);assert.equal(scales.length,1)
 const drop=scales[0];at(g,drop)
 assert(drop.gone);assert.equal(g.cacheMask,2);assert.equal(g.album[8],0)
 assert.equal(dive({...save},8).album[8],0)
 at(g,g.relics[0]);assert.equal(g.cacheMask,3)
 at(g,g.goal);assert.equal(g.album[8],3);assert.equal(g.progress().score,100)
 const run=makeRun(g,g.runId,123456)
 assert(validRun(run));assert.equal(run.newCount,2)
 const replay=dive(save,8)
 assert.equal(replay.album[8],3);assert.equal(replay.progress().added,0)
 assert(!replay.items.some(a=>a.kind==='relic'))
 assert.equal(avoid(replay).length,0,'已送达的星灯鳞片不可重复掉落')
 const archive=album=>({stages:Array.from({length:9},(_,i)=>({album:i===8?album:0}))})
 assert.equal(merge(archive(1),archive(2)).stages[8].album,3)
 assert.equal(merge(archive(2),archive(2)).stages[8].album,2)
 const legacy={...run,v:4,rules:'photo-v4',album:1,picked:1,newCount:1,collected:1,total:1}
 assert(validRun(legacy));assert(!validRun({...run,rules:'photo-v4'}))
 assert.equal(addRun(addRun(null,run),legacy).stages[8].score,100)
}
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
let gates=0,chests=0,bottles=0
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
 at(r,r.goal);assert.equal(r.progress().score,50+Math.round(40/r.progress().total))
 const z=dive(state,i)
 at(z,z.relics[0]);z.reset();assert.equal(z.progress().found,0)
 startDive(z);z.hits=2;z.elapsed=500;at(z,z.goal);assert.equal(z.progress().score,50)
 z.reset();startDive(z);at(z,z.goal);assert.equal(z.progress().score,60)
 for(let j=0;j<z.relics.length;j++){
   const g=dive(state,i)
   assert.equal(g.items.filter(a=>a.kind==='relic').length,z.relics.length-j)
   assert(g.items.includes(g.relics[j]))
   at(g,g.relics[j]);g.hits=1;g.elapsed=500;at(g,g.goal)
   assert.equal(g.progress().added,1)
   assert.equal(g.progress().collectionScore,Math.round(40*(j+1)/g.progress().total))
   assert.equal(g.progress().score,60+g.progress().collectionScore)
 }
 if(i===2){
   const before=dive(state,i)
   assert.equal(before.relics.length,3)
   assert(!before.items.some(k=>k.key===mail.key))
   assert.equal(before.progress().score,90)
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
   if(reward.kind==='gun'){
     chests++
     assert(isChest(replay,reward));assert(!reward.gone)
     const token=openChest(replay,reward,()=>0)
     assert.equal(token.kind,'buff');assert(reward.gone)
     token.age=.3;at(replay,token);assert(token.gone);assert(replay.buffs.speed)
     assert(reward.gun>0&&replay.owned[reward.gun])
     assert.equal(replay.ammo[reward.gun],replay.capacity[reward.gun])
   }else{
     bottles++
     assert.equal(reward.kind,'tank');assert(reward.gone)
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
assert.equal(run.progress().score,20)
assert.equal(run.progress(2,false).mask,crabMailBit)
run.reset()
assert.equal(run.progress().found,1)
assert.equal(run.progress().added,0)
assert.equal(run.progress().score,10)
assert.equal(gates,7)
assert.deepEqual([chests,bottles],[8,4])
console.log('PASS 7 shortcut gates, 12 map relics, 1 rare letter, 8 replay chests, 4 replay tanks, revive, migration, score accumulation across saves')
