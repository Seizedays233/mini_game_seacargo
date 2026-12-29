'use strict'
// 仅修改内存中的发布页，让测试能读时钟、直达塔底；正式包不暴露这些入口。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
   .replace('if(desktop&&env.wx)return','window.testView={s,draw,lobby,act,buttons:()=>buttons};if(desktop&&env.wx)return')
   .replaceAll('requestAnimationFrame(frame)','void 0')
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const desktop of [false,true]){
   const p=await b.newPage(desktop?{viewport:{width:1390,height:900}}:{viewport:{width:440,height:956},hasTouch:true,isMobile:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('http://test.local/**',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:html}))
   await p.goto('http://test.local/')
   await p.waitForFunction(()=>!!window.testView,null,{timeout:4000}).catch(()=>{throw Error(errors.join(' | ')||'page did not start')})
   const sample=(n=0)=>p.evaluate(n=>{
     const {s,draw,lobby,buttons}=testView
     for(let i=0;i<n;i++)s.tick(1/60)
     draw()
     return [lobby.page()||s.mode,s.cinema.clip||'',s.cinema.time||0,buttons().map(b=>b.id),s.elapsed,s.air]
   },n)
   async function tap(id){
     const xy=await p.evaluate(id=>{
       const {s,buttons,draw}=testView
       draw()
       const a=buttons().find(b=>b.id===id)
       if(!a)throw Error('缺按钮 '+id+' '+s.mode+' '+buttons().map(b=>b.id))
       const r=document.querySelector('main canvas').getBoundingClientRect()
       return [r.x+r.width*(a.x+a.w/2)/390,r.y+r.width*(a.y+a.h/2)/390]
     },id)
     if(desktop)await p.mouse.click(...xy)
     else await p.touchscreen.tap(...xy)
     await sample()
   }
   await tap('consent');await tap('signIn')
   await p.waitForFunction(()=>{testView.draw();return testView.buttons().some(x=>x.id==='filmAuto')},null,{timeout:3000})
   assert.equal((await sample(31))[1],'intro')
   await tap('filmAuto')
   const held=await sample(270)
   assert(held[2]>3&&held[2]<3.9&&held[2]===(await sample(90))[2])
   assert.equal(held[4],0);assert.equal(held[5],100)
   await tap('filmNext');assert.equal((await sample())[2],3.9)
   await tap('filmAuto')
   if(desktop)await p.keyboard.press('Escape');else await sample(1350)
   const prompt=await sample()
   assert.equal(prompt[1],'')
   assert.deepEqual(prompt[3],['check','beginGame','skipIntro'])
   assert.deepEqual(prompt.slice(4),[0,100])
   await tap('skipIntro')
   const begun=await sample()
   assert.equal(begun[1],'')
   assert(['play','rogue','upgrade'].includes(begun[0]),begun)
   for(const [i,name,seconds] of [[4,'home',45],[9,'ending',49]]){
     await p.evaluate(i=>{
       const {s}=testView
       s.unlocked=9
       s.reset(i,false,false,'ready','fresh')
       s.begin();s.tick(1/60)
       if(!s.rogue?.free||!s.rogueInput(-2)||s.rogue.free)throw Error('尾声前的章节强化补选失败')
       s.boss.state='dead'
       Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
       s.tick(1/60)
     },i)
     const r=await sample(73)
     assert.equal(r[0],'win',r);assert.equal(r[1],name)
     await p.waitForFunction(()=>{testView.draw();return testView.buttons().some(x=>x.id==='filmAuto')},null,{timeout:3000})
     for(let j=0;j<seconds;j++)await sample(60)
     const done=await sample(40)
     assert.equal(done[1],'');assert.equal(done[0],'win');assert.equal(done[4],r[4])
     assert(done[3].includes('replayFinale'),done)
     await tap('replayFinale')
     const replay=await sample(70)
     assert.equal(replay[1],name)
     await tap('filmSkip')
     const back=await sample(36)
     assert.equal(back[1],'');assert.equal(back[4],r[4]);assert(back[3].includes('replayFinale'))
   }
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS',desktop?'桌面':'触屏','发布页登录、开场手动/自动、两章收尾、跳过、重温、计时冻结')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
