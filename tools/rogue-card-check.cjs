'use strict'
// 用真实发牌和选择流程核对卡面，避免烫金第二行、扩容后的末段发数或备弹数量写错。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {evolutions,counts,perks,discRank,discRange,farPerk}=require('../minigame/rogue-catalog')
const {partialAmmo,capacity}=require('../minigame/arsenal')
const {seeded}=require('./balance.cjs')
const seen=new Set()
let rare=0,paid=0,first=0,stacked=0,advanced=0
for(let id=0;id<7;id++)for(let branch=0;branch<6;branch++)for(let rank=1;rank<=3;rank++){
 const o=evolutions(id,Array(rank-1).fill(branch))[branch]
 assert.equal(o.rank,rank)
 assert(o.tag&&o.lead&&o.detail&&o.name)
 assert.equal(o.desc,o.lead+'，'+o.detail)
 assert(!/undefined|NaN/.test(o.desc))
 assert(o.lead.length<=24&&o.detail.length<=24)
}
for(const level of [4,9])for(let seed=1;seed<=24;seed++){
 const s=create({read:()=>null,write:()=>{},random:seeded(seed),reward:{type:'video',play(cb){cb(true)}},rogueStart:{mode:'stage',level}})
 Object.assign(s.dock,{aboard:false,call:null,photoIntro:-1,open:1})
 s.begin();s.tick(1/60)
 const r=s.rogue
 for(let step=0;step<25&&r.cards;step++){
   if(r.cards.kind==='evo'){
     const k=s.guns.indexOf(r.cards.id),reserve=s.reserveAmmo[k]
     assert(s.rogueInput(0))
     if(k){assert.equal(s.reserveAmmo[k],reserve+s.capacity[k]);advanced++}
     continue
   }
   // 先做几次补选，再模拟关中刷新出来的手牌。
   if(step===7){r.free=0;assert(s.rogueInput(-3))}
   for(const o of r.cards.options){
     assert.equal(o.rows.length,o.rare?2:1)
     assert.equal(o.desc.split('\n').length,2)
     assert(!/NaN|undefined/.test(o.desc))
     const g=r.guns[o.id],k=s.guns.indexOf(o.id)
     const cap=s.capacity[k]+(o.perks.includes(2)?o.id?Math.max(1,Math.round(capacity[o.id]/4)):4:0)
     if(o.rare)rare++
     o.rows.forEach((row,j)=>{
       const i=o.perks[j],n=counts(g)[i]
       seen.add(o.id+'-'+i)
       if(i===farPerk){
         assert.equal(o.id,6)
         assert.equal(row.label,'去程长度')
         assert.equal(row.before,discRange(discRank(g)))
         assert.equal(row.after,discRange(discRank(g)+1)+' 像素')
       }else if(i===2)assert.equal(row.after,cap+' 发')
       else if(i===1||i===3)assert((parseFloat(row.after)-row.before)*(i===1?1:-1)>0)
       else{
         if(i===5)assert(row.label.includes(' '+Math.floor(cap/3)+' '))
         assert.equal(row.after,'+'+perks[i][2]*(n+1)+'%')
         if(n){assert.equal(row.before,'+'+perks[i][2]*n+'%');stacked++}
       }
     })
   }
   const index=r.cards.options.findIndex(o=>o.id&&(!r.free?s.owned[s.guns.indexOf(o.id)]:o.rare))
   const pick=Math.max(0,index),opt=r.cards.options[pick],k=s.guns.indexOf(opt.id)
   const wasOwned=s.owned[k],reserve=s.reserveAmmo[k],free=r.free
   assert(s.rogueInput(pick))
   if(!wasOwned){
     assert.equal(opt.grant,'领枪并装满 '+s.capacity[k]+' 发')
     assert.equal(s.ammo[k],s.capacity[k]);first++
   }else if(k&&!free&&r.cards?.kind!=='evo'){
     assert.equal(s.reserveAmmo[k]-reserve,partialAmmo(s.capacity[k]))
     assert.equal(opt.grant,'备弹 +'+(s.reserveAmmo[k]-reserve)+' 发');paid++
   }else assert.equal(opt.grant,'')
 }
}
assert.equal(seen.size,57)
assert(rare&&paid&&first&&stacked&&advanced)
console.log('PASS 7 把枪 × 8 项通用属性、环刃远投、126 项进阶、烫金双效、叠加、领枪和补弹提示',{rare,first,paid,advanced,stacked})
