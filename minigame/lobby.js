'use strict'
const shop=require('./workshop')
const reloadTime=require('./studio-stats').weapons[0].reload
const arsenal=require('./arsenal')
const crab=require('./crab'),queen=require('./queen')
const {weaponStats,weaponDamage,swimSpeed}=require('./impact')
const {privacyDate,version}=require('./product')
const {name:gameName}=require('./brand')
const createIdentity=require('./identity')
const mint='#71f5d7',ink='#03213a',pale='#afd5e4',gold='#ffcf68',white='#f4ffff'
const seconds=ms=>ms>0?(ms/1000).toFixed(3)+' 秒':'—'
const tau=2*Math.PI
module.exports=function createLobby(c,s,ui,env){
 const {box,ring,label,line,gradient,register,brand,collection,measure,rect,equipment}=ui
 const a=s.account,identity=createIdentity(env,a)
 const trialHome=!!(env.previewRun&&env.exitReview)
 const currentLevel=()=>ui.currentLevel?.()??s.unlocked
 let page=env.lobby?'login':'',agree=false,submitting=false,msg='',hintUntil=0
 let chapter=0
 let gunSlot=0
 let started=false,tab=0,part=0,group=0,standard=false,fromGame=false,plan,logs,available,loadout,found,focus,loginRect,token=0
 const notice=text=>{msg=text;hintUntil=s.clock+3.1}
 function refresh(){
   logs=shop.stats(s);plan=shop.read(s)
   if(!arsenal.canSelect(s))gunSlot=0
   started=!!(s.unlocked||shop.cleared(s,0)||+a.load('started'))
   available=shop.total(s,logs)-shop.cost(plan.levels)
   loadout=available<0?shop.gear():shop.gear(plan)
   found=shop.plugins.map((_,i)=>shop.unlocked(s,i))
   const next=s.routes.findIndex((_,i)=>!shop.cleared(s,i))
   focus=next<0?s.unlocked:Math.min(next,s.unlocked)
 }
 function open(name,game=false){
   page=name;msg='';fromGame=game;tab=0
   gunSlot=0
   if(name==='routes'||name==='times')chapter=Math.floor((game?s.level:currentLevel())/5)
   s.harborMusic(page==='login'?null:!!page&&!fromGame)
   if(name==='login'){
     agree=false;submitting=false;token++;identity.clear()
   }else if(name){
     refresh()
     if(name==='routes')standard=game&&s.challenge
   }
 }
 const panels={garage:0,times:3,routes:4}
 const boardPage=()=>panels[page]!=null?page:''
 function back(){
   if(!page)return
   if(gunSlot){gunSlot=0;msg='';return}
   if(page==='login'){identity.cancel();return}
   if(page==='home')return
   ui.lift(()=>{if(fromGame)page='';else open('home')})
 }
 const consent=avatar=>privacyDate+(avatar?'-avatar':'-default')
 async function start(){
   const user=a.get('auto'),saved=a.get('consent')
   if(!user||![consent(true),consent(false)].includes(saved))return false
   const avatar=saved===consent(true)
   if(await identity.restore(avatar)&&await a.start()){
     open('home');return true
   }
   identity.clear()
   notice('请重新确认登录')
   return false
 }
 async function login(avatar){
   if(!agree){notice('请先勾选同意隐私保护指引');return}
   if(submitting||a.busy)return
   const t=++token
   submitting=true;msg=''
   try{
     const result=await identity.authorize(agree,rect(...loginRect),avatar)
     if(t!==token)return
     if(!result.ok){notice(result.message);return}
     if(!await a.login()){identity.clear();notice('登录失败，请检查网络后重试');return}
     a.put('consent',consent(avatar))
     open('home')
     await ui.entered()
   }catch(_){notice('登录未完成，请稍后重试')}
   finally{if(t===token)submitting=false}
 }
 function lockedHint(i){
   const r=s.routes[standard?i:i-1]
   if(!r)return ''
   return (standard?'通关普通航程 ':'通关 ')+r.chapter.id+'-'+r.number+' 后解锁'
 }
 function go(i,challenge,resume=false){
   if(!ui.launch(i,challenge,resume))return
   if(!trialHome&&!+a.load('started')){a.save('started',1);a.flush()}
   started=true;open('')
 }
 function act(id){
   if(id==='chapterSwitch'){chapter=1-chapter;msg='';return}
   if(page==='login'){
     if(a.busy)return
     if(id==='consent'||id==='policy'){
       if(submitting){token++;identity.cancel();submitting=false}
       if(id==='consent'){agree=!agree;msg=''}else ui.privacy()
     }else if(id==='signIn')login(true)
     else if(id==='defaultAvatar'&&!a.demo){if(submitting){token++;identity.cancel();submitting=false}login(false)}
     return
   }
   if(!a.user&&!trialHome)return
   if(id==='harborBack')return back()
   if(id==='harborHome')return ui.lift(ui.home,true)
   if(id==='depart')return go(currentLevel(),false,true)
   if(id==='chooseRoutes')return open('routes')
   if(id==='garage'||id==='times'||id==='profile')open(id)
   if(page==='routes'){
     if(id==='loadGuns'){
       if(!arsenal.canSelect(s))return notice('进入 2-1 后可自选武器')
       gunSlot=1;msg='';return
     }
     if(gunSlot)return equip(id)
     if(id==='ordinary'||id==='standard'){standard=id==='standard';msg=''}
     if(id.startsWith('route-')){
       const i=Number(id.slice(6))
       if(i>s.unlocked||standard&&!shop.cleared(s,i)){notice(lockedHint(i));return}
       if(!standard&&ui.confirmRoute?.(i,go))return
       ui.lift(()=>go(i,standard),true)
     }
   }else if(page==='times'){
     if(id==='recordTimes'||id==='recordMarks')tab=Number(id==='recordMarks')
   }else if(page==='profile'){
     if(id==='suitStats'||id==='gunStats')tab=Number(id==='gunStats')
   }else if(page==='garage'){
     if(id.startsWith('group-')){group=+id.slice(6);part=shop.groups[group].slots[0];msg=''}
     if(id==='parts'||id==='sockets'){tab=Number(id==='sockets');msg=''}
     if(id.startsWith('part-')){part=+id.slice(5);msg=''}
     if(id==='up'||id==='down'||id.startsWith('mod-')){
       const mod=id.startsWith('mod-')
       const error=shop.change(s,mod?'mod':id,mod?+id.slice(4):part)
       refresh();notice(error||'')
     }
   }
 }
 function wheel(x,y,r){
   c.save();c.translate(x,y);c.scale(r/16,r/16)
   for(let i=0;i<8;i++){c.rotate(tau/8);box(-3,-16,6,9,1.4,'#caf4fa')}
   ring(0,0,12.6,'#caf4fa');ring(0,0,6,ink,'#70a6c6',1.5)
   c.restore()
 }
 function sea(H,top,end,login,plain=false){
   const img=brand.cover(),use=end-top,t=s.clock
   c.fillStyle=gradient(0,H,'#13c8e6','#052447');c.fillRect(0,0,390,H)
   const h=Math.max(390*1471/828,Math.min(825,use*1.015))
   const w=h*828/1471,x=(390-w)/2,y=top+use*(login?.402:.434)-h*.44
   if(img){
     const split=225,seam=y+h*split/1471
     if(y>0){
       c.drawImage(img,0,0,828,split,x,0,w,seam+.5)
       c.drawImage(img,0,split,828,1471-split,x,seam,w,h+y-seam)
     }else c.drawImage(img,x,y,w,h)
   }
   const fade=end-(login?247:267),shade=gradient(fade,194,'rgba(0,16,49,0)','#021632')
   shade.addColorStop(.61,'rgba(0,19,48,.82)')
   c.fillStyle=shade;c.fillRect(0,fade,390,H-fade)
   for(let i=0;i<15;i++){
     const u=(t*(.04+.008*(i%4))+i*.374)%1
     const xx=(i%2?354:28)+19*Math.cos(i*3+t*.83),yy=end-118-u*use,r=2+(i%5)
     c.globalAlpha=Math.sin(u*Math.PI)*.66
     ring(xx,yy,r,'rgba(16,180,240,.18)','#c4ffff',1)
     ring(xx-r*.32,yy-r*.44,r*.26,white)
   }
   c.globalAlpha=1
   if(!plain)title(top,use,login)
 }
 function title(top,use,login){
   const t=s.clock,w0=login?Math.max(266,Math.min(345,use*.443)):Math.max(208,Math.min(291,use*.36))
   brand.title(top+(login?use*.129:56+w0/6)+Math.sin(t*1.5)*1.7,w0)
   if(page==='home'&&s.music&&env.musicBlocked?.()){
     const y=top+75+w0/3
     box(116,y-14,158,28,14,'rgba(2,32,58,.88)','#88e8eb',1)
     label('♫  轻触播放主题曲',195,y,13,white,true)
   }
 }
 function primary(id,y,text,login=false){
   const x=52,w=286
   box(x-2,y+2,w+4,63,30,'#01162b')
   box(x,y+1,w,59,30,login?'#04707c':'#bb500e',login?'#92ffea':'#ffe087',2)
   box(x+1,y,w-2,54,27,gradient(y,54,...(login?['#aaffde','#3ce7cf']:['#fff09a','#ffa522'])),login?'#cdffef':'#fff7bd',1.6)
   line(x+29,y+4,x+88,y+4,'rgba(255,255,255,.65)',2)
   label(text,195,y+28,login?20:23,ink,true)
   const k=login?'#0c7972':'#ac590e'
   for(const i of [-1,1]){
     const a=195+i*110
     for(const j of [0,7]){const v=a+i*j;line(v,y+22,v-i*5,y+28,k,2.6);line(v-i*5,y+28,v,y+34,k,2.6)}
   }
   register(id,x,y,w,60)
   return [x,y,w,59]
 }
 function signin(top,end){
   const y=end-168
   const waiting=identity.waiting()
   loginRect=primary('signIn',y,submitting?(waiting?'授权微信头像并登录':'正在登录…'):a.demo?'本机模拟登录':'微信授权登录',true)
   const info=msg&&hintUntil>s.clock?msg:waiting?'请在微信按钮上确认头像授权':a.demo?'本机试玩  ·  不会访问微信账号':'登录后保存航程、藏品和装备'
   label(info,195,y-23,Math.min(14,340*14/measure(info,14)),msg&&hintUntil>s.clock?gold:white,true)
   const cy=y+89
   box(75,cy-10,20,20,5,agree?mint:'#082a4b','#b1e9f1',1.4)
   if(agree){line(79,cy,84,cy+5,ink,2.8);line(84,cy+5,91,cy-5,ink,2.8)}
   label('我已阅读并同意',103,cy,14,white,false,'left')
   label('《隐私保护指引》',201,cy,14,mint,true,'left')
   line(210,cy+11,304,cy+11,mint,.8)
   register('consent',48,cy-20,153,40);register('policy',201,cy-20,139,40)
   if(!a.demo){
     label('授权微信账号与头像',195,y-48,14,pale,true)
     label('使用阿驰头像登录',195,y+131,13,pale)
     register('defaultAvatar',110,y+111,170,40)
   }else label(gameName+'   v'+version,195,y+136,12,'#82a7bf')
 }
 function portrait(head){
   const avatar=identity.avatar()
   if(avatar){
     ring(36,head,19,ink,gold,1.6)
     c.save();c.beginPath();c.arc(36,head,18,0,tau);c.clip()
     c.drawImage(avatar,18,head-18,36,36);c.restore()
   }else brand.portrait(36,head,18)
 }
 const titles=['见习邮差','投递员','远洋邮差','窄峡信使','深潜信使','青屿港之星','海沟访客','热泉信使','深井行者','盐湖巡游者','深海投递员']
 function home(top,end){
   const head=top+30
   box(14,head-21,144,42,21,'rgba(2,30,58,.86)','#72d8f2',1.3)
   portrait(head)
   const rank=s.stamps.filter(v=>v&1).length
   label(titles[rank],64,head-7,13,white,true,'left')
   label(trialHome?'独立试玩':'已送达  '+rank+'/'+s.routes.length,64,head+9,11,mint,true,'left')
   label('›',147,head,17,pale,true)
   register('profile',12,head-24,148,48)
   // 余额向左扩展，给标签保留间距。接近头像时只缩放数字，右侧设置键保持不动。
   const balance=String(Math.max(0,available)),amountWidth=measure(balance,15)
   const padding=34+measure('津贴',12)+10+14
   const width=Math.min(150,Math.max(116,Math.ceil(padding+amountWidth))),left=323-width
   box(left,head-17,width,34,17,'rgba(3,29,56,.87)','#87dced',1.1)
   collection.badge(left+17,head,'seal',.76)
   label('津贴',left+34,head,12,pale,true,'left')
   label(balance,309,head,Math.min(15,15*(width-padding)/amountWidth),gold,true,'right')
   register('garage',left-3,head-23,width+3,46)
   ring(352,head,21,'rgba(0,31,61,.88)','#9ce8fb',1.35);wheel(352,head,14)
   register('settings',327,head-25,50,50)
   const y=end-170
   const level=currentLevel(),r=s.routes[level]
   // 五段短线依次对应本章的水道，已送达用薄荷绿，当前待送达站用金色。
   box(52,y-79,286,68,18,'rgba(3,30,53,.95)','#5299ae',1.3)
   label(trialHome?'当前试玩':'当前进度',68,y-59,12.5,pale,true,'left')
   s.routes.forEach((_,i)=>{
     if(Math.floor(i/5)!==Math.floor(level/5))return
     const col=shop.cleared(s,i)?mint:i===level?gold:'#35576c'
     box(132+14*(i%5),y-62,11,5,2.5,col)
   })
   label(r.chapter.id+'-'+r.number,68,y-33,16,mint,true,'left')
   label(r.name,106,y-33,16,white,true,'left')
   box(216,y-67,110,44,14,gradient(y-67,44,'#14677c','#0c485f'),'#72d6dc',1.2)
   label('选择关卡',263,y-45,15.5,white,true)
   line(304,y-50,309,y-45,mint,2.4);line(309,y-45,304,y-40,mint,2.4)
   register('chooseRoutes',210,y-73,123,56)
   primary('depart',y,started?'继续游戏':'开始游戏')
   const yy=end-59
   box(14,yy-31,362,78,22,gradient(yy-32,77,'#103d56','#07243e'),'#437694',1.2)
   ;['改装室','藏品柜','图鉴','航程记录'].forEach((text,i)=>{
     const x=63+i*88
     if(i)line(x-44,yy-15,x-44,yy+32,'#27526c',1)
     ui.icon(i,x,yy-5)
     label(text,x,yy+27,14,white,true)
     register(['garage','cabinet','library','times'][i],x-43,yy-31,86,78)
   })
 }
 function panel(y,title,sub){
   if(boardPage())ui.board(y,panels[page],title,sub)
   else{
     box(13,y+5,364,544,24,'#031529')
     box(13,y,364,544,24,gradient(y,544,'#103f55','#062236'),'#60a0b5',1.5)
     label(title,32,y+31,21,white,true,'left')
     if(sub)label(sub,353,y+32,14,gold,true,'right')
     line(32,y+56,356,y+56,'#32647b')
   }
   if(gunSlot)btn('harborBack',33,y+481,323,45,'完成配装 · 返回邮路',true)
   else if(fromGame){
     btn('harborHome',33,y+481,153,45,'返回主界面')
     btn('harborBack',203,y+481,153,45,'返回',true)
   }else btn('harborBack',33,y+481,323,45,'返回主界面')
 }
 const btn=ui.plateButton
 const selectedGuns=()=>arsenal.loadout(s,chapter*5,standard,plan.picks[+standard])
 function equip(id){
   if(id.startsWith('setSlot-')){gunSlot=Number(id.slice(8));msg='';return}
   let picks=null
   if(id.startsWith('setGun-')){
     const gun=Number(id.slice(7))
     if(!arsenal.unlocked(s,gun))return notice('进入普通航程 '+arsenal.source(gun)+' 解锁')
     if(!arsenal.allowed(s,gun,chapter*5,standard))return notice('本章挑战不能携带后续章节的武器')
     const guns=selectedGuns(),old=guns.indexOf(gun)
     if(old>0)guns[old]=guns[gunSlot]
     guns[gunSlot]=gun;picks=guns.slice(1)
   }else if(id!=='resetGuns')return
   const error=shop.select(s,chapter*5,standard,picks)
   refresh();notice(error||(picks?'配装已保存，下次出发时生效':'已恢复随章节推荐'))
 }
 function padlock(x,y){
   ring(x,y-5,5,null,'#829ba7',2)
   box(x-8,y-5,16,13,3,'#829ba7');line(x,y,x,y+3,ink,2)
 }
 function gunPanel(y){
   const guns=selectedGuns(),mode=standard?'标准挑战':'普通航程'
   panel(y,'武器配装','第'+(chapter+1)+'章  ·  '+mode)
   label('铆钉枪固定携带，其他三把在航程中拾取',195,y+77,13,pale,true)
   for(let i=1;i<=3;i++){
     const x=31+(i-1)*111,v=y+96,on=gunSlot===i,k=guns[i]
     box(x,v,106,84,12,on?'#185064':'#082a3d',on?gold:'#38687d',on?2:1)
     label('枪位 '+(i+1),x+53,v+15,12,on?gold:pale,true)
     equipment(weaponStats[k],x+53,v+41,42)
     label(s.weapons[k],x+53,v+69,13,on?gold:white,true)
     register('setSlot-'+i,x,v,106,84)
   }
   const alert=msg&&s.clock<hintUntil
   label(alert?msg:'点上方枪位，再点下方武器替换或交换',195,y+201,13,alert?gold:mint,true)
   for(let k=1;k<=6;k++){
     const x=31+((k-1)%2)*169,v=y+220+Math.floor((k-1)/2)*55
     const slot=guns.indexOf(k),ok=arsenal.allowed(s,k,chapter*5,standard)
     const sub=!arsenal.unlocked(s,k)?'进入 '+arsenal.source(k)+' 解锁':!ok?'本章挑战禁用':slot>0?'枪位 '+(slot+1):'可装备'
     box(x,v,159,49,10,ok?'#123a4f':'#142d3c',ok&&slot===gunSlot?gold:ok?'#38687d':'#2f4651',1)
     if(ok)equipment(weaponStats[k],x+25,v+24,39)
     else padlock(x+25,v+24)
     label(s.weapons[k],x+48,v+16,13.5,ok?s.colors[k]:'#8ba2af',true,'left')
     label(sub,x+48,v+34,12,ok?white:'#94aab6',false,'left')
     register('setGun-'+k,x,v,159,49)
   }
   label(standard?'标准挑战仅限本章及之前的武器，统一基础属性':'普通航程可跨章使用已解锁武器，保留改装',195,y+403,12,pale)
   btn('resetGuns',32,y+424,326,42,plan.picks[+standard]?'恢复章节推荐':'当前使用章节推荐')
 }
 function routes(y){
   if(gunSlot)return gunPanel(y)
   panel(y,s.routes[chapter*5].chapter.name,()=>btn('chapterSwitch',244,y+14,110,37,chapter?'‹  第一章':'第二章  ›'))
   btn('ordinary',32,y+69,157,42,'普通航程',!standard)
   btn('standard',201,y+69,157,42,'标准挑战',standard)
   const caption=standard?'统一装备与补给，全程计时，不可复活或续战':'使用当前改装和插件，送达后解锁本关挑战'
   label(caption,195,y+132,13,standard?gold:mint,true)
   s.routes.forEach((r,i)=>{
     if(Math.floor(i/5)!==chapter)return
     const unlocked=i<=s.unlocked&&(!standard||shop.cleared(s,i))
     const ms=standard?logs[i]?.bestChallengeMs:s.bests[i]*1000
     const pos=y+151+(i%5)*59,focusRow=unlocked&&!standard&&i===focus
     box(31,pos,328,53,13,focusRow?'#185563':unlocked?'#10394e':'#092639',focusRow?gold:unlocked?'#46869b':'#23465a',focusRow?1.6:1)
     const color=unlocked?white:'#86a5b7'
     if(unlocked){
       ring(60,pos+26,17,'#07283e',focusRow?gold:mint,1.4)
       label(r.chapter.id+'-'+r.number,60,pos+27,13,focusRow?gold:mint,true)
     }else{
       ring(60,pos+23,7,null,'#537389',2.5)
       box(51,pos+23,18,13,3,'#7393a7');line(60,pos+28,60,pos+31,ink,2)
     }
     label(r.name,89,pos+17,15,color,true,'left')
     const hint=unlocked?ms?(standard?'挑战最佳  ':'普通最佳  ')+seconds(ms):standard?'尚无挑战成绩':(r.parAtBoss?'抵塔时限  ':'送达时限  ')+r.par+' 秒':lockedHint(i)
     label(hint,89,pos+37,12,unlocked?pale:'#7699ae',false,'left')
     if(unlocked){
       const q=s.progress(i,false)
       label(standard?'挑战':q.score+'%',305,pos+26,16,focusRow?gold:mint,true,'right')
       line(325,pos+21,331,pos+26,color,2);line(325,pos+31,331,pos+26,color,2)
     }else label(r.chapter.id+'-'+r.number,327,pos+26,14,'#769ab0',true,'right')
     register('route-'+i,31,pos,328,53)
   })
   if(msg&&s.clock<hintUntil)label(msg,195,y+459,13,gold,true)
   else if(!arsenal.canSelect(s))label('进入 2-1 后可自选武器',195,y+459,13,pale,true)
   else btn('loadGuns',32,y+442,326,34,'武器配装  ·  '+(plan.picks[+standard]?'自选':'章节推荐')+'   ›',false,14)
 }
 function records(y){
   panel(y,chapter?'第二章记录':'第一章记录',()=>btn('chapterSwitch',244,y+14,110,37,chapter?'‹  第一章':'第二章  ›'))
   btn('recordTimes',32,y+68,157,41,'航程用时',!tab)
   btn('recordMarks',201,y+68,157,41,'邮戳与首领',!!tab)
   label('关卡',45,y+131,13,pale,true,'left')
   if(tab)return recordMarks(y)
   label('普通最佳',204,y+131,13,mint,true)
   label('挑战最佳',304,y+131,13,gold,true)
   box(31,y+148,328,265,13,'#072c41','#2b5366')
   s.routes.forEach((r,i)=>{
     if(Math.floor(i/5)!==chapter)return
     const h=y+148+(i%5)*53,l=logs[i],q=s.progress(i,false)
     if(i%5)line(44,h,346,h,'#285065')
     label(r.name,45,h+17,14,white,true,'left')
     const summary='送达 '+(l?.clears||0)+' 次  ·  '+q.score+'%'
     label(summary,45,h+37,Math.min(11.5,11.5*111/measure(summary,11.5)),pale,false,'left')
     label(seconds(s.bests[i]*1000),204,h+27,13,s.bests[i]?mint:pale,true)
     label(shop.cleared(s,i)?seconds(l?.bestChallengeMs):'未解锁',304,h+27,13,l?.bestChallengeMs?gold:pale,true)
   })
   label('个人最佳按整关计时，包含首领战',195,y+433,13,white,true)
   label('只有标准挑战成绩可参与排名',195,y+456,12.5,pale)
 }
 function recordMarks(y){
   label('送达',157,y+131,13,pale,true)
   label('限时',238,y+131,13,pale,true)
   label('无伤',324,y+131,13,pale,true)
   box(31,y+148,328,180,13,'#072c41','#2b5366')
   s.routes.forEach((r,i)=>{
     if(Math.floor(i/5)!==chapter)return
     const v=y+166+(i%5)*36,open=i<=s.unlocked,stamps=s.stamps[i]
     if(i%5)line(44,v-18,346,v-18,'#285065')
     label(r.name,45,v,13.5,open?white:'#84a6b9',true,'left')
     if(!open){
       const prev=s.routes[i-1]
       label('通关 '+prev.chapter.id+'-'+prev.number+' 后解锁',238,v,12,pale)
       return
     }
     const goal=(r.parAtBoss?'塔前 ':'')+r.par+' 秒'
     const timerX=238-(measure(goal,12)+20)/2+7
     for(const [x,bit] of [[157,1],[timerX,2],[324,4]]){
       const done=stamps&bit
       ring(x,v,7,done?gold:ink,done?gold:'#65879c',1.2)
       if(done){
         line(x-3.5,v,x-1,v+2.5,ink,1.8)
         line(x-1,v+2.5,x+4,v-3,ink,1.8)
       }
     }
     label(goal,timerX+13,v,12,stamps&2?gold:pale,true,'left')
   })
   label('首领',45,y+350,13,pale,true,'left')
   label('击破次数',222,y+350,13,pale,true)
   label('最快击破',310,y+350,13,pale,true)
   box(31,y+367,328,94,13,'#072c41','#2b5366')
   line(44,y+414,346,y+414,'#285065')
   ;(chapter?[{level:7,name:"卷师傅"},{level:9,name:"万响"}]:[crab,queen]).forEach((boss,j)=>{
     const i=boss.level,r=s.routes[i],met=s.bossMet[i],record=s.bossRecords[i],v=y+391+j*47
     label(r.chapter.id+'-'+r.number,45,v,12,mint,true,'left')
     label(met?boss.fullName||boss.name:'未遇见的首领',73,v,13,met?white:pale,true,'left')
     label(met?record.kills+' 次':'—',222,v,13,met&&record.kills?gold:pale,true)
     label(met&&record.best?record.best.toFixed(1)+' 秒':'—',310,v,13,met&&record.best?mint:pale,true)
   })
 }
 // 面板沿用实战数值，未取整的伤害保留两位小数，实战取整余量在同一目标上累计。
 const val=n=>Number(n.toFixed(2))
 const percent=n=>(n>0?'+':'')+val(n)+'%'
 function value(i,n){
   const p=shop.parts[i],k=weaponStats.indexOf(p.key),factor=1+n*p.step/100
   if(k>=0)return val(weaponDamage({[p.key]:factor},k))+' 点'
   if(p.key==='combo')return val(factor)+' 秒'
   if(p.key==='tank')return val(100*factor)+' 点'
   if(p.key==='reload')return val(reloadTime*factor)+' 秒'
   if(p.key==='speed')return val(swimSpeed(0)*factor/10)+' 米/秒'
   return percent((p.key==='armor'?-1:1)*n*p.step)
 }
 function upgrades(x,y,w,n){
   const d=(w+3)/5
   for(let j=0;j<5;j++)box(x+j*d,y,d-3,5,2.5,n>j?gold:'#031d30')
 }
 function garage(y){
   panel(y,'邮局改装室','可用津贴   '+Math.max(0,available))
   btn('parts',32,y+68,157,41,'装备强化',!tab)
   btn('sockets',201,y+68,157,41,'插件解锁  '+found.filter(Boolean).length+' / '+shop.plugins.length,!!tab)
   const alert=msg&&s.clock<hintUntil
   if(tab){
     label('已装配  '+plan.mods.length+' / 2',34,y+136,15,mint,true,'left')
     for(let j=0;j<2;j++){
       const x=306+j*35
       box(x-14,y+122,28,28,8,'#041e32',plan.mods[j]?gold:'#397486')
       if(plan.mods[j])equipment(plan.mods[j],x,y+136,25)
       else{line(x-5,y+136,x+5,y+136,'#568899',2);line(x,y+131,x,y+141,'#568899',2)}
     }
     const left=89,divider=273,textWidth=divider-left-8,actionX=(divider+359)/2
     shop.plugins.forEach(({name,tip,id,hint},i)=>{
       const p=y+161+i*94,on=plan.mods.includes(id),locked=!found[i]
       box(31,p,328,86,14,on?'#114a50':'#0a2d40',on?mint:'#37647a')
       ring(59,p+43,21,'#082035',on?mint:'#285b70')
       equipment(id,59,p+43,39)
       // 按分句换行，数值、单位和百分号始终留在同一行。
       const comma=tip.indexOf('，')
       const wrap=comma>=0&&measure(tip,13)>textWidth
       const lines=wrap?[tip.slice(0,comma+1),tip.slice(comma+1)]:[tip]
       const titleY=p+43-(22+(lines.length-1)*17+(locked?20:0))/2
       label(name,left,titleY,15.5,on?mint:locked?pale:white,true,'left')
       lines.forEach((v,j)=>label(v,left,titleY+22+j*17,Math.min(13,13*textWidth/measure(v,13)),white,false,'left'))
       line(divider,p+12,divider,p+74,on?'#39867f':'#30566c')
       if(locked){
         label(hint,left,titleY+42+(lines.length-1)*17,Math.min(12,12*textWidth/measure(hint,12)),gold,true,'left')
         ring(actionX,p+29,6,null,'#7ea5b9',2.3)
         box(actionX-9,p+29,18,14,3,'#7ea5b9')
         line(actionX,p+34,actionX,p+38,ink,2)
         label('未解锁',actionX,p+59,12.5,pale,true)
       }else btn('mod-'+i,actionX-34,p+22,68,42,on?'卸下':'装配',!on,14)
     })
     label(alert?msg:'插件从下次普通航程起生效，标准挑战除外',195,y+455,13,alert?gold:pale,true)
     return
   }
   shop.groups.forEach(({name},i)=>{
     const x=31+111*i
     label(name,x+53,y+132,14,i===group?gold:pale,true)
     if(group===i)box(x+15,y+147,76,3,1.5,gold)
     register('group-'+i,x,y+112,106,41)
   })
   const slots=shop.groups[group].slots,h=slots.length>6?42:slots.length>4?55:83
   if(!group&&!arsenal.unlocked(s,slots.indexOf(part)))part=0
   slots.forEach((i,j)=>{
     const {key,name}=shop.parts[i],n=plan.levels[i],on=part===i
     const x=31+169*(j%2),p=y+157+h*Math.floor(j/2)
     if(!group&&!arsenal.unlocked(s,j)){
       box(x,p,159,h-5,10,'#142d3c','#2f4651')
       padlock(x+22,p+18)
       label(name,x+42,p+11,12.5,'#8ba2af',true,'left')
       label('进入 '+arsenal.source(j)+' 解锁',x+42,p+26,11,'#94aab6',false,'left')
       return
     }
     box(x,p,159,h-6,12,on?'#185064':'#092b40',on?gold:'#38687d',on?1.8:1)
     if(h<50){
       equipment(key,x+22,p+18,36)
       label(name,x+42,p+12,12.5,on?gold:white,true,'left')
       label('Lv.'+n,x+150,p+12,11.5,on?gold:mint,true,'right')
       upgrades(x+42,p+23,106,n)
     }else if(h>60){
       equipment(key,x+33,p+32,52)
       label(name,x+63,p+23,14.5,on?gold:white,true,'left')
       label('Lv.'+n,x+63,p+45,13,on?gold:mint,true,'left')
       upgrades(x+12,p+62,135,n)
     }else{
       equipment(key,x+24,p+24,39)
       label(name,x+46,p+16,13.5,on?gold:white,true,'left')
       label('Lv.'+n,x+150,p+16,11.5,on?gold:mint,true,'right')
       upgrades(x+46,p+31,102,n)
     }
     register('part-'+i,x,p,159,h-6)
   })
   const item=shop.parts[part],n=plan.levels[part],price=shop.prices[n]
   const what=['单发伤害','储氧量','耗氧变化','暴伤加成','连击间隔','换弹时间','拾取加成','补氧加成','单发伤害','贯穿伤害','中心伤害','基础游速','防御减伤','单颗伤害','连射伤害','去程伤害'][part]
   label(item.tip,195,y+338,13,white,true)
   box(31,y+355,328,38,10,'#05243a')
   label(what,44,y+374,13,pale,true,'left')
   label(value(part,n)+(price?'   →   '+value(part,n+1):'   满级'),345,y+374,14.5,mint,true,'right')
   btn(n?'down':'',31,y+403,143,41,n?'退回  +'+shop.prices[n-1]:'退回一级',false,14)
   btn(price?'up':'',184,y+403,175,41,price?'强化   −'+price+' 津贴':'已达最高等级',price&&available>=price)
   const hint=available<0?'正在核对津贴，暂用基础装备':alert?msg:'首通 100，再送达 20，限时或无伤各 20，藏品 10'
   label(hint,195,y+462,12,available<0||alert?gold:pale)
 }
 function personal(y){
   panel(y,'个人资料',titles[s.stamps.filter(v=>v&1).length])
   btn('suitStats',32,y+68,157,41,'潜水属性',!tab)
   btn('gunStats',201,y+68,157,41,'武器与配件',!!tab)
   if(!tab){
     const rows=[
       [1,'储氧量',val(loadout.tank*100)+' 点'],[2,'呼吸节氧',val((1-loadout.drain)*100)+'%'],
       [11,'基础游速',val(swimSpeed(0)*loadout.speed/10)+' 米/秒'],[12,'防御减伤',val((1-loadout.armor)*100)+'%'],
       [7,'气泡加成',percent((loadout.bubble-1)*100)]
     ]
     rows.forEach(([i,attr,stat],j)=>{
       const p=y+118+j*46
       box(31,p,328,42,10,'#092c41','#285268')
       equipment(shop.parts[i].key,54,p+21,36)
       label(shop.parts[i].name,78,p+15,13.5,white,true,'left')
       label('Lv.'+plan.levels[i],78,p+31,11,mint,true,'left')
       upgrades(112,p+28,59,plan.levels[i])
       label(attr,246,p+21,12.5,pale,false,'right')
       label(stat,349,p+21,13.5,gold,true,'right')
     })
     label('已装配插件',32,y+368,13.5,pale,true,'left')
     for(let i=0;i<2;i++){
       const x=111+i*126,p=shop.plugins.find(m=>m.id===loadout.mods[i])
       box(x,y+350,120,36,11,'#08263a','#286174')
       if(p)equipment(p.id,x+18,y+368,28)
       label(p?p.name:'空槽',x+(p?74:60),y+368,13,p?mint:pale,true)
     }
   }else{
     label('武器等级',40,y+128,12,pale,true,'left')
     label('单发伤害',236,y+128,12,pale,true)
     label('第三击暴击',317,y+128,12,pale,true)
     shop.groups[0].slots.forEach((i,k)=>{
       const v=y+152+k*23
       box(31,v-10.5,328,21,6,'#092c41','#285268')
       if(!arsenal.unlocked(s,k)){
         padlock(55,v);label(s.weapons[k],76,v,12.5,'#8ba2af',true,'left')
         label('进入 '+arsenal.source(k)+' 解锁',345,v,12,'#94aab6',false,'right');return
       }
       equipment(shop.parts[i].key,55,v,25)
       label(s.weapons[k],76,v,12.5,white,true,'left')
       label('Lv.'+plan.levels[i],166,v,11.5,mint,true)
       label(val(weaponDamage(loadout,k)),236,v,13,mint,true)
       label(val(weaponDamage(loadout,k,true)),317,v,13,gold,true)
     })
     shop.groups[2].slots.forEach((i,j)=>{
       const x=31+j%2*168,v=y+324+45*Math.floor(j/2),p=shop.parts[i]
       box(x,v-19,160,40,9,'#0c374a')
       equipment(p.key,x+20,v,32)
       label(p.name+'  Lv.'+plan.levels[i],x+40,v-7,12,white,true,'left')
       const f=loadout[p.key]
       const stat=['暴伤加成 '+percent((f-1)*100),'连击 '+val(f)+' 秒','换弹 '+val(reloadTime*f)+' 秒','拾取范围 '+percent((f-1)*100)][j]
       label(stat,x+40,v+10,12,mint,true,'left')
     })
   }
   label(available<0?'正在核对津贴，暂用基础装备':tab?'分别按爆心、单颗弹丸、未蓄力和环刃去程计算':'普通航程属性，标准挑战使用统一装备',195,y+406,12,pale)
   btn('garage',33,y+427,323,43,'前往改装室',true)
 }
 function backdrop(H,top,bottom,shade){
   const end=H-bottom
   sea(H,top,end,false,true)
   if(shade<1){
     c.save()
     c.globalAlpha=1-shade
     title(top,end-top,false)
     home(top,end)
     c.restore()
   }
   c.fillStyle='rgba(0,18,38,'+.78*shade+')';c.fillRect(0,0,390,H)
 }
 function drawBoard(y){
   if(page==='garage')garage(y)
   else if(page==='routes')routes(y)
   else records(y)
 }
 function draw(H,top,bottom){
   const end=H-bottom,log=page==='login'
   sea(H,top,end,log)
   if(log){signin(top,end);return}
   if(page==='home'){home(top,end);return}
   c.fillStyle='rgba(2,18,36,.74)';c.fillRect(0,0,390,H)
   const y=top+(end-top-544)/2
   if(page==='profile')personal(y)
 }
 return {draw,drawBoard,backdrop,boardPage,fromGame:()=>fromGame,act,open,back,refresh,start,active:()=>!!page,page:()=>page,
   cancel:()=>{if(submitting&&!a.busy)identity.cancel()}}
}
