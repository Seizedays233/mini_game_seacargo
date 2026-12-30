'use strict'
// 仅在测试浏览器注入时钟和关卡位置，正式包没有可写的游戏对象。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const html=fs.readFileSync(require('./preview-paths.cjs').demo,'utf8')
     .replace('if(desktop&&env.wx)return','window.inspectLobby={s,draw,lobby,clickable:()=>buttons,motion:()=>({key:boardKey,y:boardY,shade:boardShade,lifting:!!lifting,buttons:buttons.length})};if(desktop&&env.wx)return')
     .replaceAll('requestAnimationFrame(frame)','void 0')
   for(const desktop of [false,true]){
     const p=await browser.newPage(desktop?{viewport:{width:1430,height:910}}:{viewport:{width:390,height:844},hasTouch:true,isMobile:true})
     const errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     await p.route('http://harbor.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
     await p.goto('http://harbor.test/'+(desktop?'?desktop=1':''))
     const canvas=p.locator('main canvas')
     const frame=(dt=0)=>p.evaluate(t=>{
       inspectLobby.s.clock+=t;inspectLobby.draw()
       return inspectLobby.motion()
     },dt)
     const mode=()=>p.evaluate(()=>inspectLobby.lobby.page()||inspectLobby.s.mode)
     const texts=()=>p.evaluate(()=>{
       const proto=CanvasRenderingContext2D.prototype,old=proto.fillText,out=[]
       try{proto.fillText=function(...a){out.push(String(a[0]));return old.apply(this,a)};inspectLobby.draw()}
       finally{proto.fillText=old}
       return out.join(' ')
     })
     const snap=async name=>{if(process.argv.includes('--screens'))await canvas.screenshot({path:'测试/航程-'+(desktop?'桌面':'手机')+'-'+name+'.png'})}
     async function click(name,settle=true){
       const xy=await p.evaluate(id=>{
         const {draw,clickable}=inspectLobby;draw()
         const b=clickable().find(x=>x.id===id)
         if(!b)throw Error('没有 '+id+'，当前可选 '+clickable().map(b=>b.id))
         const {width}=document.querySelector('main canvas').getBoundingClientRect()
         return [(b.x+b.w/2)*width/390,(b.y+b.h/2)*width/390]
       },name)
       const box=await canvas.boundingBox()
       await (desktop?p.mouse:p.touchscreen)[desktop?'click':'tap'](box.x+xy[0],box.y+xy[1])
       const pose=await frame()
       if(settle&&pose.key)await frame(.55)
       return pose
     }
     const rows=()=>p.evaluate(()=>inspectLobby.clickable()
       .filter(b=>/^route-\d+$/.test(b.id)).sort((a,b)=>a.y-b.y))
     // 第三章需要滚动。按住第一行滑动，不应触发任何关卡操作。
     async function scrollRoutes(){
       const before=await rows(),area=await p.evaluate(()=>inspectLobby.clickable().find(b=>b.id==='routeScroll'))
       const row=before[0],rect=await canvas.boundingBox(),scale=rect.width/390
       const x=rect.x+(row.x+row.w/2)*scale,y=rect.y+(row.y+row.h/2)*scale
       assert.equal(row.id,'route-10')
       if(desktop){
         await p.mouse.move(x,y)
         await p.mouse.wheel(0,80)
         await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
       }else{
         const cdp=await p.context().newCDPSession(p)
         try{
           const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
           await touch('touchStart',{x,y})
           await touch('touchMove',{x,y:y-70*scale})
           await touch('touchEnd')
         }finally{await cdp.detach()}
       }
       await frame(.55)
       const after=await rows()
       assert.equal(await mode(),'routes')
       assert(+after.at(-1).id.slice(6)>+before.at(-1).id.slice(6),'滚动应露出第三章后续关卡')
       assert(after.every(b=>b.x===row.x&&b.y>=area.y&&b.y+b.h<=area.y+area.h+.01))
     }
     const end=seconds=>p.evaluate(async elapsed=>{
       const {s,draw}=inspectLobby
       if(s.mode!=='play')throw Error('状态异常 '+s.mode)
       if(elapsed){s.elapsed=elapsed-1/60;Object.assign(s.p,{x:s.goal.x,y:s.goal.y})}
       else {s.air=.001;s.p.y=s.startY-170}
       for(let i=0;i<(elapsed?150:180);i++){
         if(s.mode==='rogue'){
           if(!s.rogueInput(0))throw Error('无法完成终点前的升级')
           // 本用例以指定的到站时刻测试成绩，补选完仍处于到站前一帧。
           if(elapsed)s.elapsed=elapsed-1/60
         }else s.tick(1/60)
       }
       await s.account.flush()
       draw()
     },seconds)
     const radio=async()=>{
       if(await p.evaluate(()=>inspectLobby.clickable().some(b=>b.id==='filmSkip'))){
         await click('filmSkip');return
       }
       for(let j=0;j<2;j++){
         const r=await canvas.boundingBox()
         const x=r.x+r.width*.5,y=r.y+r.height*.33
         if(desktop)await p.mouse.click(x,y)
         else await p.touchscreen.tap(x,y)
         await frame()
       }
       assert.equal(await mode(),'play')
     }
     assert.equal(await mode(),'login')
     await click('policy');await click('prefNext');await click('prefBack')
     await click('signIn');assert.equal(await mode(),'login')
     // 用已出发、在开场中途退出的账号检查未完成首关的主页。
     await p.evaluate(()=>deviceWrite('harbor-account-demo',JSON.stringify({started:1})))
     await click('consent');await click('signIn')
     assert.equal(await mode(),'home');await snap('首页')
     assert.match(await texts(),/邮路海图.*1-1.*旧港邮局.*选择关卡.*继续游戏/)
     await click('library');await click('tab1');await snap('武器说明')
     const trigger=desktop?'按住左键连射':'推满右摇杆连射'
     assert((await texts()).includes(trigger+'，可贯穿多个敌人。'))
     assert((await texts()).includes(trigger+'，越靠近爆心伤害越高。'))
     assert.doesNotMatch(await texts(),desktop?/右摇杆/:/左键|鼠标/)
     await click('tab2');await snap('道具说明')
     assert.match(await texts(),/首领战中击败小兵掉落/)
     assert.match(await texts(),/受到攻击后引爆，对范围内的单位造成爆炸伤害/)
     await click('tab4');await click('closebook')
     await click('cabinet');await snap('空藏品柜')
     await click('cabItem6');assert.match(await texts(),/尚未解锁/);await snap('未解锁藏品')
     await click('cabBack');await click('cabBack')
     // 冻结浏览器时钟，采样整段行程，防止只在静止位置附近晃动或按钮穿透。
     const first=await click('garage',false)
     assert(first.key==='garage'&&first.y+551<0&&!first.buttons)
     const half=await frame(.19);await snap('改装室下落')
     assert(half.y>first.y&&half.y<0&&!half.buttons)
     const catchY=(await frame(.13)).y
     const rest=await frame(.21)
     assert(rest.y>0&&rest.y<catchY&&rest.buttons>0)
     await p.keyboard.press('Escape')
     const pull=await frame(.16);await snap('改装室收起')
     assert(pull.lifting&&pull.y<rest.y&&!pull.buttons)
     await p.keyboard.press('Escape')
     const gone=await frame(.13)
     assert(gone.y+500<0&&!gone.buttons&&gone.lifting)
     assert.equal((await frame(.03)).key,'')
     assert.equal(await mode(),'home')
     // 正常账号无需试玩参数。首页可以浏览总图，选关直接进入当前地区。
     await click('postalChart');assert.match(await texts(),/邮路海图.*青屿海/)
     await click('atlasSheet');assert.match(await texts(),/第一章全部送达后解锁高清海图/)
     await click('chapterCancel');assert.equal(await mode(),'home')
     await click('chooseRoutes');await snap('普通选关')
     assert.match(await texts(),/青屿港.*选择章节.*收藏/)
     await click('atlasPostcard');assert.match(await texts(),/旅行明信片/)
     await click('atlasCardOriginal');assert.match(await texts(),/本章全部送达后解锁高清海图/)
     await click('atlasCardBack')
     assert.match(await texts(),/暂无记录.*累计 0%.*津贴 0\/200/)
     assert.doesNotMatch(await texts(),/送达时限|抵塔时限/)
     const firstRows=await rows()
     assert.equal(firstRows.length,5)
     assert(firstRows.every(row=>row.h===firstRows[0].h&&row.h>=44),'第一章五关应在一屏内完整显示')
     await click('loadGuns')
     assert.equal(await mode(),'routes')
     assert.match(await texts(),/通关第一章后解锁/)
     await click('chapterSwitch')
     assert.deepEqual(await rows(),[])
     assert.match(await texts(),/邮路海图.*青屿海.*选择章节.*第一章.*第二章.*第三章/)
     await click('chapter-2')
     assert.equal((await rows())[0].id,'route-10')
     await click('route-10')
     assert.equal(await mode(),'routes','查看未解锁章节不能直接进入关卡')
     await scrollRoutes()
     const firstVisible=(await rows())[0].id
     await click('chapterSwitch')
     if(desktop){await p.keyboard.press('Escape');await frame();await frame(.55)}else await click('chapterCancel')
     assert.equal((await rows())[0].id,firstVisible,'取消切章后保留原有滚动位置')
     await click('chapterSwitch');await click('chapter-0')
     const switched=await click('standard',false)
     assert.equal(switched.key,'','详图切换航程不重复落下')
     await p.keyboard.press('Escape')
     await frame()
     assert.equal(await mode(),'home')
     await click('chooseRoutes');await click('standard');await click('route-0')
     assert.equal(await mode(),'routes')
     assert.match(await texts(),/通关普通航程 1-1 后解锁/)
     await click('ordinary');assert.match(await texts(),/通关 1-1 后解锁/)
     await click('harborBack');await click('depart')
     await click('filmSkip');await click('skipIntro')
     assert.equal(await mode(),'play')
     await end(34.5);await snap('普通结算')
     assert.equal(await mode(),'win')
     const winActions=()=>p.evaluate(()=>inspectLobby.clickable().map(b=>b.id).filter(id=>id!=='survey'))
     assert.deepEqual(await winActions(),['chamber','next','reset','map','harborHome'])
     await click('map');await snap('结算选关')
     assert.match(await texts(),/青屿港.*选择章节.*收藏/)
     const score=await p.evaluate(()=>inspectLobby.s.progress(0,false).score)
     const result=await texts()
     assert.match(result,/最佳\s+34\.500 秒/)
     assert(result.includes('累计 '+score+'%')&&result.includes('津贴 '+score*2+'/200'),result)
     await click('harborBack');assert.equal(await mode(),'win')
     await click('harborHome');assert.equal(await mode(),'home')
     assert.match(await texts(),/邮路海图.*1-2.*水下分拣桥.*继续游戏/)
     await click('garage')
     await click('up');await click('up');await snap('改装')
     await click('group-1');await click('part-1');await click('up');await snap('潜水装备')
     await click('group-2');await snap('配件')
     await click('sockets');await snap('未解锁插件')
     async function pluginLayout(actions){
       const {rows,buttons}=await p.evaluate(()=>{
         const ctx=document.querySelector('main canvas').getContext('2d'),old=ctx.fillText,rows=[]
         try{
           ctx.fillText=function(text,x,y,...args){
             if(x===89||/^(装配|卸下|未解锁)$/.test(text)){
               const m=this.measureText(text)
               rows.push({text,x,right:x+m.actualBoundingBoxRight,left:x-m.actualBoundingBoxLeft})
             }
             return old.call(this,text,x,y,...args)
           }
           inspectLobby.draw()
         }finally{delete ctx.fillText}
         return {rows,buttons:inspectLobby.clickable().filter(b=>b.id.startsWith('mod-'))}
       })
       const tips=rows.filter(r=>r.x===89),right=rows.filter(r=>r.x!==89)
       assert(tips.length>=8&&tips.every(r=>r.right<=268),'插件说明应与右侧分隔线保持间距')
       assert.deepEqual(right.map(r=>r.text),actions)
       assert(right.every(r=>r.left>=278&&r.right<=354),'装配状态应在右栏内')
       assert.equal(buttons.length,actions.filter(t=>t!=='未解锁').length)
       assert(buttons.every(b=>b.x>273&&b.x+b.w<=359&&b.h>=40),'装配按键的触摸区不能侵入详情')
     }
     await pluginLayout(['未解锁','未解锁','未解锁'])
     assert.match(await texts(),/插件解锁  0 \/ 3/)
     assert.match(await texts(),/已装配  0 \/ 2/)
     assert(!await p.evaluate(()=>inspectLobby.clickable().some(b=>b.id==='mod-0')))
     await p.evaluate(()=>{const {s,lobby}=inspectLobby;s.account.save('pluginBits',7);lobby.refresh()})
     await click('mod-0');await snap('插件')
     await pluginLayout(['卸下','装配','装配'])
     assert.match(await texts(),/插件解锁  3 \/ 3/)
     assert.match(await texts(),/已装配  1 \/ 2/)
     await click('harborBack');await click('profile');await snap('潜水属性')
     assert.match(await texts(),/102 点/)
     await click('gunStats');await snap('武器属性')
     assert.match(await texts(),/10\.6/)
     await click('harborBack')
     await p.reload();await p.waitForFunction(()=>inspectLobby.lobby.page()==='home')
     await click('chooseRoutes');await click('standard');await snap('标准选关');await click('route-0')
     assert.deepEqual(await p.evaluate(()=>{const {s}=inspectLobby;return [s.gear.damage,s.gear.tank,s.gear.mods,s.challenge]}),[1,1,[],true])
     await radio();await end(0);await snap('挑战失败')
     assert.equal(await mode(),'lost')
     assert.deepEqual(await p.evaluate(()=>inspectLobby.clickable().map(b=>b.id)),['chamber','reset','map','harborHome'])
     if(desktop){
       await p.keyboard.press('t')
       assert.equal(await mode(),'ready')
       assert.equal(await p.evaluate(()=>inspectLobby.s.challenge),true)
     }else await click('reset')
     await radio();await end(32.125);await snap('挑战结算')
     assert.equal(await mode(),'win')
     assert.deepEqual(await winActions(),['chamber','reset','map','harborHome'])
     await click('harborHome');await click('times');await snap('成绩')
     const stats=await p.evaluate(()=>inspectLobby.s.account.clearStats().stages[0])
     assert.deepEqual([stats.clears,stats.bestNormalMs,stats.bestChallengeMs,stats.challengeClears],[2,34500,32125,1])
     assert.match(await texts(),/普通最佳.*挑战最佳.*34\.500 秒.*32\.125 秒/)
     await click('recordMarks');await snap('邮戳与首领')
     const marks=await texts()
     assert.match(marks,/送达.*速通.*无伤.*45 秒.*54 秒.*通关 1-2 后解锁.*未遇见的首领/)
     assert.doesNotMatch(marks,/蟹不让|深渊灯母/)
     const saved=await p.evaluate(()=>{
       const {s}=inspectLobby,copy={unlocked:s.unlocked,bossMet:s.bossMet.slice(),bossRecords:s.bossRecords.slice()}
       s.unlocked=4
       s.bossMet[2]=s.bossMet[4]=true
       s.bossRecords[2]={kills:7,best:24.36};s.bossRecords[4]={kills:3,best:38.21}
       return copy
     })
     assert.match(await texts(),/塔前 140 秒.*铁甲门神·蟹不让.*7 次.*24\.4 秒.*深渊灯母.*3 次.*38\.2 秒/)
     await snap('首领击破记录')
     await p.evaluate(copy=>Object.assign(inspectLobby.s,copy),saved)
     await click('recordTimes')
     assert.match(await texts(),/34\.500 秒.*32\.125 秒/)
     await click('harborBack');await snap('继续');assert.match(await texts(),/邮路海图.*1-2.*水下分拣桥.*继续游戏/)
     await click('depart')
     assert.equal(await p.evaluate(()=>inspectLobby.s.level),1)
     assert.deepEqual(await p.evaluate(()=>{const {s}=inspectLobby;return [s.gear.damage,s.gear.tank,s.gear.mods,s.challenge]}),[1.06,1.02,['reserve'],false])
     await radio()
     await p.evaluate(()=>{const {s,draw}=inspectLobby;s.move(0,-1);for(let i=0;i<90;i++)s.tick(1/60);s.move(0,0);draw()})
     await click('pause');await snap('暂停')
     const paused=await p.evaluate(()=>inspectLobby.s.elapsed)
     await click('map');await click('harborBack');assert.equal(await mode(),'pause')
     assert.equal(await p.evaluate(()=>inspectLobby.s.elapsed),paused)
     await click('harborHome')
     const startId=await p.evaluate(()=>inspectLobby.s.runId)
     await click('depart')
     assert(startId);assert.equal(await p.evaluate(()=>inspectLobby.s.runId),startId)
     assert.equal(await mode(),'play')
     await click('pause');await click('harborHome')
     await click('settings');await snap('设置')
     await click('prefHelp');await snap('玩法说明')
     for(let i=1;i<8;i++){
       await click('prefTopic'+i);await snap('说明'+i)
       if(i===1){
         assert.match(await texts(),desktop?/WASD/:/左摇杆/)
         assert.doesNotMatch(await texts(),desktop?/右摇杆/:/WASD|左键/)
       }
       if(i===3)assert.match(await texts(),/信封盾破碎/)
     }
     await click('prefBack')
     await click('prefPrivacy');await click('prefBack')
     await click('prefAccount');await click('prefLogout');assert.equal(await mode(),'login')
     await p.reload();assert.equal(await mode(),'login')
     await p.goto('http://harbor.test/?preview=3&seed=123451'+(desktop?'&desktop=1':''))
     // 直接进入 1-3 会有五次出发前补选，确认补选完成后再测试两种插件的拾取。
     assert.deepEqual(await p.evaluate(()=>{
       const {s}=inspectLobby
       s.begin();s.tick(0)
       const count=s.rogue.free,ok=s.rogueInput(-2)
       return [count,ok,s.rogue.free,s.rogue.level,s.mode]
     }),[5,true,0,5,'play'])
     for(const gate of [false,true]){
       await p.evaluate(gate=>{
         const {s,draw}=inspectLobby
         const a=gate?s.items.find(item=>item.gateSupply):s.pluginPickup
         Object.assign(s.p,{x:a.x,y:a.y+122});s.lookX=0;s.lookY=-1;s.elapsed=4
         s.pluginToast=null;draw()
       },gate)
       await snap(gate?'门前氧气囊':'风扇前推进器')
       assert.match(await texts(),gate?/应急氧气囊/:/逆流推进器/)
       await p.evaluate(()=>{const {s,draw}=inspectLobby;s.p.y-=115;s.tick(1/60);draw()})
       assert.match(await texts(),/试玩拾取/)
       assert.equal(await p.evaluate(()=>inspectLobby.s.account.load('pluginBits')),0)
     }
     assert.deepEqual(errors,[])
     await p.close()
   }
   console.log('PASS 网页触摸、鼠标登录、退出、首通、新装配、挑战重开、结算、普通与挑战成绩分离')
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
