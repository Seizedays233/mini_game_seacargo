'use strict'
// node tools/route-audit-check.cjs [每关样本数=100] [首个种子=100000]
// 和创作台相同的内存沙箱，既测正式关卡，也用故障样本验证每种提示。
const assert=require('node:assert/strict')
const {project}=require('./studio/project.cjs')
const {audit}=require('./studio/route-audit.cjs')
const [count=100,first=100000]=process.argv.slice(2).map(Number)
const game=project({})
let passed=0,warned=0,schools=0
for(const {level,name} of game.stages){
 const batch=audit(game,level,first,count)
 assert.equal(batch.rows.length,count)
 assert.equal(batch.passed+batch.errors+batch.warnings,count)
 const issues=batch.rows.filter(r=>r.status==='error')
 assert.equal(batch.errors,issues.length)
 assert.equal(batch.errors,0,name+' '+JSON.stringify(issues.slice(0,3)))
 for(const row of batch.rows){
   assert(row.length>0&&row.enemies>0&&row.maxGap>0)
   if(level>=5&&level<10)assert(row.schools>0)
   assert(row.enemies>=5*row.schools)
   schools+=row.schools
 }
 passed+=batch.passed;warned+=batch.warnings
 if(batch.warnings)console.log(name,'建议复核',batch.rows.filter(r=>r.warnings.length).map(r=>r.seed))
}
const sample=audit(game,8,999999,3)
assert.deepEqual(sample.rows.map(r=>r.seed),[999999,100000,100001])
assert.deepEqual(sample,audit(game,8,999999,3))
for(const args of [[-1,123456,1],[game.stages.length,123456,1],[1,99999,1],[1,1000000,1],[1,123456,101],[1,123456,0],[1,123456,1.5]])
 assert.throws(()=>audit(game,...args),{status:400})
function inspect(level,change){
 const instance={...game,spawn(l,seed){
   const s=game.spawn(l,seed)
   change(s)
   return s
 }}
 return audit(instance,level,100000,1).rows[0]
}
const box=w=>s=>{
 const {x,y}=s.sea.at(235)
 s.walls.push({k:'cargo',x:x-w/2,y:y-w/2,w,h:w})
}
assert.equal(inspect(1,box(32)).errors.length,0)
assert.match(inspect(1,box(340)).errors.join(),/未找到通路/)
assert.match(inspect(1,s=>{s.items.push({kind:'gun',gun:0,x:200000,y:200000})}).errors.join(),/增益宝箱无法靠近拾取.*增益宝箱的旧版编号无效/)
assert.match(inspect(3,s=>{s.items=s.items.filter(o=>o.kind!=='tank')}).warnings.join(),/氧气/)
assert.match(inspect(0,s=>{s.items.push({...s.items[0]})}).warnings.join(),/重叠/)
assert.match(inspect(1,s=>{s.items.push({...s.items[0],hidden:true,trigger:'lost',guardId:-999})}).errors.join(),/守卫/)
assert.match(inspect(2,s=>{s.boss=null}).errors.join(),/首领入场/)
assert.match(inspect(5,s=>{s.lure=null}).errors.join(),/万响掠影/)
assert.match(inspect(8,s=>{s.lure.crossAt=0}).errors.join(),/诱灯伏击/)
assert.match(inspect(9,s=>{s.lure.x+=10000}).errors.join(),/万响开场/)
assert.match(inspect(5,s=>{s.enemies.find(e=>e.type===5).schoolId=null}).errors.join(),/未入群/)
assert.match(inspect(5,s=>{s.enemies.find(e=>e.type===5).schoolId='lonely'}).errors.join(),/鱼群数量异常/)
const firstRow=inspect(5,()=>{})
const zero=inspect(5,s=>{
 const id=s.enemies.find(e=>e.type===5).schoolId
 for(const e of s.enemies)if(e.schoolId===id)e.schoolId=0
})
assert.deepEqual(zero,firstRow)
assert.match(inspect(1,s=>{
 for(let i=0;i<12;i++)s.enemies.push({...s.enemies[0]})
}).warnings.join(),/组敌人/)
assert.match(inspect(5,s=>{
 const fish=s.enemies.find(e=>e.type===5)
 for(let i=0;i<24;i++)s.enemies.push({...fish,schoolId:'test-'+Math.floor(i/8),schoolSize:8})
}).warnings.join(),/鱼群过密/)
const outside={x:-9999,y:-9999,w:80,h:80,entries:[{kind:'gun',min:1,max:1}]}
const zones=project({maps:{1:{zones:{'zone-outside':outside}}}})
assert.match(audit(zones,1,424242,1).rows[0].warnings.join(),/zone-outside/)
const partial=audit({...game,spawn(l,k){
 if(k===234567)throw Error('种子生成失败')
 return game.spawn(l,k)
}},1,234567,2)
assert.equal(partial.errors,1)
assert(partial.rows[1].length>0)
const draft={maps:{1:{objects:{'new-big':{kind:'wall',x:0,y:-265,w:350,h:350}}}}}
const before=JSON.stringify(draft)
assert.equal(audit(project(draft),1,424242,1).errors,1)
assert.equal(JSON.stringify(draft),before)
assert.equal(audit(game,1,424242,1).errors,0)
console.log('随机航线体检通过',passed+' 张正常，'+warned+' 张有建议，'+schools+' 群雪鳞鱼。')
