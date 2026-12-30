'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {swimSpeed}=require('../minigame/impact')
const {capture,restore,valid}=require('../minigame/rescue-snapshot')
const {starScale}=require('../minigame/collection')
function trial(n,album=0){
 const saved={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-last':n-1,'harbor-v1-intros':14,'harbor-v1-album8':album}
 const audio=[]
 const game=create({read:k=>saved[k],write:(k,v)=>saved[k]=v,previewRun:true,lurePreview:n,bossPreview:n===10?10:0,sound:k=>audio.push(k)})
 game.begin()
 return {game,audio}
}
function tick(s,n,hz=60){for(let i=0;i<n;i++)s.tick(1/hz)}
function until(s,predicate,hz=60){
 for(let i=0;i<8*hz&&!predicate();i++)s.tick(1/hz)
 assert(predicate(),JSON.stringify([s.mode,s.lure,s.boss?.state]))
}
function approach(s,hz){
 s.move(0,1)
 until(s,()=>s.lure?.stage==='bait',hz)
 s.p.boost=3
 until(s,()=>s.lure?.stage==='strike',hz)
 s.move(0,0)
 assert.equal(s.p.boost,0)
 assert.equal(s.lure.final,s.level===9)
}
function snapshot(s){
 const a=capture({...s,mode:'lost'})
 const other=trial(s.level+1).game
 assert(valid(other,a))
 assert(restore(other,a))
 return other
}
function revive(s){
 s.revive();tick(s,190);s.closeDemo()
 assert.equal(s.mode,'play')
}
const scales=s=>s.items.filter(o=>o.key===starScale.key&&!o.gone)
{
 // 阴影与急报的防遮挡逻辑只作兜底。盐湖第一群雪鳞鱼应在拐弯前遇到，
 // 从灯前试玩点向下看时，最靠后的鱼也已离开宽 390 的视口。
 const {game:s}=trial(9)
 const bend=s.sea.at(820)
 const school=s.enemies.filter(e=>e.type===5&&e.y<bend.y+100&&e.x<=s.home.x&&e.x>bend.x)
 assert(school.length>=5&&school.length<=8)
 for(const e of school){
   assert(e.x-s.p.x>195+e.r,'雪鳞鱼进入了诱灯预览的视口')
   assert(s.sea.locate(s.p).d-s.sea.locate(e).d>=5*swimSpeed(s.level),'灯前需留足初遇提示的阅读距离')
 }
}
const pass=trial(6)
pass.game.move(0,1)
until(pass.game,()=>pass.game.lure.stage==='shadow');pass.game.move(0,0)
tick(pass.game,120);assert.equal(pass.game.lure.stage,'done')
assert.equal(pass.audio.filter(k=>k==='shadowPass').length,1)
assert.equal(snapshot(pass.game).lure.stage,'done')
for(const n of [9,10]){
 const {game:s,audio}=trial(n)
 assert(!s.bossMet[9])
 approach(s)
 assert.equal(audio.includes('radioUrgent'),n===9)
 const age=s.lure.age
 s.pause();s.dash();tick(s,125)
 assert.equal(s.lure.age,age);assert.equal(s.lure.dodgeAt,null)
 s.resume()
 s.aim(1,0,40);s.move(1,0);s.p.inv=20
 until(s,()=>s.mode==='lost')
 assert.equal(s.lure.stage,'caught');assert.equal(s.air,0);assert.equal(s.hits,1)
 assert(audio.includes('swallowed'));assert(!s.bossMet[9]);assert(!scales(s).length)
 const cold=snapshot(s)
 if(n===10){
   assert.equal(s.boss.time,0);assert.equal(s.boss.state,'ambush')
   assert(s.retryBoss());s.begin();approach(s)
   assert.equal(s.lure.window,1.05)
 }
 revive(cold);assert(cold.lure.y-cold.p.y>140);approach(cold)
 cold.dash();until(cold,()=>!cold.lure||cold.lure.stage==='report')
 if(n===10)assert.equal(cold.boss.state,'fight')
 else assert.equal(scales(cold).length,1)
}
for(const hz of [30,60,120])for(const n of [9,10])for(const late of [false,true]){
 const {game:s,audio}=trial(n)
 approach(s,hz)
 if(late)tick(s,Math.ceil(hz*s.lure.window)-1,hz)
 const {x,y}=s.p,air=s.air
 s.dash();s.dash()
 assert.equal(s.dashes,1)
 until(s,()=>!s.lure||s.lure.stage==='report',hz)
 assert(Math.hypot(s.p.x-x,s.p.y-y)>80);assert(!s.hits)
 assert.equal(s.air,n===10?100:air)
 assert.equal(audio.includes('sigh'),n===9)
 if(n===10){
   assert(s.bossMet[9]);assert.equal(s.boss.time,0);assert.equal(s.boss.state,'fight')
   assert.deepEqual([s.boss.hp,s.boss.cast],[3900,null]);continue
 }
 assert.equal(scales(s).length,1)
 tick(s,hz,hz);assert(audio.includes('receiver'))
 assert.equal(scales(snapshot(s)).length,1)
 const item=scales(s)[0]
 s.move(item.x-s.p.x,item.y-s.p.y)
 until(s,()=>s.cacheMask&starScale.bit,hz)
 s.move(0,0);assert.equal(scales(s).length,0)
 const after=snapshot(s)
 assert.equal(scales(after).length,0);assert(after.cacheMask&starScale.bit)
}
const replay=trial(9,starScale.bit).game
approach(replay);replay.dash();tick(replay,100)
assert(!scales(replay).length)
console.log('PASS 头顶掠影、两次诱灯、暂停、被吞、复活与重试、30/60/120 Hz 首尾帧冲刺、鳞片掉落与冷启动、实战开场')
