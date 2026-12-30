'use strict'
// 武器 ID 随图鉴、改装和弹体保存。航程中的补给、按键和弹数始终使用四个槽位。
const {weapons:spec}=require('./studio-stats')
const weapons=spec.map(w=>w.name)
const colors=['#ffbf50','#6effcf','#88dbff','#da9dff','#ff9469','#67efff','#ffdb73']
const capacity=spec.map(w=>w.ammo),cadence=spec.map(w=>w.interval)
const sounds=['nail','rifle','spear','wave','scatter','charged','disc']
const sources=[0,0,0,0,5,5,5],chargeTime=spec[5].chargeTime
const chapter=require('./chapters').chapterOf
const source=id=>(chapter(sources[id])+1)+'-'+(sources[id]%5+1)
const lockHint=id=>id<4?'初始解锁':'通关 1-5 解锁'
const clearedFirst=s=>!!(s.stamps?.[4]&1||s.bests?.[4]>0)
// 旧版分关拾取的任意一把、第二章通关记录或已开放 2-2 都能证明到过第二章。
const hadArsenal=s=>!!(s.account.load('arsenalBits')||s.unlocked>5||s.stamps?.[5]&1||s.bests?.[5]>0)
// 审关的进度上限是人为放开的，不能把它算成真实解锁。
function unlocked(s,id){
 if(id<4)return true
 if(s.previewRun)return s.level>=sources[id]
 return clearedFirst(s)||hadArsenal(s)
}
function allowed(s,id,level,challenge){
 return Number.isInteger(id)&&id>=0&&id<weapons.length&&unlocked(s,id)&&(!challenge||chapter(sources[id])<=chapter(level))
}
const canSelect=s=>unlocked(s,4)
// 首通结算和老档补发共用。持久化资格随账号同步，未读只留在实际领到武器的设备。
function claim(s){
 if(s.replay||s.challenge||s.previewRun||!clearedFirst(s)||hadArsenal(s))return false
 s.account.save('arsenalBits',7)
 s.arsenalNotice=true
 if(s.account.user)s.account.put('newArsenal-'+s.account.user,1)
 return true
}
// 老档可能只有关卡开放进度，没有通关记录。保留实际进入第二章时补齐权限的兜底。
function enter(s,level,replay){
 if(level<5||replay||s.challenge||s.previewRun||s.account.load('arsenalBits')===7)return
 const first=!canSelect(s)
 s.account.save('arsenalBits',7)
 s.account.flush()
 return first
}
function loadout(s,level,challenge,picks){
 if(!canSelect(s))return [0,1,2,3]
 const pair=[1,2,3]
 const preferred=pair.map(id=>level>=sources[id+3]?id+3:id)
 const slots=Array.from({length:3},(_,i)=>picks?.[i])
 for(let i=0;i<slots.length;i++)if(!allowed(s,slots[i],level,challenge)||slots.indexOf(slots[i])!==i)slots[i]=null
 // 进入较早章节的挑战时仅替换禁用枪，保留其他自选槽位和原始偏好。
 return [0,...slots.map((id,i)=>{
   if(!id)slots[i]=[preferred[i],pair[i],...preferred,...pair].find(x=>!slots.includes(x))
   return slots[i]
 })]
}
// 布防表使用槽位。生成守卫时固定武器 ID，保证弹道和持枪图标一致。
function guardGun(s,slot){
 if(slot==null)return null
 return s.guns?.[slot]??(slot&&s.level>=5?slot+3:slot)
}
function assign(s,guns){
 s.guns=guns
 s.capacity=guns.map(id=>capacity[id])
 s.owned=guns.map(()=>true)
 s.ammo=s.capacity.slice()
 s.cadence=guns.map(id=>cadence[id])
}
// 沿用地图与旧救援现场的 gun 槽位标记，仅副枪位生成宝箱，奖励与槽位无关。
function canSupply(s,k){
 return Number.isInteger(k)&&k>0&&k<s.guns.length&&!!spec[s.guns[k]]&&s.guns[k]>0
}
// 同屏两条岔路也算相邻。优先保留已抽到的槽位，三种都在附近时重复最远的那种。
// 仅沿用固定布点的槽位分布，避免改变旧地图种子及其关联守卫。
const crateGap=440
function variedSlot(box,others){
 const limit=crateGap*crateGap,space=[0,limit,limit,limit]
 for(const o of others){
   if(o.kind!=='gun'||o.gone||o.dropped||o===box)continue
   const d=(box.x-o.x)**2+(box.y-o.y)**2
   if(d<space[o.gun])space[o.gun]=d
 }
 let slot=box.gun
 for(let i=1;i<3;i++){
   const candidate=(box.gun+i-1)%3+1
   if(space[candidate]>space[slot])slot=candidate
 }
 return slot
}
// 只保存已开始的装填，半匣切枪不会免费补弹。试验场与航程都使用这套计时。
function swapSlot(s,k){
 const old=s.weapon
 if(old===k)return
 s.stowedReload[old]=s.reload;s.stowedSpan[old]=s.reload?s.reloadSpan:0
 s.weapon=k
 s.reload=s.stowedReload[k];s.reloadSpan=s.stowedSpan[k]
 s.stowedReload[k]=s.stowedSpan[k]=0
}
const buffs={
 speed:{label:'移速',factor:1.25,duration:8},
 rate:{label:'射速',factor:1.3,duration:8},
 damage:{label:'伤害',factor:1.25,duration:8},
 range:{label:'射程',factor:1.3,duration:8},
 shield:{label:'挡伤一次',duration:12},
 oxygen:{label:'氧气',amount:20,duration:0}
}
const buffKeys=Object.keys(buffs)
function buffLabel(key){
 const b=buffs[key]
 return b.factor?b.label+' +'+Math.round(100*(b.factor-1))+'%':b.amount?b.label+' +'+b.amount+'%':b.label
}
function isChest(s,item){
 return item.kind==='gun'&&!item.gone&&!item.hidden&&canSupply(s,item.gun)
}
function openChest(s,item,random=Math.random){
 if(!isChest(s,item))return
 // 高氧时不出补氧。同一波击破多个宝箱时，也尽量避开附近尚未拾取的奖励。
 const pool=buffKeys.filter(k=>k!=='oxygen'||s.air<=90)
 const fresh=pool.filter(k=>!s.buffs[k])
 const unseen=fresh.filter(k=>!s.items.some(a=>!a.gone&&a.kind==='buff'&&a.key===k&&
   (item.x-a.x)**2+(item.y-a.y)**2<220**2))
 const choices=unseen.length?unseen:fresh.length?fresh:pool
 const key=choices[Math.floor(random()*choices.length)]
 const token={kind:'buff',key,x:item.x,y:item.y,age:0,inCut:item.inCut,reinforcement:item.reinforcement,fromGuard:!!item.dropped}
 if(item.extra)token.extra=item.extra
 item.gone=true
 s.items.push(token)
 return token
}
module.exports={canSupply,variedSlot,crateGap,swapSlot,buffs,buffKeys,buffLabel,isChest,openChest,weapons,colors,capacity,cadence,sounds,sources,chargeTime,source,lockHint,unlocked,allowed,canSelect,claim,enter,loadout,assign,guardGun}
