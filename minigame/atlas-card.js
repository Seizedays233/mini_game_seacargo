'use strict'
const {name:game}=require('./brand')
const createRelic=require('./relic-art')
const createSprites=require('./sprites')
const regions=[
 {key:'harbor',name:'青屿港',stamp:'pearl',tone:'#31bdb9',sky:'#105573'},
 {key:'trench',name:'万籁海沟',stamp:'starScale',tone:'#8272db',sky:'#263c73'},
 {key:'kiln',name:'窑山',stamp:'tea7',tone:'#ee9767',sky:'#17497a'}
]
const charts=[{key:'surface',name:'世界总图',sky:'#105573'},{key:'qingyu',name:'青屿海',sky:'#164675'}]
const ink='#05243c',gold='#ffda88',mint='#72f6d9',white='#f3fffe',pale='#afd6e6'
const paper='#fff5db',red='#b8453e',tau=2*Math.PI
const cardW=408,cardH=332

// 画面坐标以创作台的 3:2 地图为准。光源分别对准灯塔、海沟升降索、窑山缆车。
function animate(c,i,t){
 const {ring,line}=createRelic.pens(c)
 c.save();c.scale(384/450,256/300)
 c.beginPath();c.rect(0,0,450,300);c.clip()
 const lights=[
   [[427,40],[176,52],[125,259],[221,170],[166,271],[207,275],[242,278]],
   [[73,135],[101,161],[101,187],[101,212],[101,240],[102,266],[225,69]],
   [[105,190],[133,176],[162,158],[200,144],[235,130],[267,116],[293,102],[336,76],[392,56]]
 ][i]
 lights.forEach(([x,y],j)=>{
   const phase=.5+.5*Math.sin(t*2.2-j*.92)
   const r=3+phase*5
   const glow=c.createRadialGradient(x,y,0,x,y,r)
   glow.addColorStop(0,'#ffffdd');glow.addColorStop(.2,'#ffd363');glow.addColorStop(1,'rgba(255,162,38,0)')
   c.globalAlpha=.3+phase*.65;ring(x,y,r,glow)
 })
 const water=[66,182,255][i]
 for(let j=0;j<16;j++){
   const a=t*(.12+.018*(j%4))+j*.618,f=a-Math.floor(a)
   const x=(i===1?238:115)+(j*77%(i===1?178:204))+Math.cos(t+j*5)*3
   const y=water+(i===0?0:j%8)-f*2
   c.globalAlpha=Math.sin(f*Math.PI)*.9
   line(x-2,y,x+2,y,white,1.1)
   if(!(j%3))line(x,y-2,x,y+2,white,1)
   const u=[169,147,357][i]+(j%5)*6+4*Math.sin(t*1.6+j)
   const v=[168,248,255][i]-f*65
   ring(u,v,1+(j%3)*.5,null,'#d6fffd',.8)
 }
 c.restore()
}

// 只绘制地图、游戏角色和投递记录。账户名、头像、存档参数不参与导出。
function postcard(c,e,t,art){
 const {region,chapter:i,img,progress:p}=e
 const {ring,line,box}=createRelic.pens(c)
 function text(str,x,y,size,color,align='center'){
   c.textAlign=align;c.textBaseline='middle';c.font='bold '+size+'px sans-serif'
   c.fillStyle=color;c.fillText(str,x,y)
 }
 c.save();c.lineJoin=c.lineCap='round'
 c.fillStyle=paper;c.fillRect(0,0,cardW,cardH)
 for(const y of [3,cardH-8]){
   for(let n=0;n<25;n++){
     const x=6+n*16;c.fillStyle=n%2?'#337e9b':'#d95844'
     c.beginPath();c.moveTo(x,y+5);c.lineTo(x+4,y);c.lineTo(x+13,y);c.lineTo(x+9,y+5);c.fill()
   }
 }
 box(11,11,386,258,1,'#d7ba83')
 c.drawImage(img,12,12,384,256)
 if(t!=null&&p.complete){
   c.save();c.translate(12,12);animate(c,i,t);c.restore()
 }
 art.portrait(40,296,21,'diver')
 text(region.name,72,288,20,ink,'left')
 text(game,72,309,12,'#407380','left')
 line(171,281,171,311,'#c4b28b',1)
 text('送达  '+p.delivered+'/'+p.total,182,286,14,ink,'left')
 text('藏品  '+p.found+'/'+p.relics,182,306,14,ink,'left')
 if(p.allRelics){
   // 浅齿票边，与图鉴中同一枚珍珠、星灯鳞片或缺口茶杯。
   c.save();c.translate(364,294);c.rotate(.065)
   box(-23,-24,46,48,1,region.tone,ink,1)
   for(let u=-20;u<=20;u+=5)for(const d of [-1,1]){
     ring(u,d*24,1.5,paper);ring(d*23,u,1.5,paper)
   }
   box(-19,-20,38,40,1,'rgba(255,255,255,.25)',paper,1)
   art.relic(0,0,region.stamp,1.05)
   c.restore()
 }
 c.save();c.translate(p.allRelics?308:350,295);c.rotate(-.16)
 c.globalAlpha=.91
 for(const y of [-6,0,6]){
   c.beginPath();c.moveTo(-24,y);c.bezierCurveTo(-31,y-6,-39,y+5,-45,y)
   c.strokeStyle=red;c.lineWidth=1.4;c.stroke()
 }
 ring(0,0,25,null,red,1.8);ring(0,0,22,null,red,.9)
 for(const d of [-1,1])line(-19,d*9,19,d*9,red,1)
 text('已抵达',0,1,12.5,red)
 text('0'+(i+1),0,15,9,red)
 for(const x of [-7,0,7])ring(x,-14,1.5,red)
 c.restore();c.restore()
}
function brushes(c){return {portrait:createSprites(c).portrait,relic:createRelic(c)}}

// 和藏品分享一样，仅在用户点击时调用系统分享或相册。原图按解码尺寸无损输出。
function exportPicture(e,env){
 const {img,plain}=e
 const w=plain?img.width:cardW*4,h=plain?img.height:cardH*4
 // 部分微信离屏画布无导出接口，直接用第二张普通画布，避免同时分配两张大图。
 const out=env.wx?.createCanvas?env.wx.createCanvas():env.layer?.(w,h)
 if(!out)throw Error('canvas')
 out.width=w;out.height=h
 const c=out.getContext('2d')
 if(plain)c.drawImage(img,0,0,w,h)
 else{c.scale(4,4);postcard(c,e,null,brushes(c))}
 return out
}
const wxCall=(object,method,options)=>new Promise((success,fail)=>object[method]({...options,success,fail}))
async function sendPicture(out,wx,share,title,current){
 if(wx){
   const path=out.toTempFilePathSync?out.toTempFilePathSync({fileType:'png'}):
     (await wxCall(out,'toTempFilePath',{fileType:'png'})).tempFilePath
   if(!current())return
   if(!share){
     await wxCall(wx,'saveImageToPhotosAlbum',{filePath:path})
     return '已存入相册'
   }
   if(wx.showShareImageMenu)await wxCall(wx,'showShareImageMenu',{path})
   else wx.shareAppMessage({title,imageUrl:path})
   return ''
 }
 const fileName=title+'.png'
 if(!share){
   const a=document.createElement('a')
   a.href=out.toDataURL('image/png');a.download=fileName;a.click()
   return '已请求保存图片'
 }
 const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'))
 if(!current())return ''
 if(!blob)throw Error('image')
 if(navigator.share&&typeof File!=='undefined'){
   const files=[new File([blob],fileName,{type:blob.type})]
   if(!navigator.canShare||navigator.canShare({files})){
     await navigator.share({title,files})
     return ''
   }
 }
 if(navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){
   await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
   return '图片已复制，可粘贴给好友'
 }
 return '请先保存图片，再发给好友'
}

module.exports=function createCard(c,s,ui,env,atlas){
 const skin=ui.skin||require('./harbor-ui').skin(c,ui)
 const {box,ring,line,label,gradient,register}=ui
 let current=null,art=null
 function open(chapter){
   if(!Number.isInteger(chapter)||!regions[chapter])return false
   const progress=atlas.progress(s,chapter)
   if(!progress.arrived)return false
   const region=regions[chapter]
   current={chapter,region,progress,img:atlas.image(region.key),zoom:false,plain:false,busy:false,message:'',since:s.clock||0}
   return true
 }
 // 总图和海域是公用海报，不套用某一章的邮戳或收集数。
 function sheet(i){
   if(!charts[i]||!atlas.progress(s,0).cleared)return false
   const region=charts[i]
   current={sheet:i,region,img:atlas.image(region.key),plain:true,since:s.clock||0}
   return true
 }
 function close(){
   if(current?.zoom)env.atlasZoom?.(false)
   current=null
 }
 function back(){
   if(!current)return false
   if(current.zoom){current.zoom=false;env.atlasZoom?.(false)}
   else close()
   return true
 }
 function show(e,message){e.message=message;e.until=(s.clock||0)+3}
 async function exportImage(e,share){
   e.busy=true
   try{
     const title=game+'_'+e.region.name+'_'+(e.plain?'高清海图':'旅行明信片')
     const message=await sendPicture(exportPicture(e,env),env.wx,share,title,()=>current===e)
     show(e,message)
   }catch(err){
     const canceled=/cancel|AbortError/i.test(err?.errMsg||err?.name)
     show(e,canceled?'已取消':share?'请先保存图片，再发给好友':'保存失败，请检查相册权限')
   }finally{e.busy=false}
 }
 function act(id){
   const e=current
   if(!e||typeof id!=='string'||!id.startsWith('atlasCard'))return false
   if(id==='atlasCardBack')return back()
   if(e.busy||e.zoom)return true
   if(e.sheet!=null&&id==='atlasCardWorld')return sheet(0)
   if(e.sheet!=null&&id==='atlasCardSection')return sheet(1)
   if((id==='atlasCardZoom'||id==='atlasCardPreview')&&e.img){
     e.zoom=true;env.atlasZoom?.(true)
   }
   if(id==='atlasCardPost'&&e.sheet==null){e.plain=false;e.message=''}
   if(id==='atlasCardOriginal'&&e.sheet==null){
     if(!e.progress.cleared)show(e,'本章全部送达后解锁高清海图')
     else{e.plain=true;e.message=''}
   }
   if(e.img&&(id==='atlasCardSave'||id==='atlasCardSend')){
     e.progress=atlas.progress(s,e.sheet==null?e.chapter:0)
     if(e.progress.arrived&&(!e.plain||e.progress.cleared))exportImage(e,id==='atlasCardSend')
   }
   return true
 }
 function picture(e,w,h){
   if(e.plain)c.drawImage(e.img,0,0,w,h)
   else{
     if(!art)art=brushes(c)
     c.save();c.scale(w/cardW,h/cardH)
     postcard(c,e,s.clock||0,art);c.restore()
   }
 }
 function draw(H,top,bottom){
   const e=current
   if(!e)return
   if(!e.img)e.img=atlas.image(e.region.key)
   const use=H-top-bottom,p=e.progress
   const ratio=e.plain?1.5:cardW/cardH
   c.save();c.lineCap=c.lineJoin='round'
   if(e.zoom){
     c.fillStyle='#001221';c.fillRect(0,0,390,H)
     // 自动横屏的手机浏览器直接铺开。微信锁定竖屏时在画布内旋转。
     const turn=use>=390,w=Math.min(turn?use:390,(turn?390:use)*ratio),h=w/ratio
     c.save();c.translate(195,top+use/2)
     if(turn)c.rotate(Math.PI/2)
     c.translate(-w/2,-h/2)
     picture(e,w,h);c.restore()
     if(turn&&use-w>68)label('轻触收起',195,top+use-18,14,pale,true)
     register('atlasCardBack',0,0,390,H)
     c.restore();return
   }
   c.fillStyle=gradient(0,H,e.region.sky,'#03182e');c.fillRect(0,0,390,H)
   // 先留返回、切换、奖励与保存的点击间距；紧凑屏只缩小相纸，不挤压按钮。
   const frame=Math.min(358*cardH/cardW,Math.max(80,use-259))
   const width=frame*cardW/cardH,h=width/ratio,x=(390-width)/2
   const room=Math.max(0,use-259-frame)
   const head=top+30+room*.15,bar=head+56+room*.15
   const mid=bar+42+room*.19+frame/2,foot=mid+frame/2+38+room*.19
   // 只在相纸背后画海图方位盘，保留地图本身的颜色。
   c.save();c.translate(195,mid)
   for(const r of [157,165,199,225])ring(0,0,r,null,'rgba(133,240,255,.11)',1)
   for(let i=0;i<60;i++){
     line(193,0,i%5?198:207,0,'rgba(159,241,255,.21)',i%5?1:2)
     c.rotate(tau/60)
   }
   c.restore()
   label(e.region.name,195,head,24,white,true)
   for(const d of [-1,1]){
     const u=195+d*(e.region.name.length*12+16)
     line(u+7*d,head,195+83*d,head,'#7aadbd',1)
     c.save();c.translate(u,head);c.rotate(Math.PI/4);box(-2.5,-2.5,5,5,1,gold);c.restore()
   }
   function header(id,x,title){
     skin.key(x,head-19,78,38,'blue',14)
     label(title,x+39,head,15,white,true)
     register(id,x,head-23,78,46)
   }
   header('atlasCardBack',16,'‹  返回')
   if(e.img)header('atlasCardZoom',296,'放大看图')
   box(30,bar-24,330,48,17,'#052137','#52859c',1.2)
   const chart=e.sheet!=null,right=chart?e.sheet===1:e.plain,locked=!chart&&!p.cleared
   skin.key(right?195:34,bar-20,161,40,'gold',14)
   label(chart?'世界总图':'旅行明信片',114,bar,16,right?pale:ink,true)
   label(chart?'青屿海剖面':'高清海图',locked?286:276,bar,16,right?ink:pale,true)
   if(locked){
     ring(238,bar-3,4,null,pale,2)
     box(231.5,bar-3,13,10,2,pale);ring(238,bar+1.5,1.3,ink)
   }
   register(chart?'atlasCardWorld':'atlasCardPost',30,bar-24,165,48);register(chart?'atlasCardSection':'atlasCardOriginal',195,bar-24,165,48)
   if(e.img){
     box(x-3,mid-h/2+4,width+6,h+7,5,'rgba(0,12,27,.45)')
     if(e.plain)box(x-2,mid-h/2-2,width+4,h+4,2,gold)
     c.save();c.translate(x,mid-h/2);picture(e,width,h);c.restore()
     register('atlasCardPreview',x,mid-h/2,width,h)
   }else label((s.clock||0)-e.since>8?'海图加载失败，请稍后再试':'正在展开海图…',195,mid,16,pale,true)
   const message=e.busy?'正在准备图片…':e.message&&e.until>=(s.clock||0)?e.message:''
   if(message)label(message,195,foot,15,gold,true)
   else if(e.plain)label(e.img?e.img.width+' × '+e.img.height+'   ·   无字原图':'高清海图',195,foot,15,pale,true)
   else{
     const reward=(x,on,title,condition)=>{
       ring(x,foot,9,on?mint:null,on?mint:'#709aad',1.4)
       if(on){line(x-4,foot,x-1,foot+3,ink,2);line(x-1,foot+3,x+4,foot-3,ink,2)}
       label(title,x+17,foot-8,15,on?mint:white,true,'left')
       label(condition,x+17,foot+12,12.5,pale,false,'left')
     }
     reward(63,p.allRelics,'纪念邮票',p.allRelics?'已贴上':'集齐本章藏品')
     reward(226,p.complete,'动态海景',p.complete?'保存为静态图':'本章探索圆满')
   }
   const y=foot+58+room*.17
   function action(id,x,w,title,main){
     c.save()
     if(!e.img||e.busy)c.globalAlpha=.5
     skin.key(x,y-24,w,49,main?'mint':'blue',15)
     label(title,x+w/2,y,17,main?ink:white,true)
     c.restore()
     if(!e.busy&&e.img)register(id,x,y-24,w,49)
   }
   const canShare=env.wx?env.wx.showShareImageMenu||env.wx.shareAppMessage:
     typeof navigator!=='undefined'&&(navigator.share||navigator.clipboard?.write&&typeof ClipboardItem!=='undefined')
   const canSave=env.wx?env.wx.saveImageToPhotosAlbum:typeof document!=='undefined'
   const both=canShare&&canSave
   if(canShare)action('atlasCardSend',24,both?150:342,env.wx||navigator.share?'分享图片':'复制图片',!both)
   if(canSave)action('atlasCardSave',both?186:24,both?180:342,e.plain?'保存高清海图':'保存明信片',true)
   c.restore()
 }
 return {open,sheet,active:()=>!!current,draw,act,close,back}
}
