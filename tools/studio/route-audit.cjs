'use strict'
// 仅在内存中构建关卡。参照 rogue-map-check 的静态通行判定，拦网可冲刺，
// 首领门在通关后打开。统计以开局为准，不预测战斗胜负和实际氧耗。
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const same=(a,b)=>finite(a)&&finite(b)&&distance(a,b)<.01
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function marker(s,p){
 return '（'+Math.round(p.x-195)+'，'+Math.round(p.y-s.startY)+'）'
}
// 当货箱占了中线时按 6px 间隔检查整个断面。相邻列间允许向两侧绕行，
// 每一列只传播和前一列相连的连续空隙，避免把位于隔壁水道的空位误当成绕路。
function detour(e,r,pos,free){
 const n=Math.ceil(e.len/6),side=Math.floor((e.r-r)/6)
 let valid=new Set()
 for(let i=0;i<=n;i++){
   const next=new Set()
   let left=-side,connected=false
   for(let j=-side;j<=side+1;j++){
     if(j<=side&&free(pos(e,e.len*i/n,6*j))){
       if(!i||valid.has(j))connected=true
       continue
     }
     if(connected)for(let k=left;k<j;k++)next.add(k)
     left=j+1;connected=false
   }
   if(!next.size)return false
   valid=next
 }
 return true
}
function check(s,row,{base,pos},speed){
 const {sea,boss,level,lure}=s,r=s.p.r
 const error=msg=>{if(row.errors.length<6)row.errors.push(msg)}
 const warn=msg=>{if(row.warnings.length<6)row.warnings.push(msg)}
 for(const message of s.mapNotices||[])warn(message)
 if(!sea?.main?.length||!Number.isFinite(sea.length)||!(sea.length>0))return error('未生成有效主航道')
 row.length=Math.round(sea.length)
 row.enemies=s.enemies.length
 const fixed=s.walls.filter(w=>!w.gone&&w.k!=='net')
 const hit=(p,r)=>fixed.some(w=>{
   const dx=p.x-clamp(p.x,w.x,w.x+w.w),dy=p.y-clamp(p.y,w.y,w.y+w.h)
   return dx*dx+dy*dy<r*r
 })
 const after=boss?{...s,boss:{...boss,state:'dead',active:false}}:s
 const free=(p,w=after)=>finite(p)&&!hit(p,r)&&base(w,p.x,p.y,r,'player')
 if(!same(s.p,s.home)||!same(s.home,sea.start)||!same(s.home,sea.main[0].a)||!free(s.home))error('出生舱与主路错位或被封住')
 if(!same(s.goal,sea.end)||!same(s.goal,sea.main.at(-1).b)||!free(s.goal))error('终点舱与主路错位或被封住')
 const paths=[['主路',sea.main],...sea.branches.map((b,i)=>['支路'+(i+1),b.parts]),...sea.cuts.map((b,i)=>['捷径'+(i+1),b.parts])]
 for(const [label,edges] of paths){
   if(!edges.length||!sea.nodes.some(p=>same(p,edges[0].a))){error(label+'没有连上主路');continue}
   if((edges[0].cut||edges[0].branch?.loop)&&!sea.nodes.some(p=>same(p,edges.at(-1).b)))error(label+'出口与主路脱节')
   for(const [i,e] of edges.entries()){
     const part=label+'第'+(i+1)+'段'
     if(!finite(e.a)||!finite(e.b)||!(e.len>=1&&e.len<=60000&&e.r>r&&e.r<=1000)||!same(e.b,pos(e,e.len))){
       error(part+'长度、坐标或宽度异常');continue
     }
     if(i&&!same(edges[i-1].b,e.a))error(part+'水道断开')
     const n=Math.ceil(e.len/6)
     for(let j=0;j<=n;j++){
       const u=e.len*j/n,p=pos(e,u)
       if(!free(p,boss&&edges===sea.main&&e.a.d+u<=sea.length-535?s:after)){
         if(!detour(e,r,pos,free))error(part+'未找到通路'+marker(s,p))
         break
       }
     }
   }
 }
 if([2,4,7,9,13,17].includes(level)){
   const entry=sea.at(sea.length-535)
   if(!boss||!free(entry,s)||Math.abs(entry.x-boss.cx)>.01||Math.abs(entry.y-boss.cy+170*boss.dir)>.01)error('首领入场点错位或受阻')
   if(level!==4&&!s.items.some(o=>o.gateSupply&&!o.gone))error('缺少闸前氧气瓶')
 }
 if([5,8,9].includes(level)){
   const expected=level===5?'万响掠影':level===8?'诱灯伏击':'万响开场'
   if(!finite(lure)||lure.final!==(level===9)||!free(lure))error(expected+'触发点缺失或被挡住')
   else if(level!==9&&(!(lure.crossAt>0&&lure.crossAt<sea.length)||distance(lure,sea.at(lure.crossAt))>26))error(expected+'偏离必经主路')
   else if(level===9&&boss&&distance(lure,{x:boss.cx,y:boss.cy})>40)error('诱灯偏离首领房间')
 }
 const points=s.items.filter(o=>!o.gone)
 if(s.pluginPickup)points.push({...s.pluginPickup,kind:'plugin'})
 const stops=[0,sea.length]
 const names={tank:'氧气瓶',gun:'增益宝箱',relic:'藏品',plugin:'插件'}
 for(const [i,item] of points.entries()){
   const name=names[item.kind]||'补给'
   if(!finite(item)){error(name+'坐标无效');continue}
   const at=marker(s,item),near=sea.locate(item)
   if(!free(item)){
     const reach=item.kind==='gun'?44:item.kind==='tank'?(level>=3?42:32):34
     // 补给贴边时只需进入拾取半径，不能要求角色中心压到物品中心。
     let reachable=false
     for(let j=0;j<16&&!reachable;j++){
       const a=j*Math.PI/8
       reachable=free({x:item.x+(reach-1)*Math.cos(a),y:item.y+(reach-1)*Math.sin(a)})
     }
     if(!reachable)error(name+'无法靠近拾取'+at)
     else if(hit(item,8)||!sea.water(item.x,item.y,0))warn(name+'贴墙或越界'+at)
   }
   if(item.kind==='tank'){
     row.tanks++
     if(!item.hidden&&near.edge.kind==='main')stops.push(near.d)
   }
   if(item.gateSupply&&boss&&near.remain<=535)error('门前氧气瓶落在首领触发线内')
   if(item.kind==='gun'&&![1,2,3].includes(item.gun))error('增益宝箱的旧版编号无效'+at)
   if(item.hidden&&item.trigger&&!s.enemies.some(e=>e.id===item.guardId))error(name+'未找到绑定的守卫'+at)
   for(let j=0;j<i;j++)if(distance(points[j],item)<25){warn(name+'与另一件补给重叠'+at);break}
   if(s.barrels.some(b=>distance(b,item)<b.r+10))warn('爆炸桶压住'+name+at)
 }
 stops.sort((a,b)=>a-b)
 let from=0,gap=0
 for(let i=1;i<stops.length;i++)if(stops[i]-stops[i-1]>gap){
   from=stops[i-1];gap=stops[i]-from
 }
 row.maxGap=Math.round(gap)
 // 只按默认游速估算，不计击杀掉落、隐藏奖励、冲刺或绕路。
 const cost=gap*s.route.drain/speed
 if(cost>=80)warn('主路 '+Math.round(from)+'–'+Math.round(from+gap)+' 像素间没有可见的氧气瓶，直游约耗 '+Math.round(cost)+'% 氧气')
 const schools=new Map()
 let loose=0,overlap,packed,pressure=0,crowded,peak=0
 for(const [i,e] of s.enemies.entries()){
   if(!finite(e)){error('敌人坐标无效');continue}
   if(e.type===5){
     if(e.schoolId==null)loose++
     else{
       if(!schools.has(e.schoolId))schools.set(e.schoolId,[])
       schools.get(e.schoolId).push(e)
     }
   }
   if(!base(s,e.x,e.y,e.r,'enemy')||hit(e,e.r))warn('敌人贴墙或越界'+marker(s,e))
   // 一群雪鳞鱼作为一个遭遇，避免把正常的密集队形报为失衡。
   const nearby=new Set()
   let total=0
   for(let j=0;j<s.enemies.length;j++){
     const other=s.enemies[j],d=(e.x-other.x)**2+(e.y-other.y)**2
     if(j<i&&d<((e.r+other.r)*.7)**2)overlap=e
     if(d<180*180){nearby.add(other.schoolId??other);total++}
   }
   if(nearby.size>pressure){pressure=nearby.size;packed=e}
   if(total>peak){peak=total;crowded=e}
 }
 row.schools=schools.size
 if(loose)error('有 '+loose+' 条雪鳞鱼未入群')
 for(const fish of schools.values()){
   if(fish.length<5||fish.length>8||fish.some(e=>e.schoolSize!=null&&e.schoolSize!==fish.length))
     error('雪鳞鱼群数量异常，实际 '+fish.length+' 条'+marker(s,fish[0]))
 }
 if(overlap)warn('敌人出生位置重叠'+marker(s,overlap))
 if(pressure>=12)warn('半径 180 像素内有 '+pressure+' 组敌人'+marker(s,packed))
 else if(peak>=24)warn('半径 180 像素内有 '+peak+' 个敌人，鱼群过密'+marker(s,crowded))
}
function audit(project,level,firstSeed,count){
 if(![level,firstSeed,count].every(Number.isInteger)||level<0||level>=project.stages.length||firstSeed<100000||firstSeed>999999||count<1||count>100)
   throw Object.assign(Error('请选择有效关卡、六位数种子及 1 至 100 张地图'),{status:400})
 const channels=project.use('./channels'),speed=project.use('./impact').swimSpeed(level)
 const summary={level,firstSeed,count,passed:0,errors:0,warnings:0,rows:[]}
 for(let i=0;i<count;i++){
   const seed=100000+(firstSeed-100000+i)%900000
   const row={seed,status:'ok',errors:[],warnings:[],length:0,enemies:0,schools:0,tanks:0,maxGap:0}
   try{
     const s=project.spawn(level,seed)
     if(s.level!==level||s.rogue?.seed!==seed)row.errors.push('生成关卡或种子不一致')
     else check(s,row,channels,speed)
   }catch(err){row.errors.push('无法生成地图，'+String(err.message).slice(0,120))}
   if(row.errors.length){row.status='error';summary.errors++}
   else if(row.warnings.length){row.status='warning';summary.warnings++}
   else summary.passed++
   summary.rows.push(row)
 }
 return summary
}
module.exports={audit}
