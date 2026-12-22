'use strict'
// 独立于界面验证标准挑战从结算到本机、断网及模拟云档的完整计时。
const assert=require('node:assert/strict')
const {makeRun,validRun,addRun,challengeEligible}=require('../minigame/clear-record')
const clearLog=require('../minigame/clear-log')
const shared={damage:1,tank:1,drain:1,critical:1,combo:1,reload:1,magnet:1,bubble:1,mods:[]}
const gear={...shared,rifle:1,pierce:1,sonic:1,speed:1,armor:1}
let serial=0
const now=()=>1800000000000+serial
function tower(fields={}){
 return {level:4,gameVersion:'1.0.0',runId:'runchallenge'+(++serial),challenge:true,gear:{...gear,mods:[]},
   album:[0,0,0,0,7],stamps:[0,0,0,0,7],cacheMask:0,medals:[true,true,false],
   elapsed:152.1234,approachTime:120,boss:{time:32},route:{par:140},arrivalAir:40,
   hits:2,kills:13,revives:0,approachRevives:0,retries:0,dashes:3,nets:1,bubbles:1,tanks:1,
   salvaged:2,fired:202,shotCounts:[53,132,10,7],criticals:53,damageDealt:4200,bossDamage:3300,...fields}
}
const run=s=>makeRun(s,s.runId,now())
const first=run(tower())
assert(validRun(first));assert(challengeEligible(first))
assert.equal(first.elapsedMs,152124);assert.equal(first.towerMs,120000)
assert.equal(first.mode,'challenge');assert.deepEqual(first.gear,gear)
const tuned={damage:1.15,tank:1.1,drain:.95,critical:1.2,combo:1.3,reload:.8,magnet:1.3,bubble:1.1,
 rifle:1.15,pierce:1.15,sonic:1.15,speed:1.1,armor:.9,mods:['reserve','last']}
const plain=tower({challenge:false,elapsed:143,gear:tuned})
const normal=run(plain)
assert(validRun(normal));assert(!challengeEligible(normal))
tuned.mods.pop();assert.equal(normal.gear.mods.length,2)
assert.equal(first.v,3)
const challengeV2={...first,v:2,rules:'chapter1-140-v2',gear:shared}
assert(validRun(challengeV2)&&challengeEligible(challengeV2))
assert(validRun({...challengeV2,mode:'normal',gear:{...shared,damage:1.15}}))
assert(!validRun({...challengeV2,gear:{...shared,damage:1.15}}))
assert(!validRun({...challengeV2,gear}))
assert(!validRun({...first,gear:shared}))
for(const [key,extreme] of Object.entries({rifle:1.16,pierce:1.16,sonic:1.16,speed:1.11,armor:.89})){
 assert(!validRun({...normal,gear:{...gear,[key]:extreme}}))
 const bad={...first,gear:{...gear,[key]:normal.gear[key]}}
 assert(!validRun(bad)&&!challengeEligible(bad))
}
for(const bad of [{gear:tuned},{gear:{...gear,mods:['last']}},{gear:{...gear,reload:.98}},
   {gear:{...gear,crit:1}},{mode:'speed'},{mode:'normal',gear:{...gear,mods:['last','last']}},
   {mode:'normal',gear:{...gear,mods:['current','reserve','last']}},{mode:'normal',gear:{...gear,mods:['fake']}},
   {mode:'normal',gear:{...gear,damage:Infinity}},{mode:'normal',gear:{...gear,combo:2}},
   {rules:'chapter1-140-v1'},{preview:'false'},{verified:true},{rankCandidate:true}]){
 assert(!validRun({...first,...bad}))
}
const crab=run(tower({level:2,route:{par:126},stamps:[0,0,7,0,0],bossDamage:2500,approachTime:0,elapsed:114}))
assert(validRun(crab));assert(challengeEligible(crab))
assert(!challengeEligible({...crab,bossDamage:250}))
const invalid=[{previewRun:true},{previewBoss:true},{replay:true},{gatePreview:true},{dockPreview:true},
 {revives:1},{retries:1},{bossDamage:330},{bossDamage:3299},{fired:203}]
for(const extra of invalid){
 const ignored=run(tower({...extra,elapsed:147}))
 assert(validRun(ignored));assert(!challengeEligible(ignored))
 const stats=[normal,first,ignored].reduce(addRun,null)
 assert.equal(stats.stages[4].bestChallengeMs,first.elapsedMs)
 assert.equal(stats.stages[4].bestNormalMs,normal.elapsedMs)
 assert.equal(stats.challengeClears,1)
}
const {mode,gear:before,preview,...old}=normal
const legacy={...old,v:1,rules:'chapter1-140-v1'}
assert(validRun(legacy));assert(!challengeEligible(legacy))
const oldStats=addRun(null,legacy)
delete oldStats.stages[4].bestNormalMs
assert.equal(addRun(oldStats,first).stages[4].bestNormalMs,legacy.elapsedMs)
assert(!validRun({...legacy,mode:'challenge'}))
async function main(){
 const cache=new Map(),user='demo'
 const account={user,demo:true,get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),now}
 const log=clearLog(account)
 const t=tower()
 assert(log.append(t));assert(log.append(t))
 assert(log.append(plain))
 assert.equal(log.stats().clears,2)
 assert.equal(log.stats().stages[4].bestChallengeMs,first.elapsedMs)
 assert(log.append(tower({elapsed:150.25})))
 assert.equal(log.stats().stages[4].bestChallengeMs,150250)
 assert.equal(log.stats().challengeClears,2)
 await log.sync(user,null,()=>true)
 assert.deepEqual(clearLog(account).stats(),log.stats())
 assert.equal(log.stats().stages[4].bestNormalMs,143000)
 assert.equal(log.stats().stages[4].bestChallengeMs,150250)
 console.log('PASS 逐局装备、首领伤害、整关挑战计时、排除救援/预览、旧档迁移、离线与模拟云档最佳一致')
}
main().catch(error=>{console.error(error);process.exitCode=1})
