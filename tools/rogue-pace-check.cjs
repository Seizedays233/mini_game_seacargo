'use strict'
// 比较章节升级节奏，只读模拟，不修改游戏配置或存档。
// 每段均拿到等级上限，不模拟赶路、击杀速度和过关率。选择按固定武器顺序，同枪取第一张。
const assert=require('node:assert/strict')
const {deal,evolve,caps,applyStar}=require('../minigame/rogue')
const {seeded}=require('./balance.cjs')
const runs=Number(process.argv[2]||20000)
assert(Number.isSafeInteger(runs)&&runs>0)
const slots=[0,1,4,6],levels=[0,2,0,0,2,0,0],priority=[1,4,6,0]
const limit=caps.at(-1)
const pct=n=>(Math.round(10000*n/runs)/100).toFixed(2)+'%'

function simulate(maxRefresh,waitForPartner){
 const stats=Array.from({length:limit+1},()=>({three:0,six:0,linked:0,full:[0,0,0],target:0,refresh:0}))
 const totals=priority.map(()=>0)
 for(let seed=1;seed<=runs;seed++){
   const random=seeded(413+seed*113)
   const guns=levels.map(()=>({stars:0,perks:[],evos:[]}))
   let refresh=0,linked=false
   for(let step=1;step<=limit;step++){
     let hand=deal(slots,guns,random)
     // 只有两把目标枪都没发、且至少一把没满时才刷新升星牌。进阶不刷新。
     if(refresh<maxRefresh&&(guns[1].stars<9||guns[4].stars<9)&&!hand.some(o=>o.id===1||o.id===4)){
       hand=deal(slots,guns,random,hand)
       refresh++
     }
     const order=waitForPartner&&guns[1].stars===5&&guns[4].stars<3?[4,6,0,1]:priority
     const card=order.map(id=>hand.find(o=>o.id===id)).find(Boolean)
     const g=applyStar(guns,card)
     if(g.stars%3===0){
       const evos=evolve(card.id,g,random,[],{levels,slots,stars:guns.map(o=>o.stars)})
       const link=card.id===1&&evos.find(o=>o.partner===4)
       if(link)linked=true
       g.evos.push((link||evos[0]).branch)
     }
     const row=stats[step],n=guns.filter(o=>o.stars===9).length
     assert(n<=2&&g.stars<=9&&guns.reduce((sum,o)=>sum+o.stars,0)===step)
     row.full[n]++
     row.three+=Number(guns.some(o=>o.stars>=3))
     row.six+=Number(guns.some(o=>o.stars>=6))
     row.linked+=Number(linked)
     row.target+=Number(guns[1].stars===9&&guns[4].stars===9)
     row.refresh+=refresh
   }
   priority.forEach((id,j)=>{totals[j]+=guns[id].stars})
 }
 const report=step=>{
   const r=stats[step]
   return {step,three:pct(r.three),six:pct(r.six),link:pct(r.linked),full0:pct(r.full[0]),full1:pct(r.full[1]),
     full2:pct(r.full[2]),targetBoth:pct(r.target),avgRefresh:(r.refresh/runs).toFixed(2)}
 }
 // 中位首次达标等级只统计本章内达标的局，避免未达标者被当作第 21 级达标。
 const median=f=>f(stats[limit])?stats.findIndex(row=>2*f(row)>=f(stats[limit])):null
 console.log({runs,maxRefresh,waitForPartner,priority,avgStars:totals.map(n=>+(n/runs).toFixed(2)),
   medianAt:[median(r=>r.three),median(r=>r.six),median(r=>r.full[1]+r.full[2]),median(r=>r.full[2])]})
 console.table((maxRefresh?[limit]:caps).map(report))
}
simulate(0,false)
simulate(0,true)
simulate(2,false)
simulate(Infinity,false)
