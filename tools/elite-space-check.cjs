'use strict'
// node tools/elite-space-check.cjs。按原始模板和随机航线检查精英出生位、侧游空隙及补给避让。
const assert=require('node:assert/strict')
const game=require('./studio/project.cjs').project()
const {base,chart,pos}=game.use('./channels')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const seeds=[null,122806,130408,160816,...Array.from({length:32},(_,i)=>100000+7907*i)]
let count=0
for(let level=10;level<18;level++)for(const seed of seeds){
 const s=game.spawn(level,seed)
 const elites=s.enemies.filter(e=>e.type>=10)
 assert(elites.length)
 for(const e of elites){
   const tag='3-'+(level-9)+' / '+(seed||'模板')+' / '+s.units[e.type][0]
   const {edge,u}=s.sea.locate(e)
   const off=(e.y-edge.a.y)*edge.ux-(e.x-edge.a.x)*edge.uy
   assert(base(s,e.x,e.y,e.r,'enemy'),tag+' 出生点越界')
   assert(edge.kind==='main'&&edge.r-Math.abs(off)-e.r>=2*s.p.r,tag+' 两侧应留出可游过的空隙')
   assert(s.enemies.every(o=>o===e||distance(e,o)>=e.r+o.r),tag+' 敌人重叠')
   assert(s.items.every(o=>o.hidden||distance(e,o)>=e.r+24),tag+' 遮住补给')
   for(let step=0;step<=(e.type===10?220:0);step+=5){
     const p=pos(edge,u-step,off)
     assert(base(s,p.x,p.y,e.r,'enemy'),tag+' 车道过窄')
     assert(s.barrels.every(o=>distance(o,p)>=e.r+o.r),tag+' 炸药桶挡路')
   }
   count++
 }
}
// 创作台可把水道半宽缩至 42。中心线能通过投递员，也不能放行超出宽度的精英。
const narrow=chart({level:10,startY:0,walls:[]},{path:[[0,0],[600,0,42]],halls:[],branches:[],cuts:[]})
const p=narrow.at(300)
assert(narrow.water(p.x,p.y,13))
for(const type of [10,11])assert(!narrow.water(p.x,p.y,game.units[type][2]))
console.log('PASS',seeds.length*8,'张航线，',count,'处精英出生位、补给、车道及狭道碰撞')
