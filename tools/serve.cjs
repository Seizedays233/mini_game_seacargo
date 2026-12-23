'use strict'
// 只提供一份打包好的试玩页，不开放文件目录，不连接外网。
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),z=require('node:zlib')
const dir=path.resolve(__dirname,'../试玩'),demo=path.resolve(__dirname,'../试玩/深海急送_Demo.html'),qrPath=path.join(dir,'手机扫码试玩.png')
fs.mkdirSync(dir,{recursive:true})
const requestStop=path.join(dir,'.stop-preview')
if(process.argv[2]==='stop'){fs.writeFileSync(requestStop,String(Date.now()));console.log('Stop signal sent.');process.exit(0)}
const born=Date.now()
const nets=Object.entries(os.networkInterfaces()).flatMap(([name,items])=>items.map(i=>({...i,name})))
const lan=nets.filter(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(i.address)&&!/vethernet|hyper-v|virtual|docker|wsl|vpn|vmware/i.test(i.name)).sort((a,b)=>Number(/wlan|wi-fi/i.test(b.name))-Number(/wlan|wi-fi/i.test(a.name)))[0]
if(!lan)throw new Error('No LAN address. Connect to Wi-Fi and start again.')
const port=8765, url='http://'+lan.address+':'+port+'/'
function makeQR(url,file=qrPath){
 const qbase=path.join(path.dirname(process.execPath),'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode')
 const QRCode=require(qbase),level=require(path.join(qbase,'QRErrorCorrectLevel'))
 const qr=new QRCode(-1,level.M);qr.addData(url);qr.make()
 const n=qr.getModuleCount(),k=10,size=(n+8)*k,buf=Buffer.alloc((size+1)*size,255)
 for(let y=0;y<size;y++){
   const row=y*(size+1);buf[row]=0
   for(let x=0;x<size;x++){
     const a=Math.floor(y/k)-4,b=Math.floor(x/k)-4
     if(a>=0&&a<n&&b>=0&&b<n&&qr.isDark(a,b))buf[row+1+x]=0
   }
 }
 function integer(x){const out=Buffer.alloc(4);out.writeUInt32BE(x>>>0);return out}
 function chunk(type,data){
   const payload=Buffer.concat([Buffer.from(type),data])
   let t=-1;for(const value of payload){t^=value;for(let i=0;i<8;i++)t=t&1?(t>>>1)^0xedb88320:t>>>1}
   return Buffer.concat([integer(data.length),payload,integer(~t)])
 }
 fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([integer(size),integer(size),Buffer.from([8,0,0,0,0])])),chunk('IDAT',z.deflateSync(buf)),chunk('IEND',Buffer.alloc(0))]))
}
function tours(){
 makeQR(url+'?tutorial=1',path.join(dir,'新手教学扫码.png'))
 makeQR(url+'?preview=2',path.join(dir,'分拣桥试玩.png'))
}
if(process.argv[2]==='qr-only'){tours();console.log(url);process.exit(0)}
const ip=x=>x.split('.').reduce((a,b)=>a*256+Number(b),0)
const server=http.createServer((req,res)=>{
 const origin=req.socket.remoteAddress||''
 if((ip(origin)&ip(lan.netmask))!==(ip(lan.address)&ip(lan.netmask))||req.headers.host!==lan.address+':'+port){res.writeHead(403);return res.end()}
 if(!['GET','HEAD'].includes(req.method)||req.url.split('?')[0]!=='/'){res.writeHead(404);return res.end()}
 const body=fs.readFileSync(demo)
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':body.length,'Content-Security-Policy':"default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"})
 res.end(req.method==='GET'?body:undefined)
})
if(!fs.existsSync(demo))throw new Error('Build the demo first')
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Already running or port in use: '+url:err.message);process.exitCode=1})
server.listen(port,lan.address,()=>{
 console.log('Mobile preview: '+url+'\nOpen this URL on the same Wi-Fi. Close this window to stop.')
 try{makeQR(url);tours();console.log(qrPath)}catch(e){console.warn(e.message)}
 const timer=setInterval(()=>{
   if(Date.now()-born>4*3600*1000||(fs.existsSync(requestStop)&&Number(fs.readFileSync(requestStop,'utf8'))>=born)){
     clearInterval(timer);server.close();if(server.closeAllConnections)server.closeAllConnections()
   }
 },1600)
})
