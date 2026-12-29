'use strict'
// 用同一浏览器反复冷启动。只在内存副本读取运行状态，测试档案留在临时浏览器中。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const root='http://127.0.0.1:8766/'
const pageSource=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
  .replace('if(desktop&&env.wx)return','window.firstCheck={s,lobby,buttons:()=>buttons};if(desktop&&env.wx)return')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await browser.newPage({viewport:{width:1370,height:900}})
   p.setDefaultTimeout(5000)
   const errors=[]
   p.on('pageerror',err=>errors.push(err.message))
   await p.route(root+'**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:pageSource}))
   const sample=()=>p.evaluate(()=>{
     const {s,lobby,buttons}=firstCheck
     return {screen:lobby.page()||s.mode,film:s.cinema.clip,lesson:s.lesson,air:s.air,elapsed:s.elapsed,
       seed:s.rogue?.seed,training:s.rogue?.trainingPath,started:+s.account.load('started')||0,
       buttons:buttons().map(b=>b.id)}
   })
   async function wait(id){
     await p.waitForFunction(k=>window.firstCheck?.buttons().some(b=>b.id===k),id)
       .catch(async e=>{throw Error('等待 '+id+' 超时 '+JSON.stringify(await sample())+' '+errors.join(' '),{cause:e})})
   }
   async function tap(id){
     await wait(id)
     const xy=await p.evaluate(k=>{
       const b=firstCheck.buttons().find(v=>v.id===k)
       const r=document.querySelector('main canvas').getBoundingClientRect()
       return [r.x+(b.x+b.w/2)*r.width/390,r.y+(b.y+b.h/2)*r.width/390]
     },id)
     await p.mouse.click(...xy)
   }
   async function logIn(query){
     await p.goto(root+'?desktop=1&'+query)
     await tap('consent');await tap('signIn')
   }
   async function home(){
     await p.reload();await wait('depart')
     const state=await sample()
     assert.equal(state.screen,'home');assert(!state.film)
   }
   await logIn('firstRun=1')
   await wait('filmAuto')
   const start=await sample()
   assert.equal(start.film,'intro');assert.equal(start.started,1)
   assert(start.seed);assert(!start.buttons.includes('beginGame'))
   await home();await tap('depart');await wait('filmAuto')
   assert.equal((await sample()).seed,start.seed)
   await tap('filmSkip');await wait('beginGame')
   const prompt=await sample()
   assert(!prompt.film);assert.equal(prompt.air,100);assert.equal(prompt.elapsed,0)
   await home();await tap('depart');await wait('beginGame')
   await tap('beginGame');await wait('pause')
   const training=await sample()
   assert.equal(training.lesson,'move');assert(training.training);assert.equal(training.seed,start.seed)
   await home();await tap('depart');await wait('pause')
   assert.equal((await sample()).lesson,'move')
   assert.equal((await sample()).seed,start.seed)
   await logIn('firstRun=2')
   await tap('filmSkip');await tap('skipIntro');await wait('pause')
   const skip=await sample()
   assert(!skip.lesson&&!skip.training&&skip.seed)
   await home();await tap('depart');await wait('pause')
   assert.equal((await sample()).seed,skip.seed)
   await home();await tap('chooseRoutes');await tap('route-0');await tap('routeRestart')
   await wait('filmAuto');await tap('filmSkip');await wait('pause')
   assert.notEqual((await sample()).seed,skip.seed)
   await p.goto(root+'?desktop=1&firstRun=1');await tap('depart');await wait('pause')
   assert.equal((await sample()).seed,start.seed)
   await logIn('relic=port-gull-stamp')
   await wait('relicBack');assert.equal((await sample()).started,0)
   await tap('relicBack');await wait('depart')
   await p.goto(root+'?desktop=1');await wait('filmAuto')
   await p.goto(root+'?tutorial=1');await wait('beginGame')
   assert(!(await sample()).film)
   assert.deepEqual(errors,[])
   console.log('PASS 首登开场、中断回主菜单、继续教学、跳过、重开、独立档案、藏品分享与直达教学')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
