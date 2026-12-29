'use strict'
// node tools/studio-sync-check.cjs。仅在系统临时目录，用真实服务、游戏打包器和文件系统测试。
// 只在临时工程中存草稿和快照，验证所有旧写回入口均不可用。
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events')
const {history}=require('./studio/history.cjs')
const {start}=require('./studio/server.cjs')
const {base,project}=require('./studio/project.cjs')
const {stageCount,labels,chapterOf}=require('../minigame/chapters')
const preview=require('./preview-paths.cjs')

async function run(){
 // 模拟仍在运行时更新模块清单。只替换这次测试的内存读取，不编辑真实清单。
 const manifest=path.join(__dirname,'game-modules.json'),readFile=fs.readFileSync
 const ids=JSON.parse(readFile(manifest,'utf8'))
 try{
   fs.readFileSync=(f,...args)=>f===manifest?JSON.stringify(ids.filter(id=>id!=='range-saves')):readFile(f,...args)
   assert.throws(()=>project(),/未注册游戏模块 \.\/range-saves/)
 }finally{fs.readFileSync=readFile}
 assert.equal(project().stages.length,stageCount)
 const temp=fs.realpathSync(os.tmpdir())
 const root=fs.mkdtempSync(path.join(temp,'seacargo-studio-test-'))
 assert.equal(path.dirname(fs.realpathSync(root)),temp)
 const file=(...parts)=>path.join(root,...parts)
 const live=file('minigame','studio-data.json'),book=file('.studio','history.json')
 const index=file('index.html'),desktop=file(path.relative(base,preview.desktop))
 const journal=file('.studio','pending.json'),cloud=file('cloudfunctions','harbor','studio-data.json')
 const text=f=>fs.readFileSync(f,'utf8'),read=f=>JSON.parse(text(f))
 const write=(f,data)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify(data)+'\n')}
 const message='编辑器临时试跑的第十七张底片。'
 const draft={
   maps:{5:{nodes:{m1:{y:816,r:137}},objects:{e1:null,'new-test':{x:46,y:510,kind:'tank'}}}},
   stats:{'weapon.0.damage':14},copy:{'talk.intro.0':message}
 }
 const second={stats:{'weapon.0.damage':22}}
 let server
 try{
   write(live,{})
   fs.writeFileSync(index,'旧发布页\n')
   const state=history(root)
   const origin=state.view()
   assert.equal(origin.versions.length,1)
   assert.deepEqual(origin.draft,{})
   assert.deepEqual(origin.live,{})
   // 只在本测试进程模拟旧后台，项目文件与真实服务器保持原样。
   const projectFile=require.resolve('./studio/project.cjs'),cached=require(projectFile)
   const stat=fs.statSync
   let url,old
   try{
     cached.project=(...args)=>{
       const p=project(...args)
       for(const stage of p.stages)delete stage.chapterLabel
       return p
     }
     fs.statSync=(f,...args)=>{
       const info=stat(f,...args)
       if(f===projectFile)info.mtimeMs-=1000
       return info
     }
     server=start(0,root)
     await once(server,'listening')
     url='http://127.0.0.1:'+server.address().port
     old=await api('state')
     assert.equal(old.stages[0].chapterLabel,undefined)
   }finally{cached.project=project;fs.statSync=stat}
   async function api(op,data={},status=200){
     const r=await fetch(url+'/api/'+op,{method:'POST',headers:{origin:url,'content-type':'application/json','x-studio':'1'},body:JSON.stringify(data)})
     const json=await r.json()
     assert.equal(r.status,status,op+' '+(json.error||r.status))
     return json
   }
   const opened=await api('state')
   assert.equal(opened.revision,old.revision)
   assert.deepEqual(opened.versions,old.versions)
   assert.equal(opened.stages.length,stageCount)
   for(const stage of opened.stages)assert.equal(stage.chapterLabel,labels[chapterOf(stage.level)])
   console.log('PASS 运行中更新创作台模块后刷新章节，草稿及历史不变')
   assert.equal(opened.revision,origin.revision)
   const saved=await api('save',{revision:origin.revision,data:draft})
   assert.notEqual(saved.revision,origin.revision)
   assert.deepEqual(history(root).view().draft,draft)
   assert.deepEqual(read(live),{})
   assert.equal(text(index),'旧发布页\n')
   const model=await api('map',{level:5,layout:draft.maps[5],stats:draft.stats})
   assert.equal(model.nodes.find(n=>n.id==='m1').y,816)
   assert.equal(model.objects.find(o=>o.id==='new-test').kind,'tank')
   assert(!model.objects.some(o=>o.id==='e1'))
   const before=text(book)
   const trial=await api('preview',{data:draft})
   assert.deepEqual(trial.warnings,[])
   const response=await fetch(url+'/play?id='+trial.id+'&preview=6&start=quick')
   assert.equal(response.status,200)
   const html=await response.text()
   assert(html.includes(message)&&html.includes('new-test'))
   assert.equal(text(book),before)
   assert.equal(text(index),'旧发布页\n')
   assert.deepEqual(read(live),{})
   assert(!fs.existsSync(desktop)&&!fs.existsSync(cloud))
   console.log('PASS 草稿落盘、真实地形与物件、试跑内嵌配置、发布文件保持原样')

   const change={revision:saved.revision,data:second,id:origin.versions[0].id}
   for(const op of ['sync','rollback']){
     await api(op,change,403)
     assert.throws(()=>state.change(op,change),err=>err.status===403)
   }
   await api('save',{...change,revision:origin.revision},409)
   await api('snapshot',{revision:origin.revision,label:'过期请求'},409)
   await api('save',{revision:saved.revision,data:{stats:{'weapon.0.damage':-5}}},400)
   await api('save',{revision:saved.revision,data:{maps:{5:{objects:{e999:{x:0,y:500}}}}}},400)
   assert.equal(text(book),before)
   const invalid={maps:{5:{objects:{'new-lost':{kind:'tank',x:9100,y:-100}}}}}
   assert.equal((await api('check',{data:invalid})).warnings[0].level,5)
   const out=await api('save',{revision:saved.revision,data:invalid})
   await api('sync',{revision:out.revision},403)
   assert.deepEqual(read(live),{})
   assert.equal(text(index),'旧发布页\n')
   const ready=await api('save',{revision:out.revision,data:draft})
   console.log('PASS 旧同步与游戏回滚入口拒绝访问，多窗口冲突和参数校验生效')

   // 存快照只取当前已经保存的草稿，忽略请求中夹带的另一份配置。
   const first=await api('snapshot',{revision:ready.revision,label:'海沟巡检',data:second})
   assert.deepEqual(first.draft,draft)
   assert.deepEqual(first.live,{})
   assert.equal(first.versions.length,2)
   const version=first.versions[0]
   assert.equal(version.draftOnly,true)
   assert.equal(version.label,'海沟巡检')
   assert.deepEqual((await api('version',{id:version.id})).data,draft)
   assert.deepEqual((await api('version',{id:origin.versions[0].id})).data,{})
   assert.equal(history(root).view().revision,first.revision)
   await api('snapshot',{revision:ready.revision,label:'旧窗口'},409)
   const more=await api('save',{revision:first.revision,data:second})
   const next=await api('snapshot',{revision:more.revision,label:'改进方案'})
   assert.deepEqual(next.live,{})
   assert.deepEqual(next.draft,second)
   assert.deepEqual(next.versions.slice(1),first.versions)
   assert.deepEqual(state.get(version.id).data,draft)
   const loaded=await api('save',{revision:next.revision,data:state.get(version.id).data})
   assert.equal(state.view().revision,loaded.revision)
   assert.deepEqual(state.view().draft,draft)
   assert.deepEqual(state.view().versions,next.versions)
   await api('rollback',{revision:loaded.revision,id:version.id},403)
   assert.deepEqual(read(live),{})
   assert(!fs.existsSync(desktop)&&!fs.existsSync(cloud))
   console.log('PASS 多份具名快照可读可载入草稿，游戏配置、网页及云端文件未改变')

   // 写盘失败时，仅清理这次未完成的草稿临时文件，保留旧历史。
   const rename=fs.renameSync,previous=text(book)
   fs.renameSync=function(from,to){
     if(to===book)throw Error('模拟草稿写盘失败')
     return rename.call(this,from,to)
   }
   try{
     const error=await api('snapshot',{revision:loaded.revision,label:'故障演练'},400)
     assert.match(error.error,/模拟草稿写盘失败/)
   }finally{fs.renameSync=rename}
   assert.equal(text(book),previous)
   assert(!fs.readdirSync(file('.studio')).some(name=>name.endsWith('.tmp')))

   // 构造旧版未完成的发布事务。启动、查看和存草稿都不能重放、改写或删除它。
   write(journal,{files:[{relative:'index.html',present:true},{relative:'minigame/studio-data.json',present:false}]})
   const backup=file('.studio','previous0')
   fs.writeFileSync(backup,'待人工检查的旧版备份')
   const restart=history(root)
   assert.equal(restart.view().revision,loaded.revision)
   assert.equal(text(book),previous)
   assert.equal(text(index),'旧发布页\n')
   assert.deepEqual(read(live),{})
   write(live,second)
   await api('save',{revision:loaded.revision,data:{}},409)
   const external=restart.view()
   assert.deepEqual(external.live,second)
   assert.deepEqual(external.draft,draft)
   assert.equal(text(book),previous)
   const final=await api('snapshot',{revision:external.revision,label:'本机分析'})
   assert.deepEqual(final.draft,draft)
   assert.equal(final.versions[1].label,'工程外部更新')
   assert.deepEqual(final.versions.slice(2),next.versions)
   assert.deepEqual(read(live),second)
   assert.equal(text(backup),'待人工检查的旧版备份')
   assert(fs.existsSync(journal))
   assert.equal(text(index),'旧发布页\n')
   assert(!fs.existsSync(desktop)&&!fs.existsSync(cloud))
   console.log('PASS 草稿写入失败后旧版本保持原样，不重放旧事务，不覆盖外部游戏改动')
 }finally{
   if(server){
     server.closeAllConnections()
     await new Promise(resolve=>server.close(resolve))
   }
   // 只清理由本次 mkdtemp 创建、并且仍为临时目录直属子目录的测试工程。
   const actual=fs.realpathSync(root)
   assert.equal(path.dirname(actual),temp)
   assert.equal(actual,root)
   assert(path.basename(actual).startsWith('seacargo-studio-test-'))
   fs.rmSync(actual,{recursive:true,maxRetries:3,retryDelay:80})
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
