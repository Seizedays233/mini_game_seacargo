// 网页和本机试玩共用同一套图鉴数据、首领阶段及终战配装。仅供临时模拟账号使用。
function demoProgress(unlockTrial,gallery){
 const {albums}=requireLocal('./collection'),{thresholds}=requireLocal('./enemy-file')
 const {merge,bossLevels}=requireLocal('./archive'),shop=requireLocal('./workshop')
 // 只预置第一章送达记录。新武器由登录后的正式补发逻辑解锁，不模拟点击或强制跳过剧情。
 // 仅给临时全图鉴档安排可辨认的演示时间，真实旧档不补造日期。
 const demoTime=(i,n)=>Date.now()-(1+(n-i)*7%n)*86400000
 const profile=merge(null,unlockTrial?{
   open:5,started:1,stages:Array.from({length:5},()=>({stamps:1}))
 }:{
   open:albums.length-1,started:1,pluginBits:7,arsenalBits:7,crabMail:1,queenDrop:1,
   bossMet:bossLevels.reduce((mask,i)=>mask|(1<<i),0),
   enemyCounts:thresholds.map(n=>({test:n})),
    enemyUnlockedAt:gallery?thresholds.map((_,i)=>demoTime(i,thresholds.length)):undefined,
    relicUnlockedAt:gallery?albums.map((items,i)=>items.map((_,j)=>demoTime(i,albums.length)+j*60000)):undefined,
   stages:albums.map((items,i)=>({
     album:items.reduce((mask,obj)=>mask|obj.bit,0),
     stamps:1,counts:bossLevels.includes(i)?{test:1}:{}
   }))
 })
 // 全收集、送达本身也会贡献津贴。只补差额，升级、退款与后续关卡奖励仍由游戏结算。
 const credit=unlockTrial?0:100000-shop.total({stamps:profile.stages.map(r=>r.stamps),album:profile.stages.map(r=>r.album)},[])
 return {profile,credit}
}

function bossTrial(bossPreview,enabled,defaultPhase=0){
 const teaKit=enabled&&bossPreview===18&&params.get('kit')==='tea'&&!params.has('approach')
 const teaPierce=teaKit&&params.get('pierce')==='1'
 const requestedMove=params.get('move')
 const teaMove=({vortex:'gaiwan',spill:'toad',sprout:'latch',kintsugi:'skip'})[requestedMove]||requestedMove
 // 老的单招链接没有写阶段时，从这招首次出现的阶段开始。指定阶段优先，已停用的招式回到本阶段首招。
 const teaRounds=teaKit?requireLocal('./tea-battle').rounds:null
 const phase=Number(params.get('phase')??(teaKit?Math.max(1,teaRounds.findIndex(r=>r.menu.some(([id])=>id===teaMove))+1):defaultPhase))
 const teaOpening=teaRounds?.[phase-1]
 const firstTeaMove=teaOpening?.menu.some(([id])=>id===teaMove)?teaMove:teaOpening?.opener
 const phaseTrial=enabled&&
   !params.has('approach')&&Number.isInteger(phase)&&phase>=1&&phase<=([3,8,14].includes(bossPreview)?2:[5,10,18].includes(bossPreview)?3:0)
 const phasePreview=phaseTrial?(s,awaken)=>{
   if(s.level+1!==bossPreview)return false
   const b=s.boss
   if(b.state==='ambush'){s.lure=null;awaken(true)}
   b.phase=phase
   const cuts=b.big?(b.deep||b.tea?[1,.65,.30]:[1,.60,.20]):[1,b.tea ? .50 : .40]
   b.hp=Math.round(b.max*cuts[phase-1])
   if(b.tea)requireLocal('./tea-battle').reset(b)
   if(teaKit){
     prepareTeaKit(s,teaPierce)
     b.previewMove=firstTeaMove
   }
   if(phase===3&&b.deep===9){
     b.riseFrom=b.y;b.y=b.cy-98
     s.p.y=b.cy+150;s.p.angle=s.p.face=-Math.PI/2;s.lookY=-1
   }
   return true
 }:null
 return {phaseTrial,phasePreview,phase,teaKit,teaPierce,teaRounds,firstTeaMove}
}

function prepareTeaKit(s,teaPierce){
 const kit=requireLocal('./range-saves').base(),shop=requireLocal('./workshop')
 const {linkStart,linkLevel,gated}=requireLocal('./rogue-catalog')
 const parts=shop.groups[0].slots
 kit.level=17;kit.slots=[0,1,4,5]
 kit.levels[parts[1]]=kit.levels[parts[4]]=linkLevel
 kit.guns[0]={stars:3,perks:[0,1,2],evos:[1]}
 kit.guns[1]={stars:9,perks:[0,1,2,0,1,3,0,2,5],evos:[0,linkStart+4,0]}
 kit.guns[4]={stars:6,perks:[0,1,2,0,1,3],evos:[0,linkStart+1]}
 if(teaPierce){
   kit.slots[3]=2;kit.guns[2]={stars:6,perks:[0,1,2,0,3,4],evos:[0,1]}
   s.weapon=3
 }else kit.guns[5]={stars:6,perks:[0,1,2,0,3,4],evos:[2,gated]}
 requireLocal('./arsenal').assign(s,kit.slots)
 s.gear=shop.gear(kit)
 const level=kit.guns.reduce((n,g)=>n+g.stars,0)
 Object.assign(s.rogue,{guns:kit.guns,weaponLevels:parts.map(i=>kit.levels[i]),level,base:level,free:0})
 requireLocal('./rogue').createRogue(s,playerOptions,{}).stats()
 s.ammo=s.capacity.slice()
 s.reserveAmmo=s.capacity.map((n,i)=>i?n*3:0)
}
