'use strict'
// node tools/boss-retry-check.cjs。用真实摇杆输入跨过战场门槛，区分原地复活和从门口重战。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {drive,seeded,battleFrames}=require('./balance.cjs')
function dive(level,bossPreview=0){
 const save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-last':level,'harbor-v1-intros':14}
 return create({bossPreview,read:k=>save[k],write:(k,v)=>save[k]=v,random:seeded(42)})
}
function tick(s,n=1){while(n-->0)s.tick(1/60)}
function lose(s){
 s.air=.001;tick(s);assert.equal(s.mode,'lost')
}
function enter(s){
 s.move(0,s.boss.dir)
 for(let i=0;!s.boss.active&&i<120;i++)tick(s)
 assert(s.boss.active,'从门口向前游应在两秒内开战')
 s.move(0,0)
 for(let i=0;s.boss.state==='intro'&&i<120;i++)tick(s)
 assert.equal(s.boss.state,'fight')
 assert.equal(s.boss.phase,1);assert.equal(s.boss.hp,s.boss.max)
}
function approach(s,seconds){
 Object.assign(s.p,s.sea.at(s.route.length-536))
 s.elapsed=seconds-1/60
 enter(s)
}
function finish(s){
 for(let i=0;i<battleFrames&&s.mode==='play';i++)drive(s,s.goal)
 assert.equal(s.mode,'win')
}
for(const level of [2,4]){
 const s=dive(level)
 s.begin()
 Object.assign(s.p,s.sea.at(200));lose(s)
 assert(!s.canRetryBoss());s.retryBoss();assert.equal(s.mode,'lost')
 s.reset();s.begin()
 Object.assign(s.p,s.relics[0]);tick(s)
 assert.equal(s.progress().found,1)
 approach(s,114)
 for(let run=0;run<2;run++){
   assert(!s.canRetryBoss())
   s.boss.hp-=200;tick(s,100);lose(s)
   assert(s.canRetryBoss())
   const explored=s.exploration.percent(),time=s.elapsed
   s.retryBoss()
   assert.equal(s.mode,'ready');assert(!s.canRetryBoss())
   assert.equal(s.boss.state,'waiting');assert(!s.boss.active)
   assert.equal(s.boss.hp,s.boss.max);assert.equal(s.boss.serial,0)
   assert(!s.enemies.some(e=>e.reinforcement))
   assert.equal(s.darts.length+s.boss.bolts.length+s.boss.hazards.length,0)
   assert.equal(s.progress().found,1);assert(s.relics[0].gone)
   assert(s.exploration.percent()>=explored)
   assert(s.nav().remain>535)
   assert.equal(s.items.filter(a=>a.gateSupply).length,level===2?1:0)
   assert.deepEqual(s.ammo,s.capacity)
   tick(s,180);assert.equal(s.elapsed,time);assert.equal(s.air,100)
   enter(s)
   if(level===4)assert.equal(s.approachTime,114)
 }
 s.boss.hp-=200;lose(s)
 s.revive();s.retryBoss();assert(s.adBusy&&s.mode==='lost')
 tick(s,182);s.closeDemo()
 assert.equal(s.mode,'play');assert.equal(s.boss.hp,s.boss.max-200)
 lose(s);s.reset()
 assert.equal(s.p.x,s.home.x);assert.equal(s.p.y,s.home.y)
 assert.equal(s.elapsed,0);assert.equal(s.progress().found,0)
 assert(!s.canRetryBoss()&&!s.relics[0].gone&&s.approachTime==null)
}
// 1-5 限时只看入场前。进塔后的战斗、门口重试和原地复活都不改变这枚邮戳。
for(const [seconds,action,eligible] of [[135,'',true],[140,'',true],[140+1/60,'',false],[140,'retry',true],[139,'before',false],[139,'after',true]]){
 const s=dive(4)
 assert.equal(s.route.par,140)
 if(action==='before'){
   s.begin();Object.assign(s.p,s.sea.at(200));lose(s)
   s.revive();tick(s,182);s.closeDemo()
 }
 approach(s,seconds)
 if(action==='retry'){assert(s.cleanRun());lose(s);s.retryBoss();assert(!s.cleanRun());enter(s)}
 if(action==='after'){lose(s);s.revive();tick(s,182);s.closeDemo()}
 assert.equal(s.approachTime,seconds)
 finish(s)
 assert(s.elapsed>s.route.par)
 assert.equal(s.medals[1],eligible,action)
 const stats=s.account.clearStats()
 assert.equal(stats.clears,1)
 assert.equal(stats.stages[4].bestTowerMs,Math.ceil(seconds*1000))
 assert.equal(stats.stages[4].onTimeClears,Number(eligible))
 assert.equal(stats.stages[4].assistedClears,action?1:0)
 if(action)assert(!s.medals[2]&&!(s.stamps[4]&4))
 assert.equal(!!(s.stamps[4]&2),eligible,action)
}
// 门口重试后还没跨过门槛就缺氧，复活快照也要保留首次进塔成绩。
{
 const {capture,restore}=require('../minigame/rescue-snapshot')
 const s=dive(4),restored=dive(4)
 approach(s,127);lose(s);s.retryBoss();s.move(0,-1);tick(s,5);lose(s)
 assert(restore(restored,capture(s)))
 assert(restored.atBossGate&&!restored.canRetryBoss())
 assert.equal(restored.runId,s.runId);assert.equal(restored.retries,1)
 restored.revive();tick(restored,182);restored.closeDemo();enter(restored)
 assert.equal(restored.approachTime,127)
}
// 仅试打首领，不应获得限时到塔邮戳。门口重试也不能补出虚假的到塔时间。
{
 const s=dive(4,5)
 s.begin();tick(s,125);lose(s)
 assert(s.canRetryBoss());s.retryBoss();enter(s)
 finish(s)
 assert.equal(s.approachTime,null)
 assert.equal(s.account.clearStats(),null)
 assert(!s.medals[1]&&!(s.stamps[4]&2)&&!s.record)
}
console.log('PASS 两场首领门口重试、藏品与探索保留、复活、从头探索及 140 秒到塔边界')
