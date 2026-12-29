'use strict'
// 武器 ID 随图鉴、改装和弹体保存。航程中的补给、按键和弹数始终使用四个槽位。
const {weapons:spec}=require('./studio-stats')
const weapons=spec.map(w=>w.name)
const colors=['#ffbf50','#6effcf','#88dbff','#da9dff','#ff9469','#67efff','#ffdb73']
const capacity=spec.map(w=>w.ammo),cadence=spec.map(w=>w.interval)
const salvage=spec.map(w=>w.salvage),sounds=['nail','rifle','spear','wave','scatter','charged','disc']
const sources=[0,0,0,0,5,5,5],chargeTime=spec[5].chargeTime
// 铆钉回收和关内普通升星按当前弹匣容量补助，扩容枪也能受益。
const recycleHits=8,partialAmmo=capacity=>Math.ceil(capacity/3)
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
// 布防表和补给箱使用槽位。生成守卫时固定武器 ID，保证弹道、持枪图标和战利品一致。
function guardGun(s,slot){
 if(slot==null)return null
 return s.guns?.[slot]??(slot&&s.level>=5?slot+3:slot)
}
function assign(s,guns){
 s.guns=guns
 s.capacity=guns.map(id=>capacity[id])
 s.cadence=guns.map(id=>cadence[id])
}
// 补给只认已配装的副枪。按槽位和实际武器同时判断，旧存档也不能给无限备弹的铆钉枪发弹。
function canSupply(s,k){
 return Number.isInteger(k)&&k>0&&salvage[s.guns[k]]>0
}
// 同屏两条岔路也算相邻。优先保留已抽到的槽位，三种都在附近时重复最远的那种。
// 只比较图上的武器箱，持枪敌人仍然按自己手中的武器掉落。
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
// 武器箱、敌人掉枪和升星领枪走同一入口。只有第一次拿到枪时自带首匣，已有武器一律存入备弹。
function grantAmmo(s,k,n){
 if(!canSupply(s,k))return 0
 const stored=s.rogue
 const loaded=stored&&s.owned[k]?0:Math.min(n,s.capacity[k]-s.ammo[k])
 s.owned[k]=true
 s.ammo[k]+=loaded
 if(stored)s.reserveAmmo[k]+=n-loaded
 return stored?n:loaded
}
// 只有回收、救急补助受半匣门槛限制，正常掉落和升星不受限。
function topUp(s,k){
 const cap=s.capacity[k]
 const room=Math.max(1,Math.floor(cap/2))-s.ammo[k]-s.reserveAmmo[k]
 if(room<=0||!k||!s.owned[k]||!s.rogue||s.challenge)return 0
 return grantAmmo(s,k,Math.min(room,partialAmmo(cap)))
}
// 获得异型武器补给时，优先救急当前枪，其次是本关消耗弹匣最多的短缺枪。
function emergencyAmmo(s,received){
 if(!s.rogue||s.challenge)return
 let pick=0,most=0
 for(let k=1;k<s.guns.length;k++){
   if(k===received||!s.owned[k]||!s.shotCounts[k])continue
   const cap=s.capacity[k]
   if((s.ammo[k]+s.reserveAmmo[k])*4>cap)continue
   if(k===s.weapon){pick=k;break}
   const used=s.shotCounts[k]/cap
   if(used>most){most=used;pick=k}
 }
 if(!pick)return
 const n=topUp(s,pick)
 if(n)return {k:pick,n}
}
module.exports={canSupply,variedSlot,crateGap,grantAmmo,recycleHits,partialAmmo,topUp,emergencyAmmo,weapons,colors,capacity,cadence,salvage,sounds,sources,chargeTime,source,lockHint,unlocked,allowed,canSelect,claim,enter,loadout,assign,guardGun}
