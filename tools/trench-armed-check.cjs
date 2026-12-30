'use strict'
// 真实装配、关卡布防、弹体碰撞和回收链路，测试数据只保存在内存。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {capture,restore,valid}=require('../minigame/rescue-snapshot')
const {chargeTime,isChest}=require('../minigame/arsenal')
const tick=(s,n=1)=>{while(n-->0)s.tick(1/60)}
function game(level=5,picks=[4,5,6]){
 const data={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':127,'harbor-v1-arsenalBits':7,
   'harbor-v1-workshop':JSON.stringify({picks:[picks,picks]})}
 const s=create({read:k=>data[k],write:(k,v)=>data[k]=v})
 s.reset(level);s.begin()
 assert.deepEqual(s.guns,[0,...picks])
 return s
}
function setup(gun,guard=false,picks=[4,5,6]){
 const s=game(5,picks)
 const e=s.enemies.find(o=>o.gun===gun&&!o.inCut)
 assert(e)
 const {x,y}=s.sea.at(450)
 Object.assign(e,{x,y,ox:x,oy:y,reinforcement:guard})
 s.enemies=[e]
 Object.assign(s.p,s.sea.at(315))
 return {s,e}
}
for(const picks of [[4,5,6],[6,1,4],[2,3,1],[5,6,2]]){
 for(let i=1;i<=9;i++){
   const s=game(i,picks)
   const guards=s.enemies.filter(e=>e.gun!=null)
   assert(guards.length&&guards.every(e=>s.guns.includes(e.gun)))
   if(i>=5)assert.deepEqual(new Set(guards.map(e=>e.gun)),new Set(picks))
   else for(const e of guards)if([1,3].includes(e.gun))assert(s.sea.locate(e).edge.r>=96)
 }
 for(const gun of picks){
   const {s,e}=setup(gun,false,picks)
   s.aim(e.x-s.p.x,e.y-s.p.y,40);tick(s,54);s.off()
   assert.equal(e.hp,0)
   const drops=s.items.filter(o=>o.dropped)
   assert.equal(drops.length,1)
   const [item]=drops,slot=s.guns.indexOf(gun)
   assert.equal(item.gun,slot);assert(isChest(s,item))
   Object.assign(s.p,{x:item.x,y:item.y});tick(s,25)
   assert(s.owned[slot]);assert.equal(s.ammo[slot],s.capacity[slot])
   assert(!item.gone);assert.equal(s.salvaged,0);assert.equal(s.weapon,0)
 }
}
console.log('PASS 混搭配装、狭道限制、七种武器编号、击杀掉宝箱、靠近不自动拾取')
for(const gun of [4,5,6])for(const guard of [false,true]){
 const {s,e}=setup(gun,guard)
 const upgraded=setup(gun,guard).s
 upgraded.gear={...upgraded.gear,scatter:5,charged:5,disc:5,critical:5,mods:['power']}
 for(const g of [s,upgraded])tick(g)
 if(gun===5){
   assert.equal(e.state,'charge');assert.equal(s.darts.length,0)
   const snap=capture({...s,mode:'lost'})
   assert(valid(s,snap))
   const next=game()
   assert(restore(next,snap));assert.equal(next.enemies[0].state,'charge')
   s.pause();tick(s,42);s.resume()
   tick(s,56);assert.equal(s.darts.length,0)
   tick(s);tick(upgraded,57)
 }
 assert.deepEqual(s.darts,upgraded.darts)
 assert.equal(s.darts.length,gun===4?5:1)
 const first=s.darts[0]
 assert(s.darts.every(b=>b.gun===gun&&b.damage===(guard?[3,8,4]:[5,12,7])[gun-4]))
 if(gun===4){
   assert.equal(new Set(s.darts.map(o=>o.a)).size,5)
   const width=()=>Math.abs(s.darts[0].x-s.darts[4].x)
   tick(s,5);const near=width();tick(s,12);assert(width()>near*2)
 }
 if(gun===5)assert.equal(first.charge,chargeTime)
 if(gun===6){
   const a=first.a
   assert(!first.back)
   tick(s,51);assert(first.back)
   assert(Math.cos(first.a-a)<-.99)
 }
 const snap=capture({...s,mode:'lost'}),next=game()
 assert(restore(next,snap));assert.deepEqual(next.darts,snap.run.darts)
 if(gun===6){delete snap.run.darts[0].origin;assert(!valid(s,snap))}
 tick(s,85)
 assert.equal(s.hits,1)
}
{
 const {s,e}=setup(5)
 tick(s);const locked=e.angle
 s.p.x+=66
 tick(s,57);assert.equal(s.darts[0].a,locked)
 tick(s,50);assert.equal(s.hits,0)
}
{
 const {s,e}=setup(5)
 tick(s)
 s.walls.push({x:s.p.x-45,y:s.p.y+48,w:90,h:32,k:'cargo'})
 tick(s,60);assert.equal(e.state,'rest');assert.equal(s.darts.length,0)
}
{
 const {s}=setup(6)
 tick(s)
 const b=s.darts[0]
 Object.assign(s.p,{x:s.p.x+58})
 tick(s,51);assert(b.back&&!b.hit)
 s.p.x-=58
 tick(s,15);assert.equal(s.hits,1)
}
console.log('PASS 初级参数、增援降伤、霰弹分散、蓄力锁向和掩体、环刃往返、暂停及飞行中读档')
for(const level of [6,9]){
 const s=game(level),barrel=s.barrels[level===6?2:3]
 Object.assign(s.p,{x:barrel.x,y:barrel.y});s.air=9
 barrel.fuse=.01;barrel.owner='player';tick(s)
 assert.equal(s.mode,'lost')
 const snap=capture(s),next=game(level)
 assert(restore(next,snap))
 const loot=next.items.find(a=>a.dropped)
 assert.equal(next.guns[loot.gun],level===6?6:5)
 assert(next.enemies.every(e=>e.hp>0))
}
{
 const {s}=setup(4)
 const snap=capture({...s,mode:'lost'})
 snap.run.enemies[0].gun=1
 const next=game()
 assert(restore(next,snap));assert.equal(next.enemies[0].gun,4)
}
console.log('PASS 同帧炸桶阵亡复活、战利品保留、旧枪位存档兼容')
