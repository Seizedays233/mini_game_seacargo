'use strict'
// node tools/oxygen-check.cjs。通过穿甲枪击杀，核对泡泡大小、实际氧气增量与复活存档。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const oxygen=require('../minigame/oxygen')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
function dive(sound){
  const save={'harbor-v1-open':4,'harbor-v1-last':2,'harbor-v1-guide':'off','harbor-v1-intros':14}
  const g=create({read:k=>save[k],write:(k,v)=>save[k]=v,sound})
  g.begin();Object.assign(g.p,g.sea.at(240))
  return g
}
function tick(g,n=1){while(n-->0)g.tick(1/60)}
// 不依赖耗氧的整数跳变。刚过线、连续三响、暂停、回氧、静音、紧急频率分别检查。
{
  let count=0
  const g=dive(k=>{if(k==='low')count++})
  g.enemies=[];g.items=[];g.barrels=[];g.gear={...g.gear,drain:0,mods:[]}
  g.air=10;tick(g,40);assert.equal(count,0)
  g.air=9.9;tick(g);assert.equal(count,1)
  g.pause();tick(g,120);assert.equal(count,1);g.resume()
  tick(g,22);assert.equal(count,3)
  tick(g,50);assert.equal(count,3)
  tick(g,16);assert.equal(count,4)
  g.items.push({kind:'tank',x:g.p.x,y:g.p.y})
  tick(g,90);assert.equal(g.air,100);assert.equal(count,4)
  g.toggle('sound');g.air=4;tick(g,80);assert.equal(count,4)
  g.toggle('sound');tick(g,60);assert.equal(count,8)
  g.air=0;tick(g,70);assert.equal(count,8)
}
function shoot(type,gun,reinforcement=false){
  const g=dive(),[,hp,r]=g.units[type],{x,y}=g.sea.at(385)
  g.items=[];g.barrels=[]
  g.enemies=[{id:0,type,x,y,ox:x,oy:y,group:-1,gun,reinforcement,r,hp,max:hp,
    angle:Math.PI,state:'rest',phase:0,wait:3,flash:0,freeze:0}]
  g.owned[2]=true;g.ammo[2]=4;g.choose(2)
  g.aim(1,0,40);g.off();tick(g,40)
  assert.equal(g.kills,1)
  assert.equal(g.items.filter(a=>a.kind==='bubble').length,1)
  assert.equal(g.items.some(a=>a.dropped),gun>0)
  return g
}
function collect(g,expected){
  const b=g.items.find(a=>a.kind==='bubble')
  assert.equal(oxygen.amount(b),expected)
  g.air=50;Object.assign(g.p,{x:b.x,y:b.y});tick(g)
  assert.equal(g.bubbles,1)
  assert.equal(g.bonus,expected)
  assert(Math.abs(g.air-(50-g.route.drain/60+expected))<1e-6)
  assert(g.effects.some(f=>f.text==='气泡 +'+expected+'%'))
  tick(g,30);assert.equal(g.bubbles,1)
}
let size=0
for(const [type,value] of [[0,3],[3,4],[2,5],[1,6],[4,7]]){
  collect(shoot(type),value)
  assert(oxygen.scale(value)>size)
  size=oxygen.scale(value)
}
for(const k of [0,1,2,3])collect(shoot(1,k),7)
for(const [type,gun,value] of [[0,null,12],[0,0,13],[3,null,13],[3,1,14]]){
  collect(shoot(type,gun,true),value)
  assert(oxygen.scale(value)>size)
}
{
  const g=shoot(4),bubble=g.items[0]
  g.air=99;Object.assign(g.p,{x:bubble.x,y:bubble.y});tick(g)
  assert.equal(g.air,100)
  assert(g.bonus>1&&g.bonus<1.1)
  assert(g.effects.some(f=>f.text==='气泡 · 满氧'))
}
// 老气泡按基础值补氧，新气泡跨复活保留数值。篡改为超额或负数时不可恢复。
{
  const g=dive()
  g.items.push({x:g.p.x+150,y:g.p.y,age:1,kind:'bubble',amount:6})
  g.air=.001;tick(g)
  const snap=capture(g),other=dive()
  assert(restore(other,snap));assert.equal(oxygen.amount(other.items.at(-1)),6)
  for(const n of [-1,0,2,3.5,12,100,null,'5']){
    snap.loot[0].amount=n;assert(!valid(g,snap))
  }
  delete snap.loot[0].amount
  assert(restore(other,snap));assert.equal(oxygen.amount(other.items.at(-1)),3)
}
console.log('PASS oxygen drops, increasing bubble sizes, armed and guard bonuses, cap and rescue')
