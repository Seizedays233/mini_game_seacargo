'use strict'
// 在打包后的游戏里跑主路、走捷径、点开放大图，刷新后再校验本地探索存档。附加 --screens 保存截图。
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const {drive,path,battleFrames}=require('./balance.cjs')
const {privacyDate}=require('../minigame/product')
async function run(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=fs.readFileSync(require('./preview-paths.cjs').demo,'utf8')
    .replaceAll('requestAnimationFrame(frame)','void 0')
    .replace('return {resize,frame,down','window.g=s;window.paint=draw;window.pilot=pilot;return {resize,frame,down')
    .replace('const surface=', 'window.path='+path.toString()+';window.drive='+drive.toString()+';const surface=')
  await p.route('http://test.local/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}))
  await p.goto('http://test.local/')
  await p.evaluate(()=>{Object.assign(localStorage,{'harbor-v1-open':4,'harbor-v1-last':1,'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-stamps1':7})})
  const snap=async name=>{
   await p.evaluate(()=>paint())
   if(process.argv.includes('--screens')){
    fs.mkdirSync('测试',{recursive:true})
    await p.screenshot({path:'测试/探索-'+name+'.png'})
   }
  }
  const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.evaluate(()=>paint())}
  async function openBridge(first){
   await p.reload()
   await p.evaluate(()=>paint())
   if(first){
    await tap(135,765);await tap(195,704) // 勾选隐私指引并模拟登录
   }
   await p.waitForFunction(()=>g.account.user==='demo',null,{timeout:5000})
   assert.equal(await p.evaluate(()=>g.account.get('consent')),privacyDate+'-avatar')
   await p.evaluate(()=>paint())
   await tap(267,641);await tap(179,386) // 从独立选关入口重玩水下分拣桥
   assert.deepEqual(await p.evaluate(()=>[g.level,g.challenge,g.mode]),[1,false,'ready'])
  }
  const stats=()=>p.evaluate(()=>({air:g.air,mode:g.mode,percent:g.exploration.percent(),kinds:[...new Set(g.exploration.segments.map(q=>q.kind))],nets:g.nets}))
  async function finishRadio(){
   await p.evaluate(()=>paint())
   await tap(180,116);assert.equal((await stats()).mode,'ready')
   await tap(180,116);assert.equal((await stats()).mode,'play')
  }
  async function travel(alt,events){
   await finishRadio()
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
   await p.evaluate(()=>{for(let j=0;j<Math.ceil(g.resultDelay*60)+40;j++)g.tick(1/60);paint()})
  }
  await openBridge(true)
  assert((await stats()).percent<5)
  // 在真实绘图函数上分别记录三类水道的颜色和线宽，注入的短线只在这一帧存在。
  const styles=await p.evaluate(()=>{
   const c=document.querySelector('main canvas').getContext('2d'),old=c.stroke,original=g.exploration.segments
   const {x,y}=g.p,rows=[]
   try{
     g.exploration.segments=['main','spur','cut'].map((kind,i)=>({kind,a:{x:x-120,y:y+60*(i-1)},b:{x:x+120,y:y+60*(i-1)}}))
     for(const local of [true,false]){
       const lines=[]
       c.stroke=function(...args){if(this.lineWidth>=3)lines.push([this.strokeStyle,this.lineWidth]);return old.apply(this,args)}
       pilot.chart(45,60,300,230,local)
       rows.push(lines)
     }
   }finally{c.stroke=old;g.exploration.segments=original;paint()}
   return rows
  })
  assert.deepEqual(styles,[4,5].map(width=>Array(3).fill(['#ace6f7',width])))
  await tap(35,31);await tap(285,249);await snap('刚出发')
  assert.equal((await stats()).mode,'pause')
  await tap(188,580);await tap(194,405)
  await travel(false,[[1640,'主路岔口'],[2400,'隔墙'],[3160,'出口']])
  const clear=await stats()
  assert.equal(clear.mode,'win');assert.deepEqual(clear.kinds,['main'])
  await tap(282,248);await snap('仅走主路')
  await tap(190,581)
  await openBridge(false)
  assert.equal((await stats()).percent,clear.percent)
  await travel(true,[[2040,'捷径内']])
  const cut=await stats()
  assert.equal(cut.mode,'win');assert.equal(cut.nets,1)
  assert(cut.percent>clear.percent&&cut.percent<100&&!cut.kinds.includes('spur'))
  await tap(283,248);await snap('累计两次')
  await tap(190,581)
  await p.evaluate(()=>g.reset(4))
  await finishRadio()
  await p.evaluate(()=>{g.move(0,-1);for(let i=0;i<120;i++)g.tick(1/60);paint()})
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
