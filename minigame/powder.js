'use strict'
const channels=require('./channels')
const {pos}=channels
const {units}=require('./voyage')
const studioMap=require('./studio-map')

// 每项为沿所在水道的里程、横向偏移。支路与捷径从各自入口起算。
// 数组顺序用于恢复本局的引爆状态。新增点位时在对应关卡末尾追加。
const sites=[[],[],[
  [490,-81],[4510,-79],[610,-58,'branches',0]
],[
  [3060,57],[5680,75],[8390,-70],[658,-52,'cuts',0],[1156,-46,'branches',0]
],[
  [1680,-71],[4100,71],[5620,-58],[7730,74],[910,49,'cuts',1],[1225,-43,'branches',0]
],[],[
  [1710,68],[3940,-77],[5730,77],[870,-43,'branches',0]
],[
  [2040,-71],[4020,72],[6850,-73],[960,45,'branches',0]
],[
  [1870,77],[4550,-76],[6150,71],[8460,-75],[1640,44,'branches',0]
],[
  [1540,69],[4330,-75],[7010,-76],[9250,78],[1430,-42,'branches',0]
]]
module.exports=function placePowder(s){
  const {sea}=s
  s.barrels=sites[s.level].map(([d,off,kind,i])=>{
    if(!kind)return {...sea.at(d,off),r:14,inCut:false}
    const route=sea[kind][i]
    const edge=route.parts.find(e=>d>=e.offset&&d<e.offset+e.len)
    return {...pos(edge,d-edge.offset,off),r:14,inCut:kind==='cuts'}
  })
  // 正常开局与复活校验都在原始布点完整后应用已同步的地图。
  studioMap.apply(s,channels,units)
}
