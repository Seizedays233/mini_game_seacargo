'use strict'
// 纯内存。配装不包含本局资源，也不能写回航程、改装和奖励。
const assert=require('node:assert/strict')
const dive=require('../minigame/core'),shop=require('../minigame/workshop')
const {base,capture,suggest,create,encode,decode,limit,maxName}=require('../minigame/range-saves')
const {linkStart,gated,far,farPerk}=require('../minigame/rogue-catalog')
const disk=new Map(),env={read:k=>disk.get(k),write:(k,v)=>disk.set(k,v)}
const roundTrip=data=>{
 const code=encode(data)
 assert(code.startsWith('SH1-')&&code.length<=61)
 assert.deepEqual(decode(code),data)
 assert.deepEqual(decode(' '+code.slice(0,12)+'\n'+code.slice(12)),data)
 for(let i=0;i<code.length;i++){
   const typo=code.slice(0,i)+(code[i]==='0'?'1':'0')+code.slice(i+1)
   assert.equal(decode(typo),null)
 }
 return code
}
const fallback=base()
roundTrip(fallback)
assert.deepEqual(fallback.slots,[0,1,2,3])
const power={...base(),slots:[0,1,4,6],level:9,weapon:1,mods:['last','reserve'],levels:shop.parts.map((p,i)=>i%6)}
power.levels[8]=power.levels[13]=3
const rare=[0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7,0,1]
power.guns[1]={stars:9,evos:[2,2,gated],perks:[...rare]}
power.guns[4]={stars:9,evos:[0,gated,linkStart+1],perks:[...rare]}
power.guns[6]={stars:3,evos:[gated],perks:[farPerk,1,4,3,0,2]}
const code=roundTrip(power)
assert.equal(code.length,56)
for(let level=0;level<18;level++)roundTrip({...power,level})
const fully=decode(code)
fully.guns[0]={stars:3,evos:[0],perks:rare.slice(0,6)}
assert.equal(encode(fully),'','第一、二章仍不能使用 24 星配装')
fully.level=17
assert.equal(roundTrip(fully).length,61)
assert(suggest(power).includes('热得烫手'))
assert.equal(suggest({...power,weapon:2}),'碎浪霰弹枪·开花弹')
assert.equal(suggest({...power,weapon:3}),'回潮环刃·顺路再送')
for(const value of [null,undefined,'',{},code+'!',code.slice(0,-1),'SH1-'+'A'.repeat(1000)])assert.equal(decode(value),null)
for(const bad of [
 {...power,v:2},{...power,level:18},{...power,weapon:4},{...power,slots:[0,1,6,1]},
 {...power,levels:Array(16).fill(6)},{...power,mods:['last','last']},{...power,mods:['bad']}
])assert.equal(encode(bad),'')
for(const mutate of [
 g=>g[6].perks.shift(),g=>g[4].evos[2]=linkStart+6,g=>g[1].evos[0]=gated,
 g=>g[0]={stars:1,perks:[0],evos:[]},g=>g[2]={stars:1,perks:[0],evos:[]},g=>g[1].perks.push(3)
]){
 const bad=decode(code);mutate(bad.guns);assert.equal(encode(bad),'')
}
// 现役联动、衍生与旧档固定升级顺序都要保留。
const s=dive({...env,rogueStart:{level:9,mode:'stage',seed:101011},random:()=>.4})
s.begin();s.tick(1/60)
assert.equal(s.mode,'rogue')
assert(s.rogueInput(-2));s.pause()
assert.equal(s.mode,'pause')
const points=capture(s)
assert.equal(points.guns.reduce((sum,g)=>sum+g.stars,0),16)
roundTrip(points)
const baseline={...s,rogue:null,gear:shop.gear()}
roundTrip(capture({...baseline,challenge:true}))
roundTrip(capture({...baseline,previewRun:true}))
const load={...s,guns:power.slots.slice(),weapon:power.weapon,level:power.level,gear:shop.gear(power),
 rogue:{guns:decode(code).guns,weaponLevels:shop.groups[0].slots.map(i=>power.levels[i])}}
for(const mode of ['pause','lost','win']){
 const snap=capture({...load,mode,air:0,ammo:[0,0,0,0],reload:.6,stowedReload:[.3,0,0,0],buffs:{speed:5}})
 assert.deepEqual(snap,power)
 assert.deepEqual(shop.gear(snap),load.gear)
 snap.guns[4].evos.pop();snap.slots[1]=3;snap.mods.length=0
 assert.deepEqual(capture(load),power)
}
delete load.rogue.guns[6].perks;load.rogue.guns[6].evos=[far]
assert.deepEqual(capture(load).guns[6].perks,[0,1,2])
roundTrip(capture(load))
const alt=base()
alt.guns[0]={stars:6,perks:[1,0,2,2,0,1],evos:[4,5]}
roundTrip(alt)
// 本机按账号分区，删除与改名不会污染传入对象、工作台、关卡或另一个账号。
disk.clear()
const bank=create(s,env)
s.account.user='A'
const saved=bank.save(power)
assert(saved.ok&&saved.name===suggest(power))
assert.equal(bank.save({...power,level:7,weapon:2}).id,saved.id)
assert.equal(bank.list().length,1)
assert.equal(bank.rename(saved.id,'   ').ok,false)
assert.equal(bank.rename(saved.id,'🐟'.repeat(13)).name,'🐟'.repeat(maxName))
assert.equal(bank.rename(saved.id,'海沟清场大师').ok,true)
bank.list()[0].snapshot.mods.length=0
assert.deepEqual(create(s,env).list()[0],{id:saved.id,name:'海沟清场大师',snapshot:power})
s.account.user='B'
assert.deepEqual(bank.list(),[])
assert(bank.save(fallback,'基础枪械').ok)
assert.equal(create(s,{...env,previewRun:true}).list().length,0)
s.account.user='A'
assert(bank.remove(saved.id).ok)
assert.equal(bank.remove(saved.id).ok,false)
assert.equal(bank.list().length,0)
for(let i=0;i<limit;i++){
 const data=base();data.levels[0]=i%6;data.levels[2]=Math.floor(i/6)
 assert(bank.save(data).ok)
}
assert.equal(bank.list().length,limit)
assert(bank.save(fallback).duplicate)
assert.equal(bank.save(power).ok,false)
assert([...disk.keys()].every(k=>k.startsWith('harbor-account-range-v1-')))
const blocked=create({account:{get:()=>'',put:()=>false}})
assert.equal(blocked.save(power).ok,false)
const broken=create({account:{get:()=>'{',put:()=>assert.fail()}})
assert.deepEqual(broken.list(),[])
assert.equal(broken.save(power).ok,false)
console.log('PASS 航程、挑战、预览、改装、联动衍生、旧路线、分享码、去重、账号隔离、容量和故障存储')
