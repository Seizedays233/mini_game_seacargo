'use strict'
// 每条航线的几何与补给使用独立的随机序列，不消耗战斗或升星抽取序列。
const ch=require('./channels')
const config=require('./studio-data')
const {reshape,prepareRandom,geometry}=require('./studio-map')
const {enemies}=require('./studio-stats')
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function stream(seed,level){
 let state=(Math.imul(seed,2246822519)^Math.imul(level+1,3266489917))>>>0
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
function turn(x,y,k){
 switch((k+4)%4){case 0:return [x,y];case 1:return [-y,x];case 2:return [-x,-y];default:return [y,-x]}
}
function chains(m){
 const rows=[m.path]
 for(const [i,j,w,...pts] of m.cuts)rows.push([m.path[i],...pts,m.path[j]])
 for(const [i,pts,j] of m.branches)rows.push([m.path[i],...pts,...(j==null?[]:[m.path[j]])])
 return rows
}
// 三号塔的三处折返和藏品侧舱一起收短。出舱直道、首领闸道均保留原长，
// 让冲刺网和灯母房间仍有足够的反应距离，布防随后由 reshape 按所在路段重投影。
function shortenTower(m){
 const path=m.path,n=path.length-1,start=path[1],last=path[n],gate=path[n-1]
 const dx=last[0]-gate[0],dy=last[1]-gate[1]
 for(const p of new Set(chains(m).flat())){
   if(p===path[0]||p===last)continue
   for(let k=0;k<2;k++)p[k]=start[k]+(p[k]-start[k])*.68
 }
 last[0]=gate[0]+dx;last[1]=gate[1]+dy
 for(const [a,,,p] of m.cuts){
   const entry=path[a],len=length(entry,p)
   if(len<265)for(let k=0;k<2;k++)p[k]=entry[k]+(p[k]-entry[k])*265/len
 }
}
// 朝向依次为右、下、左、上。所有直通站都按上一段的行进方向出舱。
const heading=(a,b)=>(Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*2/Math.PI)+4)%4
function turnJoint(m,joint,k,front){
 const pivot=m.path[joint],group=i=>front?i<joint:i>joint
 const rotate=p=>{const [x,y]=turn(p[0]-pivot[0],p[1]-pivot[1],k);p[0]=pivot[0]+x;p[1]=pivot[1]+y}
 for(let i=0;i<m.path.length;i++)if(group(i))rotate(m.path[i])
 for(const [a,b,,...q] of m.cuts)if(group(a)||group(b))q.forEach(rotate)
 for(const [a,q,b] of m.branches)if(group(a)||group(b??a))q.forEach(rotate)
}
function draft(old,level,rng,scale,entry){
 const {path,cuts,branches}=old
 const m={...old,path:path.map(p=>p.slice()),cuts:cuts.map(([a,b,r,...q])=>[a,b,r,...q.map(p=>p.slice())]),
   branches:branches.map(([a,q,b])=>[a,q.map(p=>p.slice()),b])}
 const pts=m.path,n=pts.length-1
 if(level===4&&rng)shortenTower(m)
 const target=ch.measure(pts)
 const boss=[2,4,7,9,13,17].includes(level)
 // 切分完整路段。只在没有近路或侧舱跨过的接头转向，保持所有岔口相连。
 const joints=[]
 for(let i=1;i<n;i++){
   if(cuts.some(([a,b])=>a<i&&i<b)||branches.some(([a,,b])=>a<i&&i<b))continue
   if(level===8&&i<=2)continue
   joints.push(i)
 }
 // 首领闸道不能转动。珊瑚窄峡和茶楼只在无跨线的接头转动前段及其支线。
 // 入口水平时可以直接镜像，竖直时选不会把起点压到支路上的接头。
 const linkedBoss=boss&&entry!=null
 if(linkedBoss){
   if(entry===3&&level!==4)turnJoint(m,level===2?2:5,-1,true)
   if(entry===1)turnJoint(m,1,1,true)
 }else if(scale>.5&&joints.length&&level!==3){
   turnJoint(m,joints[Math.floor(rng()*joints.length)],rng()<.5?1:-1,boss)
 }
 // 沉船船坞从潜艇向左出发，终点从下方进入升降站，塔区沿原方向向上出舱。
 const sy=level===3?-1:(!boss&&level!==8&&rng&&rng()<.5)?-1:1
 const sx=linkedBoss&&entry%2===0?(entry===2?-1:1):level!==3&&rng&&rng()<.5?-1:1
 const k=(!boss&&level!==3&&level!==8&&rng)?Math.floor(rng()*4):0
 const all=new Set(chains(m).flat())
 const [ox,oy]=pts[0]
 for(const p of all){
   const [x,y]=turn((p[0]-ox)*sx,(p[1]-oy)*sy,k)
   p[0]=x;p[1]=y
 }
 if(!boss&&entry!=null){
   const rotation=entry-heading(pts[0],pts[1])
   if(rotation)for(const p of all)[p[0],p[1]]=turn(p[0],p[1],rotation)
 }
 if(!rng)return m
 // 岔口移动后，支路按两个端点的新位移插值，再各自选择折线路径。
 const off=pts.map((p,i)=>{
   if(!i)return [0,0]
   const a=pts[i-1],b=pts[i+1]
   const limit=Math.min(187,length(a,p)*.23,b?length(b,p)*.24:185)*scale
   const jitter=()=>limit*(rng()*2-1)
   if(i===1)return [a[0]===p[0]?0:jitter(),a[1]===p[1]?0:jitter()]
   if(i===n)return [a[0]===p[0]?0:jitter(),a[1]===p[1]?0:jitter()]
   return [jitter(),jitter()]
 })
 // 万响第一次扑咬的水道必须竖直向下。首领关尾端为完整直线闸道。
 if(level===8)off[2][0]=off[1][0]
 off[n][pts[n][0]===pts[n-1][0]?0:1]=off[n-1][pts[n][0]===pts[n-1][0]?0:1]
 if(boss)off[n]=off[n-1].slice()
 function bends(a,b,q,span){
   for(let i=0;i<q.length;i++){
     const t=(i+1)/(q.length+1)
     for(let j=0;j<2;j++)q[i][j]+=(1-t)*off[a][j]+t*off[b??a][j]+span*(rng()*2-1)*scale
   }
 }
 for(const [a,b,,...q] of m.cuts)bends(a,b,q,90)
 for(const [a,q,b] of m.branches)bends(a,b,q,145)
 for(let i=1;i<=n;i++){
   pts[i][0]+=off[i][0];pts[i][1]+=off[i][1]
   pts[i][2]=Math.max(path[i][2],Math.round(path[i][2]+(rng()-.37)*12))
 }
 const ratio=target/ch.measure(pts)
 for(const p of all){p[0]*=ratio;p[1]*=ratio}
 return m
}
function side(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])}
function gap(a,b,p){
 const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1)
 return Math.hypot(a[0]+dx*u-p[0],a[1]+dy*u-p[1])
}
function valid(m,level){
 const chainsNow=chains(m),edges=[],last=m.path.length-1,exit=m.path[last]
 const boss=[2,4,7,9,13,17].includes(level)
 if(length(m.path[0],m.path[1])<270||length(exit,m.path[last-1])<(boss?575:270))return false
 for(const [idx,chain] of chainsNow.entries()){
   if(idx&&idx<=m.cuts.length){
     const [a,b]=m.cuts[idx-1]
     if(ch.measure(chain)>ch.measure(m.path.slice(a,b+1))*.94||length(chain[0],chain[1])<238)return false
   }
   for(let j=1;j<chain.length;j++){
     const a=chain[j-1],b=chain[j],len=length(a,b)
     if(len<145)return false
     const r=idx?108:b[2]
     // 门周围有实体舱壁，不允许旁路穿入。拐角不应与不相连的航段重合。
     if(a!==m.path[0]&&gap(a,b,m.path[0])<281)return false
     if(b!==exit&&gap(a,b,exit)<281)return false
     if(boss&&b!==exit&&gap(a,b,[exit[0],exit[1]+(level===2?365:-365)])<215)return false
     for(const [c,d,width] of edges){
       if(a===c||a===d||b===c||b===d){
         const o=a===c||a===d?a:b,f=o===a?b:a,g=o===c?d:c
         const dot=((g[0]-o[0])*(f[0]-o[0])+(g[1]-o[1])*(f[1]-o[1]))/(len*length(c,d))
         if(dot>.79)return false
         continue
       }
       if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return false
       const margin=r+width-6
       if(gap(a,b,c)<margin||gap(a,b,d)<margin||gap(c,d,a)<margin||gap(c,d,b)<margin)return false
     }
     edges.push([a,b,r])
   }
 }
 if(level>=10){
   // 避免拦网被挤到第一个捷径守卫身上，或伸进相邻转角。
   const preview=ch.chart({level,startY:0,walls:[]},m)
   if(preview.cuts.some(c=>c.netDistance>250||c.netDistance>c.parts[0].len-26))return false
 }
 return true
}

// 新手教学与挑战仍使用原始直道。肉鸽首关用五段等总长航道，引导冲刺网前后留出直道。
function firstPlan(rng){
 const a=355+Math.floor(rng()*120),b=500+Math.floor(rng()*72),c=385+Math.floor(rng()*62)
 const e=378+Math.floor(rng()*70),h=Math.floor(rng()*4)
 return {a,b,c,e,h}
}
function first(s,rng){
 const {a,b,c,e,h}=firstPlan(rng),d=s.route.length-a-b-c-e
 const side=rng()<.5?1:-1,last=rng()<.5?1:-1
 const path=[[0,0]]
 for(const [len,i] of [[a,h],[b,h+side],[c,h],[d,h+last],[e,h]]){
   const [x,y]=turn(len,0,i),p=path[path.length-1]
   path.push([p[0]+x,p[1]+y,108+Math.floor(rng()*17)])
 }
 const m={path,cuts:[],branches:[],halls:[[1,136],[2,138],[3,133],[4,130]]}
 const custom=s.walls.filter(w=>w.placedWall)
 s.walls=[]
 const sea=s.sea=ch.chart(s,m)
 for(const w of custom){
   const center=sea.at(s.startY-w.y-w.h/2,clamp(w.x+w.w/2-195,-72,72))
   w.x=center.x-w.w/2;w.y=center.y-w.h/2
   s.walls.push(w)
 }
 s.home=ch.cabin(sea.start.x,sea.start.y,sea.main[0].angle)
 s.goal=ch.cabin(sea.end.x,sea.end.y,sea.main[4].angle+Math.PI)
 const axis=sea.main[1]
 s.walls.push({...ch.pos(axis,b*.53),k:'net',axis,half:axis.r+5,thick:7})
 for(const edge of [sea.main[0],sea.main[2],sea.main[4]]){
   for(const dir of [-1,1]){
     const p=ch.pos(edge,edge.len*.52,(edge.r-27)*dir)
     s.walls.push({x:p.x-22,y:p.y-22,w:44,h:44,k:'pipe'})
   }
 }
 for(const obj of new Set([...s.items,...s.enemies,...s.relics,...s.barrels])){
   const u=s.startY-obj.y
   const pt=sea.at(u,clamp(obj.x-195,-67,67))
   Object.assign(obj,pt)
   if(obj.hp){obj.ox=obj.x;obj.oy=obj.y;obj.angle=sea.section(u).angle+Math.PI}
 }
}
function clear(s,p,r){
 if(!ch.base(s,p.x,p.y,r))return false
 for(const w of s.walls){
   if(w.axis){if(dist(w,p)<65)return false;continue}
   if(Math.hypot(clamp(p.x,w.x,w.x+w.w)-p.x,clamp(p.y,w.y,w.y+w.h)-p.y)<r+3)return false
 }
 return true
}
// 旧补给点保留槽位编号以兼容地图草稿与存档，奖励在射开时独立抽取。
// 守卫的武器仍随配装变化。教学直道与挑战不经过这里。
function arm(s,guns){
 const rng=stream(s.rogue.seed+733,s.level),slots=[1,2,3]
 const draw=list=>Math.floor(rng()*list.length)
 const distance=o=>{
   const {edge,d}=s.sea.locate(o)
   return edge.kind==='main'?d:s.sea.length+d
 }
 // 沿用原来的抽取顺序，避免相同种子下守卫持枪变化。
 const deck=[]
 for(const o of guns.sort((a,b)=>distance(a)-distance(b))){
   if(!deck.length)deck.push(...slots)
   if(o.fixedGun){const i=deck.indexOf(o.gun);if(i>=0)deck.splice(i,1)}
   else o.gun=deck.splice(draw(deck),1)[0]
 }
 const ids=slots.map(i=>s.guns[i])
 // 狭道中保持步枪和声爆炮的回避限制，至少有一把可用副武器。
 const narrow=ids.filter(id=>id!==1&&id!==3)
 for(const e of s.enemies)if(e.gun!=null&&!e.fixedGun){
   const pick=s.sea.locate(e).edge.r<96?narrow:ids
   e.gun=pick[draw(pick)]
 }
}
// 每项补给在原来所属水道内找落点。氧气只小幅前后移动。
function supply(s,rng){
 const sea=s.sea,placed=[]
 // 藏品在重跑时会变成补给，避免改变同航线其余宝箱的编号。
 const protects=o=>o.hidden||o.gateSupply||o.kind==='relic'||o.extra||s.relics.some(q=>q.gone&&dist(q,o)<.05)
 arm(s,s.items.filter(o=>o.kind==='gun'&&!protects(o)))
 // 保留隐藏箱和已收集藏品替代品的落点，单独分配兼容编号。
 const bonus=stream(s.rogue.seed+1193,s.level)
 for(const o of s.items)if(o.kind==='gun'&&protects(o)&&!o.fixedGun)o.gun=1+Math.floor(bonus()*3)
 for(const o of s.items.filter(o=>protects(o)||o.spread===0))placed.push(o)
 for(const o of s.items){
   if(protects(o)||o.spread===0)continue
   const {edge,u}=sea.locate(o)
   const amount=o.spread??(o.kind==='tank'?93:155)
   for(let n=0;n<22;n++){
     const at=clamp(u+(2*rng()-1)*amount,36,edge.len-36)
     const p=ch.pos(edge,at,(rng()-.5)*(o.kind==='tank'?36:60))
     if(!clear(s,p,16)||dist(p,s.home)<160||dist(p,s.goal)<135||
       placed.some(q=>dist(q,p)<80)||s.barrels.some(q=>dist(q,p)<75)||
       s.pumps.some(q=>dist(q,p)<57)||sea.zones?.some(q=>dist(q,p)<68)||
       s.enemies.some(q=>dist(q,p)<q.r+24))continue
     if(s.level===8&&dist(p,sea.designAt(1170))<146)continue
     if([2,4,7,9,13,17].includes(s.level)&&dist(p,s.goal)<590)continue
     Object.assign(o,p)
     break
   }
   placed.push(o)
 }
}
// 直接选关、续关和重试都用同一个种子还原上游的几何，不必先实跑上一关。
// 潜艇、深潜吊舱和跨区缆舱有独立的上下客地点，不串接它们两侧的水道。
function plan(level,seed,training,src=geometry(level,ch.charts[level])){
 let entry
 if(level===1)entry=training||!seed?3:firstPlan(stream(seed,0)).h
 else if(level===4)entry=3
 else if([2,11,12,14,16,17].includes(level)){
   const path=plan(level-1,seed,training).path
   entry=heading(path[path.length-2],path[path.length-1])
 }
 // 沿用旧的无种子航程时也要连通，只改变朝向，不改物件、宽度和里程。
 if(!seed){
   if(level!==3&&(entry==null||heading(src.path[0],src.path[1])===entry))return src
   return draft(src,level,null,0,entry)
 }
 const rng=stream(seed,level)
 for(let n=0;n<48;n++){
   const m=draft(src,level,rng,n<24?1:n<38?.65:.35,entry)
   if(valid(m,level))return m
 }
 return draft(src,level,rng,0,entry)
}
function build(s){
 const seed=s.rogue?.seed
 if(!seed){
   reshape(s,ch,plan(s.level,0,false,s.sea.data))
   s.p.angle=s.p.face=s.home.angle
   return
 }
 prepareRandom(s,ch)
 if(s.level===0)first(s,stream(seed,0))
 else{
   reshape(s,ch,plan(s.level,seed,s.rogue.fromTutorial,s.sea.data))
   // 航程是全局共享的关卡定义。只修改本趟随机航程的里程，避免影响挑战和编辑器。
   if(s.level===4)s.route={...s.route,length:s.sea.length}
 }
 s.p.angle=s.p.face=s.home.angle
 // 侧壁货箱保持在水道侧面，防止旋转后的箱角切入通路。敌人离开门框和箱体。
 const sea=s.sea
 for(const w of s.walls){
   if(w.axis)continue
   const mid={x:w.x+w.w/2,y:w.y+w.h/2},q=sea.locate(mid),e=q.edge
   // 轴向行走或扇形摇杆会偏离精确中线。给斜向水道再留一名潜水员的宽度。
   if(centerDistance(sea,mid)<Math.hypot(w.w,w.h)/2+38){
     const sign=(mid.y-e.a.y)*e.ux-(mid.x-e.a.x)*e.uy<0?-1:1
     const point=ch.pos(e,clamp(q.u,90,e.len-90),sign*Math.max(63,e.r-25))
     w.x=point.x-w.w/2;w.y=point.y-w.h/2
   }
 }
 arrange(s)
 paceOxygen(s)
 flank(s)
}
// 调整主路的满氧瓶，不动清场奖励、支路、捷径、手工瓶或原来的随机数序列。
function paceOxygen(s){
 const {level,sea}=s
 if(config.maps?.[level]?.balance?.oxygen===false)return
 // 第一章低星时，第二关的首瓶原本要清完整波，第三、四关第一个补给点也偏远。
 const first=[0,1450,1550,1250][level]
 if(first){
   // 逆流推进器在地图建好后才出现。即使已经领过，也预留相同的位置。
   const plugin=level===2&&(sea.designAt||sea.at)(sea.data.pumps[0]-314)
   for(let n=0;n<=12;n++){
     const p=sea.at(first+(n%2?1:-1)*Math.ceil(n/2)*36)
     if(plugin&&dist(p,plugin)<75)continue
     if(!clear(s,p,16)||s.items.some(o=>dist(o,p)<70)||s.barrels.some(o=>dist(o,p)<90)||
       s.pumps.some(o=>dist(o,p)<75)||s.enemies.some(o=>dist(o,p)<o.r+26))continue
     s.items.push({kind:'tank',group:-1,x:p.x,y:p.y})
     break
   }
 }
 if(level<7)return
 // 海沟后半段留出一场交火的间隔。仅在下一个满氧点仍够近时撤掉中间的一瓶。
 // 门前补给与首领一起稍后生成。最后一段有门前瓶时不在相邻位置重复摆放。
 const tanks=[]
 for(const o of s.items){
   if(o.kind!=='tank'||o.hidden||o.gateSupply||o.extra||o.inCut||o.trigger||s.relics.some(q=>q.gone&&dist(q,o)<.05))continue
   const {d,edge}=sea.locate(o)
   if(edge.kind==='main')tanks.push({o,d})
 }
 tanks.sort((a,b)=>a.d-b.d)
 const end=sea.length-([7,9,13,17].includes(level)?612:0),remove=new Set()
 let last=0
 for(let i=0;i<tanks.length;i++){
   const {o,d}=tanks[i],next=tanks[i+1]?.d??end
   const nearExit=end-d<310&&(level<10||end-last<=2150)
   if(!o.placedTank&&(nearExit||i>0&&next-last<=2150&&d-last<1450))remove.add(o)
   else last=d
 }
 s.items=s.items.filter(o=>!remove.has(o))
}
// 各关理论上限 2 / 5 / 10 / 16 / 21 级，最多加 0 / 0 / 1 / 2 / 3 处侧翼。
// 只看关卡和种子，不根据玩家抽到的枪和实际等级加压。每关可单独关闭补位。
function flank(s){
 const {sea,level,rogue}=s
 let groups=Math.floor((rogue.cap-1)/6)
 // 1-4 船坞的原有守卫对低射速单体武器已经有足够压力。
 if(!groups||level===3||config.maps?.[level]?.balance?.flank===false)return
 const main=s.enemies.map(e=>({e,...sea.locate(e)})).filter(a=>a.edge.kind==='main')
 const density=main.length*1000/sea.length
 if(density>=8)return // 收短后的 1-5 主路本就密集。
 const type=level<5||level>=10?0:5,{r,hp}=enemies[type],size=density>=5.5?1:2
 const rng=stream(rogue.seed+2107,level),used=[]
 const boss=[2,4,7,9,13,17].includes(level)
 const end=sea.length-(boss?990:430)
 const candidates=main.filter(({e,edge,d})=>e.type===type&&e.gun==null&&edge.r>=104&&d>=sea.length*.20&&d<=end)
 let nextId=1+s.enemies.reduce((m,e)=>Math.max(m,e.id),-1)
 while(candidates.length&&groups){
   const {e,edge,u,d}=candidates.splice(Math.floor(rng()*candidates.length),1)[0]
   if(used.some(v=>Math.abs(d-v)<1160))continue
   const nearby=s.enemies.filter(a=>dist(a,e)<165)
   if(nearby.length>4)continue
   // 靠着原有近战小兵结队。只占同一侧，另一侧要能容纳整名投递员通过。
   const off=(e.y-edge.a.y)*edge.ux-(e.x-edge.a.x)*edge.uy
   const side=off<0?-1:1
   let added=0
   for(const [delta,width] of [[38,45],[-34,64],[0,76],[64,68],[-64,42]]){
     const along=u+delta
     if(along<100||along>edge.len-100)continue
     const p=ch.pos(edge,along,side*width)
     if(!clear(s,p,r+6)||sea.locate(p).edge!==edge||dist(s.home,p)<300||dist(s.goal,p)<(boss?690:300)||
        s.items.some(t=>dist(p,t)<62)||s.pumps.some(t=>dist(p,t)<105)||
        s.barrels.some(t=>dist(p,t)<88)||sea.zones?.some(t=>dist(p,t)<150)||
        s.enemies.some(t=>dist(p,t)<r+t.r+9)||s.enemies.filter(t=>dist(p,t)<165).length>=5)continue
     if([-84,-42,0,42,84].some(v=>{
       const q=ch.pos(edge,along+v,-side*(edge.r-26))
       return !clear(s,q,22)||s.enemies.some(t=>dist(q,t)<t.r+24)
     }))continue
     // 不持枪，不绑定清场锁或额外武器掉落。原守卫的编号和巡逻相位保持不变。
     s.enemies.push({...p,ox:p.x,oy:p.y,id:nextId++,type,hp,max:hp,r,angle:edge.angle+Math.PI,
       group:-1,flank:true,state:'patrol',phase:0,wait:0,freeze:0,flash:0})
     if(++added>=size||nearby.length+added>=5)break
   }
   if(added){groups--;used.push(d)}
 }
}
// 岔路转角会把原先隔开的两个出生点投到一起。保留兵种、编队及落点所属边，
// 沿同一条边找最近的可用位置，使蠕虫和它看守的缆绳仍处在同一段。
function arrange(s){
 const sea=s.sea
 function nearest(obj,ok,offsets,range){
   const {edge,u}=sea.locate(obj)
   for(let d=0;d<=range;d+=24){
     for(const sign of d?[-1,1]:[1])for(const off of offsets){
       if(Math.abs(off)+12>edge.r)continue
       const pt=ch.pos(edge,clamp(u+d*sign,24,edge.len-24),off)
       if(ok(pt)){Object.assign(obj,pt);return true}
     }
   }
   return false
 }
 for(const o of [...s.barrels,...s.pumps,...(sea.zones||[])]){
   const gap=o.r||1
   const good=p=>clear(s,p,gap)&&sea.water(p.x,p.y,gap)
   if(!good(o))nearest(o,good,o.axis?[0]:[46,-46,30,-30,0],192)
 }
 const group=[]
 for(const enemy of s.enemies){
   const safe=p=>dist(p,s.home)>200&&dist(p,s.goal)>200&&clear(s,p,enemy.r)&&
     (s.level<10||s.barrels.every(b=>dist(p,b)>=enemy.r+b.r+4))&&
     group.every(q=>dist(p,q)>=(q.r+enemy.r)*(s.level>=10?1:.94))
   if(!safe(enemy)){
     nearest(enemy,safe,[0,-26,26,-49,49,-64,64],264)
     enemy.ox=enemy.x;enemy.oy=enemy.y
   }
   group.push(enemy)
 }
 supply(s,stream(s.rogue.seed+377,s.level))
 const fixed=o=>o.hidden||o.kind==='relic'||!!o.extra||s.relics.some(q=>q.gone&&dist(q,o)<.05)
 const goods=s.items.slice().sort((a,b)=>Number(fixed(b))-Number(fixed(a)))
 // 首领房的补氧瓶在 encounter.setup 时才生成，提前预留闸门前 612 的落点。
 const kept=[2,7,9,13,17].includes(s.level)?[{x:s.goal.x,y:s.goal.y+(s.level===2?612:-612)}]:[]
 // 随机补给找不到落点时会回退到原位，二次避让其他补给时也不能压进精英身体。
 const elites=s.enemies.filter(e=>e.type>=10)
 for(const o of goods){
   const free=p=>clear(s,p,10)&&kept.every(other=>dist(other,p)>52)&&s.barrels.every(b=>dist(p,b)>42)&&
     elites.every(e=>dist(e,p)>=e.r+24)
   if(!free(o)&&!fixed(o))nearest(o,p=>free(p)&&dist(p,s.home)>148&&dist(p,s.goal)>138,[0,22,-22],216)
   kept.push(o)
 }
}

function centerDistance(sea,p){
 const {edge,u}=sea.locate(p)
 return dist(ch.pos(edge,u),p)
}
module.exports={build}
