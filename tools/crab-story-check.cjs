'use strict'
// node tools/crab-story-check.cjs [--screens]。只通过触屏、鼠标和键盘操作本地成品。
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..'),shots=path.join(root,'测试')
const {privacyDate}=require('../minigame/product')

const bosses=[
 {bit:4,stage:'1-3  珊瑚窄峡',name:'铁甲门神·蟹不让',item:'未送达的信'},
 {bit:16,stage:'1-5  三号航标塔',name:'深渊灯母',item:'熄灭的夜灯'}
]
const nightStory=[
 '半夜，最小的那只往灯母怀里钻了钻。',
 '“妈，晃眼睛……”',
 '灯母下意识地想把自己调暗一些，却忽然发觉，原来那束光是从她身后照过来的。',
 '她往旁边挪了挪身子。',
 '等那束光再次扫过海床时，小家伙已经睡在了她的影子里。'
].join('')

function prepare({desktop,met,won=0,mail,light,privacyDate}){
 if(location.protocol!=='file:')return
 const counts={'old-device':1}
 // 手机从本机旧档首次登录。电脑云档绑定当前隐私版本，登出后不可查看账号信息。
 if(desktop){
   localStorage['seacargo-port-harbor-account-auto']='demo'
   localStorage['seacargo-port-harbor-account-consent']=privacyDate+'-avatar'
   localStorage['seacargo-port-harbor-account-demo']=JSON.stringify({
     started:1,open:4,bossMet:met,crabMail:mail,queenDrop:light,
     stages:[null,null,{counts,bossBest:28},null,{counts,bossBest:49}]
   })
 }else{
   localStorage['harbor-v1-started']='1'
   localStorage['harbor-v1-open']='4'
   if(met!==undefined)localStorage['harbor-v1-bossMet']=met
   if(won&16)localStorage['harbor-v1-bossLog4']=JSON.stringify({counts,best:49})
   if(won&4)localStorage['harbor-v1-bossLog2']=JSON.stringify({counts,best:28})
   if(mail!==undefined)localStorage['harbor-v1-crabMail']=mail
   if(light!==undefined)localStorage['harbor-v1-queenDrop']=light
 }
 // 只收集主画布实际绘制的文字，按变换后的文字中心定位，避免写死不同分辨率下的按钮坐标。
 const ctx=CanvasRenderingContext2D.prototype,draw=ctx.fillText
 window.labels=new Map()
 ctx.fillText=function(text,x,y,...args){
   if(this.canvas.parentElement?.tagName==='MAIN'){
     const offset=this.textAlign==='left' ? .5 : this.textAlign==='right' ? -.5 : 0
     const point=new DOMPoint(x+offset*this.measureText(text).width,y).matrixTransform(this.getTransform())
     window.labels.set(String(text),[point.x/this.canvas.width,point.y/this.canvas.height])
   }
   return draw.call(this,text,x,y,...args)
 }
}

async function check(browser,fixture){
 const {kind,desktop,met=0,won=0,opened=0}=fixture
 const p=await browser.newPage(desktop?{viewport:{width:1280,height:800}}:
   {viewport:fixture.compact||!won?{width:320,height:568}:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 const errors=[],url=pathToFileURL(require('./preview-paths.cjs').demo)
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(prepare,{...fixture,privacyDate})
 if(desktop)url.searchParams.set('desktop','1')
 await p.goto(url.href)
 const canvas=p.locator('main canvas'),rect=await canvas.boundingBox()
 const snap=name=>process.argv.includes('--screens')&&canvas.screenshot({path:path.join(shots,'首领-'+kind+'-'+name+'.png')})
 let labels
 async function frame(){
   labels=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
     window.labels.clear()
     requestAnimationFrame(()=>resolve(Object.fromEntries(window.labels)))
   })))
   assert.deepEqual(errors,[])
 }
 // 不依赖帧率或动画时长。按钮停稳且旧面板撤走后，才用新坐标点击。
 async function settle(anchor,leaving){
   let last,stable=0
   const end=Date.now()+4000
   while(Date.now()<end){
     await frame()
     const y=labels[anchor]?.[1]
     stable=y>0&&y<1&&y===last&&!labels[leaving]?stable+1:0
     if(stable>=3)return
     last=y
   }
   assert.fail(kind+' 界面未停稳 '+anchor+'，当前文字 '+Object.keys(labels))
 }
 const contains=value=>assert(Object.keys(labels).join('').includes(value),kind+' 未出现 '+value+'，当前文字 '+Object.keys(labels))
 async function tap(x,y){
   assert(x>0&&x<1&&y>0&&y<1,'点击位置应在游戏画布内')
   const point=[rect.x+x*rect.width,rect.y+y*rect.height]
   if(desktop)await p.mouse.click(...point)
   else await p.touchscreen.tap(...point)
   await frame()
 }
 async function click(text){
   assert(labels[text],kind+' 缺少按钮 '+text+'，当前文字 '+Object.keys(labels))
   await tap(...labels[text])
   if(text==='图鉴')await settle('首领')
   if(text==='返回暂停菜单')await settle('继续投递','潜航图鉴')
 }
 async function escape(){await p.keyboard.press('Escape');await frame()}
 function list(known){
   for(const b of bosses){
     assert(labels[b.stage],kind+' 缺少关卡 '+b.stage+'，当前文字 '+Object.keys(labels))
     assert.equal(!!labels[b.name],!!(known&b.bit),kind+' 首领遇见状态有误 '+b.name)
   }
   if(known)contains('查看档案')
   for(const key of ['后记','小传','档案'])assert(!labels[key],kind+' 列表不应展示 '+key)
 }
 async function visit(b){
   if(!((met|won)&b.bit)){
     // 对锁定卡片实际点击，不应进入详情或提前露出姓名。
     await click(b.stage);list(met|won)
     return
   }
   const canRead=!!(opened&b.bit),crab=b.bit===4
   await click(b.name)
   const defeated=!!(won&b.bit)
   const story=()=>{
     for(const key of ['小传','档案',b.item,'首领列表'])assert(labels[key],kind+' 缺少 '+key)
     assert.equal(!!labels['后记'],defeated,kind+' 后记应由击败解锁 '+b.name)
     if(!crab){
       contains('往海里最亮的地方游');contains('那妈妈就再亮一点')
       contains('不影响照明')
       assert.doesNotMatch(Object.keys(labels).join(''),/影响我妈睡觉|她的影子里/,'初始位置不能直接显示后记末尾')
       return
     }
     contains('我还能横着不走');contains('当然，也没有收到过一件。')
     if(defeated){
       contains('港务局早在两年前就决定辞退蟹不让了。')
       contains('但是辞退通知书一直没有送进去。')
     }else assert.doesNotMatch(Object.keys(labels).join(''),/辞退|送不进去|没有送进去/,'未击败时不透露后记')
   }
   story();await snap(b.name+'-小传')
   if(!crab&&defeated){
     // 真正拖动纸面或滚动滚轮，底部必须完整露出后记，不能带动页签。
     const [u,v]=labels['小传'],x=rect.x+rect.width*.5,y=rect.y+rect.height*v+rect.width*.47
     if(desktop){
       await p.mouse.move(x,y);await p.mouse.wheel(0,310)
     }else{
       const cdp=await p.context().newCDPSession(p)
       const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
       await touch('touchStart',{x:x,y:y})
       await touch('touchMove',{x:x,y:y-rect.width*.53})
       await touch('touchEnd')
       await cdp.detach()
     }
     await frame();await frame()
     contains(nightStory)
     assert.deepEqual(labels['小传'],[u,v])
     assert(!labels['灯母从小就教孩子们如何辨认回家的路。'])
     await snap(b.name+'-后记')
   }
   const first=Object.keys(labels)
   await click('档案')
   assert(!labels['后记'])
   assert.notDeepEqual(Object.keys(labels),first)
   if(crab)for(const word of ['钳夹面包','通行证','大门','其他门卫','规定就是规定'])contains(word)
   await snap(b.name+'-档案')
   const facts=Object.keys(labels)
   await click(b.item)
   assert(!labels['后记'])
   assert.notDeepEqual(Object.keys(labels),facts)
   if(crab&&canRead){
     for(const word of ['辞退通知书','蟹不让先生','解除你的门卫职务','立即放行前来接替你的新门卫','青屿港港务局','公章'])contains(word)
     assert.doesNotMatch(Object.keys(labels).join(''),/一直(?:送不进去|没有送进去)/,'图鉴后记不应出现在正式信件中')
   }else if(crab){
     contains(won&4?'回到珊瑚窄峡，击败蟹不让并拾取信件':'击败蟹不让后，靠近拾取信件')
     assert.doesNotMatch(Object.keys(labels).join(''),/辞退|公章|门卫职务/,'未拾取信件时只能看见封套')
   }else if(canRead){
     for(const word of ['青屿港港务局','设施维修申请单','塔灯熄灭','六年','特别紧急','三号塔的小住户们',
      '既然不影响照明，为什么要申请加急维修？','影响我妈睡觉。'])contains(word)
     assert.doesNotMatch(Object.keys(labels).join(''),/她的影子里/,'夜灯默认展开申请单')
   }else{
     assert(!labels['设施维修申请单'],'漏拾夜灯不应打开申请单')
   }
   await snap(b.name+'-掉落物')
   await click('小传');story()
   if(desktop)await escape()
   else await click('首领列表')
   list(met|won)
 }
 async function login(){
   await click('我已阅读并同意');await click('本机模拟登录')
   contains('选择关卡')
 }
 async function pauseStage(resume=false){
   await click('选择关卡');await settle('普通航程')
   await click('水下分拣桥')
   if(resume)await click('继续航程  ·  1-2')
   await settle('剩余路程','普通航程')
   if(desktop)await escape()
   else await tap(35/390,32*rect.width/(390*rect.height))
   await settle('图鉴')
   contains('航程暂停')
 }
 await frame()
 if(!desktop)await login()
 await pauseStage()
 await click('图鉴')
 await click('首领')
 list(met|won);await snap('列表')
 for(const boss of bosses)await visit(boss)
 await click('收集品')
 for(const value of ['出现顺序','解锁时间','稀有度'])contains(value)
 for(const b of bosses)assert(!labels[b.stage],'收集品按单件展示，不按关卡分栏')
 await click('道具');contains('爆炸桶')
 await click('武器');contains('开局携带四把枪，通关第一章后可更换副枪。')
 await click('敌人');assert(!labels[bosses[0].stage]&&!labels[bosses[1].stage])
 await click('首领');list(met|won)
 if(desktop){
   await escape();await settle('继续投递','潜航图鉴');contains('航程暂停')
   await click('个人设置');await click('退出');await click('确认退出')
   await escape();contains('本机模拟登录')
   for(const b of bosses)assert(!labels[b.name]&&!labels[b.stage])
   assert(!labels['图鉴']&&!labels['开始游戏']&&!labels['继续游戏']&&!labels['选择关卡'],'退出后不得绕过登录访问档案')
   await login();await pauseStage(true);await click('图鉴');await click('首领');list(met|won)
   for(const b of bosses){await click(b.name);contains('后记');await click('首领列表')}
 }
 await click('返回暂停菜单');contains('航程暂停')
 await click('继续投递');assert(!labels['航程暂停'])
 await p.close()
 console.log('PASS',kind)
}

;(async()=>{
 if(process.argv.includes('--screens'))fs.mkdirSync(shots,{recursive:true})
 const browser=await chromium.launch({headless:true,channel:'chrome'})
 try{
   await check(browser,{kind:'手机未遇'})
   await check(browser,{kind:'手机仅遇蟹不让',met:4})
   await check(browser,{kind:'手机仅遇灯母',met:16,light:'1'})
   await check(browser,{kind:'手机击破漏拾',met:20,won:20,mail:'0',light:'0'})
   await check(browser,{kind:'手机只捡夜灯',compact:true,met:20,won:20,mail:'0',light:'1',opened:16})
   await check(browser,{kind:'手机已拾取',met:20,won:20,mail:'1',light:'1',opened:20})
   // 旧档仅由击破记录恢复已遇见的首领。旧版的信自动解锁，新增的夜灯仍需手动拾取。
   await check(browser,{kind:'手机旧档',won:20,opened:4})
   await check(browser,{kind:'电脑账号',desktop:true,met:20,won:20,mail:1,light:1,opened:20})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
