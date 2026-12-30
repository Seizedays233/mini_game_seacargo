'use strict'
// 隔离编辑器草稿和当前运行时配置，测试过程不写入正式游戏或本地存档。
const assert=require('node:assert/strict'),path=require('node:path')
const main=path.resolve(__dirname,'../minigame')+path.sep
function load(stats={}){
 for(const file of Object.keys(require.cache))if(file.startsWith(main))delete require.cache[file]
 const data=require.resolve('../minigame/studio-data')
 require(data)
 require.cache[data].exports={stats}
 const cfg=require('../minigame/studio-stats')
 const create=require('../minigame/core')
 const local={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':127,'harbor-v1-arsenalBits':7}
 const s=create({read:k=>local[k],write:(k,v)=>local[k]=v})
 return {cfg,s}
}
const tick=(s,n=1)=>{while(n-->0)s.tick(1/60)}
const {cfg:base}=load()
assert(!base.fields.some(f=>f.key==='weapon.0.salvage'))
assert.equal(load({'weapon.0.salvage':12}).cfg.weapons[0].salvage,0)
assert.equal(new Set(base.fields.map(f=>f.key)).size,base.fields.length)
for(const attr of ['value','min','max']){
 const stats=Object.fromEntries(base.fields.map(f=>[f.key,f[attr]]))
 assert(base.validate(stats))
 const {project}=require('./studio/project.cjs')
 const view=project({stats})
 assert.deepEqual(view.validateMaps(),[])
 for(const row of new Map(base.fields.filter(f=>['enemy','weapon'].includes(f.icon)).map(f=>[f.icon+f.typeId,f])).values()){
   const map=view.inspect(row.level)
   assert(map.objects.some(o=>o.kind==='enemy'&&(row.icon==='enemy'?o.type===row.typeId&&o.gun<0:map.guns[o.gun]===row.typeId)),row.entity+' 的推荐试玩关卡缺少此单位')
 }
}
for(const bad of [null,[],{'unknown.x':1},{'weapon.1.rate':'10'},{'enemy.3.hp':NaN},{'weapon.1.damage':0},{'weapon.4.pellets':4},{'boss.9.spawn2':11}])assert.throws(()=>base.validate(bad))
const patch={
 'weapon.0.ammo':7,'weapon.0.damage':20,'weapon.0.reload':1.8,'weapon.0.rate':4,
 'weapon.2.damage':11,'weapon.0.speed':400,'weapon.0.range':220,'weapon.3.blast':100,'weapon.4.pellets':11,
 'weapon.5.chargeTime':2.4,'weapon.6.back':73,'enemy.5.hp':88,'enemy.5.radius':13,
 'enemy.5.oxygen':12,'guard.4.damage':4,'guard.4.pellets':7,'gear.scatter.step':10,
 'gear.armor.step':-6,'boss.7.hp':1234,'boss.7.spawn1':9,'plugin.last.boost':40,'cost.level1':15
}
const {cfg,s}=load(patch)
const {entries}=require('../minigame/enemy-file')
assert(!entries[1].tip.join('').includes('一发'))
assert(!entries[6].tip.join('').includes('两发'))
s.reset(5);s.begin()
const e=s.enemies.find(o=>o.gun===4&&!o.inCut)
const {x,y}=s.sea.at(450)
Object.assign(e,{x,y,ox:x,oy:y})
s.enemies=[e]
Object.assign(s.p,s.sea.at(315))
s.aim(e.x-s.p.x,e.y-s.p.y,40);s.off()
// 玩家、敌军、掉落和复活都读同一张配置表，敌军弹道单独调节。
assert.equal(s.capacity[0],7)
assert.equal(s.ammo[0],6)
assert.equal(s.cadence[0],.25)
assert.equal(s.shots[0].v,400)
assert.equal(s.shots[0].len,220)
assert.equal(e.hp,88)
assert.equal(e.r,13)
assert.equal(require('../minigame/oxygen').reward(e),13)
tick(s)
assert.equal(s.darts.length,7)
assert(s.darts.every(b=>b.damage===4))
tick(s,30)
assert.equal(e.hp,68)
assert(s.reloadGun())
assert.equal(s.reload,1.8)
const rescue=require('../minigame/rescue-snapshot')
assert(rescue.valid(s,rescue.capture({...s,mode:'lost'})))
assert.equal(require('../minigame/sonic').sonic.radius,100)
assert.equal(require('../minigame/arsenal').chargeTime,2.4)
assert.equal(cfg.weapons[6].back,73)
assert(s.owned[1]);assert.equal(s.ammo[1],s.capacity[1]);s.choose(1);assert.equal(s.stowedReload[0],1.8)
s.aim(e.x-s.p.x,e.y-s.p.y,40);s.off()
tick(s)
assert.equal(s.effects.filter(f=>f.type==='pellet').length,11)
// 改装和挑战结算共享等级上限，挑战仍要求无改装。
const shop=require('../minigame/workshop')
const clear=require('../minigame/clear-record')
const plan=require('../minigame/archive').workshop({levels:Array(16).fill(5),mods:[]})
const gear=shop.gear(plan)
assert.equal(gear.scatter,1.50)
assert.equal(gear.armor,.7)
assert.equal(shop.cost([1]),15)
assert(clear.validGear(gear,false))
assert(!clear.validGear(gear,true))
const impact=require('../minigame/impact').createImpact({air:1,gear:{...gear,mods:['last']}},()=>{},()=>{})
assert.equal(impact.power({},100,false,4),210)
const run={v:4,rules:'trench-trophy-v4',stage:8,mode:'challenge',gear:shop.gear(),preview:false,revives:0,retries:0,untrackedShots:0,bossDamage:1234}
assert(clear.challengeEligible(run))
assert(!clear.challengeEligible({...run,bossDamage:2800}))
// 非整百血量也应正常进入第二阶段，结算不会出现小数。
s.reset(7)
const encounter=require('../minigame/boss')(s,{sound(){},effect(){},music(){},controlsOff(){},recordBoss(){}})
encounter.enter(true)
assert.equal(s.boss.max,1234)
s.boss.spawn=0;encounter.step(1/60)
assert.equal(s.boss.spawn,9)
encounter.hit(5000)
assert.equal(s.boss.hp,Math.round(1234*.4))
assert.equal(s.boss.phase,2)
assert.deepEqual(load().cfg.weapons,base.weapons)
console.log('studio-stats ok · '+cfg.fields.length+' 项')
