// 每套参数有自己的 CommonJS 实例。游戏内已有的数值都用正式配置校验与派生公式。
function createLab(patch={}){
 const stats={...originals.stats},cache=new Map()
 const game={...originals,stats}
 for(const [key,n] of Object.entries(patch))if(key.startsWith('weapon.')){
   if(key.endsWith('.interval'))delete stats[key.replace('.interval','.rate')]
   stats[key]=n
 }
 cache.set('studio-data',{exports:game})
 function use(name){
   if(cache.has(name))return cache.get(name).exports
   const obj={exports:{}}
   cache.set(name,obj)
   factories[name](obj,use)
   return obj.exports
 }
 const spec=use('studio-stats'),wp=spec.weapons
 // 可用每秒发数微调较慢的枪，避免射击间隔按 0.01 秒取整造成跳变。
 for(let i=2;i<wp.length;i++)if(patch['lab.'+i+'.rate']){
   wp[i].rate=patch['lab.'+i+'.rate']
   wp[i].interval=1/wp[i].rate
 }
 // 靶场用总角表示散射，增减弹丸数也保持扇面宽度不变。
 if(patch['lab.4.cone']!=null)wp[4].spread=patch['lab.4.cone']/(wp[4].pellets-1)
 // 头三把枪的命中半径原本写在发射函数中。只在靶场的发射入口调整弹体。
 // arsenal 加载时就会缓存所有枪的间隔，须等上方的基础参数生效后再加载。
 const fire=use('rogue-fire'),make=fire.create
 fire.create=(...args)=>{
   const actions=make(...args),launch=actions.launch
   actions.launch=(b,k)=>{
     b.r=patch['lab.'+b.k+'.radius']??b.r
     launch(b,k)
   }
   return actions
 }
 return {use,spec,wp,cat:use('rogue-catalog')}
}
const base=createLab(),names=base.use('arsenal').weapons,colors=base.use('arsenal').colors
const units=base.use('voyage').units
// 只保存偏离原值的调试项，旧草稿没有 hero.* 时继续跟随实战初始属性。
const heroDefs=base.use('engine').heroDefs
const defs=names.map((_,i)=>{
 const list=base.spec.fields.filter(f=>f.key.startsWith('weapon.'+i+'.')&&!/salvage|spread|reload/.test(f.key)&&!(i>=2&&f.key.endsWith('.rate')))
   .map(f=>({...f,value:originals.stats?.[f.key]??f.value,sub:f.key.split('.')[2]}))
 const custom=(sub,label,value,min,max,step,unit)=>list.push({key:'lab.'+i+'.'+sub,label,value,min,max,step,unit,sub})
 if(i<3)custom('radius',['铆钉命中半径','子弹命中半径','贯穿判定半径'][i],[4,4,6][i],1,20,1,'px')
 if(i>=2){
   // 继续读取旧草稿里保存的 lab.*.rate 和 weapon.*.interval。仅显示时保留两位小数。
   custom('rate','射速',roundRate(base.wp[i].interval),.5,20,.01,'发/s')
   list.push({key:'weapon.'+i+'.interval',sub:'interval',value:+base.wp[i].interval.toFixed(2),min:.05,max:2,step:.01,unit:'s'})
 }
 if(i===4)custom('cone','散射总角度',base.wp[4].spread*(base.wp[4].pellets-1),0,180,1,'°')
 custom('reload','换弹时间',base.wp[i].reload,.2,3,.05,'s')
 const order=['damage','range','rate','interval','ammo','reload','speed','radius','blast','cone','pellets','chargeTime','bonus','back']
 for(const f of list){
   f.unit=({'像素':'px','像素/秒':'px/s','秒':'s','度':'°','点':'','发/秒':'发/s'})[f.unit]??f.unit
   f.label=({blast:'声波扩散半径',interval:'射击间隔',rate:'射速',pellets:'每枪弹丸数',speed:'子弹速度'})[f.sub]||f.label
   f.unique=order.indexOf(f.sub)>=6||i===6&&f.sub==='range'
 }
 return list.sort((a,b)=>Number(b.unique)-Number(a.unique)||order.indexOf(a.sub)-order.indexOf(b.sub))
})
function roundRate(interval){return Math.round(100/interval)/100}
const paramFields=new Map([...defs.flat(),...heroDefs].map(f=>[f.key,f]))
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const round=n=>Math.round(n*1000)/1000
const clean=(f,n)=>round(clamp(f.min+Math.round((n-f.min)/f.step)*f.step,f.min,f.max))
const value=(f,params)=>params[f.key]??f.value
// 先选星数即可开火。每星保留普通属性和可选烫金副属性，最多三次同种加成。
const initial=()=>({cards:[],evos:[]})
const flat=plan=>({perks:plan.cards.flat(),stars:plan.cards.length,evos:plan.evos.filter(v=>v!=null)})
// 旧试配里的远投优先挪到相应三星内的空白副属性，原进阶位留空，避免凭空获得额外火力。
// 原有的两项烫金属性均需保留，实在放不下的旧层由兼容逻辑继续计算。
function moveDiscPerks(model){
 const {cards,evos}=model.plans[6],{far,farPerk}=base.cat
 for(const [i,branch] of evos.entries()){
   if(branch!==far)continue
   const free=row=>row.length===1&&row[0]!==farPerk
   const target=cards.slice(i*3,i*3+3).find(free)||cards.slice(0,i*3).find(free)
   if(!target)continue
   target.push(farPerk)
   evos[i]=null
 }
}
// 读取时仍接受旧版的任意双枪组合。只清空退役的联动位，星数、参数与其他进阶原样保留。
function retirePairs(model){
 let removed=0
 const {paired,isLink,linkStart}=base.cat
 for(const [id,{evos}] of model.plans.entries()){
   for(const [i,b] of evos.entries()){
     if(isLink(b)&&!paired(id,b-linkStart)){evos[i]=null;removed++}
   }
 }
 return removed
}
function level(plan,n){
 plan.cards=plan.cards.slice(0,n)
 plan.evos=plan.evos.slice(0,Math.floor(n/3))
 while(plan.cards.length<n){
   const hits=base.cat.counts(flat(plan))
   const seq=[0,1,2,0,1,3,0,1,4]
   const pick=seq[plan.cards.length]
   plan.cards.push([hits[pick]<3?pick:hits.findIndex(a=>a<3)])
 }
 while(plan.evos.length<Math.floor(n/3))plan.evos.push(plan.evos.length)
}
// 第 k 个进阶位只能使用到该星位为止已选的属性，包括同一星的烫金副属性。
const perksAt=(plan,k)=>plan.cards.slice(0,(k+1)*3).flat()
function usable(plan,id){
 if(!Array.isArray(plan?.cards)||plan.cards.length>9||!Array.isArray(plan.evos)||plan.evos.length!==Math.floor(plan.cards.length/3))return false
 return plan.cards.every(row=>Array.isArray(row)&&row.length>0&&row.length<=2&&new Set(row).size===row.length)&&
   plan.evos.every((v,index)=>v===null&&(id===6||index>0)||Number.isInteger(v)&&v>=0&&v<base.cat.branches&&
     (v!==base.cat.far||id===6)&&(v===base.cat.gated?base.cat.standard(id,plan.evos.slice(0,index),perksAt(plan,index)).includes(v):!base.cat.isLink(v)||
      index>0&&v!==base.cat.linkStart+id&&plan.evos.indexOf(v)===index))&&base.cat.validPerks(flat(plan),id)
}
// 试验场仍可随时试射七把枪。只有四个模拟槽位参与联动资格判定。
function linkSettings(o){
 return o.links||{slots:o.id>3?[0,4,5,6]:[0,1,2,3],levels:names.map(()=>0)}
}
function linkContext(o){
 const {slots,levels}=linkSettings(o)
 return {slots,levels,stars:o.plans.map(p=>p.cards.length)}
}
const origin=()=>({x:165,y:216})
const preset=()=>[[0,326,216],[2,402,146],[2,402,286],[3,492,216],[4,565,116],[4,565,316]]
const blank=()=>({id:4,plans:names.map(initial),params:{},player:origin(),targets:preset(),mortal:false})
const storageKey='seacargo.range.v1'
const validPoint=(x,y)=>Number.isFinite(x)&&x>=0&&x<=720&&Number.isFinite(y)&&y>=0&&y<=432
function validLab(o){
 if(!o||!Number.isInteger(o.id)||!names[o.id]||!Array.isArray(o.plans)||o.plans.length!==names.length||!o.plans.every(usable))return false
 if(o.links!==undefined){
   const {slots,levels}=o.links||{}
   if(!Array.isArray(slots)||slots[0]!==0||slots.length>4||new Set(slots).size!==slots.length||
      !slots.every(i=>Number.isInteger(i)&&names[i])||!Array.isArray(levels)||levels.length!==names.length||
      !levels.every(n=>Number.isInteger(n)&&n>=0&&n<=5))return false
 }
 if(!o.params||typeof o.params!=='object'||Array.isArray(o.params)||!Object.entries(o.params).every(([k,v])=>{
   const field=paramFields.get(k)
   return field&&Number.isFinite(v)&&clean(field,v)===v
 }))return false
 return validPoint(o.player?.x,o.player?.y)&&typeof o.mortal==='boolean'&&Array.isArray(o.targets)&&o.targets.every(a=>Array.isArray(a)&&a.length===3&&Number.isInteger(a[0])&&a[0]>=-1&&a[0]<units.length&&validPoint(a[1],a[2]))
}
function validStore(data){
 return validLab(data?.draft)&&Array.isArray(data.saves)&&data.saves.every(s=>
    typeof s?.name==='string'&&s.name.trim().length>0&&s.name.length<=42&&validLab(s.model))
}
// 只把用户调过的基础数值记为改动。星卡、路线和靶子是复现条件。
function report(model){
 const changes=[],builds=[]
 for(const f of heroDefs){
   const to=value(f,model.params)
   if(to!==f.value)changes.push({weapon:'主角',key:f.key,label:f.label,from:f.value,to,unit:f.unit})
 }
 for(const [id,fields] of defs.entries()){
   const weapon=names[id]
   for(const f of fields){
     const to=value(f,model.params)
     if(to!==f.value)changes.push({weapon,key:f.key,label:f.label,from:f.value,to,unit:f.unit})
   }
   const plan=model.plans[id]
   if(plan.cards.length)builds.push({weapon,stars:plan.cards.length,
     cards:plan.cards.map(row=>row.map(k=>base.cat.perks[k][0]).join(' + ')),
     routes:plan.evos.map((k,i)=>{
       // 命令行 --changes 也能直接读取尚未在新页面中打开过的旧档。
       if(k==null||base.cat.isLink(k)&&!base.cat.paired(id,k-base.cat.linkStart))return '待选择'
       const e=base.cat.evolutions(id,plan.evos.slice(0,i))[k]
       if(e.partner!=null)return e.tag+' · '+e.name+(base.cat.ready(id,e.partner,linkContext(model))?'':'（未生效）')
       if(e.requires)return '衍生 · '+e.name
       return e.tag+' '+['Ⅰ','Ⅱ','Ⅲ'][e.rank-1]+' · '+e.name
     })})
 }
 // 弹丸数和总角共同决定正式游戏的相邻夹角；射速与射击间隔也是同一个参数。
 const derived=[]
 for(const [i,w] of base.wp.entries()){
   const rate=model.params['lab.'+i+'.rate']
   if(rate!=null&&w.interval!==1/rate)derived.push({weapon:names[i],key:'weapon.'+i+'.interval',label:'射击间隔',from:w.interval,to:1/rate,unit:'s'})
 }
 const cone=model.params['lab.4.cone']
 if(cone!=null){
   const w=base.wp[4],step=cone/((model.params['weapon.4.pellets']??w.pellets)-1)
   if(step!==w.spread)derived.push({weapon:names[4],key:'weapon.4.spread',label:'相邻弹丸夹角',from:w.spread,to:step,unit:'°'})
 }
 return {changes,derived,builds,linkSetup:model.links}
}
function readStore(){
 try{const data=JSON.parse(localStorage.getItem(storageKey))
   if(validStore(data))return data
 }catch{}
 return null
}
