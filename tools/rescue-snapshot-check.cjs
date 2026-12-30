'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
const start=(level,extra={})=>{
 const store={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14,...extra}
 return create({read:k=>store[k],write:(k,v)=>store[k]=v,random:()=>level===4?.1:.875})
}
function run(s,n=1){while(n-->0)s.tick(1/60)}
function lose(s){s.air=.001;run(s);assert.equal(s.mode,'lost')}
function old(s){
 const snap=JSON.parse(JSON.stringify(capture(s)))
 assert(valid(s,snap));assert(JSON.stringify(snap).length<128*1024)
 return snap
}
const rivets={x:5,y:200,kind:'gun',gun:0,amount:12,dropped:true,age:1}
// 旧版既没有装备字段，也使用过十倍改数值之前的血量。保留原快照做无副作用比对。
function legacySnapshot(snap,v){
 const a=JSON.parse(JSON.stringify(snap))
 a.v=v
 delete a.gear;delete a.reserveUsed
 if(v===1)delete a.barrels
 for(const e of [...a.run.enemies,...a.outside,a.boss]){
   if(!e)continue
   e.max/=10;e.hp/=10
   if(e.trailHp!=null)e.trailHp/=10
   delete e.powerFraction
 }
 if(v===1)delete a.metrics
 else{a.metrics.damageDealt/=10;a.metrics.bossDamage/=10}
 return a
}
function revive(g){
 assert.equal(g.mode,'lost');assert.equal(g.air,0);assert(!g.adBusy)
 const left=g.revives
 g.revive();run(g,185);g.closeDemo()
 assert.equal(g.mode,'play');assert.equal(g.air,100);assert.equal(g.revives,left+1)
}
for(let level=0;level<5;level++){
 const s=start(level)
 assert.equal(capture(s),null)
 s.begin()
 if(level===3)run(s,174)
 // 模拟已关阀门、已破网和已访问的侧舱。
 s.walls.find(w=>w.k==='net').gone=true;s.nets=1
 if(s.pumps.length)s.pumps[0].rest=5
 if(s.sea)for(const a of s.sea.branches){a.visited=true;if(a.reserve)a.reserve.hidden=false}
 s.enemies.pop()
 const item=s.relics[0]
 Object.assign(s.p,{x:item.x,y:item.y});run(s)
 assert.equal(s.cacheMask,1)
 s.aim(1,0,48);s.off()
 s.items.push({x:s.p.x+130,y:s.p.y,kind:'bubble',age:0})
 s.items.push({x:s.p.x-140,y:s.p.y,kind:'gun',gun:1,amount:42,dropped:true,age:1})
 if(level>=2){
   assert(s.barrels.length>=3)
   s.barrels[0].gone=true
   Object.assign(s.barrels[1],{fuse:.19,owner:'player'})
   Object.assign(s.barrels[2],{fuse:.12,owner:'enemy'})
 }else assert.equal(s.barrels.length,0)
 lose(s)
 s.items.push({...rivets})
 const snap=old(s),g=start(0,{'port-sound':'off','harbor-v1-best0':9,'harbor-v1-album1':2})
 assert(!snap.loot.some(o=>o.gun===0))
 snap.loot.push({...rivets}) // 旧存档保留有效物品，直接忽略铆钉枪弹药。
 assert(restore(g,snap));assert.equal(g.sound,false);assert.equal(g.bests[0],9)
 assert.equal(g.album[1],2)
 assert.equal(g.level,level);assert.equal(g.cacheMask,1);assert(g.relics[0].gone)
 assert(g.items.includes(g.relics[0]))
 if(level===1)assert(g.relics[1].gone)
 assert.equal(g.items.filter(a=>a.dropped||a.kind==='bubble').length,2)
 assert.equal(g.enemies.length,s.enemies.length);assert.deepEqual(g.ammo,s.ammo)
 assert.equal(g.elapsed,s.elapsed);assert.equal(g.p.x,s.p.x);assert.equal(g.p.y,s.p.y)
 assert.equal(g.shots.length,s.shots.length);assert.equal(g.nets,1)
 assert(g.walls.find(w=>w.k==='net').gone)
 assert.deepEqual(g.pumps.map(x=>x.rest),s.pumps.map(x=>x.rest))
 // 旧档的未领取槽位补满，已领取武器保留它原来的剩余弹量和换弹进度。
 const partial=old(s),converted=start(0)
 Object.assign(partial.run,{owned:[true,true,false,false],ammo:[8,7,0,0],weapon:1,reload:.3,reloadSpan:.9})
 assert(restore(converted,partial));assert(converted.owned.every(Boolean))
 assert.deepEqual(converted.ammo,[8,7,...converted.capacity.slice(2)])
 assert.equal(converted.weapon,1);assert.equal(converted.reload,.3)
 assert.deepEqual(partial.run.owned,[true,true,false,false])
 const legacy=legacySnapshot(snap,1)
 assert.equal(valid(g,legacy),level<2)
 if(level<2){
   const previous=start(0)
   assert(!valid(previous,{...legacy,gear:snap.gear}))
   assert(!valid(previous,{...legacy,reserveUsed:true}))
   assert(restore(previous,legacy))
   assert.deepEqual(previous.enemies.map(e=>e.hp),s.enemies.map(e=>e.hp))
   assert.equal(previous.gear.damage,1);assert.equal(previous.reserveUsed,false)
 }
 if(level>=2){
   assert(g.barrels[0].gone)
   assert.equal(g.barrels.length,s.barrels.length)
   for(const i of [1,2]){
     assert.equal(g.barrels[i].owner,s.barrels[i].owner)
     assert.equal(g.barrels[i].fuse,s.barrels[i].fuse)
     assert(g.barrels[i].fuse>0)
   }
 }
 assert(!g.dock.aboard)
 if(g.sea){
   for(const a of g.sea.branches){assert(a.visited);if(a.reserve)assert(g.items.includes(a.reserve)&&!a.reserve.hidden)}
   for(const a of [...g.items,...g.walls])if(a.axis)assert(g.sea.edges.includes(a.axis))
 }
 revive(g);run(g,3);assert(g.air<100)
 if(level>=2){
   assert(g.barrels[0].gone)
   assert(g.barrels[1].fuse<s.barrels[1].fuse)
   run(g,20)
   assert(g.barrels[1].gone&&g.barrels[2].gone)
 }
 if(!level){
   lose(g);const next=start(0)
   assert(restore(next,old(g)));assert.equal(next.revives,1)
   revive(next);lose(next);assert.equal(capture(next),null)
 }
}
for(const level of [2,4]){
 const s=start(level),b=s.boss
 s.begin();Object.assign(s.p,{x:b.cx,y:b.cy-b.dir*150});run(s)
 assert(b.active)
 for(let i=0;i<300&&!(b.bolts.length&&b.serial);i++)run(s)
 assert.equal(b.state,'fight');assert(b.bolts.length);assert(s.enemies.length)
 b.hp-=270;b.trailHp=b.hp+20
 s.damageDealt=310;s.bossDamage=270
 s.barrels[0].gone=true
 const foes=b.route.enemies.length
 lose(s)
 s.items.push({...rivets})
 const snapshot=old(s),g=start(0)
 assert(!snapshot.inside.some(o=>o.gun===0))
 snapshot.inside.push({...rivets})
 const previous=start(0),legacy=legacySnapshot(snapshot,2),unchanged=JSON.stringify(legacy)
 assert.equal(legacy.boss.max,level===2?250:330)
 assert(!restore(previous,{...legacy,gear:{}}))
 assert(!restore(previous,{...legacy,reserveUsed:false}))
 assert.equal(previous.level,0)
 assert(restore(previous,legacy))
 assert.equal(JSON.stringify(legacy),unchanged)
 assert.equal(previous.boss.max,b.max);assert.equal(previous.boss.hp,b.hp)
 assert.equal(previous.boss.trailHp,b.trailHp)
 assert.equal(previous.damageDealt,310);assert.equal(previous.bossDamage,270)
 assert.deepEqual(previous.enemies.map(e=>e.hp),s.enemies.map(e=>e.hp))
 assert.deepEqual(previous.boss.route.enemies.map(e=>e.hp),b.route.enemies.map(e=>e.hp))
 assert(restore(g,snapshot))
 assert(!g.items.some(o=>o.kind==='gun'&&o.gun===0))
 assert(g.boss.active);assert.equal(g.boss.hp,b.hp)
 assert.equal(g.boss.phase,b.phase);assert.equal(g.boss.time,b.time)
 assert.deepEqual(g.boss.bolts,b.bolts)
 assert.equal(g.boss.route.enemies.length,foes)
 assert(g.boss.route.items.includes(g.relics[0]))
 assert.equal(g.enemies.length,s.enemies.length)
 assert.deepEqual(g.ammo,s.ammo)
 revive(g);run(g,30);assert(g.boss.time>b.time)
 // 退场后重新切回同一条水道，固定物品仍指向原有的收藏及支路。
 g.boss.state='dying';g.boss.span=1;g.boss.progress=.99;g.boss.hp=0
 run(g);assert.equal(g.boss.state,'dead')
 assert(g.barrels[0].gone)
 assert(g.items.includes(g.relics[0]));assert.equal(g.enemies.length,foes)
}
{
 const s=start(4);s.begin();Object.assign(s.p,s.sea.at(254));lose(s)
 const g=start(0)
 for(const change of [a=>a.v++,a=>a.level=8,a=>a.revives=2,a=>a.run.ammo[0]=200,
   a=>delete a.barrels,a=>a.barrels.pop(),a=>a.barrels[0].x++,a=>a.barrels[0].gone='false',
   a=>a.barrels[0].fuse=-1,a=>a.barrels[0].fuse=.33,a=>a.barrels[0].owner='bad',
   a=>a.barrels[0].fuse=.18,a=>a.barrels[0].owner='enemy',
   a=>Object.assign(a.barrels[0],{gone:true,fuse:.17}),
   a=>a.player.x=NaN,a=>a.player.x=-40000,a=>a.run.enemies[0].hp=a.run.enemies[0].max+1,
   a=>a.run.enemies[0].powerFraction=-.6,a=>a.boss.powerFraction=.6,a=>a.boss.powerFraction='0.1',
   a=>a.run.enemies[0].rifleFraction=-.6,a=>a.boss.pierceFraction=.6,a=>a.boss.sonicFraction='0',
   a=>a.gear.damage=1.2,a=>a.gear.armor=.89,a=>delete a.gear.speed,a=>a.gear.mods=['last','last'],a=>a.reserveUsed='false',a=>a.challenge=true,
   a=>a.circular=a,a=>a.walls=[],a=>a.boss.hp=-1,a=>a.run.cacheMask=256]){
   const snap=old(s);change(snap)
   assert(!valid(g,snap));assert(!restore(g,snap));assert.equal(g.mode,'ready')
   assert.equal(g.level,0)
 }
 assert(!restore(start(0,{'harbor-v1-open':1}),old(s)))
}
{
 const workshop=require('../minigame/workshop')
 const s=start(2,{'harbor-v1-stamps0':1,'harbor-v1-pluginBits':1})
 assert.equal(workshop.change(s,'up',0),'')
 assert.equal(workshop.change(s,'mod',0),'')
 s.reset(2);s.begin();Object.assign(s.p,s.sea.at(290))
 s.air=10;run(s);assert(s.reserveUsed)
 s.enemies[0].powerFraction=.3;s.boss.powerFraction=-.5000000001
 s.enemies[0].rifleFraction=-.32;s.boss.pierceFraction=.37;s.boss.sonicFraction=.1
 lose(s)
 const g=start(0)
 const snap=old(s)
 assert(restore(g,snap))
 assert.equal(g.gear.damage,1.03);assert.deepEqual(g.gear.mods,['reserve'])
 assert.equal(g.gear.rifle,1);assert.equal(g.gear.pierce,1);assert.equal(g.gear.sonic,1)
 assert(Object.isFrozen(g.gear)&&Object.isFrozen(g.gear.mods))
 assert.equal(g.enemies[0].powerFraction,.3)
 assert.equal(g.boss.powerFraction,-.5000000001)
 assert.equal(g.enemies[0].rifleFraction,-.32);assert.equal(g.boss.pierceFraction,.37);assert.equal(g.boss.sonicFraction,.1)
 const legacy={...snap,v:3,gear:{...snap.gear}}
 for(const k of ['rifle','pierce','sonic','speed','armor','scatter','charged','disc'])delete legacy.gear[k]
 delete legacy.guns;delete legacy.charge
 const prior=JSON.stringify(legacy),restored=start(0)
 assert.equal(valid(restored,{...legacy,v:snap.v}),false)
 assert.equal(valid(restored,{...snap,v:3}),false)
 assert(restore(restored,legacy))
 assert.deepEqual(restored.gear,{...legacy.gear,rifle:1.03,pierce:1.03,sonic:1.03,speed:1,armor:1,scatter:1,charged:1,disc:1})
 assert.equal(JSON.stringify(legacy),prior);assert(restored.reserveUsed)
 assert.equal(restored.boss.hp,s.boss.hp,'旧改装快照不应重复放大血量')
 assert(g.reserveUsed);revive(g);lose(g)
 g.stamps[2]=1;g.reset(2,false,true);assert(g.challenge)
 g.begin();Object.assign(g.p,g.sea.at(290));lose(g)
 assert.equal(capture(g),null)
 g.revive();assert(!g.adBusy);assert.equal(g.mode,'lost')
}
console.log('PASS cold rescue snapshots, v1/v2 health migration, frozen gear, all five routes, barrel fuses, both bosses, challenge and invalid records')
