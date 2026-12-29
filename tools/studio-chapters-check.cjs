'use strict'
// 用临时项目验证新版页面读取两种关卡响应，都不接触实际创作台草稿。
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events'),{chromium}=require('playwright'),{start}=require('./studio/server.cjs')
;(async()=>{
 const temp=fs.realpathSync(os.tmpdir()),root=fs.mkdtempSync(path.join(temp,'sea-chapters-'))
 fs.mkdirSync(path.join(root,'minigame'))
 fs.writeFileSync(path.join(root,'minigame/studio-data.json'),'{}')
 const server=start(0,root)
 let browser
 try{
   await once(server,'listening')
   const url='http://127.0.0.1:'+server.address().port+'/'
   browser=await chromium.launch({channel:'chrome',headless:true})
   for(const variant of ['legacy','current','future']){
     const future=variant==='future'
     const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     if(variant!=='current')await p.route(url+'api/state',async r=>{
       const data=await (await r.fetch()).json()
       // 模拟新增一章，2 个关卡和 1 种小怪。后端尚未提供新章标签及首领标识。
       if(future){
         for(const number of [1,2])data.stages.push({...data.stages[0],level:data.stages.length,chapter:'新增章节',number})
         const idx=data.units.length
         data.units.push(['新增小怪',100])
         data.fields.push({...data.fields.find(f=>f.key==='book.enemy.0.tip'),typeId:idx,entity:'新增小怪',key:'book.enemy.'+idx+'.tip',level:18})
       }
       data.stages=data.stages.map(({chapterId,chapterLabel,phases,...stage})=>stage)
       await r.fulfill({json:data})
     })
     await p.route(url+'play?*',r=>r.fulfill({contentType:'text/html',body:''}))
     const action=id=>p.locator('[data-act="'+id+'"]')
     const shelf=async(ch,count)=>{
       const name='第'+'一二三四'[ch-1]+'章'
       await action('shelfChapter').filter({hasText:name}).waitFor({timeout:5000})
       assert.equal(await p.locator('#shelf [data-asset]').count(),count)
     }
     await p.goto(url)
     await shelf(1,5)
     assert.equal(await p.locator('#rail .chapter').count(),future?4:3)
     assert.equal(await p.locator('#rail .stage').count(),future?20:18)
     assert.equal(await p.locator('#rail .stage svg').count(),6)
     for(const [ch,n] of [[2,5],[3,2],...(future?[[4,1]]:[]),[1,5]]){await action('shelfChapter').click();await shelf(ch,n)}
     await action('stage:5').click();await shelf(2,5)
     await action('stage:13').click();await shelf(3,2)
     assert.equal(await p.locator('.stageTitle span').innerText(),'3-4')
     await action('preview').click()
     await p.selectOption('#mode','boss')
     assert.equal(await p.locator('#phase option').count(),3)
     await p.selectOption('#playLevel','17')
     assert.equal(await p.locator('#phase option').count(),4)
     assert.deepEqual(errors,[])
     await p.close()
   }
   console.log('PASS 新旧关卡响应、18 关分章、素材切换、6 个首领入口与第三章阶段数')
 }finally{
   await browser?.close()
   server.close()
   if(path.dirname(root)===temp&&path.basename(root).startsWith('sea-chapters-'))fs.rmSync(root,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
