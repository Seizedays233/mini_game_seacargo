// 本机网页以项目草稿为准。浏览器缓存用于迁移旧方案、断线续存和离线单文件。
const rangeStorage=(()=>{
 const online=!!diskState&&location.protocol==='http:'
 const local=readStore(),disk=online&&diskState.store
 const invalid=disk&&!validStore(disk)
 const cached=local?.sync
 const pending=online&&cached?.pending
 const resume=pending&&(cached.revision===diskState.revision||
   cached.writer===diskState.writer&&cached.sequence>diskState.sequence)
 const source=(!invalid&&disk&&!resume?disk:local)||{draft:blank(),saves:[]}
 const store={draft:source.draft,saves:source.saves}
 let migrate=online&&local&&(!disk||resume)
 let recovered=false
 // 另一窗口已保存过一个较新版本时，保留未写完的内容供比较，不能拿旧页覆盖它。
 if(disk&&!invalid&&local&&!resume&&(!cached||pending&&cached.writer!==diskState.writer)){
   const known=new Set([disk.draft,...disk.saves.map(s=>s.model)].map(m=>JSON.stringify(m)))
   const older=JSON.stringify(local.draft)
   if(!known.has(older)&&older!==JSON.stringify(blank())){
     store.saves.unshift({name:'保留的浏览器草稿',model:local.draft})
     recovered=migrate=true
   }
   for(const item of local.saves){
     if(!store.saves.some(s=>s.name===item.name&&JSON.stringify(s.model)===JSON.stringify(item.model))){
       store.saves.push(item);recovered=migrate=true
     }
   }
 }
 const writer=online?crypto.randomUUID():null
 let revision=diskState?.revision,sequence=0,retry,failed=false
 let previous=migrate?'':JSON.stringify(store)
 function status(label,detail,warn=false){
   $('local').textContent=label
   $('local').classList.toggle('warning',warn)
   $('local').title=detail
   $('status').classList.toggle('warning',warn)
   $('status').textContent=detail
 }
 function cache(sync){
   try{localStorage.setItem(storageKey,JSON.stringify(sync?{...store,sync}:store));return true}
   catch{return false}
 }
 function saved(){
   const n=report(store.draft).changes.length
   status('项目已保存',(n?n+' 项基础参数改动':'基础参数未改动')+' · 仅存本机')
 }
 async function send(request,localOK){
   const id=request.sequence
   try{
     const body=JSON.stringify(request)
     const res=await fetch('/api/range',{method:'POST',headers:{'Content-Type':'application/json','X-Range':'1'},
       body,keepalive:new Blob([body]).size<60000})
     const result=await res.json()
     if(id!==sequence)return
     if(!res.ok){
       if(res.status>=500)throw Error()
       status('未写入项目',result.error+(localOK?' · 已缓存到浏览器':''),true)
       notify(result.error)
       return
     }
     revision=result.revision;failed=false
     // 只确认刚才发出的快照，不能把随后拖动的数值提前标为已保存。
     if(readStore()?.sync?.writer===writer){
       try{localStorage.setItem(storageKey,JSON.stringify({...request.store,sync:{revision}}))}catch{}
     }
     saved()
   }catch{
     if(id!==sequence)return
     status('等待重连',localOK?'已缓存到浏览器 · 将自动重试':'尚未保存 · 请保持页面打开',true)
     failed=true
     retry=setTimeout(()=>send(request,localOK),3500)
   }
 }
 function save(){
   if(!online){
     const ok=cache()
     status('离线试验',ok?'仅存浏览器 · 项目记录请用本机服务':'浏览器存储不可用 · 仅本次有效',!ok)
     return ok
   }
   if(invalid){status('草稿不兼容','原文件已保留 · 暂存浏览器',true);return cache()}
   const data=JSON.stringify(store)
   if(previous===data&&!failed)return true
   previous=data;failed=false;clearTimeout(retry)
   const meta={revision,writer,sequence:++sequence}
   const localOK=cache({...meta,pending:true})
   status('正在保存','正在写入项目草稿')
   send({...meta,store:JSON.parse(data)},localOK)
   return true
 }
 function init(){
   if(!online)status('离线试验','仅存浏览器 · 项目记录请用本机服务')
   else if(invalid)status('草稿不兼容','原文件已保留 · 暂存浏览器',true)
   else if(migrate){save();if(recovered)notify('旧窗口的改动已保留在「我的方案」')}
   else if(disk)saved()
   else status('自动保存','调试后自动写入本机项目')
 }
 return {online,store,save,init}
})()
