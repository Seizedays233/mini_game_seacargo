'use strict'
const {pos}=require('./channels')

// 每项为沿所在水道的里程、横向偏移。支路与捷径从各自入口起算。
// 数组顺序用于恢复本局的引爆状态。新增点位时在对应关卡末尾追加。
const sites=[[],[],[
  [490,-81],[4510,-79],[610,-58,'branches',0]
],[
  [3060,57],[5680,75],[8390,-70],[658,-52,'cuts',0],[1156,-46,'branches',0]
],[
  [1680,-71],[4100,71],[5620,-58],[7730,74],[910,49,'cuts',1],[1225,-43,'branches',0]
]]
module.exports=function placePowder(s){
  const {sea}=s
  s.barrels=sites[s.level].map(([d,off,kind,i])=>{
    if(!kind)return {...sea.at(d,off),r:14,inCut:false}
    const route=sea[kind][i]
    const edge=route.parts.find(e=>d>=e.offset&&d<e.offset+e.len)
    return {...pos(edge,d-edge.offset,off),r:14,inCut:kind==='cuts'}
  })
}
