'use strict'
// node tools/music-check.cjs。在离线成品上操作，使用 Chromium 真正的解码器和播放节点。
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const url=pathToFileURL(require('./preview-paths.cjs').demo)
url.searchParams.set('desktop','1')
url.searchParams.set('preview','1')
const duration={tide:68+4/15,battle:51.2,memory:48,trench:64,predator:60}

function observe({duration,delayed}){
 const song=b=>Object.keys(duration).find(k=>Math.abs(b.duration-duration[k])<.1)
 const start=AudioBufferSourceNode.prototype.start
 window.plays=[]
 AudioBufferSourceNode.prototype.start=function(...args){
   if(this.loop)plays.push({name:song(this.buffer),offset:args[1]||0})
   return start.apply(this,args)
 }
 if(!delayed)return
 // 只延迟主曲解码完成的通知，不伪造音频内容，也不阻塞短音效或战斗曲。
 const decode=BaseAudioContext.prototype.decodeAudioData
 let release
 const wait=new Promise(resolve=>{release=resolve})
 window.decodeGate={release,waiting:false}
 BaseAudioContext.prototype.decodeAudioData=function(input,success,error){
   const result=decode.call(this,input).then(async buf=>{
     if(song(buf)===delayed){
       decodeGate.waiting=true
       await wait
     }
     return buf
   })
   if(success||error)result.then(success,error)
   return result
 }
}
async function check(browser,test){
 const p=await browser.newPage({viewport:{width:1340,height:840}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(10000)
 try{
   const deep=test.startsWith('deep'),entry=new URL(url)
   if(deep)entry.searchParams.set('preview','6')
   const delayed=deep?(test==='deep-skip'?'memory':null):test==='normal'?null:'tide'
   await p.addInitScript(observe,{duration,delayed})
   await p.goto(entry.href)
   const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
   const press=key=>p.keyboard.press(key)
   const history=()=>p.evaluate(()=>plays.map(v=>v.name))
   async function play(){
     if(await p.evaluate(()=>port.inspect().preview))await press('KeyW')
     else{
       await press('Space');await settle()
       assert(await p.evaluate(()=>port.inspect().mode==='ready'&&!musicNode),'阿驰回复时尚未开局')
       await press('Space')
     }
     await p.waitForFunction(()=>port.inspect().mode==='play'&&audio?.state==='running')
   }
   async function playing(key){
     await p.waitForFunction(key=>audio?.state==='running'&&musicName===key&&musicNode?.loop&&musicNode.buffer===buffers[key],key)
     const [seconds,channels,sound]=await p.evaluate(()=>{
       const b=musicNode.buffer
       return [b.duration,b.numberOfChannels,Array.from({length:b.numberOfChannels},(_,i)=>{
         const samples=b.getChannelData(i)
         let energy=0
         for(let n=0;n<samples.length;n+=32)energy+=samples[n]**2
         return Math.sqrt(energy*32/samples.length)
       })]
     })
     assert(Math.abs(seconds-duration[key])<.1,key+' 实际循环时长 '+seconds)
     assert.equal(channels,2)
     assert(sound.every(n=>n>.005&&n<.5),key+' 声道音量异常 '+sound)
   }
   async function pause(){
     await press('Escape')
     await settle()
     assert(await p.evaluate(()=>port.inspect().mode==='pause'&&!musicNode))
   }
   const jumpBoss=()=>p.locator('[data-boss="3"]').click()
   const toggle=async()=>{
     const b=await p.locator('main canvas').boundingBox()
     await p.mouse.click(b.x+b.width*99/390,b.y+b.height/2+b.width*148/390)
     await settle()
   }
   if(deep){
     await press('Space')
     assert.equal(await p.evaluate(()=>port.inspect().mode),'ready')
     if(delayed)await p.waitForFunction(()=>decodeGate.waiting)
     else await playing('memory')
     await press('Escape');await playing('trench')
     if(delayed){await p.evaluate(()=>decodeGate.release());await settle()}
     await press('Space');await settle();await press('Space')
     await p.waitForFunction(()=>port.inspect().mode==='play')
     await playing('trench')
     await p.locator('[data-boss="8"]').click();await play();await playing('predator')
     assert.deepEqual(await history(),delayed?['trench','predator']:['memory','trench','predator'])
     assert(await p.evaluate(()=>Object.keys(musicTracks).filter(k=>buffers[k]).length<=2))
     assert.deepEqual(errors,[])
     console.log('PASS offline chapter 2 music',test)
     return
   }
   assert(await p.evaluate(()=>port.inspect().mode==='ready'&&!musicNode))
   await play()
   if(test==='normal'){
     await playing('tide')
     await p.waitForFunction(()=>audio.currentTime-musicStart>.15)
     await pause();await press('Escape');await playing('tide')
     assert(await p.evaluate(()=>plays[1].offset>.1),'继续时应续播主曲')
     await jumpBoss();await play();await playing('battle')
     await pause();await toggle();await press('Escape');await settle()
     assert(await p.evaluate(()=>port.inspect().mode==='play'&&!musicNode),'关闭音乐后不应恢复播放')
     await pause();await toggle();await press('Escape');await playing('battle')
     await p.locator('[data-stage="1"]').click();await play();await playing('tide')
     assert.deepEqual(await history(),['tide','tide','battle','battle','tide'])
   }else{
     await p.waitForFunction(()=>decodeGate.waiting)
     assert.deepEqual(await history(),[])
     if(test==='pause')await pause()
     else{
       await jumpBoss();await play();await playing('battle')
     }
     await p.evaluate(()=>decodeGate.release())
     await settle()
     if(test==='pause'){
       assert.deepEqual(await history(),[],'暂停后解码返回不得开播')
       await press('Escape');await playing('tide')
       assert.deepEqual(await history(),['tide'])
     }else{
       assert.deepEqual(await history(),['battle'],'旧曲解码返回不得抢播或重复启动战斗曲')
       await playing('battle')
     }
   }
   assert.deepEqual(errors,[])
   console.log('PASS offline stereo music',test)
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   for(const test of ['normal','pause','switch','deep','deep-skip'])await check(browser,test)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
