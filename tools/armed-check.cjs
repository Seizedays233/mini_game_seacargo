'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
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
  const {s,e}=scene(k)
  tick(s,1);assert.equal(e.state,'wind');assert(e.charge>=.7)
  const angle=e.angle
  s.pause();tick(s,40);assert.equal(e.wait,e.charge);s.resume()
  s.move(1,0);tick(s,43);s.move(0,0)
  const rounds=new Set()
  for(let i=0;i<122;i++){
    tick(s,1)
    for(const u of s.darts){
      assert.equal(u.a,angle);assert.equal(u.gun,k);rounds.add(u)
    }
  }
  assert.equal(rounds.size,k===1?3:1);assert.equal(s.hits,0)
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
  assert.equal(gun.gun,k);assert(loot.items.some(a=>a.kind==='bubble'))
  const before=loot.ammo[k]
  Object.assign(loot.p,{x:gun.x,y:gun.y});tick(loot,30)
  assert.equal(loot.salvaged,1);assert(loot.owned[k]);assert.equal(loot.weapon,0)
  assert.equal(loot.ammo[k],Math.min(loot.capacity[k],before+gun.amount))
  if(k){assert.equal(loot.mode,'weapon');loot.understood()}
  assert.equal(loot.bubbles,1)
  const count=loot.ammo[k]
  tick(loot,25);assert.equal(loot.ammo[k],count);assert.equal(loot.salvaged,1)
}
console.log('PASS 4 gun types, encounter placement, warnings, fixed aim, hit, sidestep, cover, loot, ammo and first pickup')
