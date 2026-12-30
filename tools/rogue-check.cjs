'use strict'
// 验证真实内核的十关上限、强化与武器继承、跳关、补给站重进、首领重试及挑战隔离。
// 快速推进测试手动移动到指定坐标，并为路线判定模拟累计击杀。另有实际射击测试。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {caps,quotas}=require('../minigame/rogue')
assert.deepEqual(quotas,[2,3,5,6,5]);assert.deepEqual(caps,[2,5,10,16,21])
function spawn(level,mode='stage',m={}){
 return create({rogueStart:{level,mode},read:k=>m[k],write:(k,v)=>{m[k]=v},random:()=>.22})
}
function start(s){
 s.dock.open=1;s.dock.photoIntro=-1;s.dock.aboard=false;s.dock.call=null
 s.begin();s.tick(1/60)
}
function frozen(s){return [s.p.x,s.p.y,s.air,s.elapsed,s.fired,s.ammo.join(),s.enemies.length]}
function choose(s,i=0){
 const pre=frozen(s)
 s.tick(.25);s.move(1,0);s.aim(0,1,43);s.tick(.25)
 assert.deepEqual(frozen(s),pre)
 assert(s.rogueInput(i))
}
function build(s){return JSON.stringify([s.guns,s.rogue.guns,s.rogue.level,s.rogue.focus,s.rogue.xp,s.owned,s.capacity,s.cadence])}
function stepToCap(s){
 const r=s.rogue
 s.p.inv=30;s.enemies=[];s.items=[];s.lure=null
 if(s.sea)s.sea.hazards=null
 r.combat=500
 const d=(s.route.length-(s.boss?585:110))*.95
 Object.assign(s.p,s.sea?s.sea.at(d):{x:195,y:s.startY-d})
 for(let i=0;i<480;i++){
   if(s.mode==='rogue'){choose(s);continue}
   if(r.level===r.cap)break
   s.air=100;s.tick(1/60)
 }
 assert.equal(r.level,caps[s.level%5],'cap stage '+s.level+' '+s.mode+' '+s.nav().d+' xp '+r.xp)
 assert.equal(s.mode,'play')
 assert.equal(r.xp,0)
 for(const gun of r.guns){
   assert.equal(gun.evos.length,Math.floor(gun.stars/3))
   assert(gun.perks.length>=gun.stars&&gun.perks.length<=2*gun.stars)
 }
 assert.equal(r.guns.reduce((sum,g)=>sum+g.stars,0),r.level)
}
function gate(s){
 const before=JSON.stringify(s.rogue.guns)
 Object.assign(s.p,s.sea.at(s.route.length-480))
 s.tick(.02)
 assert(s.boss.active,'gate '+s.level+' '+s.nav().remain)
 s.ammo[1]=0;s.stowedReload[1]=.3;s.stowedSpan[1]=1
 s.boss.state='fight';s.air=0;s.p.inv=0;s.tick(.02)
 assert(s.canRetryBoss(),'boss retry '+s.mode)
 s.retryBoss()
 assert.equal(JSON.stringify(s.rogue.guns),before)
 assert.equal(s.rogue.level,caps[s.level%5])
 assert.deepEqual(s.capacity,s.ammo)
 assert(s.owned.every(Boolean))
 assert.equal(s.reload,0)
 assert(s.stowedReload.every(n=>n===0)&&s.stowedSpan.every(n=>n===0))
}
function finish(s){
 s.boss=null;s.lure=null;s.dock.call=null;s.dock.aboard=false;s.mode='play';s.p.dash=0
 Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
 s.tick(.02);assert.equal(s.mode,'win','win stage '+s.level)
}
const marks={},s=spawn(0,'fresh',marks)
for(let i=0;i<10;i++){
 assert.equal(s.level,i)
 assert.equal(s.rogue.level,caps[i%5-1]||0)
 assert(s.owned.every(Boolean));assert.deepEqual(s.ammo,s.capacity)
 const entry=build(s)
 start(s)
 if(i===0){
   s.p.y=s.startY-265;s.aim(0,-1,45)
   for(let j=0;j<150;j++)s.tick(.016)
   assert(s.kills&&s.rogue.combat>0)
   s.off();const xp=s.rogue.xp
   s.p.y=s.startY-120;s.tick(1/60);assert.equal(s.rogue.xp,xp)
   s.p.y=s.startY-265;s.tick(1/60);assert.equal(s.rogue.xp,xp)
 }
 stepToCap(s)
 if(i===1){
   s.reset(i,false,false,'ready','retry')
   assert.equal(build(s),entry)
   start(s);stepToCap(s)
 }
 if(s.boss)gate(s)
 finish(s)
 const prev=build(s)
 if(i%5!==4){
   const saved=spawn(i+1,'continue',marks)
   assert.equal(build(saved),prev)
   const k='rogue-checkpoint-'+(1+Math.floor(i/5)),old=marks[k]
   const cp=JSON.parse(old)
   assert(!('reserveAmmo' in cp||'recovery' in cp))
   const legacy={...cp,owned:[true,true,false,false],recovery:7,reserveAmmo:[0,5,0,0]}
   const resumed=spawn(i+1,'continue',{...marks,[k]:JSON.stringify(legacy)})
   assert.equal(build(resumed),prev);assert.deepEqual(resumed.ammo,resumed.capacity)
   assert(!('recovery' in resumed.rogue))
   const skip=spawn(i+1,'stage',marks)
   start(skip);assert.equal(skip.rogue.free,caps[i%5])
   choose(skip,-2);assert.equal(skip.rogue.level,caps[i%5]);assert.equal(skip.mode,'play')
   assert.equal(marks[k],old)
 }
 if(i!==9){
   s.next();s.skipTransit()
   if(i%5!==4)assert.equal(build(s),prev)
   else assert.equal(s.rogue.level,0)
 }
}
assert(s.reset(0,false,true));assert.equal(s.rogue,null)
const t=spawn(0,'fresh')
start(t);t.enemies=[];t.p.y=t.startY-2000
t.tick(.02);assert.equal(t.mode,'rogue');choose(t);assert.equal(t.rogue.level,1)
finish(t)
const rem=t.rogue.xp
assert(rem>0&&rem<1)
t.next();t.skipTransit();assert.equal(t.rogue.xp,rem)
start(t);stepToCap(t)
console.log('Passed 10 maps, 2x21 levels, 4 boss retries, 8 station restores, bonus choices, partial XP, kill XP, paused inputs, challenge and restart.')
