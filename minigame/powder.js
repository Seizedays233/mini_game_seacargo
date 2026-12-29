'use strict'
const channels=require('./channels')
const {pos}=channels
const {units}=require('./voyage')
const studioMap=require('./studio-map')
const {variedSlot,crateGap}=require('./arsenal')
const {flankLanes}=require('./shoal')
const near=(a,b,r)=>(a.x-b.x)**2+(a.y-b.y)**2<r*r
const spurIndex=new WeakMap()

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
],
// 青花茶具沿线的炸药桶仅靠边布置，重载车鲎的跑道和首领闸道保持畅通。
 [[2890,-72],[3560,80]],
 [[2140,79],[4740,-77],[6300,83]],
 [[2310,-96],[4280,112],[6880,82]],
 [[1960,-90],[3090,76]],
 [[1370,78],[4650,-88],[7450,-86]],
 [[2330,-107],[3940,75],[7860,-86]],
 [[550,73],[3040,90],[5910,-89],[7510,88]],
 [[1370,77],[2330,-88],[5140,-76]]
]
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
  // 地图变形会重建支路，岔口的箱子还可能被投影到主路。仅记录原生随机图的侧舱箱。
  if(s.level>=10&&s.rogue?.seed&&!studioMap.revision(s.level))for(const box of s.items){
    if(box.kind!=='gun'||box.hidden||box.extra)continue
    const branch=sea.locate(box).edge.branch
    if(branch)spurIndex.set(box,sea.branches.indexOf(branch))
  }
}
// 岔口一屏挤了四箱时，三种武器不够分。仅把这只随机侧舱箱往舱内让一小段。
function moveSpurCrate(s,box,placed){
  const {edge,u,along}=s.sea.locate(box),branch=s.sea.branches[spurIndex.get(box)]
  const space=(p,gun)=>Math.min(crateGap,...placed.filter(t=>t.gun===gun).map(t=>Math.hypot(t.x-p.x,t.y-p.y)))
  let best=space(box,box.gun)
  if(best===crateGap)return
  const initial=box.gun
  function tryPosition(p,follow=false){
    const target=s.sea.locate(p).edge
    if(follow?target.branch!==branch:target!==edge)return false
    if(!clear(s,p,16)||s.items.some(t=>t!==box&&near(t,p,66))||
      s.barrels.some(t=>near(t,p,75))||s.enemies.some(e=>near(e,p,e.r+26)))return false
    const gun=variedSlot({...p,gun:initial},placed),score=space(p,gun)
    if(score<=best)return false
    Object.assign(box,p,{gun})
    best=score
    return best===crateGap
  }
  if(edge.kind!=='main')for(let d=u+25;d<=Math.min(u+240,edge.len-32);d+=25)for(const off of [0,31,-31,46,-46]){
    if(tryPosition(pos(edge,d,off)))return
  }
  // 第三章的短侧舱有时在转弯后才有空位。沿同一支路细查，不跨到主路或捷径。
  if(!branch)return
  const start=edge.branch===branch?along:0
  for(let d=start+10;d<=Math.min(start+350,branch.len-32);d+=10){
    const p=branch.at(d)
    if(s.pumps.some(t=>near(t,p,57))||s.sea.zones?.some(t=>near(t,p,68)))continue
    if(tryPosition(p,true))return
  }
}
function spreadCrates(s){
  // 所有投影、随机偏移完成后再看实际距离。手工锁定优先，岔路让主路，重玩补给让原箱。
  const ordered=[[],[],[],[]],placed=[]
  for(const o of s.items){
    if(o.kind!=='gun'||o.gone||o.dropped)continue
    const bonus=o.extra||o.hidden||s.relics.some(a=>a.gone&&a.x===o.x&&a.y===o.y)
    const side=spurIndex.has(o)||s.sea&&s.sea.locate(o).edge.kind!=='main'
    ordered[o.fixedGun?0:bonus?3:side?2:1].push(o)
  }
  for(const group of ordered)for(const box of group){
    if(!box.fixedGun){
      box.gun=variedSlot(box,placed)
      if(group===ordered[2]&&s.rogue?.seed&&box.spread==null)moveSpurCrate(s,box,placed)
    }
    placed.push(box)
  }
}
function clear(s,p,r){
  if(!channels.base(s,p.x,p.y,r,'enemy'))return false
  for(const w of s.walls){
    if(w.axis){
      const dx=p.x-w.x,dy=p.y-w.y
      if(Math.abs(dx*w.axis.ux+dy*w.axis.uy)<r+w.thick&&Math.abs(dx*w.axis.uy-dy*w.axis.ux)<r+w.half)return false
    }else{
      const dx=Math.max(w.x-p.x,p.x-w.x-w.w,0),dy=Math.max(w.y-p.y,p.y-w.y-w.h,0)
      if(dx*dx+dy*dy<r*r)return false
    }
  }
  return true
}
// 拐角不能隔墙炸到另一条水道。候选点沿引爆方向多检查几处，不能卡在网、墙或门框后。
function openBlast(s,b,p){
  for(let i=1;i<8;i++){
    if(!clear(s,{x:b.x+(p.x-b.x)*i/8,y:b.y+(p.y-b.y)*i/8},2))return false
  }
  return true
}
function guard(s,b,index,lanes){
  const {edge,d,remain}=s.sea.locate(b),{ux,uy}=edge
  if(d<350||remain<(s.boss?695:215)||s.lure&&near(s.lure,b,305))return
  const fish=s.level>=5&&s.level<8,type=fish?5:s.level===8?8:s.level===9?9:0,[,hp,r]=units[type]
  const side=(b.y-edge.a.y)*ux-(b.x-edge.a.x)*uy<0?-1:1
  const lane=o=>o.branch||o.cut||null
  const same=p=>lane(s.sea.locate(p).edge)===lane(edge)
  // 把已有的近战守卫留在桶边，已持枪、拉索、开壳或带特殊动作的守卫仍走自己的行为。
  const sentries=s.enemies.filter(e=>e.gun==null&&[0,1,3,5,8,9].includes(e.type)&&!e.training&&
    near(e,b,83)&&same(e)&&openBlast(s,b,e))
  for(const e of sentries)e.barrelGuard=index
  const need=(edge.r>=120&&s.level>=10?3:2)-sentries.length
  if(need<=0)return
  const slots=[]
  // 新兵优先站在桶后侧，留出来路的直射角和对面的绕行空间。
  for(const [step,off] of [[36,0],[1,-37],[42,-40],[8,38],[69,12],[62,-32],[31,-65],[45,44],
    [-27,-41],[-26,37],[76,-16],[7,-71],[58,-53],[29,68],[-44,-58],[-45,48]]){
    const p={x:b.x+ux*step-uy*off*side,y:b.y+uy*step+ux*off*side}
    if(lanes.some(t=>Math.abs((p.x-t.x)*t.ux+(p.y-t.y)*t.uy)<112&&
      Math.abs((p.y-t.y)*t.ux-(p.x-t.x)*t.uy)<32))continue
    if(!clear(s,p,r+3)||!same(p)||!openBlast(s,b,p)||near(s.home,p,218)||near(s.goal,p,218)||
      s.lure&&near(s.lure,p,390)||
      s.enemies.some(e=>near(e,p,e.r+r+6))||slots.some(t=>near(t,p,2*r+6))||
      s.items.some(t=>near(t,p,r+20))||s.pumps.some(t=>near(t,p,r+30))||
      s.barrels.some(t=>near(t,p,r+t.r+5))||s.sea.zones?.some(z=>near(z,p,r+35)))continue
    slots.push(p)
    if(slots.length>=(fish?5:need))break
  }
  // 海沟内的雪鳞鱼不能落单。先补到就近的鱼群，空旷位置才单独放一个小群。
  // 优先使用已有的跟随鱼，不挪动原布点的持枪鱼、领队和创作台手工守卫。
  if(fish)for(const e of s.enemies){
    if(sentries.length>=2||!slots.length)break
    if(!e.schoolMate||e.barrelGuard!=null||!near(e,b,180)||!same(e)||e.areaId)continue
    const p=slots[0]
    if(!s.enemies.every(q=>q.schoolId!==e.schoolId||near(p,q,235)))continue
    Object.assign(e,p,{ox:p.x,oy:p.y,barrelGuard:index})
    slots.shift();sentries.push(e)
  }
  const left=fish?2-sentries.length:need
  if(!left||!slots.length)return
  const school=fish&&s.enemies.find(e=>e.type===5&&!e.areaId&&e.schoolSize<8&&same(e)&&near(e,b,146)&&
    s.enemies.every(q=>q.schoolId!==e.schoolId||slots.slice(0,left).every(p=>near(p,q,235))))
  const count=school?Math.min(left,8-school.schoolSize,slots.length):slots.length
  if(fish&&!school&&count<5)return
  if(school)for(const e of s.enemies)if(e.schoolId===school.schoolId)e.schoolSize+=count
  for(let j=0;j<count;j++){
    const p=slots[j],mate=fish&&(!!school||j>0)
    const health=mate?Math.max(1,Math.round(hp*.43)):fish?hp:Math.ceil(hp*.5)
    const unit={...p,ox:p.x,oy:p.y,type,r,hp:health,max:health,id:8000+index*5+j,inCut:!!b.inCut,
      angle:edge.angle+Math.PI,state:'rest',phase:0,wait:j*.22,freeze:0,flash:0,group:-1,
      powderMate:true,powderBubble:j===0&&!mate,barrelGuard:index}
    if(fish)Object.assign(unit,{schoolId:school?school.schoolId:'barrel-'+index,
      schoolSize:school?school.schoolSize:count,schoolMate:mate})
    s.enemies.push(unit)
  }
}
module.exports.finish=function finish(s){
  spreadCrates(s)
  if(s.sea&&s.barrels.length){
    const lanes=flankLanes(s)
    s.barrels.forEach((b,i)=>guard(s,b,i,lanes))
  }
}
module.exports.hold=function hold(s,e,dx,dy,dist){
  const b=s.barrels[e.barrelGuard]
  if(!b||b.gone||e.hp<e.max||(!b.fuse&&(dist<86||near(b,s.p,119)))){
    delete e.barrelGuard
    return false
  }
  // 等玩家走近或先开火。引信点燃后仍在原地，给远射清场留足时间。
  e.angle=Math.atan2(dy,dx)
  return true
}
