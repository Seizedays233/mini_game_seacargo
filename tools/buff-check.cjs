'use strict'
// 用正式的弹道、拾取、受伤、计时和救援逻辑验证宝箱。随机数仅用于指定要覆盖的奖励。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {buffs,buffKeys,isChest,assign}=require('../minigame/arsenal')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
function start(random=()=>0){
 const store={'harbor-v1-open':4,'harbor-v1-last':1,'harbor-v1-guide':'off','harbor-v1-intros':127}
 return create({read:k=>store[k],write:(k,v)=>store[k]=v,random})
}
function arena(random){
 const s=start(random)
 s.items=[];s.enemies=[];s.walls=[];s.barrels=[]
 Object.assign(s.p,s.sea.at(200))
 s.begin();s.air=60
 return s
}
function tick(s,n=1){while(n-->0)s.tick(1/60)}
function tap(s){s.aim(0,-1,45);s.off()}
function chest(s,extra={}){
 const item={kind:'gun',gun:1,x:s.p.x,y:s.p.y-110,...extra}
 s.items.push(item)
 return item
}
function get(s,key){
 s.items.push({kind:'buff',age:.3,key,x:s.p.x,y:s.p.y})
 tick(s)
}
for(let id=0;id<=6;id++){
 const s=arena()
 if(id>3)assign(s,[0,4,5,6])
 assert(s.owned.every(Boolean));assert.deepEqual(s.ammo,s.capacity)
 const k=s.guns.indexOf(id)
 s.choose(k)
 const box=chest(s)
 assert(isChest(s,box))
 tap(s);tick(s,24)
 assert(box.gone,'射击未开箱 '+id)
 const drops=s.items.filter(a=>a.kind==='buff')
 assert.equal(drops.length,1)
 assert.equal(drops[0].key,'speed')
 assert.deepEqual(s.buffs,{})
 Object.assign(s.p,{x:box.x,y:box.y})
 tick(s,4)
 assert(s.buffs.speed>7.8)
 assert.equal(s.weapon,k)
}
// 紧贴箱子时，步枪首帧枪口已在箱内，仍应在本次点射判定开箱。
{
 const s=arena(),box=chest(s,{y:s.p.y-3})
 s.choose(1);tap(s);tick(s,2)
 assert.equal(s.fired,1);assert(box.gone)
 assert.equal(s.items.filter(o=>o.kind==='buff').length,1)
}
for(const key of buffKeys){
 const s=arena(()=>(buffKeys.indexOf(key)+.5)/buffKeys.length)
 const box=chest(s,{age:.3,dropped:true})
 tap(s);tick(s,25)
 assert(box.gone)
 const token=s.items.find(a=>a.kind==='buff')
 assert.equal(token.key,key)
 Object.assign(s.p,{x:box.x,y:box.y})
 const air=s.air
 tick(s)
 assert(token.gone);assert.equal(s.salvaged,1)
 if(key==='oxygen'){assert(s.air>air+19.9&&s.air<=air+20);assert(!s.buffs.oxygen)}
 else{
   const time=buffs[key].duration
   assert.equal(s.buffs[key],time)
   s.pause();tick(s,90);assert.equal(s.buffs[key],time)
   s.resume();tick(s,60);get(s,key);assert.equal(s.buffs[key],time)
   tick(s,time*60);assert(!(key in s.buffs))
 }
}
{
 const s=arena(()=>.999)
 const box=chest(s)
 s.air=100
 tap(s);tick(s,25)
 assert(box.gone);assert.notEqual(s.items.at(-1).key,'oxygen')
}
// 同一发穿过两个箱子，未拾取的奖励也参与去重。相同随机数不会连续出同一件。
{
 const s=arena()
 chest(s);chest(s,{y:s.p.y-180})
 tap(s);tick(s,26)
 const keys=s.items.filter(a=>a.kind==='buff').map(a=>a.key)
 assert.deepEqual(keys,['speed','rate'])
}
// 挑战航程会把未收藏的藏品附在补给点。远程开箱不提前入柜，游近仍可领到。
{
 const s=start()
 s.stamps[1]=1;s.reset(1,false,true)
 const box=s.items.find(a=>a.kind==='gun'&&a.extra)
 assert(box&&s.challenge)
 s.items=[box];s.enemies=[];s.walls=[]
 Object.assign(s.p,s.sea.at(180))
 Object.assign(box,s.sea.at(300))
 s.begin();tap(s);tick(s,26)
 assert(box.gone);assert(!(s.cacheMask&box.extra.bit))
 Object.assign(s.p,{x:box.x,y:box.y});tick(s)
 assert(s.cacheMask&box.extra.bit);assert(s.buffs.speed)
}
for(const hidden of [true,false]){
 const s=arena()
 const box=chest(s,{hidden})
 if(!hidden)s.walls.push({x:s.p.x-40,y:s.p.y-65,w:80,h:20,k:'cargo'})
 tap(s);tick(s,30)
 assert(!box.gone)
}
{
 const s=arena(),normal=arena()
 for(const key of ['speed','rate','damage','range','shield'])get(s,key)
 assert.equal(Object.keys(s.buffs).length,5)
 const start=s.p.y
 for(const g of [s,normal]){
   g.move(0,-1);tick(g,10);g.move(0,0)
   g.enemies.push({type:0,id:0,x:g.p.x,y:g.p.y-100,training:true,hp:400,max:400,group:-1,r:14,
     angle:0,phase:0,wait:0,state:'patrol',freeze:0,flash:0})
   tap(g)
 }
 assert(Math.abs((start-s.p.y)/(start-normal.p.y)-1.25)<1e-6)
 assert.equal(s.shots[0].len,normal.shots[0].len*1.3)
 assert.equal(s.cd[0],normal.cd[0]/1.3)
 tick(s,15);tick(normal,15)
 assert.equal(s.damageDealt,Math.round(normal.damageDealt*1.25))
 function hit(){s.darts.push({x:s.p.x,y:s.p.y,r:5,life:1,a:0});tick(s)}
 hit();assert.equal(s.hits,0);assert(!s.buffs.shield)
 tick(s,37);hit();assert.equal(s.hits,1)
 assert(s.buffs.speed)
}
{
 const s=start()
 s.begin()
 Object.assign(s.p,s.sea.at(190))
 tap(s);assert(s.reloadGun());s.choose(1)
 s.buffs.range=6;s.buffs.shield=11
 tap(s);tick(s,2)
 s.items.push({kind:'buff',key:'damage',x:s.p.x+52,y:s.p.y-30,age:.25})
 s.air=.001;tick(s)
 const snap=capture(s)
 assert(snap&&valid(s,snap));assert(snap.run.stowedReload[0]>0)
 assert(snap.run.shots.some(b=>b.len>500))
 const next=start()
 assert(restore(next,snap));assert.deepEqual(next.buffs,s.buffs)
 assert.deepEqual(next.stowedReload,s.stowedReload)
 assert(next.items.some(a=>a.kind==='buff'&&a.key==='damage'))
 const token=snap.loot.find(a=>a.kind==='buff')
 token.key='unknown';assert(!valid(s,snap));token.key='damage'
 snap.run.buffs.range=80;assert(!valid(s,snap))
}
console.log('PASS 七种武器开箱、六种奖励、射程与伤害、护盾、暂停与刷新、隔墙遮挡和救援恢复')
