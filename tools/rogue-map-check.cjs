'use strict'
// node tools/rogue-map-check.cjs [每关种子数=32] [首个种子=100000] [步长=7919] [关卡编号=全部，取值1至10]
// 输入 1 123456 1 8 可单独复核第 2-3 关的 123456。只创建内存关卡，不写正式或试玩存档。
// 这是静态几何校验，拦网按可冲刺穿越处理。不模拟敌人压制、氧气消耗及动态陷阱。
const create=require('../minigame/core')
const workshop=require('../minigame/workshop')
const assert=require('node:assert/strict')
const {base,inside,routes}=require('../minigame/voyage')
const {pos,measure,charts}=require('../minigame/channels')
const {geometry}=require('../minigame/studio-map')
const [count=32,first=100000,stride=7919,only=0]=process.argv.slice(2).map(Number)
if(![count,first,stride,only].every(Number.isSafeInteger)||count<1||count>900000||
   first<100000||first>999999||stride<1||stride>899999||only<0||only>10){
  throw Error('node tools/rogue-map-check.cjs [N=32] [seed=100000] [stride=7919] [stage=0..10]')
}
const seeds=Array.from({length:count},(_,i)=>100000+(first-100000+i*stride)%900000)
if(new Set(seeds).size!==seeds.length)throw Error('步长与样本数产生重复种子，建议改用 7919')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)
const round=n=>Math.round(n*10)/10
const xy=p=>'('+round(p.x)+','+round(p.y)+')'
const at=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const segment=(p,e)=>pos(e,clamp((p.x-e.a.x)*e.ux+(p.y-e.a.y)*e.uy,0,e.len))
const same=(a,b)=>finite(a)&&finite(b)&&dist(a,b)<.001
const point=p=>[p.x,p.y]
function spawn(level,seed){
  const mem=new Map()
  const read=k=>mem.get(k),write=(k,v)=>{mem.set(k,v);return true}
  return create({rogueStart:{mode:'stage',level,seed},read,write,deviceRead:read,deviceWrite:write})
}
// 位置信息和布防分开序列化。忽略启动时钟、巡逻相位、对象引用和本地玩家 ID。
function signatures(s){
  const sea=s.sea
  const geometry=JSON.stringify([
    [s.home.x,s.home.y,s.home.ux,s.home.uy],[s.goal.x,s.goal.y,s.goal.ux,s.goal.uy],
    sea?.edges.map(e=>[e.kind,...point(e.a),...point(e.b),e.r]),
    sea?.halls.map(h=>[...point(h),h.r,h.kind]),
    s.walls.map(w=>[w.k,...point(w),w.w,w.h,w.thick,w.half,w.axis?.angle])
  ])
  const objects=JSON.stringify([
    s.enemies.map(e=>[...point(e),e.type,e.r,e.gun,e.group]),
    s.items.map(o=>[...point(o),o.kind,o.gun,o.hidden,o.gateSupply]),
    s.barrels.map(point),s.pumps.map(point),sea?.zones?.map(z=>[...point(z),z.kind,z.side]),
    s.lure&&point(s.lure),s.boss&&[s.boss.cx,s.boss.cy,s.boss.dir],
    s.pluginPickup&&point(s.pluginPickup)
  ])
  return {geometry,objects}
}
// 与 core.slide 的两种固定碰撞体一致。只把拦网视为可破障碍。
function hits(p,r,w){
  if(w.axis){
    const x=p.x-w.x,y=p.y-w.y,{ux,uy}=w.axis
    return Math.abs(x*ux+y*uy)<r+w.thick&&Math.abs(x*uy-y*ux)<r+w.half
  }
  return Math.hypot(p.x-clamp(p.x,w.x,w.x+w.w),p.y-clamp(p.y,w.y,w.y+w.h))<r
}
function clearSegment(a,b,ok){
  const steps=Math.max(1,Math.ceil(dist(a,b)/4))
  for(let i=0;i<=steps;i++)if(!ok(at(a,b,i/steps)))return false
  return true
}
// 少数装饰货箱会占用中线。中线确实碰撞时，在该条水道内寻找有足够净宽的旁路。
// 固定起止点，逐列检查 6px 间距的横向位置，避免把隔墙的另一条通路算作绕行。
function detour(e,r,ok){
  const lanes=Math.floor((e.r-r)/6),steps=Math.ceil(e.len/6)
  let prev=new Set([0])
  if(!ok(e.a)||!ok(e.b))return false
  for(let i=1;i<=steps;i++){
    const next=new Set(),side=i===steps?0:lanes
    for(let j=-side;j<=side;j++){
      const p=pos(e,e.len*i/steps,j*6)
      if(!ok(p))continue
      for(let k=j-1;k<=j+1;k++)if(prev.has(k)&&clearSegment(pos(e,e.len*(i-1)/steps,k*6),p,ok)){
        next.add(j);break
      }
    }
    if(!next.size)return false
    prev=next
  }
  return true
}
// 两条不共享路口的线段，检查相交及净间距。短弯道的共同邻接端点随后过滤。
function closest(a,b){
  const cross=a.ux*b.uy-a.uy*b.ux
  if(Math.abs(cross)>1e-8){
    const x=b.a.x-a.a.x,y=b.a.y-a.a.y
    const i=(x*b.uy-y*b.ux)/cross,j=(x*a.uy-y*a.ux)/cross
    if(i>0&&i<a.len&&j>0&&j<b.len)return {d:0,at:pos(a,i),cross:true}
  }
  let out={d:Infinity}
  for(const [p,e] of [[a.a,b],[a.b,b],[b.a,a],[b.b,a]]){
    const q=segment(p,e),d=dist(p,q)
    if(d<out.d)out={d,at:p,other:q}
  }
  return out
}
const issues=new Map()
let failedMaps=0,warnedMaps=0,attempted=0
function audit(s,classic,row,report){
  const {sea,home,goal,boss}=s,r=s.p.r
  const fail=(kind,msg)=>report('FAIL',kind,msg)
  const warn=(kind,msg)=>report('WARN',kind,msg)
  if(!sea||!sea.main?.length){fail('缺少随机水道','sea.main');return}
  if(s.level===0&&(sea.cuts.length||sea.branches.length))fail('首关包含岔路','捷径或支线不为空')
  if(s.level===4&&(sea.cuts.length!==3||sea.branches.length!==3||s.relics.length!==3))
    fail('三号塔支路或藏品缺失','应保留三条捷径、三个侧舱、三件地图藏品')
  if(!finite(home)||!finite(goal)||!same(s.p,home)||!inside(home,s.p.x,s.p.y)||!same(home,sea.start)||!same(goal,sea.end))
    fail('出生或终点错位','角色、舱门与水道端点不一致')
  const len=sea.main.reduce((sum,e)=>sum+dist(e.a,e.b),0)
  if(![len,sea.length,s.route.length].every(v=>Number.isFinite(v)&&Math.abs(v-classic)<.001)){
    fail('航程长度',round(classic)+' → '+round(len)+' / sea '+round(sea.length)+' / route '+round(s.route.length))
  }
  const fixed=s.walls.filter(w=>!w.gone&&w.k!=='net')
  const walls=(p,radius)=>fixed.some(w=>hits(p,radius,w))
  // 过门前按待机状态检查柱子。战后房间开放，使用核心的 dead 状态校验出门。
  const after=boss?{...s,boss:{...boss,state:'dead',active:false}}:s
  const swimmable=(p,world=after)=>finite(p)&&base(world,p.x,p.y,r,'player')&&!walls(p,r)
  for(const [name,cabin,e,sign] of [['起点',home,sea.main[0],1],['终点',goal,sea.main.at(-1),-1]]){
    if(!same(cabin,sign>0?e.a:e.b)||Math.abs(cabin.ux-sign*e.ux)>.001||Math.abs(cabin.uy-sign*e.uy)>.001)
      fail('舱门朝向',name+' '+xy(cabin))
    for(const offset of [0,-18,18]){
      const p={x:cabin.x-cabin.uy*offset,y:cabin.y+cabin.ux*offset}
      const q={x:p.x+120*cabin.ux,y:p.y+120*cabin.uy}
      if(!clearSegment(p,q,a=>swimmable(a)))fail('舱门净空',name+' 偏移 '+offset)
    }
  }
  if(boss){
    const b=boss,room={...s,boss:{...b,active:true,state:'fight'}}
    const entry=sea.at(sea.length-535)
    if(!swimmable(entry,s)||!swimmable(entry,room)||Math.abs(entry.x-b.cx)>.01||
       Math.abs(entry.y-b.cy+b.dir*170)>.01)fail('首领入场触发点',xy(entry))
    for(const [k,w] of [[-1,s],[1,after]]){
      const name=k<0?'入口':'出口'
      for(const dx of [-72,0,72]){
        const a={x:b.cx+dx,y:b.cy+k*b.dir*160}
        const z={x:a.x,y:b.cy+k*b.dir*232}
        if(!clearSegment(a,z,p=>swimmable(p,w)))fail('首领闸门受阻',name+' x偏移 '+dx)
      }
      for(const dx of [-128,128])if(base(w,b.cx+dx,b.cy+k*b.dir*197,r,'player'))
        fail('首领门柱失效',name+' x偏移 '+dx)
    }
  }
  const traces=[['主路',sea.main],...sea.branches.map((b,i)=>['支线'+(i+1),b.parts]),...sea.cuts.map((b,i)=>['捷径'+(i+1),b.parts])]
  const labels=new Map(),pass=[]
  for(const [name,edges] of traces){
    if(!edges.length){fail('空路线',name);continue}
    if(edges!==sea.main){
      const from=edges[0].a,to=edges.at(-1).b
      if(!sea.nodes.some(p=>same(p,from)))fail('分岔脱节',name+' 起点')
      if((name.startsWith('捷径')||edges[0].branch?.loop)&&!sea.nodes.some(p=>same(p,to)))fail('分岔脱节',name+' 终点')
    }
    for(let i=0;i<edges.length;i++){
      const e=edges[i],label=name+'#'+(i+1)
      labels.set(e,label)
      if(!finite(e.a)||!finite(e.b)||!Number.isFinite(e.len)||!Number.isFinite(e.r)||e.r<=r||e.len<1||
         e.len>50000||e.r>1000||Math.abs(e.len-dist(e.a,e.b))>.001||!same(e.b,pos(e,e.len))){
        fail('非法水道段',label);continue
      }
      if(i&&!same(e.a,edges[i-1].b))fail('水道中断',label)
      const n=Math.ceil(e.len/6)
      let blocked,alias=false
      for(let j=0;j<=n;j++){
        const p=pos(e,e.len*j/n)
        row.steps++
        const pre=boss&&edges===sea.main&&e.a.d+e.len*j/n<=sea.length-535
        if(!swimmable(p,pre?s:after)&&!blocked)blocked=p
        // 每约 24 px 核对最近线段投影。仅检查主路，分支上的折算里程允许与物理长度不同。
        if(edges===sea.main&&j%4===0){
          const nav=sea.locate(p),d=e.a.d+e.len*j/n
          if(!Number.isFinite(nav.d)||!Number.isFinite(nav.remain))fail('导航里程异常',label)
          if(!alias&&Math.abs(nav.d-d)>5){
            alias=true
            warn('导航投影跳跃',label+' '+round(d)+' → '+round(nav.d))
          }
          if(boss&&d<sea.length-545&&nav.remain<=535)fail('提前触发首领',label+' '+xy(p))
        }
      }
      if(blocked){
        const detail=label+' '+xy(blocked)+(walls(blocked,r)?' 固定墙体':' 水域或门框')
        if(!detour(e,r,p=>swimmable(p)))fail('水道阻断',detail)
        else warn('中线需绕行',detail)
      }else pass.push(e)
    }
  }
  for(const [i,cut] of sea.cuts.entries()){
    if(!s.walls.some(w=>w.k==='net'&&cut.parts.some(e=>hits(segment(w,e),r,w))))warn('捷径未见拦网','#'+(i+1))
  }
  // 补给可从已走通的中线向外侧拾取，不要求角色中心必须压到物件中心。
  // 当中线存在小段货箱时也检查相邻的已通行水段，避免误报靠边藏品。
  const pickable=(p,reach)=>{
    const near=[]
    for(const e of sea.edges){
      const q=segment(p,e)
      if(dist(q,p)>e.r+reach+16)continue
      near.push({q,e,d:dist(q,p)})
    }
    for(const {q,e,d} of near.sort((a,b)=>a.d-b.d)){
      const u=dist(q,e.a)
      for(const shift of [0,-36,36,-72,72,-114,114]){
        const a=shift?pos(e,clamp(u+shift,0,e.len)):q
        const delta=shift?dist(a,p):d
        if(!swimmable(a))continue
        if(delta<=reach)return true
        const b=at(a,p,1-(reach-.5)/delta)
        if(clearSegment(a,b,x=>swimmable(x)))return true
      }
    }
    return false
  }
  const goods=[...s.items]
  if(s.pluginPickup)goods.push({...s.pluginPickup,kind:'plugin'})
  for(const [i,o] of goods.entries()){
    const detail=o.kind+'#'+i+' '+xy(o)
    const reach=o.kind==='gun'?44:o.kind==='tank'?(s.level>=3?42:32):34
    row.items++
    if(o.kind==='gun'&&![1,2,3].includes(o.gun))fail('武器箱槽位无效',detail+' slot='+o.gun)
    if(!finite(o)||!pickable(o,reach))fail('补给不可达',detail)
    if(walls(o,9))warn('补给贴墙',detail)
    if(o.gateSupply&&boss&&sea.locate(o).remain<=535)fail('门前补给在触发线内',detail)
    for(let j=0;j<i;j++)if(dist(o,goods[j])<28)warn('补给相叠',detail+' / '+goods[j].kind+'#'+j)
    if(s.barrels.some(v=>dist(v,o)<v.r+13))warn('炸药桶压住补给',detail)
  }
  for(const [i,e] of s.enemies.entries()){
    const detail='守卫#'+i+' '+xy(e)
    if(e.gun!=null&&!s.guns.slice(1).includes(e.gun))fail('守卫持枪不在副武器配装',detail+' id='+e.gun)
    if((e.gun===1||e.gun===3)&&sea.locate(e).edge.r<96)fail('守卫窄道火力过强',detail+' id='+e.gun)
    if(!finite(e))fail('敌人坐标异常',detail)
    else if(!base(s,e.x,e.y,e.r,'enemy')||walls(e,e.r))warn('敌人贴墙或越界',detail)
    for(let j=0;j<i;j++)if(dist(s.enemies[j],e)<(s.enemies[j].r+e.r)*.7)
      warn('敌人出生重叠',detail+' / #'+j)
  }
  for(const t of [...s.barrels,...s.pumps,...(sea.zones||[])]){
    if(!finite(t))fail('机关坐标异常',String(t.kind))
    else if(!sea.water(t.x,t.y,t.r||0)||walls(t,t.r||1))warn('机关贴墙或越界',xy(t))
  }
  // 检查非相邻通道是否交叉或连成意外开口。只将其作为观察项，保留本身相邻的岔口与弯道。
  for(let i=0;i<pass.length;i++)for(let j=0;j<i;j++){
    const a=pass[i],b=pass[j]
    if([a.a,a.b].some(u=>same(u,b.a)||same(u,b.b)))continue
    const near=closest(a,b)
    if(near.d>=a.r+b.r-2*r)continue
    if(!near.cross&&pass.some(e=>(same(e.a,near.at)&&same(e.b,near.other))||(same(e.b,near.at)&&same(e.a,near.other))))continue
    const message=labels.get(a)+' / '+labels.get(b)+' '+xy(near.at)+' 净距 '+round(near.d-a.r-b.r)
    warn(near.cross?'非相邻中线交叉':'相邻水道可能串通',message)
  }
}
const original=routes.map(route=>route.length)
const lengths=original.slice()
lengths[4]-=.32*measure(geometry(4,charts[4]).path.slice(1,-1))
const rows=[]
for(let level=0;level<10;level++){
  if(only&&level!==only-1)continue
  const stage=(1+Math.floor(level/5))+'-'+(level%5+1)
  const row={stage,length:round(lengths[level]),maps:0,shapes:0,layouts:0,items:0,steps:0,bad:0,warn:0}
  const shapes=new Set(),layouts=new Set()
  let classic
  try{
    const baseMap=spawn(level,0)
    if(baseMap.rogue?.seed!==0)throw Error('经典地图种子不是 0')
    classic=signatures(baseMap)
  }catch(e){console.error('经典地图启动失败',stage,e.message);process.exitCode=1}
  for(const seed of seeds){
    attempted++;row.maps++
    const tags=new Set()
    let failed=false,warned=false
    function report(type,kind,msg){
      const key=type+' '+kind
      if(type==='FAIL')failed=true
      else warned=true
      let item=issues.get(key)
      if(!item)issues.set(key,item={n:0,stages:{},samples:[]})
      if(tags.has(key))return
      tags.add(key);item.n++
      item.stages[stage]=(item.stages[stage]||0)+1
      if(item.samples.length<3)item.samples.push(stage+'/'+seed+' '+msg)
    }
    try{
      const a=spawn(level,seed),sa=signatures(a)
      const b=spawn(level,seed),sb=signatures(b)
      if(a.rogue?.seed!==seed||b.rogue?.seed!==seed)report('FAIL','种子不一致',String(a.rogue?.seed))
      if(sa.geometry!==sb.geometry)report('FAIL','同种子地形不稳定','')
      if(sa.objects!==sb.objects)report('FAIL','同种子布防不稳定','')
      if(sa.geometry===classic?.geometry)report('WARN','地形与经典相同','')
      shapes.add(sa.geometry)
      layouts.add(sa.geometry+'|'+sa.objects)
      audit(a,lengths[level],row,report)
    }catch(e){
      report('FAIL','生成或校验抛错',String(e.message).slice(0,145)+' '+(e.stack?.split('\n')[1]||'').trim().slice(-100))
    }
    if(failed){failedMaps++;row.bad++}
    if(warned){warnedMaps++;row.warn++}
  }
  row.shapes=shapes.size;row.layouts=layouts.size
  if(count>=3&&shapes.size<=1){
    console.error('FAIL '+stage+' 不同种子缺少地形变化')
    process.exitCode=1
  }
  if(classic)try{
    const after=signatures(spawn(level,0))
    if(routes[level].length!==original[level]||classic.geometry!==after.geometry||classic.objects!==after.objects){
      console.error('FAIL '+stage+' 随机生成污染了经典关卡')
      process.exitCode=1
    }
  }catch(e){console.error('FAIL '+stage+' 经典关卡重新生成失败 '+e.message);process.exitCode=1}
  rows.push(row)
}
console.table(rows)
console.log('样本 '+attempted+' 张，每张重复生成两次。异常 '+failedMaps+' 张，观察项 '+warnedMaps+' 张。shapes 为不同地形数，layouts 包含布防。')
for(const [key,item] of [...issues.entries()].sort(([a],[b])=>a.localeCompare(b))){
  const stages=Object.entries(item.stages).map(([id,n])=>id+'×'+n).join(', ')
  console.log(key+' '+item.n+' 张 ['+stages+']\n  '+item.samples.join('\n  '))
}
if(failedMaps)process.exitCode=1
// 跨章配装时，槽位与枪械 ID 可能完全不同。用正式的配装接口覆盖 6×5×4 种选择。
if(!only){
  let checked=0
  for(const level of [4,5]){
    const s=spawn(level,seeds[0])
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++){
      const picks=[a,b,c]
      if(new Set(picks).size!==3)continue
      assert.equal(workshop.select(s,level,false,picks),'')
      assert(s.reset(level,false,false,'ready','stage'))
      assert.deepEqual(s.guns,[0,...picks])
      const boxes=s.items.filter(o=>o.kind==='gun')
      for(const box of boxes)assert(picks.includes(s.guns[box.gun]))
      for(const e of s.enemies)if(e.gun!=null)assert(picks.includes(e.gun))
      checked++
    }
  }
  console.log('PASS '+checked+' 组跨章配装的武器箱和守卫武器')
}
