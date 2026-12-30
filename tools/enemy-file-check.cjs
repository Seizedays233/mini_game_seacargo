'use strict'
// 成品交互回归。读取画布中文字的位置，只用实际按键、点击和触摸翻页。
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {units}=require('../minigame/voyage'),{entries,thresholds,createEnemyFile}=require('../minigame/enemy-file'),oxygen=require('../minigame/oxygen')
const root=path.resolve(__dirname,'..')
function fallback(){
 const noop=()=>{},ctx=new Proxy({},{get:()=>noop}),names=[],ids=[]
 const s={units,clock:0,enemyCounts:[4,2,4,4,1]}
 const file=createEnemyFile(ctx,s,{enemy:()=>assert.fail('锁定行泄露彩色精灵')},{
   box:noop,line:noop,ring:noop,label:t=>names.push(t),gradient:noop,register:id=>ids.push(id)
 })
 file.list(0);file.detail(0,1,0,noop)
 assert(!ids.length);assert(!names.includes('档案')&&!units.some(([name])=>names.includes(name)))
 assert.equal(file.step(0,1),-1)
 s.enemyCounts[3]++
 assert.equal(file.step(3,-1),3);assert.equal(file.step(3,1),3)
 s.enemyCounts[1]++
 assert.equal(file.step(1,1),3);assert.equal(file.step(1,-1),3)
}
function firstEncounter(){
 const noop=()=>{},ctx=new Proxy({},{get:()=>noop}),store=new Map(),writes=[]
 const account={load:k=>store.get(k),save(k,v){store.set(k,v);writes.push(v)}}
 const s={units,clock:0,mode:'play',p:{},dock:{},account,elapsed:3,exploration:{},weapons:['铆钉枪']}
 const labels=[]
 function checkCard(i){
   assert(labels.includes('特点')&&labels.includes('应对')&&!labels.includes('弱点'))
   for(const text of entries[i].tip)assert(labels.includes(text))
 }
 const create=()=>createEnemyFile(ctx,s,{enemy:noop},{box:noop,ring:noop,line:noop,gradient:noop,label:text=>labels.push(text)})
 let file=create()
 const meet=(type,props={},x=190,y=180)=>file.observe({type,r:14,hp:30,...props},x,y,0,450)
 const advance=(n=4)=>{
   for(let j=0;j<n;j++){s.clock+=.1;labels.length=0;file.firstSight(0)}
   return labels.includes('初遇')
 }
 // 裁去预绘边缘、状态栏、小地图、操作区；练习靶和首领房间不算初遇。
 meet(0,{training:true});meet(1,{reinforcement:true});meet(2,{hp:0})
 for(const [x,y] of [[-1,190],[395,190],[180,65],[310,126],[180,451]])meet(0,{},x,y)
 s.boss={active:true};meet(3);assert(!advance());s.boss=null
 assert(!advance());assert.deepEqual(writes,[])
 meet(0);meet(0);meet(1)
 s.noticeTime=1;assert(!advance());s.noticeTime=0
 assert(advance());assert(labels.includes('机械蟹'));assert.deepEqual(writes,[1])
 checkCard(0)
 s.mode='pause';assert(!advance(60));s.mode='play'
 assert(advance());assert(labels.includes('机械蟹'))
 assert(advance(53));assert(labels.includes('重甲蟹'))
 checkCard(1)
 assert(!advance(55));assert.deepEqual(writes,[1,3])
 for(let i=2;i<entries.length;i++){
   meet(i);assert(advance());assert(labels.includes(units[i][0]))
   checkCard(i)
   assert(!advance(52))
 }
 file=create()
 for(let i=0;i<units.length;i++)meet(i)
 assert(!advance());assert.deepEqual(writes,entries.map((_,i)=>(1<<(i+1))-1))
 store.clear();file=create()
 meet(1,{gun:0});assert(advance());assert(labels.includes('携带铆钉枪'))
 assert(labels.includes('应对')&&!labels.includes('弱点'))
 s.boss={active:true};assert(!advance());s.boss=null;assert(!advance())
 console.log('PASS 初遇视野、同屏排队、持枪变种、暂停与首领互斥、'+entries.length+'种小怪跨局只展示一次')
}
function sceneEncounters(){
 const noop=()=>{},ctx=new Proxy({},{get:()=>noop})
 const cuts=[
   ...['shadow','bait','strike','caught','leave','report'].map(stage=>({lure:{stage}})),
   {boss:{state:'ambush',active:true},lure:{stage:'bait',final:true}},
   ...['fight','shift','dying'].map(state=>({boss:{state,active:true}})),
   {boss:{state:'dead',release:.7}},{dock:{call:{age:-.3}}},{dock:{aboard:true}},
   {mode:'ready',dock:{photoIntro:0}},{mode:'intro'},{mode:'transit'},{mode:'win'}
 ]
 assert.equal(units[5][0],'雪鳞鱼')
 for(const cut of cuts){
   const writes=[],labels=[]
   const normal={mode:'play',dock:{},boss:null,lure:{stage:'done'}}
   const s={...normal,units,clock:0,p:{},account:{load:()=>0,save:(k,v)=>writes.push([k,v])}}
   const file=createEnemyFile(ctx,s,{enemy:noop},{box:noop,ring:noop,line:noop,gradient:noop,label:x=>labels.push(x)})
   const fish={type:5,r:11,hp:21}
   const meet=e=>file.observe(e,180,190,0,460)
   function frame(...enemies){
     s.clock+=.1;labels.length=0
     if(file.beginFrame()){
       enemies.forEach(meet)
       file.firstSight(0)
     }
     return labels.includes('初遇')
   }
   // 初遇卡还在滑入，另有一张待展示。即使本帧没有小怪或跳过整个场景，也必须撤卡。
   assert(frame(fish,{...fish,type:6}));assert(frame(fish))
   Object.assign(s,cut)
   assert.equal(file.beginFrame(),false,JSON.stringify(cut))
   assert(!frame(fish))
   // 单独调用观察和显示也不能绕过剧情限制。
   for(let i=0;i<6;i++){s.clock+=.1;meet(fish);file.firstSight(0)}
   assert.deepEqual(labels,[]);assert.deepEqual(writes,[])
   Object.assign(s,normal)
   assert(!frame());assert(!frame({...fish,hp:0}));assert(!frame({...fish,reinforcement:true}))
   s.boss={...fish,state:'waiting'};assert(!frame(s.boss))
   // 让位给拾取提示后，游出画面的目标不能再弹卡。
   s.findLeft=1;assert(!frame(fish));s.findLeft=0;assert(!frame())
   assert.deepEqual(writes,[])
   for(let i=0;i<5;i++)assert(frame(fish))
   assert(labels.includes('雪鳞鱼'))
   assert.deepEqual(writes,[['enemyTips',1<<5]])
 }
 console.log('PASS 掠影、诱灯、扑咬、撤离、电台、首领战与前后剧情期间不触发初遇，恢复后只提示仍在视野内的普通怪')
}
async function check(browser,desktop){
 const p=await browser.newPage(desktop?{viewport:{width:1280,height:800}}:
   {viewport:{width:320,height:568},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.addInitScript(({storageKey,enemyCount})=>{
   const log=new URLSearchParams(location.search).get('testEnemy')
   if(log)localStorage.setItem(storageKey,JSON.stringify(log.split(',').map(n=>({device:+n}))))
   else localStorage.removeItem(storageKey)
   localStorage.setItem(storageKey.replace('enemyLog','bossMet'),String((1<<7)|(1<<9)))
   localStorage.setItem(storageKey.replace('enemyLog','bossLog9'),JSON.stringify({counts:{device:1},best:90}))
   const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText,draw=proto.drawImage
   window.shown=new Map()
   window.shadows=new Set()
   proto.drawImage=function(src,...args){
     if(this.canvas.parentElement?.tagName==='MAIN'&&src.width===enemyCount*96&&src.height===96&&args.length===8){
       shadows.add(src)
     }
     return draw.call(this,src,...args)
   }
   proto.fillText=function(text,x,y,...args){
     if(this.canvas.parentElement?.tagName==='MAIN'){
       const offset=this.textAlign==='left'?.5:this.textAlign==='right'?-.5:0
       const w=this.measureText(text).width,m=this.getTransform()
       const a=new DOMPoint(x+offset*w,y).matrixTransform(m)
       shown.set(String(text),[a.x/this.canvas.width,a.y/this.canvas.height,w*m.a/this.canvas.width])
     }
     return paint.call(this,text,x,y,...args)
   }
 },{storageKey:(desktop?'seacargo-pc-':'seacargo-preview-')+'harbor-v1-enemyLog',enemyCount:entries.length})
 const url=pathToFileURL(require('./preview-paths.cjs').demo)
 url.searchParams.set('preview','3')
 if(desktop)url.searchParams.set('desktop','1')
 await p.goto(url.href)
 const canvas=p.locator('main canvas'),rect=await canvas.boundingBox()
 let labels
 async function frame(){
   labels=await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>{
     shown.clear();requestAnimationFrame(()=>ok(Object.fromEntries(shown)))
   })))
   assert.deepEqual(errors,[])
 }
 // 只在切换吊牌时等位置稳定。退场后还要确认旧标题消失，避免点到下层菜单。
 async function settle(anchor,leaving){
   let last,stable=0
   const end=Date.now()+4000
   while(Date.now()<end){
     await frame()
     const y=labels[anchor]?.[1]
     stable=y>0&&y<1&&y===last&&!labels[leaving]?stable+1:0
     if(stable>=3)return
     last=y
   }
   assert.fail('界面未停稳 '+anchor+'，当前文字 '+Object.keys(labels))
 }
 function has(text){
   assert(labels[text],'缺少 '+text+' '+Object.keys(labels))
   const [x,y,w]=labels[text]
   assert(y>0&&y<1&&x-w/2>0&&x+w/2<1,'文字溢出 '+text)
 }
 async function tap(u,v){
   const a=[rect.x+u*rect.width,rect.y+v*rect.height]
   if(desktop)await p.mouse.click(...a)
   else await p.touchscreen.tap(...a)
   await frame()
 }
 async function click(name){has(name);await tap(...labels[name])}
 async function key(code){await p.keyboard.press(code);await frame()}
 async function snap(suffix){
   if(process.argv.includes('--screens'))await canvas.screenshot({path:path.join(root,'测试','小怪图鉴-'+(desktop?'电脑':'手机')+'-'+suffix+'.png')})
 }
 async function open(counts){
   if(counts){
     url.searchParams.set('testEnemy',counts.join(','))
     await p.goto(url.href)
   }
   if(desktop)await key('Escape')
   else await tap(35/390,32*rect.width/(390*rect.height))
   await settle('图鉴')
   await click('图鉴')
   await settle('敌人')
 }
 function locked(i){
   has('累计击败同类')
   assert(!labels[units[i][0]]&&!labels[entries[i].subtitle])
   for(const text of entries[i].tip)assert(!labels[text])
 }
 function tips(e){
   has('特点');has('应对');assert(!labels['弱点'])
   e.tip.forEach(has)
   assert(labels[e.tip[0]][1]<labels[e.tip[1]][1])
 }
 await open()
 const ids=[0,1,2,4,3,5,6,7,8,9,10,11]
 const more=()=>click('下一页  ›'),less=()=>click('‹  上一页')
 for(let j=0;j<3;j++){
   if(j)await more()
   for(const i of ids.slice(j*4,j*4+4)){locked(i);has('0 / '+thresholds[i])}
 }
 await less();await less()
 assert(!Object.keys(labels).some(t=>t.startsWith('O₂ +')))
 await click('累计击败同类');locked(0);assert(!labels['小传'])
 await snap('未解锁')
 const silhouettes=await p.evaluate(()=>{
   if(shadows.size!==1)return []
   const ctx=Array.from(shadows)[0].getContext('2d')
   return Array.from({length:ctx.canvas.width/96},(_,i)=>{
     const {data}=ctx.getImageData(i*96,0,96,96)
     let dark=0,color=0
     for(let j=0;j<data.length;j+=4)if(data[j+3]>240){
       if(data[j+1]<50&&data[j+2]<60)dark++
       else color++
     }
     return [dark,color]
   })
 })
 assert.equal(silhouettes.length,entries.length,'离屏剪影图应只创建一次')
 silhouettes.forEach(([dark,color])=>assert(dark>500&&!color,'剪影应为深色且有可辨识的轮廓'))
 await open([5,2,4,4,1]);await click(units[0][0]);has(entries[0].subtitle)
 assert(!labels['上一只']&&!labels['下一只'])
 if(desktop){await key('ArrowRight');has(entries[0].subtitle)}
 await click('返回敌人列表');locked(1);has('2 / 3')
 await open([8,2,5,4,1]);locked(1);locked(4);has('1 / 2')
 await more();locked(3);has('4 / 5');await less()
 await snap('部分解锁')
 await click('2 / 3');locked(1)
 await click(units[0][0]);await click('下一只');has(entries[2].subtitle)
 await click('下一只');has(entries[0].subtitle)
 if(desktop)await key('ArrowLeft')
 else await click('上一只')
 has(entries[2].subtitle);await click('敌人列表');locked(4)
 await open(thresholds);await snap('列表')
 const marks=await p.evaluate(()=>Object.entries(localStorage))
 assert.equal(entries.length,units.length)
 for(const [j,i] of ids.entries()){
   const e=entries[i]
   if(j&&j%4===0)await more()
   tips(e)
   await click(units[i][0])
   has(e.subtitle);tips(e);e.story.forEach(has)
   assert(labels[e.story.at(-1)][1]<labels[e.tip[0]][1])
   assert(!labels['未送达的信']&&!labels['口头禅'])
   if(!i||i===4)await snap('小传'+i)
   await click('档案')
   tips(e)
   has(units[i][1]+' 点');has('+'+oxygen.base[i]+'%')
   e.facts.forEach(([k,v])=>{has(k);has(v)})
   if(i===1)await snap('档案')
   await click('下一只');has(entries[ids[(j+1)%entries.length]].facts[2][1])
   if(desktop)await key('ArrowLeft')
   else await click('上一只')
   has(e.subtitle);await click('小传');has(e.story.at(-1))
   if(desktop)await key('Escape')
   else await click('敌人列表')
   const start=Math.floor(j/4)*4
   ids.slice(start,start+4).forEach(id=>has(units[id][0]))
 }
 await less();await less()
 await click(units[0][0]);await click('首领');assert(!labels[entries[0].subtitle])
 await click('第二章')
 has('查看档案');await click('收线工·卷师傅');has('缺齿小梳');has('“你先松手，让我摇个头。”');assert(!labels['后记'])
 await click('档案');has('两只线盘，一把小梳子');await click('缺齿小梳');has('击败首领后，游近拾取藏品')
 await click('首领列表');await click('吞声鮟鱇·万响')
 has(require('../minigame/crab-file').files[9].story.at(-1));has('后记');await click('档案');has('旁听过七届银鱼夜校');has('照相机的快门声');await click('晚安唱片');has('回到万籁井底，击败首领并拾取藏品')
 await click('首领列表');await click('第一章')
 await click('敌人');has('连珠乌贼');await click('返回暂停菜单')
 await settle('继续投递','潜航图鉴')
 assert.deepEqual(await p.evaluate(()=>Object.entries(localStorage)),marks)
 await click('继续投递')
 assert(!labels['潜航图鉴']&&!labels['航程暂停'])
 console.log('PASS',desktop?'电脑':'手机','全锁剪影、单只与部分解锁、跳过未解锁项、'+entries.length+'种小传和档案、首领切换、返回及存档隔离')
 await p.close()
}
;(async()=>{
 assert.deepEqual(thresholds,[5,3,5,5,2,5,3,3,3,2,2,2])
 for(const e of entries){
   assert.equal(e.tip.length,2)
   for(const t of e.tip)assert(t&&t.length<=10&&!/穿甲|铆钉|霰弹|步枪|声爆|蓄能枪|环刃|回刃/.test(t),t)
 }
 fallback()
 firstEncounter()
 sceneEncounters()
 const browser=await chromium.launch({headless:true,channel:'chrome'})
 try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
