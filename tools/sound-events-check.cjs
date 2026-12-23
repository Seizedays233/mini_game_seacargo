'use strict'
// node tools/sound-events-check.cjs。通过两端共用的游戏时钟检查音画同步和次数。
const assert=require('node:assert/strict')
const createDive=require('../minigame/core')
const tick=(g,n=1)=>{while(n-->0)g.tick(1/60)}
function dive(level,options={}){
 const save={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const tones=[]
 const g=createDive({read:k=>save[k],write:(k,v)=>save[k]=v,sound:k=>tones.push(k),...options})
 const events=(...keys)=>tones.filter(k=>keys.includes(k))
 return {g,tones,events}
}
function deliver(g){
 if(g.boss)g.boss.state='dead'
 Object.assign(g.p,{x:g.goal.x,y:g.goal.y})
 tick(g)
 assert.equal(g.mode,'win')
}
const doors=['hatchOpen','gateClose','gateLock','gateOpen']
for(let i=0;i<5;i++){
 const {g,tones,events}=dive(i)
 tick(g,100)
 if(i===3)assert.deepEqual(events(...doors,'subEngine','subVoyage','subArrive'),['subArrive','gateLock'])
 g.advanceRadio();g.advanceRadio()
 tick(g,80)
 assert.equal(g.dock.open,1)
 assert.deepEqual(events('hatchOpen'),['hatchOpen'])
 tones.length=0
 deliver(g)
 tick(g,i===2?42:17)
 assert.deepEqual(events(...doors,'clear'),[])
 tick(g,2)
 assert(g.dock.close>0&&g.dock.close<1)
 assert.deepEqual(events(...doors,'clear'),['gateClose'])
 tick(g,36)
 assert.equal(g.dock.close,1)
 assert.deepEqual(events(...doors,'clear'),['gateClose','gateLock'])
 tick(g,Math.ceil(g.resultDelay*60))
 assert.deepEqual(events('clear','chainDrop'),['clear','chainDrop'])
 if(i===4){
   assert.deepEqual(events('horn','clear'),['horn','clear'])
   g.replayFinale();tick(g,20);g.skipFinale();tick(g,90)
   assert.deepEqual(events('clear','chainDrop'),['clear','chainDrop','chainDrop'])
   continue
 }
 tones.length=0
 g.next()
 tick(g,15)
 if(i===2){
   tick(g,132)
   assert.deepEqual(events(...doors),[],'潜艇在海沟航行时不经过水闸')
   assert.deepEqual(events('subVoyage','subArrive'),['subVoyage'])
 }else if(i===1){
   g.skipTransit()
   assert.deepEqual(events(...doors),['gateClose'],'跳过转场不补播落锁与开闸')
 }else{
   assert.deepEqual(events(...doors),['gateClose'])
   tick(g,10)
   assert.deepEqual(events(...doors),['gateClose','gateLock'])
   tick(g,47)
   assert.deepEqual(events(...doors),['gateClose','gateLock','hatchOpen'])
 }
 assert.equal(g.mode,'ready')
}
{
 const {g,events}=dive(4)
 g.begin();deliver(g);tick(g,75)
 for(const _ of g.route.finale.tower)g.advanceRadio()
 assert(!g.awaitingRadio())
 g.skipFinale();g.skipFinale();tick(g,120)
 assert.deepEqual(events('horn','clear','chainDrop'),['clear','chainDrop'])
}
console.log('PASS hatch, transit locks, submarine, all five clears, finale skip and replay')

for(const mute of [false,true])for(const skipAt of [0,43,147]){
 const stops=[]
 const {g,events}=dive(2,{stopSound:k=>stops.push(k)})
 if(mute)g.toggle('sound')
 g.begin();deliver(g);tick(g,175);g.next()
 tick(g,skipAt)
 if(skipAt<147)g.skipTransit()
 g.skipTransit()
 assert.deepEqual(stops,skipAt===43?['subVoyage']:[])
 assert.equal(g.dock.arrival,0)
 tick(g,100)
 const expected=['hatchOpen','gateClose','gateLock','subEngine','clear']
 if(skipAt)expected.push('subVoyage')
 expected.push('subArrive','gateLock')
 assert.deepEqual(events(...doors,'subEngine','subVoyage','subArrive','clear'),mute?[]:expected)
}
console.log('PASS departure, voyage, docking, early skip, mid-voyage stop and mute')

for(const i of [2,4]){
 const {g,events}=dive(i,{bossPreview:i+1})
 const b=g.boss
 g.begin();tick(g,15)
 assert.deepEqual(events(...doors),['gateClose'])
 g.pause();tick(g,60);g.resume();tick(g,29)
 assert.equal(b.gate,1)
 assert.deepEqual(events(...doors),['gateClose','gateLock'])
 // 让下一发子弹击败首领，保留完整的离场和开闸过程。
 b.phase=b.big?3:2;b.hp=1
 g.aim(0,b.dir,40);g.off()
 Object.assign(g.shots[0],{x:b.x,y:b.y})
 tick(g)
 assert.equal(b.state,'dying')
 tick(g,Math.floor(b.span*.57*60))
 assert.equal(b.gate,1)
 assert.deepEqual(events('gateOpen'),[])
 tick(g)
 assert(b.gate<1)
 assert.deepEqual(events('gateOpen'),['gateOpen'])
 tick(g,90)
 assert.deepEqual(events(...doors),['gateClose','gateLock','gateOpen'])
}
console.log('PASS boss gate movement, pause, latch and reopening on both exits')

for(const mute of [false,true]){
 const {g,events}=dive(2)
 if(mute)g.toggle('sound')
 const b={...g.sea.at(500),r:14}
 g.barrels=[b,{...b,x:b.x+75}]
 g.enemies=[];g.pumps=[];g.items=[];g.walls=[]
 Object.assign(g.p,{x:b.x-165,y:b.y})
 g.begin();g.aim(1,0,40);g.off()
 for(let i=0;i<30&&!b.fuse;i++)tick(g)
 assert(b.fuse>0)
 g.pause();tick(g,60);g.resume()
 tick(g,19)
 assert.deepEqual(events('fuse','detonate'),mute?[]:['fuse'])
 tick(g)
 assert(b.gone&&!g.barrels[1].gone)
 assert.deepEqual(events('fuse','detonate'),mute?[]:['fuse','detonate','fuse'])
 tick(g,45)
 assert(g.barrels[1].gone)
 assert.deepEqual(events('fuse','detonate'),mute?[]:['fuse','detonate','fuse','detonate'])
}
{
 const {g,events}=dive(2)
 g.begin()
 for(const b of g.barrels){b.fuse=.01;b.owner='enemy'}
 tick(g,3)
 assert(g.barrels.every(b=>b.gone))
 assert.deepEqual(events('detonate'),['detonate'])
}
console.log('PASS timed fuses, chain explosions, simultaneous blasts and mute')
