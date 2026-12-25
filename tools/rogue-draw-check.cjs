'use strict'
// 直接使用游戏的发牌器统计“有目标就选，没目标就优先凑三星”的 21 级航程。
const assert=require('node:assert/strict')
const {deal,evolve,valid}=require('../minigame/rogue')
const {validPerks,counts}=require('../minigame/rogue-catalog')
const {seeded}=require('./balance.cjs')
const create=require('../minigame/core')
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
         assert(Number.isInteger(p)&&p>=0&&p<8)
         assert(!cards.some(a=>a!==o&&a.id===o.id&&a.perks.includes(p)))
         if(changed)assert(!first.some(a=>a.id===o.id&&a.perks.includes(p)))
       }
     }
     if(cards.some(o=>o.perks.length>1))totals.rare++
     const score=o=>(o.id===target?100:0)+(guns[o.id].stars%3)*3+o.perks.length
     const best=cards.reduce((a,b)=>score(a)>=score(b)?a:b)
     const g=guns[best.id]
     g.perks.push(...best.perks);g.stars++
     assert(validPerks(g))
     if(g.stars%3===0){
       totals.evos++
       let options=evolve(best.id,g,rng)
       assert.equal(new Set(options.map(o=>o.branch)).size,3)
       if(refresh&&!changed&&best.id===target&&!options.some(o=>o.branch===0)){
         const second=evolve(best.id,g,rng,options)
         assert.equal(new Set(options.concat(second).map(o=>o.branch)).size,6)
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
console.log('PASS 旧档、异常存档、视频失败/中断/重入/过期回调、每级一次、进阶共用、出牌顺序')
const n=Number(process.argv[2]||10000)
const base=stats(n),more=stats(n,true)
assert(base.full>0&&base.full<n&&base.sameBranch<base.full)
assert(more.full>base.full)
