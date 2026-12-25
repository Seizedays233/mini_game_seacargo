'use strict'
// 武器 ID 随图鉴、改装和弹体保存。航程中的补给、按键和弹数始终使用四个槽位。
const {weapons:spec}=require('./studio-stats')
const weapons=spec.map(w=>w.name)
const colors=['#ffbf50','#6effcf','#88dbff','#da9dff','#ff9469','#67efff','#ffdb73']
const capacity=spec.map(w=>w.ammo),cadence=spec.map(w=>w.interval)
const salvage=spec.map(w=>w.salvage),sounds=['nail','rifle','spear','wave','scatter','charged','disc']
const sources=[0,0,0,0,5,5,5],chargeTime=spec[5].chargeTime
const chapter=level=>Math.floor(level/5)
const source=id=>(chapter(sources[id])+1)+'-'+(sources[id]%5+1)
// 旧版分关拾取的任意一把、第二章通关记录或已开放 2-2 都能证明到过第二章。
// 审关的进度上限是人为放开的，不能把它算成真实解锁。
function unlocked(s,id){
 if(id<4)return true
 if(s.previewRun)return s.level>=sources[id]
 return !!(s.account.load('arsenalBits')||s.unlocked>5||s.stamps?.[5]&1||s.bests?.[5])
}
function allowed(s,id,level,challenge){
 return Number.isInteger(id)&&id>=0&&id<weapons.length&&unlocked(s,id)&&(!challenge||chapter(sources[id])<=chapter(level))
}
// 开放 2-1 的选关按钮还不算进过第二章。配装与第二章武器同时解锁。
const canSelect=s=>unlocked(s,4)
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
// 武器箱、敌人掉枪和升星领枪走同一入口。只有第一次拿到枪时自带首匣，已有武器一律存入备弹。
function grantAmmo(s,k,n){
 const stored=s.rogue&&k!==0
 const loaded=stored&&s.owned[k]?0:Math.min(n,s.capacity[k]-s.ammo[k])
 s.owned[k]=true
 s.ammo[k]+=loaded
 if(stored)s.reserveAmmo[k]+=n-loaded
 return stored?n:loaded
}
module.exports={grantAmmo,weapons,colors,capacity,cadence,salvage,sounds,sources,chargeTime,source,unlocked,allowed,canSelect,enter,loadout,assign,guardGun}
