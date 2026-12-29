'use strict'
const assert=require('node:assert/strict')
const {chart,charts}=require('../minigame/channels')
const {visibleCut,visibleGate}=require('../minigame/seascape')
assert(visibleGate({},{})) // 教学关没有多段水道
let count=0
for(let level=1;level<charts.length;level++){
 const s={level,startY:0,walls:[]}
 const sea=s.sea=chart(s)
 for(const cut of sea.cuts){
   const wall=s.walls.find(w=>w.axis.cut===cut)
   function visible(p){
     s.p=p
     return cut.parts.flatMap(e=>visibleCut(s,e).map(([lo,hi])=>[e.offset+lo,e.offset+hi]))
   }
   assert(Math.abs(visible(cut.a).at(0)[1]-186)<1e-6)
   // 第三章宽货场的网要避开主路，有的在入口 186 像素视野之外。
   const gateAt=cut.netDistance??150
   assert.equal(visibleGate(s,wall),gateAt<=186)
   s.p=cut.at(Math.max(1,gateAt-120))
   assert(visibleGate(s,wall),'游到拦网前 120 像素必须能看到它')
   // 即使移除水雾，捷径也应穿过主路围出的空区，不能贴着主路平行延伸。
   // 海沟捷径绕过热泉、绷索或横流，部分以避险为主。仍须短于主路，岩壁和可见窗口逐段检查。
   if(level<5)assert(cut.len<(cut.b.d-cut.a.d)*.55)
   else assert(cut.len<cut.b.d-cut.a.d)
   for(let j=35;j<=65;j++){
     const p=cut.at(cut.len*j/100)
     for(const e of sea.main){
       const u=Math.min(e.len,Math.max(0,(p.x-e.a.x)*e.ux+(p.y-e.a.y)*e.uy))
       const d=Math.hypot(p.x-e.a.x-u*e.ux,p.y-e.a.y-u*e.uy)
       const section=cut.parts.find(f=>f.offset+f.len>=cut.len*j/100)
       // 第三章货场最宽处与捷径之间至少隔一个潜水员身宽，且不能隔墙点亮。
       assert(d-e.r-section.r>=(level>=10?32:75),'主路与捷径之间应留出岩壁')
       if(j===50)assert(d>=(level===1?300:level>=5?375:450),'捷径中点过于靠近主路')
     }
   }
   assert(Math.abs(visible(cut.b).at(-1)[0]-(cut.len-186))<1e-6)
   assert(!visibleGate(s,wall))
   // 主路任意位置均不得透出捷径的中段，即便主路与捷径在二维投影里很接近。
   for(let d=0;d<sea.length;d+=24){
     for(const [a,b] of visible(sea.at(d)))assert(b<=186.01||a>=cut.len-186.01)
   }
   let front=0
   for(let u=1;u<cut.len;u+=4){
     const parts=visible(cut.at(u))
     const a=parts[0][0],b=parts.at(-1)[1]
     assert(a<=u&&u<=b&&b-a<=472.01&&b-a<cut.len)
     if(front)assert(b>=front-.01&&b-front<=4.61)
     for(let n=1;n<parts.length;n++)assert(Math.abs(parts[n][0]-parts[n-1][1])<1e-6)
     front=b
   }
   count++
 }
}
console.log('PASS',count,'shortcuts: entrance/exit, hidden interior, continuous sight through bends, gate visibility')
