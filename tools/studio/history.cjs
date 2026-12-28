'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {base,project}=require('./project.cjs')
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex')
const id=()=>crypto.randomUUID()
const encode=x=>JSON.stringify(x,null,2)+'\n'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const snapshot=(label,data)=>({id:id(),time:Date.now(),label,data})
function atomic(file,content){
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const tmp=file+'.'+id()+'.tmp'
 try{
   fs.writeFileSync(tmp,content,{flag:'wx',flush:true})
   fs.renameSync(tmp,file)
 }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
// 游戏配置只作为对照读取。只向 .studio/history.json 原子写入草稿和本机快照。
// 旧版本的 pending.json 及其备份保持原样，启动时绝不重放旧的游戏写入事务。
function history(root=base){
 const live=path.join(root,'minigame','studio-data.json')
 const book=path.join(root,'.studio','history.json')
 if(!fs.existsSync(book)){
   const data=read(live)
   atomic(book,encode({draft:data,versions:[snapshot('初始版本',data)]}))
 }
 function current(){
   const state=read(book),data=read(live)
   return {state,data,revision:digest([state,data])}
 }
 function view({state,data,revision}=current()){
   return {revision,live:data,draft:state.draft,
     versions:state.versions.map(({id,label,time,draftOnly})=>({id,label,time,draftOnly:!!draftOnly})).reverse()}
 }
 function get(id){
   const version=read(book).versions.find(v=>v.id===id)
   if(!version)throw Error('版本不存在')
   return version
 }
 function change(action,body){
   // 旧窗口和直接调用都只能保存本机草稿。
   if(action!=='save'&&action!=='snapshot')throw Object.assign(Error('创作台仅支持本机草稿，不能写入游戏。'),{status:403})
   const {state,data,revision}=current()
   if(body.revision!==revision)throw Object.assign(Error('其他窗口已更新草稿或游戏版本。请导出当前草稿，再刷新页面。'),{status:409})
   // 外部改动只作为新的对照记录，不替换分析中的草稿。保留原有版本和旧草稿版本。
   const prior=state.versions.findLast(v=>!v.draftOnly)
   if(!prior||digest(data)!==digest(prior.data))state.versions.push(snapshot('工程外部更新',data))
   if(action==='save'){
     project(body.data).validateMaps()
     state.draft=body.data
   }else{
     const label=String(body.label||'').trim().slice(0,60)||'本机草稿'
     state.versions.push({...snapshot(label,state.draft),draftOnly:true})
   }
   atomic(book,encode(state))
   const next=digest([state,data])
   return action==='save'?{revision:next}:view({state,data,revision:next})
 }
 return {view,get,change}
}
module.exports={history}
