'use strict'
// 在关卡真实几何上逐点检查。隔离一只乌贼，沿来路接敌，横移躲弹后还击。
const assert=require('node:assert/strict')
const {pos,base}=require('../minigame/channels')
const create=require('../minigame/core')
const {drive,path,startDive}=require('./balance.cjs')
const save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14}
const game=level=>create({read:k=>k==='harbor-v1-last'?level:save[k],write(){}})
let guards=0,covers=0,detours=0
function tick(g,n,shots){
 for(let i=0;i<n;i++){
   g.tick(1/60)
   if(shots)for(const b of g.darts)shots.add(b)
 }
}
for(let level=1;level<5;level++){
 const world=game(level),a=world.sea
 for(const w of world.walls.filter(w=>w.k==='cargo')){
   for(const e of world.enemies){
     const dx=Math.max(0,w.x-e.x,e.x-w.x-w.w),dy=Math.max(0,w.y-e.y,e.y-w.y-w.h)
     assert(Math.hypot(dx,dy)>=e.r,'敌人出生时与掩体重叠 '+[level+1,e.id])
   }
 }
 for(const route of [...a.branches,...a.cuts]){
   detours++
   const enemies=world.enemies.filter(e=>route.parts.includes(a.locate(e).edge))
   assert(enemies.length>=route.guards.length&&route.guards.length>=2)
   for(const [d,type] of route.guards){
     const at=route.at(d)
     assert(enemies.some(e=>type===e.type&&Math.hypot(at.x-e.x,at.y-e.y)<=23))
   }
   if(route.kind==='cut'){
     for(let d=0;d<a.length;d+=30){
       Object.assign(world.p,a.at(d))
       assert(enemies.every(e=>!world.visible(e)),'捷径敌人不应暴露在主路上')
     }
     for(const e of enemies){
       Object.assign(world.p,route.at(a.locate(e).along-100))
       assert(world.visible(e))
     }
   }
 }
 for(const unit of world.enemies.filter(e=>e.type===4)){
   const g=game(level),e=g.enemies.find(v=>v.id===unit.id),{edge,u}=g.sea.locate(e)
   const log='level '+(level+1)+' '+edge.kind+' '+e.id
   guards++
   const {ux,uy}=edge,side=Math.sign((e.y-edge.a.y)*ux-(e.x-edge.a.x)*uy)||1
   assert(edge.r>=96&&u>170,log)
   const start=pos(edge,u-165)
   for(let offset=-68;offset<=68;offset+=4){
     const p=pos(edge,u-165,offset)
     assert(base(g,p.x,p.y,g.p.r),log)
   }
   g.items=[];g.enemies=[e];startDive(g)
   g.lookX=ux;g.lookY=uy
   const cover=g.walls.find(w=>w.k==='cargo'&&Math.hypot(e.x-w.x-25,e.y-w.y-25)<120)
   if(cover){
     covers++
     Object.assign(g.p,pos(edge,u-165,side*66))
     tick(g,100)
     assert.equal(e.state,'patrol',log+' 货箱必须挡住视线')
     assert.equal(g.hits,0,log)
     g.darts.push({x:e.x,y:e.y,a:Math.atan2(g.p.y-e.y,g.p.x-e.x),r:5,life:1.5,burst:true})
     tick(g,60);assert.equal(g.darts.length,0,log+' 货箱必须挡住实弹');assert.equal(g.hits,0,log)
     // 首发后游到箱后。既要挡住已经打出的弹，也要打断后续追瞄。
     Object.assign(g.p,start)
     const partial=new Set()
     tick(g,1,partial)
     assert.equal(partial.size,1,log+' 箱外应能开火')
     g.move(-uy*side,ux*side);tick(g,42,partial);g.move(0,0)
     tick(g,100,partial)
     assert(partial.size<6,log+' 躲到箱后仍打完了整轮')
     assert.equal(e.state,'patrol',log);assert.equal(g.hits,0,log+' 箱后受击')
     assert.equal(g.darts.length,0,log)
   }
   Object.assign(g.p,start);g.lookX=ux;g.lookY=uy
   const volley=new Set()
   tick(g,1,volley)
   assert.equal(e.state,'burst',log+' 进入射程')
   assert.equal(volley.size,1,log+' 首发应在进入射程的当帧出现')
   // 看见第一发后留出十帧反应时间，再持续横游至反击命中。
   tick(g,10,volley)
   g.move(uy*side,-ux*side);tick(g,8,volley)
   // 第一和第四发都没有散射，第四发应指向横移后的玩家。
   assert.equal(volley.size,4,log)
   const [first,,,fourth]=[...volley]
   assert(Math.abs(Math.sin(fourth.a-first.a))>.03,log+' 未随玩家横移重新瞄准')
   assert(Math.cos(fourth.a-Math.atan2(g.p.y-e.y,g.p.x-e.x))>1-1e-6,log+' 第四发偏离当前位置')
   tick(g,12,volley)
   assert.equal(volley.size,6,log+' 应完整打出追瞄六连发')
   assert.equal(e.state,'rest',log+' 末发后应停火')
   tick(g,14,volley)
   assert(Math.hypot(g.p.x-start.x,g.p.y-start.y)>50,log)
   assert.equal(e.state,'rest',log+' 应留有反击时间')
   g.owned[2]=true;g.ammo[2]=10;g.choose(2)
   g.aim(e.x-g.p.x,e.y-g.p.y,40);g.off()
   tick(g,20,volley);g.move(0,0)
   assert(!g.enemies.includes(e),log+' 应能在停火的 60 帧内还击命中')
   tick(g,65,volley)
   assert.equal(g.darts.length,0,log)
   assert.equal(g.hits,0,log+' 横移应躲过整轮射击')
   assert.equal(volley.size,6,log+' 反击后不应再发射')
 }
}
// 珊瑚窄峡折返弯。按实际战斗计时，远距离提前击杀也会拉长下一次交火前的空档。
{
 const g=game(2),a=g.sea
 const [entry,,turn]=a.nodes.slice(4,7)
 const tank=g.items.find(o=>o.kind==='tank'&&a.locate(o).d>entry.d&&a.locate(o).d<turn.d)
 assert(tank)
 assert(g.enemies.every(e=>Math.hypot(e.x-tank.x,e.y-tank.y)>150),'满氧瓶附近应有休整空间')
 let gap=0,longest=0
 outer:for(const pt of path(g)){
   for(let i=0;Math.hypot(pt.x-g.p.x,pt.y-g.p.y)>2;i++){
     assert(i<1600&&g.mode!=='lost','未能通过珊瑚窄峡折返弯')
     const {fired,kills,hits}=g
     drive(g,pt)
     const d=g.nav().d
     if(d<entry.d)continue
     if(d>turn.d+350)break outer
     gap=g.fired!==fired||g.kills!==kills||g.hits!==hits?0:gap+1
     longest=Math.max(longest,gap)
   }
 }
 assert(tank.gone&&g.nav().d>turn.d+350)
 assert(longest<5*60,'珊瑚窄峡折返弯连续超过五秒没有交火')
 console.log('PASS coral bend, oxygen refill, longest combat gap',(longest/60).toFixed(2)+'s')
}
assert.equal(detours,14);assert.equal(guards,20);assert.equal(covers,8)
console.log('PASS',detours,'guarded detours,',guards,'six-shot volleys dodged and countered,',covers,'physical covers interrupting fire')
