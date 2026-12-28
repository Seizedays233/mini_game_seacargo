'use strict'
const {photo}=require('./photo-art')
const createRelicArt=require('./relic-art')
const {dropHint,bossDrops}=require('./collection')
// 场景、入手提示和图鉴共用同一套藏品小图。未发现的物件只显示剪影占位。
module.exports=function createCollectionView(c,s,ui){
 const {box,ring,line,label,register,gradient,measure}=ui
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
   box(14,y-20,193,40,14,'rgba(6,32,49,.95)',gold,1.3)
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
 function smallLock(x,y,color){
   ring(x,y-3,4.4,null,color,2)
   box(x-7,y-2,14,10,3,color)
   line(x,y+1,x,y+4,dark,1.8)
 }
 function cell(level,item,x,y,size,on=false){
   const {known,locked,pending}=status(level,item)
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
   }else if(locked)smallLock(x,y,'#557e95')
   else label('?',x,y+1,21,on?gold:'#83a8b6',true)
 }
 function porthole(x,y,r,item,known){
   c.save();c.translate(x,y);c.scale(r/48,r/48)
   ring(0,2,48,'#86663d')
   ring(0,0,47,gradient(-47,94,'#ffda76','#ab5c27'),dark,1.6)
   ring(0,0,40,gradient(-39,78,'#227286','#09304a'),dark,2)
   for(let i=0;i<8;i++){
     const a=i*tau/8,u=Math.cos(a)*43.5,v=Math.sin(a)*43.5
     ring(u,v,1.7,'#61371a');ring(u-.4,v-.6,1.3,'#fff1b0')
   }
   c.beginPath();c.arc(0,0,35,3.68,4.72);c.strokeStyle='#98dae1';c.lineWidth=2.2;c.stroke()
   if(known)badge(0,Math.sin(s.clock*2)*1.5,item.icon,1.82)
   else label('?',0,1,33,'#84beca',true)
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
   box(35,y+4,320,h,13,'#896344')
   box(35,y,320,h,13,gradient(y,h,'#fff8e4','#ffeac1'),'#fff9e8',1.2)
   for(let j=0;j<26;j++){
     const x=46+j*11.7
     for(const v of [y+7,y+h-7])line(x,v+1.2,x+4.5,v-1.2,j%2?'#3d9092':'#d66549',2.2)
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
     box(bx,by-10,40,20,6,rare?'#c3e9f5':'#ebdfc5')
     label(a.rarity,bx+20,by,12,rare?'#12699a':'#74573b',true)
     if(owned)stamp(310,mid,'已入柜')
     else if(!big)label('待存档',333,mid,13,rust,true,'right')
   }
   line(51,y+sep,339,y+sep,'#d3b687',1)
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
 function album(i,y,selected=-1){
   const q=s.progress(i),r=s.routes[i]
   const page=(x,n,dir)=>{
     const active=n>=0&&n<s.routes.length
     for(const k of [-1,1])line(x-dir*3,y+135+7*k,x+dir*4,y+135,active?mint:'#356074',2.6)
     if(active)register('album'+n,x-22,y+113,44,44)
   }
   page(56,i-1,-1);page(334,i+1,1)
   const title=r.chapter.id+'-'+r.number+'  '+r.name
   const left=195-(measure(title,16)+54)/2
   label(title,left,y+135,16,white,true,'left')
   label(q.found+' / '+q.total,390-left,y+135,14,q.total===q.found?gold:mint,true,'right')
   const a=q.list[selected]||q.list.find(v=>status(i,v).pending)||q.list.find(v=>status(i,v).owned)||q.list[0]
   q.list.forEach((item,j)=>{
     const x=195+(j-(q.total-1)/2)*68
     cell(i,item,x,y+188,52,a===item)
     register('relicSlot'+j,x-31,y+158,62,60)
   })
   postcard(i,a,y+229)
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
   box(44,y+145,302,114,16,'#0d4051','#27647a')
   label('累计完成度',60,y+166,14,white,true,'left')
   if(q.added)label('本次新收 '+q.added+' 件',192,y+167,12,gold,true)
   else label('可分次达成',192,y+167,12,mint,true)
   label(q.score+'%',326,y+167,24,all?gold:mint,true,'right')
   box(60,y+182,270,5,2.5,dark)
   box(60,y+182,270*q.score/100,5,2.5,all?gold:mint)
   const names=['送达',tower?'塔前≤'+s.route.par+'秒':s.route.par+'秒内','无伤','收集 '+q.found+'/'+q.total]
   const centers=tower?[79,156,228,298]:[80,151,222,298],stamps=s.stamps[s.level]
   const values=[50,10,10,30*q.found/q.total]
   names.forEach((name,j)=>{
     const x=centers[j],ok=j===3?q.found===q.total:stamps&(1<<j)
     const past=ok&&(j===3?!q.added:!s.medals[j])
     const color=past?mint:ok?gold:pale
     label((ok?'✓ ':'○ ')+name,x,y+202,12,ok?cream:pale,true)
     label((past?'已得 ':'')+(j===3||ok?values[j]:0)+'%',x,y+222,past?11.5:14,color,true)
   })
   let hint='邮戳和藏品可分次取得，已获进度保留'
   if(all)hint='本关邮戳、藏品已集齐'
   else if(q.found===q.total&&!(stamps&4)&&(stamps&2))hint='限时已达成，下次无伤送达即可满分'
   else if(q.found===q.total&&(stamps&4)&&!(stamps&2))hint='无伤已达成，下次补上限时邮戳即可满分'
   else if((stamps&7)===7)hint='邮戳已集齐，下次可以慢慢找藏品'
   if(s.earned)hint=(s.challenge?'标准挑战  ·  全程 '+(Math.ceil((s.elapsed-1e-8)*1000)/1000).toFixed(3)+' 秒':'普通航程  ·  本关挑战已解锁')+'   津贴 +'+s.earned
   label(hint,195,y+245,12,all?gold:mint,true)
 }
 return {badge,pickup,toast,album,result,cell,postcard,status}
}
