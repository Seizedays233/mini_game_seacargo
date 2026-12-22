'use strict'
// 冲刺使用实战入口，定点布弹，同时对照未冲刺时的伤害。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const step=(s,n=1)=>{for(let i=0;i<n;i++)s.tick(1/60)}
function fight(stage=3,roll=0){
 const save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-last':stage-1}
 const s=create({read:k=>save[k],write:(k,v)=>save[k]=v,bossPreview:stage,random:()=>roll})
 s.begin()
 const b=s.boss
 b.spawn=100;b.cooldown=100
 return s
}
const near=(value,want)=>assert(Math.abs(value-want)<1e-6,value+' != '+want)
{
 const s=fight(),p=s.p
 s.air=3;s.dash()
 assert.equal(p.boost+s.immunity(),0)
 assert.equal(s.air,3);assert(s.notice.includes('3%'))
 s.air=70;s.move(1,0);s.dash()
 near(p.dash,.22);near(p.shield,.34);near(p.boost,3)
 s.pause();step(s,90);s.resume()
 s.dash();near(s.air,67);near(p.shield,.34)
 step(s,14);near(p.dash,0);assert(p.shield>0)
 s.reset();assert.equal(s.immunity(),0)
}
// 受击无敌比水盾长时应保留较长的保护。
{
 const s=fight()
 s.darts.push({x:s.p.x,y:s.p.y,r:5,a:0,life:1})
 step(s);assert.equal(s.hits,1)
 const inv=s.p.inv
 s.move(1,0);s.dash();step(s,21)
 near(s.immunity(),inv-21/60);assert.equal(s.p.shield,0)
}
// 测试每一类伤害的开启帧、位移末尾、收盾前最后一帧和收盾后第一帧。
for(const kind of ['boss','contact','crab','sting','burst',0,1,2,3]){
 for(const frame of [0,1,14,20,21]){
   const s=fight(),b=s.boss,p=s.p
   if(frame){s.move(1,0);s.dash();step(s,frame-1)}
   const {x,y}=p
   if(kind==='boss')b.bolts.push({x,y,vx:0,vy:0,r:5})
   else if(kind==='contact'){p.x=b.x;p.y=b.y-b.r-1}
   else if(kind==='crab')s.enemies.push({x,y,ox:x,oy:y,type:0,r:14,wait:1,state:'rest',hp:20,flash:0})
   else if(typeof kind==='number')s.darts.push({x,y,a:0,r:5,life:1,range:150,v:100,damage:7,gun:kind})
   else s.darts.push({x,y,a:0,r:5,life:1,burst:kind==='burst'})
   step(s)
   const shielded=frame>0&&frame<=20
   assert.equal(s.hits,shielded?0:1,kind+' frame '+frame)
   if(shielded){
     assert(p.deflect>0&&!s.knock&&!p.inv)
     near(s.air,97-frame*s.route.drain/60)
   }
 }
}
// 真实起手至判定。沿激光纵向冲刺，或压在飞钳落点最后一刻冲刺，不靠移出判定区躲过。
for(const [stage,phase,index] of [[3,1,0],[3,2,3],[5,1,3],[5,2,0],[5,3,1],[5,1,1]]){
 for(const dash of [false,true]){
   const s=fight(stage,(index+.5)/4),b=s.boss
   b.phase=phase;b.cooldown=1/60
   for(let i=0;!b.flight&&i<70;i++)step(s)
   assert(b.flight)
   step(s,Math.round(b.travel*60)-4)
   const air=s.air
   if(dash){s.move(0,b.dir);s.dash()}
   step(s,4)
   assert(b.after>0);if(dash)assert.equal(s.p.inv,0)
   assert.equal(s.hits,dash?0:1,b.skill)
   if(dash){near(s.air,air-3-4*s.route.drain/60);assert(s.p.deflect>0)}
 }
}
console.log('PASS dash cost, cooldown, pause, reset, immunity boundaries, all weapons, contact, claws, lightning and laser lanes')
