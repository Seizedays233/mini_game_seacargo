'use strict'
// 在真实内核中碰撞拾取、开火和换弹，不加载账号或网络服务。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {valid}=require('../minigame/rogue')
function dive(level=0,mode='fresh',m={}){
 const s=create({rogueStart:{level,mode,seed:172621},read:k=>m[k],write:(k,v)=>{m[k]=v}})
 Object.assign(s.dock,{open:1,photoIntro:-1,aboard:false,call:null})
 s.begin()
 s.items=[];s.enemies=[];s.barrels=[]
 assert.equal(s.mode,'play')
 return s
}
function tick(s,n=1){for(let i=0;i<n;i++)s.tick(1/60)}
function loot(s,k,n){
 const o={x:s.p.x,y:s.p.y,gun:k,kind:'gun',...(n?{dropped:true,amount:n,age:.4}:{})}
 s.items.push(o);tick(s)
 assert(o.gone)
}
function tap(s){s.aim(s.home.ux,s.home.uy,44);s.off()}
const frames=s=>Math.ceil(s.reloadDuration()*60-1e-8)
// 拿到不同枪的补给时，最多给一把用过的短缺武器救急，不能打断换弹或覆盖本来掉落。
for(const level of [0,5]){
 const s=dive(level)
 for(let k=1;k<=3;k++)loot(s,k)
 s.choose(1)
 const cap=s.capacity[1],low=Math.floor(cap/4)
 s.ammo[1]=low;s.ammo[2]=0
 loot(s,3,1)
 assert.deepEqual(s.reserveAmmo,[0,0,0,1],'没有用过的枪不补')
 s.shotCounts[1]=1;s.shotCounts[2]=20
 loot(s,3,2)
 assert.deepEqual(s.reserveAmmo,[0,Math.floor(cap/2)-low,0,3],'优先当前短缺枪')
 assert.equal(s.ammo[1],low)
 loot(s,3)
 assert.equal(s.reserveAmmo[2],Math.ceil(s.capacity[2]/3))
 assert.equal(s.reserveAmmo[3],3+s.capacity[3])
 assert.equal(s.ammo[2],0)
 assert(s.reloadGun());const started=s.reload
 loot(s,1,4);assert(s.reload>0&&s.reload<started)
 assert.equal(s.ammo[1],low)
 assert.equal(s.reserveAmmo[1],Math.floor(cap/2)-low+4)
 s.challenge=true;s.reserveAmmo[2]=0
 loot(s,3,1);assert.equal(s.reserveAmmo[2],0,'挑战不给普通航程的救急补弹')
}
for(const level of [0,5])for(const k of [1,2,3]){
 const s=dive(level),cap=s.capacity[k]
 loot(s,k)
 assert.equal(s.weapon,k);assert.equal(s.ammo[k],cap);assert.equal(s.reserveAmmo[k],0)
 // 满匣也能连续捡，开火后再捡仍只入备弹。
 for(let i=0;i<4;i++)loot(s,k)
 assert.equal(s.reserveAmmo[k],4*cap);assert(!s.reloadGun())
 tap(s);loot(s,k,3)
 assert.equal(s.ammo[k],cap-1);assert.equal(s.reserveAmmo[k],4*cap+3)
 assert(s.reloadGun());assert(!s.reloadGun())
 const wait=frames(s)
 tick(s,wait-1);tap(s);assert.equal(s.ammo[k],cap-1)
 tick(s);assert.equal(s.ammo[k],cap);assert.equal(s.reserveAmmo[k],4*cap+2)
 // 打空自动装填，完成前停火。换枪取消，取消时不扣备弹，切回空枪再装填。
 s.ammo[k]=1;tap(s);assert(s.reload>0);assert.equal(s.weapon,k)
 tick(s,5);s.choose(0);assert.equal(s.reload,0);tick(s,wait)
 assert.equal(s.ammo[k],0);assert.equal(s.reserveAmmo[k],4*cap+2)
 s.choose(k);assert(s.reload>0);assert.equal(s.weapon,k)
 tick(s,wait);assert.equal(s.ammo[k],cap);assert.equal(s.reserveAmmo[k],3*cap+2)
 // 只剩最后两发备弹时，半匣换弹不丢弃余弹。持续射击跨过装填后自动续射。
 s.ammo[k]=1;s.reserveAmmo[k]=2
 assert(s.reloadGun());tick(s,wait)
 assert.equal(s.ammo[k],3);assert.equal(s.reserveAmmo[k],0);assert(!s.reloadGun())
 s.ammo[k]=1;s.reserveAmmo[k]=3
 s.aim(0,1,42);assert(s.reload>0);tick(s,wait-1)
 assert.equal(s.ammo[k],0);assert.equal(s.reserveAmmo[k],3)
 tick(s);s.off();assert.equal(s.ammo[k],2);assert.equal(s.reserveAmmo[k],0)
 // 最后一发耗尽才切回铆钉。捡到同款、切回原武器，空匣进装填动画。
 tick(s,60);s.ammo[k]=1;tap(s);assert.equal(s.weapon,0)
 loot(s,k,2);assert.equal(s.ammo[k],0);assert.equal(s.reserveAmmo[k],2)
 s.choose(k);assert.equal(s.weapon,k);assert(s.reload>0)
 tick(s,wait);assert.equal(s.ammo[k],2);assert.equal(s.reserveAmmo[k],0)
}
{
 const s=dive()
 loot(s,2,3);assert.equal(s.ammo[2],3)
 loot(s,2,5);s.choose(2)
 s.rogue.reloadSpeed=[1,1,1.5,1]
 assert(s.reloadGun());assert(Math.abs(s.reload-.7)<1e-8)
 s.pause();tick(s,100);assert.equal(s.ammo[2],3);s.resume()
 tick(s,41);assert.equal(s.ammo[2],3);tick(s);assert.equal(s.ammo[2],8);assert.equal(s.reserveAmmo[2],0)
 tap(s);loot(s,0,12);assert.equal(s.weapon,2);assert.equal(s.reserveAmmo[0],0)
 s.choose(0);tap(s);loot(s,0)
 assert.equal(s.ammo[0],s.capacity[0]-1);assert(s.reloadGun());tick(s,72);assert.equal(s.ammo[0],s.capacity[0])
}
{
 const marks={},s=dive(0,'fresh',marks)
 loot(s,1);loot(s,1,42)
 Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
 // 不选步枪强化，以免随机给这把枪发备用弹，干扰跨关存档断言。
 for(let i=0;i<30&&s.mode!=='win';i++)if(s.mode==='rogue')s.rogueInput(s.rogue.cards.options.findIndex(o=>o.id!==1));else tick(s)
 assert.equal(s.mode,'win')
 const saved=JSON.parse(marks['rogue-checkpoint-1'])
 assert(valid(saved,1));assert.equal(saved.reserveAmmo[1],42)
 const old={...saved};delete old.reserveAmmo;assert(valid(old,1))
 assert(!valid({...saved,reserveAmmo:[0,-2,0,0]},1))
 s.next();assert.equal(s.reserveAmmo[1],42)
 const restored=dive(1,'continue',marks)
 assert.equal(restored.reserveAmmo[1],42)
 loot(restored,1,9);assert.equal(restored.reserveAmmo[1],51)
 restored.reset(1,false,false,'ready','retry');assert.equal(restored.reserveAmmo[1],42)
 restored.reset(1,false,false,'ready','fresh');assert.deepEqual(restored.reserveAmmo,[0,0,0,0])
}
console.log('PASS 六种副武器拾取、整匣与散弹备弹、切枪取消、自动装填、手动换弹、续射、快换、暂停和补给站存档')
