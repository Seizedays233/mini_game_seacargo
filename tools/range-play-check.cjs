'use strict'
// 离线跑构建好的试玩包，走实际按钮、父子场景切换和本机存储，不连接外部服务。
const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas')
if(fs.existsSync('C:/Windows/Fonts/msyh.ttc'))GlobalFonts.registerFromPath('C:/Windows/Fonts/msyh.ttc','sans-serif')
const html=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
const end='})({},requireLocal);',probe='function routed(api){'
const modules=html.slice(html.indexOf('const localModules={};'),html.lastIndexOf(end)+end.length)
const trial=html.slice(html.indexOf('const params=new URLSearchParams'),html.indexOf('function image(path,done)'))
assert(modules.includes(probe)&&trial.includes('rangeTrial'))
const launch=new Function('location','matchMedia','document','deviceRead','deviceWrite','surface','options',
 modules.replace(probe,probe+'Object.defineProperty(api,"debug",{value:{s,child:()=>child,draw,buttons:()=>buttons,lobby,session,range}});')+ '\nconst unlock=()=>{},audio=null;\n'+trial+
 '\nupgradeLab?.setup();return requireLocal("./port")(surface,{...playerOptions,...options})')
const wait=()=>new Promise(r=>setImmediate(r))
const disk=new Map()
async function setup(search,h=844,phone=false,options={}){
 const canvas=createCanvas(390,h),location={search,hostname:'127.0.0.1',protocol:'http:'}
 let name='',code='',now=1
 const port=launch(location,()=>({matches:true}),{},k=>disk.get(k),(k,v)=>{disk.set(k,v);return true},canvas,{
   rangeInput:async(title,initial)=>name||initial,copyText:async text=>{code=text;return true},...options})
 port.resize(390,h,1);if(phone)port.setPhone(true)
 await port.start({});await wait()
 const focus=()=>port.debug.child()?.debug||port.debug
 const frame=(n=1)=>{for(let i=0;i<n;i++)port.frame(now+=100)}
 function paint(){focus().draw()}
 function tap(id){
   paint()
   const list=focus().buttons(),b=list.find(o=>o.id===id)
   assert(b,'缺少 '+id+'，现有 '+list.map(o=>o.id))
   const x=b.x+b.w/2,y=b.y+b.h/2
   assert(x>0&&x<390&&y>=0&&y<h,id+' 超出屏幕')
   port.down(7,x,y);port.up(7,x,y,false)
 }
 function snap(key){
   if(!process.argv[2])return
   paint()
   const out=createCanvas(390,h)
   out.getContext('2d').drawImage(canvas,0,0,390,h)
   fs.writeFileSync(process.argv[2]+'/'+key+'.png',out.toBuffer('image/png'))
 }
 return {port,frame,focus,tap,snap,location,paint,canvas,name:v=>{name=v},code:()=>code}
}
async function sample(){
 const {port,frame,focus,tap,snap,name,code}=await setup('?range=1')
 const {s,session}=focus()
 assert.equal(s.rogue.level,21)
 assert.deepEqual(s.guns,[0,1,4,6])
 frame(2);snap('chamber')
 tap('rangeAuto');frame(12)
 assert(s.damageDealt>0);assert.equal(s.air,100)
 tap('rangeLow');assert(s.air<100)
 tap('rangeLow');assert.equal(s.air,100)
 for(const i of [1,2,3,0]){
   tap('rangeMode'+i);frame(14);snap('mode'+i)
   assert.equal(s.chamber.mode,i)
   assert(s.fired>0)
 }
 tap('rangeRate');assert.equal(focus().range.speed(),.5)
 tap('rangeStop');const t=s.clock;frame(2);assert.equal(s.clock,t)
 tap('rangePhoto');frame();assert.equal(s.clock,t)
 assert.deepEqual(focus().buttons().map(b=>b.id),['rangeRestore'])
 tap('rangeRestore');tap('rangeStop')
 tap('rangeMode1');tap('rangePhoto');frame(4);assert(s.clock>t)
 if(process.argv[2]){await new Promise(r=>setTimeout(r,950));snap('clean')}
 tap('rangeRestore');tap('rangeList');snap('empty')
 name('开花快件');tap('rangeKeepNow');await wait()
 assert.equal(session.bank.list()[0].name,'开花快件');snap('details')
 name('花开两回');tap('rangeRename');await wait()
 tap('rangeCode');await wait();assert(code().length>30)
 tap('rangeBack');snap('saved')
 tap('rangeItem0');tap('rangeDelete');tap('rangeBack')
 assert.equal(session.bank.list()[0].name,'花开两回')
 tap('rangeDelete');tap('rangeConfirm');assert.equal(session.bank.list().length,0)
 name(code());tap('rangeImport');await wait();tap('rangeTry')
 assert.equal(focus().s.rogue.level,21);assert.equal(focus().s.chamber.mode,1)
 tap('rangeExit');assert(!port.debug.child())
 assert.equal(disk.size,0)
}
async function roundtrip(state){
 const {port,frame,focus,tap,snap}=await setup('?boss=8&defeat=hit',state==='lost'?844:660,true)
 const {s}=focus()
 s.aim(0,1,42);s.off()
 if(state==='lost'){
   for(let i=0;i<360;i++)s.tick(1/60)
 }else if(state==='pause')port.pause()
 else {s.mode='win';s.clock+=8;s.screenStart=s.clock-5;s.resultDelay=0}
 assert.equal(s.mode,state)
 const check=()=>JSON.stringify([s.mode,s.clock,s.elapsed,s.air,s.revives,s.owned,s.ammo,s.reload,s.stowedReload,s.buffs,s.boss.hp,s.p,s.rogue?.guns,s.rogue?.seed])
 snap(state);const before=check()
 tap('chamber');assert(port.debug.child())
 tap('rangeMode1');tap('rangeAuto');frame(10)
 assert.equal(check(),before);assert(focus().s.fired>0)
 snap('phone-'+state);tap('rangeExit')
 assert.equal(focus().s,s);assert.equal(check(),before)
 if(state==='lost'){tap('retryBoss');assert.equal(s.mode,'ready')}
 if(state==='pause'){tap('resume');assert.equal(s.mode,'play')}
}
async function voyage(){
 const {port,focus,tap,snap,frame}=await setup('?preview=10',844,true,{
   lobby:false,previewRun:false,rogueStart:{mode:'stage',level:9,seed:123456}
 })
 const {s}=focus()
 s.begin();s.tick(1/60)
 for(let i=0;i<36&&s.mode==='rogue';i++)s.rogueInput(0)
 assert.equal(s.mode,'play')
 assert(s.rogue.level>0)
 port.pause();snap('voyage')
 const before=JSON.stringify([s.rogue.guns,s.rogue.seed,s.air,s.owned,s.ammo,s.reload,s.stowedReload,s.buffs,s.elapsed])
 tap('chamber')
 const a=focus().s
 // 试射不需要继承抽卡冷却和临时战斗状态。
 assert.deepEqual(a.rogue.guns,s.rogue.guns.map(({stars,evos,perks})=>({stars,evos,perks})))
 assert.deepEqual(a.guns,s.guns)
 assert.deepEqual(a.capacity,s.capacity)
 tap('rangeAuto');frame(5);tap('rangeSave');await wait()
 assert.equal(focus().session.bank.list().length,1)
 tap('rangeExit');tap('resume')
 assert.equal(JSON.stringify([s.rogue.guns,s.rogue.seed,s.air,s.owned,s.ammo,s.reload,s.stowedReload,s.buffs,s.elapsed]),before)
}
async function home(){
 disk.set('harbor-account-demo',JSON.stringify({started:1}))
 const opts={read:k=>disk.get(k),write:(k,v)=>{disk.set(k,v);return true}}
 for(let i=0;i<2;i++){
   const {port,focus,tap,snap,name}=await setup('',844,true,opts)
   if(focus().lobby.page()==='login'){
     tap('consent');tap('signIn');await wait();await wait()
   }
   focus().s.clock+=1
   snap('home');assert.equal(focus().lobby.page(),'home')
   tap('chamber');assert(port.debug.child())
   if(!i){name('港口试射');tap('rangeSave');await wait()}
   assert.equal(focus().session.bank.list()[0].name,'港口试射')
   tap('rangeExit');assert.equal(focus().lobby.page(),'home')
 }
}
module.exports={setup,wait}
if(require.main===module)(async()=>{
 await sample()
 for(const state of ['pause','lost','win'])await roundtrip(state)
 await voyage()
 await home()
 console.log('PASS 深海靶场四模式、净屏、收藏管理、分享码、主页重开与航程/结算隔离')
})().catch(e=>{console.error(e);process.exitCode=1})
