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
 const create=()=>createEnemyFile(ctx,s,{enemy:noop},{box:noop,ring:noop,line:noop,label:text=>labels.push(text)})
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
 s.mode='pause';assert(!advance(60));s.mode='play'
 assert(advance());assert(labels.includes('机械蟹'))
 assert(advance(53));assert(labels.includes('重甲蟹'))
 assert(!advance(55));assert.deepEqual(writes,[1,3])
 for(const i of [2,3,4]){
   meet(i);assert(advance());assert(labels.includes(units[i][0]))
   for(const text of entries[i].tip)assert(labels.includes(text))
   assert(!advance(52))
 }
 file=create()
 for(let i=0;i<units.length;i++)meet(i)
 assert(!advance());assert.deepEqual(writes,[1,3,7,15,31])
 store.clear();file=create()
 meet(1,{gun:0});assert(advance());assert(labels.includes('携带铆钉枪'))
 s.boss={active:true};assert(!advance());s.boss=null;assert(!advance())
 console.log('PASS 初遇视野、同屏排队、持枪变种、暂停与首领互斥、五种小怪跨局只展示一次')
}
async function check(browser,desktop){
 const p=await browser.newPage(desktop?{viewport:{width:1280,height:800}}:
   {viewport:{width:320,height:568},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.addInitScript(({storageKey})=>{
   const log=new URLSearchParams(location.search).get('testEnemy')
   if(log)localStorage.setItem(storageKey,JSON.stringify(log.split(',').map(n=>({device:+n}))))
   else localStorage.removeItem(storageKey)
   const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText,draw=proto.drawImage
   window.shown=new Map()
   window.shadows=new Set()
   proto.drawImage=function(src,...args){
     if(this.canvas.parentElement?.tagName==='MAIN'&&src.width===480&&src.height===96&&args.length===8){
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
 },{storageKey:(desktop?'seacargo-pc-':'seacargo-preview-')+'harbor-v1-enemyLog'})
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
   has('档案 0'+(i+1));has('累计击败同类')
   assert(!labels[units[i][0]]&&!labels[units[i][3]]&&!labels[entries[i].subtitle])
 }
 await open()
 entries.forEach((_,i)=>{locked(i);has('0 / '+thresholds[i])})
 assert(!Object.keys(labels).some(t=>t.startsWith('O₂ +')))
 await click('档案 01');locked(0);assert(!labels['小传'])
 await snap('未解锁')
 const silhouettes=await p.evaluate(()=>{
   if(shadows.size!==1)return []
   const ctx=Array.from(shadows)[0].getContext('2d')
   return Array.from({length:5},(_,i)=>{
     const {data}=ctx.getImageData(i*96,0,96,96)
     let dark=0,color=0
     for(let j=0;j<data.length;j+=4)if(data[j+3]>240){
       if(data[j+1]<50&&data[j+2]<60)dark++
       else color++
     }
     return [dark,color]
   })
 })
 assert.equal(silhouettes.length,5,'离屏剪影图应只创建一次')
 silhouettes.forEach(([dark,color])=>assert(dark>500&&!color,'剪影应为深色且有可辨识的轮廓'))
 await open([5,2,4,4,1]);await click(units[0][0]);has(entries[0].subtitle)
 assert(!labels['上一只']&&!labels['下一只'])
 if(desktop){await key('ArrowRight');has(entries[0].subtitle)}
 await click('返回敌人列表');locked(1);has('2 / 3')
 await open([8,2,5,4,1]);locked(1);locked(3);locked(4);has('4 / 5');has('1 / 2')
 await snap('部分解锁')
 await click('档案 02');locked(1)
 await click(units[0][0]);await click('下一只');has(entries[2].subtitle)
 await click('下一只');has(entries[0].subtitle)
 if(desktop)await key('ArrowLeft')
 else await click('上一只')
 has(entries[2].subtitle);await click('敌人列表');locked(4)
 await open(thresholds);await snap('列表')
 const marks=await p.evaluate(()=>Object.entries(localStorage))
 assert.equal(entries.length,units.length)
 for(let i=0;i<entries.length;i++){
   const e=entries[i]
   await click(units[i][0])
   has(e.subtitle);has(units[i][3]);e.story.forEach(has)
   assert(!labels['未送达的信']&&!labels['口头禅'])
   if(!i||i===4)await snap('小传'+i)
   await click('档案')
   has(units[i][1]+' 点');has('+'+oxygen.base[i]+'%')
   e.facts.forEach(([k,v])=>{has(k);has(v)})
   if(i===1)await snap('档案')
   await click('下一只');has(entries[(i+1)%entries.length].facts[2][1])
   if(desktop)await key('ArrowLeft')
   else await click('上一只')
   has(e.subtitle);await click('小传');has(e.story[5])
   if(desktop)await key('Escape')
   else await click('敌人列表')
   units.forEach(([name])=>has(name))
 }
 await click(units[0][0]);await click('首领');assert(!labels[entries[0].subtitle])
 await click('敌人');has('连珠乌贼');await click('返回暂停菜单')
 await settle('继续投递','潜航图鉴')
 assert.deepEqual(await p.evaluate(()=>Object.entries(localStorage)),marks)
 await click('继续投递')
 assert(!labels['潜航图鉴']&&!labels['航程暂停'])
 console.log('PASS',desktop?'电脑':'手机','全锁剪影、单只与部分解锁、跳过未解锁项、五种小传和档案、首领切换、返回及存档隔离')
 await p.close()
}
;(async()=>{
 assert.deepEqual(thresholds,[5,3,5,5,2])
 fallback()
 firstEncounter()
 const browser=await chromium.launch({headless:true,channel:'chrome'})
 try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
