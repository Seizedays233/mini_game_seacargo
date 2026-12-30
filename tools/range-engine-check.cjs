'use strict'
// 使用本地模块和内存参数运行，既不启动服务也不写游戏存档。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module')
const root=path.resolve(__dirname,'../minigame')
const game=createRequire(path.join(root,'core.js'))
function load(stats={},optimize=true){
 for(const key of Object.keys(require.cache))if(key.startsWith(root+path.sep))delete require.cache[key]
 game('./studio-data')
 require.cache[game.resolve('./studio-data')].exports={stats}
 if(optimize){
   const fire=game.resolve('./rogue-fire')
   game('./rogue-fire')
   const code=fs.readFileSync(fire,'utf8'),anchor='const others=targets().filter(e=>e!==source)'
   assert(code.includes(anchor))
   new Function('module','require',code.replace(anchor,'const others=s.arcTargets(source,jumps,reach)'))(require.cache[fire],game)
 }
 const mod={exports:{}}
 new Function('module','require',fs.readFileSync(path.join(__dirname,'range/engine.js'),'utf8'))(mod,game)
 return mod.exports
}
const builds=()=>Array.from({length:7},()=>({stars:0,perks:[],evos:[]}))
const tick=(t,n)=>{for(let i=0;i<n;i++)t.step()}
const tap=(t,n=25)=>{t.aim(1,0,true);t.stop();tick(t,n)}
const create=load(),core=game('./core')
const t=create(),{s}=t
const single=[10,10,120,60,75,98,60]
for(let id=0;id<7;id++){
 const plan=builds()
 t.clear();t.equip(id,plan);t.reset()
 const e=t.add(-1,255,216)
 t.aim(1,0,false);tick(t,15)
 assert.equal(s.fired,0)
 tap(t,60)
 assert.deepEqual(t.metrics(),{damage:single[id],shots:1,hits:id===6?2:1,dps:single[id],targets:1})
 assert.equal(e.totalDamage,single[id])
 assert.equal(e.hp,e.max)
 tick(t,61)
 assert.equal(t.metrics().dps,0)
 // 对照真实 1-5 / 2-5 补给站的升星快照，避免扩容、射速和装填偏离。
 const level=id<4?4:9,slots=id<4?[0,1,2,3]:[0,4,5,6]
 const entry={v:1,level,slots,owned:[true,true,true,true],recovery:0,xp:0,guns:plan}
 plan[id]={stars:9,perks:[0,1,2,3,4,5,6,7,2,1,3,0],evos:[0,1,2]}
 const real=core({read:()=>null,write:()=>{},rogueStart:{level,mode:'stage',entry}})
 const k=slots.indexOf(id)
 real.weapon=k
 t.equip(id,plan)
 assert.equal(s.capacity[id],real.capacity[k])
 assert(Math.abs(s.cadence[id]-real.cadence[k])<1e-9)
 assert(Math.abs(s.reloadDuration()-real.reloadDuration())<1e-9)
 // 重置不改变配装，全部进阶可实际命中并持续自动换弹。
 t.reset()
 t.aim(1,0,true)
 tick(t,Math.ceil(60*(s.capacity[id]*s.cadence[id]+s.reloadDuration()+2)))
 t.stop()
 assert(s.fired>s.capacity[id]&&e.totalDamage>0)
 assert.equal(s.mode,'play')
 assert.equal(t.metrics().damage,e.totalDamage)
 assert.equal(t.metrics().shots,s.fired)
 assert.equal(s.air,100)
}
console.log('PASS 七枪实弹首发、升星参数与实战对照、跨匣连射和伤害统计')

{
 // 只开关联动，不换站位、齐射或属性。第 4 发飞出 12 颗，中心和每个侧靶均只吃一次。
 const ctx={slots:[0,1,4,6],levels:Array(7).fill(2)}
 const plan=builds()
 plan[1]={stars:6,perks:[1,1,1,2,2,2],evos:[0,11]}
 plan[4]={stars:6,perks:[1,1,1,2,2,2],evos:[0,8]}
 function fire(on){
   const a=create()
   a.equip(1,plan,{},on?ctx:undefined)
   const first=a.add(-1,255,216),side=a.add(-1,255,130),rear=a.add(-1,343,216),blocked=a.add(-1,255,312)
   a.s.walls=[{x:202,y:259,w:100,h:15}]
   const blooms=new Set(),petals=new Set()
   a.aim(1,0,true)
   for(let f=0;f<90;f++){
     a.step()
     if(a.s.fired===4)a.stop()
     for(const e of a.s.effects)if(e.type==='shellFlower')blooms.add(e)
     for(const b of a.s.shots)if(b.style==='petal')petals.add(b)
   }
   assert.equal(blooms.size,on?1:0)
   assert.equal(petals.size,on?12:0)
   assert.equal(blocked.totalDamage,0)
   assert.equal(side.totalDamage,on?10:0)
   assert.equal(rear.totalDamage,on?10:0)
   return first.totalDamage
 }
 assert(fire(true)>fire(false))
 // 霰弹打中多个目标，每次扣弹最多锁定三人。多个弹丸打中同一人只标记一次。
 const a=create()
 a.equip(4,plan,{},ctx)
 for(const y of [176,216,256])a.add(-1,400,y)
 a.s.shotCounts[4]=1
 tap(a,1)
 const shots=a.s.shots.filter(b=>b.style==='chase')
 assert.deepEqual([shots.length,new Set(shots.map(b=>b.track)).size],[9,3])
 const before=a.s.enemies.map(e=>e.totalDamage)
 tick(a,70)
 assert(a.s.enemies.every((e,i)=>e.totalDamage>before[i]))
 assert.equal(a.s.ammo[1],a.s.capacity[1])
 console.log('PASS 齐射叠加开花弹、墙后阻挡、中心去重、霰弹三目标各追射三发')
}

{
 const plan=builds()
 t.clear();t.reset()
 for(let id=0;id<7;id++)for(let branch=0;branch<6;branch++)for(let rank=1;rank<=3;rank++){
   plan[id]={stars:rank*3,perks:Array.from({length:rank*3},(_,i)=>i%8),evos:Array(rank).fill(branch)}
   t.clear();t.equip(id,plan);t.reset()
   const a=t.add(0,230,216),b=t.add(-1,262,216)
   tap(t,300)
   assert(a.totalDamage>0&&a.totalDamage+b.totalDamage===s.damageDealt)
   assert.equal(s.shots.length,0)
 }
 console.log('PASS 126 种单路进阶试射')
}
{
 const plan=builds()
 plan[0]={stars:3,perks:[1,2,3],evos:[4]}
 plan[1]={stars:1,perks:[6],evos:[]}
 t.clear();t.reset();t.equip(0,plan)
 const e=t.add(-1,255,216)
 tap(t);assert.equal(e.parcel.id,0)
 const ammo=s.ammo[0]
 t.equip(1,plan)
 tap(t)
 assert.equal(e.totalDamage,10+17+20) // 交接班引爆恰好是第三次命中，触发实战暴击。
 assert.equal(e.parcel,null)
 t.equip(0,plan);assert.equal(s.ammo[0],ammo)
 assert(t.reload())
 t.equip(6,plan);assert(s.stowedReload[0]>0)
 tick(t,65);assert.equal(s.stowedReload[0],0)
 t.equip(0,plan)
 assert.equal(s.ammo[0],s.capacity[0])
 t.reset()
 assert.equal(e.totalDamage,0)
 assert.deepEqual(t.metrics(),{damage:0,shots:0,hits:0,dps:0,targets:0})
 t.clear()
 const next=builds()
 next[0]={stars:1,perks:[7],evos:[]}
 t.equip(0,next)
 t.move(1,0);t.dash();t.move(0,0);tick(t,16)
 assert.equal(s.air,100)
 assert(Math.abs(s.p.x-275)<1e-6)
 const target=t.add(-1,355,216)
 tap(t)
 assert.equal(target.totalDamage,19)
 t.reset()
 assert(Math.abs(s.p.x-275)<1e-6)
 t.move(-1,0);tick(t,300)
 assert(s.p.x>=s.p.r)
 t.move(0,0)
 t.remove(target)
 assert.equal(s.enemies.length,0)
 console.log('PASS 换枪引爆、冲刺增伤、手动换弹和训练场边界')
}
{
 const arena=create()
 arena.equip(2,builds())
 const e=arena.add(0,255,216)
 arena.setMortal(true)
 tap(arena,5)
 assert.equal(e.hp,0)
 assert.equal(e.totalDamage,40)
 assert.equal(e.respawn,1.5)
 assert.equal(arena.s.items[0].kind,'bubble')
 tick(arena,89);assert.equal(e.hp,0)
 tick(arena,1);assert.equal(e.hp,40)
 assert.equal(e.x,255);assert.equal(e.y,216)
 const plan=builds()
 plan[6]={stars:9,perks:[0,1,2,3,4,5,6,7,2],evos:[2,2,2]}
 arena.equip(6,plan);tap(arena,100)
 assert(arena.s.bubbles>=1)
 assert.equal(arena.metrics().targets,1)
 assert.equal(e.totalDamage,80)
 arena.setMortal(false)
 assert.equal(e.totalDamage,0)
 console.log('PASS 有限血量、原位重生、环刃回收和无敌靶切换')
}
{
 const arena=create()
 arena.equip(3,builds())
 for(let j=0;j<1500;j++)arena.add(j%10,255+j%27,216+(j%17)-8)
 tap(arena,40)
 assert.equal(arena.s.enemies.length,1500)
 assert.equal(arena.metrics().targets,1500)
 assert.equal(arena.metrics().damage,arena.s.enemies.reduce((v,e)=>v+e.totalDamage,0))
 assert.equal(arena.s.darts.length,0)
 console.log('PASS 1500 个不同类型敌人靶同时在场，未遗漏范围伤害')
}
{
 const fast=create(),reference=load({},false)()
 const pair=[fast,reference],plan=builds()
 plan[2]={stars:9,perks:[0,1,2,3,4,5,6,7,0],evos:[1,1,1]}
 for(const arena of pair){
   arena.equip(2,plan)
   // 规则阵列含大量等距近邻，末尾添加完全同坐标的重叠靶。
   for(let y=36;y<=396;y+=36)for(let x=215;x<690;x+=36)arena.add(-1,x,y)
   for(let i=0;i<120;i++)arena.add(1,285,216)
 }
 for(const mortal of [false,true]){
   for(const arena of pair){
     arena.setMortal(mortal)
     tap(arena)
     arena.s.enemies[12].x=230;arena.s.enemies[12].y=217
     tap(arena) // 只移动，未增删靶子也要更新近邻。
     arena.remove(arena.s.enemies[3]);arena.add(0,223,230)
     tap(arena)
   }
   assert.deepEqual(fast.metrics(),reference.metrics())
   assert.deepEqual(fast.s.enemies.map(e=>e.totalDamage),reference.s.enemies.map(e=>e.totalDamage))
   assert.deepEqual(fast.s.effects.filter(e=>e.type==='rogueArc'),reference.s.effects.filter(e=>e.type==='rogueArc'))
 }
 console.log('PASS 重叠、等距、拖动、增删和击倒时连锁电逐靶结果与正式算法一致')
}
{
 const custom=load({'weapon.4.damage':21,'weapon.4.ammo':4,'weapon.4.pellets':5,'weapon.4.spread':1,'weapon.0.reload':.3,'weapon.4.reload':.55})()
 custom.equip(4,builds());custom.add(-1,255,216);tap(custom)
 assert.equal(custom.metrics().damage,105)
 assert.equal(custom.s.ammo[4],3)
 assert.equal(custom.s.reloadDuration(),.55)
 const plan=builds(),params={'lab.4.reload':1.3}
 plan[4]={stars:1,perks:[3],evos:[]}
 custom.equip(4,plan,params)
 assert(Math.abs(custom.s.reloadDuration()-1)<1e-8)
 tap(custom,1)
 assert(custom.reload())
 tick(custom,59);assert.equal(custom.s.ammo[4],3)
 tick(custom,1);assert.equal(custom.s.ammo[4],4)
 custom.equip(0,plan,params)
 assert.equal(custom.s.reloadDuration(),.3)
 assert.equal(t.s.capacity[4],20)
 console.log('PASS 自定义参数只影响独立实例')
}
