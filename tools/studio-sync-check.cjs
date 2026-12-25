'use strict'
// node tools/studio-sync-check.cjs。仅在系统临时目录，用真实服务、游戏打包器和文件系统测试。
// 不启动常驻编辑器，不读取或覆盖本机的 .studio 历史、配置或发布页。
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events')
const {history}=require('./studio/history.cjs')
const {start}=require('./studio/server.cjs')
const {base}=require('./studio/project.cjs')
const preview=require('./preview-paths.cjs')

async function run(){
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
   server=start(0,root)
   await once(server,'listening')
   const url='http://127.0.0.1:'+server.address().port
   async function api(op,data={},status=200){
     const r=await fetch(url+'/api/'+op,{method:'POST',headers:{origin:url,'content-type':'application/json','x-studio':'1'},body:JSON.stringify(data)})
     const json=await r.json()
     assert.equal(r.status,status,op+' '+(json.error||r.status))
     return json
   }
   const opened=await api('state')
   assert.equal(opened.stages.length,10)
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

   for(const op of ['save','sync','rollback'])await api(op,{revision:origin.revision,data:second,id:origin.versions[0].id},409)
   assert.equal(text(book),before)
   await api('save',{revision:saved.revision,data:{stats:{'weapon.0.damage':-5}}},400)
   assert.equal(text(book),before)
   await api('save',{revision:saved.revision,data:{maps:{5:{objects:{e999:{x:0,y:500}}}}}},400)
   assert.equal(text(book),before)
   const invalid={maps:{5:{objects:{'new-lost':{kind:'tank',x:9100,y:-100}}}}}
   const check=await api('check',{data:invalid})
   assert.equal(check.warnings[0].level,5)
   const out=await api('save',{revision:saved.revision,data:invalid})
   await api('sync',{revision:out.revision},400)
   assert.equal(text(index),'旧发布页\n')
   assert.deepEqual(read(live),{})
   const ready=await api('save',{revision:out.revision,data:draft})
   console.log('PASS 多窗口过期写入冲突、无效参数拒绝、越界草稿可暂存但不可同步')

   // 在游戏配置原子替换时模拟写盘失败，此前已有多份页面和云端文件写出。
   // 第二种故障同时打断首次恢复，验证下次打开项目能按事务记录继续恢复。
   async function fault(revision,interrupt){
     const rename=fs.renameSync
     let blocked=false,interrupted=false
     fs.renameSync=function(from,to){
       if(!blocked&&to===live){blocked=true;throw Error('模拟写盘失败')}
       if(blocked&&interrupt&&!interrupted&&to===index){interrupted=true;throw Error('模拟恢复被中断')}
       return rename.call(this,from,to)
     }
     try{
       const r=await api('sync',{revision},400)
       assert.match(r.error,/模拟/)
     }finally{fs.renameSync=rename}
     assert(blocked)
     assert.equal(interrupted,interrupt)
     assert.equal(fs.existsSync(journal),interrupt)
     assert.equal(history(root).view().revision,revision)
     assert(!fs.existsSync(journal))
     assert(!fs.readdirSync(file('.studio')).some(name=>/^previous\d+$|\.tmp$/.test(name)))
   }
   await fault(ready.revision,false)
   assert.equal(text(index),'旧发布页\n')
   assert(!fs.existsSync(desktop)&&!fs.existsSync(cloud))
   assert.deepEqual(read(live),{})
   const synced=await api('sync',{revision:ready.revision,label:'海沟巡检'})
   assert.equal(synced.versions[0].label,'海沟巡检')
   assert.equal(synced.versions.length,2)
   assert.deepEqual(synced.live,draft)
   assert.deepEqual(read(live),draft)
   assert.deepEqual(read(cloud),{stats:draft.stats})
   const runtime=file('minigame','studio-data.js')
   assert.deepEqual(require(runtime),draft)
   assert.deepEqual(require(file('cloudfunctions','harbor','studio-data')),{stats:draft.stats})
   for(const page of [index,desktop])assert(text(page).includes(message)&&text(page).includes('new-test'))
   assert(!text(index).includes('playerOptions.studioStart'))
   await api('sync',{revision:synced.revision},400)
   const more=await api('save',{revision:synced.revision,data:second})
   const published=[index,desktop,cloud,live,book].map(f=>fs.readFileSync(f))
   await fault(more.revision,true)
   for(const [i,f] of [index,desktop,cloud,live,book].entries())assert(published[i].equals(fs.readFileSync(f)),f+' 内容被改写')
   console.log('PASS 同步生成网页、试玩页、游戏与云端配置，写盘失败及恢复中断后逐字节复原')

   const rolled=await api('rollback',{revision:more.revision,id:origin.versions[0].id})
   assert.deepEqual(rolled.live,{})
   assert.deepEqual(rolled.draft,{})
   assert.deepEqual(read(live),{})
   assert.deepEqual(read(cloud),{})
   delete require.cache[require.resolve(runtime)]
   assert.deepEqual(require(runtime),{})
   assert(!text(index).includes(message)&&!text(desktop).includes(message))
   const backup=rolled.versions.find(v=>v.draftOnly)
   assert(backup)
   assert.deepEqual((await api('version',{id:backup.id})).data,second)
   assert.deepEqual(state.get(synced.versions[0].id).data,draft)
   await api('rollback',{revision:rolled.revision,id:'missing'},400)
   assert.equal(state.view().revision,rolled.revision)
   const pending=await api('save',{revision:rolled.revision,data:second})
   write(live,draft)
   await api('sync',{revision:pending.revision},409)
   const changed=state.view()
   assert.deepEqual(changed.draft,second)
   assert.deepEqual(changed.live,draft)
   assert.deepEqual(read(live),draft)
   assert.equal(changed.versions[0].label,'工程外部更新')
   console.log('PASS 回滚保留未同步草稿，外部修改防覆盖，旧版本可重新取回')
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
