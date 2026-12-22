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
       seen.add(b);shots.push({frame,a:b.a,aim:Math.atan2(p.y-e.y,p.x-e.x),dart:b})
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
 return {g,e,shots,step,until,cover,fire}
}
{
 const {g,e,shots,step,until}=arena()
 step();assert.equal(e.state,'burst')
 assert.equal(shots.length,1);assert.equal(shots[0].frame,1,'进入射程的第一帧应立即发射')
 const wait=e.wait
 g.pause();for(let i=0;i<48;i++)g.tick(1/60)
 assert.equal(e.wait,wait);assert.equal(g.darts.length,1);g.resume()
 until(()=>shots.length===6,32)
 for(let i=1;i<6;i++)assert.equal(shots[i].frame-shots[i-1].frame,6)
 assert.equal(e.state,'rest')
 assert(new Set(shots.map(b=>b.a)).size>=4,'玩家不动时，弹道也应向左右展开')
 step(59);assert.equal(e.state,'rest')
 assert.equal(shots.length,6);assert.equal(g.hits,1)
 assert(Math.abs(100-g.air-g.elapsed*g.route.drain-8)<1e-6,'受击扣氧应为 8%，密集连发共用受击保护')
 step();assert.equal(shots.length,7)
 assert.equal(shots[6].frame-shots[5].frame,60,'持续交战时两轮之间应间隔一秒')
}
{
 const {g,shots,step}=arena()
 step();assert.equal(shots.length,1)
 g.move(0,1);step(30)
 assert.equal(shots.length,6)
 for(let i=0;i<6;i++){
   const shot=shots[i]
   const offset=Math.atan2(Math.sin(shot.a-shot.aim),Math.cos(shot.a-shot.aim))
   assert(Math.abs(offset-[0,-.085,-.16,0,.085,.16][i])<1e-6,'每发按主角当前位置甩射')
   assert.equal(shot.dart.a,shot.a,'已经出膛的弹丸不能回头追踪')
 }
 assert(Math.cos(shots[3].a-shots[0].a)<.999,'同一轮内应重新瞄准移动目标')
 step(32);g.move(0,0);step(21)
 assert.equal(g.hits,0,'持续横移应可避开全部六发')
}
{
 const {g,shots,step}=arena()
 step();assert.equal(shots.length,1)
 g.move(0,1);step(29);g.move(0,0);step(60)
 assert.equal(g.hits,1,'只躲首发后在原地停留，应被后续追射命中')
}
{
 const {g,e,shots,cover,step}=arena()
 cover();step(148)
 assert.equal(shots.length,0);assert.equal(g.hits,0)
 assert.equal(e.state,'patrol')
}
{
 const {g,shots,cover,step}=arena()
 step();assert.equal(shots.length,1)
 cover();step(128)
 assert.equal(g.darts.length,0);assert.equal(g.hits,0)
}
{
 const {g,e,shots,fire,step,until}=arena()
 step();assert.equal(shots.length,1)
 fire(2);until(()=>!g.enemies.includes(e),22)
 const atKill=shots.length
 assert(atKill>=1&&atKill<6);step(52);assert.equal(shots.length,atKill)
}
{
 const {g,e,shots,fire,step,until}=arena()
 // 把声爆弹打在近处的静止靶上，确保乌贼只受边缘伤害，能验证存活时被打断。
 g.enemies.push({...e,id:-1,type:0,x:e.x-60,training:true,r:14,hp:40,max:40})
 step();assert.equal(shots.length,1)
 fire(3);until(()=>e.freeze>0,17)
 assert(g.enemies.includes(e));assert.equal(e.state,'rest')
 const atStun=shots.length
 assert(atStun>=1&&atStun<6);step(44);assert.equal(shots.length,atStun)
}
console.log('PASS volley',counts.join('/'),'instant fire, six aimed shots, 1s repeat gap, fixed projectile angles, pause, damage, sidestep, cover, kill and stun')
