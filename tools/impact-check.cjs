'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
function make(level=2,bossPreview=0){
 const state={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const sounds=[],vibration=[],env={read:k=>state[k],write:(k,v)=>state[k]=v,sound:key=>sounds.push(key),vibrate:k=>vibration.push(k),bossPreview}
 const s=create(env)
 s.begin()
 if(!bossPreview){
   Object.assign(s.p,s.sea.at(315))
   s.items=[];s.enemies=[];s.barrels=[]
 }
 return {s,sounds,env,vibration}
}
function tick(s,n=1){for(let i=0;i<n;i++)s.tick(1/60)}
function sting(s,dy=0){
 s.darts.push({x:s.p.x-3,y:s.p.y+dy,a:0,r:5,life:.3,burst:true})
 tick(s)
}
// 同一帧的两次命中只扣一次，冲刺和自然耗氧都不碎章，暂停不会消耗保护。
{
 const {s,sounds,vibration}=make()
 s.move(1,0);tick(s,12);s.dash();sting(s)
 assert(s.cleanRun()&&s.air<97&&s.p.deflect>0)
 assert(!s.effects.some(f=>f.type==='leak')&&!vibration.length)
 s.move(0,0);tick(s,22);sting(s,16)
 assert(s.cleanRun(),'擦过外轮廓的子弹不算命中')
 s.darts=[];s.darts.push({x:s.p.x,y:s.p.y,a:0,r:5,life:.3,burst:true})
 sting(s)
 assert.equal(s.hits,1);assert(!s.cleanRun());assert.equal(s.p.inv,1.2)
 assert(s.knock>0&&s.breakTime>0&&s.effects.some(f=>f.type==='leak'))
 const leak=s.effects.find(f=>f.type==='leak'),life=leak.life
 assert.equal(leak.angle,Math.PI)
 assert.equal(leak.amount,8)
 assert.equal(leak.before-s.air,leak.amount)
 assert.deepEqual(vibration,['light'])
 assert.equal(sounds.filter(k=>k==='hurt').length,1)
 const before=s.breakTime
 s.pause();tick(s,100);s.resume()
 assert.equal(leak.life,life)
 assert.equal(s.breakTime,before);assert.equal(s.p.inv,1.2)
 const x=s.p.x
 s.move(1,0);s.aim(1,0,40);tick(s,50);sting(s)
 assert(s.fired>0&&s.p.x>x&&s.p.inv>0)
 assert.equal(s.hits,1);assert.equal(s.breakTime,0)
 tick(s,24);sting(s);assert.equal(s.hits,2)
 assert.equal(sounds.filter(k=>k==='badgeBreak').length,1)
 s.reset();assert(s.cleanRun()&&!s.breakTime)
}
// 两组首领战的唯一差别是一组迎面中弹，持续开火的发数、弹匣和射击间隔必须一致。
{
 const hit=make(2,3),control=make(2,3)
 for(const {s} of [hit,control]){
   s.boss.spawn=s.boss.cooldown=8
   s.choose(1);s.aim(0,-1,40);tick(s,8)
 }
 const {s}=hit
 s.boss.bolts.push({x:s.p.x,y:s.p.y-2,vx:0,vy:120,r:5})
 tick(s);tick(control.s)
 assert.equal(s.hits,1)
 assert.equal(s.effects.find(f=>f.type==='leak').angle,-Math.PI/2)
 assert.deepEqual(hit.vibration,['medium'])
 tick(s,32);tick(control.s,32)
 assert(s.shooting&&s.fired>4)
 assert.deepEqual([s.fired,s.ammo,s.cd],[control.s.fired,control.s.ammo,control.s.cd])
 s.move(-1,0);s.dash();assert(s.p.dash>0)
}
{
 const {s}=make()
 s.ammo[0]=3;assert(s.reloadGun())
 const span=s.reload
 sting(s);assert(s.reload>0&&s.reload<span);tick(s,72)
 assert.equal(s.ammo[0],s.capacity[0])
 assert(!s.effects.some(f=>f.type==='leak'))
}
{
 const {s}=make()
 s.guns=[0,4,5,6];s.weapon=2;s.charge=.28
 sting(s);assert(s.charge>.28&&s.hits===1)
}
console.log('PASS 方向、扣氧、真实命中音效与震动，保护不重复反馈，受击不中断连射、换弹、蓄力和冲刺')
// 真实步枪弹，逐发显示，第三发暴击，停止一秒后重新计数。
{
 const {s,sounds,env}=make()
 const p=s.p
 const target={x:p.x+100,y:p.y,ox:p.x+100,oy:p.y,r:18,phase:0,angle:0,hp:120,max:120,elite:true,type:1,
   id:6,flash:0,wait:10,state:'rest',group:-1}
 s.enemies=[target];s.owned[1]=true;s.ammo[1]=100;s.choose(1);s.aim(1,0,40)
 tick(s,7);assert.equal(target.hp,110);assert(target.flash>0&&target.stagger>0)
 tick(s,6);assert.equal(target.hp,100);assert(!target.stagger)
 assert.deepEqual(s.hitNumbers.map(n=>n.value),[10,10])
 tick(s,2);s.off();tick(s,5)
 assert.equal(target.hp,80);assert(s.hitNumbers.some(n=>n.crit&&n.value===20))
 assert.deepEqual(s.hitNumbers.map(n=>n.value),[10,20])
 assert.equal(s.hitNumbers[0].x,s.hitNumbers[1].x)
 assert.equal(s.hitNumbers[0].y,s.hitNumbers[1].y)
 assert(sounds.includes('impact')&&sounds.includes('critical'))
 tick(s,65);assert(!s.hitNumbers.length)
 s.toggle('numbers');assert.equal(create(env).numbers,false)
 function shot(){s.aim(1,0,40);s.off();tick(s,9)}
 shot();shot();tick(s,65);shot()
 assert.equal(target.hp,50);assert(!s.hitNumbers.length)
 shot();shot();assert.equal(target.hp,20)
 assert.equal(sounds.filter(k=>k==='critical').length,2)
}
// 只剩 10 点血也显示完整的 20 点暴击，实际生命不会扣成负数。
{
 const {s}=make(),p=s.p
 const e={x:p.x+100,y:p.y,ox:p.x+100,oy:p.y,r:13,phase:0,angle:0,hp:30,max:30,type:3,
   id:5,flash:0,wait:10,state:'rest',group:-1}
 s.enemies=[e];s.owned[1]=true;s.ammo[1]=100;s.choose(1);s.aim(1,0,40)
 tick(s,22)
 assert.equal(s.kills,1);assert.equal(e.hp,0)
 assert(s.hitNumbers.some(n=>n.crit&&n.value===20))
}
// 穿甲枪在首领身上同样能暴击，转阶段仍卡血线，数字显示单发威力。
{
 const {s,sounds}=make(4,5),b=s.boss
 b.cooldown=8;b.spawn=8
 s.choose(2)
 function shot(){s.aim(b.x-s.p.x,b.y-s.p.y,40);s.off();tick(s,40)}
 shot();shot();shot()
 assert.equal(b.max-b.hp,120+120+180);assert(sounds.includes('critical'))
 assert(s.hitNumbers.some(n=>n.crit&&n.value===180))
 shot();shot();b.hp=b.max*.6+1;shot()
 assert.equal(b.state,'shift');assert.equal(b.hp,b.max*.6)
 assert(s.hitNumbers.some(n=>n.crit&&n.value===180))
}
console.log('PASS 无伤徽章、冲刺与受击保护、短硬直、武器连击、数字开关和阶段伤害上限')
