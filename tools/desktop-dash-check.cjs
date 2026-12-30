'use strict'
// node tools/desktop-dash-check.cjs。每种输入从第一关重新出发，右转上行，走到拦网才松开 W。
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {swimSpeed}=require('../minigame/impact')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
   const errors=[],results=[]
   p.on('pageerror',e=>errors.push(e.message))
   const now=Date.now()
   await p.clock.install({time:now})
   await p.clock.pauseAt(now+1000)
   const url=pathToFileURL(require('./preview-paths.cjs').demo)
   url.searchParams.set('desktop','1')
   url.searchParams.set('preview','1')
   // 第一关现为五段航道。固定种子的第一段向右 410，第二段向上 510，拦网在 53%。
   url.searchParams.set('seed','123455')
   await p.goto(url.href)
   const box=await p.locator('main canvas').boundingBox()
   const scale=box.width/390,H=box.height/scale
   const aim=(x,y)=>p.mouse.move(box.x+x*scale,box.y+y*scale)
   const press=key=>p.keyboard.press(key)
   const state=()=>p.evaluate(()=>port.inspect())
   // 每次快进不超过 frame 的 150ms 上限，碰撞、耗氧和冷却仍按游戏实际帧推进。
   const advance=async ms=>{
     for(let n=ms;n>0;n-=140)await p.clock.fastForward(Math.min(n,140))
   }
   const right={button:'right'}
   const cases=[
     ['ShiftLeft',()=>press('ShiftLeft')],
     ['ShiftRight',()=>press('ShiftRight')],
     ['右键',async()=>{await p.mouse.down(right);await p.mouse.up(right)}],
     ['左键开火同时右键',async()=>{
       await p.mouse.down();await advance(120);await p.mouse.down(right);await p.mouse.up(right);await p.mouse.up()
     },1],
     ['左键开火同时右键，先松左键',async()=>{
       await p.mouse.down();await advance(120);await p.mouse.down(right);await p.mouse.up();await p.mouse.up(right)
     },1],
     ['底部冲刺栏',async()=>{await aim(80,H-26);await p.mouse.down();await p.mouse.up()}],
     ['空格',()=>press('Space')],
     ['拦网闪电',async()=>{await aim(195,366);await p.mouse.down();await p.mouse.up()}]
   ]
   for(const [name,act,shots=0] of cases){
     await press('KeyT')
     // 第一章开场短片结束后直接出舱。没有短片时才按两次电台翻页。
     if((await state()).film){
       await press('Escape');await advance(34)
     }else{
       await press('Space');await advance(34)
       assert.equal((await state()).mode,'ready')
       await press('Space');await advance(34)
     }
     const departure=await state()
     assert.equal(departure.mode,'play')
     assert.equal(departure.rogue.seed,123455)
     assert.equal(departure.boost,0);assert.equal(departure.fired,0)
     await p.keyboard.down('KeyD');await advance(Math.round(410000/swimSpeed(departure.level)));await p.keyboard.up('KeyD')
     const corner=await state()
     assert(Math.abs(corner.x-departure.x-410)<2&&corner.y===departure.y,'应走到第一处转角')
     await p.keyboard.down('KeyW')
     await advance(3500)
     const stop=await state()
     await advance(280);await p.keyboard.up('KeyW')
     await aim(195,230)
     const before=await state()
     assert.equal(before.level,0);assert.equal(before.mode,'play')
     const netDistance=410+510*.53
     assert(Math.abs(before.remaining-(departure.remaining-netDistance+20))<3,'未到网前 '+JSON.stringify(before))
     assert.equal(before.x,corner.x,'应沿第二段直线上行')
     assert.equal(before.y,stop.y,'按住 W 应在网前停住')
     await act()
     const trigger=await state()
     await advance(420)
     const after=await state()
     await advance(700)
     const idle=await state()
     console.log(name,'剩余',before.remaining.toFixed(1),'→',after.remaining.toFixed(1),'破网',after.nets,
       '冲刺',trigger.dash,'冷却',after.boost,'开枪',idle.fired-before.fired)
     // 冷却中重复按键不会多冲一次。松键后还应能继续前进并单独点射。
     await press('ShiftLeft')
     const blocked=await state()
     await p.keyboard.down('KeyW');await advance(280);await p.keyboard.up('KeyW')
     await aim(195,230);await p.mouse.down();await p.mouse.up()
     await advance(1900)
     results.push({name,shots,before,trigger,after,idle,blocked,resume:await state()})
   }
   assert.deepEqual(errors,[])
   for(const {name,shots,before,trigger,after,idle,blocked,resume} of results){
     assert.equal(before.nets,0,name)
     assert(trigger.dash>0&&trigger.boost>0,name+' 未触发冲刺')
     assert(trigger.shield>trigger.dash&&after.shield===0,name+' 护盾时序异常')
     assert(Math.abs(before.air-trigger.air-3)<.35,name+' 单次冲刺应消耗 3%')
     assert.equal(after.nets,1,name+' 未破网')
     assert.equal(after.dash,0,name+' 冲刺未结束')
     assert(after.boost>0&&after.boost<trigger.boost,name+' 冷却异常')
     assert(Math.abs(before.y-after.y-110)<1,name+' 冲刺距离异常')
     assert.equal(idle.mode,'play',name)
     assert.equal(idle.y,after.y,name+' 松开后仍在移动')
     assert.equal(idle.fired-before.fired,shots,name+' 松开后仍在射击或误开火')
     assert.equal(blocked.dash,0,name+' 冷却中重复冲刺')
     assert.equal(blocked.air,idle.air,name+' 冷却中重复扣氧')
     assert.equal(resume.boost,0,name+' 冷却未恢复')
     assert.equal(resume.nets,1,name+' 重复破网计数')
     assert(idle.y-resume.y>20&&idle.y-resume.y<32,name+' 破网后移动异常')
     assert.equal(resume.fired-idle.fired,1,name+' 破网后单击未正常点射')
   }
   console.log('PASS desktop net dash',results.length,'inputs')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
