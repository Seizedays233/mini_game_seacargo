'use strict'
// 只存与原始关卡不同的字段。编辑器和游戏共用同一份坐标、枪位与校验逻辑。
// 所有外部坐标均相对出生点，正方向与画布一致。矩形用中心点，游戏碰撞仍用左上角。
const config=require('./studio-data')
const {chapterOf,localIndex,stageCount}=require('./chapters')
const {enemies}=require('./studio-stats')
const rules=require('./map-rules')
const {guardGun}=require('./arsenal')
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key)
const dict=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const active=v=>v&&Object.keys(v).length>0
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const values=['enemy','gun','tank','barrel','wall','net','pump','relic','vents','currents','cables']
const addable=values.slice(0,5)
const fail=(level,msg)=>{throw new Error((chapterOf(level)+1)+'-'+(localIndex(level)+1)+'　'+msg)}
const hasBoss=level=>[2,4,7,9,13,17].includes(level)
const layoutCache=new WeakMap()

function validate(maps){
 if(maps===undefined)return
 if(!dict(maps)&&!Array.isArray(maps))throw Error('地图设置必须按关卡编号保存')
 for(const [key,m] of Object.entries(maps)){
   if(!/^(?:0|[1-9]\d*)$/.test(key)||+key>=stageCount)throw Error('没有这个关卡编号')
   if(m==null&&Array.isArray(maps))continue
   const level=+key
   const check=(ok,reason)=>{if(!ok)fail(level,reason)}
   check(dict(m),'关卡内容无效')
   rules.validate(m,check)
   for(const part of Object.keys(m)){
     if(part==='zones'||part==='balance')continue
     const node=part==='nodes'
     check(node||part==='objects','关卡存在未识别的字段 '+part)
     const list=m[part]
     check(dict(list)&&Object.keys(list).length<=(node?80:256),'地图点位格式或数量超限')
     for(const [id,p] of Object.entries(list)){
       const adding=/^new-[a-zA-Z0-9_-]{1,80}$/.test(id)
       check(node?/^(m\d+|[cs]\d+-\d+)$/.test(id):adding||/^[eiwbpz]\d+$/.test(id),'未知的点位编号 '+id)
       if(!node&&!adding&&p===null)continue
       check(dict(p),'点位内容无效 '+id)
       const allowed=node?['x','y','r']:['x','y','type','gun','kind','w','h','trigger','chance','spread','fixedGun','schoolSize']
       for(const k of Object.keys(p))check(allowed.includes(k),'无法修改 '+id+' 的 '+k)
       if(adding)check(addable.includes(p.kind)&&own(p,'x')&&own(p,'y'),'新物件缺少类型或坐标')
       for(const k of ['x','y'])if(own(p,k))check(Number.isFinite(p[k])&&Math.abs(p[k])<=20000,id+' 坐标超界')
       if(own(p,'r'))check(Number.isFinite(p.r)&&p.r>=42&&p.r<=240,'水道半宽应在 42 至 240 之间')
       if(own(p,'trigger'))check(typeof p.trigger==='string'&&/^(e\d+|new-[a-zA-Z0-9_-]{1,80})$/.test(p.trigger),'掉落条件中的敌人编号无效')
       if(own(p,'kind'))check(values.includes(p.kind),'物件类型无效')
       if(own(p,'type'))check(Number.isInteger(p.type)&&p.type>=0&&p.type<enemies.length,'敌人种类无效')
       if(own(p,'gun'))check(Number.isInteger(p.gun)&&p.gun>=-1&&p.gun<=3,'武器槽位无效')
       for(const k of ['w','h'])if(own(p,k))check(Number.isFinite(p[k])&&p[k]>=12&&p[k]<=350,'墙的尺寸应在 12 至 350 之间')
     }
   }
 }
}

// 只改变原地图节点，不改分岔锚点的拓扑。每次从原始几何重建，来回拖动没有累积误差。
function geometry(level,source){
 const changes=config.maps?.[level]?.nodes
 if(!active(changes))return source
 if(!source)fail(level,'教学水道请直接移动两侧墙体')
 const ids=new Set()
 function node(id,p){
   ids.add(id)
   const q=changes[id]||{}
   return [q.x??p[0],q.y??p[1],q.r??p[2]]
 }
 const path=source.path.map((p,i)=>node('m'+i,p))
 // 2-4 的诱灯、横向冲刺和复活都以向下直道为基准，横移拐点时带上另一端。
 if(level===8){
   path[1][0]=path[2][0]=changes.m1?.x??changes.m2?.x??source.path[1][0]
   if(path[2][1]-path[1][1]<560||path[2][2]>134)fail(level,'万响诱灯需要至少 560 长的向下直道，水道半宽最多 134')
 }
 const cuts=source.cuts.map(([a,b,r,...via],i)=>[a,b,r,...via.map((p,j)=>node('c'+i+'-'+j,p))])
 const branches=source.branches.map(([a,via,b],i)=>[a,via.map((p,j)=>node('s'+i+'-'+j,p)),b])
 for(const id of Object.keys(changes))if(!ids.has(id))fail(level,'节点不存在 '+id)
 if(path[0][0]||path[0][1]||changes.m0?.r!=null)fail(level,'起点不可移动')
 function check(points,firstMin){
   for(let i=1;i<points.length;i++){
     const d=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
     if(d<(i===1?firstMin:60))fail(level,'相邻水道节点距离过近')
   }
 }
 check(path,190)
 for(const [a,b,r,...via] of cuts)check([path[a],...via,path[b]],180)
 for(const [a,via,b] of branches)check([path[a],...via,...(b==null?[]:[path[b]])],60)
 for(const i of [1,path.length-1]){
   const x=path[i][0]-path[i-1][0],y=path[i][1]-path[i-1][1]
   const ox=source.path[i][0]-source.path[i-1][0],oy=source.path[i][1]-source.path[i-1][1]
   if(x*oy!==y*ox||x*ox+y*oy<=0)fail(level,'请保持起终点舱门的进出方向')
   const min=i===1?190:hasBoss(level)?Math.min(Math.hypot(ox,oy),650):190
   if(Math.hypot(x,y)<min)fail(level,'舱门前需保留至少 '+min+' 的直道')
 }
 return {...source,path,cuts,branches}
}

// 保留原来的巡逻批次、捷径掉落、侧舱补给和藏品索引。原始几何计算完布点，
// 再把每个点沿它原本所在的那一段重投影，保留纵向比例和横向偏移。
function reshape(s,channels,generated){
 const old=s.sea
 const data=generated||geometry(s.level,old?.data)
 if(data===old?.data)return
 const temp={level:s.level,startY:s.startY,walls:[]}
 const sea=channels.chart(temp,data)
 const anchors=new Map(old.edges.map((e,i)=>[e,sea.edges[i]]))
 function project(pt,r=0){
   const {edge,u}=old.locate(pt),target=anchors.get(edge)
   const off=(pt.y-edge.a.y)*edge.ux-(pt.x-edge.a.x)*edge.uy
   const limit=Math.max(0,target.r-r)
   return {...channels.pos(target,u*target.len/edge.len,clamp(off,-limit,limit)),axis:target}
 }
 function move(o,r,w=0,h=0){
   const p=project({x:o.x+w/2,y:o.y+h/2},r)
   o.x=p.x-w/2;o.y=p.y-h/2
   if(o.axis)o.axis=p.axis
 }
 for(const e of s.enemies){
   move(e,e.r)
   e.ox=e.x;e.oy=e.y
   if(e.type>=5||e.gun!=null||e.type===4)e.angle=sea.locate(e).edge.angle+Math.PI
 }
 for(const t of new Set([...s.items,...s.relics]))move(t,9)
 for(const b of s.barrels)move(b,b.r)
 for(const p of s.pumps)move(p,p.r)
 let n=0
 for(const w of s.walls){
   if(w.axis)Object.assign(w,temp.walls[n++])
   else move(w,Math.max(w.w,w.h)/2,w.w,w.h)
 }
 for(const [i,b] of old.branches.entries())if(b.reserve)sea.branches[i].reserve=b.reserve
 if(old.zones){
   sea.zones=old.zones;sea.hazards=old.hazards
   for(const z of sea.zones)move(z,0)
 }
 // 剧情机关原先按固定里程摆放，也要跟随所属段移动。
 // 先改模板再随机时，仍按原设计段号和段内比例定位，避免剧情点跳到邻段。
 const original=old.designMain||old.main
 sea.designMain=original
 sea.designAt=d=>{
   const i=original.findIndex(e=>d<=e.b.d),index=i<0?original.length-1:i
   const e=original[index],next=sea.main[index]
   return channels.pos(next,(d-e.a.d)*next.len/e.len)
 }
 s.sea=sea
 s.home=channels.cabin(sea.start.x,sea.start.y,sea.main[0].angle)
 s.goal=channels.cabin(sea.end.x,sea.end.y,sea.main[sea.main.length-1].angle+Math.PI)
}

function inventory(s){
 const all=[]
 function add(id,kind,o,group,locked=false,canDelete=!locked){
   all.push({id,kind,o,group,locked,canDelete})
 }
 for(const e of s.enemies)add('e'+e.id,'enemy',e,s.enemies,!!e.training)
 const relicStart=s.items.filter(t=>!t.gateSupply).length-s.relics.length
 s.items.forEach((t,i)=>{
   if(t.gateSupply)return
   const relic=i>=relicStart&&s.relics[i-relicStart]
   // 复玩时藏品已替换为补给。两者使用相同坐标和同一个编辑器编号。
   const teaching=s.level===0&&!relic
   add('i'+i,relic?'relic':t.kind,t,s.items,false,!teaching&&!relic&&!t.hidden)
   if(teaching)all[all.length-1].fixedKind=true
   if(relic)all[all.length-1].relic=relic
 })
 s.barrels.forEach((b,i)=>add('b'+i,'barrel',b,s.barrels))
 s.walls.forEach((w,i)=>add('w'+i,w.k==='net'?'net':'wall',w,s.walls,w.k==='net'))
 s.pumps.forEach((p,i)=>add('p'+i,'pump',p,s.pumps,false,false))
 s.sea?.zones?.forEach((z,i)=>add('z'+i,z.kind,z,s.sea.zones,false,false))
 return all
}

function apply(s,channels,units){
 layoutCache.delete(s)
 s.mapNotices=[]
 const map=config.maps?.[s.level]
 if(!active(map?.nodes)&&!active(map?.objects))return
 reshape(s,channels)
 const all=inventory(s),lookup=new Map(all.map(t=>[t.id,t]))
 let serial=1000
 for(const [id,edit] of Object.entries(map.objects||{})){
   const entry=lookup.get(id),o=entry?.o
   if(!entry&&!id.startsWith('new-'))fail(s.level,'找不到原物件 '+id)
   if(entry?.locked)fail(s.level,'教学目标和捷径拦网不可改动')
   if(edit===null){
     if(!entry?.canDelete)fail(s.level,'此物件不可删除')
     entry.group.splice(entry.group.indexOf(o),1)
     entry.removed=true
     continue
   }
   const kind=edit.kind??entry?.kind
   if(entry&&kind!==entry.kind&&!(entry.canDelete&&['tank','gun'].includes(kind)&&['tank','gun'].includes(entry.kind)))fail(s.level,'此物件不能改成该类型')
   if(entry?.fixedKind&&edit.gun!=null&&edit.gun!==o.gun)fail(s.level,'教学武器箱须保留第一枪位')
   if(edit.type!=null&&kind!=='enemy'||edit.gun!=null&&!['gun','enemy','tank'].includes(kind))fail(s.level,'该物件不可设置武器或敌人类型')
   if(kind!=='wall'&&(edit.w!=null||edit.h!=null))fail(s.level,'仅墙体可调节尺寸')
   if(edit.trigger&&(!['tank','gun'].includes(kind)||entry&&!entry.canDelete))fail(s.level,'只有普通补给点可以绑定敌人')
   const block=kind==='wall'
   const x=edit.x==null?o.x+(block?o.w/2:0):195+edit.x
   const y=edit.y==null?o.y+(block?o.h/2:0):s.startY+edit.y
   const axis=s.sea?.locate({x,y}).edge
   let item=o,group=entry?.group
   if(kind==='enemy'){
     const type=edit.type??o?.type??0,slot=edit.gun
     if(!o){
       group=s.enemies
       item={id:serial++,training:false,group:-1,state:'patrol',phase:0,wait:0,freeze:0,flash:0}
     }
     if(slot!=null)item.gun=slot===-1?null:guardGun(s,slot)
     if(type>=10&&item.gun!=null)fail(s.level,'大型敌人使用专属攻击，不能装备武器')
     if(type===6&&item.gun!=null)fail(s.level,'滤壳蚌必须开壳吐弹，不能装备武器')
     if(type===5&&edit.schoolSize)item.schoolSize=edit.schoolSize
     const [,hp,r]=units[type]
     Object.assign(item,{x,y,ox:x,oy:y,r,type,hp,max:hp,elite:type===1||type>=10,
       angle:axis?axis.angle+Math.PI:Math.PI/2,inCut:axis?.kind==='cut'})
   }else if(block){
     if(!o){group=s.walls;item={k:'cargo',placedWall:true}}
     const w=edit.w??item.w??60,h=edit.h??item.h??60
     Object.assign(item,{x:x-w/2,y:y-h/2,w,h})
   }else if(kind==='barrel'){
     if(!o){group=s.barrels;item={r:14}}
     Object.assign(item,{x,y,inCut:axis?.kind==='cut'})
   }else if(kind==='gun'||kind==='tank'){
     if(!o){group=s.items;item={group:-1,hidden:false}}
     const gun=kind==='gun'?edit.gun??(o?.gun||1):0
     if(kind==='gun'&&gun<1)fail(s.level,'武器箱请选择第 1 至 3 枪位')
     Object.assign(item,{x,y,kind,gun})
     if(edit.trigger){item.trigger=edit.trigger;item.group=-1;item.hidden=true}
     if(axis?.kind==='cut')item.axis=axis
     else delete item.axis
   }else if(kind==='relic'){
     Object.assign(entry.relic,{x,y});Object.assign(item,{x,y})
   }else{
     Object.assign(item,{x,y,axis})
   }
   if(entry)entry.kind=kind
   else{
     group.push(item)
     all.push({id,kind,o:item,group,canDelete:true,locked:false})
   }
 }
 // 按布点编号绑定守卫，全部物件载入后再解析，挂接顺序不影响结果。
 const guards=new Map(all.filter(a=>a.kind==='enemy'&&!a.removed&&!a.locked).map(a=>[a.id,a.o.id]))
 for(const t of s.items)if(t.trigger){
   if(!guards.has(t.trigger))fail(s.level,'补给点绑定的敌人不存在 '+t.trigger)
   t.guardId=guards.get(t.trigger)
 }
 for(const t of s.items)if(t.hidden&&t.group>=0&&!s.enemies.some(e=>e.group===t.group))t.hidden=false
 for(const z of s.sea?.zones||[])if(z.kind==='cables'){
   const dist=e=>Math.hypot(e.x-z.x,e.y-z.y)
   const id=s.enemies.filter(e=>e.type===7&&!e.inCut).sort((a,b)=>dist(a)-dist(b))[0]?.id
   z.taut=()=>(s.boss?.active?s.boss.route.enemies:s.enemies).some(e=>e.id===id&&e.hp>0)
 }
 layoutCache.set(s,all.filter(o=>!o.removed))
}

function prepareRandom(s,ch){
 const all=layoutCache.get(s)||inventory(s)
 layoutCache.set(s,all)
 rules.roll(s,config.maps?.[s.level],all,ch)
}

// 保留模板物件的身份。随机增减的补给和鱼群成员不能占用藏品或守卫的编号。
function generatedEntries(s){
 const source=new Map((layoutCache.get(s)||[]).map(v=>[v.o,v]))
 const all=[]
 const lead=new Map(s.enemies.filter(e=>e.schoolId!=null&&!e.schoolMate&&source.has(e)).map(e=>[e.schoolId,source.get(e).id]))
 function add(o,kind){
   const prior=source.get(o)
   all.push({id:'auto-'+all.length,kind,o,...prior,templateId:prior?.id??lead.get(o.schoolId),
     fixedKind:false,locked:true,canDelete:false})
 }
 for(const o of s.enemies)add(o,'enemy')
 for(const o of s.items)if(!o.gateSupply)add(o,o.kind)
 for(const o of s.barrels)add(o,'barrel')
 for(const o of s.walls)add(o,o.k==='net'?'net':'wall')
 for(const o of s.pumps)add(o,'pump')
 for(const o of s.sea?.zones||[])add(o,o.kind)
 return all
}

function describe(s,{generated=false}={}){
 const level=s.level,sea=s.sea,nodes=[],edges=[],warnings=[],objects=[]
 const rel=(o,dx=0,dy=0)=>({x:+(o.x-195+dx).toFixed(3),y:+(o.y-s.startY+dy).toFixed(3)})
 const at=new Map()
 function vertex(id,p,kind,r,lockX=false,lockY=false){
   nodes.push({id,...rel(p),r,kind,locked:lockX&&lockY,lockX,lockY,rMin:42,rMax:240,widthEditable:id!=='m0'&&!!sea})
   at.set(p,id)
 }
 if(sea){
   const n=sea.main.length
   sea.nodes.forEach((p,i)=>{
     const lock=i===1?sea.main[0]:i>=n-1?sea.main[n-1]:null
     vertex('m'+i,p,'main',sea.main[Math.max(i-1,0)].r,!i||lock?.ux===0||level===8&&i===2,!i||lock?.uy===0)
     if(level===8&&i===2)nodes.at(-1).rMax=134
   })
   for(const [kind,list] of [['cut',sea.cuts],['spur',sea.branches]])list.forEach((route,i)=>{
     route.via.forEach((p,j)=>vertex(kind[0]+i+'-'+j,p,kind,route.parts[j].r))
   })
   for(const e of sea.edges)edges.push({a:at.get(e.a),b:at.get(e.b),kind:e.kind,r:e.r})
 }else{
   vertex('m0',s.home,'main',175,true,true)
   vertex('m1',s.goal,'main',175,true,true)
   edges.push({a:'m0',b:'m1',r:175,kind:'main'})
 }
 const names={gun:'武器箱',tank:'氧气瓶',barrel:'炸药桶',wall:'货箱',net:'拦网',pump:'逆流风扇',vents:'热泉',currents:'横流',cables:'绷索'}
 const all=generated?generatedEntries(s):layoutCache.get(s)||inventory(s)
 const eligible=rules.canRandomize(s)
 for(const {id,kind,o,locked,canDelete,relic,fixedKind,templateId} of all){
   const box=kind==='wall'||kind==='net'&&!o.axis
   const pt={id,kind,...rel(o,box?o.w/2:0,box?o.h/2:0),r:o.r||10,locked,canDelete,hidden:!!o.hidden,name:names[kind]}
   if(generated){
     if(o.schoolId!=null)pt.schoolId=o.schoolId
     if(o.areaId)pt.areaId=o.areaId
     if(templateId)pt.templateId=templateId
   }else{
     pt.canRoll=eligible({o,kind,locked,fixedKind})
     if(o.schoolSize)pt.schoolSize=o.schoolSize
   }
   if(o.trigger)pt.trigger=o.trigger
   if(fixedKind){
     pt.fixedKind=true
     const [lo,hi]=kind==='gun'?[-1120,-815]:[-2050,-1740]
     if(pt.y<lo||pt.y>hi)warnings.push('教学'+(kind==='gun'?'武器箱':'氧气瓶')+' Y 坐标应在 '+lo+' 至 '+hi+' 之间')
   }
   if(box){pt.w=o.w;pt.h=o.h;if(o.k==='pipe')pt.name='管道'}
   if(kind==='net'&&o.axis){pt.w=o.half*2;pt.h=o.thick*2;pt.angle=o.axis.angle+Math.PI/2}
   if(kind==='enemy'){
     pt.type=o.type
     pt.name=o.training?'教学机械蟹':s.units[o.type][0]
     pt.gun=o.gun==null?-1:s.guns.indexOf(o.gun)
     pt.hp=o.hp
   }else if(kind==='gun'){
     pt.gun=o.gun;pt.name=s.weapons[s.guns[o.gun]]
   }else if(relic)pt.name=relic.name
   objects.push(pt)
   if(kind!=='net'){
     const r=box?0:o.r||8
     const inside=sea?sea.water(o.x+(box?o.w/2:0),o.y+(box?o.h/2:0),r):Math.abs(pt.x)<=175-r&&pt.y<=0&&pt.y>=-s.route.length
     if(!inside)warnings.push(pt.name+' '+id+' 不在水道内')
   }
 }
 for(const o of s.items)if(o.gateSupply)objects.push({id:'gate',kind:'tank',name:'闸前氧气瓶',...rel(o),locked:true,canDelete:false,r:10})
 // 墙体与水域是两套碰撞规则。检查新增点被货箱遮住，以及教学关被完全封路的情形。
 const walls=objects.filter(t=>t.kind==='wall')
 for(const t of objects){
   if(t.kind==='wall'||t.kind==='net')continue
   if(walls.some(w=>Math.abs(w.x-t.x)<w.w/2+t.r&&Math.abs(w.y-t.y)<w.h/2+t.r))warnings.push(t.name+' '+t.id+' 与墙体重叠')
 }
 if(!sea){
   // 把角色半径计入墙体边缘，只需逐个检查墙面起止高度，避开循环扫描整张图。
   for(const y of walls.map(w=>w.y-w.h/2-13)){
     const row=walls.filter(w=>Math.abs(w.y-y)<=w.h/2+13).sort((a,b)=>a.x-a.w/2-b.x+b.w/2)
     let right=-162
     for(const w of row)if(w.x-w.w/2-13<=right)right=Math.max(right,w.x+w.w/2+13)
     if(right>=162){warnings.push('教学水道被墙体封住，请留出至少 27 宽的通路');break}
   }
 }
 if(generated){
   warnings.push(...(s.mapNotices||[]))
   for(const n of nodes){n.locked=true;n.widthEditable=false}
 }
 const event=s.lure?{...rel(s.lure),name:level===5?'万响掠影':level===8?'万响诱灯':'万响伏击'}:null
 return {level,name:s.route.name,event,length:sea?.length??s.route.length,start:rel(s.home),goal:rel(s.goal),nodes,edges,objects,warnings,
   halls:(sea?.halls||[]).map(h=>({...rel(h),r:h.r,kind:h.kind})),
   boss:s.boss?{...rel({x:s.boss.cx,y:s.boss.cy}),w:s.boss.halfX*2,h:s.boss.halfY*2,name:s.boss.name}:null}
}
function revision(level){
 const m=config.maps?.[level]
 return active(m?.nodes)||active(m?.objects)||active(m?.zones)||active(m?.balance)?JSON.stringify(m):undefined
}
module.exports={validate,geometry,apply,describe,revision,reshape,prepareRandom}
