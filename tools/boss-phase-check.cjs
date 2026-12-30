'use strict'
// node tools/boss-phase-check.cjs 直接以离线试玩配置驱动实战，无需构建。
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const create=require('../minigame/core')
const {pools}=require('../minigame/deep-battle')
const source=['web-trials.js','preview.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')
function open(query,origin='http://127.0.0.1:8766/'){
 const location=new URL(query,origin),access=[]
 const options=vm.runInNewContext(source+'\nplayerOptions',{
   location,params:location.searchParams,keyboardInput:true,
   requireLocal:id=>require('../minigame/'+id),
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

// 盖婶试玩从普通航程的终战强度开打，战败或按 T 重置都要保留同一套配装。
const saves=require('../minigame/range-saves')
for(const phase of [1,2,3]){
 const {s,access}=open('?boss=18&kit=tea'+(phase===1?'':'&phase='+phase))
 const loadout=saves.encode(saves.capture(s))
 assert(loadout)
 function enter(){
   assert(s.previewBoss&&s.previewPhase&&s.boss.active&&!s.awaitingRadio())
   assert.equal(s.level,17);assert.equal(s.mode,'ready');assert.equal(s.air,100)
   assert.equal(s.boss.phase,phase);assert.equal(s.boss.hp,Math.round(s.boss.max*[1,.65,.30][phase-1]))
   assert.equal(s.rogue.level,24);assert.equal(s.rogue.free,0)
   assert.equal(saves.encode(saves.capture(s)),loadout)
   assert(s.owned.every((v,k)=>v&&s.ammo[k]===s.capacity[k]))
   assert.equal(s.reload,0);assert(s.stowedReload.every(t=>!t))
   const x=s.p.x,hp=s.boss.hp
   s.move(1,0)
   let bloom=false
   for(let i=0;i<45;i++){
     if(i===4)s.move(0,0)
     s.aim(0,1,40);s.tick(1/60)
     bloom||=s.shots.some(t=>t.bloom)
   }
   assert.equal(s.mode,'play');assert(s.p.x>x&&bloom)
   assert.equal(s.boss.hp,hp,'联动子弹不能穿过起手护盾')
   assert.equal(s.bossDamage,0)
   assert.equal(s.boss.chain||0,0)
   for(let i=0;i<120&&!s.bossDamage;i++){
     s.aim(s.boss.x-s.p.x,s.boss.y-s.p.y,40)
     s.tick(1/60)
   }
   assert(s.bossDamage>0,'首招开盾后应能正常扣血')
   assert.equal(s.bossDamage,hp-s.boss.hp)
 }
 enter()
 s.air=0;s.tick(1/60);assert(s.retryBoss());enter()
 s.reset(17,false,false,'ready','retry');enter()
 assert.deepEqual(access,[])
}
for(const [extra,first] of [
 ['','toad'],['&phase=2','skip'],['&phase=3','gaiwan'],['&move=skip','skip'],
 ['&phase=3&move=kiln','kiln'],['&phase=3&move=tip','gaiwan'],['&move=vortex','gaiwan'],
 ['&phase=1&move=gaiwan','toad'],['&phase=2&move=whisk','skip']
]){
 const {s,access}=open('?boss=18&kit=tea'+extra)
 for(let attempt=0;attempt<2;attempt++){
   if(attempt)s.reset(17,false,false,'ready','retry')
   assert.equal(s.mode,'ready')
   s.begin()
   for(let i=0;i<100&&!s.boss.cast;i++)s.tick(1/60)
   assert.equal(s.boss.cast?.move,first)
 }
 assert.deepEqual(access,[])
}
{
 const {s,access}=open('?boss=18&kit=tea&move=gaiwan&pierce=1')
 assert.equal(s.guns[s.weapon],2)
 assert.equal(s.boss.phase,3)
 assert.equal(s.rogue.level,24)
 assert.deepEqual(access,[])
}
assert(!open('?boss=18').s.rogue)
assert(!open('?boss=18&kit=tea','https://example.org/').s.rogue)
assert(!open('?boss=18&kit=tea&desktop=1&approach=1').s.rogue)
assert(!open('?boss=14&kit=tea').s.rogue)
console.log('PASS 盖婶独立终战试玩、三段血线、联动实弹、重试及存档隔离')
