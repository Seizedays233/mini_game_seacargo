'use strict'
// 先构建试玩版。只走临时进度，验证实际游戏入口、战斗和掉落面板的顺序。
const assert=require('node:assert/strict'),fs=require('node:fs')
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas')
if(fs.existsSync('C:/Windows/Fonts/msyh.ttc'))GlobalFonts.registerFromPath('C:/Windows/Fonts/msyh.ttc','sans-serif')
const html=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
const end='})({},requireLocal);',probe='if(desktop&&env.wx)return'
const modules=html.slice(html.indexOf('const localModules={};'),html.lastIndexOf(end)+end.length)
const trial=html.slice(html.indexOf('const params=new URLSearchParams'),html.indexOf('function image(path,done)'))
assert(modules.includes(probe)&&trial.includes('defeatTrial'))
const launch=new Function('location','matchMedia','document','deviceRead','deviceWrite','surface','tones',
 modules.replace(probe,'env.debug={s,lobby,art,draw,buttons:()=>buttons};'+probe)+'\n'+trial+
 `\nupgradeLab?.setup()
 playerOptions.sound=k=>tones.push(k)
 playerOptions.reward={type:"mock",play:f=>f(true)}
 const port=requireLocal('./port')(surface,playerOptions)
 return {port,...playerOptions.debug}`)
const sink=()=>assert.fail('临时预览不能碰普通存档')
async function check(cause,h,choice){
 const canvas=createCanvas(390,h),events=[]
 const caught=cause==='caught'||cause==='bait',disk=caught?()=>null:sink
 const search=cause==='caught'?'?boss=10':cause==='bait'?'?preview=9&lure=1':'?boss=8&defeat='+(cause==='hit'?'hit':'air')
 const {port,s,lobby,draw,buttons}=launch({search,hostname:'127.0.0.1',protocol:'http:'},
   ()=>({matches:true}),{},disk,disk,canvas,events)
 port.resize(390,h,1);await port.start({})
 if(h===844)port.setPhone(true)
 const words=[],ctx=canvas.getContext('2d'),text=ctx.fillText.bind(ctx)
 ctx.fillText=(str,...args)=>{words.push(str);text(str,...args)}
 function paint(){words.length=0;draw()}
 function tap(id){
   const b=buttons().find(o=>o.id===id)
   assert(b,'缺少 '+id)
   const x=b.x+b.w/2,y=b.y+b.h/2
   port.down(42,x,y);port.up(42,x,y,false)
 }
 const pic=process.argv[2]&&choice==='ad'&&['hit','air'].includes(cause)?createCanvas(390*5,h):null
 function shot(n){if(pic)pic.getContext('2d').drawImage(canvas,n*390,0,390,h)}
 paint();assert.equal(s.mode,'ready')
 if(caught)s.move(0,1)
 else {s.aim(0,1,42);s.off()}
 // 增援射出的子弹在首领房里命中，致命伤不能记给首领。非致命伤也不能覆盖后续自然缺氧。
 if(cause==='guard'||cause==='later'){
   if(cause==='later')s.air+=6
   s.darts.push({x:s.p.x-4,y:s.p.y,gun:1,shooter:5,r:4,a:0,life:1,v:240,range:200,damage:6})
 }
 for(let i=0;i<360&&s.mode==='play';i++)s.tick(1/60)
 assert.equal(s.mode,'lost');assert.equal(!!s.fatalHit,cause==='hit'||cause==='guard')
 if(cause==='later')assert(s.hits>0)
 if(caught){assert.equal(s.lure.stage,'caught');assert(s.resultDelay<.3)}
 assert.equal(events.filter(k=>k==='lose').length,1)
 const chain=()=>events.filter(k=>k==='chainDrop').length
 const before=chain(),soundsAt=events.length,snapshot=()=>JSON.stringify([s.elapsed,s.p.x,s.p.y,s.ammo,s.hits,s.revives,s.boss?.hp])
 const state=snapshot()
 const title=caught?'被万响吞下':cause==='hit'?'被卷师傅击败':cause==='guard'?'被雪鳞鱼击败':'氧气耗尽'
 const delay=Math.ceil(s.resultDelay*60),frames=delay+42
 for(let i=0;i<frames;i++){
   if([0,6,16,22,44,56,72,90,104,117,delay-1,delay+1,delay+14,delay+28,frames-1].includes(i)){
     paint()
     if(i/60<s.resultDelay)assert(!words.includes(title))
     if(i/60<s.resultDelay+.43)assert(!buttons().length)
     if(i===22){port.key('KeyT',true);port.down(41,180,350);port.key('KeyT',false)}
     const col=[16,44,72,104,frames-1].indexOf(i)
     if(col>=0)shot(col)
   }
   if(i/60<s.resultDelay)assert.equal(chain(),before)
   s.tick(1/60)
 }
 port.up(41,180,350,false)
 assert.deepEqual(events.slice(soundsAt),caught?['chainDrop']:['subArrive','reelWind','anchorSet','dash','chainDrop'])
 assert.equal(state,snapshot());assert.equal(chain(),before+1);assert(words.includes(title),words.join(' '))
 for(const id of ['ad',cause==='bait'?'reset':'retryBoss','harborHome','map'])assert(buttons().some(o=>o.id===id))
 if(pic)fs.writeFileSync(process.argv[2]+'/'+cause+'.png',pic.toBuffer('image/png'))
 tap(choice)
 if(choice==='ad'){
   assert.equal(s.mode,'play');assert.equal(s.air,100);assert.equal(s.revives,1)
   assert.equal(s.resultDelay,0);assert(!s.fatalHit);paint()
 }else if(choice==='retryBoss'){
   assert.equal(s.mode,'ready');assert(s.atBossGate);assert.equal(s.air,100);assert(!s.fatalHit)
 }else assert.equal(lobby.page(),'home')
 console.log(cause,h,choice,'OK')
}
// 用真实帧循环检查固定步长之间的绘制。计时和音效仍只由逻辑帧驱动。
async function motion(hz,cause){
 const events=[],canvas=createCanvas(390,655)
 const {port,s,art}=launch({search:'?boss=8&defeat='+cause,hostname:'127.0.0.1',protocol:'http:'},
   ()=>({matches:true}),{},sink,sink,canvas,events)
 port.resize(390,655,1);await port.start({})
 s.aim(0,1,42);s.off()
 for(let i=0;i<360&&s.mode==='play';i++)s.tick(1/60)
 assert.equal(s.mode,'lost')
 events.length=0
 const samples=[],drawDiver=art.suspendedDiver
 art.suspendedDiver=(p,...args)=>{samples.push(p);drawDiver(p,...args)}
 // 避免测试本身积压未刷新的画布指令。
 for(let i=0;i<=Math.ceil(1.35*hz);i++){
   port.frame(1000+i*1000/hz)
   if(i%12===0)canvas.data()
   assert.equal(samples.length,i+1,'从落败第一帧起使用同一个人物')
   if(!i)continue
   const p=samples[i],last=samples[i-1]
   assert(Math.hypot(p.bx-last.bx,p.by-last.by)>1e-5,'背包位置重复 '+i)
   assert(Math.abs(p.twist-last.twist)<8/hz&&Math.abs(p.scale-last.scale)<2.7/hz,'翻身不应跳变 '+i)
 }
 const catchFrame=Math.round(require('../minigame/docking').rescueTiming.catchAt*hz)
 assert(samples[catchFrame].by-samples[catchFrame+Math.round(.14*hz)].by>9,'夹住后应立即上提')
 assert.equal(events.filter(k=>k==='anchorSet').length,1)
 console.log('PASS',cause,hz+'Hz',samples.length,'帧连续翻身、扣包与上提')
}
module.exports={launch}
if(require.main===module)(async()=>{
 await motion(60,'hit')
 await motion(120,'air')
 for(const c of ['hit','air']){
   await check(c,844,'ad')
   await check(c,655,'retryBoss')
   await check(c,880,'harborHome')
 }
 await check('caught',844,'ad')
 await check('bait',844,'ad')
 await check('guard',844,'ad')
 await check('later',844,'ad')
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
