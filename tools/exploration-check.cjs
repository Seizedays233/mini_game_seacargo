'use strict'
const assert=require('node:assert/strict')
const {charts,chart,pos}=require('../minigame/channels')
const explore=require('../minigame/exploration')
const pilot=require('../minigame/pilot')
const {visibleCut}=require('../minigame/seascape')
function survey(level,data={}){
 const s={level,walls:[],startY:1000,clock:0,writes:0}
 s.sea=chart(s)
 s.p={x:s.sea.start.x,y:s.sea.start.y,face:0}
 s.exploration=explore(s,k=>data[k],(k,v)=>{data[k]=v;s.writes++})
 return s
}
function walk(s,e,until=e.len){
 const net=s.walls.find(w=>w.axis===e)
 for(let u=0;u<=until;u+=16){
   if(net&&u>=Math.hypot(net.x-e.a.x,net.y-e.a.y))net.gone=true
   Object.assign(s.p,pos(e,u));s.clock+=1/6;s.exploration.visit()
 }
}
function hasGoal(s){
 let goal=false
 const noop=()=>{},c=new Proxy({},{get:()=>noop})
 const ui={line:noop,ring:noop,box(){goal=true}}
 pilot(c,s,null,null,ui).chart(0,0,300,260)
 return goal
}
assert.equal(explore({sea:null}),null)
for(let level=1;level<charts.length;level++){
 const saved={open:4,['stamps'+level]:7,['album'+level]:7},s=survey(level,saved)
 const {segments,flush,percent}=s.exploration
 assert(!hasGoal(s));assert.equal(segments.length,1)
 assert(Math.hypot(segments[0].b.x-s.p.x,segments[0].b.y-s.p.y)<160)
 const first=s.sea.main[0]
 walk(s,first,first.len*.45);flush()
 const n=s.writes
 assert(n>0&&n<=first.len*.45/192+1)
 for(let i=0;i<300;i++){s.clock+=1/60;s.exploration.visit()}
 flush();assert.equal(s.writes,n)
 const again=survey(level,saved)
 assert.deepEqual(again.exploration.segments,segments)
 for(const e of s.sea.main)walk(s,e)
 flush()
 assert(hasGoal(s));assert(segments.every(v=>v.kind==='main'))
 assert(percent()>0&&percent()<100)
 const replay=survey(level,saved)
 assert.deepEqual(replay.exploration.segments,segments)
 for(const e of s.sea.edges)if(e.kind!=='main')walk(s,e)
 flush();assert.equal(percent(),100)
 assert.equal(survey(level,saved).exploration.percent(),100)
 const discovery={},choice=survey(level,discovery)
 const net=choice.walls[0],entry=net.axis.a,reach=Math.hypot(net.x-entry.x,net.y-entry.y)
 walk(choice,net.axis,80)
 assert(!choice.exploration.segments.some(v=>v.kind==='cut'))
 walk(choice,net.axis,reach-20)
 const partial=choice.exploration.segments.find(v=>v.kind==='cut')
 assert(partial&&Math.hypot(partial.b.x-entry.x,partial.b.y-entry.y)<=reach+.01)
 for(const cut of choice.sea.cuts)for(const e of cut.parts)walk(choice,e)
 // 从捷径离开后、以及重载同一地图后，已走过的弯道应始终可见。
 choice.exploration.flush()
 for(const test of [choice,survey(level,discovery)]){
   test.p={...test.sea.start}
   for(const cut of test.sea.cuts)for(const e of cut.parts){
     const visible=visibleCut(test,e)
     assert(visible.some(([a,b])=>a<.01&&b>=e.len-.01),'探索过的捷径重新起雾 '+level)
   }
 }
 const seen=choice.exploration.segments
 assert(seen.some(v=>v.kind==='cut'))
 assert.equal(seen.filter(v=>v.kind==='main').length,1)
 assert(!hasGoal(choice))
 console.log('PASS survey',level+1,'main only',replay.exploration.percent()+'%','full',percent()+'%','writes',s.writes)
}
// 曾经只测整条走完。这里从捷径的两端分别进入，刚绕过第一个弯就折返。
function checkRetreat(level,index,reverse){
 const data={},s=survey(level,data),cut=s.sea.cuts[index]
 const edge=reverse?cut.parts.at(-1):cut.parts[0]
 const at=d=>cut.at(reverse?cut.len-d:d)
 function move(p){
   Object.assign(s.p,p)
   s.clock+=1/30;s.exploration.visit()
 }
 function ranges(state){
   return state.sea.cuts[index].parts.map(e=>visibleCut(state,e))
 }
 function retains(state,prior){
   const now=ranges(state)
   prior.forEach((spans,j)=>{
     for(const [a,b] of spans)assert(now[j].some(([lo,hi])=>lo<=a+1e-5&&hi>=b-1e-5),
       '折返后回雾 '+[level+1,index,reverse,j,a,b])
   })
 }
 move(at(0))
 const mouth=ranges(s)
 move(s.sea.start);retains(s,mouth)
 assert(!s.exploration.segments.some(v=>v.kind==='cut'),'看到岔口不算走进捷径')
 for(const wall of s.walls)if(wall.axis.cut===cut)wall.gone=true
 const peak=edge.len+53
 for(let d=0;d<peak;d+=8)move(at(d))
 move(at(peak))
 const seen=ranges(s)
 assert(seen[reverse?seen.length-2:1]?.length,'已看见拐角后方')
 for(let d=peak-1;d>0;d-=8){move(at(d));retains(s,seen)}
 move(s.sea.start);retains(s,seen)
 s.exploration.flush()
 const replay=survey(level,data)
 retains(replay,seen)
 assert.equal(replay.exploration.percent(),s.exploration.percent())
}
let tries=0
for(let level=1;level<charts.length;level++){
 for(let i=0;i<charts[level].cuts.length;i++){
   for(const reverse of [false,true]){checkRetreat(level,i,reverse);tries++}
 }
}
{
 const s=survey(1),cut=s.sea.cuts[0]
 for(const p of [cut.a,cut.b,s.sea.start]){
   Object.assign(s.p,p);s.exploration.visit()
 }
 assert.equal(s.exploration.knownCut(cut).length,2,'入口和出口都看过，中间仍应保留未知段')
 assert.equal(visibleCut(s,cut.parts[1]).length,0)
 assert(!s.exploration.segments.some(e=>e.kind==='cut'))
}
console.log('PASS',tries,'次捷径双向折返、同图重载保留视野，已见岔口不增加探索率')
