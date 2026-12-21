'use strict'
// 在关卡真实几何上逐点检查。隔离一只乌贼，沿来路接敌，横移躲弹后还击。
const assert=require('node:assert/strict')
const {pos,base}=require('../minigame/channels')
const create=require('../minigame/core')
const save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14}
const game=level=>create({read:k=>k==='harbor-v1-last'?level:save[k],write(){}})
let guards=0,covers=0,detours=0
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/60)}
for(let level=1;level<5;level++){
 const world=game(level),a=world.sea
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
   g.items=[];g.enemies=[e];g.begin()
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
   }
   Object.assign(g.p,start)
   tick(g,1)
   assert.equal(e.state,'wind',log+' 进入有效瞄准距离')
   g.move(uy*side,-ux*side);tick(g,34);g.move(0,0)
   assert(Math.hypot(g.p.x-start.x,g.p.y-start.y)>50,log)
   tick(g,105)
   assert.equal(e.state,'rest',log);assert.equal(g.hits,0,log+' 横移应躲过整轮射击')
   g.owned[2]=true;g.ammo[2]=10;g.choose(2)
   g.aim(e.x-g.p.x,e.y-g.p.y,40);g.off()
   tick(g,23)
   assert(!g.enemies.includes(e),log+' 还击必须能命中')
 }
}
assert.equal(detours,14);assert.equal(guards,20);assert.equal(covers,8)
console.log('PASS',detours,'guarded detours,',guards,'volley stations with live sidestep and counterattack,',covers,'physical covers')
