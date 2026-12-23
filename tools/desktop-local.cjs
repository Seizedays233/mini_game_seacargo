'use strict'
// 仅监听环回地址，每次刷新读取最新的离线电脑版，不提供目录或其他文件。
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const file=path.resolve(__dirname,'../试玩/一口气送到_电脑版.html')
const server=http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)||req.url.split('?')[0]!=='/'){
    res.writeHead(404);res.end();return
  }
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(503);res.end('Build the desktop page first.');return}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':data.length,
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'none'; img-src data:; media-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"})
    res.end(req.method==='HEAD'?undefined:data)
  })
})
server.listen(8766,'127.0.0.1',()=>console.log('Local desktop preview: http://127.0.0.1:8766/'))
setTimeout(()=>server.close(),12*60*60*1000).unref()
