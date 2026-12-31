'use strict'
// node tools/elite-dps.cjs [沿航道间距]。角色原地跟枪，实弹、敌人和受击均按 60 Hz 运行。
// 零星复现独立试玩。九星使用该敌人实际出场关的合法补给站，不把满星带到 3-1。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const arsenal=require('../minigame/arsenal')
const workshop=require('../minigame/workshop')
const {limitAt,valid}=require('../minigame/rogue')
const {weapons}=require('../minigame/studio-stats')
const gap=Number(process.argv[2]||155)
assert(Number.isFinite(gap)&&gap>=70&&gap<=210,'沿航道间距为 70 至 210')
// 连射档偏向火力和射速，首发档叠三层开门红。两档均不用联动、增益或插件。
const builds=[
 ['零星',[]],
 ['九星连射',[0,1,2,0,1,3,0,1,4]],
 ['九星首发',[0,1,4,0,1,4,0,1,4]]
]
const routes=[[0,0,0],[0,0,0],[3,3,3],[0,0,0],[0,0,0],[0,0,0],[0,0,1]]
function simulate(type,id,build,single=false){
 const level=type===10?(build?14:10):15
 const slots=[0,id,...[2,4,5,6]].filter((v,i,a)=>a.indexOf(v)===i).slice(0,4)
 const options={read:()=>null,write:()=>true,previewRun:true,random:()=>.5}
 if(build){
   const guns=weapons.map(()=>({stars:0,perks:[],evos:[]}))
   const rest=limitAt(level-1)-9
   guns[id]={stars:9,perks:builds[build][1],evos:routes[id]}
   guns[slots.find(i=>i!==id)]={stars:rest,perks:[0,1,2,0,1,2].slice(0,rest),evos:[0,1].slice(0,rest/3)}
   const entry={v:1,level,seed:0,slots,owned:slots.map(()=>true),guns,xp:0}
   assert(valid(entry,level))
   options.rogueStart={mode:'stage',level,entry}
 }
 const s=create(options)
 if(!build){
   s.unlocked=level
   assert(s.reset(level))
   arsenal.assign(s,slots)
 }else{
   assert.equal(s.rogue.guns[id].stars,9)
   const levels=workshop.parts.map(()=>0)
   levels[workshop.groups[0].slots[id]]=workshop.prices.length
   s.gear=workshop.gear({levels,mods:[]})
 }
 const e=s.enemies.find(o=>o.type===type)
 assert(e,'该关应有目标精英')
 const origin=s.sea.at(s.sea.locate(e).d-gap)
 const a=Math.atan2(e.y-origin.y,e.x-origin.x)
 Object.assign(s.p,{...origin,angle:a,face:a})
 s.lookX=Math.cos(a);s.lookY=Math.sin(a)
 s.enemies=[e];s.items=[];s.protected=false;s.dock.open=1;s.dock.photoIntro=-1
 s.choose(slots.indexOf(id))
 assert.equal(s.guns[s.weapon],id)
 // 首发预蓄满，模拟接敌前已有的电量。其后蓄能枪等满蓄再发，其他枪持续开火。
 if(id===5)s.charge=arsenal.chargeTime
 s.begin()
 let burst=0
 for(let tick=0;tick<60*25&&e.hp>0&&s.mode!=='lost';tick++){
   // 接敌前途经里程可能触发升级。实战用枪已满星，始终只补未使用的副枪。
   while(s.mode==='rogue')assert(s.rogueInput(0))
   assert.equal(s.mode,'play')
   if((!single||!s.fired)&&(id!==5||s.charge>=arsenal.chargeTime)){
     s.aim(e.x-s.p.x,e.y-s.p.y,40)
     if(single||id===5)s.off()
   }
   s.tick(1/60)
   if(tick<18)burst=e.max-e.hp
   if(single&&!s.shots.length)break
 }
 assert(s.fired>0)
 if(single){
   assert.equal(s.fired,1)
   return e.max-e.hp
 }
 const first=simulate(type,id,build,true)
 const status=e.hp>0?(s.mode==='lost'?'落败':'超时'):s.fired===1?'一枪':first===e.max?'单发可击败':s.elapsed<1?'不到一秒':'击败'
 return [s.route.name,s.units[type][0],e.max,builds[build][0],weapons[id].name,first,burst,s.fired,s.elapsed.toFixed(2),s.hits,e.hp,status]
}
console.log('站桩跟枪，沿航道间距 '+gap+'。九星含本枪五级改装，蓄能枪首发预蓄满。首发单独测试至子弹回收，前0.3秒按连续开火统计。')
console.log('关卡\t精英\t生命\t配装\t武器\t首发扣血\t前0.3秒\t开枪数\t耗时秒\t受击\t剩余生命\t结果')
for(const type of [10,11])for(const i of builds.keys())for(const id of [4,5,2,0,1,3,6])
 console.log(simulate(type,id,i).join('\t'))
