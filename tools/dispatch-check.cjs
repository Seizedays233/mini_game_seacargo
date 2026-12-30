'use strict'
// 从真实画布取字，验证手动翻页、移动转自动、两秒停留和正常战斗输入。
const {courier,routes}=require('../minigame/voyage')
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const html=fs.readFileSync(require('./preview-paths.cjs').demo,'utf8')
    .replace('if(desktop&&env.wx)return','window.dive=s;window.paint=draw;if(desktop&&env.wx)return')
    .replaceAll('requestAnimationFrame(frame)','void 0')
  for(const [width,height,desktop] of [[320,568,false],[390,844,false],[1440,900,true]]){
   const p=await b.newPage({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop})
   const errors=[]
   p.on('pageerror',err=>errors.push(err.message))
   // 拦截本地测试网址，保留成品的审关参数解析和隔离存档逻辑。
   await p.route('http://review.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
   await p.goto('http://review.test/?preview=1&seed=123451'+(desktop?'&desktop=1':''))
   await p.evaluate(name=>{
     const s=window.dive,ctx=document.querySelector('main canvas').getContext('2d'),raw=ctx.fillText
     s.unlocked=s.routes.length-1;s.chosen=true;s.guide=false
     // 走真实的补选和重试流程，让每次电台演练都从已整备的舱内出发，移动时不被抽卡打断。
     const notices=requireLocal('./feature-notices')
     window.rehearse=i=>{
       s.reset(i);s.cinema.stop()
       if(s.rogue.free){
         s.begin();s.tick(0)
         if(!s.rogueInput(-2)||s.rogue.free)throw Error('自动分配失败 '+i)
         s.reset(i,false,false,'ready','retry');s.cinema.stop()
         if(s.rogue.free)throw Error('重试未保留出发配装 '+i)
       }
       for(let item=notices.pending(s);item;item=notices.pending(s))notices.acknowledge(s,item)
     }
     let words=[]
     ctx.fillText=function(str,x,y,...args){
       if(str===name||str==='邮局调度员 · 阿波'||[...s.route.call,...s.route.reply].some(v=>v.startsWith(str))){
         if(x+this.measureText(str).width>362)throw Error('通信越界 '+str)
         words.push({str,x,y,font:this.font})
       }
       raw.call(this,str,x,y,...args)
     }
     window.step=(n=0)=>{
       while(n-->0)s.tick(1/60)
       words=[];window.paint()
       return {words,air:s.air,time:s.elapsed,mode:s.mode,fired:s.fired,dash:s.dashes}
     }
   },courier.name)
   const step=(n=0)=>p.evaluate(n=>step(n),n)
   const canvas=p.locator('main canvas'),rect=await canvas.boundingBox()
   const tap=async()=>{
     const a=[rect.x+rect.width*.5,rect.y+rect.width*.32]
     if(desktop)await p.mouse.click(...a)
     else await p.touchscreen.tap(...a)
   }
   const snap=async suffix=>{
     if(process.argv.includes('--screens'))await canvas.screenshot({path:'测试/开场通信-'+width+'-'+suffix+'.png'})
   }
   const check=(v,speaker,rows,partial=false)=>{
     assert.equal(v.mode,'ready');assert.equal(v.air,100);assert.equal(v.time+v.fired+v.dash,0)
     assert.equal(v.words[0]?.str,speaker)
     const text=v.words.slice(1).map(w=>w.str)
     if(partial){
       const prefix=text.join('')
       assert(prefix.length>0&&prefix.length<rows.join('').length&&rows.join('').startsWith(prefix))
     }else assert.deepEqual(text,rows)
   }
   for(let i=0;i<routes.length;i++){
     const [call,reply]=await p.evaluate(i=>{rehearse(i);step();return [dive.route.call,dive.route.reply]},i)
     assert.deepEqual([call,reply],[routes[i].call,routes[i].reply])
     if(i===5||i===10){
       const n=require(i===5?'../minigame/photo-story':'../minigame/tea-story').intro.length
       for(let k=0;k<n;k++){
         assert.equal(await p.evaluate(()=>dive.dock.photoIntro),k)
         const v=await step(25)
         assert.equal(v.mode,'ready');assert.equal(v.air,100);assert.equal(v.time,0)
         await tap()
       }
       assert.equal(await p.evaluate(()=>dive.dock.photoIntro),-1)
     }
     if(i===3){
       await tap()
       assert.deepEqual((await step(80)).words,[])
       await step(15)
     }
     const sender='邮局调度员 · 阿波'
     const first=await step(1);check(first,sender,call,true)
     const progress=await step(10);check(progress,sender,call,true)
     assert(progress.words[1].str.length>first.words[1].str.length)
     await p.evaluate(()=>{dive.pause();step(120);dive.resume()})
     assert.deepEqual(await step(),progress,'暂停不能推进打字')
     if(desktop){
       await p.keyboard.press('Shift')
       await p.mouse.click(rect.x+120,rect.y+290,{button:'right'})
     }
     await p.evaluate(()=>{
       port.down(9,100,250);port.motion(9,100,170);port.up(9,100,250)
       port.down(10,110,250);port.up(10,110,250,true)
     })
     const full=await step(100);check(full,sender,call)
     assert.deepEqual(await step(480),full,'等待不能自动换人')
     if(i===0||i===4)await snap((i+1)+'-阿波')
     await tap()
     const answer=await step(6);check(answer,courier.name,reply,true)
     for(const j of [0,1]){
       assert.equal(answer.words[j].x,full.words[j].x)
       assert.equal(answer.words[j].y,full.words[j].y)
     }
     check(await step(480),courier.name,reply)
     if(i===0||i===4)await snap((i+1)+'-阿驰')
     await tap()
     const start=await step()
     assert.deepEqual(start,{words:[],time:0,air:100,mode:'play',fired:0,dash:0})
     const after=await step(100)
     // 已开局但还在补给舱内，计时开始，舱内仍持续供氧。
     assert(after.time>0&&after.air===100&&after.fired===0&&after.dash===0&&!after.words.length,JSON.stringify(after))
     // 各关均从第一句中途出发，自动电台须保持相同坐标和字号。
     await p.evaluate(i=>{
       rehearse(i)
       if(i===5||i===10)dive.advanceRadio(true)
       if(i===3)step(95)
       step(5);dive.move(dive.home.ux,dive.home.uy);dive.move(0,0)
     },i)
     const auto=await step(110)
     assert.equal(auto.mode,'play')
     assert.deepEqual(auto.words,full.words)
     assert.deepEqual(auto.words.slice(1).map(t=>t.str),call)
     const answerAuto=await step(160)
     assert.equal(answerAuto.words[0]?.str,courier.name)
     assert.deepEqual(answerAuto.words.slice(1).map(t=>t.str),reply)
     assert.deepEqual((await step(240)).words,[])
   }
   await p.evaluate(()=>{rehearse(1);step()})
   if(desktop)await p.keyboard.press('Space');else await tap()
   check(await step(),courier.name,routes[1].reply,true)
   if(desktop)await p.keyboard.press('Enter');else await tap()
   assert.equal((await step()).mode,'play','字还没打完也能点两次直接出发')
   // 第一段读完才移动，停留应从移动时算起。松开摇杆仍继续自动播放。
   const steer=async on=>{
     if(desktop)return on?p.keyboard.down('KeyW'):p.keyboard.up('KeyW')
     const x=rect.width*79/390,y=rect.height-rect.width*75/390
     await p.evaluate(([x,y,on])=>{
       if(on){port.down(15,x,y);port.motion(15,x,y-40)}
       else port.up(15,x,y-40)
     },[x,y,on])
   }
   const sender='邮局调度员 · 阿波'
   const before=await p.evaluate(()=>{rehearse(1);step(200);return dive.p.y})
   await steer(true)
   const walking=await step(18)
   assert.equal(walking.mode,'play');assert(walking.time>0)
   assert.equal(walking.words[0]?.str,sender)
   assert(await p.evaluate(y=>dive.p.y<y-5,before))
   await steer(false)
   await p.evaluate(()=>{dive.pause();step(180);dive.resume()})
   assert.equal((await step(101)).words[0]?.str,sender)
   assert.equal((await step(1)).words[0]?.str,courier.name)
   const replyTime=await p.evaluate(()=>window.dive.dock.radio)
   assert.equal(replyTime,0)
   const full=await p.evaluate(()=>{
     for(let i=0;i<180;i++){
       const frame=step(1)
       if(frame.words.slice(1).map(t=>t.str).join('')===dive.route.reply.join(''))return true
     }
   })
   assert(full)
   assert.equal((await step(119)).words[0]?.str,courier.name)
   assert.deepEqual((await step(1)).words,[])
   // 第二段出字期间直接走，不回到第一段，右摇杆/鼠标照常开火。
   await p.evaluate(()=>{rehearse(1);step()})
   await tap()
   const partial=await step(5)
   await steer(true)
   if(desktop){
     await p.mouse.move(rect.x+rect.width*.5,rect.y+rect.height*.4)
     await p.mouse.down()
   }else await p.evaluate(w=>{const y=innerHeight-w*75/390;port.down(16,w*.8,y);port.motion(16,w*.8,y-48)},rect.width)
   const shooting=await step(19)
   assert.equal(shooting.mode,'play');assert(shooting.fired>0)
   assert.equal(shooting.words[0]?.str,courier.name)
   assert(shooting.words[1].str.length>partial.words[1].str.length)
   if(desktop)await p.mouse.up()
   else await p.evaluate(()=>port.up(16,0,0))
   await steer(false)
   assert.deepEqual((await step(200)).words,[])
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS',width,height,routes.length,'关逐字、手动翻页、暂停、靠泊、移动转自动保持原尺寸、两秒停留和射击')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
