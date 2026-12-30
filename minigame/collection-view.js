'use strict'
const {photo}=require('./photo-art')
const createRelicArt=require('./relic-art')
const {albums,dropHint,bossDrops}=require('./collection')
const {stagePay}=require('./workshop')
const shade='#041827',tile=128,cols=6
const icons=[...new Set(albums.flat().map(a=>a.icon).filter(icon=>!icon.startsWith('photo')))]
// 场景、入手提示和图鉴共用同一套藏品小图。未发现的物件只显示剪影占位。
module.exports=function createCollectionView(c,s,ui){
 const {box,ring,line,label,gradient,measure}=ui
 const dark='#092335',gold='#ffd16a',cream='#fff2cc',mint='#67f1d2',white='#f3ffff',pale='#b5d9e1'
 const tau=Math.PI*2
 const drawRelic=createRelicArt(c,ui)
 function badge(x,y,type,z=1){
   if(type.startsWith('photo'))return photo(c,+type.slice(5),x,y,28*z,-.09,type==='photo5'?ui.shot5?.():undefined)
   drawRelic(x,y,type,z)
 }
 function pickup(a,t){
   const x=a.x,y=a.y+Math.sin(t*3+a.id)*2.8
   const r=22+Math.cos(t*4)*1.5
   const rare=a.rarity==='稀有'
   ring(x,a.y,r+6,rare?'rgba(112,196,255,.28)':'rgba(255,196,65,.16)')
   ring(x,a.y,r,'rgba(9,37,53,.87)',rare?'#9feeff':gold,1.9)
   for(const f of [1,-1]){
     const u=x+f*r*.79,v=a.y-f*r*.63,d=4+Math.sin(t*5+f)*2
     line(u-d,v,u+d,v,cream,1.6);line(u,v-d*1.4,u,v+d*1.4,cream,1.6)
   }
   badge(x,y,a.icon,1.08)
 }
 function toast(top){
   if(!s.findLeft||s.mode!=='play'||s.noticeTime>0)return
   const q=s.progress(),a=q.list.find(item=>item.name===s.findName)
   if(!a)return
   const y=top+104
   c.save();c.globalAlpha=Math.min(1,s.findLeft*4)
   box(14,y-18,193,40,14,shade,shade,1.5)
   box(14,y-20,193,40,14,gradient(y-20,40,'#185986','#072440'),'#68afca',1.2)
   ring(38,y,18,shade,a.rarity==='稀有'?'#86efff':gold,1.5)
   box(155,y-13,46,26,10,shade)
   badge(38,y,a.icon,.87)
   label(a.name,61,y+1,14,cream,true,'left')
   label(s.findNumber+' / '+q.total,179,y+1,14,gold,true)
   c.restore()
 }
 // 两个入口共用同一套藏品状态、格位与明信片。未入柜的藏品只能阅读，不可分享。
 function status(level,item){
   const owned=!!(s.album[level]&item.bit)
   const pending=!owned&&s.level===level&&!!(s.cacheMask&item.bit)
   return {owned,pending,known:owned||pending,locked:level>s.unlocked}
 }
 // 第一次出现未收集物件时生成整张剪影图集。合成只在离屏画布执行。
 let shadows
 function buildShadows(){
   if(!ui.layer||!c.drawImage)return null
   try{
     const w=cols*tile,h=Math.ceil(icons.length/cols)*tile
     const canvas=ui.layer(w,h)
     if(!canvas||canvas===c.canvas)return null
     canvas.width=w;canvas.height=h
     const ctx=canvas.getContext('2d')
     if(!ctx||ctx===c)return null
     const draw=createRelicArt(ctx)
     icons.forEach((icon,i)=>draw((i%cols+.5)*tile,(Math.floor(i/cols)+.5)*tile,icon,tile/46))
     ctx.globalCompositeOperation='source-in'
     if(ctx.globalCompositeOperation!=='source-in')return null
     ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
     return canvas
   }catch(_){return null}
 }
 function silhouette(x,y,item,size){
   const icon=item.icon
   // 只画相纸边缘，不读取或绘制未解锁的底片。
   if(icon.startsWith('photo')){
     const w=size*(icon==='photo5'?.55:.63),h=size*(icon==='photo5'?.61:.56)
     c.save();c.translate(x,y);c.rotate(-.15)
     box(-w/2,-h/2,w,h,1,shade)
     c.restore();return
   }
   if(shadows===undefined)shadows=buildShadows()
   const i=icons.indexOf(icon)
   if(shadows&&i>=0){
     try{
       c.drawImage(shadows,i%cols*tile,Math.floor(i/cols)*tile,tile,tile,x-size/2,y-size/2,size,size)
       return
     }catch(_){shadows=null}
   }
   // 部分微信设备没有离屏合成能力，只用纯色轮廓，不能把彩色原图画到主画布。
   const r=size*.32
   if(['compass','lens','pearl','gear','echoRecord','tea5','teapotLid'].includes(icon))ring(x,y,r,shade)
   else if(['letter','crabMail','book','tea3','tea4','tea6'].includes(icon))box(x-r,y-r*.74,r*2,r*1.48,r*.15,shade)
   else box(x-r*.75,y-r,r*1.5,r*2,r*.4,shade)
 }
 function cell(level,item,x,y,size,on=false){
   const {known,pending}=status(level,item)
   const rare=known&&item.rarity==='稀有'
   const k=on?gold:rare?'#74defe':pending?mint:known?'#488094':'#26485d'
   const bg=on?'#385257':rare?'#144e6b':known?'#104259':'#092537'
   const r=size/2
   box(x-r,y-r+2,size,size,11,'#031c2a')
   box(x-r,y-r,size,size,11,bg,k,on?2.3:1)
   if(known){
     ring(x,y+1,r-4,rare?'#22779c':'rgba(6,25,41,.34)')
     badge(x,y,item.icon,size/43)
     if(pending)ring(x+r-5,y-r+5,3.4,mint,dark,1.2)
   }else{
     ring(x,y,r-3,'#3b5e72')
     silhouette(x,y,item,size)
   }
 }
 function porthole(x,y,r,item,known){
   c.save();c.translate(x,y);c.scale(r/48,r/48)
   const metal=gradient(-47,94,'#ffed91','#f1a026')
   metal.addColorStop(.38,'#ffbf45');metal.addColorStop(.75,'#ba5c1d')
   ring(0,3,48,'#85451e',dark,1.6)
   ring(0,0,47,metal,dark,1.6)
   ring(0,0,45.5,null,'#fff5b9',.9)
   ring(0,0,40,gradient(-39,78,'#10739c','#04244a'),dark,2)
   ring(0,0,37,null,'#70def28a',1)
   for(let i=0;i<8;i++){
     const a=i*tau/8,u=Math.cos(a)*43.5,v=Math.sin(a)*43.5
     ring(u,v,1.7,'#61371a');ring(u-.4,v-.6,1.3,'#fff1b0')
   }
   c.beginPath();c.arc(0,0,34,3.68,4.5);c.strokeStyle='#a6eefa';c.lineWidth=2.2;c.stroke()
   ring(0,-34,1.7,'#a6eefa')
   if(known)badge(0,Math.sin(s.clock*2)*1.5,item.icon,1.82)
   else silhouette(0,0,item,78)
   c.restore()
 }
 function stamp(x,y,text){
   const red='#b74a36'
   c.save();c.translate(x,y);c.rotate(-.16)
   ring(0,0,23,null,red,1.4);ring(0,0,20,null,red,.7)
   for(const d of [-1,1]){
     line(-16,d*8,16,d*8,red,.9)
     ring(0,d*14,1.7,red)
     for(const j of [-1,1])ring(j*6,d*13,1,red)
   }
   label(text,0,0,11.5,red,true)
   c.restore()
 }
 function postcard(i,a,y,big=false){
   const {known,owned,locked}=status(i,a)
   const h=big?326:232,sep=big?129:70,ink='#11364b',rust='#aa4329'
   box(35,y+5,320,h,13,'#af6637','#03132d',2.5)
   box(35,y+2,320,h,13,'#ffcd85','#9f5d2d')
   box(35,y,320,h,13,gradient(y,h,'#fffae8','#ffeac1'),'#fff9e8',1.2)
   box(40,y+12,310,h-24,8,null,'#d9aa6380')
   for(let j=0;j<26;j++){
     const x=46+j*11.7
     for(const v of [y+6,y+h-6])line(x,v+1.6,x+5,v-1.6,j%2?'#207d98':'#dc5b3b',2.6)
   }
   const type=known?a.name:locked?'尚未解锁':'尚未发现'
   const titleX=big?155:51,mid=y+(big?69:39)
   if(big&&known&&a.icon.startsWith('photo'))photo(c,+a.icon.slice(5),94,mid,93,-.08,a.icon==='photo5'?ui.shot5?.():undefined)
   else if(big)porthole(94,mid,46,a,known)
   label(type,titleX,mid, big?20:18,ink,true,'left')
   if(known){
     const x=titleX+measure(type,big?20:18)+10,rare=a.rarity==='稀有'
     // 大卡片把稀有度放在标题下，避免长标题挤住右侧邮戳。
     const bx=big?titleX:x,by=big?mid+28:mid
     box(bx,by-10,40,20,6,rare?'#c3efff':'#ffdda1',rare?'#65adc1':'#d0a468')
     label(a.rarity,bx+20,by,12,rare?'#0b537c':'#80441e',true)
     if(owned)stamp(310,mid,'已入柜')
     else if(!big)label('待存档',333,mid,13,rust,true,'right')
   }
   for(let x=51;x<338;x+=9)line(x,y+sep,x+5,y+sep,'#c7a375',1.25)
   const cy=y+sep+(h-sep-6)/2
   if(known){
     const step=big?26:22
     a.rows.forEach((v,j)=>{
       const end=j===a.rows.length-1,size=end?16:big?15.5:14.5
       label(v,51,cy+(j-(a.rows.length-1)/2)*step,Math.min(size,size*288/measure(v,size)),end?rust:ink,end,'left')
     })
     return
   }
   const prev=s.routes[i-1]
   const clue=locked&&prev?'通关 '+prev.chapter.id+'-'+prev.number+' 后解锁。':dropHint(s,i,a)||
     (a.d==null?'沿着支路游到尽头，找找侧舱。':'留意航道上闪着金光的物件。')
   if(!big)porthole(195,cy-28,26,a,false)
   label(clue,195,cy+(big?-12:15),14,ink,true)
   if(!locked)label(a.key==='last-portrait'?'完成委托后自动入柜。':a.key==='crab-mail'||a.key===bossDrops[i]?.key?'拾取后立即入柜，无需送达。':'拾取后送达终点，藏品就会入柜。',195,cy+(big?20:40),12.5,'#81644b')
 }
 function result(y){
   const q=s.progress(),all=q.score===100
   const time=s.elapsed.toFixed(1)+' 秒',tower=s.route.parAtBoss
   const stats='击退 '+s.kills+'     受击 '+s.hits+'     到达余氧 '+Math.ceil(s.arrivalAir)+'%'
   if(tower){
     const approach=s.approachTime==null?'首领试玩':'塔前用时 '+s.approachTime.toFixed(1)+' 秒'
     const total=s.approachTime==null?'试玩用时':s.record?'全程新纪录':'全程'
     label(approach+'   ·   '+total+' '+time,195,y+119,12.5,mint,true)
     label(stats,195,y+135,11.5,pale)
   }else label((s.record?'新纪录  ':'用时  ')+time+'     '+stats,195,y+127,12.5,pale)
   box(44,y+146,302,114,16,'#4b85a7')
   box(44,y+145,302,114,16,gradient(y+145,114,'#082543','#124468'),shade,1.6)
   label('累计完成度',60,y+166,14,white,true,'left')
   if(q.added)label('本次新收 '+q.added+' 件',192,y+167,12,gold,true)
   else label('可分次达成',192,y+167,12,mint,true)
   label(q.score+'%',326,y+167,24,all?gold:mint,true,'right')
   box(58,y+180,274,10,5,'#041934','#285378')
   if(q.score){
     const width=270*q.score/100
     box(60,y+182,width,6,3,gradient(y+182,6,all?'#fff29f':'#99ffed',all?'#ffa81a':'#1ec8ae'))
     if(width>6)line(63,y+183,57+width,y+183,'#faffffab',1)
   }
   for(const x of [143,247])line(x,y+198,x,y+228,'#417097')
   const names=['送达','收集 '+q.found+'/'+q.total,'无伤']
   const centers=[92,195,298],stamps=s.stamps[s.level]
   const values=[stamps&1?50:0,q.collectionScore,stamps&4?10:0]
   names.forEach((name,j)=>{
     const x=centers[j],max=[50,40,10][j],ok=values[j]===max
     label((ok?'✓ ':'○ ')+name,x,y+202,12.5,ok?cream:pale,true)
     label(values[j]+'% / '+max+'%',x,y+222,13,ok?gold:pale,true)
   })
   const paid=stagePay(s,s.level)
   const hint=s.previewBoss||s.dockPreview?'单独试玩':'本关津贴  '+paid+' / 200     '+(s.earned?'本次 +'+s.earned:all?'已领满':'提升完成度可再领')
   box(51,y+235,288,20,9,'#072443')
   label(hint,195,y+245,12.5,all?gold:mint,true)
 }
 return {badge,silhouette,pickup,toast,result,cell,postcard,status}
}
