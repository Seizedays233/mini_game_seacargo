'use strict'
// 只保存本局的变化。路线、射线碰撞、捷径边的循环引用和侧舱补给由 reset 重建。
// 凭证、持久化和发奖由分享流程负责，这里只还原氧气耗尽时的现场。
const {layout,base:inWater,units}=require('./voyage')
const {placeRelics,starScale,bossDrops,spawnBossDrop}=require('./collection')
const lure=require('./lure')
const placePowder=require('./powder')
const {fuse}=require('./explosives')
const createEncounter=require('./boss')
const {pools,reelRules}=require('./deep-battle')
const dialogue=require('./trench-dialogue')
const crab=require('./crab'),queen=require('./queen')
const oxygen=require('./oxygen')
const {validId,validGear}=require('./clear-record')
const arsenal=require('./arsenal')
const {weapons:wp,guns:guardGuns}=require('./studio-stats')

const {revision:mapRevision}=require('./studio-map')
const version=4
const counters=['hits','kills','nets','salvaged','bubbles','tanks','fired']
const fields=[...counters,'elapsed','atBossGate','approachTime','approachRevives','bonus','lookX','lookY','reload','weapon','owned','ammo','cd',
  'cacheMask','lesson','catchup','shots','darts','enemies','attackDelay','lastGun']
const select=(obj,keys)=>{const out={};for(const k of keys)out[k]=obj[k];return out}
const copy=obj=>JSON.parse(JSON.stringify(obj))
const branches=s=>s.sea?s.sea.branches:[]
const route=s=>s.boss&&s.boss.active?s.boss.route:s
const drop=a=>a.dropped||a.kind==='bubble'
// 兼容旧版救援现场，忽略废弃弹药，保留同场的氧气泡和副枪。
const keepLoot=(s,a)=>a.kind!=='gun'||arsenal.canSupply(s,a.gun)
function capture(s){
 if(s.challenge||s.mode!=='lost'||s.revives>=2)return null
 const active=s.boss&&s.boss.active,world=route(s)
 const trophy=bossDrops[s.level],loose=trophy&&world.items.find(a=>a.key===trophy.key&&!a.gone)
 const boss=s.boss?{...s.boss}:null
 if(boss)delete boss.route
 const snap={
   v:version,mapRevision:mapRevision(s.level),gear:s.gear,guns:s.guns,charge:s.charge,reserveUsed:s.reserveUsed,level:s.level,replay:s.replay,revives:s.revives,length:s.route.length,
   run:select(s,fields),metrics:select(s,['runId','retries','dashes','criticals','damageDealt','bossDamage','shotCounts']),
   player:select(s.p,['x','y','angle','face']),boss,lure:lure.saved(s),
   walls:s.walls.map(w=>!!w.gone),pumps:s.pumps.map(m=>[m.rest,m.phase]),
   // 位置只用于比对布点，复活使用关卡原有碰撞半径和捷径归属。
   barrels:s.barrels.map(b=>({x:b.x,y:b.y,gone:!!b.gone,fuse:b.gone?0:(b.fuse??0),owner:b.owner})),
   visited:branches(s).map(b=>!!b.visited),
   // 保留原有数组顺序。拾取的固定物品仍占位，掉落物只保留未领走的部分。
   fixed:world.items.filter(a=>!drop(a)&&!a.dropHint).map(a=>(a.gone?1:0)|(a.hidden?2:0)),
   // 动态藏品只保存掉落点。恢复时由本关定义重建，不接收快照里的故事或物品编号。
   trophy:loose?{x:loose.x,y:loose.y}:undefined,
   loot:world.items.filter(a=>drop(a)&&!a.gone&&keepLoot(s,a)),
   outside:active?world.enemies:[],inside:active?s.items.filter(a=>keepLoot(s,a)):[]
 }
 // 炸桶和守卫同帧致命时，关卡会提前结算。保留掉落，不把已击败的守卫写回复活现场。
 snap.run.enemies=snap.run.enemies.filter(e=>e.hp>0)
 // 保留本趟拾取的首领藏品位供新收数统计，恢复时仍须核对该账号的所有权。
 snap.run.cacheMask&=~s.album[s.level]|(trophy?.bit||0)
 return copy(snap)
}
const num=(x,min=0,max=1e6)=>Number.isFinite(x)&&x>=min&&x<=max
const int=(x,max=1e6)=>Number.isInteger(x)&&num(x,0,max)
const bit=x=>typeof x==='boolean'
const list=(a,max,test)=>Array.isArray(a)&&a.length<=max&&a.every(test)
const tuple=(a,n,test)=>list(a,n,test)&&a.length===n
const point=a=>a&&num(a.x,-50000,50000)&&num(a.y,-50000,50000)
const shot=b=>point(b)&&int(b.k,6)&&(b.k!==5||num(b.charge,0,arsenal.chargeTime))&&(b.k!==6||bit(b.back))&&num(b.r,1,10)&&num(b.v,1,800)&&num(b.a,-10,10)&&
  num(b.len,1,500)&&num(b.distance,0,b.len)&&list(b.hit,64,id=>int(id)||id==='boss')
const fractions=['powerFraction','rifleFraction','pierceFraction','sonicFraction','scatterFraction','chargedFraction','discFraction']
const fraction=a=>fractions.every(k=>a[k]===undefined||num(a[k],-.500001,.500001))
const enemy=a=>point(a)&&fraction(a)&&int(a.id)&&int(a.type,units.length-1)&&num(a.hp,1,a.max)&&
  num(a.max,1,a.training&&a.type===0?20:units[a.type][1])&&a.r===units[a.type][2]&&num(a.phase)&&num(a.angle,-10,10)&&
  (['patrol','burst','rush','rest'].includes(a.state)||a.gun===5&&a.state==='charge'&&num(a.lane,1,guardGuns[5].range)&&num(a.wait,0,guardGuns[5].windup)||a.type===6&&a.state==='spit'||a.state&&a.state===({5:'flank',6:'inhale',7:'pull',9:'echo'})[a.type])&&
  (a.gun==null||int(a.gun,6))&&(a.wire==null||a.type===7&&tuple(a.wire,2,x=>num(x,-50000,50000))&&
    a.wire[0]<=a.wire[1]&&a.wire[1]-a.wire[0]<=240)
function loot(a){
 if(!point(a)||!num(a.age))return false
 if(a.kind==='gun')return a.dropped&&int(a.gun,3)&&int(a.amount,100)
 if(a.kind!=='bubble'||a.dropped||a.reinforcement!==undefined&&!bit(a.reinforcement))return false
 const n=oxygen.amount(a)
 return (a.amount===undefined||Number.isInteger(a.amount))&&
   (a.reinforcement?num(n,oxygen.guardMin,oxygen.guardMax):n===5||num(n,oxygen.min,oxygen.max+1))
}
function validBarrels(a,base){
 // 初版快照只兼容未增加爆炸桶的关卡，防止丢失状态后把炸毁的桶重新放回场景。
 if(a.v===1)return !base.barrels.length&&a.barrels===undefined
 if(!Array.isArray(a.barrels)||a.barrels.length!==base.barrels.length)return false
 return base.barrels.every((slot,i)=>{
   const b=a.barrels[i]
   if(!b||b.x!==slot.x||b.y!==slot.y||!bit(b.gone)||!num(b.fuse,0,b.gone?0:fuse))return false
   // 引信必须带有点火方；未点燃的桶不能残留点火方，否则可能被另一场爆炸误触发。
   if(b.owner===undefined)return b.fuse===0
   return (b.owner==='player'||b.owner==='enemy')&&(b.gone||b.fuse>0)
 })
}
function validDeepBoss(b){
 if(!dialogue.valid(b))return false
 if(b.mailDrop||b.mailTank||b.lampDrop||!num(b.exposed,0,2)||!int(b.round)||(b.lastReal!=null&&!int(b.lastReal,2)))return false
 if(b.deep===9&&b.phase===3&&!num(b.riseFrom,b.cy-200,b.cy+200))return false
 const a=b.cast
 const moves=pools[b.deep][b.phase-1]
 if(!list(b.recent,moves.length,i=>int(i,moves.length-1))||new Set(b.recent).size!==b.recent.length)return false
 if(!a)return true
 if(b.state!=='fight'||!moves.includes(a.move)||!num(a.age,0,a.span)||!num(a.span,1,b.deep===9&&b.phase===3?7.38:6))return false
 const near=q=>point(q)&&Math.abs(q.x-b.cx)<=180&&Math.abs(q.y-b.cy)<=200
 // 旧版本吞潮始终原地释放，尚未记录起始位置，也没有记下选招顺序。
 if(b.recent.length&&moves[b.recent[b.recent.length-1]]!==a.move)return false
 if(a.move==='breath'){
   const jet=a.backwash
   if(!jet)return a.span===3.65&&(a.from===undefined||near(a.from))
   return b.phase===2&&near(a.from)&&a.span===4.92&&jet.show===2.45&&jet.at===3.76&&jet.half===42&&
     tuple(jet.lanes,2,l=>near(l.from)&&near(l.to))
 }
 if(!near(a.from))return false
 if(b.deep===7){
   const strong=b.phase===2
   if(a.move==='rush'){
     const leg=q=>near(q.to)&&tuple(q.anchors,2,near)
     if(!leg(a))return false
     if(a.span===3.49)return !a.rebound // 兼容原先的单次冲撞
     return strong&&a.span===4.78&&(a.age<reelRules.crash?!a.rebound:
       near(a.rebound.from)&&leg(a.rebound)&&Math.hypot(a.rebound.from.x-a.to.x,a.rebound.from.y-a.to.y)<1e-6)
   }
   if(a.move==='slam')return near(a.target)&&a.lock===1.35&&a.land===2.35&&
     (a.span===3.23||strong&&a.span===3.86)
   if(a.move==='snare')return near(a.center)&&a.lock===.74&&a.tight===2.04&&
     (strong?a.span===2.71&&a.radius===84&&near(a.other)&&a.other.y===a.center.y&&Math.abs(a.other.x-a.center.x-114)<1e-6:
       (a.span===2.71||a.span===3.32)&&a.radius===94&&!a.other)
   if(a.move==='haul'){
     const net=q=>num(q.netY,b.cy-190,b.cy+190)&&(q.struck===undefined||bit(q.struck))
     return a.launch===1.18&&a.end===3.1&&Math.abs(a.fromY-b.cy)===190&&
       a.toY===2*b.cy-a.fromY&&net(a)&&Math.abs(a.gapX-b.cx)===70&&a.gapR===(strong?44:57)&&
       (a.second?strong&&a.span===5.5&&net(a.second)&&a.second.gapX===2*b.cx-a.gapX:
         a.span===4||!strong&&a.span===3.72)
   }
   return b.phase===2&&a.move==='swing'&&near(a.pivot)&&a.radius===214&&num(a.start,-4,4)&&num(a.end,-4,4)
 }
 // 兼容还没有二段回击的旧航程：新字段与二段时长必须配套。
 if(a.move==='sonar'){
   const r=a.reply,reverse=b.phase===3
   const wave=w=>num(w.radius,26,440)&&num(w.angle,-4,4)&&w.arc===[0,.48,.40,.33][b.phase]&&
     (w.struck===undefined||bit(w.struck))
   if(a.launch!==1.12||a.end!==3.32||!wave(a))return false
   if(!r)return a.span===4.15
   return b.phase>1&&wave(r)&&r.reverse===reverse&&r.show===(reverse?2.9:1.67)&&
     r.launch===(reverse?4.28:2.78)&&r.end===(reverse?6.48:4.98)&&a.span===(reverse?7.38:5.88)
 }
 if(a.move==='snap'){
   const fork=a.fork===true
   return (a.fork===undefined||fork&&b.phase===2)&&a.span===(b.phase===1?4.25:5.35)&&a.biteR===57&&
     list(a.spots,fork?4:b.phase+1,(q,j)=>near(q)&&q.show===.16+1.25*Math.min(2,j)&&q.show<=a.age&&
       q.at===q.show+(fork&&j>=2?1.30:1.03))&&(!fork||a.spots.length!==3)
 }
 if(a.move==='hush'){
   const d=a.drift
   if(a.inside!==undefined&&(![-1,0,1].includes(a.inside)||a.cover!==(a.inside>=0)))return false
   if(a.hit!==2.32||!tuple(a.safe,2,near)||a.safeR!==(b.phase===1?61:49)||a.cover!==undefined&&!bit(a.cover))return false
   if(!d)return a.span===3.7
   return b.phase===3&&a.span===6.08&&d.begin===2.32&&d.end===4.88&&tuple(d.origin,2,near)&&
     tuple(d.dest,2,near)&&tuple(d.pulses,2,(t,j)=>t===(j?4.88:3.6))
 }
 if(a.move==='hunt')return Math.abs(a.side)===1&&
   (a.mark===null||near(a.mark)&&num(a.markAt,0,a.age))&&
   (a.age<3.3?a.target===null:near(a.target)&&near(a.launch))&&
   (a.echo===undefined?a.span===5.83:b.phase===3&&a.span===7.13&&
     (a.age<4.75?a.echo===null:near(a.echo)&&a.echo.show===4.75&&a.echo.at===6.05&&a.echo.r===58))
 if(a.span>6)return false
 return a.move==='trio'&&tuple(a.fish,3,near)&&int(a.real,2)&&point(a.lamp)&&num(a.scale,.14,.24)&&int(a.hits,3)&&
   (a.hits===3?num(a.broken,1.2,Math.min(4.37,a.age)):a.broken===null)&&
   ((a.broken??a.age)<1.95?a.targets===null:tuple(a.targets,3,near))
}
function validBoss(b,base){
 if(!base)return b===null
 if(!point(b)||!fraction(b)||!bit(b.active)||b.big!==base.big||b.max!==base.max||b.cx!==base.cx||b.cy!==base.cy||
   b.dir!==base.dir||b.r!==base.r||b.halfX!==base.halfX||b.halfY!==base.halfY||!num(b.time)||
   !int(b.serial)||!num(b.clock)||!num(b.spawn,0,10)||!num(b.prep,0,1)||!num(b.hp,0,base.max)||!int(b.phase,b.big?3:2)||!b.phase)return false
 if(b.state==='ambush'){
   if(!b.active||b.deep!==9||b.hp!==b.max||b.phase!==1||b.cast||b.time!==0)return false
 }else if(b.active?!['fight','shift'].includes(b.state):!['waiting','dead'].includes(b.state))return false
 if((b.state==='dead')!==(b.hp===0)||b.route)return false
 if(b.deep!==base.deep||b.deep&&!validDeepBoss(b))return false
 if(b.lampDrop&&!b.big||(b.mailDrop||b.mailTank)&&b.big)return false
 const reward=b.mailDrop||b.mailTank||b.lampDrop
 if(reward&&(b.state!=='dead'||!point(reward)||Math.abs(reward.x-b.cx)>135||Math.abs(reward.y-b.cy)>55))return false
 if(b.mailTank&&(b.mailDrop||b.mailTank.kind!=='tank'||b.mailTank.dropped))return false
 if(b.phaseAt!=null&&!num(b.phaseAt,0,b.time))return false
 if(b.chat){
   const {pool,at,id,phase,next,laser,miss}=b.chat
   if([laser,miss].some(t=>t!=null&&(!b.big||!num(t,0,b.time))))return false
   const {banter}=b.big?queen:crab
   if(!int(phase,b.phase)||phase<1||!num(next)||!list(pool,banter.length,i=>int(i,banter.length-1))||
     (id!==-1&&(!int(id,banter.length-1)||!num(at,0,b.time))))return false
 }
 if(b.state==='shift'&&(!num(b.span,.1,3)||!num(b.progress,0,1)))return false
 if(b.state==='fight'&&!num(b.cooldown,-1,3))return false
 if(b.volley&&(!int(b.volley.n,24)||!int(b.volley.count,6)||!int(b.volley.i,b.volley.count-1)))return false
 return (b.deep||list(b.recent,5,i=>int(i,3)))&&list(b.bolts,256,p=>point(p)&&num(p.vx,-200,200)&&num(p.vy,-200,200)&&num(p.r,1,10))&&
   ['hazards','clawTargets','laneTargets'].every(key=>list(b[key],3,h=>point(h)&&(h.kind==='lane'?num(h.w,1,100):num(h.r,1,100))))
}
// 旧档的血量单位是当前的十分之一。仅迁移未带装备的旧格式，不改传入引用。
function upgrade(snapshot){
 // 旧海沟战的收缆、声圈和波墙没有新动作帧，保留当时的血量和站位，复活后重新出招。
 if(snapshot?.boss?.deep&&Array.isArray(snapshot.boss.takes)){
   const boss={...snapshot.boss,cast:null,round:0,skill:'',exposed:0,cover:false}
   delete boss.takes
   snapshot={...snapshot,boss}
 }
 // 正在复活的旧局继续使用原本的四枪统一伤害。新局才按改装室的退款后方案出发。
 if(snapshot?.v===3&&validGear(snapshot.gear,false,true)){
   const {damage}=snapshot.gear
   return {...snapshot,v:version,gear:{...snapshot.gear,rifle:damage,pierce:damage,sonic:damage,speed:1,armor:1,scatter:1,charged:1,disc:1}}
 }
 if(snapshot?.v===version&&snapshot.guns===undefined&&snapshot.gear)return {...snapshot,gear:{scatter:1,charged:1,disc:1,...snapshot.gear}}
 if(!snapshot||![1,2].includes(snapshot.v)||snapshot.gear)return snapshot
 const a=copy(snapshot)
 for(const e of [...(a.run?.enemies||[]),...(a.outside||[]),a.boss]){
   if(!e)continue
   for(const k of ['max','hp','trailHp'])if(typeof e[k]==='number')e[k]*=10
 }
 if(a.metrics){a.metrics.damageDealt*=10;a.metrics.bossDamage*=10}
 return a
}
function valid(s,a){
 try{return check(s,upgrade(a))}catch(_){return false}
}
function check(s,a){
 if(!a||a.challenge||a.v!==version&&('gear' in a||'reserveUsed' in a)||![1,2,version].includes(a.v)||a.v===version&&(!validGear(a.gear,false)||!bit(a.reserveUsed))||!int(a.level,s.unlocked)||a.level>=s.routes.length||!bit(a.replay)||
   !int(a.revives,1)||s.routes[a.level].length!==a.length||a.mapRevision!==mapRevision(a.level)||!point(a.player)||
   !num(a.player.angle,-10,10)||!num(a.player.face,-10,10))return false
 try{if(JSON.stringify(a).length>256*1024)return false}catch(_){return false}
 const g=a.run
 const guns=a.guns===undefined?[0,1,2,3]:a.guns
 if(!tuple(guns,4,id=>arsenal.allowed(s,id,a.level,false))||guns[0]!==0||new Set(guns).size!==4||
   (a.charge!==undefined&&!num(a.charge,0,arsenal.chargeTime)))return false
 const m=a.metrics
 if(m&&(!validId(m.runId)||!['retries','dashes','criticals','damageDealt','bossDamage'].every(k=>int(m[k]))||
   m.bossDamage>m.damageDealt||!tuple(m.shotCounts,4,n=>int(n))||m.shotCounts.reduce((n,v)=>n+v,0)>g?.fired))return false
 if(!g||!int(g.weapon,3)||!num(g.elapsed)||!num(g.bonus)||!num(g.reload,0,wp[0].reload)||
   !num(g.attackDelay,0,1)||!Number.isInteger(g.lastGun)||!num(g.lastGun,-1,3)||!num(g.lookX,-1,1)||!num(g.lookY,-1,1)||!counters.every(k=>int(g[k]))||
   !tuple(g.ammo,4,(n,i)=>int(n,arsenal.capacity[guns[i]]))||!tuple(g.owned,4,bit)||!g.owned[g.weapon]||
   !tuple(g.cd,4,(n,i)=>num(n,0,Math.max(1,arsenal.cadence[guns[i]])))||!list(g.shots,64,b=>shot(b)&&guns.includes(b.k))||
   !list(g.darts,128,b=>point(b)&&(b.gun==null||int(b.gun,6))&&
     (b.gun!==5||num(b.charge,0,arsenal.chargeTime))&&(b.gun!==6||point(b.origin)&&bit(b.hit)&&bit(b.back)))||
   !list(g.enemies,512,enemy)||!list(a.outside,512,enemy)||!list(a.loot,512,loot)||!list(a.inside,64,loot))return false
 if(g.atBossGate!=null&&(!bit(g.atBossGate)||g.atBossGate&&a.boss?.state!=='waiting'))return false
 if(g.approachTime!=null&&(!s.routes[a.level].parAtBoss||!num(g.approachTime,0,g.elapsed)||
   !int(g.approachRevives,a.revives)||!a.boss||a.boss.state==='waiting'&&!g.atBossGate))return false
 if(!bit(g.catchup)||!['','move','aim','fire','practice','reload','loading','drop','approach','dash','cache','equip','burst','fight','tank','exit'].includes(g.lesson))return false
 // 先在隔离的关卡实例核对形状，旧版本或破损存档不能重置玩家当前的游戏。
 const base={level:a.level,endY:s.endY,startY:a.length+s.endY,walls:[],enemies:[],pumps:[],items:[],p:{},album:s.album}
 layout(base);placeRelics(base);placePowder(base);createEncounter(base,{}).setup()
 if(!validBarrels(a,base))return false
 const active=a.boss&&a.boss.active
 if(!validBoss(a.boss,base.boss)||!active&&(a.outside.length||a.inside.length))return false
 base.boss=a.boss
 if(!inWater(base,a.player.x,a.player.y,13,'player')||!base.sea&&!num(a.player.y,s.endY,base.startY+70))return false
 if(a.lure!=null){
   if(a.lure==='caught'){
     if(a.level!==8&&a.boss?.state!=='ambush')return false
   }else if(a.lure!=='done'||![5,8].includes(a.level))return false
 }
 const scale=a.level===8&&a.lure==='done'?starScale.bit:0
 const trophy=a.boss?.state==='dead'?bossDrops[a.level]:null
 if(a.trophy&&(!trophy||!point(a.trophy)||Math.abs(a.trophy.x-a.boss.cx)>115||Math.abs(a.trophy.y-a.boss.cy)>110||g.cacheMask&trophy.bit))return false
 // 已拾取的首领藏品可计入本趟新收，但绝不从快照授予所有权。2-5 的第 2 位只在送达时结算。
 const allowed=((1<<base.relics.length)-1)|scale|(trophy?.bit&s.album[a.level])
 return int(g.cacheMask,allowed)&&(g.cacheMask&~allowed)===0&&
   tuple(a.fixed,base.items.length,f=>int(f,3))&&tuple(a.visited,branches(base).length,bit)&&
   tuple(a.walls,base.walls.length,(gone,i)=>bit(gone)&&(!gone||base.walls[i].k==='net'))&&
   tuple(a.pumps,base.pumps.length,p=>tuple(p,2,(v,i)=>num(v,0,i?1e6:6)))
}
function restore(s,snapshot){
 if(s.adBusy||!valid(s,snapshot))return false
 const a=copy(upgrade(snapshot))
 s.reset(a.level,a.replay,false,'lost')
 arsenal.assign(s,a.guns||[0,1,2,3])
 // 旧存档的守卫可能还拿着 1~3 号枪位编号，按存档配装还原。掉落物本来就使用槽位。
 for(const e of [...a.run.enemies,...a.outside]){
   if(e.gun!=null&&e.gun<4&&!s.guns.includes(e.gun)){
     e.gun=arsenal.guardGun(s,e.gun)
     if(e.state==='burst'){e.state='patrol';e.rounds=0}
   }
 }
 s.charge=a.charge||0
 s.gear=a.gear?Object.freeze({...a.gear,mods:Object.freeze([...a.gear.mods])}):require('./workshop').gear()
 s.reserveUsed=!!a.reserveUsed
 const world=route(s)
 const items=world.items
 items.forEach((item,i)=>{
   item.gone=item.kind==='relic'?!!(item.bit&(s.album[a.level]|a.run.cacheMask)):!!(a.fixed[i]&1)
   item.hidden=!!(a.fixed[i]&2)
 })
 items.push(...a.loot.filter(o=>keepLoot(s,o)))
 branches(s).forEach((b,i)=>{b.visited=a.visited[i]})
 s.walls.forEach((w,i)=>{w.gone=a.walls[i]})
 s.pumps.forEach((m,i)=>{[m.rest,m.phase]=a.pumps[i]})
 s.barrels.forEach((b,i)=>{const saved=a.barrels[i];b.gone=saved.gone;b.fuse=saved.fuse;b.owner=saved.owner})
 Object.assign(s,select(a.run,fields))
 if(a.metrics)Object.assign(s,select(a.metrics,['runId','retries','dashes','criticals','damageDealt','bossDamage','shotCounts']))
 else s.runId=s.account.runId()
 s.retriedBoss=!!s.retries||!!s.atBossGate
 if(s.retriedBoss&&!s.retries)s.retries=1
 Object.assign(s.p,select(a.player,['x','y','angle','face']))
 s.cacheMask&=~s.album[s.level]|(bossDrops[s.level]?.bit||0)
 s.atBossGate??=false;s.approachTime??=null;s.approachRevives??=0
 if(a.boss){
   a.boss.name=s.boss.name
   if(s.crabMail)a.boss.mailDrop=null
   if(s.queenDrop)a.boss.lampDrop=null
   if(a.boss.state!=='waiting'&&a.boss.state!=='ambush'){
     s.account.meetBoss(a.level)
     s.bossMet[a.level]=true
   }
 }
 s.boss=a.boss
 if(s.level===9&&s.boss.state!=='waiting')s.dock.remaining=s.boss.state==='dead'?1:2
 if(a.trophy)spawnBossDrop(s,a.trophy)
 if(s.boss&&s.boss.active){
   s.boss.route={items,enemies:a.outside}
   s.items=a.inside.filter(o=>keepLoot(s,o))
 }else s.items=items
 lure.restore(s,a.lure)
 // 停靠段一律已结束，恢复船坞关卡时不再触发进港和开舱。
 Object.assign(s.dock,{aboard:false,diver:1,arrival:1,open:1})
 s.mode='lost';s.revives=a.revives;s.adBusy=false;s.air=0;s.protected=false;s.screenStart=s.clock
 s.controlsOff()
 if(s.exploration)s.exploration.visit()
 return true
}
module.exports={capture,valid,restore}
