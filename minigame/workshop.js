'use strict'
const {workshop,modIds}=require('./archive')
const arsenal=require('./arsenal')
const {progress}=require('./collection')
// 装备只在出发时结算。津贴由各关永久进度计算，同一进度多次送达不重复发放。
const {parts:gearParts,plugins:mods,prices}=require('./studio-stats')
const parts=[
 '提高铆钉枪每发伤害','增加储氧量，氧气表始终按百分比显示',
 '减缓自然耗氧，不改变冲刺和受击消耗','提高所有武器的第三击暴击伤害',
 '延长对同一目标保持连击的时间','缩短武器的换弹时间',
 '更远就能拾取武器、补给和藏品','从每个氧气气泡中回收更多氧气',
 '提高潮汐步枪每发伤害','提高穿甲枪每次贯穿的伤害',
 '提高整片爆炸范围的伤害，中心最强','游得更快，冲刺距离不变',
 '减少受击损失的氧气，仍会打破无伤徽章','提高每颗弹丸的伤害，贴近时多颗命中',
 '提高连射和蓄满后的单发伤害','同时提高飞出和回收时的伤害'
].map((tip,i)=>({...gearParts[i],tip}))
const groups=[
 {name:'武器',slots:[0,8,9,10,13,14,15]},
 {name:'潜水装备',slots:[1,2,11,12,7]},
 {name:'配件',slots:[3,4,5,6]}
]
const plugins=[
 ['应急氧气囊','氧气首次降至 '+mods.reserveAt+'% 时补 '+mods.reserve+' 点，每局一次','1-3  拾取蟹不让门前的满氧瓶'],
 ['逆流推进器',mods.current===50?'风扇造成的逆流推力减半':'水流推力减弱 '+mods.current+'%','1-3  在第一台风扇前拾取'],
 ['最后一单','氧气低于 '+mods.lastAt+'% 时，武器伤害提高 '+mods.last+'%','1-5  击败深渊灯母']
].map(([name,tip,hint],i)=>({id:modIds[i],name,tip,hint}))
// 解锁与装配分开保存。旧档只补发可以用首领击破记录或通关邮戳确认的奖励。
function unlocked(s,i){
 return !!((s.account.load('pluginBits')||0)&(1<<i))||
   (i===2&&!!(s.bossRecords?.[4]?.kills||cleared(s,4)))
}
function grant(s,i){
 if(!plugins[i]||s.replay||s.previewRun||s.challenge||unlocked(s,i))return false
 s.account.save('pluginBits',1<<i)
 s.account.flush()
 return true
}
const paid=n=>prices.slice(0,n).reduce((a,b)=>a+b,0)
const cost=levels=>levels.reduce((a,n)=>a+paid(n),0)
const cleared=(s,i)=>!!(s.stamps[i]&1||s.bests?.[i]>0)
function stats(s){
 try{return s.account.clearStats()?.stages||[]}catch(_){return []}
}
function stagePay(s,i,owned=s.album[i]){
 return cleared(s,i)?2*progress(s,i,false,owned).score:0
}
function total(s,logs=stats(s)){
 const grant=s.account?.user==='demo'&&s.account.demo?s.account.trialCredit||0:0
 return s.stamps.reduce((sum,_,i)=>sum+stagePay(s,i),0)+(s.legacyCredit||0)+grant
}
// 旧版可以靠重复送达购买装备。只保留已购部分超出新总额的差额，降级后仍可退款。
// 补差随该账号方案保存一次，之后的新进度不抵扣这笔差额。
function restoreCredit(s){
 const plan=read(s)
 s.legacyCredit=plan.legacyCredit||0
 if(s.legacyCredit||!plan.levels.some(Boolean))return
 const earned=total(s)
 if(!earned)return
 const deficit=cost(plan.levels)-earned
 if(deficit<=0)return
 s.legacyCredit=plan.legacyCredit=deficit
 plan.at=Math.max(s.account.now(),plan.at+1)
 s.account.save('workshop',JSON.stringify(plan))
}
function read(s){
 let raw
 try{raw=JSON.parse(s.account.load('workshop')||'null')}catch(_){}
 const plan=workshop(raw)
 plan.mods=plan.mods.filter(k=>unlocked(s,modIds.indexOf(k)))
 groups[0].slots.forEach((index,id)=>{if(!arsenal.unlocked(s,id))plan.levels[index]=0})
 return plan
}
function gear(plan=workshop()){
 const g={mods:Object.freeze([...plan.mods])}
 parts.forEach((p,i)=>{g[p.key]=(100+p.step*(plan.levels[i]||0))/100})
 return Object.freeze(g)
}
function loadout(s,standard){
 if(standard)return gear()
 const plan=read(s)
 return cost(plan.levels)>total(s)?gear():gear(plan)
}
function change(s,action,index){
 const plan=read(s),n=plan.levels[index],funds=total(s)-cost(plan.levels)
 const gun=groups[0].slots.indexOf(index)
 if((action==='up'||action==='down')&&gun>=0&&!arsenal.unlocked(s,gun))return arsenal.lockHint(gun)
 if(action==='up'){
   if(n==null||n>=prices.length)return '已升至最高等级'
   if(funds<prices[n])return '津贴不足，完成投递后再来吧'
   plan.levels[index]++
 }else if(action==='down'){
   if(!n)return '已是初始等级'
   plan.levels[index]--
 }else if(action==='mod'){
   const p=plugins[index]
   if(!p||!unlocked(s,index))return p?.hint||'插件尚未解锁'
   if(plan.mods.includes(p.id))plan.mods=plan.mods.filter(k=>k!==p.id)
   else if(plan.mods.length>=2)return '已装满，请先卸下一个插件'
   else plan.mods.push(p.id)
 }else return '未找到改装项目'
 return savePlan(s,plan)
}
function select(s,level,challenge,picks){
 if(!arsenal.canSelect(s))return '通关 1-5 后可自选武器'
 if(picks&&(!Array.isArray(picks)||picks.length!==3||new Set(picks).size!==3||!picks.every(id=>id&&arsenal.allowed(s,id,level,challenge))))return '当前航程无法装备该武器'
 const plan=read(s)
 plan.picks[+challenge]=picks
 return savePlan(s,plan)
}
// 老版本可在第一章提前保存三把旧枪的排列。只对首次领到第二章武器的账号
// 清理这种旧偏好，保留改装等级、插件，以及已经进过第二章的账号的所有配装。
function clearEarlyPicks(s){
 const plan=read(s)
 if(!plan.picks.some(Boolean))return
 plan.picks.fill(null)
 savePlan(s,plan)
}
function savePlan(s,plan){
 plan.at=Math.max(s.account.now(),plan.at+1)
 s.account.save('workshop',JSON.stringify(plan))
 s.account.flush()
 return ''
}
module.exports={parts,groups,plugins,unlocked,grant,prices,cleared,stats,total,stagePay,restoreCredit,read,cost,gear,loadout,change,select,clearEarlyPicks}
