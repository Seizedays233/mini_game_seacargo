'use strict'
// 用单关入口读取指定的合法补给站进度，隔离随机选牌，只测试弹道和帧数。
// 不读写玩家账号，不加载正式项目。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const fire=require('../minigame/rogue-fire')
const {buffs}=require('../minigame/arsenal')
const {weapons:spec}=require('../minigame/studio-stats')
const seed=Number(process.argv[2]||0)
assert(seed===0||Number.isInteger(seed)&&seed>=100000&&seed<=999999)
function tick(s,n=1){while(n-->0)s.tick(1/60)}
function arena(id,stars,evos=[],boss=0){
 const memory={},level=(boss||(id<4?5:10))-1
 const entry={v:1,level,seed,slots:level<5?[0,1,2,3]:[0,4,5,6],owned:[true,true,true,true],recovery:0,xp:0,
   guns:spec.map((_,i)=>i===id?{stars,evos:evos.slice()}:{stars:0,evos:[]})}
 const s=create({
   read:k=>memory[k],write:(k,v)=>{memory[k]=v},rogueStart:{mode:'stage',level,seed,entry},
   bossPreview:boss,random:()=>id===3||id===6?.91:.099
 })
 s.dock.open=1;s.dock.photoIntro=-1;s.dock.aboard=false;s.dock.call=null
 s.begin();tick(s)
 const gun=s.rogue.guns[id]
 assert.equal(s.mode,'play')
 assert.equal(gun.stars,stars)
 assert.deepEqual(gun.evos,evos)
 s.enemies=[];s.items=[];s.lure=null;s.barrels=[]
 const k=s.guns.indexOf(id)
 assert.equal(s.ammo[k],s.capacity[k])
 if(boss){
   // 跳过开场剧情伏击，仅验证正式首领的受击判定。
   Object.assign(s.boss,{state:'fight',cooldown:10,spawn:10})
   assert(s.boss.active)
 }
 s.choose(k)
 assert.equal(s.weapon,k)
 return s
}
function target(s,d,offset=0,hp=5000,props={}){
 const {ux,uy}=s.home
 const e={id:s.enemies.length,x:s.p.x+ux*d-uy*offset,y:s.p.y+uy*d+ux*offset,r:14,type:0,group:-1,
   training:true,hp,max:hp,phase:0,angle:-Math.PI/2,wait:0,state:'patrol',freeze:0,flash:0,...props}
 s.enemies.push(e)
 return e
}
function tap(s,n=1){
 s.aim(s.home.ux,s.home.uy,40);s.off();tick(s,n)
}
// 实际按住扳机四秒。基础射速与加速后长时平均射速都应按卡面计算。
for(const stars of [0,2,5,8,9]){
 const s=arena(1,stars,Array(Math.floor(stars/3)).fill(0))
 s.aim(0,-1,40);tick(s,239);s.off()
 const expected=4/spec[1].interval*(1+.12*Math.floor((stars+1)/3))
 assert(Math.abs(s.fired-expected)<1,'射速档 '+stars+'，实际 '+s.fired+'，期望约 '+expected)
}
{
 const s=arena(1,9,[2,2,2])
 s.aim(0,-1,40);tick(s,239);s.off()
 assert(s.fired>=75&&s.fired<=77)
 tick(s,90);tap(s)
 assert.equal(s.rogue.rifleStreak,1)
}
// 同一面实体墙分别放置墙前、墙后单位。声爆主弹、余震和扩散弹均不能穿墙伤害或打断。
for(const mods of [[0],[1],[2,2,2],[1,1,2]]){
 const s=arena(3,mods.length*3,mods)
 const {ux,uy}=s.home,w=Math.abs(ux)>.5?15:170,h=185-w
 s.walls=[{x:s.p.x+ux*72.5-w/2,y:s.p.y+uy*72.5-h/2,w,h,k:'pipe'}]
 const behind=target(s,105),near=target(s,45,29)
 tap(s,57)
 assert(near.hp<near.max)
 assert.equal(behind.hp,behind.max)
 assert.equal(behind.freeze,0)
}
// 密集命中取决于实际弹丸数。即使翻倍增伤，两颗擦边命中也不能触发爆裂。
for(const mods of [[1],[1,1,1]]){
 for(const [d,x,expected] of [[34,21,1],[34,19,2],[34,17,3],[58,7,6]]){
   const s=arena(4,mods.length*3,mods)
   target(s,d,x);tap(s)
   assert.equal(s.effects.filter(f=>f.type==='pellet'&&f.stop==='hit').length,expected)
   assert.equal(s.effects.some(f=>f.type==='rogueBlast'),expected>=3)
 }
}
// 三个分支允许重复投入。每种武器的 1+3+9+27 种有序进阶组合都要打出有效伤害。
// 打完最后一发会自动换弹，副弹和多段伤害仍属于原来的武器。
let count=0
function branch(id,mods){
 const s=arena(id,mods.length*3,mods),k=s.weapon
 const e=target(s,95);target(s,145)
 if(id)s.ammo[k]=1
 if(id===5)tick(s,92)
 // 184 像素的环刃最多往返四趟，等最后一次回收完成。
 tap(s,id===6?240:215)
 assert.equal(s.fired,1);assert.equal(s.weapon,k)
 if(id){assert.equal(s.ammo[k],s.capacity[k]);assert.equal(s.reload,0)}
 assert(e.hp<e.max&&Number.isFinite(s.damageDealt),spec[id].name+' '+mods)
 assert.equal(s.shots.length,0)
 count++
 if(mods.length<3)for(let b=0;b<3;b++)branch(id,mods.concat(b))
}
for(let id=0;id<7;id++)branch(id,[])
assert.equal(count,280)
// 铆钉命中不会改动其他武器的弹匣，也不会再触发旧的弹药回收。
{
 const s=arena(0,9,[0,1,2])
 s.ammo.fill(1,1)
 target(s,60);target(s,105)
 for(let j=1;j<=8;j++){
   tap(s,24)
   assert.equal(s.fired,j)
   assert.deepEqual(s.ammo.slice(1),[1,1,1])
   assert(!s.effects.some(f=>f.type==='reclaimed'))
 }
 assert(!('recovery' in s.rogue))
}
{
 const s=arena(0,3,[1])
 const clam=target(s,78,0,90,{type:6,state:'rest',wait:1})
 tap(s,20)
 assert.equal(clam.hp,90)
}
// 持枪精英只算一次击杀。回程环刃可以击破宝箱、带回增益，不改变其他枪的弹量。
{
 const s=arena(6,9,[2,2,2]),slot=s.guns.indexOf(5)
 s.ammo[slot]=1
 target(s,100,0,1,{elite:true,gun:5})
 tap(s,75)
 assert.equal(s.kills,1);assert.equal(s.rogue.combat,1.8)
 assert.equal(s.salvaged,1);assert.equal(s.ammo[slot],1)
 assert.equal(s.items.filter(item=>item.dropped&&item.gone).length,1)
}
// 回程只能捎回已经掉落的战利品。未打开的守卫宝箱、地图宝箱及隐藏奖励都保留原位。
{
 const s=arena(6,6,[2,2]),slot=s.guns.indexOf(5)
 const items=[{kind:'bubble'},{kind:'buff'},{kind:'gun',gun:slot,dropped:true},
   {kind:'gun',gun:1,dropped:true},{kind:'gun',gun:slot},{kind:'buff',hidden:true},{kind:'buff',gone:true}]
 const carry=fire.create(s,{bulletWall:()=>false}).carry
 for(const n of [1,2,3]){
   s.items=items.map(item=>({...item,x:10,y:0}))
   carry({x:0,y:0,mods:[0,0,n]})
   assert.deepEqual(s.items.map(o=>o.x===0),[true,n>=2,false,false,false,false,false])
 }
}
// 去程长度在发射时确定。副刃、回手后再次追投都保留同一次射击的射程加成。
{
 const s=arena(6,6,[0,1])
 s.buffs.range=.05
 tap(s,0)
 assert.equal(s.shots.length,2)
 for(const shot of s.shots)assert.equal(shot.len,spec[6].range*buffs.range.factor)
 const b=s.shots[0]
 for(let i=0;i<120&&b.trips;i++)tick(s)
 assert(!s.buffs.range)
 assert.equal(b.trips,0)
 assert.equal(b.len,spec[6].range*buffs.range.factor)
}
// 检查四个首领各自面对本章四种可选武器时的实际受击和首领伤害统计。
for(const boss of [3,5,8,10]){
 for(const id of boss>5?[0,4,5,6]:[0,1,2,3]){
   const s=arena(id,3,[0],boss),b=s.boss,before=b.hp
   // 回潮环刃的基础射程为 184，首领出生时相距 184–203，先向前游进射程。
   if(id===6){
     s.move(0,Math.sign(b.y-s.p.y));tick(s,55);s.move(0,0)
     assert(Math.hypot(b.x-s.p.x,b.y-s.p.y)-b.r<spec[id].range)
   }
   s.aim(b.x-s.p.x,b.y-s.p.y,40);s.off();tick(s,46)
   assert(b.hp<before,'首领 '+boss+' 武器 '+id)
   assert.equal(s.bossDamage,before-b.hp)
   assert.equal(s.rogue.combat,0)
 }
}
console.log('PASS 280 evolution paths, 16 boss matchups, cadence, walls, pellets, ammo, clams and loot.',seed||'classic')
