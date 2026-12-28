'use strict'
// 本机服务的试验草稿只写入 .studio/range.json，离线打包始终不含个人试验记录。
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm')
const {rangeBook}=require('./range/book.cjs')
const here=path.join(__dirname,'range'),root=path.dirname(__dirname),game=path.join(root,'minigame')
const text=file=>fs.readFileSync(file,'utf8')
const source=name=>text(path.join(here,name))
const asset=file=>fs.readFileSync(path.join(game,file)).toString('base64')
const entry=path.join(root,'试玩','深海投递员_武器试验场.html')
const names=['nail','rifle','spear','wave','scatter','charged','disc','load','ready','impact','critical','pop','dash','pickup','click','empty','hit','crit']
function modelCode(){
 const lib=new Map()
 // 只打包战斗测试需要的传递依赖。每次编辑数值重新实例化，避免旧模块缓存伤害与半径。
 function add(id,file){
   if(lib.has(id)||id==='studio-data')return
   lib.set(id,null)
   let code=text(file||path.join(game,id+'.js'))
   if(id==='rogue-fire'){
     // 大批量靶阵只优化候选目标查询；连锁衰减和伤害结算仍走原代码。
     const anchor='const others=targets().filter(e=>e!==source)'
     if(!code.includes(anchor))throw Error('需要核对新版本的连锁目标选择规则')
     code=code.replace(anchor,'const others=s.arcTargets(source,jumps,reach)')
   }
   const resolved=code.replace(/require\((['"])(\.[^'"]+)\1\)/g,(_,q,ref)=>{
     const key=path.posix.join(file?'.':path.posix.dirname(id),ref)
     add(key)
     return 'require('+JSON.stringify(key)+')'
   })
   lib.set(id,JSON.stringify(id)+':function(module,require){\n'+resolved+'\n}')
 }
 for(const name of ['engine','sea','render'])add(name,path.join(here,name+'.js'))
 for(const name of ['rogue-catalog','sprites','arsenal','voyage','studio-stats','rogue-fire'])add(name)
 const data=JSON.parse(text(path.join(game,'studio-data.json')))
 return ['const originals=JSON.parse('+JSON.stringify(JSON.stringify(data))+')',
   'const factories={'+[...lib.values()].join(',\n')+'}',source('model.js')].join(';\n')
}
// 和页面共用模型，服务器只运行随项目发布的脚本，不执行上传内容。
function rules(){
 return vm.runInNewContext(modelCode()+'\n;({validStore,report})')
}
function page(disk=null){
 const sounds=Object.fromEntries(names.filter(n=>fs.existsSync(path.join(game,'audio',n+'.wav'))).map(n=>[n,asset('audio/'+n+'.wav')]))
 const icons=text(path.join(__dirname,'studio','icons.js')).replace('export function icon','function icon')
 const js=[
 "'use strict'",icons,'const sfx='+JSON.stringify(sounds),modelCode(),
 'const diskState=JSON.parse('+JSON.stringify(JSON.stringify(disk)).replaceAll('<','\\u003c')+')',
 source('storage.js'),source('app.js')
 ].join(';\n')
 new vm.Script(js)
 return source('index.html').replaceAll('AVATAR_DATA',asset('art/diver.jpg')).replace('/*STYLE*/',()=>source('style.css'))
   .replace('/*SCRIPT*/',()=>js.replace(/<\/script/gi,'<\\/script'))
}
function build(){
 const html=page()
 fs.mkdirSync(path.dirname(entry),{recursive:true})
 fs.writeFileSync(entry,html)
 console.log(entry,Buffer.byteLength(html),'bytes')
 return html
}
const policy="default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src data: blob:; img-src data: blob:; frame-ancestors 'none'; base-uri 'none'"
function start(port=8788,dir=root){
 const book=rangeBook(dir,rules)
 const server=http.createServer(async(req,res)=>{
   const host='127.0.0.1:'+server.address().port,key=req.url.split('?')[0]
   res.setHeader('Cache-Control','no-store')
   res.setHeader('Cross-Origin-Resource-Policy','same-origin')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Content-Security-Policy',policy)
   const json=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(body))}
   try{
     if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return json(403,{error:'仅限本机试验场'})
     if(key==='/api/range'&&req.method==='POST'){
       if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'||req.headers['x-range']!=='1')return json(403,{error:'仅限试验场内操作'})
       let raw='',size=0
       req.setEncoding('utf8')
       for await(const chunk of req){
         size+=Buffer.byteLength(chunk)
         if(size>32*1024*1024)return json(413,{error:'草稿过大，请减少靶位或方案数量'})
         raw+=chunk
       }
       return json(200,book.save(JSON.parse(raw)))
     }
     if(!['HEAD','GET'].includes(req.method)||key!=='/')return json(404,{error:'未知地址'})
     const body=req.method==='HEAD'?'':page(book.load())
     res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
     res.end(body)
   }catch(e){
     if(e.status)return json(e.status,{error:e.message})
     console.error(e.message)
     json(500,{error:'本机试验数据读写失败，已保留原文件'})
   }
 })
 server.on('error',e=>{
   if(e.code==='EADDRINUSE')console.log('靶场端口已在使用',port)
   else console.error(e)
 })
 server.listen(port,'127.0.0.1',()=>console.log('深海投递员 · 武器试验场 http://127.0.0.1:'+server.address().port+'/'))
 return server
}
if(require.main===module){
 if(process.argv.includes('--changes')){
   const current=rangeBook(root,rules).load()
   if(!current.store)console.log('尚无项目草稿')
   else{
     const model=rules(),{draft,saves}=current.store
     if(!model.validStore(current.store))throw Error('旧草稿与当前模型不兼容，请查阅 .studio/range.json')
     console.log(JSON.stringify({updatedAt:current.updatedAt,...model.report(draft),saves:saves.map(s=>s.name)},null,2))
   }
 }else{
   build()
   if(!process.argv.includes('--build'))start()
 }
}
module.exports={page,build,start,entry}
