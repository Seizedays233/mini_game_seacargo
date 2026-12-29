'use strict'
// node tools/build.cjs 后运行。仅在内存验证离线入口、弹窗拦截、吊牌和实际关卡使用的枪位。
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const html=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
const end='})({},requireLocal);'
const modules=html.slice(html.indexOf('const localModules={};'),html.lastIndexOf(end)+end.length)
const preview=html.slice(html.indexOf('const params=new URLSearchParams'),html.indexOf('function image(path,done)'))
const probe='if(desktop&&env.wx)return'
assert(modules.includes(probe)&&preview.includes('unlockTrial'))
const launch=new Function('location','matchMedia','document','deviceRead','deviceWrite','surface','beforeWin',
 modules.replace(probe,'env.debug={s,lobby,draw,buttons:()=>buttons};'+probe)+'\n'+preview+
 `
 upgradeLab.setup()
 if(beforeWin){
   // 时间轴正常播放时只需已加载标记。跳过用例则保留资源等待状态。
   playerOptions.image=(_,done)=>{if(beforeWin==='auto')done(surface)}
   playerOptions.write('harbor-account-demo',JSON.stringify({open:4,started:1,stages:Array.from({length:4},()=>({stamps:1}))}))
 }
 const port=requireLocal("./port")(surface,playerOptions)
 return {port,...playerOptions.debug,shop:requireLocal("./workshop")}`)
async function open(height=844,beforeWin=false){
 const canvas=createCanvas(390,height)
 const disk=()=>assert.fail('临时档不能读写实际设备存档')
 const app=launch({search:'?unlock=1',hostname:'127.0.0.1',protocol:'http:'},()=>({matches:true}),{},disk,disk,canvas,beforeWin)
 const {port,s,buttons,draw}=app
 port.resize(390,height,1)
 await port.start({})
 // 只检查最后一帧，避免把上一个页面或吊牌过渡时的 NEW 算进选关页。
 const ctx=canvas.getContext('2d'),paint=ctx.fillText.bind(ctx),words=[]
 ctx.fillText=(text,...args)=>{words.push(String(text));paint(text,...args)}
 const ids=()=>buttons().map(b=>b.id)
 function checkEntry(state){
   const locked=state==='locked',labels=words.join('')
   assert(ids().includes('loadGuns'),'锁定与解锁后均需保留配装点击区 '+state)
   assert.equal(labels.includes('NEW'),state==='new','配装未读标志 '+state)
   assert.equal(labels.includes('通关第一章后解锁'),locked,'配装锁定文案 '+state)
   assert(labels.includes(locked?'武器配装':'更换武器'),'配装入口标题 '+state)
 }
 function settle(){
   draw()
   for(let i=0;i<2;i++){s.clock+=.65;words.length=0;draw()}
 }
 function click(id){
   const b=buttons().find(b=>b.id===id)
   assert(b,'找不到 '+id+'，当前可点 '+ids())
   const x=b.x+b.w/2,y=b.y+b.h/2
   assert(y>0&&y<height)
   port.down(1,x,y);port.up(1,x,y);settle()
 }
 draw()
 if(beforeWin){
   assert(!s.arsenalNotice)
   click('chooseRoutes')
   checkEntry('locked')
   click('loadGuns')
   checkEntry('locked')
   assert(!ids().some(id=>id.startsWith('setSlot-')),'配装未解锁时只弹提示')
   click('route-4')
   assert.equal(s.level,4)
   for(let i=0;i<25&&s.mode==='rogue';i++){s.tick(.5);assert(s.rogueInput(0))}
   s.begin()
   s.boss.state='dead'
   Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
   for(let i=0;i<60&&s.mode!=='win';i++){
     if(s.mode==='rogue'){s.tick(.5);assert(s.rogueInput(0))}
     else s.tick(1/60)
   }
   assert.equal(s.mode,'win')
   assert.equal(s.cinema.clip,'home')
   if(beforeWin==='auto'){
     for(let i=0;i<3200&&s.cinema.clip;i++)s.tick(1/60)
     assert(!s.cinema.clip)
     settle()
   }else{
     settle()
     assert.deepEqual(ids(),['filmSkip'])
     click('filmSkip')
   }
   assert.deepEqual(ids(),['equipNew','readUnlock'])
   return {...app,canvas,ids,click,settle}
 }
 assert(s.arsenalNotice)
 assert.deepEqual(ids(),[])
 settle()
 assert.deepEqual(ids(),['equipNew','readUnlock'])
 return {...app,canvas,ids,click,settle,checkEntry}
}
async function check(){
 const a=await open()
 a.click('equipNew')
 assert.equal(+a.s.account.get('newArsenal-'+a.s.account.user),0)
 assert(!a.s.arsenalNotice)
 a.click('setSlot-1')
 a.click('setGun-1')
 assert.deepEqual(a.shop.read(a.s).picks[0],[1,5,6])
 a.click('armedGo')
 assert.equal(a.s.level,5)
 assert.deepEqual(a.s.guns,[0,1,5,6])
 assert(!a.lobby.active())
 const b=await open(620)
 assert.equal(b.shop.read(b.s).picks[0],null)
 b.click('readUnlock')
 b.click('chooseRoutes')
 b.checkEntry('new')
 b.click('route-6')
 b.checkEntry('new')
 b.click('loadGuns')
 assert(b.ids().includes('setSlot-3')&&!b.ids().includes('armedGo'))
 b.click('harborBack')
 b.checkEntry('seen')
 b.click('route-6')
 b.checkEntry('seen')
 b.click('harborBack')
 assert(!b.ids().includes('equipNew'))
 b.click('chooseRoutes')
 b.checkEntry('seen')
 const shortcut=await open()
 shortcut.click('equipNew')
 shortcut.click('harborBack')
 shortcut.checkEntry('seen')
 const c=await open(844,true)
 c.click('equipNew')
 c.click('setGun-2')
 c.click('setSlot-1')
 c.click('armedGo')
 assert.equal(c.s.level,5)
 assert.deepEqual(c.s.guns,[0,2,5,6])
 const d=await open(700,'auto')
 d.click('equipNew')
 d.click('harborBack')
 assert.equal(d.s.mode,'win')
 assert(d.ids().includes('next')&&!d.ids().includes('equipNew'))
 console.log('首通回港短片、解锁试玩、关前配装、返回结算、正常选关与临时档隔离通过')
}
check().catch(e=>{console.error(e.stack.slice(-1200));process.exitCode=1})
