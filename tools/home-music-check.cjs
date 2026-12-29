'use strict'
// node tools/home-music-check.cjs。用独立浏览器上下文检查成品中真实的音频节点和登录偏好。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const marker='if(desktop&&env.wx)return'
const raw=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
assert(raw.includes(marker),'找不到画布按钮观察点')
const html=raw.replace(marker,'window.uiForMusic=()=>({mode:lobby.page()||s.mode,buttons,sound:s.sound,music:s.music});'+marker)

// 只观察循环音轨。旧节点完成淡出后必须真正停止。
function monitor(){
 const start=AudioBufferSourceNode.prototype.start
 window.musicTest={live:new Set(),starts:[]}
 AudioBufferSourceNode.prototype.start=function(...args){
   const result=start.apply(this,args)
   if(this.loop){
     const test=window.musicTest
     test.starts.push({key:musicName,duration:this.buffer.duration})
     test.live.add(this)
     this.addEventListener('ended',()=>test.live.delete(this),{once:true})
   }
   return result
 }
}
async function check(desktop){
 const policy=desktop?'no-user-gesture-required':'document-user-activation-required'
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy='+policy]})
 try{
   const context=await b.newContext(desktop?{viewport:{width:1350,height:850}}:
     {viewport:{width:390,height:844},hasTouch:true,isMobile:true})
   const url='http://home-music.test/'
   const errors=[]
   await context.route('http://home-music.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
   await context.addInitScript(monitor)
   let p
   async function open(mode){
     if(p)await p.close()
     p=await context.newPage()
     p.on('pageerror',e=>errors.push(e.message))
     p.setDefaultTimeout(7000)
     await p.goto(url)
     await at(mode)
     assert.deepEqual(await p.evaluate(()=>[desktop,!!desk,sandboxKey]),[desktop,false,'seacargo-play-'])
   }
   const at=mode=>p.waitForFunction(k=>window.uiForMusic?.().mode===k,mode)
   const history=()=>p.evaluate(()=>musicTest.starts.map(e=>e.key))
   const clickAt=async(x,y)=>{
     const box=await p.locator('main canvas').boundingBox()
     const pos=[box.x+x*box.width/390,box.y+y*box.width/390]
     if(desktop)await p.mouse.click(...pos)
     else await p.touchscreen.tap(...pos)
     await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
   }
   async function click(id){
     const button=await p.waitForFunction(k=>uiForMusic().buttons.find(o=>o.id===k),id)
     const {x,y,w,h}=await button.jsonValue()
     await clickAt(x+w/2,y+h/2)
   }
   async function playing(key){
     await p.waitForFunction(k=>audio?.state==='running'&&musicName===k&&musicNode?.loop&&
       musicNode.buffer===buffers[k]&&musicTest.live.has(musicNode)&&musicTest.live.size===1,key)
     if(key==='harbor'){
       const info=await p.evaluate(()=>{
         const buf=musicNode.buffer
         return {length:buf.duration,channels:buf.numberOfChannels,
           distinct:musicTracks.harbor!==musicTracks.tide&&musicTracks.harbor!==musicTracks.battle}
       })
       assert(Math.abs(info.length-48)<.15,'首页曲时长异常 '+info.length)
       assert.equal(info.channels,2)
       assert(info.distinct,'主页应有独立主题曲')
       // 在总线淡入后检测实际波形，不能只有一个正在运行的空节点。
       await p.evaluate(()=>{
         const a=musicTest.probe=audio.createAnalyser()
         musicGain.connect(a)
       })
       await p.waitForFunction(()=>{
         const a=musicTest.probe,buf=new Float32Array(a.fftSize)
         a.getFloatTimeDomainData(buf)
         return buf.some(x=>Math.abs(x)>.002)
       })
       await p.evaluate(()=>{musicGain.disconnect(musicTest.probe);delete musicTest.probe})
     }
   }
   const silent=()=>p.waitForFunction(()=>!musicNode&&!musicTest.live.size)
   await open('login')
   // 主菜单音乐从已出发、选择过跳过教学的账号开始验证。
   await p.evaluate(()=>{
     deviceWrite('harbor-account-demo',JSON.stringify({started:1,featureBits:4}))
     deviceWrite('harbor-account-demo-guide','off')
   })
   await click('consent');await silent()
   await click('signIn');await at('home');await playing('harbor')
   assert.deepEqual(await history(),['harbor'])
   for(const [enter,back] of [['garage','harborBack'],['library','closebook'],['chooseRoutes','harborBack']]){
     await click(enter);await click(back)
   }
   await click('settings');await click('prefSound')
   assert.equal(await p.evaluate(()=>uiForMusic().sound),false)
   await playing('harbor')
   assert.deepEqual(await history(),['harbor'],'主页子面板和音效开关不应重启主题曲')
   await click('prefMusic');await silent()
   assert.equal(await p.evaluate(()=>uiForMusic().music),false)
   await open('home')
   await click('settings');await silent()
   assert.deepEqual(await history(),[],'自动登录应继承关闭背景音乐的选择')
   await click('prefMusic');await playing('harbor')
   await click('prefSound');await click('prefBack')
   await open('home')
   // 受自动播放限制时，第一次普通点击即可解锁。
   if(!desktop)await click('settings')
   await playing('harbor')
   if(!desktop)await click('prefBack')
   assert.deepEqual(await history(),['harbor'],'自动登录只启动一条主页音轨')
   // 无界面测试浏览器不会真的丢失前台。模拟浏览器连续发出可见性与焦点事件。
   await p.evaluate(()=>{
     Object.defineProperty(document,'hidden',{configurable:true,value:true})
     document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('blur'))
   })
   await silent()
   await p.evaluate(()=>{
     delete document.hidden
     document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))
   })
   await playing('harbor')
   assert.deepEqual(await history(),['harbor','harbor'],'回到前台只能恢复一次')
   await click('depart');await at('play');await playing('tide')
   await click('pause');await at('pause');await silent()
   await click('map');await click('harborBack');await at('pause');await silent()
   await click('harborHome');await at('home');await playing('harbor')
   await click('depart');await at('play');await playing('tide')
   await click('pause');await silent();await click('harborHome');await playing('harbor')
   await click('settings');await click('prefAccount');await click('prefLogout');await at('login');await silent()
   assert.deepEqual(await history(),['harbor','harbor','tide','harbor','tide','harbor'])
   assert.deepEqual(errors,[])
   console.log('PASS',desktop?'桌面可自动播放':'触屏用户手势解锁','首页主题实播、子面板、独立开关、自动登录、前后台、出航、暂停、继续和退出')
 }finally{await b.close()}
}
;(async()=>{for(const desktop of [true,false])await check(desktop)})().catch(e=>{console.error(e);process.exitCode=1})
