'use strict'
const http=require('node:http'),path=require('node:path'),fs=require('node:fs')
const {randomUUID}=require('node:crypto')
const base=path.resolve(__dirname,'../..')
// 前端每次刷新都读磁盘。后端也跟随工程更新，避免新页面拿到旧版关卡结构。
// history 会捕获 project，lab-data 会捕获 sample，因此只在改动时整组重载。
function backend(root){
 const files=['./ocean-atlas.cjs','./world-data.cjs','./project.cjs','./history.cjs','./lab-data.cjs','./sample.cjs','./route-audit.cjs',
   '../package-game.cjs','../preview-paths.cjs','../upgrade-lab.cjs'].map(f=>require.resolve(f))
 let stamp,active
 return ()=>{
   const next=files.map(f=>{
     const {mtimeMs,size}=fs.statSync(f)
     return mtimeMs+':'+size
   }).join('|')
   if(next!==stamp){
     if(active){
       module.children=module.children.filter(m=>!files.includes(m.filename))
       for(const f of files)delete require.cache[f]
     }
     const {project,trial,routeSeed}=require('./project.cjs')
     const {catalog,compare}=require('./lab-data.cjs')
     const {audit}=require('./route-audit.cjs')
     const book=require('./history.cjs').history(root)
     active={project,trial,routeSeed,catalog,compare,audit,book}
     stamp=next
   }
   return active
 }
}
function start(port=8787,root=base){
 const current=backend(root),previews=new Map()
 current()
 const server=http.createServer(async(req,res)=>{
   const host='127.0.0.1:'+server.address().port
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Cross-Origin-Resource-Policy','same-origin')
   res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' data: blob:; img-src 'self' data: blob:")
   const send=(type,data,status=200)=>{res.statusCode=status;res.setHeader('Content-Type',type);res.end(data)}
   const json=(o,n)=>send('application/json; charset=utf-8',JSON.stringify(o),n)
   try{
     if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return json({error:'仅限本机编辑器访问'},403)
     const url=new URL(req.url,'http://'+host),key=url.pathname
     if(key.startsWith('/api/')){
       if(req.method!=='POST'||req.headers['x-studio']!=='1'||req.headers['content-type']!=='application/json')return json({error:'需要在编辑器内操作'},403)
       let raw='',size=0
       req.setEncoding('utf8')
       for await(const part of req){
         size+=Buffer.byteLength(part)
         if(size>1200000)return json({error:'配置过大'},413)
         raw+=part
       }
       const body=JSON.parse(raw),op=key.slice(5)
       const {book,project,catalog,compare,audit}=current()
       if(op==='state'){
         const state=book.view(),p=project(),live=project(state.live)
         return json({...state,fields:p.fields,stages:p.stages,weapons:p.weapons,units:p.units,decks:catalog(live.use)})
       }
       if(op==='sample')return json(compare(project,book.view().live,body))
       if(op==='map'){
         const data=body.data??{maps:{[body.level]:body.layout||{}},stats:body.stats||{}}
         return json(project(data).inspect(body.level,body.seed))
       }
       if(op==='audit')return json(audit(project(body.data),body.level,body.seed,body.count))
       if(op==='check')return json({warnings:project(body.data).validateMaps()})
       if(op==='preview'){
         const p=project(body.data)
         const warnings=p.validateMaps()
         const id=randomUUID()
         previews.set(id,body.data)
         if(previews.size>16)previews.delete(previews.keys().next().value)
         return json({id,warnings})
       }
       if(op==='version')return json(book.get(body.id))
       if(op==='sync'||op==='rollback')return json({error:'当前仅供本机分析，不能同步或回滚游戏。'},403)
       if(op==='save'||op==='snapshot')return json(book.change(op,body))
       return json({error:'未知操作'},404)
     }
     if(!['GET','HEAD'].includes(req.method))return json({error:'请求方式不支持'},405)
     if(key==='/play'){
       const data=previews.get(url.searchParams.get('id'))
       if(!data)return send('text/plain;charset=utf-8','试跑已过期，请重新预览。',410)
       const {routeSeed,trial}=current()
       routeSeed(url.searchParams.get('seed'))
       res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src data: blob:; img-src data: blob:; frame-ancestors 'self'; base-uri 'none'")
       return send('text/html;charset=utf-8',trial(data))
     }
     const file=key==='/'?'index.html':key.slice(1)
     const assets=/^art\/[a-z]+\d*\.png$/.test(file)
     if(!assets&&!['index.html','style.css','app.js','chart.js','map-tools.js','map-tools.css','icons.js','diver.jpg','lab.js','lab.css','lab-model.js','encounters.js','encounters.css'].includes(file))return send('text/plain','Not found',404)
     const full=file==='diver.jpg'?path.join(base,'minigame/art/diver.jpg'):path.join(__dirname,file)
     if(!fs.existsSync(full))return send('text/plain','Not found',404)
     const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',jpg:'image/jpeg',png:'image/png'}
     send(mime[file.split('.').at(-1)],fs.readFileSync(full))
   }catch(err){json({error:err.message},err.status||400)}
 })
 server.listen(port,'127.0.0.1',()=>console.log('深海投递员 · 创作台  http://127.0.0.1:'+server.address().port+'/'))
 return server
}
if(require.main===module){
 start()
 require('../range.cjs').start()
}
module.exports={start}
