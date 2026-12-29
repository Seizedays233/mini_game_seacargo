'use strict'
// node tools/mobile-audio-check.cjs。Chromium 中收紧手势策略，保留真实解码、时钟和波形。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const marker='if(desktop&&env.wx)return'
const raw=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
assert(raw.includes(marker),'找不到画布按钮观察点')
const html=raw.replace(marker,'window.audioUI=()=>({buttons,sound:s.sound,music:s.music});'+marker)

function restrictAudio(){
 Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
 window.attempts=[]
 // 只监听连接到扬声器的节点，排除创建了音源却未输出的情况。
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(target,...rest){
   if(target===this.context.destination){
     window.probe=this.context.createAnalyser()
     connect.call(this,window.probe)
   }
   return connect.call(this,target,...rest)
 }
 window.AudioContext=class extends AudioContext{
   constructor(...args){super(...args);this.suspend()}
   get state(){return this.interrupted?'interrupted':super.state}
   interrupt(){this.interrupted=true;return this.suspend()}
   resume(){
     const event=window.event
     attempts.push(event?.type||'script')
     // 非手势调用可一直不完成。后续抬手必须能直接重试。
     if(!event?.isTrusted||event.type!=='touchend')return new Promise(()=>{})
     this.interrupted=false
     return super.resume()
   }
 }
}

async function check(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=document-user-activation-required']})
 try{
   const p=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,
     userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/145.0.0.0 Mobile/15E148 Safari/604.1'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(6000)
   await p.addInitScript(restrictAudio)
   const url='https://mobile-audio.test/'
   await p.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
   await p.goto(url)
   const tap=async id=>{
     const button=await p.waitForFunction(k=>window.audioUI?.().buttons.find(b=>b.id===k),id)
     const {x,y,w,h}=await button.jsonValue()
     const box=await p.locator('main canvas').boundingBox()
     await p.touchscreen.tap(box.x+(x+w/2)*box.width/390,box.y+(y+h/2)*box.width/390)
   }
   const audible=()=>p.waitForFunction(()=>audio?.state==='running'&&navigator.audioSession.type==='playback')
   const released=()=>p.waitForFunction(()=>navigator.audioSession.type==='auto'&&!musicNode&&!activeSounds.size)
   // 测试目标是登录后主页音轨和系统音频中断，用已出发账号进入。
   await p.evaluate(()=>deviceWrite('harbor-account-demo',JSON.stringify({started:1})))
   await tap('consent')
   const attempts=await p.evaluate(()=>window.attempts)
   assert(attempts.includes('touchend'),'首次触摸没有在抬手时解锁音频，尝试事件为 '+attempts.join(', '))
   await audible()
   await tap('signIn')
   await p.waitForFunction(()=>musicNode?.loop&&musicName==='harbor')
   await p.evaluate(()=>audio.interrupt())
   await tap('settings')
   await audible()
   await tap('prefMusic')
   await p.waitForFunction(()=>!musicNode&&!audioUI().music&&audioUI().sound)
   await p.evaluate(()=>{
     Object.defineProperty(document,'hidden',{configurable:true,value:true})
     document.dispatchEvent(new Event('visibilitychange'))
     return audio.interrupt()
   })
   await released()
   const wakeAttempt=await p.evaluate(()=>{
     const before=attempts.length
     delete document.hidden
     document.dispatchEvent(new Event('visibilitychange'))
     return attempts.length>before
   })
   assert(wakeAttempt,'仅开启音效时回前台也要尝试恢复音频')
   await tap('prefBack')
   await audible()
   assert(await p.evaluate(()=>!backgrounded&&!musicEnabled&&!musicNode),'仅开启音效时回前台不应播放音乐')
   // 逐个监听成品页中的音源，防止其它音效或配乐掩盖空白素材。
   for(const key of ['hatchOpen','gateOpen','gateClose','gateLock','clear','fuse','detonate','subEngine','subVoyage','subArrive']){
     await p.waitForFunction(()=>!activeSounds.size)
     await p.evaluate(k=>{window.probe=null;sound(k)},key)
     await p.waitForFunction(k=>{
       if(!window.probe||!activeSounds.size)throw Error(k+' 未检测到实际波形')
       const samples=new Float32Array(probe.fftSize)
       probe.getFloatTimeDomainData(samples)
       return samples.some(x=>Math.abs(x)>.002)
     },key)
     if(key.startsWith('sub')){
       const duration=await p.evaluate(k=>buffers[k].duration,key)
       assert(Math.abs(duration-({subEngine:1.45,subVoyage:2.45,subArrive:1.55})[key])<.001)
       if(key==='subVoyage'){
         await p.evaluate(()=>stopSound('subVoyage'))
         await p.waitForFunction(()=>!activeSounds.size,null,{timeout:1000})
       }
     }
   }
   await tap('settings')
   await tap('prefSound')
   await released()
   assert(await p.evaluate(()=>!audioUI().sound&&!audioUI().music))
   // 上次关闭全部声音的用户，重开页面不能抢占音频。设置中再打开时应立即生效。
   await p.reload()
   await tap('settings')
   await released()
   await tap('prefSound')
   await audible()
   assert(await p.evaluate(()=>audioUI().sound&&!audioUI().music&&!musicNode))
   assert.deepEqual(errors,[])
   console.log('PASS 触屏抬手解锁、系统中断、仅音效回前台、音频会话释放、十个音效实播和海沟跳过')
   // 独立试玩直接落在第二章动画，未经登录或主页点击。首次真实抬手应解锁 ready 层配乐。
   const preview=fs.readFileSync(require('./preview-paths.cjs').demo,'utf8')
     .replace(marker,'window.audioUI=()=>({buttons,mode:s.mode});'+marker)
   await p.route(url+'**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:preview}))
   await p.goto(url+'?preview=6')
   await p.waitForFunction(()=>window.audioUI?.().buttons.some(b=>b.id==='skipPhoto'))
   await p.touchscreen.tap(220,440)
   await audible()
   await p.waitForFunction(()=>musicNode?.loop&&musicNode.buffer===buffers.memory)
   assert(await p.evaluate(()=>audioUI().mode==='ready'&&attempts.includes('touchend')))
   await p.evaluate(()=>{window.introProbe=audio.createAnalyser();musicGain.connect(introProbe)})
   await p.waitForFunction(()=>{
     const wave=new Float32Array(introProbe.fftSize)
     introProbe.getFloatTimeDomainData(wave)
     return wave.some(x=>Math.abs(x)>.002)
   })
   const spoken=actor=>p.waitForFunction(name=>[...activeSounds].some(node=>
     Object.keys(buffers).some(k=>k.startsWith('talk'+name)&&node.buffer===buffers[k])&&
     node.buffer.getChannelData(0).some(x=>Math.abs(x)>.02)),actor)
   await spoken('Bo')
   await p.touchscreen.tap(220,440)
   await spoken('Jiao')
   await tap('skipPhoto')
   await p.waitForFunction(()=>musicNode?.loop&&musicNode.buffer===buffers.trench)
   assert.equal(await p.evaluate(()=>audioUI().mode),'ready')
   await p.waitForFunction(()=>![...activeSounds].some(node=>Object.keys(buffers).some(k=>k.startsWith('talkJiao')&&node.buffer===buffers[k])))
   assert.deepEqual(errors,[])
   console.log('PASS 第二章首次抬手解锁、阿波和老焦声源、配乐波形、跳过切换到海沟对讲')
   await p.close()
   // 对实际成品分别模拟缺失 Web Audio 和 MP3 解码失败，检查原生媒体播放时钟。
   for(const missing of ['context','decoder']){
     const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true})
     page.on('pageerror',e=>errors.push(e.message))
     page.setDefaultTimeout(6000)
     await page.addInitScript(kind=>{
       if(kind==='context')window.AudioContext=window.webkitAudioContext=undefined
       else AudioContext.prototype.decodeAudioData=()=>Promise.reject(Error('模拟解码失败'))
     },missing)
     await page.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:raw}))
     await page.goto(url)
     await page.touchscreen.tap(30,180)
     await page.evaluate(()=>music(true,'harbor'))
     await page.waitForFunction(()=>mediaTrack?.currentTime>.1&&mediaTrack.loop)
     await page.evaluate(()=>{music(true,'memory');music(true,'trench')})
     await page.waitForFunction(()=>mediaName==='trench'&&mediaTrack.currentTime>.1&&!mediaTrack.paused)
     await page.evaluate(()=>music(true,'predator'))
     await page.waitForFunction(()=>mediaName==='predator'&&mediaTrack.currentTime>.1&&!mediaTrack.paused)
     await page.evaluate(()=>{music(false);sound('detonate')})
     assert(await page.evaluate(()=>mediaTrack.paused))
     if(missing==='context'){
       await page.waitForFunction(()=>mediaSounds.get('detonate')?.currentTime>.04)
       await page.evaluate(()=>sound('subVoyage'))
       await page.waitForFunction(()=>mediaSounds.get('subVoyage')?.currentTime>.04)
       assert(await page.evaluate(()=>{stopSound('subVoyage');return mediaSounds.get('subVoyage').paused}))
     }
     else assert(await page.evaluate(()=>!!buffers.detonate&&!mediaOnly))
     await page.close()
   }
   assert.deepEqual(errors,[])
   console.log('PASS 无 Web Audio 时的配乐和爆炸声、MP3 解码失败时的独立回退')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
