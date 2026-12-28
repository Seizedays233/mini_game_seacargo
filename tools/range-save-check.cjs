'use strict'
// 在临时项目中迁移旧版浏览器数据，重启服务后换一个全新的浏览器上下文验证。
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events'),{setTimeout:wait}=require('node:timers/promises')
const {chromium}=require('playwright'),{start}=require('./range.cjs')
;(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'range-save-')),file=path.join(root,'.studio','range.json')
 const errors=[]
 let browser,server
 async function open(legacy){
   server=start(0,root)
   await once(server,'listening')
   const url='http://127.0.0.1:'+server.address().port+'/'
   const context=await browser.newContext({serviceWorkers:'block'})
   const page=await context.newPage()
   page.setDefaultTimeout(6000)
   page.on('pageerror',e=>errors.push(e.message))
   await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
   if(legacy)await page.addInitScript(data=>localStorage.setItem('seacargo.range.v1',JSON.stringify(data)),legacy)
   await page.goto(url)
   await page.locator('#guns button').first().waitFor()
   return page
 }
 async function disk(test){
   for(let i=0;i<120;i++){
     const saved=fs.existsSync(file)&&JSON.parse(fs.readFileSync(file,'utf8'))
     if(saved&&test(saved))return saved
     await wait(50)
   }
   assert.fail('未收到预期的靶场落盘结果 '+test)
 }
 try{
   browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-component-update','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
   const draft={id:4,params:{'weapon.4.damage':11},plans:Array.from({length:7},()=>({cards:[],evos:[]})),player:{x:134,y:210},targets:[[-1,378,215]],mortal:false}
   const cards=[[0],[1],[2],[0],[1],[3],[0],[1],[4]]
   draft.plans[1]={cards,evos:[0,7,11]}
   draft.plans[6]={cards,evos:[6,9,12]}
   const first=await open({draft,saves:[{name:'原来的方案',model:draft}]})
   const old=await disk(x=>x.store.saves.length===1&&x.store.draft.params['weapon.4.damage']===11)
   assert.equal(old.store.saves[0].name,'原来的方案')
   for(const model of [old.store.draft,old.store.saves[0].model]){
     assert.deepEqual(model.plans[1],{cards,evos:[0,null,11]})
     assert.deepEqual(model.plans[6].evos.slice(1),[null,12])
   }
   assert.deepEqual(old.store.draft.plans[6].cards[0],[0,8])
   assert.deepEqual(old.builds.filter(b=>b.routes.length).map(b=>b.routes[1]),['待选择','待选择'])
   console.log('PASS 已移除的联动只腾出旧进阶位，其他星级、进阶、参数及方案保留')
   const field=(p,key)=>p.locator('input[type=number][data-key="'+key+'"]')
   const set=async(key,n)=>{const el=field(first,key);await el.fill(String(n));await el.press('Enter')}
   await set('lab.4.cone',46)
   await first.click('[data-weapon="3"]')
   await set('weapon.3.blast',112)
   await first.click('[data-level="3"]')
   await first.click('[data-tab="perks"]')
   await first.selectOption('[data-card="0"][data-place="1"]','7')
   await first.click('[data-tab="evos"]')
   await first.selectOption('[data-route="0"]','2')
   const changed=await disk(x=>x.changes.length>=3&&x.store.draft.plans[3].evos[0]===2)
   assert.notEqual(changed.revision,old.revision)
   assert(changed.updatedAt&&changed.builds.length)
   assert(changed.changes.some(c=>c.key==='lab.4.cone'&&c.from!==c.to&&c.to===46))
   assert(changed.changes.some(c=>c.key==='weapon.3.blast'&&c.from!==c.to&&c.to===112))
   assert(changed.derived.some(c=>c.key==='weapon.4.spread'&&c.to===46/6))
   await first.click('#showChanges')
   const summary=await first.locator('#popup').innerText()
   assert(summary.includes('散射总角度')&&summary.includes('声波扩散半径')&&summary.includes('7.667')&&summary.includes('冲刺加急'))
   await first.click('#close')
   await first.click('#save');await first.fill('#name','双枪对照');await first.click('#confirm')
   const named=await disk(x=>x.store.saves.length===2)
   assert.deepEqual(named.store.saves[0].model.plans[3].cards[0],[0,7])
   await first.close();await new Promise(resolve=>server.close(resolve))
   console.log('PASS 旧版草稿与方案迁移、自动落盘、多枪差异和命名方案')
   const next=await open()
   assert.equal(await field(next,'weapon.3.blast').inputValue(),'112')
   assert.deepEqual(await next.evaluate(()=>[build().cards[0],build().evos,s.enemies.length,s.p.x]),[[0,7],[2],1,134])
   await next.click('#defaults');await next.click('#confirm')
   await next.click('[data-weapon="4"]')
   assert.equal(await field(next,'lab.4.cone').inputValue(),'46')
   await next.click('#defaults');await next.click('#confirm')
   await disk(x=>!x.changes.length&&x.store.saves.length===2&&!x.store.draft.plans[3].cards.length)
   await next.click('#library')
   assert.equal(await next.locator('.saved b').first().textContent(),'双枪对照')
   await next.click('[data-del="0"]');await next.click('[data-del="0"]')
   await disk(x=>x.store.saves.length===1&&x.store.saves[0].name==='原来的方案'&&!x.changes.length)
   await next.click('#close')
   console.log('PASS 服务重启、新浏览器恢复、默认值消除差异和删除方案')
   const other=await next.context().newPage()
   other.on('pageerror',e=>errors.push(e.message))
   other.setDefaultTimeout(6000)
   await other.goto(next.url())
   await next.bringToFront()
   await field(next,'weapon.4.damage').fill('22')
   const latest=await disk(x=>x.store.draft.params['weapon.4.damage']===22)
   await other.bringToFront()
   await field(other,'weapon.4.damage').fill('35')
   await other.waitForFunction(()=>document.getElementById('local').textContent==='未写入项目')
   assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).revision,latest.revision)
   await other.reload()
   const recovered=await disk(x=>x.store.saves.some(v=>v.model.params['weapon.4.damage']===35))
   assert.equal(recovered.store.draft.params['weapon.4.damage'],22)
   await other.close()
   assert.deepEqual(errors,[])
   console.log('PASS 旧窗口不覆盖新草稿，重载后将旧窗口改动保留为额外方案')
 }finally{
   await browser?.close()
   if(server?.listening){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
   if(fs.existsSync(file))fs.unlinkSync(file)
   if(fs.existsSync(path.dirname(file)))fs.rmdirSync(path.dirname(file))
   fs.rmdirSync(root)
 }
})().catch(e=>{console.error(e);process.exitCode=1})
