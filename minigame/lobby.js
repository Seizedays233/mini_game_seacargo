'use strict'
const {chapterOf,startOf,labels:chapterTitles}=require('./chapters')
const shop=require('./workshop')
const arsenal=require('./arsenal')
const catalog=require('./rogue-catalog')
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
 let chapter=0,chapterMenu=false,routeScroll=0
 const routeStep=52,rowHeight=48,routeHeight=routeStep*4+rowHeight+2
 const chapterLength=i=>startOf(i+1)-startOf(i)
 const scrollMax=()=>Math.max(0,(chapterLength(chapter)-1)*routeStep+rowHeight+2-routeHeight)
 function chooseChapter(i){
   chapter=i;chapterMenu=false;msg=''
   // 当前关居中，最后一关靠底。查看其他章节时从首关开始。
   const target=chapterOf(focus)===i?(focus-startOf(i)-2)*routeStep:0
   routeScroll=Math.min(scrollMax(),Math.max(0,target))
 }
 function scrollBy(dy){
   if(page!=='routes'||chapterMenu||gunSlot||!Number.isFinite(dy)||!scrollMax())return false
   routeScroll=Math.min(scrollMax(),Math.max(0,routeScroll+dy))
   return true
 }
 // 未进入配装时 gunSlot 为 0，打开后为 -1（未选），选定要换下的副枪后为 1~3。
 // 从下排开始点时只标记候选，不默认覆盖第一个枪位。
 let gunSlot=0,incomingGun=0,gunDetail=0,gunHistory=[],gunChange=null,linkMain=-1,newLoadout=false
 let loadoutSeen=false,routeAt=0,upgradeFlash=null
 let started=false,tab=0,part=0,group=0,standard=false,fromGame=false,plan,logs,available,loadout,found,focus,loginRect,token=0
 const notice=text=>{msg=text;hintUntil=s.clock+3.1}
 function refresh(){
   logs=shop.stats(s);plan=shop.read(s)
   if(!arsenal.canSelect(s))gunSlot=gunDetail=0
   started=!!(s.unlocked||shop.cleared(s,0)||+a.load('started'))
   available=shop.total(s,logs)-shop.cost(plan.levels)
   loadout=available<0?shop.gear():shop.gear(plan)
   found=shop.plugins.map((_,i)=>shop.unlocked(s,i))
   focus=fromGame?s.level:currentLevel()
 }
 function open(name,game=false){
   page=name;msg='';fromGame=game;tab=0;upgradeFlash=null
   gunSlot=0;incomingGun=0;gunDetail=0;gunHistory=[];gunChange=null;linkMain=-1;newLoadout=false
   chapterMenu=false
   s.harborMusic(page==='login'?null:!!page&&!fromGame)
   if(name==='login'){
     agree=false;submitting=false;token++;identity.clear()
   }else if(name){
     refresh()
     if(name==='routes'||name==='times')chooseChapter(chapterOf(focus))
     if(name==='routes'){
       standard=game&&s.challenge
       routeAt=s.clock
       loadoutSeen=!!(a.user&&+a.get('loadoutSeen-'+a.user))
     }
   }
 }
 const panels={garage:0,times:3,routes:4}
 const boardPage=()=>panels[page]!=null?page:''
 // 签收奖励和查看配装是两件事。选「稍后再说」不会清除选关页的提示。
 function openLoadout(){
   if(!arsenal.canSelect(s))return notice('通关第一章后解锁')
   gunSlot=-1;incomingGun=0;gunHistory=[];gunChange=null;msg=''
   if(!loadoutSeen&&a.user&&!s.previewRun)a.put('loadoutSeen-'+a.user,1)
   loadoutSeen=true
 }
 // 新武器解锁后直接打开第二章的普通配装，仍按正式邮路保存、检查已有进度。
 function equipNew(game){
   open('routes',game)
   chooseChapter(1);standard=false;newLoadout=true
   openLoadout()
 }
 function back(){
   if(!page)return
   if(gunDetail){gunDetail=0;return}
   if(chapterMenu){chapterMenu=false;return}
   if(linkMain>=0){linkMain=-1;msg='';return}
   if(gunSlot){
     if(pickingGun())return cancelGuns()
     if(newLoadout&&fromGame)return ui.lift(()=>open(''))
     gunSlot=0;newLoadout=false;msg='';return
   }
   if(page==='login'){identity.cancel();return}
   if(page==='home')return
   ui.lift(()=>{if(fromGame)page='';else open('home')})
 }
 const consent=avatar=>privacyDate+(avatar?'-avatar':'-default')
 // 普通首登复用开航入口，好友求救和藏品分享优先。
 function arrive(){
   const first=env.lobby&&!s.previewRun&&!ui.hasLaunchTarget?.()&&!+a.load('started')
   if(first&&go(0,false))return
   open('home')
 }
 async function start(){
   // 发布页的全存档使用一次性浏览器模拟账号，完全不接触微信登录和授权。
   if(env.fullTrial&&a.demo&&!env.wx&&await a.login()){arrive();return true}
   const user=a.get('auto'),saved=a.get('consent')
   if(!user||![consent(true),consent(false)].includes(saved))return false
   const avatar=saved===consent(true)
   if(await identity.restore(avatar)&&await a.start()){
     arrive();return true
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
     arrive()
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
   started=true;open('');return true
 }
 function act(id){
   if(gunDetail){
     const n=s.weapons.length-1
     if(id==='closeGunInfo'||id==='harborBack')gunDetail=0
     else if(id==='nextGunInfo')gunDetail=gunDetail%n+1
     else if(id==='prevGunInfo')gunDetail=(gunDetail+n-2)%n+1
     else if(id.startsWith('gunInfo-')){
       const k=Number(id.slice(8))
       if(Number.isInteger(k)&&k>=1&&k<=n)gunDetail=k
     }
     return
   }
   if(chapterMenu){
     if(id==='chapterCancel'||id==='chapterDismiss'||id==='harborBack')chapterMenu=false
     if(id.startsWith('chapter-')){
       const n=Number(id.slice(8))
       if(Number.isInteger(n)&&n>=0&&n<chapterTitles.length)chooseChapter(n)
     }
     return
   }
   if(id==='chapterSwitch'&&(page==='routes'||page==='times')&&!gunSlot){chapterMenu=true;msg='';return}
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
     if(id==='loadGuns')return openLoadout()
     if(newLoadout&&id==='armedGo'&&!pickingGun()){
       if(fromGame)return ui.lift(()=>{open('');ui.nextChapter()},true)
       if(ui.confirmRoute?.(5,go))return
       return ui.lift(()=>go(5,false),true)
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
     const slots=shop.groups[0].slots
     if(id==='weaponLinks'){linkMain=slots.indexOf(part);msg='';return}
     if(linkMain>=0){
       if(id==='linkPrev'||id==='linkNext')linkMain=(linkMain+slots.length+(id==='linkPrev'?-1:1))%slots.length
       if(id==='linkSwap')linkMain=catalog.links(linkMain)[0].partner
       if(id.startsWith('linkGun-')){
         const k=+id.slice(8)
         if(arsenal.unlocked(s,k)){part=slots[k];linkMain=-1}
       }
       return
     }
     if(id.startsWith('group-')){group=+id.slice(6);part=shop.groups[group].slots[0];msg=''}
     if(id==='parts'||id==='sockets'){tab=Number(id==='sockets');msg=''}
     if(id.startsWith('part-')){part=+id.slice(5);msg=''}
     if(id==='up'||id==='down'||id.startsWith('mod-')){
       const mod=id.startsWith('mod-')
       const error=shop.change(s,mod?'mod':id,mod?+id.slice(4):part)
       refresh();notice(error||'')
       upgradeFlash=!error&&id==='up'?{at:s.clock,part}:null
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
 const titles=['见习邮差','投递员','远洋邮差','窄峡信使','深潜信使','青屿港之星','海沟访客','热泉信使','深井行者','盐湖巡游者','深海投递员',
   '白瓷信使','水巷快手','货场熟客','末班守约人','暗渠领航员','窑火信使','茶街座上客','青花护送员']
 const rankTitle=n=>titles[Math.min(n,titles.length-1)]
 function home(top,end){
   const head=top+30
   box(14,head-21,144,42,21,'rgba(2,30,58,.86)','#72d8f2',1.3)
   portrait(head)
   const rank=s.stamps.filter(v=>v&1).length
   label(rankTitle(rank),64,head-7,13,white,true,'left')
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
     if(chapterOf(i)!==chapterOf(level))return
     const col=shop.cleared(s,i)?mint:i===level?gold:'#35576c'
     box(132+(level>=10?9:14)*(s.routes[i].number-1),y-62,level>=10?7:11,5,2.5,col)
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
   ;['改装室','藏品柜','靶场','图鉴','航程记录'].forEach((text,i)=>{
     const x=51+i*72
     if(i)line(x-36,yy-15,x-36,yy+32,'#27526c',1)
     if(i===2){
       const y=yy-5
       ring(x,y,18,ink,'#032031',4)
       for(const [r,col] of [[17,'#f9fff8'],[13,'#f76546'],[9,'#fff8d8'],[5,'#e74935']])ring(x,y,r,col)
       line(x,y,x+17,y-17,ink,5);line(x,y,x+17,y-17,gold,2.5)
       for(const j of [0,4]){
         line(x+11+j,y-11-j,x+11+j,y-16-j,mint,3)
         line(x+11+j,y-11-j,x+16+j,y-11-j,mint,3)
       }
     }else ui.icon(i<2?i:i-1,x,yy-5)
     label(text,x,yy+27,13,i===2?gold:white,true)
     register(['garage','cabinet','chamber','library','times'][i],x-35,yy-31,70,78)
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
   if(linkMain>=0)btn('harborBack',33,y+481,323,45,'返回武器强化',true)
   else if(gunSlot&&pickingGun())btn('cancelGuns',33,y+481,323,45,'取消更换')
   else if(newLoadout){
     btn('harborBack',32,y+481,119,45,fromGame?'返回结算':'返回选关',false,14)
     btn('armedGo',161,y+481,197,45,'带这套去 2-1  ›',true,16)
   }else if(gunSlot)btn('harborBack',33,y+481,323,45,'完成配装，返回选关  ›',true)
   else if(fromGame){
     btn('harborHome',33,y+481,153,45,'返回主界面')
     btn('harborBack',203,y+481,153,45,'返回',true)
   }else btn('harborBack',33,y+481,323,45,'返回主界面')
 }
 const btn=ui.plateButton
 const selectedGuns=()=>arsenal.loadout(s,startOf(chapter),standard,plan.picks[+standard])
 const pickingGun=()=>gunSlot>0||incomingGun>0
 function cancelGuns(){
   gunSlot=-1;incomingGun=0;msg=''
 }
 function applyGuns(picks,text,slot=0,undo=false){
   const before=plan.picks[+standard],guns=selectedGuns()
   const error=shop.select(s,startOf(chapter),standard,picks)
   if(error)return notice(error)
   if(undo)gunHistory.pop()
   else{
     gunHistory.push(before)
     if(gunHistory.length>20)gunHistory.shift()
   }
   refresh();cancelGuns()
   gunChange={at:s.clock,slot,text,before:guns}
 }
 function equip(id){
   if(id==='cancelGuns')return cancelGuns()
   if(id==='resetGuns'&&plan.picks[+standard])return applyGuns(null,'已恢复章节推荐')
   if(id==='undoGuns'&&gunHistory.length)return applyGuns(gunHistory[gunHistory.length-1],'已撤销上次调整',0,true)
   const guns=selectedGuns()
   let slot=gunSlot,gun=incomingGun
   if(id==='gunInfo'){
     gunDetail=gun||guns[slot]||guns[gunChange?.slot||1]
     return
   }
   if(id.startsWith('setSlot-')){
     const i=Number(id.slice(8))
     if(!Number.isInteger(i)||i<1||i>3)return
     msg=''
     if(slot===i)return cancelGuns()
     if(slot>0){
       // 另两张卡会显示“交换位置”，允许调整换枪快捷键的顺序。
       ;[guns[slot],guns[i]]=[guns[i],guns[slot]]
       return applyGuns(guns.slice(1),'已交换 '+(slot+1)+' 号和 '+(i+1)+' 号枪位',slot)
     }
     if(!gun){gunSlot=i;return}
     slot=i
   }else if(id.startsWith('setGun-')){
     const k=Number(id.slice(7))
     if(!Number.isInteger(k)||k<1||k>=s.weapons.length||guns.includes(k))return
     if(!arsenal.unlocked(s,k))return notice(arsenal.lockHint(k))
     if(!arsenal.allowed(s,k,startOf(chapter),standard))return notice('本章挑战不能携带后续章节的武器')
     msg=''
     if(gun===k)return cancelGuns()
     if(slot<1){incomingGun=k;return}
     gun=k
   }else return
   const old=guns[slot]
   guns[slot]=gun
   applyGuns(guns.slice(1),s.weapons[old]+'  →  '+s.weapons[gun],slot)
 }
 function padlock(x,y){
   ring(x,y-5,5,null,'#829ba7',2)
   box(x-8,y-5,16,13,3,'#829ba7');line(x,y,x,y+3,ink,2)
 }
 const gunUse=['起步配备','快速连射','直线贯穿','范围爆破','近身散射','停火蓄力','往返切割']
 function gunPanel(y){
   if(gunDetail){
     // 查看说明时只注册翻阅与返回，保留此前点选的枪位，不触发换装。
     ui.board(y,panels.routes,'武器配装','点图标查看副枪')
     const step=330/(s.weapons.length-1)
     for(let k=1;k<s.weapons.length;k++){
       const x=30+(k-1)*step,active=k===gunDetail
       box(x+3,y+76,step-6,49,12,active?'#17566b':'#092438',active?s.colors[k]:'#346077',active?2:1)
       equipment(weaponStats[k],x+step/2,y+100,42)
       register('gunInfo-'+k,x,y+73,step,55)
     }
     ui.gunInfo(y+120,gunDetail,standard)
     return
   }
   const guns=selectedGuns(),picking=pickingGun(),level=startOf(chapter)
   const bench=arsenal.weapons.map((_,k)=>k).filter(k=>!guns.includes(k))
   const canSwap=bench.some(k=>arsenal.allowed(s,k,level,standard))
   const selected=incomingGun||guns[gunSlot]
   const age=gunChange?s.clock-gunChange.at:Infinity
   const alert=msg&&s.clock<hintUntil,changed=!picking&&age<2.4
   panel(y,'武器配装','第'+(chapter+1)+'章  ·  '+(standard?'标准挑战':'普通航程'))
   equipment(weaponStats[0],50,y+78,33)
   label('开局携带铆钉枪和三把副枪',74,y+78,13,gold,true,'left')
   btn('gunInfo',252,y+61,106,33,'武器说明  ›',false,14)
   function heading(v,title,hint,focus){
     const color=focus?gold:mint
     box(32,v-7,4,14,2,color)
     label(title,43,v,15,white,true,'left')
     label(hint,356,v,13,focus?gold:pale,true,'right')
   }
   function card(k,i,top){
     const x=32+112*i,v=y+(top?126:277),center=x+51,slot=i+1
     const ok=arsenal.allowed(s,k,level,standard)
     const active=k===selected,ready=ok&&(top?incomingGun>0:gunSlot>0)
     const added=top&&changed&&k!==gunChange.before[slot]
     const rim=active?gold:ready||added?mint:!ok?'#304f63':top?'#4aa99f':'#366077'
     const fill=active?'#614328':top?'#10505e':'#0b3047'
     box(x,v+2,102,112,13,'#041b2b')
     box(x,v,102,112,13,ok?gradient?.(v,112,fill,active?'#322f2e':'#092438')||fill:'#102939',rim,active||added?2:1.2)
     if(top){
       box(x+5,v+5,19,19,7,active?gold:'#082a3a')
       label(slot+1,x+14.5,v+15,12,active?ink:mint,true)
       if(added){
         ring(x+88,v+14,8,mint)
         line(x+84,v+14,x+87,v+17,ink,2)
         line(x+87,v+17,x+92,v+11,ink,2)
       }
     }
     if(ok){
       const pop=added&&age<.36?Math.sin(age/.36*Math.PI):0
       equipment(weaponStats[k],center,v+26-2*pop,51+7*pop)
     }else padlock(center,v+26)
     label(s.weapons[k],center,v+53,13.5,ok?white:'#8097a4',true)
     label(ok?gunUse[k]:'本章挑战禁用',center,v+72,12,ok?s.colors[k]:'#8fa6b5',true)
     const swap=top&&gunSlot>0&&!active
     const hint=!ok?'不可用':active?'已选 · 取消':ready?top?'换下':'换上':swap?'交换位置':
       top?canSwap?'更换':'调换位置':'选用'
     const bg=active?gold:ready?mint:swap?'#213e52':top?'#175869':ok?'#163c54':'#182f40'
     box(x+9,v+83,84,23,7,bg)
     label(hint,center,v+95,12.5,!ok?'#778f9c':active||ready?ink:top&&!swap?mint:pale,true)
     register(top?'setSlot-'+slot:'setGun-'+k,x,v,102,112)
   }
   const picked=gunSlot>0
   const hint=incomingGun?'点一把要换下的副枪':picked?(canSwap?'已选 '+s.weapons[selected]:'点另一把交换位置'):
     changed?'已保存  ·  下次出发生效':canSwap?'点一把要换下的副枪':'可调整枪位顺序'
   heading(y+108,'已选副枪',hint,incomingGun||changed||!canSwap&&picked)
   const sub=picked&&canSwap?'点一把换上，替换'+s.weapons[selected]:incomingGun?'已选 '+s.weapons[selected]:
     changed?gunChange.text:!canSwap?'本章挑战仅可用第一章武器':'点一把要换上的武器'
   heading(y+258,'备选武器',sub,picked&&canSwap||changed)
   guns.slice(1).forEach((k,i)=>card(k,i,true))
   bench.forEach((k,i)=>card(k,i,false))
   // 只为本次操作的武器展示联动，避免把尚未解锁的组合误认为开局就能触发。
   const focus=selected||guns[gunChange?.slot||1]
   const partners=catalog.links(focus).map(o=>o.partnerName).join('、')
   const links=s.weapons[focus]+'搭档 · '+partners+'　双方改装 Lv.'+catalog.linkLevel
   const caption=standard?'挑战统一使用基础属性，不触发武器联动':
     selected||changed?links:'上下各点一把即可替换，换好自动保存'
   label(alert?msg:caption,195,y+409,12.5,alert?gold:standard?pale:mint,true)
   if(picking){
     const hint=standard?'再次点已选武器可取消':
       '局内这把枪 '+catalog.mainStars+' 星、搭档 '+catalog.partnerStars+' 星后，有机会抽到联动'
     label(hint,195,y+447,13,pale,true)
     return
   }
   const custom=!!plan.picks[+standard],undo=!!gunHistory.length
   btn(custom?'resetGuns':null,32,y+430,158,40,custom?'恢复章节推荐':'已用章节推荐',false,14)
   btn(undo?'undoGuns':null,200,y+430,158,40,'撤销上一步',false,14)
 }
 function loadoutButton(y){
   const locked=!arsenal.canSelect(s),fresh=!locked&&!loadoutSeen
   const edge=locked?'#345469':fresh?gold:'#59dcca'
   box(32,y+2,326,56,13,'#031a2c')
   box(32,y,326,56,13,locked?'#0b293c':gradient(y,56,fresh?'#275569':'#185567','#103849'),edge,fresh?1.8:1.2)
   register('loadGuns',32,y,326,56)
   if(locked){
     padlock(56,y+28)
     label('武器配装',78,y+28,16,'#99b7c7',true,'left')
     label('通关第一章后解锁',337,y+28,13,'#a2bfd1',true,'right')
     return
   }
   const elapsed=s.clock-routeAt,guns=selectedGuns()
   label('武器配装',46,y+18,15.5,white,true,'left')
   if(fresh)ui.newStamp?.(80,y+39,elapsed-.28,.78)
   else label(plan.picks[+standard]?'自选':'章节推荐',47,y+39,12.5,mint,true,'left')
   for(let slot=1;slot<=3;slot++){
     const x=138+(slot-1)*43
     ring(x,y+28,19,'#092b40','#40798b',1)
     equipment(weaponStats[guns[slot]],x,y+28,36)
   }
   box(253,y+9,96,38,10,fresh?gold:mint)
   label('更换武器',295,y+28,14,ink,true)
   const arrow=331+(fresh?2*Math.sin(elapsed*5):0)
   line(arrow,y+23,arrow+5,y+28,ink,2)
   line(arrow+5,y+28,arrow,y+33,ink,2)
 }
 function chapterButton(y){
   btn('chapterSwitch',244,y+14,110,37,'选择章节',false,14)
   line(335,y+31,339,y+35,mint,1.8);line(339,y+35,343,y+31,mint,1.8)
 }
 function chapterPicker(y){
   ui.board(y,panels[page],page==='routes'?'选择关卡':'航程记录')
   box(17,y+5,356,534,19,'rgba(1,17,29,.65)')
   const count=chapterTitles.length,step=Math.min(74,Math.floor(362/count))
   const h=count*step+118,top=y+(544-h)/2
   box(30,top+4,330,h,18,'#021324')
   box(30,top,330,h,18,gradient(top,h,'#1b5065','#092b41'),'#6eb7c0',1.5)
   label('选择章节',195,top+29,20,white,true)
   for(let i=0;i<count;i++){
     const first=startOf(i),v=top+57+step*(i+.5)-4,active=chapter===i
     const unlocked=first<=s.unlocked,color=active?gold:unlocked?mint:'#93b4c5'
     box(43,v-step/2+4,304,step-8,12,active?'#185565':unlocked?'#0e394d':'#0b293a',active?gold:'#326074',active?1.7:1)
     label(chapterTitles[i],58,v,14,color,true,'left')
     line(112,v-11,112,v+11,'#508091',1)
     label(s.routes[first].chapter.name,126,v,16,unlocked?white:pale,true,'left')
     if(active)label('当前',331,v,13,gold,true,'right')
     else if(!unlocked)padlock(319,v)
     else{
       line(317,v-5,322,v,color,2);line(317,v+5,322,v,color,2)
     }
     register('chapter-'+i,43,v-step/2+4,304,step-8)
   }
   btn('chapterCancel',43,top+h-55,304,42,'取消')
   register('chapterDismiss',0,y,390,544)
 }
 function routes(y){
   if(gunSlot)return gunPanel(y)
   panel(y,s.routes[startOf(chapter)].chapter.name,()=>chapterButton(y))
   btn('ordinary',32,y+69,157,42,'普通航程',!standard)
   btn('standard',201,y+69,157,42,'标准挑战',standard)
   const caption=standard?'统一装备与补给，不能复活或续战':'使用当前改装和插件，送达后解锁本关挑战'
   const alert=msg&&s.clock<hintUntil
   label(alert?msg:caption,195,y+130,13,alert||standard?gold:mint,true)
   const top=y+145,end=top+routeHeight,start=startOf(chapter),max=scrollMax()
   c.save();c.beginPath();c.rect(30,top,320,routeHeight);c.clip()
   for(let i=start;i<start+chapterLength(chapter);i++){
     const pos=top+1+(i-start)*routeStep-routeScroll
     const from=Math.max(pos,top),to=Math.min(pos+rowHeight,end)
     if(from>=to)continue
     const r=s.routes[i],cleared=shop.cleared(s,i),unlocked=i<=s.unlocked&&(!standard||cleared)
     const current=unlocked&&!standard&&i===focus,accent=current?gold:mint
     const number=r.chapter.id+'-'+r.number
     box(32,pos,316,rowHeight,12,current?'#185563':unlocked?'#10394e':'#092639',current?gold:unlocked?'#46869b':'#23465a',current?1.7:1)
     const mid=pos+rowHeight/2
     label(r.name,83,mid-9,15,unlocked?white:'#88a9ba',true,'left')
     if(unlocked){
       ring(57,mid,17,'#07283e',accent,1.4)
       label(number,57,mid+1,13,accent,true)
       const ms=standard?logs[i]?.bestChallengeMs:s.bests[i]*1000
       const score=s.progress(i,false).score,paid=shop.stagePay(s,i)
       label(ms?'最佳  '+seconds(ms):'暂无记录',83,mid+10,12,pale,false,'left')
       label('累计 '+score+'%',318,mid-9,14,accent,true,'right')
       label('津贴 '+paid+'/200',318,mid+10,12,paid?gold:pale,false,'right')
       line(330,mid-5,336,mid,white,2);line(330,mid+5,336,mid,white,2)
     }else{
       padlock(57,mid)
       label(lockedHint(i),83,mid+10,12,'#80a5b7',false,'left')
       label(number,327,mid,14,'#769ab0',true,'right')
     }
     // 只注册裁剪后实际可见的区域，列表滑动不能遮挡下方配装按钮。
     register('route-'+i,32,from,316,to-from)
   }
   // 仅在仍可滑动的边缘淡出半行，首尾完整的关卡保留原色。
   const shade='rgba(9,42,61,.98)',clear='rgba(9,42,61,0)'
   if(routeScroll%routeStep>1&&routeScroll%routeStep<rowHeight+1)
     box(30,top,320,14,0,gradient(top,14,shade,clear))
   if((max-routeScroll)%routeStep>1&&(max-routeScroll)%routeStep<rowHeight+1)
     box(30,end-14,320,14,0,gradient(end-14,14,clear,shade))
   c.restore()
   if(max){
     const h=routeHeight*routeHeight/(routeHeight+max)
     box(353,top,5,routeHeight,2.5,'#041e30')
     box(353,top+(routeHeight-h)*routeScroll/max,5,h,2.5,'#71c8ce')
     register('routeScroll',30,top,330,routeHeight)
   }
   loadoutButton(y+414)
 }
 function records(y){
   panel(y,chapterTitles[chapter]+'记录',()=>chapterButton(y))
   btn('recordTimes',32,y+68,157,41,'航程用时',!tab)
   btn('recordMarks',201,y+68,157,41,'邮戳与首领',!!tab)
   label('关卡',45,y+131,13,pale,true,'left')
   if(tab)return recordMarks(y)
   label('普通最佳',204,y+131,13,mint,true)
   label('挑战最佳',304,y+131,13,gold,true)
   box(31,y+148,328,265,13,'#072c41','#2b5366')
   s.routes.forEach((r,i)=>{
     if(chapterOf(i)!==chapter)return
     if(chapter===2){
       const h=y+148+(r.number-1)*33
       if(r.number>1)line(44,h,346,h,'#285065')
       label(r.name,45,h+17,13.5,white,true,'left')
       label(seconds(s.bests[i]*1000),204,h+17,13,s.bests[i]?mint:pale,true)
       label(shop.cleared(s,i)?seconds(logs[i]?.bestChallengeMs):'未解锁',304,h+17,13,pale,true)
       return
     }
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
   label('速通',238,y+131,13,pale,true)
   label('无伤',324,y+131,13,pale,true)
   box(31,y+148,328,180,13,'#072c41','#2b5366')
   s.routes.forEach((r,i)=>{
     if(chapterOf(i)!==chapter)return
     const v=chapter===2?y+159+(r.number-1)*22.5:y+166+(i%5)*36,open=i<=s.unlocked,stamps=s.stamps[i]
     if(r.number>1)line(44,v-(chapter===2?11:18),346,v-(chapter===2?11:18),'#285065')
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
   ;(chapter===2?[{level:13,name:'甲有余'},{level:17,name:'盖婶'}]:chapter?[{level:7,name:"卷师傅"},{level:9,name:"万响"}]:[crab,queen]).forEach((boss,j)=>{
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
   if(p.key==='speed')return val(swimSpeed(0)*factor/10)+' 米/秒'
   return percent((p.key==='armor'?-1:1)*n*p.step)
 }
 function upgrades(x,y,w,n){
   const d=(w+3)/5
   for(let j=0;j<5;j++)box(x+j*d,y,d-3,5,2.5,n>j?gold:'#031d30')
 }
 function lightUpgrade(x,y,h,n,t){
   const v=t/.65,k=1-(1-v)**3
   const w=h>60?135:h<50?106:102,step=(w+3)/5
   const u=x+(h>60?12:h<50?42:46)+step*(n-1)
   const mid=y+(h>60?64.5:h<50?25.5:33.5)
   c.save()
   c.globalAlpha=Math.min(1,3*(1-v))
   box(x,y,159,h-6,12,'rgba(255,216,95,.11)',gold,2.2)
   box(u,mid-3.5,step-3,7,3.5,'#fff6bc',gold,1)
   for(let j=0;j<5;j++){
     const a=Math.PI*(1.13+.18*j)
     const px=u+(step-3)/2+Math.cos(a)*(6+20*k)
     const py=mid+Math.sin(a)*(5+(j%2?10:17)*k)
     const r=3.4*(1-v)+1
     line(px-r,py,px+r,py,j%2?white:gold,1.6)
     line(px,py-r*1.3,px,py+r*1.3,j%2?white:gold,1.6)
   }
   c.restore()
 }
 // 改装只解锁进阶候选，开局后的携带与星级由抽卡逻辑判定。
 function linkLevels(){
   return shop.groups[0].slots.map(i=>available<0?0:plan.levels[i])
 }
 function weaponLinks(y){
   const id=linkMain,levels=linkLevels(),entries=catalog.links(id)
   const {linkLevel,mainStars,partnerStars,unlocked}=catalog
   const known=k=>arsenal.unlocked(s,k),gap=k=>linkLevel-levels[k]
   const count=entries.filter(e=>unlocked(levels,id,e.partner)).length
   panel(y,'武器联动','改装解锁  '+count+' / '+entries.length)
   btn('linkPrev',31,y+66,42,54,'‹',false,27)
   btn('linkNext',317,y+66,42,54,'›',false,27)
   box(81,y+66,228,54,11,'#124358','#448092',1.2)
   if(known(id))equipment(weaponStats[id],106,y+93,42)
   else padlock(106,y+93)
   label('主枪  ·  '+s.weapons[id],132,y+82,14,known(id)?gold:pale,true,'left')
   const main=!known(id)?arsenal.lockHint(id):'Lv.'+levels[id]+(gap(id)>0?'   还差 '+gap(id)+' 级':'   已达标')
   label(main,132,y+103,12.5,gap(id)>0?pale:mint,true,'left')
   if(known(id)){
     label('强化 ›',298,y+93,12,mint,true,'right')
     register('linkGun-'+id,81,y+66,228,54)
   }
   label(available<0?'正在核对津贴，暂用基础装备':'两把武器都强化至 Lv.'+linkLevel+'，普通航程同时携带',195,y+138,13,available<0?gold:white,true)
   label('搭档达到 '+partnerStars+' 星，主枪升 '+mainStars+' 或 9 星时有机会抽到',195,y+158,13,pale)
   function describe(v,{lead,detail}){
     label(lead,48,v,Math.min(15,15*294/measure(lead,15)),white,true,'left')
     label(detail,48,v+24,Math.min(13.5,13.5*294/measure(detail,13.5)),pale,false,'left')
   }
   const solo=entries.length===1
   entries.forEach((entry,j)=>{
     const {partner:k,name}=entry,v=y+174+j*136,ready=unlocked(levels,id,k)
     const tint=known(k)?s.colors[k]:'#8ba2af'
     box(31,v,328,solo?262:126,14,ready?'#0c414d':'#0b3147',ready?'#48bcae':'#38687d',1.2)
     ring(62,v+31,21,'#042239',tint,1.2)
     if(known(k))equipment(weaponStats[k],62,v+31,36)
     else padlock(62,v+31)
     label(name,94,v+19,16,gold,true,'left')
     label('搭档 · '+s.weapons[k]+(known(k)?'   Lv.'+levels[k]:''),94,v+42,13,tint,true,'left')
     const state=!known(k)?arsenal.lockHint(k):(ready?'已解锁':gap(k)>0?'还差 '+gap(k)+' 级':'搭档达标')+'  ›'
     box(247,v+14,101,34,10,ready?'#135a5c':'#072538')
     label(state,297.5,v+31,12.5,ready?mint:known(k)?gold:pale,true)
     line(46,v+61,344,v+61,ready?'#32837d':'#285268')
     describe(v+82,entry)
     if(known(k))register('linkGun-'+k,31,v,328,126)
     // 只有一位搭档时，直接对照反向进阶。交互只切换预览的主枪。
     if(solo){
       const reverse=catalog.links(k).find(o=>o.partner===id)
       box(39,v+126,312,128,10,'#062538')
       label('以'+s.weapons[k]+'为主枪',48,v+152,14,mint,true,'left')
       label('切换主枪  ›',337,v+152,13,mint,true,'right')
       line(48,v+174,342,v+174,'#285268')
       describe(v+197,reverse)
       register('linkSwap',39,v+126,312,128)
     }
   })
   label('联动只强化主枪，搭档无需开火',195,y+458,13,pale)
 }
 function garage(y){
   if(linkMain>=0)return weaponLinks(y)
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
       label(arsenal.lockHint(j),x+42,p+26,11,'#94aab6',false,'left')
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
     if(on&&upgradeFlash?.part===i&&s.clock-upgradeFlash.at<.65)
       lightUpgrade(x,p,h,n,s.clock-upgradeFlash.at)
     register('part-'+i,x,p,159,h-6)
   })
   if(!group){
     const levels=linkLevels(),id=slots.indexOf(part)
     const partners=catalog.links(id)
     const count=partners.filter(o=>catalog.unlocked(levels,id,o.partner)).length
     btn('weaponLinks',200,y+157+3*h,159,h-6,'武器联动   '+count+' / '+partners.length+'   ›',false,13)
   }
   const item=shop.parts[part],n=plan.levels[part],price=shop.prices[n]
   const what=['单发伤害','储氧量','耗氧变化','暴伤加成','连击间隔','换弹时间','拾取加成','补氧加成','单发伤害','贯穿伤害','中心伤害','基础游速','防御减伤','单颗伤害','连射伤害','去程伤害'][part]
   label(item.tip,195,y+338,13,white,true)
   box(31,y+355,328,38,10,'#05243a')
   label(what,44,y+374,13,pale,true,'left')
   label(value(part,n)+(price?'   →   '+value(part,n+1):'   满级'),345,y+374,14.5,mint,true,'right')
   btn(n?'down':'',31,y+403,143,41,n?'退回  +'+shop.prices[n-1]:'退回一级',false,14)
   btn(price?'up':'',184,y+403,175,41,price?'强化   −'+price+' 津贴':'已达最高等级',price&&available>=price)
   const hint=available<0?'正在核对津贴，暂用基础装备':alert?msg:'每提高 1% 完成度得 2 津贴，每关最多 200'
   label(hint,195,y+462,12,available<0||alert?gold:pale)
 }
 function personal(y){
   panel(y,'个人资料',rankTitle(s.stamps.filter(v=>v&1).length))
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
         label(arsenal.lockHint(k),345,v,12,'#94aab6',false,'right');return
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
       const stat=['暴伤加成 '+percent((f-1)*100),'连击 '+val(f)+' 秒','换弹耗时 '+percent((f-1)*100),'拾取范围 '+percent((f-1)*100)][j]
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
   if(chapterMenu)return chapterPicker(y)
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
 return {draw,drawBoard,backdrop,boardPage,fromGame:()=>fromGame,readingGun:()=>!!gunDetail,act,open,equipNew,back,refresh,start,scrollBy,routeStep,active:()=>!!page,page:()=>page,
   cancel:()=>{if(submitting&&!a.busy)identity.cancel()}}
}
