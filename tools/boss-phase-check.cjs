'use strict'
// node tools/boss-phase-check.cjs 直接以离线试玩配置驱动实战，无需构建。
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const create=require('../minigame/core')
const {pools}=require('../minigame/deep-battle')
const source=fs.readFileSync(path.join(__dirname,'preview.js'),'utf8')
function open(query,origin='http://127.0.0.1:8766/'){
 const location=new URL(query,origin),access=[]
 const options=vm.runInNewContext(source+'\nplayerOptions',{
   location,params:location.searchParams,keyboardInput:true,
   deviceRead:key=>{access.push(['read',key])},
   deviceWrite:key=>{access.push(['write',key]);return true}
 })
 return {s:create(options),options,access}
}
for(const [stage,values] of [[8,[2800,1120]],[10,[3900,2535,1170]]]){
 for(const [n,hp] of values.entries()){
   const level=stage-1,phase=n+1
   const {s,access,options}=open('?boss='+stage+'&phase='+phase)
   function exercise(){
     assert(s.previewBoss&&s.previewPhase&&s.boss.active&&!s.boss.cast)
     assert.equal(s.level,level);assert.equal(s.boss.phase,phase);assert.equal(s.boss.hp,hp)
     assert.equal(s.boss.state,'fight');assert(!s.lure&&!s.awaitingRadio()&&!s.atBossGate)
     assert.equal(s.mode,'ready');assert.equal(s.air,100)
     s.begin()
     for(let k=0;!s.boss.cast&&k<80;k++)s.tick(1/60)
     assert.equal(s.boss.cast?.move,pools[level][n][0])
   }
   exercise()
   s.air=0;s.tick(1/60);assert(s.canRetryBoss());assert(s.retryBoss())
   exercise()
   s.reset(level);exercise()
   options.bossPreview=stage===8?10:8
   s.reset(options.bossPreview-1)
   assert.equal(s.boss.phase,1);assert(!s.previewPhase)
   assert.equal(s.boss.state,stage===8?'ambush':'fight')
   options.bossPreview=0;s.reset(level)
   assert.equal(s.boss.state,'waiting');assert(s.awaitingRadio())
   assert.deepEqual(access,[],'分段审关、重试和切换关卡不得访问其他存档')
 }
}
for(const query of ['?boss=10','?boss=10&phase=4','?boss=10&phase=2.5','?boss=10&phase=0']){
 const {s}=open(query)
 assert.equal(s.boss.phase,1);assert.equal(s.boss.state,'ambush');assert(s.lure)
}
assert.equal(open('?boss=8&phase=3').s.boss.phase,1)
assert.equal(open('?boss=3&phase=2').s.boss.phase,1)
assert.equal(open('?boss=10&phase=3','https://example.org/').s.boss.state,'ambush')
assert.equal(open('?boss=10&phase=2&desktop=1&approach=1').s.boss.state,'waiting')
assert.equal(open('?boss=10&phase=3','file:///offline.html').s.boss.phase,3)
assert.equal(open('?preview=10&phase=3').s.boss.state,'waiting')
console.log('PASS 本机首领分段入口、5 个阶段的起手与血线、失败及暂停重试、换关、诱灯和读写隔离')
