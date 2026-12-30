'use strict'
const createHandbook=require('./handbook')
const {name:gameName}=require('./brand')
const {version:fallbackVersion,feedbackEmail,privacyDate}=require('./product')
const white='#efffff',mint='#68f4d3',navy='#052439',pale='#afd0df',gold='#ffce77'
module.exports=function settings(s,ui,env){
 const {box,label,register,gradient,line,ring,measure,openControls,skin,collection}=ui
 const a=s.account,handbook=createHandbook(s,ui)
 let version=fallbackVersion
 try{version=env.wx?.getAccountInfoSync?.().miniProgram.version||version}catch(_){}
 let view='',previous='',page=0,msg='',attempt=0
 const pages=[
   ['登录与头像',a.demo?'本机试玩仅模拟登录，档案保存在本设备，不调用微信或上传信息。':'微信登录用于识别你的游戏存档。我们通过微信云环境核验账号，使用内部编号保存进度。可授权显示微信头像，也可选择阿驰头像。','微信头像只在本次会话内显示。我们不保存头像、昵称或手机号。本机记住登录和授权选择，退出后需重新确认。'],
   ['档案与退出','登录后保存解锁进度、最快时间、邮戳、藏品、首领击破次数与用时、探索记录和按键布局。使用随机设备标记合并击破次数，防止重复计数。','装备和插件也随账号同步。退出后停止自动登录，返回登录页。已上传的账号档案会保留，未完成的保存仅供原账号下次登录时补传。'],
   ['通关记录','每次送达会在本机保存关卡、日期、游戏版本、用时、收集与完成度、战斗表现、复活和重试次数。','登录后同步到该账号，便于统计个人成绩、恢复进度和核对异常。原本机进度仅随首次绑定账号同步。仅标准挑战全程成绩用于榜单候选，当前不公开排名。'],
   ['分享与复活','你可以保存或分享海图和明信片。明信片会显示本区送达和藏品数量。分享藏品只发送卡片及编号，对方无法领取。分享内容不含账号或存档。','启用群卡片复活时，本机临时保存失败现场，通过一次性凭证和群入口信息核对来源。仅记录发放状态。选择视频复活时，游戏依据完整播放结果发放奖励。'],
   ['反馈与数据管理','只有你点复制时才会把指定内容写入剪贴板。反馈模板包含游戏版本和关卡，由你自行填写和发送。请勿附带密码等敏感信息。','可在个人设置退出账号。需要咨询、查询、更正或删除已提交的数据，可通过反馈邮箱联系开发者。',feedbackEmail]
 ]
 function open(){view='main';msg='';attempt++}
 function back(){
   if(a.busy)return
   attempt++;msg=''
   if(view==='privacy')view=previous
   else if(view==='main')view=''
   else view='main'
 }
 function privacy(){previous=view;view='privacy';page=0}
 function copy(text,success){
   const id=++attempt
   Promise.resolve().then(()=>env.copyText?.(text)).then(ok=>{
     if(id===attempt)msg=ok?success:'复制未完成，请手动记录'
   }).catch(()=>{if(id===attempt)msg='无法复制，请手动记录'})
 }
 function feedback(){return [gameName+' v'+version,'关卡  1-'+s.route.number+' '+s.route.name,'手机型号和系统版本','微信版本','遇到了什么问题','当时做了哪些操作','可附上相关截图。'].join('\n')}
 function act(id){
   if(a.busy)return
   msg='';attempt++
   if(id==='prefBack')back()
   if(id==='prefLayout')openControls()
   if(id==='prefMusic')s.toggle('music')
   if(id==='prefSound')s.toggle('sound')
   if(id==='prefKeys')view='keys'
   if(id==='prefHelp')view='help'
   if(view==='help')handbook.act(id)
   if(id==='prefNumbers')s.toggle('numbers')
   if(id==='prefPrivacy')privacy()
   if(id==='prefPrev')page=Math.max(0,page-1)
   if(id==='prefNext')page=Math.min(pages.length-1,page+1)
   if(id==='prefSupport')view='support'
   if(id==='prefAccount')view=a.user?'leave':'login'
   if(id==='prefLogin')a.login().then(ok=>{if(ok){view='main';msg='登录成功'}else msg='登录暂不可用，游客进度已保留'})
   if(id==='prefLogout'){if(env.lobby){view='';ui.logout();return}view='main';msg=a.logout()?'已退出，现使用游客存档':'已退出，未能关闭自动登录'}
   if(id==='prefSync')a.flush(true).then(ok=>{if(view==='main')msg=ok?(a.demo?'本机模拟档案已保存':'档案已更新'):'未能同步，稍后可重试'})
   if(id==='prefEmail')copy(feedbackEmail,'反馈邮箱已复制')
   if(id==='prefTemplate')copy(feedback(),'模板已复制，填写后发送至邮箱')
   if(id==='prefText')copy([gameName+' · 隐私保护指引',privacyDate,...pages.flat()].join('\n\n'),'指引全文已复制')
 }
 function wrap(text,y,size=14,color=pale){
   let line=''
   for(const ch of text){
     if(measure(line+ch,size)>284&&!/[，。！、？]/.test(ch)){label(line,50,y,size,color,false,'left');y+=22;line=''}
     line+=ch
   }
   if(line)label(line,50,y,size,color,false,'left')
   return y+34
 }
 // 拨钮只用于当场生效的开关，与会切换页面的按键区分。开关两态保留文字提示。
 function toggle(x,y,w,h,text,on){
   const cy=y+h/2,cx=x+w-39,kx=cx+(on?13:-13)
   box(x,y+2,w,h,11,'#031831')
   box(x,y,w,h,11,gradient(y,h,'#134966','#0a2b48'),'#4182a0',1.2)
   label(text,x+13,cy,15,white,true,'left')
   box(cx-25,cy-12,50,24,12,gradient(cy-12,24,on?'#1abbad':'#213d59',on?'#76ffda':'#4d6782'),'#031831',2)
   label(on?'开':'关',cx+(on?-10:10),cy,12,on?navy:white,true)
   ring(kx,cy,9.5,gradient(cy-9,18,'#fffade',on?'#ffb238':'#9bc7d9'),navy,1.4)
   ring(kx-2,cy-3,3,'#ffffffae')
 }
 // 账号信息画在一张邮局签发的纸票上，描绘撕线、票根与头像圆框。
 function ticket(y){
   box(33,y+82,324,94,15,'#031631')
   box(34,y+81,322,92,14,gradient(y+81,92,'#fff9e4','#ffdfa6'),'#713d25',1.3)
   box(37,y+84,316,86,11,null,'#dcad68')
   for(let j=0;j<16;j++)line(48+j*13,y+90,52+j*13,y+87,j%2?'#41889c':'#d86041',2.3)
   for(let j=0;j<10;j++)line(263,y+92+7*j,263,y+95+7*j,'#b78959',1.3)
   for(const n of [81,173])ring(263,y+n,5,'#0a2b46')
   ring(71,y+128,26,'#ffcf73','#102944',2)
   ui.brand.portrait(71,y+128,24)
 }
 function draw(y){
   const title={main:'个人设置',help:'玩法说明',keys:'键鼠操作',support:'关于与反馈',privacy:'隐私保护指引',login:'登录游戏',leave:'退出登录'}[view]
   skin.frame(12,y,366,490,23)
   const mark={main:7,help:3,support:6,privacy:3}[view]
   if(mark==null||!skin.sprite(mark,50,y+34,36))collection.badge(50,y+34,view==='keys'||view==='main'?'gear':'key',.95)
   label(title,76,y+34,21,'#fff4d5',true,'left')
   if(view==='main')label('v'+version,170,y+35,Math.min(12,12*70/measure('v'+version,12)),pale,true,'left')
   else if(view!=='help')label(view==='privacy'?(page+1)+' / '+pages.length:'v'+version,350,y+34,13,mint,true,'right')
   skin.divider(34,y+63,322)
   const btn=(id,text,dy,primary=false,x=34,w=322,h=45)=>{
     const cy=y+dy+h/2
     const style=id==='Logout'?'red':!primary?w>300?'royal':'blue':id==='Layout'||id==='Login'?'gold':'mint'
     skin.key(x,y+dy,w,h,style,h<=34?9:12)
     const icon={Layout:'gear',Keys:'compass',Support:'letter',Privacy:'key',Sync:'seal'}[id]
     const center=x+w/2+(icon?15:0)
     if(icon)collection.badge(center-measure(text,15)/2-18,cy,icon,.71)
     label(text,center,cy-.5,15,primary&&id!=='Logout'?navy:white,true)
     if(!a.busy)register('pref'+id,x,y+dy,w,h)
   }
   const option=(id,text,dy,x,w,h)=>{
     toggle(x,y+dy,w,h,text,s[id])
     if(!a.busy)register('pref'+id[0].toUpperCase()+id.slice(1),x,y+dy,w,h)
   }
   if(view==='main'){
     btn('Help','玩法说明',13,false,249,107,39)
     ticket(y)
     label(a.user?(a.demo?'本机试玩账号':'微信玩家  '+a.user.slice(-6)):a.busy?'正在登录…':'游客',107,y+116,16,navy,true,'left')
     const status=a.logError?'本局明细未写入，请检查存储':a.state==='storage'?'本机存储不足，请腾出空间':a.user?({syncing:'正在保存…',pending:'等待保存',offline:'本机待同步，稍后重试',storage:'本机存储不足，请腾出空间'}[a.state]||(a.demo?'本机模拟存档':'云档案已同步')):a.demo?'登录后可在本机模拟存档':'进度保存在此设备'
     label(status,107,y+142,Math.min(12,12*148/measure(status,12)),a.logError||a.state==='storage'?'#a32f26':'#35526d',false,'left')
     btn('Account',a.user?'退出':'登录',106,!a.user,275,68,41)
     if(s.keyboard){
       btn('Keys','键鼠操作',189,true,34,153)
       btn('Layout','按键布局',189,false,202,154)
     }else btn('Layout','按键布局',189,true)
     btn('Privacy','隐私保护指引',247,false,34,a.user?153:322)
     if(a.user)btn('Sync',a.demo?'保存本机档案':'同步云档案',247,false,202,154)
     btn('Support','关于与反馈',305,false,34,153)
     option('numbers','伤害数字',305,202,154,45)
     option('music','背景音乐',363,34,153,40)
     option('sound','游戏音效',363,202,154,40)
   }else if(view==='privacy'){
     box(32,y+76,326,271,14,gradient(y+76,271,'#0f3855','#081f3a'),'#346481')
     label(pages[page][0],40,y+94,17,mint,true,'left')
     label(privacyDate,350,y+94,12,pale,false,'right')
     let top=y+130
     for(const paragraph of pages[page].slice(1))top=wrap(paragraph,top)
     if(page)btn('Prev','上一页',362,false,34,153,39)
     if(page<pages.length-1)btn('Next','下一页',362,true,page?202:34,page?154:322,39)
     else btn('Text','复制全文',362,true,202,154,39)
   }else if(view==='help'){
     return handbook.draw(y,btn)
   }else if(view==='keys'){
     const rows=[
       ['WASD / 方向键','移动'],['移动鼠标','瞄准'],['左键','射击'],['空格 / Shift / 右键','无敌冲刺'],
       ['1 – 4','切换武器'],['R','当前武器换弹'],['M','查看地图'],['Esc','暂停或返回']
     ]
     rows.forEach(([key,action],i)=>{
       const v=y+88+i*37
       box(34,v-16,322,32,9,i%2?'#082844':'#0b3654')
       box(40,v-12,151,24,7,gradient(v-12,24,'#2b7395','#144267'),'#508da8')
       label(key,115,v,14,'#fff8db',true)
       label(action,343,v,14,white,true,'right')
     })
     label('所有武器都能按住左键连射，松开即停。',195,y+390,13,pale)
     label('按键布局只调整手机触控位置。',195,y+413,12,pale)
   }else if(view==='support'){
     label(gameName,195,y+103,23,gold,true)
     box(34,y+131,322,69,14,'#06243c','#346481')
     label('问题反馈邮箱',195,y+151,13,pale)
     label(feedbackEmail,195,y+179,18,mint,true)
     wrap('复制模板，填写问题和操作步骤，再用自己的邮箱发给我们。',y+219)
     btn('Email','复制邮箱',282,false,34,153)
     btn('Template','复制反馈模板',282,true,202,154)
     btn('Privacy','隐私保护指引',346)
   }else{
     const leaving=view==='leave'
     label(leaving?(env.lobby?'确认退出登录？':'返回游客存档？'):a.demo?'本机模拟登录':'使用微信登录',195,y+117,21,gold,true)
     const copy=leaving?['退出后会结束当前航程，并停止自动登录。','账号进度会保留。未同步的记录将在下次登录原账号后补传。']:a.demo?['试玩账号和模拟云存档只保存在本机，不会连接微信。','登录会合并本机游客进度并记住账号，下次自动登录。']:['登录后将使用微信账号标识，保存关卡成绩、藏品、探索和按键布局，无需头像昵称。','本机游客进度可并入首次登录的账号。下次自动登录，可随时退出。']
     let top=y+166
     for(const paragraph of copy)top=wrap(paragraph,top)
     if(!leaving)btn('Privacy','查看隐私保护指引',295)
     if(leaving)btn('Logout','确认退出',357,true)
     else if(a.enabled)btn('Login',a.busy?'正在登录…':a.demo?'同意并模拟登录':'同意并微信登录',357,true)
     else label('微信登录暂未开放',195,y+380,15,pale,true)
   }
   if(msg)label(msg,195,y+418,12.5,gold,true)
   btn('Back',view==='main'?(ui.atHome?.()?'返回主界面':'返回暂停菜单'):view==='login'?'暂不登录':view==='leave'?'取消':'返回',435,false,34,322,39)
 }
 return {open,privacy,active:()=>!!view,draw,act,back,close(){view='';attempt++}}
}
