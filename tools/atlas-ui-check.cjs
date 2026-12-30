'use strict'
// 只在测试页检查绘图与按钮。使用真实指针、图片解码和浏览器下载，不调用系统分享。
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
async function check(){
 const html=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
   .replace('function routed(api){','function routed(api){window.harness={draw,c,atlas,s,buttons:()=>buttons};')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   for(const desktop of [false,true]){
     const p=await browser.newPage(desktop?{viewport:{width:1460,height:880}}:
       {viewport:{width:390,height:844},isMobile:true,hasTouch:true})
     const errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     await p.route('http://127.0.0.1:8766/**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
     await p.goto('http://127.0.0.1:8766/?atlas=1'+(desktop?'&desktop=1':''))
     const canvas=p.locator('main canvas')
     const ids=()=>p.evaluate(()=>harness.buttons().map(b=>b.id))
     async function checkChart(key){
       await p.waitForFunction(k=>harness.atlas.image(k)&&harness.atlas.image('landmarks'),key)
       // 只查底图范围内的贴图。下方章节卡片允许使用同一张地标图集。
       const {bottom,icons,targets}=await p.evaluate(k=>{
         const {c,draw,atlas,buttons}=harness,paint=c.drawImage,icons=[]
         const map=atlas.image(k),sheet=atlas.image('landmarks')
         let bottom=0
         c.drawImage=function(img,...args){
           const [,y,,h]=args.slice(-4)
           if(img===map)bottom=y+h
           if(img===sheet)icons.push(y)
           paint.call(this,img,...args)
         }
         try{draw()}finally{c.drawImage=paint}
         const targets=buttons().filter(b=>b.y<bottom&&b.id.startsWith('chapter-')).map(b=>[b.id,b.h])
         return {bottom,icons,targets}
       },key)
       assert(bottom>0&&icons.every(y=>y>=bottom),key+' 底图上不应出现地标贴图')
       if(key==='qingyu')for(const i of [0,1,2])
         assert(targets.some(([id,h])=>id==='chapter-'+i&&h>=44),'剖面地点 '+i+' 需要保留 44 高的点击区')
     }
     async function tap(id){
       await p.waitForFunction(key=>window.harness?.buttons().some(b=>b.id===key),id,{timeout:4500})
       const [x,y]=await p.evaluate(key=>{
         const b=harness.buttons().find(o=>o.id===key)
         return [b.x+b.w/2,b.y+b.h/2]
       },id)
       const r=await canvas.boundingBox(),cx=r.x+x*r.width/390,cy=r.y+y*r.width/390
       assert(cy>r.y&&cy<r.y+r.height,id)
       if(desktop)await p.mouse.click(cx,cy)
       else await p.touchscreen.tap(cx,cy)
       await p.evaluate(()=>harness.draw())
     }
     async function save(name,w,h){
       const file=p.waitForEvent('download',{timeout:8000})
       await tap('atlasCardSave')
       const d=await file,buf=fs.readFileSync(await d.path())
       assert(d.suggestedFilename().endsWith(name+'.png'),d.suggestedFilename())
       assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],[w,h])
       await d.delete()
     }
     await tap('atlasSheet')
     if(!desktop)await save('世界总图_高清海图',1536,1024)
     await tap('atlasCardSection');await tap('atlasCardZoom')
     assert.deepEqual(await ids(),['atlasCardBack'])
     if(!desktop){
       await p.setViewportSize({width:844,height:390})
       await p.waitForFunction(()=>document.querySelector('main canvas').getBoundingClientRect().width===844)
       assert.equal(await p.locator('#rotate').isVisible(),false)
       await p.setViewportSize({width:390,height:610})
       await p.waitForFunction(()=>document.querySelector('main canvas').getBoundingClientRect().width===390)
     }
     await tap('atlasCardBack');await tap('atlasCardBack')
     await checkChart('surface')
     await tap('atlasSea');await checkChart('qingyu')
     await tap('chapter-1');assert((await ids()).includes('route-5'))
     await tap('atlasBack');await tap('chapter-2')
     await tap('atlasMissing')
     assert((await ids()).includes('route-12'))
     await tap('atlasPoint-7')
     assert((await ids()).includes('route-17'))
     await tap('route-17')
     assert((await ids()).includes('atlasPostcard'),'锁定关不能进入战斗')
     await tap('atlasPostcard');await tap('atlasCardOriginal')
     if(!desktop)await save('窑山_旅行明信片',1632,1328)
     await tap('atlasCardBack');await tap('atlasBack')
     await tap('chapter-0');await tap('atlasPostcard')
     if(!desktop)await save('青屿港_旅行明信片',1632,1328)
     await tap('atlasCardOriginal')
     if(!desktop)await save('青屿港_高清海图',1536,1024)
     await tap('atlasCardBack');await tap('atlasBack');await tap('atlasBack');await tap('chapterCancel')
     await tap('postalChart');await tap('chapter-1');await tap('atlasMissing')
     await tap('loadGuns');await tap('harborBack')
     await tap('route-6')
     assert.equal(await p.evaluate(()=>harness.s.level),6)
     assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),[])
     assert.deepEqual(errors,[])
     await p.close()
     console.log('PASS',desktop?'桌面':'手机','世界、海域、章节、补收、滚动定位、解锁、图片与试玩隔离')
   }
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
