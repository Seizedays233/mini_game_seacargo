'use strict'
// 测试 GitHub Pages 实际发布的单文件。所有请求都在测试浏览器内拦截。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {bossLevels}=require('../minigame/archive')
const root='https://seizedays233.github.io/mini_game_seacargo/'
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
 .replace('if(desktop&&env.wx)return','window.trialView={s,lobby};if(desktop&&env.wx)return')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']})
 try{
  for(const pc of [true,false]){
   const p=await browser.newPage(pc?{viewport:{width:1280,height:840}}:{viewport:{width:390,height:844},hasTouch:true,isMobile:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',r=>r.request().url().startsWith(root)?r.fulfill({contentType:'text/html;charset=utf-8',body:html}):r.abort())
   const storage=()=>p.evaluate(()=>Object.entries(localStorage).sort())
   await p.goto(root+'?boss=7&gallery=0&desktop=1&preview=4')
   assert.equal(await p.evaluate(()=>trialView.lobby.page()),'login')
   await p.evaluate(()=>localStorage.setItem('seacargo-play-harbor-account-demo',JSON.stringify({open:2,started:1})))
   const normal=await storage()
   for(const q of ['?gallery=1','?full=1']){
     await p.goto(root+q)
     await p.waitForFunction(()=>window.trialView?.lobby.page()==='home',null,{timeout:4500})
     const info=await p.evaluate(()=>{
       const {s}=trialView,shop=requireLocal('./workshop')
       const complete=requireLocal('./collection').albums.every((list,i)=>s.progress(i,false).found===list.length)
       const bosses=requireLocal('./archive').bossLevels.every(i=>s.bossMet[i]&&s.bossRecords[i]?.kills>0)
       const enemies=requireLocal('./enemy-file').thresholds.every((n,i)=>s.enemyCounts[i]>=n)
       const weapons=s.weapons.every((_,i)=>requireLocal('./arsenal').unlocked(s,i))
       const start=shop.total(s)-shop.cost(shop.read(s).levels)
       shop.change(s,'up',0)
       return [s.keyboard,s.unlocked,complete,bosses,enemies,weapons,start,shop.cost(shop.read(s).levels)>0,
         !!s.account.get('consent'),!!document.querySelector('.desk')]
     })
     assert.deepEqual(info,[pc,17,true,true,true,true,100000,true,false,false])
     assert.deepEqual(await storage(),normal)
   }
   for(const id of bossLevels){
     await p.goto(root+'?boss='+(id+1))
     const start=await p.evaluate(()=>{
       const {s,lobby}=trialView
       return [s.keyboard,s.level,s.previewBoss,s.boss?.state,s.boss?.active,!!lobby.page(),s.air]
     })
     assert.deepEqual(start,[pc,id,true,'fight',true,false,100])
     const r=await p.locator('main canvas').boundingBox()
     if(pc)await p.keyboard.down('a')
     else{
       // 触屏布局也接收主指针拖动，用左摇杆开始实战。
       await p.mouse.move(r.x+r.width*.2,r.y+r.height*.91)
       await p.mouse.down()
       await p.mouse.move(r.x+r.width*.2,r.y+r.height*.85,{steps:3})
     }
     await p.waitForFunction(()=>trialView.s.mode==='play',null,{timeout:2500})
     if(pc)await p.keyboard.up('a')
     else await p.mouse.up()
     assert.deepEqual(await storage(),normal)
   }
   await p.goto(root+'?boss=18&kit=tea&phase=3&move=gaiwan&pierce=1&gallery=1')
   assert.deepEqual(await p.evaluate(()=>{
     const {s}=trialView
     return [s.level,s.boss.phase,s.rogue.level,s.guns[s.weapon],s.boss.previewMove]
   }),[17,3,24,2,'gaiwan'])
   assert.deepEqual(await storage(),normal)
   await p.goto(root)
   assert.equal(await p.evaluate(()=>trialView.lobby.page()),'login')
   assert.deepEqual(await storage(),normal)
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS',pc?'键鼠':'触屏','全档、六场首领、盖婶终战配装及普通档隔离')
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
