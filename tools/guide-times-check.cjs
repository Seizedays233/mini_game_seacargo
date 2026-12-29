'use strict'
// 只用内存中的设备存储，按真实拾取、结算和图鉴解锁路径检查时间。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {merge,enemyThresholds}=require('../minigame/archive')
const {capture,restore}=require('../minigame/rescue-snapshot')
const {startDive}=require('./balance.cjs')
let clock=1700000000000
const fresh=()=>({'harbor-v1-open':17,'harbor-v1-guide':'off','harbor-v1-intros':127})
function play(disk,level,cloud){
 const s=create({read:k=>disk[k],write:(k,v)=>disk[k]=v,now:()=>clock,cloud})
 s.reset(level)
 startDive(s)
 return s
}
function at(s,item){
 s.p.x=item.x;s.p.y=item.y;s.tick(1/60)
}
{
 const disk=fresh(),s=play(disk,1),first=clock
 at(s,s.relics[1]);clock++
 at(s,s.relics[0]);clock++
 const order={1:{0:first+1,1:first}}
 assert.deepEqual(s.relicUnlockedAt,order)
 assert.deepEqual(s.account.relicTimes(),{},'普通藏品须送达才入柜')
 const cold=play(disk,1)
 assert.deepEqual(cold.relicUnlockedAt,{})
 const snap=capture({...s,mode:'lost'})
 assert(restore(cold,snap))
 assert.deepEqual(cold.relicUnlockedAt,order)
 at(s,s.goal)
 assert.equal(s.mode,'win')
 assert.deepEqual(play(disk,1).relicUnlockedAt,order)
}
{
 const disk=fresh(),type=2
 // 珊瑚窄峡首段的爆炸桶由玩家引爆，击破附近的棘刺水母。
 disk['harbor-v1-enemyLog']=JSON.stringify([{},{},{prior:enemyThresholds[type]-1}])
 const s=play(disk,2)
 Object.assign(s.p,s.sea.at(270,-32))
 const b=s.barrels[0]
 s.aim(b.x-s.p.x,b.y-s.p.y,40);s.off()
 for(let j=0;j<90&&!b.gone;j++)s.tick(1/60)
 assert.equal(s.enemyCounts[type],enemyThresholds[type])
 assert.equal(s.enemyUnlockedAt[type],clock)
 const saved=clock++
 s.account.defeatEnemy(type)
 assert.equal(play(disk,2).enemyUnlockedAt[type],saved)
 s.account.defeated(2,28)
 assert(s.account.takeCrabMail())
 assert.equal(play(disk,2).relicUnlockedAt[2][3],clock)
 clock++
 assert(!s.account.takeCrabMail())
 assert.equal(s.account.relicTimes()[2][3],clock-1)
}
{
 const disk={...fresh(),'harbor-v1-enemyLog':'[{"guest":7}]','harbor-v1-album1':3}
 const s=play(disk,1)
 s.account.defeatEnemy(0);at(s,s.goal)
 assert.equal(s.album[1],3)
 assert.deepEqual(s.account.enemyTimes(),{})
 assert.deepEqual(s.account.relicTimes(),{})
}
{
 const old={enemyCounts:[{pc:7}],stages:[{album:1}]}
 const saved=merge(old,null,clock)
 assert(!saved.enemyUnlockedAt&&!saved.relicUnlockedAt)
 assert.deepEqual(merge(saved,{enemyUnlockedAt:{0:12},relicUnlockedAt:{0:{0:15}}}),saved,'时间不能脱离解锁记录')
 const one={...old,enemyUnlockedAt:{0:920},relicUnlockedAt:{0:{0:301}}}
 const two={...old,enemyUnlockedAt:{0:820},relicUnlockedAt:{0:{0:401}}}
 const result=merge(one,two)
 assert.deepEqual(result,merge(two,one))
 assert.deepEqual(result.enemyUnlockedAt,{0:820})
 assert.deepEqual(result.relicUnlockedAt,{0:{0:301}})
 assert.deepEqual(merge(result,result),result)
 assert.deepEqual(merge({enemyCounts:[{pc:3}]},{enemyCounts:[{pad:2}]},clock).enemyUnlockedAt,{0:clock})
}
async function remote(){
 let user='one'
 const cloudData={}
 const cloud=async({action,data,runs})=>{
   if(action==='clears')return {ok:true,user,accepted:runs.map(r=>r.id),clearStats:runs.reduce(require('../minigame/clear-record').addRun,{})}
   if(action==='sync')cloudData[user]=merge(cloudData[user],data,clock)
   return {ok:true,user,data:merge(cloudData[user])}
 }
 const a=play(fresh(),1,cloud),b=play(fresh(),1,cloud)
 const first=clock
 at(a,a.relics[1]);clock++;at(a,a.relics[0]);at(a,a.goal)
 assert(await a.account.login()&&await a.account.flush())
 assert(await b.account.login()&&await b.account.flush())
 assert.deepEqual(b.relicUnlockedAt,{1:{1:first,0:first+1}})
 for(let j=0;j<3;j++)a.account.defeatEnemy(0)
 for(let j=0;j<2;j++)b.account.defeatEnemy(0)
 assert(await a.account.flush())
 clock++
 assert(await b.account.flush()&&await a.account.flush(true))
 assert.equal(a.enemyUnlockedAt[0],clock)
 b.account.logout();user='two'
 assert(await b.account.login()&&await b.account.flush())
 assert.deepEqual(b.enemyUnlockedAt,{})
 assert.deepEqual(b.relicUnlockedAt,{})
 console.log('PASS 初次解锁时间、逆序拾取、送达与战利品、救援、旧档、多设备合并和换号隔离')
}
remote().catch(e=>{console.error(e);process.exitCode=1})
