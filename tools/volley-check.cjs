'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
function game(level){
 const save={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 return create({read:k=>save[k],write:(k,v)=>save[k]=v})
}
const counts=Array.from({length:5},(_,i)=>game(i).enemies.filter(e=>e.type===4).length)
assert.deepEqual(counts.slice(0,2),[0,0])
assert(counts.slice(2).every(n=>n>0),'第三关起应有连珠乌贼')

// 在第三关第一段宽直道隔离出一只乌贼。只用实际游戏时钟和碰撞判定记录事件。
function arena(){
 const g=game(2),p=g.p,unit=g.enemies.find(e=>e.type===4)
 p.x=g.home.x+320;p.y=g.home.y
 const e={...unit,x:p.x+175,y:p.y,ox:p.x+175,oy:p.y,group:-1}
 g.enemies=[e];g.items=[];g.walls=[];g.pumps=[];g.begin()
 const seen=new Set(),shots=[]
 let frame=0
 function step(n=1){
   while(n-->0){
     g.tick(1/60);frame++
     assert.equal(g.mode,'play')
     for(const b of g.darts)if(!seen.has(b)){
       assert.equal(b.burst,true)
       seen.add(b);shots.push({frame,a:b.a})
     }
   }
 }
 function until(test,limit){
   while(!test()&&limit-->0)step()
   assert(test(),'超出等待时间 '+JSON.stringify({frame,state:e.state,shots}))
 }
 function cover(){g.walls.push({k:'cargo',x:p.x+55,y:p.y-32,w:32,h:64})}
 function fire(k){
   g.owned[k]=true;g.ammo[k]=g.capacity[k];g.choose(k)
   g.aim(1,0,40);g.off()
   assert.equal(g.fired,1)
 }
 return {g,e,shots,step,until,cover,fire,frame:()=>frame}
}
function frames(actual,expected){
 assert(Math.abs(actual-expected)<=1,actual+' frames, expected '+expected)
}
{
 const {g,e,shots,step,until,frame}=arena()
 step();assert.equal(e.state,'wind')
 until(()=>shots.length===1,52)
 frames(shots[0].frame-1,48);assert.equal(e.state,'burst')
 const wait=e.wait
 g.pause();for(let i=0;i<48;i++)g.tick(1/60)
 assert.equal(e.wait,wait);assert.equal(g.darts.length,1);g.resume()
 until(()=>shots.length===3,40)
 for(let i=1;i<3;i++)frames(shots[i].frame-shots[i-1].frame,18)
 assert.equal(e.state,'rest')
 until(()=>e.state!=='rest',136)
 frames(frame()-shots[2].frame,132)
 until(()=>e.state==='wind',2)
 const frameOfNextWind=frame()
 assert.equal(shots.length,3);assert.equal(g.hits,1)
 assert(Math.abs(100-g.air-g.elapsed*g.route.drain-8)<1e-6,'受击扣氧应为 8%，三发共用受击保护')
 until(()=>shots.length===4,53)
 frames(shots[3].frame-frameOfNextWind,48)
}
{
 const {g,e,shots,step}=arena()
 step();assert.equal(e.state,'wind')
 const angle=e.angle
 g.move(0,1);step(32);g.move(0,0);step(143)
 assert.equal(shots.length,3)
 assert(shots.every(b=>Math.cos(b.a-angle)>1-1e-6),'锁定后不应追踪横移中的玩家')
 assert.equal(g.hits,0)
}
{
 const {g,e,shots,cover,step}=arena()
 cover();step(148)
 assert.equal(shots.length,0);assert.equal(g.hits,0)
 assert.equal(e.state,'patrol')
}
{
 const {g,shots,cover,step,until}=arena()
 until(()=>shots.length===1,52)
 cover();step(128)
 assert.equal(g.darts.length,0);assert.equal(g.hits,0)
}
{
 const {g,e,shots,fire,step,until}=arena()
 until(()=>shots.length===1,52)
 fire(2);step(52)
 assert(!g.enemies.includes(e));assert.equal(shots.length,1)
}
{
 const {g,e,shots,fire,step,until}=arena()
 // 把声爆弹打在近处的静止靶上，确保乌贼只受边缘伤害，能验证存活时被打断。
 g.enemies.push({...e,id:-1,type:0,x:e.x-60,training:true,r:14,hp:4,max:4})
 until(()=>shots.length===1,52)
 fire(3);until(()=>e.freeze>0,17)
 assert(g.enemies.includes(e));assert.equal(e.state,'rest')
 step(44);assert.equal(shots.length,1)
}
console.log('PASS volley',counts.join('/'),'warning, three shots, cooldown, pause, damage, sidestep, cover, kill and stun')
