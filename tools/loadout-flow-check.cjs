'use strict'
// node tools/loadout-flow-check.cjs [截图目录]。只读取已构建的离线试玩包，模拟设备存储，不启用浏览器。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chapterOf,ends}=require('../minigame/chapters')
const {weaponStats}=require('../minigame/impact')
const {createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas')
if(fs.existsSync('C:/Windows/Fonts/msyh.ttc'))GlobalFonts.registerFromPath('C:/Windows/Fonts/msyh.ttc','sans-serif')
const output=process.argv[2]
if(output)fs.mkdirSync(output,{recursive:true})
const html=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
const end='})({},requireLocal);',probe='if(desktop&&env.wx)return'
const modules=html.slice(html.indexOf('const localModules={};'),html.lastIndexOf(end)+end.length)
const preview=html.slice(html.indexOf('const params=new URLSearchParams'),html.indexOf('function image(path,done)'))
assert(modules.includes(probe)&&preview.includes('unlockTrial'),'请先构建电脑版')
const launch=new Function('location','matchMedia','document','deviceRead','deviceWrite','surface','options',
 modules.replace('const lobby=createLobby(c,s,{...tools,',
   'const icons=[];const lobby=createLobby(c,s,{...tools,equipment:(...args)=>{icons.push(args);equipment(...args)},')
   .replace(probe,'env.debug={s,lobby,draw,icons,buttons:()=>buttons};'+probe)+'\n'+preview+
 '\nupgradeLab.setup();Object.assign(playerOptions,options);const app=requireLocal("./port")(surface,playerOptions);'+
 'return {port:app,...playerOptions.debug,shop:requireLocal("./workshop"),arsenal:requireLocal("./arsenal")}')
const images=new Map()
const layouts=[
 {name:'short',height:620,top:20,bottom:16},
 {name:'tall',height:844,top:47,bottom:34},
 {name:'desktop',height:720,top:0,bottom:0,desktop:true}
]
async function open(view,search='?unlock=1',disk=new Map()){
 const {height,top,bottom,name,desktop=false}=view
 const canvas=createCanvas(390,height)
 const app=launch({search,hostname:'127.0.0.1',protocol:'http:'},()=>({matches:desktop}),{},
   k=>disk.get(k)??null,(k,v)=>{disk.set(k,String(v));return true},canvas,
   {desktop,image:(file,done)=>{if(images.has(file))done(images.get(file))}})
 const {s,port,shop,arsenal,lobby,draw,buttons,icons}=app
 port.resize(390,height,2,top,bottom)
 await port.start({})
 function settle(){
   draw()
   // 吊牌的下降和收回分别按游戏时钟处理，不在过渡帧点穿。
   for(let i=0;i<2;i++){s.clock+=.59;draw()}
 }
 const ids=()=>buttons().map(b=>b.id)
 function click(id){
   const b=buttons().find(o=>o.id===id)
   assert(b,name+' 找不到 '+id+'，当前按钮 '+ids())
   const x=b.x+b.w/2,y=b.y+b.h/2
   assert(x>0&&x<390&&y>=top&&y<=height-bottom,name+' 按钮超出安全区 '+id)
   assert.equal(buttons().find(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h)?.id,id,'按钮中心被覆盖 '+id)
   port.down(5,x,y);port.up(5,x,y,false);settle()
 }
 const routes=()=>buttons().filter(b=>/^route-\d+$/.test(b.id)).sort((a,b)=>a.y-b.y)
 const find=id=>buttons().find(b=>b.id===id)
 function checkGuns(expected){
   icons.length=0;draw()
   const field=find('loadGuns')
   assert(field&&field.h>=50&&field.w>=300,name+' 武器配装入口不够大')
   const shown=icons.filter(([,x,y])=>x>=field.x&&x<=field.x+field.w&&y>=field.y&&y<=field.y+field.h)
   assert.deepEqual(shown.map(([id])=>id),expected.map(i=>weaponStats[i]),name+' 选关页配装应按实际槽位预览')
   for(const [i,[,x,y,d]] of shown.entries()){
     assert(d>=30&&x-d/2>=field.x&&x+d/2<=field.x+field.w&&y-d/2>=field.y&&y+d/2<=field.y+field.h)
     if(i)assert(x-shown[i-1][1]>=d-2,name+' 预览武器重叠')
   }
 }
 function checkPay(){
   // 3-8 有两件藏品。模拟不同时限、收藏与无伤记录，只读列表上的结果，结束后恢复。
   const level=17,old=[s.stamps[level],s.album[level],s.bests[level]]
   const ctx=canvas.getContext('2d'),paint=ctx.fillText,labels=[]
   try{
     ctx.fillText=function(value,...args){labels.push(String(value));paint.call(this,value,...args)}
     for(const [stamp,mask,score,best] of [[1,0,50,240],[3,0,50,95],[3,1,70,95],[3,3,90,95],[7,3,100,95]]){
       s.stamps[level]=stamp;s.album[level]=mask;s.bests[level]=best
       labels.length=0;draw()
       const row=labels.slice(labels.lastIndexOf(s.routes[level].name)).join(' ')
       assert(row.includes(best.toFixed(3)+' 秒')&&row.includes('累计 '+score+'%')&&row.includes('津贴 '+score*2+'/200'),row)
     }
   }finally{
     [s.stamps[level],s.album[level],s.bests[level]]=old
     ctx.fillText=paint
   }
 }
 // 列表下方有固定按钮。触摸只能在可视区内命中关卡，滚动不能带走当前配装或进入游戏。
 function checkScroll(){
   const start=routes(),area=find('routeScroll'),equip=find('loadGuns')
   assert(start.length>=3&&start.length<8&&area&&equip)
   assert(area.y+area.h<=equip.y)
   function checkRows(){
     assert.equal(lobby.page(),'routes')
     assert.deepEqual(find('loadGuns'),equip)
     assert(!ids().some(id=>id==='routeRestart'||id==='routeResume'))
     for(const [i,b] of routes().entries()){
       assert.equal(b.x,start[0].x)
       assert(b.w>=300&&b.y>=area.y&&b.y+b.h<=area.y+area.h+.01,name+' 关卡热区超出滚动区 '+b.id)
       if(i)assert(b.y>=routes()[i-1].y+routes()[i-1].h)
     }
   }
   function drag(d,returnToStart=false){
     const b=routes().filter(r=>r.h>40).at(d<0?-1:0),x=b.x+b.w/2,y=b.y+b.h/2
     port.down(11,x,y);port.motion(11,x,y+d);draw()
     if(returnToStart)port.motion(11,x,y)
     port.up(11,x,returnToStart?y:y+d,false);settle()
     checkRows()
   }
   checkRows()
   assert(find('route-17'),name+' 全解锁时应能看到当前关')
   checkPay()
   drag(18,true)
   drag(320)
   assert(find('route-10')&&!find('route-17'),name+' 下拉应能看到第三章首关')
   checkGuns([4,5,6])
   if(desktop){
     const x=area.x+area.w/2
     assert.equal(port.wheel(x,equip.y+10,500),false)
     assert(find('route-10'))
     assert(port.wheel(x,area.y+10,500));settle();checkRows()
   }else drag(-320)
   assert(find('route-17')&&!find('route-10'),name+' 上滑应能看到末关')
   click('chapterSwitch')
   assert.deepEqual(ids().filter(id=>id.startsWith('chapter-')).sort(),ends.map((_,i)=>'chapter-'+i))
   assert(!find('loadGuns')&&!routes().length,name+' 弹框打开时底层按钮应禁用')
   if(desktop)esc();else click('chapterCancel')
   checkRows();assert(find('route-17'))
 }
 function showRoute(level){
   const route='route-'+level
   if(!ids().includes(route)){
     click('chapterSwitch');click('chapter-'+chapterOf(level))
     if(!find(route)){
       const area=find('routeScroll')
       const d=level<+routes()[0].id.slice(6)?-600:600
       port.wheel(area.x+10,area.y+10,d);settle()
     }
   }
   assert(ids().includes(route),name+' 切换章节后仍找不到 '+route)
 }
 function esc(){port.key('Escape',true);port.key('Escape',false);settle()}
 function snap(tag){
   if(!output)return
   const image=createCanvas(390,height)
   image.getContext('2d').drawImage(canvas,0,0,390,height)
   fs.writeFileSync(path.join(output,'loadout-'+name+'-'+tag+'.png'),image.toBuffer('image/png'))
 }
 function panel(picks,pending=false){
   const list=ids()
   assert.deepEqual(list.filter(k=>k.startsWith('setSlot-')).sort(),[1,2,3].map(i=>'setSlot-'+i))
   assert.deepEqual(list.filter(k=>k.startsWith('setGun-')).sort(),[1,2,3,4,5,6].filter(i=>!picks.includes(i)).map(i=>'setGun-'+i))
   assert.equal(list.includes('cancelGuns'),pending)
   if(pending)assert(!list.includes('armedGo'),'选择一半不能误触出发')
   for(const b of buttons())assert(b.x>=0&&b.x+b.w<=390&&b.y>=top&&b.y+b.h<=height-bottom,name+' 配装控件越界 '+b.id)
 }
 function equipped(level,standard,expected){
   assert(!lobby.active());assert.equal(s.level,level);assert.equal(s.challenge,standard)
   assert.deepEqual(s.guns,[0,...expected])
   assert.equal(new Set(s.guns).size,4)
   assert(s.guns.every(id=>arsenal.allowed(s,id,level,standard)))
   assert.deepEqual(s.capacity,s.guns.map(id=>arsenal.capacity[id]))
 }
 settle()
 return {s,click,esc,snap,ids,panel,equipped,showRoute,checkScroll,checkGuns,picks:()=>shop.read(s).picks}
}
async function unlock(view){
 const a=await open(view)
 const {click,panel,picks,snap}=a
 assert.deepEqual(a.ids(),['equipNew','readUnlock'])
 click('equipNew');panel([4,5,6]);snap('first')
 assert.deepEqual(picks(),[null,null])
 // 上、下两排都能开始选择；只选一项、再点自己、取消、返回均不能写盘。
 click('setGun-1');panel([4,5,6],true);snap('choose-slot')
 click('setGun-2');panel([4,5,6],true)
 click('setGun-2');panel([4,5,6])
 click('setSlot-3');panel([4,5,6],true);click('setSlot-3');panel([4,5,6])
 click('setSlot-2');panel([4,5,6],true);snap('choose-gun')
 if(view.desktop)a.esc();else click('cancelGuns')
 panel([4,5,6]);assert.deepEqual(picks(),[null,null])
 click('harborBack');assert(a.ids().includes('loadGuns'))
 click('loadGuns');panel([4,5,6]);assert.deepEqual(picks(),[null,null])
 click('setSlot-1');click('setGun-1');panel([1,5,6]);snap('replaced')
 assert.deepEqual(picks(),[[1,5,6],null])
 click('setSlot-2');click('setSlot-3');assert.deepEqual(picks(),[[1,6,5],null])
 click('undoGuns');assert.deepEqual(picks(),[[1,5,6],null])
 click('resetGuns');assert.deepEqual(picks(),[null,null]);panel([4,5,6])
 click('undoGuns');assert.deepEqual(picks(),[[1,5,6],null]);panel([1,5,6])
 click('harborBack');a.checkGuns([1,5,6]);click('route-5');a.equipped(5,false,[1,5,6])
 // 首通直接出航，检验未完成选择与最后实际替换的武器不同。
 const b=await open(view)
 b.click('equipNew');b.click('setGun-1');b.click('cancelGuns')
 b.click('setGun-2');b.click('setSlot-1');b.click('armedGo')
 b.equipped(5,false,[2,5,6])
}
async function modes(view){
 const disk=new Map()
 const fresh=()=>open(view,'?upgrades=1',disk)
 const a=await fresh()
 a.click('chooseRoutes');a.checkScroll();a.click('loadGuns')
 a.click('setSlot-1');a.click('setGun-1')
 a.click('harborBack');a.checkGuns([1,5,6]);a.click('standard');a.checkGuns([4,5,6]);a.click('loadGuns')
 a.panel([4,5,6]);a.snap('challenge')
 a.click('setGun-3');a.click('setSlot-2')
 const saved=[[1,5,6],[4,3,6]]
 assert.deepEqual(a.picks(),saved)
 await a.s.account.flush()
 // 销毁旧的页面状态，重新登录同一份模拟档。挑战偏好独立，第一章禁用后续武器时保留原偏好。
 const b=await fresh()
 assert.deepEqual(b.picks(),saved)
 b.click('chooseRoutes');b.click('loadGuns');b.panel(saved[0])
 b.click('harborBack');b.click('standard');b.click('loadGuns');b.panel(saved[1])
 b.click('harborBack');b.showRoute(0);b.click('loadGuns')
 b.panel([1,2,3]);b.click('setGun-5');b.panel([1,2,3]);b.snap('restricted')
 assert.deepEqual(b.picks(),saved)
 b.click('harborBack');b.click('route-0');b.equipped(0,true,[1,3,2])
 const c=await fresh()
 c.click('chooseRoutes');c.click('standard');c.showRoute(5);c.click('route-5');c.equipped(5,true,saved[1])
 const d=await fresh()
 d.click('chooseRoutes');d.showRoute(0);d.click('route-0');d.equipped(0,false,saved[0])
 const e=await fresh()
 // 1-1 普通航程仍在进行，确认从 3-1 重开后仍沿用普通配装。
 e.click('chooseRoutes');e.showRoute(10);e.click('route-10');e.click('routeRestart');e.equipped(10,false,saved[0])
}
;(async()=>{
 if(output)for(const file of ['art/harbor.jpg','art/title.png','art/diver.jpg']){
   const bytes=fs.readFileSync(path.join(__dirname,'../minigame',file))
   images.set(file,await loadImage(bytes))
 }
 for(const view of layouts){
   await unlock(view);await modes(view)
   console.log('PASS',view.name,'单列滚动、切章防穿透、三枪预览、首通配装、正反向替换、取消/返回、换序、撤销、重登、普通/挑战隔离及实战配装')
 }
})().catch(e=>{console.error(e);process.exitCode=1})
