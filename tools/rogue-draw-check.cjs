'use strict'
// 直接使用游戏的发牌器统计“有目标就选，没目标就优先凑三星”的 21 级航程。
const assert=require('node:assert/strict')
const {deal,evolve,valid,applyStar}=require('../minigame/rogue')
const {validPerks,perksFor,counts,standard,farPerk,far}=require('../minigame/rogue-catalog')
const {seeded}=require('./balance.cjs')
const create=require('../minigame/core')
// 仅环刃有远投，从第一星即可出现，普通和烫金都能抽到。旧进阶也占上限。
{
 const guns=Array.from({length:7},()=>({stars:0,perks:[],evos:[]}))
 const rng=seeded(732),kinds=new Set()
 for(let i=0;i<1500;i++)for(const o of deal([0,4,5,6],guns,rng)){
   if(o.perks.includes(farPerk)){assert.equal(o.id,6);kinds.add(o.perks.length)}
 }
 assert.deepEqual(kinds,new Set([1,2]))
 guns[6]={stars:4,perks:[farPerk,0,1,farPerk],evos:[far]}
 assert(validPerks(guns[6],6)&&!validPerks(guns[6],1))
 for(let i=0;i<200;i++)assert(!deal([0,4,5,6],guns,rng).some(o=>o.perks.includes(farPerk)))
 guns[6].perks.push(farPerk)
 assert(!validPerks(guns[6],6))
}
// 第一抽的分界点是该枪权重除以四枪总权重。后续固定抽队尾，不让它再次进入手牌。
{
 const guns=Array.from({length:7},()=>({stars:0,perks:[],evos:[]}))
 const appears=x=>{
   let first=true
   return deal([0,1,2,3],guns,()=>first?(first=false,x):.95).some(o=>o.id===0)
 }
 for(let n=1;n<=9;n++){
   const g=applyStar(guns,{id:0,perks:[n%3]})
   if(n%3===0)g.evos.push(0)
   const w=[0,1,1,.33,.33,.66,.13,.13,.26,0][n]
   const point=w/(3+w)
   if(w)assert(appears(point-1e-8))
   assert(!appears(point+1e-8))
 }
 assert.equal(guns[0].cooldown,0)
}
// 两枪相邻进阶，冷却各自计数。真补选、两种视频刷新、烫金、续玩和重试均走内核。
{
 const memory={}
 const enter=mode=>create({read:k=>memory[k],write:(k,v)=>{memory[k]=v},random:()=>0,
   reward:{type:'video',play(done){done(true)}},rogueStart:{mode,level:3}})
 const s=enter('fresh')
 Object.assign(s.dock,{aboard:false,call:null,photoIntro:-1,open:1})
 s.begin();s.tick(1/60)
 const timers=guns=>guns.slice(0,2).map(g=>g.cooldown||0)
 const expected=[[0,0],[0,0],[0,0],[0,0],[2,0],[1,2],[0,1],[0,0],[2,0],[1,0]]
 for(const [i,id] of [0,0,1,1,0,1,0,0,0,1].entries()){
   const r=s.rogue
   if(i===6){
     assert(s.rogueInput(-3))
     assert.deepEqual(timers(r.guns),expected[i-1])
   }
   assert(s.rogueInput(r.cards.options.findIndex(o=>o.id===id)))
   if(r.cards?.kind==='evo'){
     assert(s.rogueInput(-3))
     assert(s.rogueInput(0))
   }
   assert.deepEqual(timers(r.guns),expected[i])
 }
 assert.equal(s.rogue.free,0)
 const cp=JSON.parse(memory['rogue-checkpoint-1'])
 assert(valid(cp,3))
 assert.deepEqual(timers(enter('continue').rogue.guns),[1,0])
 s.rogue.guns[0].cooldown=0
 assert(s.reset(3,false,false,'ready','retry'))
 assert.deepEqual(timers(s.rogue.guns),[1,0])
 for(const bad of [-1,3,'1',.5]){
   cp.guns[0].cooldown=bad
   assert(!valid(cp,3))
 }
}
function stats(runs,refresh=false){
 const totals={full:0,sameBranch:0,rare:0,evos:0,levels:0,offers:0}
 for(let i=1;i<=runs;i++){
   const rng=seeded(513+127*i),slots=i%2?[0,1,2,3]:[0,4,5,6],target=slots[i%4]
   const guns=Array.from({length:7},()=>({stars:0,perks:[],evos:[]}))
   for(let j=0;j<21;j++){
     const first=deal(slots,guns,rng)
     const changed=refresh&&!first.some(o=>o.id===target)&&guns[target].stars<9
     const cards=changed?deal(slots,guns,rng,first):first
     assert.equal(cards.length,3)
     assert(new Set(cards.map(c=>c.id)).size>=2)
     assert.equal(cards.filter(o=>o.perks.length===2).length<=1,true)
     for(const o of cards){
       assert(slots.includes(o.id)&&guns[o.id].stars<9)
       for(const p of o.perks){
         assert(perksFor(o.id).includes(p))
         assert(!cards.some(a=>a!==o&&a.id===o.id&&a.perks.includes(p)))
         if(changed)assert(!first.some(a=>a.id===o.id&&a.perks.includes(p)))
       }
     }
     if(cards.some(o=>o.perks.length>1))totals.rare++
     const score=o=>(o.id===target?100:0)+(guns[o.id].stars%3)*3+o.perks.length
     const best=cards.reduce((a,b)=>score(a)>=score(b)?a:b)
     const g=applyStar(guns,best)
     assert(validPerks(g,best.id))
     if(g.stars%3===0){
       totals.evos++
       let options=evolve(best.id,g,rng)
       assert(!options.some(o=>o.branch===far))
       assert.equal(new Set(options.map(o=>o.branch)).size,3)
       if(refresh&&!changed&&best.id===target&&!options.some(o=>o.branch===0)){
         const second=evolve(best.id,g,rng,options)
         assert.equal(new Set(second.map(o=>o.branch)).size,3)
         const pool=standard(best.id,g.evos,g.perks),all=new Set(options.concat(second).map(o=>o.branch))
         assert.equal(all.size,Math.min(6,pool.length))
         for(const branch of all)assert(pool.includes(branch))
         options=second
       }
       const o=options.find(a=>a.branch===0)||options[0]
       assert.equal(o.rank,1+g.evos.filter(k=>k===o.branch).length)
       g.evos.push(o.branch)
     }
   }
   const g=guns[target]
   totals.levels+=g.stars
   if(g.stars===9){
     totals.full++
     if(g.evos.every(b=>b===0))totals.sameBranch++
   }
 }
 console.log({runs,refresh,targetMax:totals.full/runs,plannedLine:totals.sameBranch/runs,averageStars:totals.levels/runs,evos:totals.evos/runs,rareHands:totals.rare/runs/21})
 return totals
}
function start(reward){
 const s=create({read:()=>null,write:()=>{},random:seeded(155),reward,rogueStart:{mode:'stage',level:4}})
 Object.assign(s.dock,{aboard:false,call:null,photoIntro:-1,open:1})
 s.begin();s.tick(1/60)
 return s
}
let done
const s=start({type:'video',play(cb){done=cb}})
const old=s.rogue.cards
assert(s.rogueInput(-3))
assert(!s.rogueInput(-3)&&!s.rogueInput(-2)&&!s.rogueInput(0))
const clock=[s.elapsed,s.air]
s.tick(2);assert.deepEqual([s.elapsed,s.air],clock)
done(false,true)
assert.equal(old,s.rogue.cards);assert(!s.adBusy&&!old.refreshed)
const stale=done
assert(s.rogueInput(-3));stale(true)
assert(s.adBusy)
done(false);assert.equal(old,s.rogue.cards);assert(!s.adBusy&&!old.refreshed)
assert(s.rogueInput(-3));done(true);done(true)
assert.notEqual(old,s.rogue.cards)
assert(s.rogue.cards.refreshed&&!s.rogueInput(-3))
assert(s.rogueInput(0));assert(!s.rogue.cards.refreshed)
let sawEvo=false
while(s.mode==='rogue'){
 const c=s.rogue.cards
 if(c.kind==='evo'){
   sawEvo=true
   assert(c.refreshed&&!s.rogueInput(-3))
   const branch=c.options[1].branch;assert(s.rogueInput(1))
   assert.equal(s.rogue.guns[c.id].evos.at(-1),branch)
 }else{
   assert(s.rogueInput(-3));done(true);assert(s.rogueInput(0))
 }
}
assert(sawEvo)
assert(!start({type:'none'}).rogueInput(-3))
const failed=start({type:'video',play(){throw Error('load')}})
assert(failed.rogueInput(-3)&&!failed.adBusy&&!failed.rogue.cards.refreshed)
const legacy={v:1,level:4,guns:[{stars:7,evos:[0,1]},...Array.from({length:6},()=>({stars:0,evos:[]}))],owned:[true,false,false,false],slots:[0,1,2,3],recovery:0,xp:0}
assert(valid(legacy,4));assert.deepEqual(counts(legacy.guns[0]).slice(0,3),[3,2,2])
legacy.guns[0].perks=[0,0,0,0,1,2,3];assert(!valid(legacy,4))
console.log('PASS 进阶后两手权重、独立冷却、跨补选重试、旧档、异常存档、视频失败/中断/重入/过期回调、每级一次、进阶共用、出牌顺序')
const n=Number(process.argv[2]||10000)
const base=stats(n),more=stats(n,true)
assert(base.full>0&&base.full<n&&base.sameBranch<base.full)
assert(more.full>base.full)
