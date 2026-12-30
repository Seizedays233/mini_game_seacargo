'use strict'
// 战斗数值独立于解锁/商店。给同一段真实水道分别注入不同配装，比较扣血、耗氧和位移。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const workshop=require('../minigame/workshop')
const {blastDamage}=require('../minigame/sonic')
const {createImpact,weaponDamage,swimSpeed}=require('../minigame/impact')
const tick=(s,frames=1)=>{while(frames-->0)s.tick(1/60)}
const near=(n,m)=>assert(Math.abs(n-m)<1e-7,n+' ≠ '+m)
function trial(gear={},bossPreview=0){
 const state={'harbor-v1-open':4,'harbor-v1-last':bossPreview?bossPreview-1:2,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const sounds=[]
 const s=create({read:k=>state[k],write:(k,v)=>state[k]=v,bossPreview,sound:k=>sounds.push(k)})
 s.sounds=sounds
 s.gear=Object.freeze({...s.gear,...gear})
 s.begin()
 if(!bossPreview){
   Object.assign(s.p,s.sea.at(310))
   s.items=[];s.enemies=[];s.barrels=[]
 }else Object.assign(s.boss,{cooldown:10,spawn:10})
 return s
}
// 真实改装只在下一局生效。普通航程、标准挑战、再开普通航程分别检查基础/改装状态。
{
 const s=trial()
 assert.equal(s.reset(2,false,true),false)
 s.stamps[1]=s.stamps[2]=1
 s.account.save('pluginBits',7)
 for(const index of [0,1,8,9,10,11,12])assert.equal(workshop.change(s,'up',index),'')
 assert.equal(workshop.change(s,'mod',2),'')
 assert.deepEqual(s.gear,workshop.gear());assert.equal(s.dashRules.cost,3)
 s.reset(2)
 assert(Object.isFrozen(s.gear));assert.equal(s.gear.damage,1.03)
 assert.deepEqual([s.gear.rifle,s.gear.pierce,s.gear.sonic,s.gear.speed,s.gear.armor],[1.03,1.03,1.03,1.02,.98])
 assert.deepEqual(s.gear.mods,['last']);near(s.dashRules.cost,3/1.02)
 const upgraded=s.gear
 s.reset(2,false,true)
 assert(s.challenge);assert.deepEqual(s.gear,workshop.gear());assert.equal(s.dashRules.cost,3)
 s.reset(2)
 assert(!s.challenge);assert.deepEqual(s.gear,upgraded)
}
{
 const s=trial()
 assert.deepEqual(s.units.map(u=>u[1]),[40,120,50,30,70,21,90,50,80,60,145,185])
 assert.equal(s.boss.max,2500)
 assert.equal(trial({},5).boss.max,3300)
 assert.deepEqual([0,13,26,39,52,65,78].map(blastDamage),[60,50,40,30,20,10,0])
 assert.deepEqual(s.weapons.map((_,k)=>weaponDamage(s.gear,k)),[10,10,120,60,15,14,24])
 assert.deepEqual(s.weapons.map((_,k)=>weaponDamage(s.gear,k,true)),[20,20,180,90,22.5,21,36])
 assert.deepEqual(s.routes.map((_,i)=>swimSpeed(i)),[104,104,104,...Array(15).fill(108)])
 for(const level of [2,4,7,9,13,17])assert.equal(swimSpeed(level,true),104)
 const impact=createImpact(s)
 assert.deepEqual([10,20,30,40,50,60,120].map(n=>impact.power({},n,true)),[20,30,50,60,80,90,180])
 s.reset(0)
 assert.equal(s.enemies.find(e=>e.training).hp,20)
}
// 四种武器独立强化，交替命中同一目标时，取整余量不串枪。
{
 const impact=createImpact(trial({damage:1.03,rifle:1.03,pierce:1.03,sonic:1.03})),target={}
 assert.deepEqual([0,1,2,3,0,1,2,3].map(k=>impact.power(target,[10,10,120,60][k],false,k)),
   [10,10,124,62,11,11,123,62])
 const basic=createImpact(trial({damage:1.15}))
 assert.deepEqual([10,10,120,60].map((n,k)=>basic.power({},n,true,k)),[23,20,180,90])
}
// 最后一发离膛后立即手动换枪，之后命中小怪和首领仍然读取原武器的改装。
for(const boss of [false,true])for(const k of [0,1,2,3]){
 const s=trial({damage:1.15,rifle:1.06,pierce:1.03,sonic:1.12},boss?5:0),p=s.p
 const target=boss?s.boss:{x:p.x+100,y:p.y,ox:p.x+100,oy:p.y,id:3,hp:120,max:120,phase:0,r:18,
   angle:0,type:1,elite:true,state:'rest',wait:10,group:-1,flash:0}
 if(!boss)s.enemies.push(target)
 s.owned[k]=true;s.ammo[k]=1;s.choose(k);s.aim(target.x-p.x,target.y-p.y,40);s.off()
 assert.equal(s.weapon,k);assert(s.reload>0);s.choose(0)
 assert.equal(s.weapon,0);assert.equal(s.shots[0].k,k)
 tick(s,40)
 const value=[12,11,124,67][k]
 assert.equal(s.damageDealt,boss?value:Math.min(value,target.max))
 assert.equal(s.bossDamage,boss?value:0)
}
// 连击可跨过 1 秒间隔，伤害提升保留每次取整的余量，飘字和结算仍为整数。
{
 const s=trial({damage:1.03,critical:1.2,combo:1.3}),p=s.p
 const e={x:p.x+100,y:p.y,ox:p.x+100,oy:p.y,id:3,hp:120,max:120,phase:0,r:18,angle:0,
   type:1,elite:true,state:'rest',wait:10,group:-1,flash:0}
 s.enemies.push(e)
 const values=[]
 for(let n=0;n<3;n++){
   s.aim(1,0,40);s.off();tick(s,12)
   values.push(s.hitNumbers.at(-1).value)
   if(n<2)tick(s,54)
 }
 assert.deepEqual(values,[10,11,24])
 assert.equal(e.hp,120-45);assert.equal(s.damageDealt,45)
 assert.equal(s.criticals,1)
 assert.equal(s.sounds.filter(k=>k==='critical').length,1)
 assert.equal(s.sounds.filter(k=>k==='impact').length,2)
}
// 低氧增伤同时作用于首领。碰到阶段锁血时，实际伤害只记到血线。
{
 const s=trial({pierce:1.15,mods:['last']},5),b=s.boss
 s.choose(2)
 const fire=(n=40)=>{s.aim(b.x-s.p.x,b.y-s.p.y,40);s.off();tick(s,n)}
 fire();assert.equal(s.bossDamage,138)
 s.air=19;fire();assert.equal(s.bossDamage,138+166)
 b.hp=b.max*.6+10;fire(22)
 assert.equal(s.bossDamage,138+166+10)
 assert.equal(b.hp,b.max*.6);assert.equal(s.criticals,1)
 assert.equal(s.hitNumbers.at(-1).value,248)
}
{
 const s=trial({tank:1.1,armor:.9,drain:.95,bubble:1.1,magnet:1.3,reload:.8})
 const loss=s.route.drain*.95/1.1
 s.air=60;tick(s,60);near(s.air,60-loss)
 s.darts.push({x:s.p.x-3,y:s.p.y,a:0,r:5,life:.3,burst:true})
 tick(s);near(s.air,60-loss*61/60-8*.9/1.1);assert.equal(s.hits,1)
 assert.equal(s.effects.find(f=>f.type==='leak').amount,6.5)
 // 34 像素在原始气泡拾取范围外。
 s.items.push({x:s.p.x+34,y:s.p.y,age:1,kind:'bubble',amount:6})
 tick(s);assert.equal(s.bubbles,1);near(s.bonus,6)
 near(s.air,60-loss*62/60-8*.9/1.1+6)
 s.ammo[0]=2;s.reloadGun()
 near(s.reload,.96);tick(s,57);assert(s.reload>0);tick(s)
 assert.equal(s.ammo[0],12)
 const before=s.air;s.dash()
 near(s.dashRules.cost,3/1.1);near(before-s.air,3/1.1)
 s.items.push({x:s.p.x,y:s.p.y,kind:'tank'})
 tick(s);assert.equal(s.air,100)
}
// 首领弹幕和爆炸桶也走同一套护甲结算，仍然打破无伤徽章。
for(const boss of [0,5]){
 const s=trial({armor:.9},boss)
 if(boss)s.boss.bolts.push({x:s.p.x,y:s.p.y,vx:0,vy:0,r:5})
 else s.barrels.push({x:s.p.x+8,y:s.p.y,owner:'player',fuse:.001})
 tick(s)
 assert.equal(s.hits,1);assert(!s.cleanRun())
 assert.equal(s.effects.find(f=>f.type==='leak').amount,boss?7.2:27)
}
// 脚蹼影响普通游速，不改变冲刺距离。
for(const boss of [0,5]){
 const s=trial({speed:1.1},boss),start=s.p.x
 s.move(1,0);tick(s,30);near(s.p.x-start,swimSpeed(s.level,s.boss?.active)*1.1/2)
}
{
 const s=trial()
 s.reset(4);s.begin();s.gear=Object.freeze({...s.gear,speed:1.1})
 Object.assign(s.p,s.sea.at(310));s.items=[];s.enemies=[];s.barrels=[]
 const start=s.p.y
 s.move(0,-1);tick(s,30);near(start-s.p.y,swimSpeed(s.level)*1.1/2)
}
{
 const s=trial({speed:1.1}),start=s.p.y
 s.move(0,-1);s.dash();tick(s,14)
 near(start-s.p.y,110)
}
for(const source of ['dash','drain','hit']){
 const s=trial({mods:['reserve']})
 s.air=source==='dash'?13:source==='drain'?10.01:15
 if(source==='dash'){s.dash();near(s.air,18)}
 else{
   if(source==='hit')s.darts.push({x:s.p.x-3,y:s.p.y,a:0,r:5,life:.3,burst:true})
   tick(s)
   near(s.air,(source==='hit'?15:18.01)-s.route.drain/60)
 }
 assert(s.reserveUsed)
 s.air=9;tick(s);assert(s.air<9)
 assert.equal(s.sounds.filter(k=>k==='oxygen').length,1)
 s.air=.001;tick(s);assert.equal(s.mode,'lost')
 s.revive();tick(s,181);s.closeDemo();assert.equal(s.mode,'play')
 s.air=9;tick(s);assert(s.air<9)
 s.reset();assert(!s.reserveUsed)
}
{
 function distance(mods,stop){
   const s=trial({mods}),m=s.pumps[0],{ux,uy}=m.axis
   const p=s.p
   p.x=m.x-177*ux;p.y=m.y-177*uy
   if(stop)m.rest=1
   s.move(ux,uy);tick(s,30)
   return 177+(p.x-m.x)*ux+(p.y-m.y)*uy
 }
 const full=distance([],true),normal=distance([],false),improved=distance(['current'],false)
 near(full-improved,(full-normal)/2)
 assert(full>improved&&improved>normal)
}
for(const [challenge,collected] of [[false,true],[true,true],[true,false]]){
 const s=trial({},3),b=s.boss,noop=()=>{}
 s.challenge=challenge;s.crabMail=collected
 const {hit}=require('../minigame/boss')(s,{sound:noop,recordBoss:noop,controlsOff:s.controlsOff})
 s.air=14;hit(b.max);assert.equal(s.air,14);hit(b.max)
 assert.equal(s.air,100)
 assert(!b.mailTank)
 assert.equal(!!b.mailDrop,!collected)
}
console.log('PASS 分枪强化、交替命中与换枪、取整与暴击、阶段锁血、脚蹼与护甲、氧气与拾取、换弹、应急氧气囊、逆流、低氧增伤、挑战邮物')
