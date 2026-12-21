'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
function dive(level){
 const state={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 return create({read:k=>state[k],write:(k,v)=>state[k]=v})
}
function tick(g,n){while(n-->0)g.tick(1/60)}
function fire(g,x,y){
 const gun=g.weapon,ammo=g.ammo[gun]
 g.aim(x,y,40);g.off()
 assert.equal(g.ammo[gun],ammo-1)
 assert.equal(g.shots.length,1);assert.equal(g.shots[0].k,gun)
 for(let i=0;i<60&&g.shots.length;i++)tick(g,1)
 assert.equal(g.shots.length,0)
}
function near(value,expected){assert(Math.abs(value-expected)<1e-6,value+' != '+expected)}

// 拾取真实的声爆炮后，在第二关首段直道布置静止目标，等弹丸命中再检查伤害。
const g=dive(1),crate=g.items.find(a=>a.gun===3)
const heavy=g.enemies.find(e=>e.elite),normal=g.enemies.find(e=>e.type===0)
g.enemies=[];g.p.x=crate.x;g.p.y=crate.y;g.begin();tick(g,1)
assert.equal(g.weapon,3)
g.p.x=g.home.x;g.p.y=g.home.y-280
function target(source,dx,dy){
 const e={...source,id:g.enemies.length,x:g.p.x+dx,y:g.p.y-176+dy,state:'rest',wait:2}
 e.ox=e.x;e.oy=e.y;g.enemies.push(e);return e
}
const center=target(heavy,0,0),middle=target(normal,0,-39),edge=target(normal,77,0)
const boundary=target(normal,-78,0),outside=target(normal,45,-78)
fire(g,0,-1)
const wave=g.effects.find(e=>e.type==='wave')
assert(wave);near(wave.x,center.x);near(wave.y,center.y);near(wave.size,78)
assert.deepEqual(g.enemies.map(e=>e.max-e.hp),[6,3,1,0,0])
assert.equal(center.hp,6);assert(g.enemies.includes(center))
assert.equal(boundary.freeze,0);assert.equal(outside.freeze,0)
// 命中帧也会消耗一帧震晕。暂停期间不应计时，恢复后边缘先解冻。
for(const [e,seconds] of [[center,1.2],[middle,.75],[edge,.45]])near(e.freeze+1/60,seconds)
g.pause();tick(g,120);g.resume();near(center.freeze+1/60,1.2)
tick(g,25);assert(edge.freeze>0);near(edge.wait,.4)
tick(g,3);assert(edge.freeze<=0&&edge.wait<.4&&middle.freeze>0)
tick(g,41);assert(middle.freeze<=0&&center.freeze>0);near(center.wait,.4)
tick(g,5);assert(center.freeze<=0&&center.wait<.4)
console.log('PASS fired sonic blast, armored survivor, center/middle/edge/boundary/outside, stun and recovery')

// 在每个阀门正前方实测半秒游程。只隔离敌人和补给，保留地形、弹道和流场。
const counts=Array.from({length:5},(_,i)=>dive(i).pumps.length)
assert.deepEqual(counts,[0,0,1,3,8])
let previous=Infinity
for(let level=2;level<5;level++){
 let slow
 for(let i=0;i<counts[level];i++){
   const game=dive(level),m=game.pumps[i],{ux,uy}=m.axis,p=game.p
   game.enemies=[];game.items=[]
   p.x=m.x-177*ux;p.y=m.y-177*uy
   const along=()=>ux*(p.x-m.x)+uy*(p.y-m.y)
   function swim(){
     const start=along()
     game.move(ux,uy);tick(game,30);game.move(0,0)
     return along()-start
   }
   const distance=swim()
   assert(distance>0&&distance<48)
   if(i===0)slow=distance
   fire(game,ux,uy)
   assert.equal(m.rest,6)
   const phase=m.phase
   near(swim(),48)
   const still=along()
   tick(game,329);near(m.rest,1/60);near(m.phase,phase);near(along(),still)
   tick(game,2);assert.equal(m.rest,0);assert(m.phase>phase&&along()<still)
   assert.equal(game.mode,'play')
 }
 assert(slow<previous);previous=slow
}
console.log('PASS pumps',counts.join('/'),'increasing slowdown, all 12 valves shot, six-second stop and restart')
