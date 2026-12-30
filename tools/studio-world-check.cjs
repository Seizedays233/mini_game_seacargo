'use strict'
const assert=require('node:assert/strict')
const {project}=require('./studio/project.cjs')
const data=require('../minigame/studio-data.json')
const base=project(data)
const {places,stages,bands,units,orders,charts,seas,trails}=base.inspect('world')
assert.deepEqual(bands.map(b=>b.min),[0,200,1000,4000,6000])
const paths=require('node:path'),fs=require('node:fs')
const ids=new Set(charts.map(c=>c.id))
assert.equal(ids.size,charts.length)
function checkArt(id){
 const png=fs.readFileSync(paths.join(__dirname,'studio','art',id+'.png'))
 assert.equal(png.readUInt32BE(16)*2,png.readUInt32BE(20)*3,id+' 海图比例')
}
checkArt('surface')
// 多边形按图幅百分比记录。允许扩充海域，章内原有地点须仍可从总图逐级进入。
const inFrame=xy=>xy.length===2&&xy.every(v=>Number.isFinite(v)&&v>=0&&v<=100)
function share(zone){
 assert(zone.length>=3&&zone.every(inFrame),'海域边界超出总图')
 return Math.abs(zone.reduce((sum,[x,y],i)=>{
   const [u,v]=zone[(i+1)%zone.length]
   return sum+x*v-y*u
 },0))/20000
}
const seaIds=new Set(seas.map(s=>s.id)),parentOf=new Map()
assert.equal(seaIds.size,seas.length)
for(const id of ['qingyu','frost','chime','ember','mist'])assert(seaIds.has(id),'缺少海域 '+id)
for(const s of seas){
 assert(s.name&&s.sites.length&&share(s.zone)>0&&!ids.has(s.id),s.id)
 assert(Number.isFinite(s.maxDepth)&&s.maxDepth>0,s.name+' 最大水深')
 checkArt(s.id)
 for(const site of s.sites){
   assert(ids.has(site.id)&&!parentOf.has(site.id),site.id+' 地点缺失或重复')
   assert(inFrame(site.mark)&&inFrame(site.label),site.id+' 剖面坐标')
   parentOf.set(site.id,s.id)
   for(const p of places.filter(p=>p.sheet===site.id)){
     assert(s.maxDepth>=bands[p.band].min,s.name+' 水深不足以容纳 '+p.name)
     for(const t of stages.filter(t=>t.place===p.name))assert(t.depth<=s.maxDepth,t.code+' 超出海域最大水深')
   }
 }
}
assert.deepEqual(new Set(parentOf.keys()),ids,'有地点未列入剖面')
for(const id of ['harbor','trench','kiln','shoals','whalefall','hadal'])assert.equal(parentOf.get(id),'qingyu',id)
const first=share(seas.find(s=>s.id==='qingyu').zone)
const rest=seas.filter(s=>s.id!=='qingyu').reduce((sum,s)=>sum+share(s.zone),0)
assert(Math.abs(first+rest-1)<.01,'海域总面积应覆盖总图')
assert(Math.abs(first-.2)<.03&&Math.abs(rest-.8)<.03,'初始海域占比 '+(first*100).toFixed(1)+'%')
for(const c of charts){
 const local=places.filter(p=>p.sheet===c.id)
 assert(local.length&&local.every(p=>!p.chapter||p.chapter===c.chapter))
 assert(c.links.every(id=>id!==c.id&&ids.has(id)))
 checkArt(c.id)
}
assert.deepEqual(stages.slice(0,5).map(t=>t.depth),[0,35,85,165,20])
assert(places.filter(p=>p.chapter===1).every(p=>p.sheet==='harbor'&&p.band===0))
assert.equal(new Set(places.filter(p=>p.chapter).map(p=>p.sheet)).size,orders.length)
assert.equal(stages.length,base.stages.length)
assert.equal(new Set(places.map(a=>a.name)).size,places.length)
assert(bands.every((b,i)=>places.filter(a=>a.band===i).length>1))
assert(units.every((_,i)=>places.some(a=>a.roster.includes(i))))
for(const p of places){
 assert(ids.has(p.sheet))
 assert(p.x>0&&p.x<100&&p.y>0&&p.y<100&&bands[p.band],p.name)
 assert(p.roster.every(id=>units[id])&&new Set(p.roster).size===p.roster.length,p.name)
 if(p.hit){
   const [x,y,w,h]=p.hit
   assert(w>0&&h>0&&inFrame([x-w/2,y-h/2])&&inFrame([x+w/2,y+h/2]),p.name+' 插画热区')
 }
 if(!p.chapter){
   assert(p.hit&&p.concept.name&&p.concept.move&&p.note&&p.note!==charts.find(c=>c.id===p.sheet).brief,p.name)
   continue
 }
 assert(orders.find(o=>o.id===p.chapter)?.name,p.name)
 assert.equal(stages.filter(t=>t.place===p.name).length,p.depths.length,p.name)
}
assert(places.find(p=>p.name==='浮藻邮亭').hit[1]<22)
for(const path of trails){
 assert(path.name&&path.brief&&path.stops.length>1)
 assert.equal(new Set(path.stops).size,path.stops.length,path.name)
 for(const name of path.stops)assert(places.some(p=>p.name===name&&!p.chapter),path.name+' / '+name)
}
for(const t of stages){
 const a=base.stages[t.level]
 if(!orders.some(o=>o.id===a.chapterId))continue // 新章可暂时未分区
 const p=places.find(r=>r.name===t.place)
 assert(p,t.code)
 assert.equal(p.chapter,a.chapterId,t.code)
 assert(t.depth>=bands[p.band].min&&t.depth<(bands[p.band+1]?.min??Infinity),t.code)
 assert.equal(t.tentative,base.use('./voyage').routes[t.level].depth==null,t.code)
 assert(t.pool.every(i=>p.roster.includes(i)),t.code+' 超出设定')
 assert.equal(!!t.boss,a.phases>0,t.code)
}
assert.deepEqual(stages.filter(t=>t.code.startsWith('2-')).map(t=>t.depth),[680,1320,2050,2840,3600])
// 临时给模板加一种当地原本没有的敌人，世界地图应提示偏差，不改写原始设定。
const zone={x:195,y:1000,w:200,h:200,chance:50,entries:[{kind:'enemy',type:11,min:0,max:2}]}
const draft={...data,maps:{1:{zones:{'zone-example':zone}}}}
const check=()=>project(draft).inspect('world')
const result=check()
assert(result.stages[1].pool.includes(11))
assert(!result.places.find(p=>p.name===result.stages[1].place).roster.includes(11))
zone.chance=0
assert(!check().stages[1].pool.includes(11))
console.log('PASS',seas.length,'片海域，青屿海占比',(first*100).toFixed(1)+'%，',charts.length,'张详图，',places.length,'处地点，',bands.length,'水层，',stages.length,'关，',units.length,'敌人，草稿布防')

// node tools/studio-world-check.cjs --ui 另行验证真实导航，默认检查不依赖 Chrome。
async function checkUI(){
 const {chromium}=require('playwright'),{start}=require('./studio/server.cjs')
 const temp=fs.realpathSync(require('node:os').tmpdir())
 const root=fs.mkdtempSync(paths.join(temp,'sea-world-'))
 let server,browser
 try{
   fs.mkdirSync(paths.join(root,'minigame'))
   fs.writeFileSync(paths.join(root,'minigame','studio-data.json'),JSON.stringify(data))
   server=start(0,root)
   await require('node:events').once(server,'listening')
   const url='http://127.0.0.1:'+server.address().port+'/#world'
   browser=await chromium.launch({channel:'chrome',headless:true})
   const page=await browser.newPage({viewport:{width:1440,height:900}})
   page.setDefaultTimeout(10000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   const surface=page.locator('.at-surface')
   const profile=page.locator('.at-profile-map')
   const home=page.locator('button[data-world-home]:visible').first()
   const parent=page.locator('button[data-parent-sea]:visible').first()
   async function entries(loc,key,expected){
     await loc.first().waitFor()
     const keys=await loc.evaluateAll((nodes,k)=>nodes.map(n=>n.dataset[k]),key)
     assert.equal(keys.length,expected.size,key+' 入口数量')
     assert.deepEqual(new Set(keys),expected,key+' 入口归属')
   }
   async function overview(){
     await page.waitForURL(url)
     await entries(surface.locator('button[data-sea]:visible:enabled'),'sea',seaIds)
     await entries(surface.locator('path[data-zone]:visible'),'zone',seaIds)
     assert.equal(await page.locator('button[data-layer]:visible,.at-pin:visible').count(),0)
   }
   async function section(s){
     await page.waitForURL(url+'/'+s.id)
     await entries(profile.locator('button[data-sheet]:visible:enabled'),'sheet',new Set(s.sites.map(t=>t.id)))
     assert.equal(await page.locator('.at-pin:visible').count(),0)
     await home.waitFor()
   }
   async function detail(id){
     await page.waitForURL(url+'/'+id)
     const local=places.filter(p=>p.sheet===id)
     const pins=page.locator('.at-sea .at-pin:visible')
     await pins.filter({hasText:local[0].name}).first().waitFor()
     const names=await pins.allTextContents()
     assert.equal(names.length,local.length,id+' 地点数')
     for(const p of local)assert(names.some(n=>n.includes(p.name)),id+' 缺少 '+p.name)
     await parent.waitFor()
     await home.waitFor()
   }
   async function landmarks(id){
     const local=places.filter(p=>p.sheet===id&&p.hit)
     const boxes=await page.locator('.at-sea .at-pin').evaluateAll(items=>items.map(el=>el.getBoundingClientRect().toJSON()))
     for(const [i,b] of boxes.entries())for(const a of boxes.slice(0,i)){
       assert(b.left>=a.right||b.right<=a.left||b.top>=a.bottom||b.bottom<=a.top,id+' 标签重叠')
     }
     for(const p of local){
       await page.locator('.at-sea .at-pin[data-place="'+places.indexOf(p)+'"] .at-art-hit').click()
       assert.equal(await page.locator('.at-notes h2').innerText(),p.name)
       assert.equal(await page.locator('.at-notes .at-level').count(),stages.filter(t=>t.place===p.name).length)
       if(p.concept)assert.equal(await page.locator('.at-notes .at-idea b').innerText(),p.concept.name)
     }
   }
   const openSea=id=>surface.locator('button[data-sea="'+id+'"]:visible').click()
   const openSite=id=>profile.locator('button[data-sheet="'+id+'"]:visible').click()
   // SVG 包围盒的中心可能不在海域内，且可能被文字按钮盖住。实测在海水上点击。
   async function clickWater(id){
     const point=await surface.locator('path[data-zone="'+id+'"]:visible').evaluate(path=>{
       const r=path.getBoundingClientRect()
       for(let y=r.top+9;y<r.bottom;y+=15)for(let x=r.left+9;x<r.right;x+=15){
         if([[0,0],[5,5],[-5,-5],[5,-5],[-5,5]].every(([dx,dy])=>document.elementFromPoint(x+dx,y+dy)===path))
           return {x,y}
       }
     })
     assert(point,id+' 缺少可点的海面')
     await page.mouse.click(point.x,point.y)
   }
   await page.goto(url)
   await overview()
   for(const s of seas){
     await openSea(s.id)
     await section(s)
     for(const site of s.sites){
       await openSite(site.id)
       await detail(site.id)
       await landmarks(site.id)
       await parent.click()
       await section(s)
     }
     await home.click()
     await overview()
     await clickWater(s.id)
     await section(s)
     await home.click()
     await overview()
   }
   // 从旧链接直接进入最细一级，也能在没有浏览历史时回到所属海域。
   for(const id of ids){
     await page.goto(url+'/'+id)
     await detail(id)
     await page.reload()
     await detail(id)
     await parent.click()
     await section(seas.find(s=>s.id===parentOf.get(id)))
   }
   const qingyu=seas.find(s=>s.id==='qingyu')
   await page.goto(url)
   await overview()
   await openSea(qingyu.id)
   await section(qingyu)
   await page.reload()
   await section(qingyu)
   await openSite('harbor')
   await detail('harbor')
   await page.goBack()
   await section(qingyu)
   await page.goBack()
   await overview()
   await page.goForward()
   await section(qingyu)
   await page.goForward()
   await detail('harbor')
   await home.click()
   await overview()
   for(const path of trails){
     for(const [j,name] of path.stops.entries()){
       const p=places.find(row=>row.name===name)
       if(!j){await page.goto(url+'/'+p.sheet);await detail(p.sheet)}
       const container=j?'.at-trail':'.at-sea'
       await page.locator(container+' button[data-place="'+places.indexOf(p)+'"]').click()
       await detail(p.sheet)
       assert.equal(await page.locator('.at-notes h2').innerText(),name)
       assert.equal(await page.locator('.at-trail button').count(),path.stops.length-1)
       assert(await page.locator('.at-trail').evaluate(el=>el.clientHeight<150&&!el.querySelector('button:disabled')))
     }
   }
   assert.deepEqual(errors,[])
   console.log('PASS 俯视总图、海面与名称点击、对应海域剖面、地点详图、地标点击、候选邮路跨图跳转、逐级返回、旧链接刷新及浏览器前进后退')
 }finally{
   await browser?.close()
   if(server){
     server.closeAllConnections()
     await new Promise(resolve=>server.close(resolve))
   }
   const actual=fs.realpathSync(root)
   assert.equal(actual,root)
   assert.equal(paths.dirname(actual),temp)
   assert(paths.basename(actual).startsWith('sea-world-'))
   fs.rmSync(actual,{recursive:true,maxRetries:3,retryDelay:80})
 }
}
if(process.argv.includes('--ui'))checkUI().catch(e=>{console.error(e);process.exitCode=1})
