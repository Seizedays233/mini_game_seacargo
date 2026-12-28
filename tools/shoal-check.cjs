'use strict'
// 用真实建图、输入帧、首领计时和复活快照检查雪鳞鱼。不写本地存档。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {base}=require('../minigame/channels')
const {capture,restore}=require('../minigame/rescue-snapshot')
const {build}=require('../minigame/shoal')
const samples=Number(process.argv[2]||24)
assert(Number.isInteger(samples)&&samples>0)
function start(level,extra={}){
 const mem={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-last':level,'harbor-v1-intros':127}
 return create({read:k=>mem[k],write:(k,v)=>{mem[k]=v;return true},...extra})
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const fish=s=>s.enemies.filter(e=>e.type===5)
const signature=s=>fish(s).map(e=>[e.id,e.schoolId,e.schoolSize,e.x,e.y,e.hp,e.gun,!!e.schoolBubble])
const counts=[0,0,0,0]
function check(s){
 const schools=new Map()
 assert.equal(new Set(s.enemies.map(e=>e.id)).size,s.enemies.length)
 for(const e of fish(s)){
   assert(e.schoolId!=null)
   if(!schools.has(e.schoolId))schools.set(e.schoolId,[])
   schools.get(e.schoolId).push(e)
   if(!e.schoolMate)continue
   assert.equal(e.group,-1);assert(e.gun==null)
   assert(base(s,e.x,e.y,e.r,'enemy'))
   assert(s.enemies.every(t=>t===e||distance(t,e)>=e.r+t.r))
   assert.equal(e.hp,e.max)
   assert(e.hp<=10)
   if(s.level===8)assert(distance(s.lure,e)>=390)
 }
 assert(schools.size>0)
 for(const [id,g] of schools){
   assert(g.length>=5&&g.length<=8,[s.level,s.rogue?.seed,id,g.length].join('/'))
   counts[g.length-5]++
   assert(g.every(e=>e.schoolSize===g.length))
   assert(g.filter(e=>e.schoolBubble).length<=1)
   assert(g.some(e=>!e.schoolMate))
   for(const a of g)assert(g.every(b=>distance(a,b)<260),'鱼群过于分散 '+id)
 }
}
for(let level=0;level<10;level++){
 const classic=start(level)
 if(level<5){assert.equal(fish(classic).length,0);continue}
 check(classic)
 const fixed=signature(classic)
 classic.stamps[level]=1
 assert(classic.reset(level,false,true));assert(classic.challenge)
 check(classic);assert.deepEqual(signature(classic),fixed)
 const template=start(level,{studioTemplate:true})
 assert(fish(template).every(e=>e.schoolId==null))
 for(let i=0;i<samples;i++){
   const seed=100000+(i*7919)%900000
   const s=start(level,{rogueStart:{mode:'stage',level,seed}})
   check(s)
   if(i<3){
     const initial=signature(s)
     assert(s.reset(level,false,false,'ready','retry'))
     assert.deepEqual(signature(s),initial)
   }
 }
}
assert(counts.every(n=>n>0))
// 现有鱼点指定数量时不重复分群，区域新增的鱼可反查区域。包括无 sea 的教学直道。
for(const level of [0,5]){
 for(const n of [5,6,7,8]){
   const s=start(level,{studioTemplate:true})
   const lead=level===5?fish(s)[0]:{...fish(start(5,{studioTemplate:true}))[0],x:195,y:s.startY-1450}
   if(!level){lead.id=3100;s.enemies.push(lead)}
   Object.assign(lead,{schoolSize:n,areaId:'demo'})
   build(s);build(s)
   const g=fish(s).filter(e=>e.schoolId===lead.schoolId)
   assert.equal(g.length,n)
   assert(g.every(e=>e.areaId==='demo'))
   assert.equal(g.filter(e=>e.schoolMate).length,n-1)
   if(level)assert(fish(s).some(e=>e.schoolId!==lead.schoolId&&distance(lead,e)<100))
 }
}
// 在原本就有守卫的鱼点叠加一个区域。八条必须全归新区域，不能借用原有守卫。
{
 const config=require('../minigame/studio-data'),previous=config.maps
 try{
   const zone={x:-18,y:935,w:300,h:300,entries:[{kind:'enemy',type:5,min:1,max:1,schoolSize:8}]}
   config.maps={...previous,6:{zones:{'zone-fish':zone}}}
   const s=start(6,{rogueStart:{mode:'stage',level:6,seed:123456}})
   const g=fish(s).filter(e=>e.areaId==='zone-fish')
   assert.equal(g.length,8)
   assert(g.every(e=>e.schoolId===g[0].schoolId))
   assert.equal(s.mapNotices.length,0)
 }finally{if(previous)config.maps=previous;else delete config.maps}
}
// 挤不下最低五条时跳过整群并给出布防提示，手工绑定的掉落守卫则保留。
for(const bound of [false,true]){
 const s=start(5,{studioTemplate:true}),lead=fish(s)[0]
 Object.assign(lead,{schoolSize:8,areaId:'zone-packed',group:-1})
 s.enemies=[lead]
 s.walls=[{x:lead.x-500,y:lead.y-500,w:1000,h:1000}]
 s.items=bound?[{guardId:lead.id,x:lead.x,y:lead.y}]:[]
 build(s)
 assert.equal(fish(s).length,bound?1:0)
 assert(s.mapNotices.some(m=>m.includes('zone-packed')))
}
// 实际 tick 中同群分批冲刺。取前五秒，不让玩家开枪，确认队列会轮换。
{
 const s=start(5)
 s.begin()
 const first=fish(s)[0]
 s.enemies=fish(s).filter(e=>e.schoolId===first.schoolId)
 Object.assign(s.p,s.sea.at(380),{inv:9})
 s.protected=false
 const rushed=new Set()
 for(let i=0;i<300;i++){
   s.tick(1/60)
   const busy=s.enemies.filter(e=>e.state==='flank'||e.state==='rush')
   assert(busy.length<=2)
   for(const e of busy)if(e.state==='rush')rushed.add(e.id)
 }
 assert(rushed.size>=3)
 const copy=start(5)
 assert(restore(copy,capture({...s,mode:'lost'})))
 assert.deepEqual(signature(copy),signature(s))
}
// 两场海沟首领战都在第一次舱灯提示后派一群。第二次计时到点不叠怪。
for(const level of [7,9]){
 const s=start(level,{bossPreview:level+1,previewRun:true,phasePreview:(s,awake)=>{
   if(s.boss.state==='ambush')awake(true)
   return true
 }})
 s.begin()
 for(let i=0;i<95;i++)s.tick(1/60)
 check(s)
 assert.equal(s.enemies.length,5)
 assert(s.enemies.every(e=>e.reinforcement&&!e.schoolBubble))
 assert.equal(s.enemies.filter(e=>e.gun!=null).length,1)
 s.boss.spawn=.01;s.tick(1/60)
 assert.equal(s.enemies.length,5)
}
console.log('PASS 主线、挑战、教学直道、手动鱼点、增援、冲锋和读档；种子地图 '+samples*5+' 张，5/6/7/8 条各有 '+counts.join('/')+' 群')
