'use strict'
// node tools/upgrade-lab-check.cjs。用临时浏览器上下文和内存路由验证同一来源下的普通档、升级档和临时图鉴档，不访问实际端口。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const origin='http://127.0.0.1:8766/',lab=origin+'?upgrades=1',gallery=origin+'?gallery=1'
const empty=Array(require('../minigame/workshop').parts.length).fill(0)
const {albums}=require('../minigame/collection')
const items=albums.flat(),itemIds=items.map((_,i)=>i),rareIds=itemIds.filter(i=>items[i].rarity==='稀有')
const enemyIds=[0,1,2,4,3,5,6,7,8,9,10,11]
const {bossLevels}=require('../minigame/archive')
const {thresholds}=require('../minigame/enemy-file')
const {chapterOf}=require('../minigame/chapters')
async function main(){
 const html=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
   .replace('if(desktop&&env.wx)return','window.labView={s,draw,lobby,buttons:()=>buttons};if(desktop&&env.wx)return')
   .replaceAll('requestAnimationFrame(frame)','void 0')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await browser.newPage({viewport:{width:1430,height:910},serviceWorkers:'block'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',r=>r.request().url().split('?')[0]===origin?
     r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort())
   const page=()=>p.evaluate(()=>labView.lobby.page())
   const snap=async name=>{
     if(process.argv.includes('--screens'))await p.locator('main canvas').screenshot({
       path:path.join(__dirname,'../测试','全收集-'+name+'.png')
     })
   }
   // 页面帧循环已冻结。首帧触发吊牌动画，再推进绘制时钟，按停稳后的实际热区操作。
   const settle=()=>p.evaluate(()=>{
     const {s,draw}=labView
     draw();s.clock+=.6;draw()
   })
   async function click(name){
     await settle()
     const xy=await p.evaluate(id=>{
       const {buttons}=labView
       const b=buttons().find(b=>b.id===id)
       if(!b)throw Error('找不到 '+id+'，可点击 '+buttons().map(b=>b.id))
       const {x,y,width}=document.querySelector('main canvas').getBoundingClientRect()
       return [x+(b.x+b.w/2)*width/390,y+(b.y+b.h/2)*width/390]
     },name)
     await p.mouse.click(...xy)
     await settle()
   }
   // 按画面上从左到右、从上到下的热区核对条目。点击用的是全局编号，不是当前页下标。
   const visible=prefix=>p.evaluate(prefix=>labView.buttons()
     .filter(b=>b.id.startsWith(prefix)&&/^\d+$/.test(b.id.slice(prefix.length)))
     .sort((a,b)=>a.y-b.y||a.x-b.x).map(b=>+b.id.slice(prefix.length)),prefix)
   async function shelf(prefix,ids){
     assert.deepEqual(await visible(prefix),ids)
     assert.deepEqual(await visible('cabSort'),[0,1,2])
     assert.match((await state()).labels,/32\s*\/\s*32/)
     assert(!await p.evaluate(()=>labView.buttons().some(b=>/^(cabChapter|cabLevel|album\d)/.test(b.id))))
   }
   async function signIn(){
     await click('consent');await click('signIn')
     await p.waitForFunction(()=>labView.lobby.page()==='home',null,{timeout:5000})
   }
   async function chooseChapter(i){
     await click('chapterSwitch')
     assert.deepEqual(await visible('chapter-'),[0,1,2])
     assert.deepEqual(await visible('route-'),[],'章节弹框不能点穿到列表')
     await click('chapter-'+i)
   }
   const state=()=>p.evaluate(()=>{
     const {s,draw}=labView,shop=requireLocal('./workshop'),plan=shop.read(s)
     const {thresholds}=requireLocal('./enemy-file')
     const ctx=document.querySelector('main canvas').getContext('2d'),fill=ctx.fillText,labels=[]
     const home=labView.lobby.page()==='home',badge={}
     try{
       ctx.fillText=function(text,x,y,...rest){
         labels.push(String(text))
         if(home&&(text==='津贴'||/^\d{5,6}$/.test(text))){
           // fillText 和按钮用同一套 390 宽逻辑坐标。字形边界已考虑当前字体、粗细、对齐和基线。
           const m=this.measureText(text)
           badge[text]={left:x-m.actualBoundingBoxLeft,right:x+m.actualBoundingBoxRight,
             top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent}
         }
         return fill.call(this,text,x,y,...rest)
       }
       draw()
     }
     finally{ctx.fillText=fill}
     if(home)badge.button=labView.buttons().filter(b=>b.id==='garage').sort((a,b)=>a.y-b.y)[0]
     return {
       user:s.account.user,desktop:s.keyboard,demo:s.account.demo,preview:s.previewRun,
       open:s.unlocked,found:s.routes.map((_,i)=>s.progress(i,false).found),
       enemies:thresholds.map((n,i)=>s.enemyCounts[i]>=n),
       guns:s.weapons.map((_,i)=>requireLocal('./arsenal').unlocked(s,i)),
       bosses:requireLocal('./archive').bossLevels.map(i=>s.bossMet[i]&&s.bossRecords[i]?.kills>0),
       hidden:[s.crabMail,s.queenDrop],plugins:shop.plugins.map((_,i)=>shop.unlocked(s,i)),
       levels:plan.levels,mods:plan.mods,total:shop.total(s),available:shop.total(s)-shop.cost(plan.levels),
       labels:labels.join(' '),badge:home?badge:null
     }
   })
   async function checkLab(levels,amount){
     const s=await state()
     assert(s.desktop&&s.demo&&s.user&&!s.preview,'改装测试应使用本机模拟账号和普通大厅')
     assert.equal(s.open,albums.length-1);assert.deepEqual(s.found,albums.map(list=>list.length))
     assert.deepEqual(s.enemies,thresholds.map(()=>true))
     assert.deepEqual(s.guns,Array(7).fill(true))
     assert.deepEqual(s.bosses,bossLevels.map(()=>true));assert.deepEqual(s.hidden,[true,true])
     assert.deepEqual(s.plugins,[true,true,true]);assert.deepEqual(s.levels,levels)
     assert.equal(s.total,100000);assert.equal(s.available,amount)
     assert(s.labels.includes(String(amount)),'画面未显示实际余额 '+amount+'，当前文字 '+s.labels)
     if(s.badge){
       const {button:b,津贴:title}=s.badge,value=s.badge[amount]
       assert(b&&title&&value,'首页需绘制津贴名称、余额和改装入口')
       for(const r of [title,value]){
         assert(r.left>=b.x&&r.right<=b.x+b.w&&r.top>=b.y&&r.bottom<=b.y+b.h,
           '津贴文字超出首页上方改装按钮 '+JSON.stringify(s.badge))
       }
       const gap=value.left-title.right
       assert(gap>=5,'首页津贴与 '+amount+' 仅相隔 '+gap+' 逻辑像素，应至少留出 5 像素')
       console.log('PASS 首页津贴 '+amount+' 间距 '+gap.toFixed(2)+' 逻辑像素，文字无越界')
     }
   }
   await p.goto(lab)
   assert.equal(await page(),'home')
   assert.equal(await p.evaluate(()=>labView.s.account.get('consent')),null,'测试档不能代玩家勾选隐私协议')
   await checkLab(empty,100000)
   await click('cabinet')
   await shelf('cabItem',itemIds.slice(0,12))
   await snap('藏品柜')
   await click('cabItem2')
   assert.match((await state()).labels,/黄铜邮戳.*普通.*已入柜.*今年，他备了两盒。.*分享给好友/)
   await snap('黄铜邮戳')
   await click('cabNext')
   assert.match((await state()).labels,/珊瑚窄峡.*潮汐手记/)
   await click('cabBack');await click('cabBack')

   await click('library');await click('tab3')
   await shelf('relicSlot',itemIds.slice(0,12))
   await snap('图鉴')
   await click('relicSlot3')
   assert.match((await state()).labels,/珊瑚窄峡.*潮汐手记.*已入柜.*十七种笔迹/)
   await click('cabBack')
   await click('relicSlot6')
   assert.match((await state()).labels,/未送达的信.*稀有.*已入柜.*二十七个/)
   await snap('未送达的信')
   await click('cabBack');await click('cabMore')
   await shelf('relicSlot',itemIds.slice(12,24))
   await click('relicSlot12');await click('cabNext')
   assert.match((await state()).labels,/雪里的鱼群.*已入柜/)
   await click('cabBack');await click('cabSort2')
   assert.equal(rareIds.length,7)
   const rarePage=rareIds.concat(itemIds.filter(i=>!rareIds.includes(i))).slice(0,12)
   await shelf('relicSlot',rarePage)
   await click('relicSlot6');await click('cabNext')
   assert.match((await state()).labels,/缺齿小梳.*稀有.*已入柜/)
   await click('cabBack');await click('closebook')
   await click('cabinet');await shelf('cabItem',rarePage)
   await click('cabMore')
   const nextPage=await visible('cabItem')
   await click('cabBack');await click('library');await click('tab3')
   await shelf('relicSlot',nextPage)
   await click('cabLess');await shelf('relicSlot',rarePage)
   await click('closebook')

   await click('times')
   assert.match((await state()).labels,/普通最佳.*挑战最佳/)
   await snap('航程记录')
   await click('recordMarks')
   assert.match((await state()).labels,/最快击破.*甲有余.*盖婶/)
   await chooseChapter(0)
   assert.match((await state()).labels,/最快击破.*蟹不让.*深渊灯母/)
   await chooseChapter(1)
   assert.match((await state()).labels,/最快击破.*卷师傅.*万响/)
   await snap('邮戳与首领')
   await click('harborBack')

   await click('garage');await snap('装备强化');await click('sockets')
   assert.match((await state()).labels,/插件解锁\s*3\s*\/\s*3.*已装配\s*0\s*\/\s*2/)
   await click('mod-0');await click('mod-1')
   const full=await state()
   assert.deepEqual(full.mods,['reserve','current'])
   assert.match(full.labels,/已装配\s*2\s*\/\s*2.*卸下.*卸下/)
   await snap('插件')
   await click('mod-2')
   assert.deepEqual((await state()).mods,full.mods,'装满后不能挤掉已装配的插件')
   await click('mod-1');await click('mod-0')
   assert.deepEqual((await state()).mods,[])
   await click('parts');await checkLab(empty,100000)
   console.log('PASS 全收集藏品柜、已入柜卡片、图鉴普通和稀有藏品、航程记录与双插件装卸')
   await click('part-0');await click('up')
   const first=empty.slice();first[0]=1
   await checkLab(first,99980)
   await click('up');await checkLab([2,...empty.slice(1)],99955)
   await click('down');await checkLab(first,99980)
   await click('group-1');await click('part-12');await click('up')
   const saved=first.slice();saved[12]=1
   await checkLab(saved,99960)
   await click('sockets');await click('mod-1')
   await p.evaluate(()=>labView.s.account.flush())
   const reloadLab=async()=>{
     await p.waitForFunction(()=>labView.lobby.page()==='home',null,{timeout:5000})
     await checkLab(saved,99960)
     assert.deepEqual((await state()).mods,['current'])
   }
   await p.reload();await reloadLab()
   const loadout=()=>p.evaluate(()=>{
     const {s}=labView
     return [s.level,s.challenge,!!s.previewBoss,s.gear.damage,s.gear.armor,s.gear.mods]
   })
   await click('chooseRoutes')
   assert((await visible('route-')).includes(17))
   await click('chapterSwitch');await click('chapterCancel')
   assert((await visible('route-')).includes(17))
   await chooseChapter(0);await click('standard')
   await p.keyboard.press('ArrowDown');await settle();await click('route-4')
   assert.deepEqual(await loadout(),[4,true,false,1,1,[]])
   for(const [entry,i] of [['stage',2],['boss',3],['boss',5]]){
     await p.locator('[data-'+entry+'="'+i+'"]').click()
     await p.waitForURL(u=>u.searchParams.get('practice')===String(i),{timeout:5000})
     assert.deepEqual(await loadout(),[i-1,false,entry==='boss',1.03,.98,['current']])
   }
   await p.locator('.desk .foot a').click()
   await p.waitForURL(origin,{timeout:5000})
   assert.equal(await page(),'login','普通入口不能沿用测试账号的登录授权')
   // 用已出发但尚未送达的本机档核对普通大厅，保留首次登录的隐私确认。
   await p.evaluate(()=>labView.s.account.put('demo',JSON.stringify({started:1})))
   await signIn()
   const normal=await state()
   assert.equal(normal.open,0);assert.equal(normal.total,0)
   assert.deepEqual(normal.levels,empty);assert.deepEqual(normal.mods,[])
   assert.deepEqual(normal.found,albums.map(()=>0))
   assert.deepEqual(normal.guns.slice(4),[false,false,false])
   assert(![...normal.enemies,...normal.plugins,...normal.bosses,...normal.hidden].some(Boolean))
   const original=await p.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('seacargo-port-')))
   assert(original.length>0)
   // 同一来源存在普通进度和改装消费时，图鉴入口仍必须从 10 万津贴和未改装状态开始。
   const savedEntries=()=>p.evaluate(()=>Object.entries(localStorage).sort(([a],[b])=>a.localeCompare(b)))
   const beforeGallery=await savedEntries()
   await p.goto(gallery)
   assert.equal(await page(),'home')
   assert(!await p.evaluate(()=>labView.s.account.get('consent')))
   await checkLab(empty,100000)
   // 仅在当前临时图鉴档写入样例时间。其余已解锁条目模拟没有时间记录的旧档。
   await p.evaluate(()=>{
     const s=labView.s
     s.enemyUnlockedAt=Array(s.enemyCounts.length).fill(0)
     s.enemyUnlockedAt[10]=1700000001000;s.enemyUnlockedAt[6]=1700000002000
     s.relicUnlockedAt=requireLocal('./collection').albums.map(list=>list.map(()=>0))
     s.relicUnlockedAt[2][1]=1700000001000;s.relicUnlockedAt[17][1]=1700000002000
   })
   await click('library')
   assert.deepEqual(await visible('enemySort'),[0,1,2])
   assert(!await p.evaluate(()=>labView.buttons().some(b=>b.id.startsWith('enemyChapter'))))
   for(let n=0;n<enemyIds.length;n+=4){
     if(n)await click('enemyMore')
     const row=enemyIds.slice(n,n+4)
     assert.deepEqual(await visible('enemyOpen'),row)
     for(const i of row){
       await click('enemyOpen'+i)
       await click('enemyPage1')
       assert.match((await state()).labels,/常规生命.*特点.*应对/)
       await click('enemyList')
       assert.deepEqual(await visible('enemyOpen'),row)
     }
   }
   await click('enemyLess');await click('enemyOpen3');await click('enemyPrev')
   assert.match((await state()).labels,/连珠乌贼/)
   await click('enemyList');assert.deepEqual(await visible('enemyOpen'),enemyIds.slice(0,4))
   await click('enemySort1');assert.deepEqual((await visible('enemyOpen')).slice(0,2),[6,10])
   await click('enemySort1');assert.deepEqual((await visible('enemyOpen')).slice(0,2),[10,6])
   await click('enemySort2');assert.deepEqual(await visible('enemyOpen'),[4,7,9,10])
   await click('enemyMore');assert.equal((await visible('enemyOpen'))[0],11)
   await click('enemySort0');assert.deepEqual(await visible('enemyOpen'),enemyIds.slice(0,4))
   await click('tab4')
   const dot=()=>p.evaluate(()=>{
     const ctx=document.querySelector('main canvas').getContext('2d'),arc=ctx.arc
     let marked=false
     ctx.arc=function(x,y,r,...rest){
       const b={x:234,w:118}
       if(b&&r===3.3&&Math.abs(b.x+b.w-10-x)<1)marked=true
       return arc.call(this,x,y,r,...rest)
     }
     try{labView.draw()}finally{ctx.arc=arc}
     return marked
   })
   for(const i of bossLevels){
     await click('bossChapter'+chapterOf(i))
     const list=(await state()).labels
     assert.match(list,/查看档案/);assert.doesNotMatch(list,/作战笔记|小传 · 档案/)
     await click('bossOpen'+i)
     const card=(await state()).labels
     assert.match(card,/小传.*档案.*后记/)
     assert.doesNotMatch(card,/作战笔记|读后记/)
     assert(!await p.evaluate(()=>labView.buttons().some(b=>b.id==='bossPage3')))
     assert(await dot(),'特殊道具未读提示 '+i)
     await snap('小传-'+i)
     if(i===9){
       assert.match(card,/银鱼夜校.*刚才那两个问题是谁问的/)
       for(let n=0;n<4;n++)await p.keyboard.press('ArrowDown')
       await settle()
       assert.match((await state()).labels,/横着排的.*老师，这段您讲慢点儿，我记一下/)
       await snap('后记-'+i)
     }
     await click('bossPage1');assert(await dot())
     await click('bossPage2')
     const {labels}=await state()
     if(i===7)assert.match(labels,/缺齿小梳.*本人的胡子/)
     if(i===9)assert.match(labels,/晚安唱片.*银鱼夜校.*两面都是万响.*老师那天请假了/)
     await snap('道具-'+i)
     await click('bossPage0')
     assert(!await dot(),'阅读后黄点应消失 '+i)
     await click('bossList');await click('bossOpen'+i)
     assert(!await dot(),'重进图鉴不能再次提示 '+i)
     await click('bossList')
   }
   await click('bossChapter1')
   await click('tab1')
   const guns=(await state()).labels
   assert.match(guns,/碎浪霰弹枪.*潮压蓄能枪.*回潮环刃/);assert.doesNotMatch(guns,/未解锁/)
   await click('tab3')
   await shelf('relicSlot',itemIds.slice(0,12))
   await click('cabSort1')
   assert.deepEqual((await visible('relicSlot')).slice(0,2),[31,4])
   await click('relicSlot31')
   assert.match((await state()).labels,/带门牌的壶盖.*已入柜/)
   await click('cabBack');await click('cabSort1')
   assert.deepEqual((await visible('relicSlot')).slice(0,2),[4,31])
   await click('cabSort0')
   await click('tab2')
   assert.match((await state()).labels,/氧气瓶.*氧气气泡.*小兵气泡.*爆炸桶/)
   await click('closebook')
   await click('cabinet')
   for(let i=0;i<items.length;i+=12){
     if(i)await click('cabMore')
     const ids=itemIds.slice(i,i+12)
     await shelf('cabItem',ids)
     for(const j of ids){
       await click('cabItem'+j)
       const {labels}=await state()
       assert(labels.includes(items[j].name)&&labels.includes('已入柜')&&labels.includes('分享给好友'),labels)
       await click('cabBack')
     }
   }
   await click('cabBack')
   await click('garage');await click('part-13');await click('up')
   const shotgun=empty.slice();shotgun[13]=1
   await checkLab(shotgun,99980)
   await p.evaluate(()=>labView.s.account.flush())
   await p.reload()
   assert.equal(await page(),'home')
   await checkLab(empty,100000)
   await click('library');await click('tab4');await click('bossOpen7')
   assert(!await dot(),'同一试玩页刷新后不再提示')
   assert.deepEqual(await savedEntries(),beforeGallery,'临时图鉴档不应改写任何持久存档')
   console.log('PASS 临时图鉴档 12 种敌人和 32 件藏品跨章翻页、排序及返回位置，六位首领档案和已读状态、新武器及津贴重置')
   await p.goto(lab);await reloadLab()
   assert(await p.evaluate(data=>data.every(([k,v])=>localStorage.getItem(k)===v),original),'测试档改写了普通入口存档')
   assert.deepEqual(errors,[])
   console.log('PASS 本地电脑版全解锁测试档、10 万津贴、强化退款、插件装配、刷新持久化和普通入口双向隔离')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
