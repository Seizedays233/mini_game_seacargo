'use strict'
// 盖婶各阶段出招中途耗尽氧气。检查旧现场、满手牌和同一招不同阶段的时长与落点。
const assert=require('node:assert/strict')
const createGame=require('../minigame/core')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
const {menu,step,reset,cuts,trapped,currentCup,shootCup}=require('../minigame/tea-battle')
const data={'harbor-v1-open':17,'harbor-v1-last':17,'harbor-v1-guide':'off','harbor-v1-intros':(1<<18)-1}
const s=createGame({read:k=>data[k],write:(k,v)=>data[k]=v,random:()=>.16,bossPreview:18})
s.begin()
for(let j=0;j<94;j++)s.tick(1/60)
s.air=.001;s.tick(1/60)
const snap=capture(s)
assert(valid(s,snap))
function stage(phase){
 return {...snap.boss,phase,roundPhase:phase,hp:Math.round(snap.boss.max*cuts[17][phase-1])}
}
const hooks={random:()=>.3,sound:()=>{},strike:()=>false}
for(const phase of [1,2,3]){
 const base=stage(phase),pool=menu(base),deck=pool.map((_,i)=>i)
 for(const [move] of pool){
   const b={...base,cast:null,move:'',lastMove:'',cooldown:0,deck:[],previewMove:move}
   const run={p:{...s.p},air:100,previewPhase:true}
   step(b,run,0,hooks)
   assert.equal(b.cast.move,move)
   const end=move==='gaiwan'?2.68:b.cast.span // 扣空会提前收招
   while(b.cast.age+1/60<end)step(b,run,1/60,hooks)
   const label=phase+' '+move
   assert(restore(s,{...snap,boss:b}),label)
   assert.deepEqual(s.boss.cast.marks,b.cast.marks,label)
   reset(s.boss)
   assert.deepEqual([...s.boss.deck].sort(),deck,label)
   assert(valid(s,capture(s)),label)
   assert(!valid(s,{...snap,boss:{...b,deck:[...b.deck,pool.length]}}),label)
   assert(!valid(s,{...snap,boss:{...b,cast:{...b.cast,marks:[...b.cast.marks,b.cast.marks.length]}}}),label)
 }
}
// 扣中与压盏后都可能耗尽氧气。盏和压盏金蟾只存在于当前施法内，冷启动复活时重新出招。
{
 const b={...stage(3),cast:null,move:'',lastMove:'',cooldown:0,deck:[],previewMove:'gaiwan'}
 const run={p:{...s.p,shield:0,dash:0},air:100,previewPhase:true}
 const caught={...hooks,strike:()=>true}
 step(b,run,0,caught)
 assert.equal(b.cast.span,4.98)
 for(const age of [1.4,3.5,4.65]){
   while(b.cast.age<age)step(b,run,1/60,caught)
   if(age===1.4)assert(shootCup(b,0,.25,caught.sound))
   assert.equal(trapped(b),age<4.65)
   if(age===4.65)assert(currentCup(b).landed)
   assert.deepEqual(b.cast.marks,[0])
   assert(restore(s,{...snap,boss:b}))
   assert(!currentCup(s.boss))
   assert(!trapped(s.boss))
   reset(s.boss)
   assert.equal(s.boss.deck.length,6)
   assert(valid(s,capture(s)))
 }
}
// 旧菜单中已退役的招式必须被替代，原快照仍可重试。中断时的血量和本阶段已打完的次数不变。
for(const [teaSet,phase,slot,move,span,next] of [
 [undefined,1,0,'pour',2.82,'toad'],[1,2,2,'jet',2.94,'skip'],[2,3,3,'vortex',2.68,'gaiwan'],
 [3,1,0,'spill',3.15,'toad'],[3,1,1,'sprout',3.3,'kiln'],[3,1,2,'sugar',3.12,'blend'],
 [3,1,3,'waiter',3.28,'ink'],[3,2,2,'kintsugi',3.49,'skip'],[3,2,3,'whisk',3.23,'ink'],
 [3,3,0,'tip',3.36,'toad'],[3,3,2,'ice',3.48,'skip'],[3,3,3,'gaiwan',2.68,'gaiwan']
]){
 const boss={...stage(phase),teaSet,move,lastMove:move,deck:[0,1,2,3].filter(i=>i!==slot),dealtCasts:4,
   cast:{...snap.boss.cast,move,span,age:span*.75,marks:[0]}}
 const before=JSON.stringify(boss)
 assert(restore(s,{...snap,boss}),move)
 assert.equal(s.boss.teaSet,4)
 assert.equal(s.boss.hp,boss.hp)
 assert.equal(s.boss.dealtCasts,4)
 assert.equal(s.boss.cast.move,next)
 assert.equal(s.boss.cast.span,menu(s.boss).find(([id])=>id===next)[2])
 reset(s.boss)
 assert.deepEqual([...s.boss.deck].sort(),menu(s.boss).map((_,i)=>i))
 assert.equal(JSON.stringify(boss),before)
}
console.log('PASS 盖婶三阶段救援现场、旧招迁移、打断归还、破盾进度和无效手牌拒收')
