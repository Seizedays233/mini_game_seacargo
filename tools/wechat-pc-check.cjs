'use strict'
// node tools/wechat-pc-check.cjs。加载微信原始入口；模拟平台事件和时间，不依赖 HTML 试玩模式或真实微信账号。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const dir=path.resolve(__dirname,'../minigame')
const sources=Object.fromEntries(fs.readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>f.endsWith('.js')).map(f=>[
 './'+f.slice(0,-3),fs.readFileSync(path.join(dir,f),'utf8')
]))

async function boot({platform,sources,storage,width=390,height=844,ratio=1,legacy=false,missing='',badInfo=false,stage='旧港邮局',auto=false,cloud=false}){
 const labels=new Map(),events={},modules={},screen=document.createElement('canvas')
 document.body.replaceChildren(screen)
 document.body.style.margin='0'
 let callback,game,time=5000,deviceReads=0
 const info=()=>({windowWidth:width,windowHeight:height,pixelRatio:ratio,safeArea:{top:0,bottom:height}})
 const wx={
   getWindowInfo:info,getSystemInfoSync:()=>({...info(),platform}),
   getAccountInfoSync:()=>({miniProgram:{envVersion:cloud?'release':'develop'}}),
   getMenuButtonBoundingClientRect:()=>({bottom:0}),
   getLaunchOptionsSync:()=>({query:{desktop:'1',preview:'5',boss:'5'}}),
   getStorageSync:k=>storage[k],setStorageSync:(k,v)=>{storage[k]=v},
   createCanvas:()=>screen,createOffscreenCanvas:({width,height})=>new OffscreenCanvas(width,height)
 }
 if(!legacy)wx.getDeviceInfo=()=>{
   deviceReads++
   if(badInfo)throw Error('device API unavailable')
   return {platform}
 }
 for(const e of ['KeyDown','KeyUp','MouseDown','MouseUp','MouseMove','MouseLeave','TouchStart','TouchMove',
                  'TouchEnd','TouchCancel','Show','Hide','WindowResize','WindowStateChange']){
   if(e!==missing)wx['on'+e]=fn=>(events[e]??=[]).push(fn)
 }
 // 使用文字的实际绘制位置点击，检查居中、DPR 缩放和鼠标命中是否一致。
 const ctx=screen.getContext('2d'),draw=ctx.fillText
 ctx.fillText=function(value,x,y,...rest){
   const offset=this.textAlign==='left'?.5:this.textAlign==='right'?-.5:0
   const p=new DOMPoint(x+offset*this.measureText(value).width,y).matrixTransform(this.getTransform())
   labels.set(String(value),[p.x*width/screen.width,p.y*height/screen.height])
   draw.call(this,value,x,y,...rest)
 }
 function load(name){
   if(!(name in modules)){
     const mod=modules[name]={exports:{}}
     if(!sources[name])throw Error('找不到 '+name)
     new Function('require','module','wx','requestAnimationFrame','Date',sources[name])(
       key=>{
         const parts=name.split('/').slice(0,-1)
         for(const k of key.split('/'))if(k==='..')parts.pop();else if(k!=='.')parts.push(k)
         return load(parts.join('/'))
       },mod,wx,fn=>{callback=fn},class extends Date{static now(){return time}})
     if(name==='./core'){
       const dive=mod.exports
       mod.exports=env=>game=dive(env)
     }
   }
   return modules[name].exports
 }
 function emit(name,event={}){for(const f of events[name]||[])f(event)}
 function frames(n=1){
   for(let i=0;i<n;i++){labels.clear();time+=17;callback(time)}
 }
 function key(code,on=true,key=code){emit(on?'KeyDown':'KeyUp',{key,code})}
 function press(code,value){key(code,true,value);key(code,false,value)}
 function mouse(action,x,y,button=0){emit('Mouse'+action,{x,y,button})}
 function touch(action,x,y){emit('Touch'+action,{changedTouches:[{identifier:3,clientX:x,clientY:y}]})}
 function click(label){
   if(!labels.has(label))throw Error('没有可点击的 '+label+'，当前文字 '+[...labels.keys()])
   const [x,y]=labels.get(label)
   if(x<0||x>width||y<0||y>height)throw Error('按钮超出窗口 '+label)
   if(game.keyboard&&events.MouseUp?.length){mouse('Down',x,y);mouse('Up',x,y)}
   else{touch('Start',x,y);touch('End',x,y)}
   frames()
 }
 function resize(w,h,dpr){
   width=w;height=h;ratio=dpr
   emit('WindowResize',{windowWidth:w,windowHeight:h});frames()
 }
 const auth=[]
 let native
 if(cloud){
   // 只换测试环境配置和微信平台回包。运行同一份 game、identity、profile 和大厅。
   load('./product').cloudEnv='test-only'
   wx.requirePrivacyAuthorize=o=>{auth.push('privacy');o.success({})}
   wx.getSetting=o=>o.success({authSetting:{}})
   wx.createUserInfoButton=options=>{
     auth.push('button')
     native={style:options.style,onTap(fn){this.tap=fn},destroy(){this.gone=true}}
     return native
   }
   wx.cloud={init(){},async callFunction({data}){
     auth.push(data.action)
     return {result:{ok:true,user:'test_cloud_profile',data:data.data}}
   }}
 }
 load('./game')
 emit('Show',{query:{}})
 await new Promise(r=>setTimeout(r,0))
 frames(2)
 if(cloud){
   const settle=async()=>{await new Promise(r=>setTimeout(r,0));frames(2)}
   click('《隐私保护指引》');click('下一页');click('返回')
   click('微信授权登录');await settle()
   if(auth.length||game.account.user)throw Error('未勾选时不应请求微信信息')
   click('我已阅读并同意')
   const [x,y]=labels.get('微信授权登录')
   click('微信授权登录');await settle()
   const {style}=native
   if(Math.abs(x-style.left-style.width/2)>2||Math.abs(y-style.top-style.height/2)>4)throw Error('原生按钮错位')
   native.tap({errMsg:'getUserInfo:fail auth deny'});await settle()
   if(!native.gone||game.account.user||auth.includes('login'))throw Error('拒绝后仍在请求账号')
   click('微信授权登录');await settle()
   native.tap({userInfo:{avatarUrl:'https://thirdwx.qlogo.cn/example/0'}});await settle()
   if(game.level!==0||game.challenge||!game.cinema.ready()||labels.has('普通航程')||labels.has('选择关卡'))throw Error('首次出发未直达普通航程首关')
   press('Escape');frames()
   click('跳过教学')
   if(game.mode!=='play')throw Error('未从剧情转回操作')
   press('Escape');frames()
   click('个人设置');click('退出');click('确认退出');await settle()
   if(game.account.user||game.account.get('auto')||game.account.get('consent'))throw Error('退出后仍保留登录状态')
   click('我已阅读并同意');click('使用阿驰头像登录');await settle()
   return {auth,user:game.account.user,home:labels.has('选择关卡')&&labels.has('继续游戏'),deviceReads}
 }
 // 从微信真实入口操作登录和选关，不能用测试工厂绕过大厅或直接改 account。
 if(!auto){
   if(game.account.user||labels.has('开始游戏'))throw Error('首次访问未确认隐私指引即进入主界面')
   click('本机模拟登录')
   await new Promise(r=>setTimeout(r,0));frames()
   if(game.account.user||labels.has('开始游戏'))throw Error('未确认隐私指引也能登录')
   click('我已阅读并同意');click('本机模拟登录')
   await new Promise(r=>setTimeout(r,0));frames(2)
 }
 if(game.account.user!=='demo')throw Error('本机模拟登录或自动恢复失败 '+[...labels.keys()])
 if(auto||stage!=='旧港邮局'){
   if(!labels.has(stage))throw Error('首页没有显示最新普通关卡 '+stage)
   click('继续游戏')
   if(labels.has('普通航程')||game.level!==game.unlocked)throw Error('继续游戏未直达最新普通关卡')
 }else if(!storage['harbor-account-demo-guide']){
   if(labels.has('选择关卡')||!game.cinema.ready())throw Error('首次登录应直接进入剧情')
   press('Escape');frames()
   if(!labels.has('开始教学'))throw Error('跳过剧情后应提供教学选择')
 }else{
   click('选择关卡');frames(32)
   click('标准挑战');click(stage)
   if(!labels.has('通关普通航程 1-1 后解锁')||!labels.has('普通航程'))throw Error('首次通关前绕过标准挑战门槛 '+[...labels.keys()])
   click('普通航程');click(stage);frames(20)
 }
 frames()
 if(game.challenge||game.previewRun)throw Error('普通航程进入了挑战或审关模式')
 window.test={game,emit,frames,key,press,mouse,touch,click,labels,resize,storage,screen}
 return {desktop:game.keyboard,deviceReads,level:game.level,unlocked:game.unlocked,mode:game.mode,user:game.account.user}
}

async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await browser.newPage({viewport:{width:1024,height:900}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   async function start(platform,opts={}){
     // 键鼠和选关测试使用旧账号，空白档和微信授权单独验证首次剧情。
     const storage=opts.cloud?{}:{'harbor-account-demo-guide':'off','harbor-account-demo':JSON.stringify({started:1})}
     const result=await p.evaluate(boot,{platform,storage,sources,...opts})
     if(!opts.legacy)assert(result.deviceReads>0,platform+' 应使用设备信息判断')
     return result
   }
   for(const platform of ['ios','android','ohos','devtools']){
     const a=await start(platform)
     assert(!a.desktop)
     assert.equal(a.unlocked,0)
     const mobile=await p.evaluate(()=>{
       const {game:s,touch,frames}=test,y=s.p.y
       const reply=s.cinema.ready()&&s.mode==='ready'&&s.elapsed===0&&s.air===100
       test.click('跳过  ›');frames()
       const started=s.mode==='play'&&!s.fired&&!s.p.boost
       touch('Start',79,765);touch('Move',79,725);frames(8)
       touch('Cancel',79,725);const stopped=s.p.y;frames(4)
       return [reply,started,stopped<y,s.p.y===stopped]
     })
     assert.deepEqual(mobile,[true,true,true,true])
   }
   console.log('PASS touch mode, joystick and cancel on mobile and developer simulator')
   for(const platform of ['windows','mac','ohos_pc']){
     const a=await start(platform,{width:312,height:652,ratio:2})
     assert(a.desktop,platform)
     assert.equal(a.level,0);assert.equal(a.unlocked,0)
     const report=await p.evaluate(()=>{
       const {game:s,emit,frames,key,press,mouse,click,touch,resize,labels}=test
       const out=[],check=(value,label)=>{if(!value)out.push(label)}
       // PC 左键常附带兼容触摸事件，不能让未按下的按钮被触摸副本再点一次。
       touch('Start',35,32);touch('End',35,32);frames()
       check(s.mode==='ready','忽略兼容触屏事件')
       check(s.mode==='ready'&&s.cinema.ready()&&s.elapsed===0&&s.air===100,'开场不计时')
       click('跳过  ›');frames()
       check(s.mode==='play'&&!s.fired&&!s.p.boost,'第二次点击开局，不误开枪或冲刺')
       const y=s.p.y
       key('KeyW',true,'w');frames(16);key('KeyW',false,'w')
       const stop=s.p.y;frames(5)
       check(stop<y-10&&s.p.y===stop,'W 移动和松键')
       mouse('Move',40,230);frames();check(Math.cos(s.p.angle)<-.2,'向左瞄准')
       mouse('Move',280,230);frames();check(Math.cos(s.p.angle)>.2&&!s.fired,'向右瞄准不开火')
       mouse('Down',280,230);frames(Math.ceil(s.cadence[0]*1000/17)+3);mouse('Up',280,230)
       const shot=s.fired;frames(15)
       check(shot>=2&&shot===s.fired,'左键开火和松开')
       press('KeyR','r');check(s.reload>0,'R 换弹')
       key('ArrowUp');press('Space',' ');frames(2)
       check(s.p.dash>0,'空格冲刺')
       key('ArrowUp',false);frames(90)
       check(s.ammo[0]===12,'装填完成')
       key('KeyD',true,'d');mouse('Down',200,130);frames()
       emit('Hide');frames(5);emit('Show',{query:{}});frames(2)
       check(s.mode==='pause'&&!s.shooting&&!s.mx&&!s.my,'切后台释放操作并暂停')
       click('继续投递')
       const x=s.p.x,n=s.fired;frames(16)
       check(s.mode==='play'&&s.p.x===x&&s.fired===n,'回到游戏无粘键')
       press('Escape');frames();click('关卡');frames(32)
       check(labels.has('通关 1-1 后解锁'),'不启用审关权限')
       click('返回');frames(20);click('继续投递')
       emit('WindowStateChange',{state:'minimize'});frames()
       check(s.mode==='pause','最小化暂停')
       emit('WindowStateChange',{state:'restore'});frames()
       click('继续投递')
       resize(1024,720,1.25)
       press('Escape');frames()
       check(Math.abs(labels.get('航程暂停')?.[0]-512)<1,'横屏居中')
       click('个人设置');click('键鼠操作')
       check(labels.has('WASD / 方向键')&&labels.has('左键')&&labels.has('无敌冲刺'),'键鼠操作说明')
       click('返回');click('返回暂停菜单');click('继续投递')
       check(s.mode==='play','缩放后点击菜单')
       const count=s.fired
       mouse('Down',40,200);frames(4);mouse('Up',40,200)
       check(s.fired===count,'游戏窗口外的留白不应开火')
       frames(100)
       mouse('Down',512,215,2);mouse('Up',512,215,2)
       check(s.p.dash>0,'鼠标右键冲刺')
       return out
     })
     assert.deepEqual(report,[],platform+' '+report.join(', '))
   }
   assert((await start('windows',{legacy:true})).desktop)
   assert((await start('mac',{badInfo:true})).desktop)
   assert(!(await start('windows',{missing:'KeyUp'})).desktop)
   assert((await start('windows',{missing:'MouseUp'})).desktop)
   const compatible=await p.evaluate(()=>{
     const {game:s,frames,key,touch,mouse}=test
     test.click('跳过  ›');frames()
     const y=s.p.y
     key('',true,'w');frames(10);key('',false,'w')
     mouse('Down',330,245);frames()
     const before=s.fired
     touch('Start',330,245);touch('Move',320,245);frames(16)
     touch('Cancel',320,245);const n=s.fired;frames(18)
     return [s.p.y<y,before,n>0&&s.fired===n]
   })
   assert.deepEqual(compatible,[true,0,true])
   await start('windows',{stage:'水下分拣桥',storage:{'harbor-account-demo':JSON.stringify({started:1,open:1}),'harbor-account-demo-guide':'off'}})
   assert.deepEqual(await p.evaluate(()=>{
     const {game:s,press,frames}=test
     press('KeyM','m');frames()
     const mapBefore=s.mode
     press('Escape');frames()
     const back=s.mode
     press('Space',' ');frames()
     press('Escape');frames()
     const paused=s.mode
     press('Escape');frames()
     const reply=s.mode
     press('Space',' ');frames()
     if(s.mode==='rogue'){press('KeyF','f');frames()}
     press('KeyM','m');frames()
     const open=s.mode
     press('Escape');frames()
     return [s.level,mapBefore,back,paused,reply,open,s.mode]
   }),[1,'pause','ready','pause','ready','pause','play'])
   console.log('PASS PC platforms and fallback, keyboard, mouse, menu, resizing, focus loss and level locks')
   const fresh=await start('windows',{storage:{}})
   assert.equal(fresh.mode,'intro')
   const taught=await p.evaluate(()=>{
     const {game:s,frames,key,press,mouse,click,labels}=test
     const hint=text=>{
       if(![...labels.keys()].some(k=>k.includes(text)))throw Error('键鼠引导缺少 '+text+'  '+[...labels.keys()])
     }
     click('开始教学')
     if(s.cinema.ready()||s.mode!=='play')throw Error('开始教学后不应重播剧情')
     hint('WASD')
     key('KeyW',true,'w');frames(158);key('KeyW',false,'w')
     const states=[s.lesson];hint('鼠标')
     mouse('Move',195,190);frames();states.push(s.lesson);hint('左键')
     mouse('Down',195,190);frames(60);mouse('Up',195,190)
     states.push(s.lesson);press('KeyR','r');frames(74);states.push(s.lesson)
     key('KeyW',true,'w');frames(264)
     states.push(s.lesson);hint('冲刺期间无敌');press('ShiftLeft','Shift');frames(96)
     key('KeyW',false,'w')
     states.push(s.lesson,s.nets);hint('宝箱')
     mouse('Down',195,190);frames(30);mouse('Up',195,190);hint('拾取')
     key('KeyW',true,'w');frames(105);key('KeyW',false,'w')
     states.push(s.mode,s.lesson);hint('按 2');press('Digit2','2')
     states.push(s.lesson,s.weapon)
     mouse('Down',195,190);frames(3);mouse('Up',195,190);states.push(s.lesson)
     return states
   })
   assert.deepEqual(taught,['aim','fire','reload','drop','dash','cache',1,'play','equip','burst',1,'fight'])
   const saved=await p.evaluate(async()=>{
     const {game:s,frames,press,click,storage,labels}=test
     press('Escape');frames()
     click('个人设置')
     if(!s.account.user||!labels.has('退出'))throw Error('游戏中丢失登录态 '+[...labels.keys()])
     await new Promise(r=>setTimeout(r,0));await s.account.flush()
     return storage
   })
   const next=await start('mac',{storage:saved,auto:true})
   assert.equal(next.user,'demo');assert.equal(next.unlocked,0)
   assert.equal(next.level,0)
   const cloud=await start('windows',{cloud:true,width:1024,height:720,ratio:1.25})
   assert.equal(cloud.user,'test_cloud_profile')
   assert(cloud.home)
   assert.deepEqual(cloud.auth.filter(x=>x!=='sync'),['privacy','button','privacy','button','login','privacy','login'])
   assert.deepEqual(errors,[])
   console.log('PASS desktop tutorial, simulated sign-in and re-entry with normal progress')
   console.log('PASS 微信接口模拟下的隐私指引、头像按钮对齐、拒绝重试、退出与默认头像登录')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
