'use strict'
// 航程强化独立于永久养成。每章从 0 级起步，上一关没拿满的额度留给下一段。
const arsenal=require('./arsenal')
const weaponSpecs=require('./studio-stats').weapons
const {evolutions,perks,perksFor,farPerk,discRank,discRange,standard,counts,validPerks,
  ready,validRoutes,isLink,paired,linkStart}=require('./rogue-catalog')
const {chapterOf,localIndex,stageCount,ends,isLast}=require('./chapters')
const quotas=[2,3,5,6,5]
const teaCaps=[2,5,8,12,15,18,21,24]
const limitAt=level=>(chapterOf(level)===2?teaCaps:caps)[localIndex(level)]
const chapterLimit=level=>limitAt(ends[chapterOf(level)])
const previousCap=level=>localIndex(level)?limitAt(level-1):0
const caps=quotas.map((_,i)=>quotas.slice(0,i+1).reduce((a,b)=>a+b,0))
const yieldTargets=[4,9,17,27,35,13,18,16,20,22,9,12,13,12,15,14,16,15]
function newSeed(...previous){
 let seed=100000+Math.floor(Math.random()*900000)
 while(previous.includes(seed))seed=seed===999999?100000:seed+1
 return seed
}
const key=level=>'rogue-checkpoint-'+(1+chapterOf(level))
const blank=()=>arsenal.weapons.map(()=>({stars:0,evos:[],perks:[]}))
const copy=o=>JSON.parse(JSON.stringify(o))
const eligible=n=>Number.isInteger(n)&&n>=0&&n<3
const extra=id=>id===0?4:Math.max(1,Math.round(arsenal.capacity[id]/4))
const clamp=v=>Math.min(1,Math.max(0,v))
// 旧档不含冷却，沿用原权重。冷却随枪保存在补给站和重试快照里。
function validCooldown({stars,cooldown=0}){
 return cooldown===0||(Number.isInteger(cooldown)&&cooldown>0&&stars>=3&&stars<9&&cooldown+stars%3<=2)
}
function valid(cp,l){
 if(!Number.isInteger(l)||l<0||l>=stageCount||cp?.finished||
   cp?.seed!=null&&cp.seed!==0&&(!Number.isInteger(cp.seed)||cp.seed<100000||cp.seed>999999)||
   cp?.v!==1||cp.level!==l||!Array.isArray(cp.guns)||cp.guns.length!==7||
   !Array.isArray(cp.slots)||cp.slots.length!==4||cp.slots[0]!==0||new Set(cp.slots).size!==4||
   !cp.slots.every(id=>Number.isInteger(id)&&id>=0&&id<7)||!Array.isArray(cp.owned)||cp.owned.length!==4||
   !cp.owned.every(k=>typeof k==='boolean')||!cp.owned[0]||!Number.isInteger(cp.recovery)||cp.recovery<0||cp.recovery>11)return false
 // 旧补给站无备弹字段，按零库存接续。槽位 0 的无限备弹不序列化为 Infinity。
 if(cp.reserveAmmo!==undefined&&(!Array.isArray(cp.reserveAmmo)||cp.reserveAmmo.length!==4||
   !cp.reserveAmmo.every((n,k)=>Number.isSafeInteger(n)&&n>=0&&(n===0||k>0&&cp.owned[k]))))return false
 const stars=cp.guns.map(g=>g?.stars)
 if(!cp.guns.every((g,id)=>g&&Number.isInteger(g.stars)&&g.stars>=0&&g.stars<=9&&(!g.stars||cp.slots.includes(id))&&
   Array.isArray(g.evos)&&g.evos.length===Math.floor(g.stars/3)&&validPerks(g,id)&&
   validRoutes(id,g.evos,cp.slots,stars,g.perks)&&validCooldown(g)))return false
 const total=cp.guns.reduce((n,g)=>n+g.stars,0)
 return total<=previousCap(l)&&Number.isFinite(cp.xp)&&cp.xp>=0&&cp.xp<1&&total+cp.xp<=previousCap(l)
}
// 每确认一次升星，所有旧冷却各走一步。烫金双效仍只走一步，发牌、刷新和选择进阶不计。
function applyStar(guns,card){
 for(const gun of guns)if(gun.cooldown>0)gun.cooldown--
 const g=guns[card.id]
 g.perks.push(...card.perks)
 g.stars++
 if(g.stars===3||g.stars===6)g.cooldown=2
 return g
}
// 进阶后的两次升星只将该枪当前档位的权重减半，不叠乘，也不禁选。
// 两把枪提供三种选择，有时第三把也来。高阶枪仍可继续抽到，低阶枪有更多追赶机会。
function deal(slots,guns,random,excluded=[]){
 const take=(list,weight=()=>1)=>{
   let n=random()*list.reduce((sum,x)=>sum+weight(x),0)
   for(let i=0;i<list.length;i++)if((n-=weight(list[i]))<0||i===list.length-1)return list.splice(i,1)[0]
 }
 const bag=[]
 // 一手中的同枪属性互斥。先排除视频前的全部属性，再分配名额，避免尾盘抽回原卡。
 for(const id of slots){
   if(guns[id].stars>=9)continue
   const n=counts(guns[id])
   if(id===6)n[farPerk]=discRank(guns[id])
   bag[id]=perksFor(id).filter(j=>n[j]<3&&!excluded.some(a=>a.id===id&&a.perks.includes(j)))
 }
 const pool=slots.filter(id=>bag[id]?.length)
 const weight=id=>[1,.66,.26][Math.floor(guns[id].stars/3)]*(guns[id].cooldown>0 ? .5 : 1)
 // 总共最多已用 23 星，每枪封顶 9 星，必然至少两把还有空位。
 const ids=[take(pool,weight),take(pool,weight)]
 const extra=ids.filter(id=>bag[id].length>1)
 ids.push(pool.length&&(!extra.length||random()<.22)?take(pool,weight):take(extra))
 const offers=[],rare=random()<.17?Math.floor(random()*3):-1
 for(let i=0;i<3;i++){
   const id=take(ids),choices=bag[id]
   const values=[take(choices)]
   if(i===rare&&choices.length>Number(ids.includes(id)))values.push(take(choices))
   offers.push({id,perks:values})
 }
 return offers
}
function evolve(id,g,random,excluded=[],context){
 const own=standard(id,g.evos,g.perks)
 const candidates=evolutions(id,g.evos,g.perks).filter(o=>own.includes(o.branch)||
   (o.partner!=null&&context&&!g.evos.includes(o.branch)&&ready(id,o.partner,context)))
 // 每次取三张不同的牌。联动只有达标才进池；刷新先发没出现过的，其余从旧牌不重复补足。
 const unseen=o=>!excluded.some(old=>old.branch===o.branch)
 const pool=candidates.filter(unseen),rest=candidates.filter(o=>!unseen(o))
 return Array.from({length:3},()=>{
   const list=pool.length?pool:rest
   return {...list.splice(Math.floor(random()*list.length),1)[0],id}
 })
}
function createRogue(s,env,{sound,music,controlsOff}){
 // 补给站按已登录账号、本机和章节隔离。保持原有解锁、图鉴、改装和云端记录的格式不变。
 const main=!!env.lobby&&!env.previewRun
 const read=main?k=>s.account.get(s.account.user+'-'+k):env.deviceRead||env.read
 const write=main?(k,v)=>s.account.put(s.account.user+'-'+k,v):env.deviceWrite||env.write
 const random=env.random||Math.random
 let detached=false
 const canRun=()=>!s.previewRun&&!s.replay&&!s.challenge&&(main?!!s.account.user:['fresh','continue'].includes(env.rogueStart?.mode))
 const saveable=()=>canRun()&&!detached
 let lastEntry=null, gateEntry=null
 let serial=0,recentCache
 function stationRecord(chapter){
   if(!main||!s.account.user)return null
   try{
     const cp=JSON.parse(read('rogue-checkpoint-'+chapter)||'null')
     if(!cp||cp.finished||!Number.isInteger(cp.level)||cp.level<0||cp.level>Math.min(s.unlocked,stageCount-1)||
       chapterOf(cp.level)+1!==chapter)return null
     if(cp.pending===true&&localIndex(cp.level)!==0&&Number.isInteger(cp.seed)&&cp.seed>=100000&&cp.seed<=999999)return cp
     return valid(cp,cp.level)&&cp.slots.every(id=>arsenal.allowed(s,id,cp.level,false))?cp:null
   }catch(_){return null}
 }
 // 主界面每帧都读取当前进度。缓存按账号、开放的关卡和最近一次写入失效。
 function recent(chapter){
   if(!main||!s.account.user)return null
   if(chapter)return stationRecord(chapter)
   const token=s.account.user+':'+s.unlocked+':'+serial
   if(recentCache?.token!==token){
     let first=1
     try{first=Number(/^rogue-checkpoint-(\d+)$/.exec(read('rogue-active'))?.[1])||1}catch(_){}
     let cp=stationRecord(first)
     for(let i=1;!cp&&i<=ends.length;i++)if(i!==first)cp=stationRecord(i)
     recentCache={token,cp}
   }
   return recentCache.cp
 }
 // 试炼只保留最近一个关卡起点，绝不写入两章连玩的补给站。
 function save(cp,finished=false){
   if(main?!canRun():!env.rogueStart||s.previewRun||s.replay||s.challenge)return
   serial++
   const trial=!saveable(),slot=trial?'rogue-trial':key(cp.level)
   try{
     if(write(slot,JSON.stringify(finished?{...cp,finished:true}:cp))===false||
       write('rogue-active',finished?'done':slot)===false)s.rogue.saveFailed=true
   }catch(_){s.rogue.saveFailed=true}
 }
 function load(level){
   try{const cp=JSON.parse(read(key(level))||'null')
    return valid(cp,level)&&cp.slots.every(id=>arsenal.allowed(s,id,level,false))?cp:null
   }catch(_){return null}
 }
 function snapshot(level){
   const r=s.rogue
   return {v:1,level,seed:r.seed,...(!level&&r.trainingPath?{trainingPath:true}:{}),focus:r.focus,slots:s.guns.slice(),guns:copy(r.guns),owned:s.owned.slice(),reserveAmmo:s.reserveAmmo.slice(),recovery:r.recovery,xp:r.xp}
 }
 // 在重置地图、清空武器和更换章节之前决定这一次的起点。
 function source(level,mode){
   const r=s.rogue
   if(main){
     if(mode==='continue')return stationRecord(1+chapterOf(level))
     if(mode==='next'&&r&&localIndex(level)&&level===s.level+1)return snapshot(level)
     if(mode==='retry'&&r&&level===s.level&&lastEntry)return copy(lastEntry)
     return null
   }
   if(mode==='fresh'||mode==='continue')detached=false
   if(mode==='pick'){detached=true;return null}
   if(mode==='stage')return env.rogueStart?.entry||null
   if(mode==='select'&&canRun()){
     if(r&&level===s.level&&lastEntry)return copy(lastEntry)
     const restored=load(level)
     detached=!restored
     return restored
   }
   if(mode==='next'&&r&&localIndex(level)&&level===s.level+1)return snapshot(level)
   if(mode==='retry'&&r&&level===s.level&&lastEntry)return copy(lastEntry)
   if(mode==='continue')return load(level)
   return null
 }
 function stats(){
   const r=s.rogue
   r.reloadSpeed=[]
   for(let k=0;k<4;k++){
     const id=s.guns[k],n=counts(r.guns[id])
     s.capacity[k]=arsenal.capacity[id]+extra(id)*n[2]
     s.cadence[k]=arsenal.cadence[id]/(1+perks[1][2]/100*n[1])
     r.reloadSpeed[k]=1+perks[3][2]/100*n[3]
   }
 }
 function remember(){
   lastEntry=snapshot(s.level)
   save(lastEntry)
 }
 function prepare(cp,mode,weaponLevels=[]){
   gateEntry=null;lastEntry=null
   // 登录、自动恢复账号会先构建一个占位关卡。只有玩家实际出发才能生成或写入航程。
   if(s.challenge||s.replay||env.dockPreview||env.tutorial||
     (main?(!canRun()||mode==='select'):!env.rogueStart)){
     s.rogue=null;return
   }
   const pendingSeed=cp?.pending&&cp.level===s.level?cp.seed:null
   if(cp&&(!valid(cp,s.level)||!cp.slots.every(id=>arsenal.allowed(s,id,s.level,false))))cp=null
   const guns=cp?copy(cp.guns):blank(),level=guns.reduce((v,g)=>v+g.stars,0)
   // 兼容旧航程，已取得的固定属性照旧，后续每星都按所选卡片生效。
   for(const [id,g] of guns.entries()){
     if(!g.perks)g.perks=Array.from({length:g.stars},(_,j)=>j%3)
     // 已退役的联动等位换成可叠加的集章，保住这趟航程的星数、其余进阶和地图。
     g.evos=g.evos.map(b=>isLink(b)&&!paired(id,b-linkStart)?3:b)
   }
   const free=cp?0:previousCap(s.level)
   // 只有明确选关重开才换图，补选尚未完成时也要保留当前地图。
   const salt=main?
     (pendingSeed??(mode==='retry'&&s.rogue?s.rogue.seed:cp?(cp.seed||0):
       newSeed(s.rogue?.seed,recent()?.seed,stationRecord(1+chapterOf(s.level))?.seed))):
     mode==='pick'?newSeed(s.rogue?.seed):
     mode==='retry'&&s.rogue?s.rogue.seed:cp?(cp.seed||0):env.rogueStart?.seed
   const seed=Number.isInteger(salt)&&salt>=100000&&salt<=999999?salt:0
   const r=s.rogue={seed,isTrial:!saveable(),guns,weaponLevels,level,cap:limitAt(s.level),xp:cp?.xp||0,free,base:level+(cp?.xp||0)+free,
     // 旧档按 12 次回收，已累积 8 至 11 次的下一次有效命中直接发放。
     recovery:Math.min(cp?.recovery||0,arsenal.recycleHits-1),focus:cp?.slots.includes(cp.focus)?cp.focus:0,travel:0,combat:0,buttons:[],cards:null,delay:0,earned:0}
   // 教学坐标使用原有直道，跳过教学后新开的关卡走随机图；重试和续玩仍保留出发时的地形。
   r.trainingPath=!s.level&&(!!cp?.trainingPath||!!s.catchup)
   if(cp){
     arsenal.assign(s,cp.slots.slice());s.owned=cp.owned.slice()
     if(cp.reserveAmmo)s.reserveAmmo=cp.reserveAmmo.slice()
   }
   stats()
   for(let k=0;k<4;k++)s.ammo[k]=s.owned[k]?s.capacity[k]:0
   // 直接选关的补选结束之后才创建正式重试快照。预览和单关试配绝不覆盖章节存档。
   if(!free){
     lastEntry=snapshot(s.level)
     if(mode!=='select')save(lastEntry)
   }else if(mode!=='select')save({level:s.level,seed,pending:true})
 }
 function station(){
   if(!s.rogue)return
   if(!saveable()||isLast(s.level)){
     save({level:s.level,seed:s.rogue.seed},true)
     if(s.level+1<stageCount&&saveable()&&env.exitReview){
       // 已经有下一章的进度时，回到入口由玩家选择续玩或重新开始。
       try{const cp=JSON.parse(read(key(s.level+1))||'null')
         s.rogue.nextChapterSaved=!!cp&&valid(cp,cp.level)&&cp.level>s.level
       }catch(_){}
     }
     return
   }
   save(snapshot(s.level+1))
 }
 function gate(){
   const r=s.rogue
   if(!r)return
   gateEntry={run:copy(r),reserveAmmo:s.reserveAmmo.slice()}
 }
 function retryGate(){
   if(!gateEntry||!s.rogue)return
   s.rogue=copy(gateEntry.run);s.rogue.buttons=[]
   s.reserveAmmo=gateEntry.reserveAmmo.slice()
   stats()
   s.ammo=s.capacity.slice()
 }
 function onKill(e){
   const r=s.rogue
   if(!r||e.reinforcement||s.boss?.active)return
   // 四至七条补位小鱼合计约一名守卫的经验，群攻不提前抽空本关升级预算。
   r.combat+=e.schoolMate?.16:e.powderMate?.35:e.elite?1.8:e.gun!=null?1.3:1
 }
 function star({id,perks:values}){
   const k=s.guns.indexOf(id),g=s.rogue.guns[id],rare=values.length>1
   const levels=counts(g),now=s.capacity[k],cap=now+(values.includes(2)?extra(id):0)
   const tail=Math.floor(cap/3)
   const labels=['每枪增伤','每秒开火','弹匣容量','换弹耗时','满匣首发增伤','末 '+tail+' 发增伤','换枪首发增伤','冲刺首发增伤','去程长度']
   const hints=['主弹和副弹都会增伤','按住开火，射击间隔更短','一次能多装 '+extra(id)+' 发子弹','从下次换弹起生效',
     '必须装满弹匣，首发才有加成','弹匣剩 '+tail+' 发及以下时触发','用别的枪开火，再切回这把枪','冲刺后用这把枪打出第一发',
     discRank(g)?'每趟飞得更远，回程仍追随你':'进阶时有机会抽到「顺路再送」']
   const rows=values.map(i=>{
     const n=i===farPerk?discRank(g):levels[i],amount=perks[i][2]
     if(i===farPerk)return {label:labels[i],before:discRange(n),after:discRange(n+1)+' 像素'}
     const format=rank=>{
       const multiplier=1+amount*rank/100
       if(i===1)return +((multiplier/arsenal.cadence[id]).toFixed(2))
       if(i===2)return rank===n?now:cap
       if(i===3)return +((weaponSpecs[id].reload*s.gear.reload/multiplier).toFixed(2))
       return (rank?'+':'')+amount*rank+'%'
     }
     return {label:labels[i],before:format(n),after:format(n+1)+(['',' 发',' 发',' 秒'][i]||'')}
   })
   const hint=rare?'':hints[values[0]]
   const desc=rows.map(a=>a.label+' '+a.before+' → '+a.after).concat(hint||[]).join('\n')
   const grant=!s.owned[k]?'领枪并装满 '+cap+' 发':k&&!s.rogue.free&&g.stars%3!==2?'备弹 +'+arsenal.partialAmmo(cap)+' 发':''
   return {id,perks:values,name:rare?'烫金双效':perks[values[0]][0],desc,rare,rows,hint,grant}
 }
 function show(kind,id,old=null){
   const r=s.rogue,excluded=old?.options||[]
   const options=kind==='evo'?evolve(id,r.guns[id],random,excluded,{slots:s.guns,levels:r.weaponLevels,stars:r.guns.map(g=>g.stars)}):kind==='star'?deal(s.guns,r.guns,random,excluded).map(star):[]
   if(!r.cards){
     r.back=s.mode;r.openAt=s.clock;controlsOff()
     s.mode='rogue'
   }
   // 第三颗星和紧随其后的进阶共享一次刷新。补选下一等级才重置。
   const refreshed=!!old||(kind==='evo'&&!!r.cards?.refreshed)
   r.cards={kind,options,id,at:s.clock,free:r.free,refreshed};r.buttons=[]
   if(!r.auto&&kind!=='summary')sound(kind==='evo'||options.some(o=>o.rare)?'oxygen':'pickup')
 }
 function refresh(r){
   const hand=r.cards
   if(hand.refreshed||s.rewardType==='none'||s.adBusy)return false
   s.adBusy=true;hand.error='';sound('click')
   let settled=false
   const done=(ok,failed)=>{
     if(settled||!s.adBusy||s.rogue!==r||s.mode!=='rogue'||r.cards!==hand)return
     settled=true;s.adBusy=false;s.demoDone=null
     if(!ok){hand.error=failed?'视频暂不可用，保留刷新机会':'未看完，保留刷新机会';return}
     show(hand.kind,hand.id,hand)
   }
   if(s.rewardType==='demo'){s.demoDone=done;s.demoTime=3}
   else try{env.reward.play(done)}catch(_){done(false,true)}
   return true
 }
 function close(){
   const r=s.rogue
   if(r.back==='play'&&r.cards.kind!=='summary'&&!r.cards.free)s.p.inv=Math.max(s.p.inv,.48)
   s.mode=r.back;s.clock=r.openAt;r.cards=null;r.buttons=[];r.delay=.62
   controlsOff();music()
 }
 function safe(){
   return s.mode==='play'&&!s.dock.call&&!s.dock.aboard&&!s.adBusy&&!s.p.dash&&
     (!s.lure||['idle','done'].includes(s.lure.stage))&&!s.lesson&&
     !s.boss?.active&&(!s.boss||s.boss.state==='waiting')&&s.air>0
 }
 // 按最高航路里程计一次，捷径已映射主路里程。首领关在门前预留安全段，战中不开面板。
 function step(distance,dt,force=false){
   const r=s.rogue
   if(!r||s.mode!=='play'||r.level>=r.cap)return false
   if(r.free){show('star');return true}
   if(s.boss?.active||s.boss?.state==='dead')return false
   r.delay=Math.max(0,r.delay-dt)
   const end=Math.max(1,s.route.length-(s.boss?585:110))
   r.travel=Math.max(r.travel,clamp(distance/(end*.91)))
   const budget=r.cap-r.base
   r.earned=r.base+budget*(.6*r.travel+.4*clamp(r.combat/yieldTargets[s.level]))
   const due=r.earned-r.level
   r.xp=clamp(due)
   if(due>=1-1e-8&&(force||(!r.delay&&safe()))){
     show('star');return true
   }
   return false
 }
 function start(){
   if(s.rogue?.free&&!s.rogue.cards)show('star')
 }
 // 打开卡片时另计演出时间，恢复战斗后以冻结前的时间为起点。动画不写进关卡快照。
 function celebrate(r,id,evo,paired=false){
   r.upgradeFx={id,stars:r.guns[id].stars,evo,paired,cardAt:s.clock,at:r.openAt}
 }
 function applied(index,auto){
   const r=s.rogue,c=r.cards,o=c.options[index]
   if(!o)return false
   const id=o.id,g=r.guns[id],k=s.guns.indexOf(id)
   if(c.kind==='star'){
     if(g.stars>=9||r.level>=r.cap)return false
     applyStar(r.guns,o)
     r.level++;r.focus=id;stats()
     celebrate(r,id,false)
     if(!s.owned[k]){
       arsenal.grantAmmo(s,k,s.capacity[k])
     }else if(k&&!r.free&&g.stars%3!==0){
       // 每第三星由紧随其后的进阶发一整匣。出发前的补选不重复送散弹。
       arsenal.grantAmmo(s,k,arsenal.partialAmmo(s.capacity[k]))
     }
     if(!auto)sound('click')
     if(g.stars%3===0){
       show('evo',id)
       return true
     }
   }else if(c.kind==='evo'){
     g.evos.push(o.branch)
     celebrate(r,id,true,o.partner!=null)
     // 进阶送的也是备用弹，无论当前有没有在换弹，都不改弹匣或中断计时。
     if(k)arsenal.grantAmmo(s,k,s.capacity[k])
     if(!auto)sound('oxygen')
   }else return false
   if(r.free){
     r.free--
     if(r.free){show('star');return true}
     r.xp=0
     for(let slot=0;slot<4;slot++)if(s.owned[slot])s.ammo[slot]=s.capacity[slot]
     remember()
   }else r.xp=clamp(r.earned-r.level)
   close()
   return true
 }
 function input(index){
   const r=s.rogue
   if(!r)return false
   if(s.adBusy){
     if(index===-4&&s.mode==='rogue'&&s.demoDone){s.closeDemo();return true}
     return false
   }
   if(index===-1){
     if(r.cards?.kind==='summary'){close();return true}
     if(!r.cards&&(s.mode==='pause'||(s.mode==='play'&&!s.dock.call&&!s.lesson&&(!s.lure||['idle','done'].includes(s.lure.stage))))){
       show('summary');return true
     }
     return false
   }
   if(s.mode!=='rogue'||!r.cards||r.cards.kind==='summary')return false
   if(index===-3)return refresh(r)
   if(index===-2&&r.free){
     // 单关试玩自动配点。优先完成正在培养的三颗星，再让不同武器进阶。
     r.auto=true
     for(let i=0;r.free&&i<30;i++){
       const c=r.cards
       let choice=0
       if(c.kind==='star'){
         const score=({id,rare})=>{const a=r.guns[id];return (a.stars%3?100:0)-a.stars*2+(id===0?1:0)+(rare?6:0)}
         c.options.forEach((card,j)=>{if(score(card)>score(c.options[choice]))choice=j})
       }else choice=Math.floor(random()*c.options.length)
       if(!applied(choice,true))break
     }
     r.auto=false;sound('oxygen')
     return true
   }
   return eligible(index)&&applied(index,false)
 }
 return {source,prepare,station,gate,retryGate,onKill,step,start,input,recent,stats}
}
module.exports={createRogue,quotas,caps,teaCaps,limitAt,chapterLimit,valid,newSeed,deal,evolve,applyStar}
