'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {base,project}=require('./project.cjs')
const {outputs}=require('../package-game.cjs')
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
// 同步失败时把所有已替换的文件恢复到操作前的字节。异常退出后，下次启动也会检查事务记录。
function history(root=base){
 const store=path.join(root,'.studio')
 const live=path.join(root,'minigame','studio-data.json'),book=path.join(store,'history.json')
 const journal=path.join(store,'pending.json')
 fs.mkdirSync(store,{recursive:true})
 function recover(){
   if(!fs.existsSync(journal))return
   const {files}=read(journal)
   for(const [i,entry] of files.entries()){
     const target=path.resolve(root,entry.relative)
     if(!target.startsWith(root+path.sep))throw Error('异常的恢复路径')
     if(entry.present)atomic(target,fs.readFileSync(path.join(store,'previous'+i)))
     else if(fs.existsSync(target))fs.unlinkSync(target)
   }
   fs.unlinkSync(journal)
   clean(files)
 }
 function clean(files){
   for(let i=0;i<files.length;i++){
     const f=path.join(store,'previous'+i)
     try{if(fs.existsSync(f))fs.unlinkSync(f)}catch{}
   }
 }
 function apply(data,next){
   const generated=outputs(data)
   const replacements=[...generated].map(([dest,body])=>[path.join(root,path.relative(base,dest)),body])
   replacements.push([live,encode(data)],[book,encode(next)])
   const files=replacements.map(([file],i)=>{
     const present=fs.existsSync(file)
     if(present)fs.copyFileSync(file,path.join(store,'previous'+i))
     return {relative:path.relative(root,file),present}
   })
   atomic(journal,encode({files}))
   try{
     for(const [file,body] of replacements)atomic(file,body)
     fs.unlinkSync(journal)
   }catch(error){recover();throw error}
   clean(files)
 }
 recover()
 if(!fs.existsSync(book)){
   const data=read(live)
   atomic(book,encode({draft:data,versions:[snapshot('初始版本',data)]}))
 }
 function current(){
   if(fs.existsSync(journal))recover()
   const state=read(book),data=read(live),prior=state.versions.at(-1).data
   if(digest(data)!==digest(prior)){
     if(digest(state.draft)===digest(prior))state.draft=data
     state.versions.push(snapshot('工程外部更新',data))
     atomic(book,encode(state))
   }
   return state
 }
 function view(state=current()){
   return {revision:digest(state),live:state.versions.at(-1).data,draft:state.draft,
     versions:state.versions.map(({id,label,time,draftOnly})=>({id,label,time,draftOnly})).reverse()}
 }
 function get(id,state=current()){
   const version=state.versions.find(v=>v.id===id)
   if(!version)throw Error('版本不存在')
   return version
 }
 function change(action,body){
   const state=current()
   if(body.revision!==digest(state))throw Object.assign(Error('其他窗口已更新草稿或游戏版本。请导出当前草稿，再刷新页面。'),{status:409})
   if(action==='save'){
     project(body.data).validateMaps()
     state.draft=body.data
     atomic(book,encode(state))
     return {revision:digest(state)}
   }
   const previous=state.versions.at(-1)
   const source=action==='rollback'?get(body.id,state):null
   const target=source?source.data:state.draft
   if(!source&&action!=='sync')throw Error('无效的操作')
   if(digest(target)===digest(previous.data))throw Error('和游戏版本相同，无需同步')
   const errors=project(target).validateMaps()
   if(errors.length)throw Error('请先处理地图提示。'+errors.slice(0,4).map(e=>e.message).join('，'))
   const label=source?'回滚到 '+new Date(source.time).toLocaleString('zh-CN',{hour12:false}):String(body.label||'').trim().slice(0,60)||'手动同步'
   if(source&&digest(state.draft)!==digest(previous.data)){
     // 不丢弃未同步的工作。仍可通过“载入草稿”取回这个检查点。
     const saved=snapshot('回滚前的未同步草稿',state.draft)
     saved.draftOnly=true
     state.versions.push(saved)
   }
   state.draft=target
   state.versions.push(snapshot(label,target))
   apply(target,state)
   return view(state)
 }
 return {view,get,change}
}
module.exports={history}
