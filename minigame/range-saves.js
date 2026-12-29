'use strict'
// 靶场只借用配装。快照不含航程种子、资源、收集、账号或奖励，也不作为续关存档读取。
const arsenal=require('./arsenal')
const {chapterLimit}=require('./rogue')
const shop=require('./workshop')
const {modIds}=require('./archive')
const {validRoutes,validPerks,isLink,paired,linkStart,evolutions}=require('./rogue-catalog')
const limit=30,maxName=12
const index=(n,size)=>Number.isInteger(n)&&n>=0&&n<size
const length=(a,n)=>Array.isArray(a)&&a.length===n
const blank=()=>arsenal.weapons.map(()=>({stars:0,evos:[],perks:[]}))
const gunSlots=shop.groups[0].slots
function valid(s){
 if(!s||s.v!==1||!index(s.level,require('./chapters').stageCount)||!index(s.weapon,4)||!length(s.slots,4)||s.slots[0]!==0||
    new Set(s.slots).size!==4||!s.slots.every(id=>index(id,7))||!length(s.guns,7)||
    !length(s.levels,16)||!s.levels.every(n=>index(n,6))||!Array.isArray(s.mods)||s.mods.length>2||
    !s.mods.every(k=>modIds.includes(k))||new Set(s.mods).size!==s.mods.length)return false
 const stars=s.guns.map(g=>g?.stars)
 let total=0
 for(let id=0;id<7;id++){
   const g=s.guns[id],n=stars[id]
   if(!index(n,10)||n&&!s.slots.includes(id)||!length(g.evos,Math.floor(n/3))||!Array.isArray(g.perks)||
      !validPerks(g,id)||!validRoutes(id,g.evos,s.slots,stars,g.perks)||
      g.evos.some(b=>isLink(b)&&!paired(id,b-linkStart)))return false
   total+=n
 }
 // 已拿到的联动可能在改装降级后变为未激活。保留原路线，仍由实战的 ready 判定是否生效。
 return total<=chapterLimit(s.level)
}
function build(level,slots,gear){
 return {v:1,level,slots:slots.slice(),weapon:0,guns:blank(),mods:gear.mods.slice(),
   levels:shop.parts.map(({key,step})=>step?Math.round((gear[key]*100-100)/step)||0:0)}
}
function base(s){
 if(!s?.account)return build(0,[0,1,2,3],shop.gear())
 const level=arsenal.canSelect(s)?5:0
 const slots=arsenal.loadout(s,level,false,shop.read(s).picks[0])
 return build(level,slots,shop.loadout(s,s.previewRun))
}
function capture(s){
 const snap=build(s.level,s.guns,s.gear)
 snap.weapon=s.weapon
 if(s.rogue){
   const r=s.rogue
   for(const [id,part] of gunSlots.entries()){
     if(index(r.weaponLevels?.[id],6))snap.levels[part]=r.weaponLevels[id]
     const g=r.guns[id]
     // 和航程续关一致，第一版固定升星顺序为伤害、射速、扩容。停用的旧联动转为集章。
     snap.guns[id]={stars:g.stars,perks:g.perks?.slice()||Array.from({length:g.stars},(_,j)=>j%3),
       evos:g.evos.map(b=>isLink(b)&&!paired(id,b-linkStart)?3:b)}
   }
 }
 return snap
}
function shortName(name){
 return typeof name==='string'?Array.from(name.replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,maxName).join('').trim():''
}
function suggest(snapshot){
 const id=snapshot.slots[snapshot.weapon],g=snapshot.guns[id],title=arsenal.weapons[id]
 if(!g.evos.length)return title+(g.stars?' · '+g.stars+'星':'')
 const prev=g.evos.slice(0,-1),last=g.evos[prev.length]
 const evo=evolutions(id,prev,g.perks)[last]
 return shortName(title+'·'+evo.name)
}

// 纯 JS 按位打包，微信和浏览器共用。不依赖 Buffer、btoa 或服务端，两个校验字符用于发现复制错误。
const chars='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
function check(body){
 let a=0,b=0
 for(const c of body){a=(a+chars.indexOf(c)+1)%64;b=(b+a)%64}
 return chars[a]+chars[b]
}
function encode(snapshot){
 if(!valid(snapshot))return ''
 const {level,weapon,slots,mods,levels,guns}=snapshot
 let n=0,bits=0,body=''
 function put(value,width){
   n|=value<<bits;bits+=width
   while(bits>=6){body+=chars[n&63];bits-=6;n>>>=6}
 }
 // 旧码的关卡位不变。保留值 15 后附加两位以容纳 3-6 至 3-8。
 put(Math.min(15,level),4);put(weapon,2)
 if(level>=15)put(level-15,2)
 for(const id of slots.slice(1))put(id,3)
 for(let i=0;i<2;i++)put(modIds.indexOf(mods[i])+1,2)
 for(const v of levels)put(v,3)
 for(const id of slots){
   const g=guns[id]
   put(g.stars,4);put(g.perks.length-g.stars,4)
   for(const p of g.perks)put(p,4)
   for(const e of g.evos)put(e,4)
 }
 if(bits)body+=chars[n]
 return 'SH1-'+body+check(body)
}
function decode(value){
 if(typeof value!=='string'||value.length>128)return null
 const code=value.replace(/\s/g,'')
 if(!/^SH1-[a-zA-Z0-9_-]{19,57}$/.test(code))return null
 const body=code.slice(4,-2)
 if(check(body)!==code.slice(-2))return null
 let pos=0,bits=0,n=0
 function read(width){
   if(bits<width){if(pos===body.length)return -1;n|=chars.indexOf(body[pos++])<<bits;bits+=6}
   const v=n&((1<<width)-1)
   n>>>=width;bits-=width
   return v
 }
 const marker=read(4),weapon=read(2),level=marker===15?15+read(2):marker,slots=[0,read(3),read(3),read(3)]
 if(slots.some(id=>!index(id,7)))return null
 const mods=[read(2),read(2)].filter(Boolean).map(i=>modIds[i-1])
 const levels=Array.from({length:16},()=>read(3)),guns=blank()
 for(const id of slots){
   const stars=read(4),extra=read(4)
   if(!index(stars,10)||!index(extra,stars+1))return null
   const perks=Array.from({length:stars+extra},()=>read(4))
   const evos=Array.from({length:Math.floor(stars/3)},()=>read(4))
   guns[id]={stars,perks,evos}
 }
 const snapshot={v:1,level,weapon,slots,mods,levels,guns}
 // 重新编码同时拒绝多余数据、截断字段和非规范填充。
 return encode(snapshot)===code?snapshot:null
}
const fail=error=>({ok:false,error})
function create(s,env={}){
 const account=s.account
 // 只使用本机键。切换账号时重新取当前用户，审关入口即便模拟登录也不读正式收藏。
 const key=()=>env.previewRun?'range-v1-preview':account?.user?'range-v1-user-'+account.user:'range-v1-guest'
 const read=k=>account?.get?account.get(k):(env.deviceRead||env.read)('harbor-account-'+k)
 const write=(k,v)=>account?.put?account.put(k,v):(env.deviceWrite||env.write)('harbor-account-'+k,v)
 function records(k){
   const raw=read(k)
   if(raw==null||raw==='')return []
   if(typeof raw!=='string'||raw.length>32768)throw Error('format')
   const rows=JSON.parse(raw)
   if(!Array.isArray(rows)||rows.length>limit)throw Error('format')
   return rows
 }
 function list(){
   try{
     const out=[]
     for(const row of records(key())){
       const snapshot=decode(row?.code)
       if(snapshot&&Number.isSafeInteger(row.id)&&row.id>0&&shortName(row.name))
         out.push({id:row.id,name:shortName(row.name),snapshot})
     }
     return out
   }catch(_){return []}
 }
 function edit(fn){
   try{
     const k=key(),rows=records(k),res=fn(rows)
     if(!res.ok||res.duplicate)return res
     if(write(k,JSON.stringify(rows))!==false)return res
   }catch(_){}
   return fail('本机收藏读写失败，请检查存储空间')
 }
 function save(snapshot,name){
   const code=encode(snapshot)
   if(!code)return fail('这套配装数据不完整，无法收藏')
   return edit(rows=>{
     // 关卡和当前手持槽仅影响打开时的位置，不应因换枪或过关重复收藏。
     const found=rows.find(row=>row?.code?.slice(5,-2)===code.slice(5,-2))
     if(found)return {ok:true,duplicate:true,id:found.id,name:found.name}
     if(rows.length>=limit)return fail('已收藏 '+limit+' 套配装，请先删除一套')
     const id=Math.max(Date.now(),...rows.map(row=>(row?.id||0)+1))
     const entry={id,code,name:shortName(name)||suggest(snapshot)}
     rows.unshift(entry)
     return {ok:true,id,name:entry.name}
   })
 }
 function rename(id,name){
   const title=shortName(name)
   if(!title)return fail('请输入配装名称')
   return edit(rows=>{
     const row=rows.find(r=>r?.id===id)
     if(!row)return fail('找不到这套配装')
     row.name=title
     return {ok:true,id,name:title}
   })
 }
 function remove(id){
   return edit(rows=>{
     const i=rows.findIndex(r=>r?.id===id)
     if(i<0)return fail('找不到这套配装')
     rows.splice(i,1)
     return {ok:true,id}
   })
 }
 return {list,save,rename,remove}
}
module.exports={base,capture,suggest,create,encode,decode,limit,maxName}
