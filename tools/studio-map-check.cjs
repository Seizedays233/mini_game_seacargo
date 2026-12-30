'use strict'
// node tools/studio-map-check.cjs。只在当前测试进程替换配置，磁盘上已同步版本保持原样。
const assert=require('node:assert/strict')
const path=require('node:path')
const game=path.resolve(__dirname,'../minigame')+path.sep
function instance(maps){
 for(const file of Object.keys(require.cache))if(file.startsWith(game))delete require.cache[file]
 const id=require.resolve('../minigame/studio-data')
 require.cache[id]={exports:{maps},loaded:true}
 const editor=require('../minigame/studio-map')
 editor.validate(maps)
 const create=require('../minigame/core')
 const rescue=require('../minigame/rescue-snapshot')
 function level(i,picks,studioTemplate=false){
   const local={'harbor-v1-open':9,'harbor-v1-last':i,'harbor-v1-guide':'off','harbor-v1-arsenalBits':7,
     'harbor-v1-intros':127,'harbor-v1-workshop':JSON.stringify({picks:[picks,picks]})}
   const s=create({read:key=>local[key],write:(k,v)=>local[k]=v,random:()=>.4,studioTemplate})
   assert.equal(s.level,i)
   return s
 }
 return {level,template:i=>level(i,undefined,true),rescue,...editor}
}
const find=(a,id)=>a.find(o=>o.id===id)
const base=instance({})
const models=Array.from({length:10},(_,i)=>base.describe(base.template(i)))
const maps={}
for(const m of models){
 assert.deepEqual(m.start,{x:0,y:0})
 assert.deepEqual(m.warnings,[])
 for(const array of [m.objects,m.nodes])assert.equal(new Set(array.map(o=>o.id)).size,array.length)
 for(const e of m.edges){assert(find(m.nodes,e.a));assert(find(m.nodes,e.b))}
 assert(m.objects.some(t=>t.kind==='relic'))
 const first=find(m.nodes,'m1')
 const dir=m.level?(first.lockX?{x:0,y:Math.sign(first.y)}:{x:Math.sign(first.x),y:0}):{x:0,y:-1}
 const delta=m.level?{nodes:{m1:{x:first.x+dir.x*30,y:first.y+dir.y*30,r:123},
   's0-0':{r:97},'c0-0':{r:86}}}:{nodes:{}}
 const remove=m.objects.find(t=>t.kind==='enemy'&&!t.locked)
 const relic=m.objects.find(t=>t.kind==='relic')
 const point=dist=>({x:dir.x*dist,y:dir.y*dist})
 maps[m.level]={...delta,objects:{
   [remove.id]:null,
   [relic.id]:point(224),
   'new-guard':{kind:'enemy',type:5,gun:3,...point(266)},
   'new-barrel':{kind:'barrel',...point(174)},
   'new-tank':{kind:'tank',...point(200)},
   'new-crate':{kind:'gun',gun:2,...point(285)}
 }}
}
maps[0].objects.w0={x:-135,y:-150,w:76,h:70}
maps[0].objects.i0={x:7,y:-990}
maps[0].objects.i1={x:18,y:-1924}
maps[5].objects.e2={type:8,gun:2,x:17,y:512}
const edited=instance(maps)
for(const [i,m] of models.entries()){
 const template=edited.template(i),d=edited.describe(template),o=d.objects
 const s=edited.level(i),guards=s.enemies.filter(e=>!e.schoolMate&&!e.powderMate)
 assert(!template.enemies.some(e=>e.schoolMate||e.powderMate))
 assert(s.enemies.some(e=>e.schoolMate))
 assert.equal(guards.length,template.enemies.length)
 assert.deepEqual(d.warnings,[])
 if(i){
   assert.equal(s.sea.main[0].r,123)
   assert.equal(s.sea.branches[0].parts[0].r,97)
   assert.equal(s.sea.cuts[0].parts[0].r,86)
   assert(Math.abs(s.sea.length-s.route.length)<1e-7)
   assert.equal(s.walls.find(w=>w.axis).axis,s.sea.cuts[0].parts[0])
   const tank=s.sea.branches[0].reserve
   if(tank)assert(s.items.includes(tank))
 }else{
   assert.equal(find(o,'w0').w,76)
   assert.equal(s.walls[0].x,22)
   assert.equal(s.items[0].y,s.startY-990)
 }
 assert.equal(guards.length,m.objects.filter(t=>t.kind==='enemy').length)
 assert.equal(guards.at(-1).gun,s.guns[3])
 assert.equal(find(o,'new-guard').gun,3)
 assert.equal(find(o,'new-crate').gun,2);assert.equal(find(o,'new-crate').name,'增益宝箱')
 assert.equal(find(o,'new-tank').kind,'tank')
 assert.equal(find(o,'new-barrel').kind,'barrel')
 const relic=s.relics[0]
 assert.equal(Math.hypot(relic.x-195,relic.y-s.startY),224)
 assert(s.items.includes(relic))
 const actual=edited.describe(s,{generated:true})
 s.begin()
 const snap=edited.rescue.capture({...s,mode:'lost'})
 assert(edited.rescue.valid(s,snap),'存档 '+i)
 assert(edited.rescue.restore(edited.level(i),snap),'恢复 '+i)
 assert(!base.rescue.valid(base.level(i),snap),'地图改版后不可套用旧现场')
 s.reset(i)
 assert.deepEqual(edited.describe(s,{generated:true}),actual,'重新出发 '+i)
 template.reset(i)
 assert.deepEqual(edited.describe(template),d,'底图重置 '+i)
 s.begin()
 for(let t=0;t<80;t++)s.tick(1/60)
}
// 绑定的是稳定布点编号。配置中掉落点早于守卫出现，也能在击败前后恢复快照。
{
 const local=instance({5:{objects:{
  'new-case':{kind:'gun',gun:2,x:0,y:580,trigger:'new-target'},
  'new-target':{kind:'enemy',type:0,gun:-1,x:0,y:450}
 }}})
 const s=local.level(5)
 const e=s.enemies.filter(t=>!t.schoolMate).at(-1),crate=s.items.find(t=>t.trigger)
 assert(crate.hidden&&crate.guardId===e.id)
 assert.equal(find(local.describe(s).objects,'new-case').trigger,'new-target')
 s.begin();s.enemies=[e]
 Object.assign(s.p,s.sea.at(315))
 s.aim(e.x-s.p.x,e.y-s.p.y,40)
 for(let i=0;i<54;i++)s.tick(1/60)
 s.off()
 assert.equal(e.hp,0)
 assert.equal(crate.hidden,false)
 const restored=local.level(5)
 assert(local.rescue.restore(restored,local.rescue.capture({...s,mode:'lost'})))
 assert.equal(restored.items.find(t=>t.trigger).hidden,false)
 console.log('PASS 指定守卫被击败后出现宝箱，复活后仍可见')
}
const mixed=edited.level(5,[1,6,5])
assert.equal(mixed.enemies.find(e=>e.id===2).gun,6)
assert.equal(mixed.enemies.find(e=>e.id===2).hp,mixed.units[8][1])
assert.equal(mixed.enemies.filter(e=>!e.schoolMate).at(-1).gun,5)
assert.equal(edited.describe(mixed).objects.find(o=>o.id==='e2').gun,2)
console.log('PASS 十关地形、支路、捷径、墙体、敌人增删、持枪换槽、藏品、补给、炸桶、重开与救援快照')
for(const invalid of [
 {1:{objects:{'new-dangling':{kind:'tank',x:0,y:-340,trigger:'e918'}}}},
 {0:{objects:{i0:{trigger:'e1'}}}},
 {10:{}},{0:{objects:{e0:null}}},{1:{nodes:{m0:{x:1}}}},{1:{nodes:{m1:{x:77}}}},
 {5:{nodes:{m2:{r:8}}}},{5:{nodes:{m2:{x:0,y:700}}}},{0:{objects:{i0:null}}},
 {3:{objects:{'new-bad':{kind:'enemy',x:1,y:2,type:6,gun:1}}}},
 {2:{objects:{'new-bad':{kind:'gun',gun:0,x:0,y:0}}}},
 {5:{objects:{'new-bad':{kind:'enemy',x:0,y:Infinity}}}},{9:{objects:{e999:{x:22}}}}
]){
 assert.throws(()=>instance(invalid).level(+Object.keys(invalid)[0]))
}
for(const c of [
 {w0:{x:0,w:350}},{i1:{y:-900}},{'new-out':{kind:'tank',x:2000,y:500}}
]){
 const e=instance({0:{objects:c}})
 assert(e.describe(e.level(0)).warnings.length)
}
console.log('PASS 教学目标保护、无效节点与属性拦截、越界及封路提示')
{
 const {project,checkJSON}=require('./studio/project.cjs')
 const zone={x:0,y:-840,w:3100,h:3100,entries:[
   {kind:'enemy',type:5,schoolSize:8,min:1,max:1},{kind:'gun',gun:2,min:1,max:1}
 ]}
 const p=project({maps:{6:{zones:{'zone-test':zone}}}})
 const base=p.inspect(6),a=p.inspect(6,123456)
 assert(!base.seed&&!base.objects.some(t=>t.areaId||t.schoolId))
 assert.equal(a.seed,123456)
 assert.deepEqual(a,p.inspect(6,'123456'))
 assert.notDeepEqual(a.nodes,p.inspect(6,654321).nodes)
 const added=a.objects.filter(t=>t.areaId==='zone-test')
 const fish=added.filter(t=>t.kind==='enemy'&&t.type===5)
 assert.equal(fish.length,8)
 assert(fish.every(t=>t.schoolId&&t.schoolId===fish[0].schoolId))
 assert(added.some(t=>t.kind==='gun'&&t.gun===2&&t.name==='增益宝箱'))
 // 既能载入旧版指定枪位的配置，也能生成新版没有枪位字段的宝箱。
 const current={...zone,entries:[{kind:'gun',min:1,max:1}]}
 const generated=project({maps:{6:{zones:{'zone-test':current}}}}).inspect(6,123456)
 assert(generated.objects.some(t=>t.areaId==='zone-test'&&t.kind==='gun'&&t.name==='增益宝箱'&&t.gun>0))
 assert(a.objects.every(t=>t.locked)&&a.nodes.every(n=>n.locked))
 assert.throws(()=>p.inspect(6,99999))
 assert.throws(()=>p.inspect(6,1000000))
 assert.throws(()=>checkJSON({maps:{6:{objects:[]}}}))
 assert.throws(()=>checkJSON({maps:{6:{zones:{'zone-test':{entries:[[]]}}}}}))
 console.log('PASS 创作台底图与实景隔离、同种子重放、布防区鱼群和固定宝箱、配置校验')
}

{
 const {project}=require('./studio/project.cjs')
 const {audit}=require('./studio/route-audit.cjs')
 const custom=project({maps:{
   0:{objects:{'new-crate':{kind:'wall',x:0,y:-1225,w:63,h:32}}},
   1:{objects:{e14:{chance:0},e13:{chance:0},'new-loot':{kind:'tank',x:0,y:-400,trigger:'e13'}}},
   8:{nodes:{m1:{x:-1220}}}
 }})
 const regular=project()
 for(const seed of [100000,123456,999999]){
   assert(custom.inspect(0,seed).objects.some(o=>o.id==='new-crate'&&o.w===63))
   const m=custom.inspect(1,seed)
   assert.deepEqual(m.nodes,regular.inspect(1,seed).nodes)
   assert(!m.objects.some(o=>o.id==='e14'))
   assert(m.objects.some(o=>o.id==='e13'))
   const world=custom.spawn(8,seed)
   assert.equal(world.sea.main[1].uy,1)
   assert.equal(world.sea.locate(world.lure).edge,world.sea.main[1])
 }
 assert.equal(audit(custom,8,123456,10).errors,0)
 assert.throws(()=>project({maps:{6:{objects:{e0:{chance:101}}}}}))
 assert.throws(()=>project({maps:{6:{objects:{e1:{schoolSize:4}}}}}))
 assert.throws(()=>project({maps:{6:{balance:{oxygen:'yes'}}}}))
 console.log('PASS 教学货箱投影、概率与绑定守卫、改模板后万响伏击仍在必经水道')
}
