'use strict'
// 所有试算字段单独保存，不给游戏加载器、打包器或关卡预览传入分析数据。
const sum=a=>a.reduce((x,y)=>x+y,0)
const {sample,distances}=require('./sample.cjs')
function catalog(use){
 const {evolutions,links,perks,perksFor,gated,far,farPerk}=use('./rogue-catalog')
 const {weapons,capacity}=use('./arsenal')
 const hints=['主弹与副弹一起增伤','降低两次开火的间隔','增加每个弹匣的容量','同时缩短手动与自动装填时间',
   '只在满匣的第一发触发','只在弹匣最后三分之一触发','上一发由另一把枪打出时触发','只在完成冲刺后第一发触发']
 hints[farPerk]='增加每趟去程距离，回程仍追随你'
 const route=(id,branch)=>Array.from({length:3},(_,rank)=>evolutions(id,Array(rank).fill(branch))[branch])
 return weapons.map((name,id)=>({
   name,id,capacity:capacity[id],distances:distances(id),
   perks:perksFor(id).map(i=>{
     const [name,label,n]=perks[i]
     return {name,label,hint:hints[i],value:i===2?(id?Math.max(1,Math.round(capacity[id]/4)):4):n,unit:i===2?'发':'%'}
   }),
   links:links(id),derived:evolutions(id)[gated],
   routes:Array.from({length:6},(_,branch)=>route(id,branch)),
   // 旧稿中的远投文案和层数仍可对照、试算，进阶列表仅展示当前路线。
   legacyFar:id===6?{branch:far,perk:farPerk,rows:route(id,far)}:null
 }))
}
function validate(lab={},decks){
 for(const [key,v] of Object.entries(lab)){
   const [i,type,n,k]=key.split('.')
   const d=decks[i]
   const integer=Number.isInteger(v)&&v>=0
   if(!d||!/^[0-9]+\./.test(key))throw Error('武器编号无效')
   if(/^\d+\.value\.\d+$/.test(key)&&d.perks[n]&&Number.isFinite(v)&&v>=0&&
     (n==='2'?integer&&v<=100:v<=300&&Math.abs(10*v-Math.round(10*v))<1e-6))continue
   const route=d.routes[n]||(d.legacyFar&&n===String(d.legacyFar.branch)&&d.legacyFar.rows)
   if(/^\d+\.(level|rank)\.\d+$/.test(key)&&(type==='level'?d.perks[n]:route)&&integer&&v<=3)continue
   if(/^\d+\.(name|desc)\.\d+\.\d+$/.test(key)&&route?.[k]&&typeof v==='string'&&v.trim()&&v.length<=(type==='name'?24:240))continue
   if(/^\d+\.gold$/.test(key)&&integer&&v<=9)continue
   if(/^\d+\.note$/.test(key)&&typeof v==='string'&&v.length<=1200)continue
   throw Error('强化方案字段无效 · '+key)
 }
 for(const {id,perks,routes,legacyFar} of decks){
   const levels=perks.map((_,j)=>lab[id+'.level.'+j]||0)
   const rank=routes.map((_,j)=>lab[id+'.rank.'+j]||0)
   const gold=lab[id+'.gold']||0
   if(legacyFar&&levels[legacyFar.perk]+(lab[id+'.rank.'+legacyFar.branch]||0)>3)
     throw Error('远投与旧方案保留的层数合计最多三层。')
   if(sum(rank)>3)throw Error('同一把武器最多进阶三次')
   if(gold>Math.min(Math.floor(sum(levels)/2),sum(levels)-Math.max(...levels))||sum(levels)-gold>9)
     throw Error('请检查星数。每把枪最多九星，一张烫金卡搭配两项不同属性。')
 }
}
function compare(project,live,body){
 const {id,condition,distance,comparison}=body
 if(!['normal','swap','dash','both'].includes(condition)||!distances(id).includes(distance)||
   !['bare','equal'].includes(comparison)||!Number.isInteger(id))throw Error('试算场景无效')
 const original=project({stats:live.stats||{}}),draft=project({stats:body.stats||{},lab:body.lab||{}})
 const raw=catalog(original.use)[id],deck=catalog(draft.use)[id]
 if(!deck)throw Error('请选择武器')
 const v=body.lab||{},counts=(list,k)=>list.map((_,i)=>v[id+'.'+k+'.'+i]||0)
 const perks=counts(deck.perks,'level'),ranks=counts(deck.routes,'rank')
 if(deck.legacyFar)ranks[deck.legacyFar.branch]=v[id+'.rank.'+deck.legacyFar.branch]||0
 const values=deck.perks.map((p,i)=>v[id+'.value.'+i]??p.value)
 const baseline=sample(original.use,{id,condition,distance,values:raw.perks.map(p=>p.value),
   perks:comparison==='equal'?perks:perks.map(()=>0),ranks:comparison==='equal'?ranks:ranks.map(()=>0)})
 const current=sample(draft.use,{id,condition,distance,values,perks,ranks})
 return {baseline,current}
}
module.exports={validate,catalog,compare}
