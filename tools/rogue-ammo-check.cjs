'use strict'
// 在真实内核中碰撞拾取、开火和换弹，不加载账号或网络服务。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {valid}=require('../minigame/rogue')
function dive(level=0,mode='fresh',m={}){
 return startRun(create({rogueStart:{level,mode,seed:172621},read:k=>m[k],write:(k,v)=>{m[k]=v}}))
}
function startRun(s){
 Object.assign(s.dock,{open:1,photoIntro:-1,aboard:false,call:null})
 s.begin()
 s.items=[];s.enemies=[];s.barrels=[]
 assert.equal(s.mode,'play')
 return s
}
function tick(s,n=1){for(let i=0;i<n;i++)s.tick(1/60)}
function tap(s){s.aim(s.home.ux,s.home.uy,44);s.off()}
const frames=s=>Math.ceil(s.reloadDuration()*60-1e-8)
function challenge(level){
 const m={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':127,'harbor-v1-arsenalBits':7}
 const s=create({read:k=>m[k],write:(k,v)=>{m[k]=v}})
 s.stamps[level]=1;s.reset(level,false,true)
 assert(s.challenge&&!s.rogue)
 return startRun(s)
}
for(const start of [dive,challenge])for(const level of [0,5])for(const k of [1,2,3]){
 const s=start(level),cap=s.capacity[k]
 assert.equal(s.guns[k],level===5?k+3:k)
 assert(s.owned.every(Boolean));assert.deepEqual(s.ammo,s.capacity)
 s.choose(k)
 assert.equal(s.weapon,k);assert.equal(s.ammo[k],cap);assert(!s.reloadGun())
 // 满匣不可换弹，手动换弹期间不能开火或重置计时。
 tap(s);assert.equal(s.ammo[k],cap-1)
 assert(s.reloadGun());assert(!s.reloadGun())
 const wait=frames(s)
 tick(s,wait-1);tap(s);assert.equal(s.ammo[k],cap-1)
 tick(s);assert.equal(s.ammo[k],cap)
 // 无需再拾取任何补给。持续射击打空后，装填结束的同一帧应继续开火。
 s.ammo[k]=1;s.aim(0,1,42)
 assert(s.reload>0&&s.shooting&&!s.aimLock);assert.equal(s.weapon,k)
 tick(s,wait-1);assert.equal(s.ammo[k],0)
 tick(s);s.off();assert.equal(s.ammo[k],cap-1);assert.equal(s.weapon,k)
 // 换枪时原枪在后台继续装填。切回不会重新计时，且两把枪可以同时换弹。
 tick(s,60);s.ammo[k]=1;tap(s);assert(s.reload>0)
 const beforeSwitch=5,inBackground=3
 tick(s,beforeSwitch);s.choose(0);assert.equal(s.weapon,0);assert.equal(s.reload,0)
 tap(s);assert(s.reloadGun())
 const baseWait=frames(s)
 tick(s,inBackground);s.choose(k);assert.equal(s.weapon,k)
 tick(s,wait-beforeSwitch-inBackground-1);assert.equal(s.ammo[k],0)
 tick(s);assert.equal(s.ammo[k],cap)
 s.choose(0);tick(s,beforeSwitch+baseWait-wait);assert.equal(s.ammo[0],s.capacity[0])
 // 经过地图和敌人掉落的宝箱时，不填弹、不切枪。
 for(const dropped of [true,false]){
   const box={x:s.p.x,y:s.p.y,gun:k,kind:'gun',dropped,age:1}
   s.ammo[k]=1;s.items=[box];tick(s,20)
   assert(!box.gone);assert.equal(s.ammo[k],1);assert.equal(s.weapon,0)
 }
}
{
 const s=dive()
 assert.equal(s.weapon,0);assert.equal(s.ammo[2],s.capacity[2])
 s.choose(2);tap(s)
 s.rogue.reloadSpeed=[1,1,1.5,1]
 assert(s.reloadGun());assert(Math.abs(s.reload-.7)<1e-8)
 s.pause();tick(s,100);assert.equal(s.ammo[2],s.capacity[2]-1);s.resume()
 tick(s,41);assert.equal(s.ammo[2],s.capacity[2]-1);tick(s);assert.equal(s.ammo[2],s.capacity[2])
}
{
 const marks={},s=dive(0,'fresh',marks)
 Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
 for(let i=0;i<30&&s.mode!=='win';i++)if(s.mode==='rogue')s.rogueInput(s.rogue.cards.options.findIndex(o=>o.id!==1));else tick(s)
 assert.equal(s.mode,'win')
 const saved=JSON.parse(marks['rogue-checkpoint-1'])
 assert(valid(saved,1));assert(saved.owned[1])
 assert(!('reserveAmmo' in saved));assert(!('recovery' in saved))
 assert(!valid({...saved,reserveAmmo:[0,-2,0,0]},1))
 s.next();assert(s.owned[1]);assert.equal(s.ammo[1],s.capacity[1])
 // 旧档的剩余备弹数不再限制装填，包括备弹耗尽时留下的存档。
 for(const reserve of [0,42]){
   const old={...saved,owned:[true,true,false,false],reserveAmmo:[0,reserve,0,0],recovery:10}
   assert(valid(old,1));marks['rogue-checkpoint-1']=JSON.stringify(old)
   const restored=dive(1,'continue',marks)
   assert(restored.owned.every(Boolean));assert.deepEqual(restored.ammo,restored.capacity)
   restored.choose(1);restored.ammo[1]=1;tap(restored);tick(restored,frames(restored))
   assert.equal(restored.weapon,1);assert.equal(restored.ammo[1],restored.capacity[1])
   restored.reset(1,false,false,'ready','retry');assert(restored.owned[1])
   restored.reset(1,false,false,'ready','fresh');assert(restored.owned.every(Boolean));assert.deepEqual(restored.ammo,restored.capacity)
 }
}
console.log('PASS 普通航程与挑战六种副武器开局满匣、手动与自动换弹、后台装填、续射、地图及敌人宝箱、快换、暂停和旧存档')
