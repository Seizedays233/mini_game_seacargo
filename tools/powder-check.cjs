'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {base}=require('../minigame/voyage')
function dive(level=2){
 const st={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const g=create({read:k=>st[k],write:(k,v)=>st[k]=v})
 g.reset(level)
 return g
}
function tick(g,n=1){while(n-->0)g.tick(1/60)}
function until(g,done,limit=90){
 let i=0
 while(i<limit&&!done()){tick(g);i++}
 assert(done(),'等待战斗事件超时 '+i+' 帧')
 return i
}
function close(x,y){assert(Math.abs(x-y)<1e-6,x+' != '+y)}
function oxygen(g,loss){
 close(g.air,100-g.elapsed*g.route.drain-loss)
}
function fire(g,k=0,at=g.barrels[0]){
 g.ammo[k]=g.capacity[k];g.owned[k]=true;g.choose(k)
 g.aim(at.x-g.p.x,at.y-g.p.y,40);g.off()
 assert.equal(g.shots[0].k,k)
}
function ignite(g,k=0){
 fire(g,k)
 const b=g.barrels[0]
 until(g,()=>b.fuse>0)
 assert(!b.gone)
 assert.equal(b.owner,'player')
 return b
}

// 先保留真实地形、武器、敌人与补给，检查第三关首段能否从远处主动引爆。
for(const [level,count] of [0,0,3,5,6].entries()){
 const g=dive(level)
 assert.equal(g.barrels.length,count)
 for(const b of g.barrels){
   assert.equal(b.r,14);assert(!b.gone&&!b.fuse)
   assert(base(g,b.x,b.y,b.r),'桶应在可通行水域')
 }
}
{
 const g=dive()
 Object.assign(g.p,g.sea.at(270,-32))
 const first=ignite(g)
 until(g,()=>first.gone)
 assert(g.kills>0);assert.equal(g.hits,0)
 assert(g.items.some(i=>i.kind==='bubble'))
 g.reset()
 assert(g.barrels.every(b=>!b.gone&&!b.fuse))
}
console.log('PASS barrel count, real coral opening, distant kills, drops and reset')

// 后续仍在第三关直道跑完整帧逻辑，隔离其他敌人、机关和补氧以逐项测量。
function arena(distance=165){
 const g=dive(),b={...g.sea.at(500),r:14}
 g.barrels=[b]
 g.walls=[];g.items=[];g.pumps=[];g.enemies=[]
 Object.assign(g.p,{x:b.x-distance,y:b.y})
 g.begin()
 return g
}
function enemy(g,type,dx,dy=0,props={}){
 const {x,y}=g.barrels[0],[,hp,r]=g.units[type]
 const e={type,hp,max:hp,r,x:x+dx,y:y+dy,ox:x+dx,oy:y+dy,id:g.enemies.length,
   wait:5,flash:0,phase:0,freeze:0,angle:Math.PI,group:-1,state:'rest',elite:type===1,...props}
 g.enemies.push(e)
 return e
}
{
 const g=arena(55),b=g.barrels[0]
 g.move(1,0);tick(g,75)
 assert(g.p.x>b.x)
 assert(!b.gone&&!b.fuse)
 oxygen(g,0)
}
for(let k=0;k<4;k++){
 const g=arena(),b=ignite(g,k)
 if(k===2)assert(g.shots.some(s=>s.k===2),'穿甲弹点燃后继续飞行')
 else assert.equal(g.shots.length,0)
 const left=b.fuse
 assert(left<=.32&&left>.30)
 g.pause();tick(g,120);close(b.fuse,left);g.resume()
 const duration=until(g,()=>b.gone)
 assert.equal(duration,Math.ceil(left*60))
 assert.equal(g.hits,0)
}
{
 const g=arena()
 const target=enemy(g,1,-55)
 fire(g,3,target)
 until(g,()=>g.barrels[0].fuse>0)
 assert(target.hp>0&&target.hp<target.max,'非直接命中桶，声爆余波点燃')
 until(g,()=>g.barrels[0].gone)
 assert.equal(g.kills,1)
}
console.log('PASS swim-through, four guns, piercing, sonic splash, fuse timing and pause')

{
 const g=arena()
 const victims=g.units.slice(0,5).map((_,i)=>enemy(g,i,45,29*i-58,i===1?{gun:2}:{}))
 const edge=enemy(g,1,96),outside=enemy(g,0,97)
 const b=ignite(g)
 until(g,()=>b.gone)
 assert([...victims,edge].every(e=>e.hp<=0))
 assert.equal(outside.hp,outside.max)
 assert.equal(g.kills,victims.length+1)
 assert.equal(g.items.filter(i=>i.kind==='bubble').length,g.kills)
 assert.equal(g.items.filter(i=>i.dropped&&i.gun===2).length,1)
 tick(g,35);assert.equal(g.kills,victims.length+1)
 const expected=g.units.map((_,i)=>[1,2,1,1,1][i]||0)
 assert.deepEqual(g.enemyCounts,expected)
 g.reset();assert.deepEqual(g.enemyCounts,g.account.enemyCounts())
 assert.deepEqual(g.enemyCounts,expected)
}
{
 const g=arena(),b=g.barrels[0]
 enemy(g,1,30);b.owner='enemy';b.fuse=.1
 until(g,()=>b.gone)
 assert.equal(g.kills,1)
 assert.deepEqual(g.enemyCounts,Array(g.units.length).fill(0),'敌人误伤不计入邮差的图鉴')
}
for(const d of [60,96,97]){
 const g=arena(d),b=ignite(g)
 assert.equal(g.hits,0)
 until(g,()=>b.gone)
 assert.equal(g.hits,d<=96?1:0);oxygen(g,d<=96?30:0)
}
{
 const g=arena(55),b=ignite(g)
 g.air=23
 until(g,()=>b.gone)
 assert.equal(g.air,0);assert.equal(g.mode,'lost')
}
for(const dash of [true,false]){
 const g=arena(60),b=ignite(g)
 if(dash)g.dash()
 else g.p.inv=.55
 until(g,()=>b.gone)
 assert(Math.hypot(g.p.x-b.x,g.p.y-b.y)<96)
 assert.equal(g.hits,0);oxygen(g,dash?g.dashRules.cost:0)
}
{
 const g=arena(68),e=enemy(g,1,70),b=ignite(g)
 for(const dx of [-44,28])g.walls.push({x:b.x+dx,y:b.y-25,w:16,h:50,k:'cargo'})
 until(g,()=>b.gone)
 assert.equal(e.hp,e.max);assert.equal(g.hits,0)
}
{
 const g=arena(),b=g.barrels[0]
 const next={...b,x:b.x+75},far={...b,x:b.x+186}
 g.barrels.push(next,far)
 ignite(g);until(g,()=>b.gone)
 assert(next.fuse>0&&!next.gone)
 until(g,()=>next.gone)
 assert(!far.gone&&!far.fuse)
}
console.log('PASS lethal radius, armed salvage, player oxygen, dash, immunity, cover and chain')

// 真实敌人自主开火或冲刺，不直接塞入模拟弹丸。
for(const [type,gun] of [[2],[4],[0,0],[0,1],[0,2],[0,3],[0],[1],[3]]){
 const g=arena(65),b=g.barrels[0]
 const e=enemy(g,type,68,0,{gun,state:'patrol',wait:0})
 tick(g)
 if(gun==null&&type!==2&&type!==4)assert.equal(e.state,'rush')
 else assert.equal(g.darts.length,1)
 until(g,()=>b.fuse>0)
 assert.equal(b.owner,'enemy')
 until(g,()=>b.gone)
 assert.equal(g.kills,1);assert.equal(g.hits,1);oxygen(g,30)
}
console.log('PASS jellyfish, squid, four armed variants and three rushing enemies ignite barrels')
