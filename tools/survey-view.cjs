'use strict'
// 在打包后的游戏里跑主路、走捷径、点开放大图，刷新后再校验本地探索存档。
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const {drive,path,battleFrames}=require('./balance.cjs')
async function run(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=fs.readFileSync('试玩/深海急送_Demo.html','utf8')
    .replaceAll('requestAnimationFrame(frame)','void 0')
    .replace('return {resize,frame,down','window.g=s;window.paint=draw;return {resize,frame,down')
    .replace('const surface=', 'window.path='+path.toString()+';window.drive='+drive.toString()+';const surface=')
  await p.route('http://test.local/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}))
  await p.goto('http://test.local/')
  await p.evaluate(()=>{Object.assign(localStorage,{'harbor-v1-open':4,'harbor-v1-last':1,'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-stamps1':7})})
  const snap=async name=>{await p.evaluate(()=>paint());await p.screenshot({path:'测试/探索-'+name+'.png'})}
  const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.evaluate(()=>paint())}
  const stats=()=>p.evaluate(()=>({air:g.air,mode:g.mode,percent:g.exploration.percent(),kinds:[...new Set(g.exploration.segments.map(q=>q.kind))],nets:g.nets}))
  async function travel(alt,events){
   await p.evaluate(alt=>{window.route=path(g,alt,false)},alt)
   for(const [d,name] of events.concat([[Infinity,'']])) {
     await p.evaluate(([d,battleFrames])=>{
       let frames=0
       while(route.length&&g.nav().d<d&&g.mode!=='win'){
         if(g.mode==='lost'||++frames>23000+battleFrames)throw Error('Route interrupted '+g.mode)
         const pt=route[0]
         if(!g.boss?.active&&Math.hypot(pt.x-g.p.x,pt.y-g.p.y)<=2)route.shift()
         else drive(g,pt)
       }
       paint()
     },[d,battleFrames])
     if(name)await snap(name)
   }
   await p.evaluate(()=>{for(let j=0;j<95;j++)g.tick(1/60);paint()})
  }
  await p.reload()
  assert((await stats()).percent<5)
  await tap(35,31);await tap(285,249);await snap('刚出发')
  assert.equal((await stats()).mode,'pause')
  await tap(188,580);await tap(194,405)
  await travel(false,[[1640,'主路岔口'],[2400,'隔墙'],[3160,'出口']])
  const clear=await stats()
  assert.equal(clear.mode,'win');assert.deepEqual(clear.kinds,['main'])
  await tap(282,248);await snap('仅走主路')
  await tap(190,581)
  await p.evaluate(()=>localStorage.setItem('harbor-v1-last','1'))
  await p.reload()
  assert.equal((await stats()).percent,clear.percent)
  await travel(true,[[2040,'捷径内']])
  const cut=await stats()
  assert.equal(cut.mode,'win');assert.equal(cut.nets,1)
  assert(cut.percent>clear.percent&&cut.percent<100&&!cut.kinds.includes('spur'))
  await tap(283,248);await snap('累计两次')
  await p.evaluate(()=>{g.reset(4);g.begin();g.move(0,-1);for(let i=0;i<120;i++)g.tick(1/60);paint()})
  const before=await stats()
  await tap(315,116);assert.equal((await stats()).mode,'pause')
  await p.evaluate(()=>{for(let j=0;j<300;j++)g.tick(1/60)})
  assert.equal((await stats()).air,before.air)
  await tap(190,580);assert.equal((await stats()).mode,'play')
  await p.evaluate(()=>g.reset(4))
  await travel(true,[[2170,'航标塔入口'],[4080,'航标塔捷径']])
  assert.equal((await stats()).mode,'win')
  assert.equal(await p.evaluate(()=>g.boss.state),'dead')
  await tap(284,248);await snap('航标塔放大图')
  assert.equal((await stats()).nets,3)
  assert.deepEqual(errors,[])
  console.log('PASS visible map + replay + tap to pause, stage 2',clear.percent,'→',cut.percent,'stage 5',(await stats()).percent)
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
