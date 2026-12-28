'use strict'
const {albums}=require('./collection')
const {name:game}=require('./brand')
const createCollectionView=require('./collection-view')
const ink='#052438',ice='#efffff',mint='#69f5da',pale='#b4d8e2',gold='#ffda80'
const w=320,h=256,ratio=2.5,tau=Math.PI*2

// 用独立画布绘制 800 × 640 的明信片，不截取战场、玩家资料或屏幕按钮。
function postcard(c,entry,existing){
 const {item,route}=entry
 const tone=({'稀有':'#8ee0ff','史诗':'#e8afff','传说':gold})[item.rarity]||mint
 function ring(x,y,r,fill,stroke,width=1){
   c.beginPath();c.arc(x,y,r,0,tau)
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function line(x,y,a,b,color,width=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function box(x,y,b,d,r,fill,stroke,width=1){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+b-r,y);c.quadraticCurveTo(x+b,y,x+b,y+r)
   c.lineTo(x+b,y+d-r);c.quadraticCurveTo(x+b,y+d,x+b-r,y+d)
   c.lineTo(x+r,y+d);c.quadraticCurveTo(x,y+d,x,y+d-r);c.lineTo(x,y+r)
   c.quadraticCurveTo(x,y,x+r,y);c.closePath()
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function text(str,x,y,size,color,align='center',max=298){
   c.font='bold '+size+'px sans-serif';c.textAlign=align;c.textBaseline='middle'
   c.fillStyle=color;c.fillText(str,x,y,max)
 }
 c.save();c.lineJoin=c.lineCap='round'
 const sky=c.createLinearGradient(0,0,0,h)
 sky.addColorStop(0,'#0c3d56');sky.addColorStop(.37,'#146978');sky.addColorStop(.78,'#082e45');sky.addColorStop(1,'#051e34')
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 // 海流等深线和两侧深度刻度像一张小航海图。
 for(let i=0;i<9;i++){
   const y=43+i*16
   c.beginPath();c.moveTo(0,y)
   c.bezierCurveTo(58,y+33,74,y-33,160,y)
   c.bezierCurveTo(230,y+28,258,y-30,w,y-2)
   c.lineWidth=.8;c.strokeStyle='rgba(92,225,219,.14)';c.stroke()
 }
 for(const side of [-1,1]){
   for(let i=0;i<17;i++){
     const y=44+i*8
     line(160+side*150,y,160+side*(i%4?147:142),y,'#6cbfbd',.9)
   }
   for(let i=0;i<8;i++){
     const x=160+side*(78+(i*31+side*19+59)%53),y=52+(i*43+side*12+131)%126
     ring(x,y,1+i%4,null,'rgba(185,255,249,.5)',.8)
     if(i%4===3)ring(x-1.3,y-1.5,.84,ice)
   }
 }
 box(4,4,w-8,h-8,9,'rgba(1,26,42,.08)','#6aadae',1.1)
 box(15,16,20,14,3,'#ffaa46',gold,1)
 line(16,17,25,24,'#fff8d6',2);line(25,24,34,17,'#fff8d6',2)
 text(game,43,24,14,ice,'left')
 text(route.chapter.id+'-'+route.number+'  '+route.name,303,24,12.5,mint,'right',150)
 // 铜舷窗和反光舱玻璃。使用藏品柜自己的图案。
 // 长文的明信片把舷窗缩小，仍以相同字号完整保留每一行。
 const rows=item.rows,lift=(rows.length-3)*17,z=.82-lift/138
 c.save();c.translate(160,91-lift/2);c.scale(z,z);c.translate(-160,-107)
 const glass=c.createRadialGradient(146,87,2,160,109,59)
 glass.addColorStop(0,'#408c95');glass.addColorStop(.56,'#14566a');glass.addColorStop(1,'#082b44')
 ring(160,111,69,'rgba(3,24,45,.55)')
 ring(160,107,68,ink,'#90cdbe',1)
 ring(160,107,64,'#175065','#f9cf7a',2.3)
 ring(160,107,57,glass,'#082e40',2)
 for(let i=0;i<12;i++){
   const a=i*tau/12
   ring(160+Math.cos(a)*60.4,107+Math.sin(a)*60.4,1.7,i%3?'#dec793':ice,ink,.8)
 }
 for(const [x,y,r] of [[121,86,4],[201,121,3],[185,72,3.6],[130,135,2.5]]){
   line(x-r,y,x+r,y,ice,1.3);line(x,y-r,x,y+r,ice,1.3)
 }
 const art=existing||createCollectionView(c,null,{ring,box,line,shot5:()=>entry.shot5})
 art.badge(160,107,item.icon,2.48)
 c.restore()
 box(132,132-lift,56,21,9,ink,tone,1.4)
 text(item.rarity,160,143-lift,12,tone)
 text(item.name,160,173-lift,21,gold,'center',248)
 rows.forEach((line,i)=>text(line,160,200-lift+i*17,14,i===rows.length-1?gold:ice))
 c.restore()
}

function prepare(entry,env){
 let canvas
 try{
   canvas=env.layer&&env.layer(w*ratio,h*ratio)
   // 部分微信离屏画布只能绘图，第二张普通游戏画布可用于导出。
   if(env.wx&&env.wx.createCanvas&&!(canvas&&(canvas.toTempFilePathSync||canvas.toTempFilePath)))canvas=env.wx.createCanvas()
   if(!canvas)return
   canvas.width=w*ratio;canvas.height=h*ratio
   const ctx=canvas.getContext('2d')
   ctx.scale(ratio,ratio);postcard(ctx,entry)
   entry.canvas=canvas
   if(env.wx){
     if(canvas.toTempFilePathSync)entry.image=canvas.toTempFilePathSync({fileType:'png'})
     else if(canvas.toTempFilePath)canvas.toTempFilePath({fileType:'png',success:r=>{entry.image=r.tempFilePath},fail(){}})
   }
 }catch(_){/* 保留可绘制的预览，平台不支持图片时仍能分享链接。 */}
}

module.exports=function createRelicShare(c,s,ui,env){
 let current=null
 // 直接从分享链接冷启动时，等底片解码完成再导出，避免把占位图写入明信片。
 function prepareWhenReady(e){
   if(e.item.icon==='photo5'&&ui.shot5){
     e.shot5=ui.shot5()
     e.loading=e.shot5===undefined
     if(e.loading)return
   }
   prepare(e,env)
 }
 function start(level,item,incoming){
   const route=s.routes[level]
   const query='relic='+encodeURIComponent(item.key)
   const title='我在《'+game+'》的'+route.name+'找到了「'+item.name+'」'
   const e={level,item,route,incoming,query,title,busy:false,message:'',url:''}
   if(!env.wx&&typeof location!=='undefined'&&/^https?:$/.test(location.protocol)){
     // 只保留项目根路径和稳定藏品编号，丢弃账号、试关、复活等参数。
     e.url=location.origin+location.pathname+'?'+query
     e.local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
   }
   current=e;prepareWhenReady(e)
   return true
 }
 function open(level,id){
   if(!Number.isInteger(level)||!Number.isInteger(id))return false
   const item=albums[level]&&albums[level][id]
   if(!item||!(s.album[level]&item.bit))return false
   return start(level,item,false)
 }
 function show(key){
   for(let i=0;i<albums.length;i++){
     const item=albums[i].find(a=>a.key===key)
     if(item)return start(i,item,true)
   }
   return false
 }
 function close(){current=null}
 const native=e=>!env.wx&&e.url&&!e.local&&typeof navigator!=='undefined'&&typeof navigator.share==='function'
 const image=e=>!env.wx&&e.canvas&&e.canvas.toDataURL&&typeof document!=='undefined'
 const copy=()=>typeof env.copyText==='function'&&(!env.wx||!env.wx.shareAppMessage)
 function draw(y){
   const e=current
   if(!e)return
   const {box,label,register}=ui
   function button(id,text,x,dy,width,primary){
     box(x,y+dy,width,44,12,primary?mint:'#123e54',primary?null:'#50869b')
     label(text,x+width/2,y+dy+23,15,primary?ink:ice,true)
     if(!e.busy||id==='relicBack')register(id,x,y+dy,width,44)
   }
   box(12,y,366,490,23,'#082e44','#689eac',1.5)
   label(e.incoming?'好友的藏品卡':'分享藏品',195,y+31,21,mint,true)
   if(e.loading)prepareWhenReady(e)
   if(e.loading){
     label('正在冲洗照片…',195,y+190,16,pale,true)
     button('relicBack',e.incoming?'回到游戏':'返回藏品柜',35,425,320,false)
     return
   }
   if(e.canvas)c.drawImage(e.canvas,35,y+60,w,h)
   else{c.save();c.translate(35,y+60);postcard(c,e,ui.collection);c.restore()}
   if(e.incoming){
     label('来自好友的航海明信片',195,y+355,16,gold,true)
     label('你也可以在「'+e.route.name+'」找到这件藏品',195,y+387,13,pale)
     button('relicBack','回到游戏',35,425,320,true)
     return
   }
   const share=env.wx&&env.wx.shareAppMessage||native(e)
   const help=e.local?'本机链接仅供预览，可保存卡片发给好友':'好友可欣赏卡片，藏品仍留在你的柜子里'
   label(e.message||help,195,y+343,13,e.message?gold:pale,true)
   const actions=[]
   if(share)actions.push(['relicSend','分享给好友'])
   if(copy())actions.push(['relicCopy',e.url?'复制链接':'复制邀请语'])
   if(actions.length<2&&image(e))actions.push(['relicSave','保存卡片'])
   if(!actions.length)label('当前设备不支持分享，可截图保存',195,y+391,14,pale)
   const primary=actions.length===2&&(!e.url||e.local)?1:0
   actions.forEach(([id,text],i)=>button(id,text,35+165*i,369,actions.length===2?155:320,i===primary))
   button('relicBack','返回藏品柜',35,425,320,false)
 }
 async function act(id){
   if(id==='relicBack'){close();return}
   const e=current
   if(!e||e.incoming||e.busy||e.loading||!(s.album[e.level]&e.item.bit))return
   e.busy=true
   try{
     if(id==='relicSend'&&env.wx&&env.wx.shareAppMessage){
       const options={title:e.title,query:e.query,fail:err=>{e.message=/cancel/i.test(err&&err.errMsg)?'已取消分享':'分享暂不可用，可截图保存'}}
       if(e.image)options.imageUrl=e.image
       e.message='请在微信中选择好友'
       env.wx.shareAppMessage(options)
     }else if(id==='relicSend'&&native(e)){
       await navigator.share({title:game,text:e.title,url:e.url})
       e.message=''
     }else if(id==='relicCopy'&&copy()){
       const ok=await env.copyText(e.url||e.title+'，一起来探索吧！')
       e.message=!ok?'复制失败，可截图保存':!e.url?'已复制邀请语':e.local?'已复制本机预览链接':'已复制藏品链接'
     }else if(id==='relicSave'&&image(e)){
       const a=document.createElement('a')
       a.href=e.canvas.toDataURL('image/png');a.download=game+'_'+e.item.name+'.png';a.click()
       e.message='已请求保存藏品卡片'
     }
   }catch(error){e.message=error&&error.name==='AbortError'?'已取消分享':'操作未完成，可截图保存'}
   finally{e.busy=false}
 }
 return {open,show,active:()=>!!current,draw,act,close}
}
