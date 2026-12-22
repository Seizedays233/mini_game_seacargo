'use strict'
// 只保存本局的变化。路线、射线碰撞、捷径边的循环引用和侧舱补给由 reset 重建。
// 凭证、持久化和发奖由分享流程负责，这里只还原氧气耗尽时的现场。
const {layout,base:inWater,units}=require('./voyage')
const {placeRelics}=require('./collection')
const placePowder=require('./powder')
const {fuse}=require('./explosives')
const createEncounter=require('./boss')
const crab=require('./crab'),queen=require('./queen')
const oxygen=require('./oxygen')
const {validId,validGear}=require('./clear-record')

const version=4
const counters=['hits','kills','nets','salvaged','bubbles','tanks','fired']
const fields=[...counters,'elapsed','atBossGate','approachTime','approachRevives','bonus','lookX','lookY','reload','weapon','owned','ammo','cd',
  'cacheMask','lesson','catchup','shots','darts','enemies','attackDelay','lastGun']
const select=(obj,keys)=>{const out={};for(const k of keys)out[k]=obj[k];return out}
const copy=obj=>JSON.parse(JSON.stringify(obj))
const branches=s=>s.sea?s.sea.branches:[]
const route=s=>s.boss&&s.boss.active?s.boss.route:s
const drop=a=>a.dropped||a.kind==='bubble'
function capture(s){
 if(s.challenge||s.mode!=='lost'||s.revives>=2)return null
 const active=s.boss&&s.boss.active,world=route(s)
 const boss=s.boss?{...s.boss}:null
 if(boss)delete boss.route
 const snap={
   v:version,gear:s.gear,reserveUsed:s.reserveUsed,level:s.level,replay:s.replay,revives:s.revives,length:s.route.length,
   run:select(s,fields),metrics:select(s,['runId','retries','dashes','criticals','damageDealt','bossDamage','shotCounts']),
   player:select(s.p,['x','y','angle','face']),boss,
   walls:s.walls.map(w=>!!w.gone),pumps:s.pumps.map(m=>[m.rest,m.phase]),
   // 位置只用于比对布点，复活使用关卡原有碰撞半径和捷径归属。
   barrels:s.barrels.map(b=>({x:b.x,y:b.y,gone:!!b.gone,fuse:b.gone?0:(b.fuse??0),owner:b.owner})),
   visited:branches(s).map(b=>!!b.visited),
   // 保留原有数组顺序。拾取的固定物品仍占位，掉落物只保留未领走的部分。
   fixed:world.items.filter(a=>!drop(a)).map(a=>(a.gone?1:0)|(a.hidden?2:0)),
   loot:world.items.filter(a=>drop(a)&&!a.gone),
   outside:active?world.enemies:[],inside:active?s.items:[]
 }
 // 信件已在拾取时存入个人藏品，复活快照只保存尚待结算的沿途物品。
 snap.run.cacheMask&=~s.album[s.level]
 return copy(snap)
}
const num=(x,min=0,max=1e6)=>Number.isFinite(x)&&x>=min&&x<=max
const int=(x,max=1e6)=>Number.isInteger(x)&&num(x,0,max)
const bit=x=>typeof x==='boolean'
const list=(a,max,test)=>Array.isArray(a)&&a.length<=max&&a.every(test)
const tuple=(a,n,test)=>list(a,n,test)&&a.length===n
const point=a=>a&&num(a.x,-50000,50000)&&num(a.y,-50000,50000)
const shot=b=>point(b)&&int(b.k,3)&&num(b.r,1,10)&&num(b.v,1,800)&&num(b.a,-10,10)&&
  num(b.len,1,500)&&num(b.distance,0,b.len)&&list(b.hit,64,id=>int(id)||id==='boss')
const fractions=['powerFraction','rifleFraction','pierceFraction','sonicFraction']
const fraction=a=>fractions.every(k=>a[k]===undefined||num(a[k],-.500001,.500001))
const enemy=a=>point(a)&&fraction(a)&&int(a.id)&&int(a.type,units.length-1)&&num(a.hp,1,a.max)&&
  num(a.max,1,units[a.type][1])&&a.r===units[a.type][2]&&num(a.phase)&&num(a.angle,-10,10)&&
  ['patrol','burst','rush','rest'].includes(a.state)&&(a.gun==null||int(a.gun,3))
function loot(a){
 if(!point(a)||!num(a.age))return false
 if(a.kind==='gun')return a.dropped&&int(a.gun,3)&&int(a.amount,100)
 if(a.kind!=='bubble'||a.dropped||a.reinforcement!==undefined&&!bit(a.reinforcement))return false
 const n=oxygen.amount(a)
 return (a.amount===undefined||Number.isInteger(a.amount))&&
   (a.reinforcement?num(n,oxygen.guardMin,oxygen.guardMax):num(n,oxygen.min,oxygen.max+1))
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
function validBoss(b,base){
 if(!base)return b===null
 if(!point(b)||!fraction(b)||!bit(b.active)||b.big!==base.big||b.max!==base.max||b.cx!==base.cx||b.cy!==base.cy||
   b.dir!==base.dir||b.r!==base.r||b.halfX!==base.halfX||b.halfY!==base.halfY||!num(b.time)||
   !int(b.serial)||!num(b.clock)||!num(b.spawn,0,5)||!num(b.prep,0,1)||!num(b.hp,0,base.max)||!int(b.phase,b.big?3:2)||!b.phase)return false
 if(b.active?!['fight','shift'].includes(b.state):!['waiting','dead'].includes(b.state))return false
 if((b.state==='dead')!==(b.hp===0)||b.route)return false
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
 return list(b.recent,5,i=>int(i,3))&&list(b.bolts,256,p=>point(p)&&num(p.vx,-200,200)&&num(p.vy,-200,200)&&num(p.r,1,10))&&
   ['hazards','clawTargets','laneTargets'].every(key=>list(b[key],3,h=>point(h)&&(h.kind==='lane'?num(h.w,1,100):num(h.r,1,100))))
}
// 旧档的血量单位是当前的十分之一。仅迁移未带装备的旧格式，不改传入引用。
function upgrade(snapshot){
 // 正在复活的旧局继续使用原本的四枪统一伤害。新局才按改装室的退款后方案出发。
 if(snapshot?.v===3&&validGear(snapshot.gear,false,true)){
   const {damage}=snapshot.gear
   return {...snapshot,v:version,gear:{...snapshot.gear,rifle:damage,pierce:damage,sonic:damage,speed:1,armor:1}}
 }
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
   !int(a.revives,1)||s.routes[a.level].length!==a.length||!point(a.player)||
   !num(a.player.angle,-10,10)||!num(a.player.face,-10,10))return false
 try{if(JSON.stringify(a).length>256*1024)return false}catch(_){return false}
 const g=a.run
 const m=a.metrics
 if(m&&(!validId(m.runId)||!['retries','dashes','criticals','damageDealt','bossDamage'].every(k=>int(m[k]))||
   m.bossDamage>m.damageDealt||!tuple(m.shotCounts,4,n=>int(n))||m.shotCounts.reduce((n,v)=>n+v,0)>g?.fired))return false
 if(!g||!int(g.weapon,3)||!num(g.elapsed)||!num(g.bonus)||!num(g.reload,0,1.2)||
   !num(g.attackDelay,0,1)||!Number.isInteger(g.lastGun)||!num(g.lastGun,-1,3)||!num(g.lookX,-1,1)||!num(g.lookY,-1,1)||!counters.every(k=>int(g[k]))||
   !tuple(g.ammo,4,(n,i)=>int(n,s.capacity[i]))||!tuple(g.owned,4,bit)||!g.owned[g.weapon]||
   !tuple(g.cd,4,n=>num(n,0,1))||!list(g.shots,64,shot)||
   !list(g.darts,128,b=>point(b)&&(b.gun==null||int(b.gun,3)))||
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
 return int(g.cacheMask,(1<<base.relics.length)-1)&&
   tuple(a.fixed,base.items.length,f=>int(f,3))&&tuple(a.visited,branches(base).length,bit)&&
   tuple(a.walls,base.walls.length,(gone,i)=>bit(gone)&&(!gone||base.walls[i].k==='net'))&&
   tuple(a.pumps,base.pumps.length,p=>tuple(p,2,(v,i)=>num(v,0,i?1e6:6)))
}
function restore(s,snapshot){
 if(s.adBusy||!valid(s,snapshot))return false
 const a=copy(upgrade(snapshot))
 s.reset(a.level,a.replay)
 s.gear=a.gear?Object.freeze({...a.gear,mods:Object.freeze([...a.gear.mods])}):require('./workshop').gear()
 s.reserveUsed=!!a.reserveUsed
 const world=route(s)
 const items=world.items
 items.forEach((item,i)=>{
   item.gone=item.kind==='relic'?!!(item.bit&(s.album[a.level]|a.run.cacheMask)):!!(a.fixed[i]&1)
   item.hidden=!!(a.fixed[i]&2)
 })
 items.push(...a.loot)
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
 s.cacheMask&=~s.album[s.level]
 s.atBossGate??=false;s.approachTime??=null;s.approachRevives??=0
 if(a.boss){
   a.boss.name=s.boss.name
   if(s.crabMail)a.boss.mailDrop=null
   if(s.queenDrop)a.boss.lampDrop=null
   if(a.boss.state!=='waiting'){
     s.account.meetBoss(a.level)
     s.bossMet[a.level]=true
   }
 }
 s.boss=a.boss
 if(s.boss&&s.boss.active){
   s.boss.route={items,enemies:a.outside}
   s.items=a.inside
 }else s.items=items
 // 停靠段一律已结束，恢复船坞关卡时不再触发进港和开舱。
 Object.assign(s.dock,{aboard:false,diver:1,arrival:1,open:1})
 s.mode='lost';s.revives=a.revives;s.adBusy=false;s.air=0;s.protected=false;s.screenStart=s.clock
 s.controlsOff()
 if(s.exploration)s.exploration.visit()
 return true
}
module.exports={capture,valid,restore}
