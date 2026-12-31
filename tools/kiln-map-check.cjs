'use strict'
// node tools/kiln-map-check.cjs。使用离线临时存档，重走 3-1 到 3-8 的真实关卡生成入口。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {routes}=require('../minigame/voyage')
const {base,pos}=require('../minigame/channels')
const {hasTransit}=require('../minigame/chapters')
const {audit}=require('./studio/route-audit.cjs')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function spawn(level,seed){
 const mem={'harbor-v1-last':level,'harbor-v1-open':17,'harbor-v1-guide':'off','harbor-v1-taught':11,'harbor-v1-intros':127}
 const s=create({read:k=>mem[k],write:(k,v)=>{mem[k]=v;return true},rogueStart:{mode:'stage',level,seed}})
 const {sea}=s,tag='3-'+(level-9)+' 种子 '+seed+' '
 assert.equal(s.route.chapter.id,3)
 assert.equal(s.route.number,level-9)
 assert.equal(s.relics.length,1,tag+'每关一件固定藏品')
 assert.ok(distance(s.relics[0],sea.branches[0].room)<1,tag+'藏品没有随侧舱重投影')
 assert.equal(Boolean(s.boss),level===13||level===17,tag+'首领关错位')
 assert.ok(sea.main.some(e=>e.r>=160)&&sea.main.some(e=>e.r<90),tag+'检查宽窄段')
 if(s.boss){
   const e=sea.main[sea.main.length-1]
   assert.ok(e.len>=1024&&e.uy===1,tag+'首领闸道')
 }
 const elites=s.enemies.filter(e=>e.type>=10)
 assert.ok(elites.length>0,tag+'缺少精英敌人')
 for(const enemy of elites){
   const {edge,u}=sea.locate(enemy)
   assert.ok(edge.kind==='main'&&edge.r>=150&&u>200,tag+'精英敌人跑道')
   assert.ok(enemy.gun==null&&enemy.elite,tag+'精英敌人应使用自己的攻击')
 }
 for(const cut of sea.cuts){
   assert.notEqual(cut.b,sea.end,tag+'捷径不能直接撞到舱侧')
   const e=cut.parts[0],net=s.walls.find(w=>w.axis===e)
   assert.ok(net&&distance(net,e.a)>140&&distance(net,e.b)>22,tag+'捷径入口无冲刺空间')
   for(const side of [-1,1]){
     const p=pos(e,cut.netDistance,(net.half+15)*side)
     assert.ok(!base(s,p.x,p.y,12),tag+'拦网旁不可直接绕行')
   }
 }
 return s
}
const project={stages:routes,spawn,use:key=>require('../minigame/'+key)}
for(let level=10;level<18;level++){
 if(level>10){
   assert.equal(routes[level-1].to,routes[level].from)
   assert.equal(hasTransit(level),level===13||level===15)
 }
 const signature=s=>s.sea.nodes.map(p=>[p.x,p.y])
 assert.deepEqual(signature(spawn(level,123462)),signature(spawn(level,123462)))
 assert.notDeepEqual(signature(spawn(level,123462)),signature(spawn(level,564231)))
 const a=audit(project,level,123441,100)
 assert.equal(a.passed,100,JSON.stringify(a.rows.filter(r=>r.status!=='ok').slice(0,2)))
}
console.log('PASS 第三章 800 张随机航线，含三片区域、休息站、捷径网、宽窄段、侧舱、两处首领闸道与精英敌人')
