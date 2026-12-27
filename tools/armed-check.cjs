'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const arsenal=require('../minigame/arsenal')
assert.equal(arsenal.salvage[0],0)
for(const guns of [[0,1,2,3],[0,4,5,6],[0,6,3,4]]){
  const s={guns,ammo:[4,0,0,0],capacity:[12,10,10,10],owned:[true,false,false,false]}
  assert.equal(arsenal.grantAmmo(s,0,12),0)
  assert.equal(s.ammo[0],4)
  assert.deepEqual(guns.map((_,k)=>arsenal.canSupply(s,k)),[false,true,true,true])
  assert(!arsenal.canSupply({guns:[0,0,2,3]},1))
}
const tick=(s,n)=>{while(n-->0)s.tick(1/60)}
function scene(k,intros=14){
  const storage={'harbor-v1-open':4,'harbor-v1-last':1,'harbor-v1-guide':'off','harbor-v1-intros':intros}
  const s=create({read:key=>storage[key],write:(key,v)=>storage[key]=v})
  const e=s.enemies.find(e=>e.type===0)
  const pos=s.sea.at(330)
  Object.assign(e,{x:pos.x,y:pos.y,ox:pos.x,oy:pos.y,gun:k,group:-1})
  s.enemies=[e];s.items=[];s.walls=[]
  s.begin();Object.assign(s.p,s.sea.at(185))
  return {s,e}
}
const world=scene(0).s
for(let i=0;i<5;i++){
  world.reset(i)
  const armed=world.enemies.filter(a=>a.gun!=null)
  assert.deepEqual([...new Set(armed.map(e=>e.gun))].sort(),i===0?[]:i===1?[0,1]:[0,1,2,3])
  for(const e of armed)if(e.gun===1||e.gun===3)assert(world.sea.locate(e).edge.r>=96)
}
for(let k=0;k<4;k++){
  for(const guard of [false,true]){
    const {s,e}=scene(k)
    e.reinforcement=guard
    const angle=Math.atan2(s.p.y-e.y,s.p.x-e.x)
    tick(s,1);assert.equal(s.darts.length,1);assert.equal(e.fireFlash,.08)
    const first=s.darts[0],origin=first.range
    assert.equal(first.muzzleRange,origin-e.r-16)
    assert.equal(first.r,[4,4,5,7][k]);assert.equal(first.v,[170,195,230,155][k])
    const wait=e.wait
    s.pause();tick(s,40);assert.equal(e.wait,wait);assert.equal(e.fireFlash,.08);s.resume()
    const shots=[],seen=new Set(),rest=[96,126,147,168][k]+(guard?60:0)
    const next=rest+(k===1?24:0)
    s.move(1,0)
    for(let i=0;i<next;i++){
      if(i===43)s.move(0,0)
      if(i)tick(s,1)
      if(s.darts.includes(first)){
        const distance=first.v*i/60
        assert(Math.abs(first.muzzleRange-first.range-(distance-e.r-16))<1e-6)
        assert(Math.abs(Math.hypot(first.x-e.ox,first.y-e.oy)-distance)<1e-6)
      }
      for(const u of s.darts)if(!seen.has(u)){
        seen.add(u);shots.push(i)
        assert.equal(u.a,angle);assert.equal(u.gun,k);assert.equal(e.fireFlash,.08)
        assert.equal(u.damage,(guard?[5,3,8,6]:[7,5,12,9])[k])
      }
    }
    assert.deepEqual(shots,k===1?[0,12,24]:[0])
    assert.equal(s.hits,0);assert.equal(e.fireFlash,0)
    tick(s,1);assert.equal(s.darts.length,1)
    assert.equal(s.darts[0].a,Math.atan2(s.p.y-e.y,s.p.x-e.x))
    assert.notEqual(s.darts[0].a,angle)
  }
  const stand=scene(k).s
  tick(stand,140)
  assert.equal(stand.hits,1)
  assert(Math.abs(stand.air-(100-stand.route.drain*140/60-[7,5,12,9][k]))<.001)
  const covered=scene(k).s
  covered.walls.push({x:covered.p.x-35,y:covered.p.y-84,w:70,h:30,k:'cargo'})
  tick(covered,165);assert.equal(covered.hits,0);assert(!covered.darts.length)
  const {s:loot,e:target}=scene(k,0)
  loot.air=65;loot.aim(0,-1,40);tick(loot,54);loot.off()
  assert(target.hp<=0)
  const gun=loot.items.find(a=>a.dropped)
  assert(loot.items.some(a=>a.kind==='bubble'))
  if(k===0){assert(!gun);assert.equal(loot.salvaged,0);continue}
  assert.equal(gun.gun,k)
  const before=loot.ammo[k]
  Object.assign(loot.p,{x:gun.x,y:gun.y});tick(loot,30)
  assert.equal(loot.salvaged,1);assert(loot.owned[k]);assert.equal(loot.weapon,0)
  assert.equal(loot.ammo[k],Math.min(loot.capacity[k],before+gun.amount))
  if(k){assert.equal(loot.mode,'weapon');loot.understood()}
  assert.equal(loot.bubbles,1)
  const count=loot.ammo[k]
  tick(loot,25);assert.equal(loot.ammo[k],count);assert.equal(loot.salvaged,1)
}
{
  const {s,e}=scene(1)
  tick(s,1);assert.equal(s.darts.length,1)
  s.walls.push({x:s.p.x-35,y:s.p.y-84,w:70,h:30,k:'cargo'})
  tick(s,12);assert.equal(e.rounds,0);assert.equal(s.darts.length,1)
  tick(s,40);assert.equal(s.hits,0);assert.equal(s.darts.length,0)
}
console.log('PASS 4 gun types, encounter placement, instant fire, reinforcements, flash, fixed burst aim, cooldown, hit, sidestep, cover, loot, ammo and first pickup')
