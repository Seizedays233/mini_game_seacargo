'use strict'
// 游戏、离线版和编辑器共用原有模块。每次试算都创建独立的闭包，绝不修改 require.cache 或磁盘上的正式配置。
const path=require('node:path'),fs=require('node:fs')
const {readModules,packageGame}=require('../package-game.cjs')
const source=new Map()
const base=path.resolve(__dirname,'../..')
const labData=require('./lab-data.cjs')
const groups=['maps','copy','stats','lab']
function routeSeed(value){
 if(value==null||value==='')return null
 if(typeof value==='string'&&/^[1-9]\d{5}$/.test(value))value=Number(value)
 if(!Number.isInteger(value)||value<100000||value>999999)throw Error('航线种子应为 100000 到 999999 的整数')
 return value
}
function checkJSON(data){
 let nodes=0
 function check(x,keys){
   if(++nodes>45000||keys.length>9)throw Error('配置过大或层级过深')
   if(x===null||typeof x==='boolean'||typeof x==='string'||Number.isFinite(x))return
   // 只有布防区规则按顺序执行，其余字段仍按字典校验。
   const entries=keys.length===5&&keys[0]==='maps'&&keys[2]==='zones'&&keys[4]==='entries'
   if(typeof x!=='object'||Array.isArray(x)&&!entries)throw Error('配置值类型错误')
   for(const k of Object.keys(x)){
     if(k.length>250||['__proto__','constructor','prototype'].includes(k))throw Error('不支持该配置键')
     check(x[k],keys.concat(k))
   }
 }
 if(!data||typeof data!=='object'||Object.keys(data).some(k=>!groups.includes(k)||!data[k]||typeof data[k]!=='object'))throw Error('需要地图、文案或参数配置')
 check(data,[])
}
function project(data={}){
 checkJSON(data)
 const {lab,...game}=data
 const modules=new Set(readModules())
 const loaded=new Map([['./studio-data',game]])
 function use(id){
   if(loaded.has(id))return loaded.get(id)
   if(!id.startsWith('./')||!modules.has(id.slice(2)))throw Error('未注册游戏模块 '+id)
   const file=path.join(base,'minigame',id+'.js'),time=fs.statSync(file).mtimeMs
   if(source.get(id)?.time!==time){
     const body=fs.readFileSync(file,'utf8')
     source.set(id,{time,fn:new Function('module','require','exports',body+'\n//# sourceURL='+id+'.js')})
   }
   const m={exports:{}}
   loaded.set(id,m.exports)
   source.get(id).fn(m,request=>use('./'+path.posix.join(path.posix.dirname(id),request)),m.exports)
   loaded.set(id,m.exports)
   return m.exports
 }
 const geo=use('./studio-map'),stat=use('./studio-stats')
 geo.validate(data.maps||{});stat.validate(data.stats||{})
 if(lab)labData.validate(lab,labData.catalog(use))
 const create=use('./core')
 use('./port')
 for(const id of ['crab','queen','trench-dialogue','photo-story','voyage','collection','crab-file','enemy-file','studio-notes'])use('./'+id)
 const copy=use('./studio-copy')
 copy.validate(data.copy||{})
 const {units,routes}=use('./voyage'),arsenal=use('./arsenal')
 const {bossLevels}=use('./archive'),{labels,isLast}=use('./chapters')
 const stages=routes.map(({name,chapter,number,par,length,from,to},level)=>({
   name,chapter:chapter.name,chapterId:chapter.id,chapterLabel:labels[chapter.id-1],
   number,par,length,from,to,level,phases:bossLevels.includes(level)?(isLast(level)?3:2):0
 }))
 // 只在编辑底图时保留原始点位。实景、试跑和批量检查使用相同的单关入口。
 function spawn(level,seed,studioTemplate=false){
   if(!Number.isInteger(level)||!stages[level])throw Error('关卡不存在')
   seed=routeSeed(seed)
   const store={'harbor-v1-open':stages.length-1,'harbor-v1-last':level,'harbor-v1-arsenalBits':7,'harbor-v1-guide':'off','harbor-v1-intros':127,'harbor-v1-taught':11}
   const read=k=>store[k],write=(k,v)=>{store[k]=v;return true}
   const options={read,write,deviceRead:read,deviceWrite:write,random:()=>.5}
   if(seed)Object.assign(options,{rogueStart:{mode:'stage',level,seed},previewRun:true})
   else if(studioTemplate)options.studioTemplate=true
   const s=create(options)
   if(seed&&(s.level!==level||s.rogue?.seed!==seed||s.rogue.trainingPath))throw Error('随机航线未能载入')
   if(s.level!==level&&!s.reset(level))throw Error('关卡无法载入')
   return s
 }
 function inspect(level,seed){
   if(level==='world')return require('./ocean-atlas.cjs').world({use,spawn,stages,units},data)
   const s=spawn(level,seed,true)
   const model=geo.describe(s,{generated:!!s.rogue?.seed})
   if(s.rogue?.seed)model.seed=s.rogue.seed
   model.guns=s.guns
   model.units=units.map(([name,hp,r])=>({name,hp,r}))
   return model
 }
 function validateMaps(){
   const warnings=[]
   for(const {level,name} of stages){
     const m=inspect(level)
     for(const issue of m.warnings||[])warnings.push({level,message:name+' · '+issue})
   }
   return warnings
 }
 return {use,spawn,inspect,validateMaps,stages,fields:[...stat.fields.map(f=>({...f,area:'stats'})),...copy.fields.map(f=>({...f,area:'copy'}))],weapons:arsenal.weapons,units}
}
// 试玩页隔离于正式存档。去掉离线版的两侧面板，保留原游戏的图鉴测试、手势、声音与键鼠路径。
function trial(data){
 const {lab,...game}=data
 // 预览的贴图清单与源码使用同一份工程，长期运行的创作台也能看到新增章节素材。
 let {desktop}=packageGame(game,null,true,project(game).use)
 const replace=(from,to)=>{
   if(!desktop.includes(from))throw Error('无法定位试玩入口 '+from)
   desktop=desktop.replace(from,()=>to)
 }
 replace('if(desktopTools)desk=createDesktop','if(false)desk=createDesktop')
 // 首领阶段可选范围及切换交给公用试玩入口，避免两份血线随版本漂移。
 replace("upgradeLab?.setup()",`upgradeLab?.setup()
 if(!upgradeLab){
   const mem=new Map()
   const read=k=>mem.get(k),write=(k,v)=>{mem.set(k,v);return true}
   Object.assign(playerOptions,{deviceRead:read,deviceWrite:write})
   if(trial)Object.assign(playerOptions,{read:k=>mem.has(k)?read(k):trial[k],write})
   if(trial){trial['harbor-v1-arsenalBits']=7;trial['harbor-v1-intros']=127}
 }
 const studioSeed=(${routeSeed.toString()})(params.get('seed'))
 if(review&&!bossPreview&&params.has('preview')&&trial){
   // 通用预览会给第三章自动分配种子，创作台没传种子时必须保留编辑模板的固定布点。
   if(studioSeed)playerOptions.rogueStart={mode:'stage',level:previewLevel-1,seed:studioSeed}
   else delete playerOptions.rogueStart
 }
 const snapshot=params.get('id')
 playerOptions.review=(n,boss,gate,dock)=>{location.search='?id='+snapshot+'&'+(boss?'boss':'preview')+'='+(n+1)+(gate?'&approach=1':'')+(dock?'&dock=1':'')}
 if(review)playerOptions.exitReview=()=>{location.search='?id='+snapshot+'&gallery=1'}
 playerOptions.studioStart=s=>{
   if(!review||bossPreview||params.get('start')!=='quick')return
   const x=Number(params.get('x')),y=Number(params.get('y'))
   if(Number.isFinite(x)&&Number.isFinite(y)&&params.has('x')&&params.has('y')){
     const tx=195+x,ty=s.startY+y
     if(requireLocal('./voyage').base(s,tx,ty,s.p.r,'player')){s.p.x=tx;s.p.y=ty}
   }
   Object.assign(s.dock,{aboard:false,arrival:1,open:1,diver:1,photoIntro:-1,waitForPlay:false,reply:true})
   s.guide=false;s.lesson='';s.catchup=false;s.protected=false
   s.owned.fill(true);s.ammo=s.capacity.slice()
   const slot=s.guns.indexOf(Number(params.get('gun')))
   if(slot>=0)s.weapon=slot
   s.begin()
   // 快速入口走游戏已有的自动补星，保留配装与正常升星节奏。
   if(s.rogue?.free){s.tick(0);s.rogueInput(-2)}
 }`)
 return desktop
}
module.exports={base,project,trial,checkJSON,routeSeed}
