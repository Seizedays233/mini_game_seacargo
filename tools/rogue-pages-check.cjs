'use strict'
// 直接测试最终 index.html。本地临时账号测试，不加载试玩菜单，不访问真实用户存档。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
   .replace('if(desktop&&env.wx)return','window.v={s,draw,lobby,buttons:()=>buttons};if(desktop&&env.wx)return')
   .replaceAll('requestAnimationFrame(frame)','void 0')
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-component-update','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']})
 try{
  for(const pc of [false,true]){
   const p=await b.newPage(pc?{viewport:{width:1280,height:840}}:{viewport:{width:430,height:932},hasTouch:true,isMobile:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',r=>r.request().url().startsWith('http://test.local/')?r.fulfill({contentType:'text/html;charset=utf-8',body:html}):r.abort())
   await p.goto('http://test.local/?boss=7&gallery=0&upgrades=1&preview=17&desktop=1')
   const frame=(n=0)=>p.evaluate(n=>{
     const {s,lobby,draw}=v
     for(let i=0;i<n;i++)if(lobby.page())s.clock+=1/60;else s.tick(1/60)
     draw()
     return [lobby.page()||s.mode,s.level,s.rogue?.seed||0,s.rogue?.level||0,s.rogue?.cards?.kind||'',s.elapsed,s.cinema.clip||'',s.air,s.runId]
   },n)
   async function tap(id,delay=0){
     const [x,y]=await p.evaluate(id=>{
       v.draw()
       const a=typeof id==='number'?v.s.rogue.buttons.find(x=>x.index===id):v.buttons().find(x=>x.id===id)
       if(!a)throw Error('缺少 '+id+' '+v.s.mode+' '+v.buttons().map(x=>x.id))
       const r=document.querySelector('main canvas').getBoundingClientRect()
       return [r.x+r.width*(a.x+a.w*.5)/390,r.y+r.width*(a.y+a.h*.5)/390]
     },id)
     if(pc)await p.mouse.click(x,y)
     else await p.touchscreen.tap(x,y)
     await frame()
     return frame(delay)
   }
   const digest=()=>p.evaluate(()=>{const {s}=v;return JSON.stringify([s.goal,s.enemies.map(e=>[e.x,e.y]),s.items.map(e=>[e.x,e.y])])})
   const snap=async id=>{if(process.argv[2]&&!pc)await p.locator('main canvas').screenshot({path:path.join(process.argv[2],id+'.png')})}
   await tap('consent');await tap('signIn')
   await p.waitForFunction(()=>!v.lobby.page()&&v.s.cinema.ready(),null,{timeout:5000})
   assert.equal((await frame())[6],'intro')
   await tap('filmSkip')
   const first=await tap('skipIntro')
   assert.equal(first[1],0);assert(first[2]>0)
   const initial=await frame(),map=await digest()
   assert.equal(initial[0],'play')
   await frame(130);await snap('initial')
   if(pc){await p.keyboard.press('b');await frame()}else await tap(-1)
   assert.equal((await frame())[4],'summary')
   await snap('bag')
   if(pc){await p.keyboard.press('b');await frame()}else await tap(-1)
   await tap('pause')
   const old=await frame()
   await tap('map',32);await tap('route-0');await snap('prompt')
   const back=await tap('routeResume',30)
   assert.equal(back[0],'play');assert.equal(old[8],back[8]);assert.equal(first[2],back[2])
   await tap('pause')
   const retry=await tap('reset')
   assert.equal(retry[2],first[2]);assert.equal(await digest(),map)
   await p.reload()
   await p.waitForFunction(()=>v.lobby.page()==='home',null,{timeout:4000})
   await tap('chooseRoutes',30);await tap('route-0')
   const reloaded=await tap('routeResume',30)
   assert.equal(reloaded[2],first[2]);assert.equal(await digest(),map)
   assert.equal(reloaded[6],'','恢复航程时不能重播已跳过的剧情')
   assert.equal(reloaded[0],'play')
   await tap('pause');await tap('map',32);await tap('route-0')
   const fresh=await tap('routeRestart',30)
   assert.notEqual(fresh[2],first[2]);assert.notEqual(await digest(),map)
   if(fresh[6])await tap('filmSkip')
   // 第二章跳关测试只在浏览器内存中放开关卡，用真实选关事件生成新航线。
   await tap('pause');await tap('map',32)
   await p.evaluate(()=>{v.s.unlocked=9})
   await tap('chapterSwitch');await tap('chapter-1');await tap('route-8');await tap('routeRestart',32)
   await p.evaluate(()=>{v.s.advanceRadio();v.s.advanceRadio()})
   const prep=await frame(31)
   assert.equal(prep[4],'star',prep)
   await snap('card')
   const hand=()=>p.evaluate(()=>v.s.rogue.cards.options.map(o=>o.id+'-'+(o.perks?.join(',')??o.branch)))
   const ads=async(cancel=false)=>{
     const before=await hand()
     if(pc)await p.keyboard.press('r')
     else await tap(-3)
     await frame(40)
     assert(await p.evaluate(()=>v.s.adBusy))
     await snap('ad')
     if(pc)await p.keyboard.press('1')
     assert.deepEqual(await hand(),before)
     if(!cancel)await frame(150)
     if(pc){await p.keyboard.press('Enter');await frame()}else await tap(-4)
     assert(!await p.evaluate(()=>v.s.adBusy))
     const after=await hand()
     if(cancel)assert.deepEqual(after,before)
     else{
       if((await frame())[4]==='evo'){
         assert.equal(new Set(after).size,3)
         assert(after.some(k=>!before.includes(k)))
       }else assert(!after.some(k=>before.includes(k)))
       assert(!await p.evaluate(()=>v.s.rogueInput(-3)))
       await snap('refreshed')
     }
   }
   await ads(true);await ads()
   assert.equal((await frame())[5],prep[5])
   // 第二章第 4 关补选前 3 关的累计上限。四把枪中至少一把会达到 3 星。
   const bonus=10
   for(let n=0;n<bonus;n++){
     const i=await p.evaluate(()=>{const r=v.s.rogue
       return r.cards.options.map((o,i)=>({i,n:r.guns[o.id].stars})).sort((a,b)=>b.n-a.n)[0].i})
     if(pc){await p.keyboard.press(String(i+1));await frame(18)}else await tap(i,18)
     if((await frame())[4]==='evo')break
   }
   assert.equal((await frame())[4],'evo')
   await snap('evo')
   await ads()
   if(pc){await p.keyboard.press('f');await frame(2)}else await tap(-2,2)
   const armed=await frame()
   assert.equal(armed[0],'play');assert.equal(armed[3],bonus);assert.equal(armed[2],prep[2])
   await tap('pause');const same=await tap('reset')
   assert.equal(same[2],armed[2]);assert.equal(same[3],bonus)
   assert.deepEqual(errors,[])
   console.log('PASS',pc?'桌面':'触屏','发布页正式档、第一次开局、暂停续玩、重试同图、刷新恢复、重开换图、升星进阶、补选恢复')
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
