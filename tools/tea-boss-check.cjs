'use strict'
// 只在本机造独立首领房。每帧打一发远超整条血量的测试弹，检查护甲、切段、掉落与退场。
const assert=require('node:assert/strict')
const createGame=require('../minigame/core')
const encounter=require('../minigame/boss')
const {field,menu,cue,reset,room,release}=require('../minigame/tea-battle')
const {bosses}=require('../minigame/tea-bosses')
const {files}=require('../minigame/crab-file')
const {bossDrops}=require('../minigame/collection')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
const {seeded}=require('./balance.cjs')
const noop=()=>{}
function combat(s,random,recordBoss=noop){
 return encounter(s,{random,sound:noop,music:noop,notice:noop,hurt:noop,controlsOff:noop,effect:noop,recordBoss})
}
// 用实际弹道命中一次，覆盖声爆范围、霰弹齐射、蓄能和环刃，而非只调用伤害函数。
function shots(){
 for(const level of [13,17])for(const at of ['start','open','shift'])for(let k=0;k<7;k++){
   const random=seeded(42),exposed=at==='open'
   const s=createGame({read:()=>null,write:noop,rogueStart:{mode:'stage',level,seed:4242},bossPreview:level+1,random})
   s.begin();s.tick(1/60);s.rogueInput(-2);s.numbers=true
   const b=s.boss
   b.spawn=6
   if(exposed)for(let t=0;t<160&&room(b)===0;t++)s.tick(1/60)
   if(at==='shift'){
     b.dealtCasts=4
     combat(s,random).hit(1e7)
     assert.equal(b.state,'shift')
   }
   assert.equal(s.mode,'play')
   assert.equal(room(b)>0,exposed)
   const hp=b.hp
   s.shots.push({x:b.x,y:b.y-b.r+2,r:5,k,a:Math.PI/2,v:450,distance:0,len:155,charge:1.5,hit:[]})
   s.tick(1/60)
   assert.equal(b.hp<hp,exposed)
   assert.equal(b.flash>0,exposed)
   assert.equal(b.guardFlash>0,!exposed)
   assert.equal(s.bossDamage,hp-b.hp)
   assert.equal(s.damageDealt,hp-b.hp)
   assert.equal(b.chain||0,exposed?1:0,'格挡不能积攒连击')
   assert.equal((b.comboLeft||0)>0,exposed)
   assert.equal(s.hitNumbers.length,exposed?1:0)
   if(exposed)assert.equal(s.hitNumbers[0].value,hp-b.hp)
 }
 console.log('PASS 甲有余、盖婶七种枪械实弹，合盾和转段不扣血、不跳字、不计连击，开盾才受伤')
}
shots()
// 第四招出完才进入破甲。下一阶段恢复全挡，标准挑战继续使用基础伤害。
for(const level of [13,17]){
 const random=seeded(79)
 const s=createGame({read:()=>null,write:noop,rogueStart:{mode:'stage',level,seed:112358},bossPreview:level+1,random})
 const sim=combat(s,random),b=s.boss
 const exposed=require('../minigame/tea-battle').exposed
 assert.equal(exposed(s),false)
 for(let i=0;i<1200&&b.dealtCasts<4;i++)sim.step(1/60)
 assert.equal(b.dealtCasts,4)
 assert.equal(exposed(s),true)
 const base=level===13?130:100
 assert.equal(sim.hit(100),2*base)
 assert.equal(exposed({...s,rogue:null}),false)
 sim.hit(1e7)
 assert.equal(b.state,'shift')
 assert.equal(exposed(s),false)
 assert.equal(sim.hit(100),0)
}
function run(level,seed,revive){
 const random=seeded(seed)
 const s=createGame({read:()=>null,write:noop,rogueStart:{mode:'stage',level,seed},bossPreview:level+1,random})
 const b=s.boss
 assert.equal(b.tea,level);assert.equal(b.name,bosses[level].name)
 assert.equal(b.state,'fight');assert.equal(b.big,level===17)
 assert(files[level].story.length&&files[level].note.length)
 const done=[],seen=new Set(),stages=b.big?3:2,attacks=Array.from({length:stages},()=>[])
 const sim=combat(s,random,t=>done.push(t))
 let interrupted=false,prior,invoked=false
 for(let frame=0;frame<4200&&b.active;frame++){
   const phase=b.phase,a=b.cast
   if(a&&revive&&!interrupted&&a.age>1.05){reset(b);b.cooldown=1;interrupted=true;continue}
   const text=cue(b)
   if(text)seen.add(text.words)
   sim.step(1/60)
   if(a&&!b.cast){
     assert.notEqual(a.move,prior);prior=a.move
     attacks[phase-1].push(a.move)
   }
   if(b.cast)field(b,e=>{
     assert(Number.isFinite(e.r+e.x+e.y+e.q+e.k+e.fade))
     if(e.hot)invoked=true
   })
   if(!sim.canFight())continue
   const before=b.hp
   const armor=b.dealtCasts<4
   const budget=room(b),preparing=!b.cast||b.cast.age<release[b.cast.move]
   const dealt=sim.hit(1e7,{x:b.x-32,y:b.y-10})
   assert.equal(dealt,before-b.hp)
   if(armor){
     if(preparing)assert.equal(dealt,0)
     else{
       const limits=b.big?[1,.65,.30,0]:[1,.5,0]
       const ceiling=Math.round(b.max*limits[b.phase-1]),floor=Math.round(b.max*limits[b.phase])
       assert.equal(b.hp,ceiling-Math.floor((ceiling-floor)*(b.dealtCasts+1)/5))
     }
     assert.equal(dealt,budget)
     assert.equal(room(b),0)
     assert.equal(sim.hit(10,{x:b.x+32,y:b.y+10}),0)
   }
   assert(b.hp>=0&&b.hp<=before)
 }
 assert.equal(b.state,'dead');assert(!b.active)
 assert.equal(done.length,1);assert.equal(s.air,100)
 assert(invoked)
 assert.equal(interrupted,revive)
 for(const [i,pack] of attacks.entries()){
   const pool=menu({...b,phase:i+1}).map(m=>m[0])
   assert.equal(new Set(pack).size,4)
   assert(pack.every(id=>pool.includes(id)))
   if(level===17)assert.equal(pack[0],['toad','skip','gaiwan'][i])
   assert.equal(pack.length,4)
 }
 for(const words of Object.values(bosses[level].lines))assert(seen.has(words))
 const item=s.items.filter(a=>a.key===bossDrops[level].key)
 assert.equal(item.length,1)
 assert(!item[0].gone)
 assert(Math.hypot(item[0].x-s.p.x,item[0].y-s.p.y)>=68)
 return done[0]
}
function snapshot(level){
 const data={'harbor-v1-open':17,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':(1<<18)-1}
 const s=createGame({read:k=>data[k],write:(k,v)=>data[k]=v,random:()=>.16,bossPreview:level+1})
 s.begin()
 for(let j=0;j<94;j++)s.tick(1/60)
 assert(s.boss.cast)
 s.air=.001;s.tick(1/60)
 const snap=capture(s)
 assert(valid(s,snap))
 assert(!valid(s,{...snap,boss:{...snap.boss,tea:level===13?17:13}}))
 assert(!valid(s,{...snap,boss:{...snap.boss,cast:{...snap.boss.cast,age:99}}}))
 if(level===17){
   assert(!valid(s,{...snap,boss:{...snap.boss,teaSet:9}}))
   assert(!valid(s,{...snap,boss:{...snap.boss,phase:2,roundPhase:2}}))
   const oldService={...snap.boss,teaSet:3,move:'spill',skill:'茶满送客',lastMove:'spill',cast:{...snap.boss.cast,move:'spill',span:3.15}}
   assert(restore(s,{...snap,boss:oldService}));assert.equal(s.boss.cast.move,'toad')
   assert.equal(s.boss.skill,'茶宠金蟾');assert.equal(oldService.cast.move,'spill')
   const repair={...snap.boss,teaSet:3,phase:2,roundPhase:2,hp:Math.round(snap.boss.max*.65),
     deck:[0,1,3],lastMove:'kintsugi',move:'kintsugi',skill:'金缮',cast:{...snap.boss.cast,move:'kintsugi',span:3.49}}
   assert(restore(s,{...snap,boss:repair}));assert.equal(s.boss.cast.move,'skip')
   assert.equal(s.boss.skill,'壶盖打水漂');assert.equal(repair.cast.move,'kintsugi')
   reset(s.boss);assert.deepEqual(s.boss.deck,[1,2,3,0,4])
   const legacy={...snap.boss,lastMove:'pour',move:'pour',cast:{...snap.boss.cast,move:'pour',span:2.82}}
   delete legacy.teaSet
   assert(valid(s,{...snap,boss:legacy}))
   const vortex={...snap.boss,teaSet:2,phase:3,roundPhase:3,hp:Math.round(snap.boss.max*.30),
     deck:[0,1,2],lastMove:'vortex',move:'vortex',skill:'回旋茶盏',cast:{...snap.boss.cast,move:'vortex',span:2.68}}
   assert(!valid(s,{...snap,boss:{...vortex,cast:{...vortex.cast,span:7}}}))
   assert(restore(s,{...snap,boss:vortex}))
   assert.equal(vortex.cast.move,'vortex','旧档迁移不能改写原始快照')
   assert.equal(s.boss.hp,vortex.hp)
   assert.equal(s.boss.cast.move,'gaiwan')
   assert.equal(s.boss.move,s.boss.cast.move)
   assert.equal(s.boss.lastMove,s.boss.cast.move)
   reset(s.boss)
   assert.deepEqual(s.boss.deck,[0,3,4,1,2,5],'复活时被打断的盖碗应回到手牌')
 }
 assert(restore(s,snap))
 s.revive();for(let j=0;j<195;j++)s.tick(1/60)
 s.closeDemo()
 assert.equal(s.mode,'play');assert.equal(s.boss.cast,null)
 assert.equal(s.boss.deck.length,4)
 assert.equal(s.boss.cooldown,1)
}
for(const i of [13,17]){
 snapshot(i)
 const times=[]
 for(const seed of [17,79,240,418])for(const revive of [false,true])times.push(run(i,seed,revive))
 console.log('PASS',bosses[i].name,'每段完整四招、原地复活、登场转段落败对白、补满氧气及手动拾取。极限输出时长',Math.min(...times).toFixed(2),'秒')
}
