'use strict'
const {workshop,modIds}=require('./archive')
const arsenal=require('./arsenal')
// 装备只在出发时结算。津贴由去重后的通关、邮戳与收藏记录计算，不单存可重复发放的余额。
const parts=[
 ['damage','铆钉枪',3,'提高铆钉枪每发伤害'],
 ['tank','氧气瓶',2,'增加储氧量，氧气表始终按百分比显示'],
 ['drain','潜水面罩',-1,'减缓自然耗氧，不改变冲刺和受击消耗'],
 ['critical','增压枪管',4,'提高所有武器的第三击暴击伤害'],
 ['combo','瞄准镜',6,'延长对同一目标保持连击的时间'],
 ['reload','快拆弹匣',-4,'缩短铆钉枪的换弹时间'],
 ['magnet','磁力手套',6,'更远就能拾取武器、补给和藏品'],
 ['bubble','气泡滤芯',2,'从每个氧气气泡中回收更多氧气'],
 ['rifle','潮汐步枪',3,'提高潮汐步枪每发伤害'],
 ['pierce','穿甲枪',3,'提高穿甲枪每次贯穿的伤害'],
 ['sonic','声爆炮',3,'提高整片爆炸范围的伤害，中心最强'],
 ['speed','推进脚蹼',2,'游得更快，冲刺距离不变'],
 ['armor','防护背心',-2,'减少受击损失的氧气，仍会打破无伤徽章'],
 ['scatter','碎浪霰弹枪',3,'提高每颗弹丸的伤害，贴近时多颗命中'],
 ['charged','潮压蓄能枪',3,'提高连射和蓄满后的单发伤害'],
 ['disc','回潮环刃',3,'同时提高飞出和回收时的伤害']
].map(([key,name,step,tip])=>({key,name,step,tip}))
const groups=[
 {name:'武器',slots:[0,8,9,10,13,14,15]},
 {name:'潜水装备',slots:[1,2,11,12,7]},
 {name:'配件',slots:[3,4,5,6]}
]
const plugins=[
 ['应急氧气囊','氧气首次降至 10% 时补 8 点，每局一次','1-3  拾取蟹不让门前的满氧瓶'],
 ['逆流推进器','风扇造成的逆流推力减半','1-3  在第一台风扇前拾取'],
 ['最后一单','氧气低于 20% 时，武器伤害提高 20%','1-5  击败深渊灯母']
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
const prices=[20,25,30,35,40]
const paid=n=>prices.slice(0,n).reduce((a,b)=>a+b,0)
const cost=levels=>levels.reduce((a,n)=>a+paid(n),0)
const cleared=(s,i)=>!!(s.stamps[i]&1||s.bests[i]>0)
function stats(s){
 try{return s.account.clearStats()?.stages||[]}catch(_){return []}
}
function total(s,logs=stats(s)){
 return s.stamps.reduce((sum,stamp,i)=>{
   if(!cleared(s,i))return sum
   let items=s.album[i],extra=0
   while(items){items&=items-1;extra+=10}
   return sum+80+20*Math.max(1,logs[i]?.clears||0)+(stamp&2?20:0)+(stamp&4?20:0)+extra
 },0)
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
 if((action==='up'||action==='down')&&gun>=0&&!arsenal.unlocked(s,gun))return '进入普通航程 '+arsenal.source(gun)+' 解锁'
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
 if(picks&&(!Array.isArray(picks)||picks.length!==3||new Set(picks).size!==3||!picks.every(id=>id&&arsenal.allowed(s,id,level,challenge))))return '当前航程无法装备该武器'
 const plan=read(s)
 plan.picks[+challenge]=picks
 return savePlan(s,plan)
}
function savePlan(s,plan){
 plan.at=Math.max(s.account.now(),plan.at+1)
 s.account.save('workshop',JSON.stringify(plan))
 s.account.flush()
 return ''
}
module.exports={parts,groups,plugins,unlocked,grant,prices,cleared,stats,total,read,cost,gear,loadout,change,select}
