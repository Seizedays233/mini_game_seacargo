'use strict'
// 通过触控接口投递完整教学关。固定 60 帧模拟，屏幕顶部为微信胶囊预留 84px。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const {drive,path,battleFrames,seeded}=require('./balance.cjs')
;(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const raw=fs.readFileSync(require('./preview-paths.cjs').demo,'utf8')
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  const html=raw.replace('desktop,bossPreview,dockPreview:', 'random:('+seeded.toString()+')(42),desktop,bossPreview,dockPreview:').replace('return {resize,frame,down','window.checkDive=s;window.preview=draw;window.settleBoard=()=>{draw();if(boardKey){s.clock+=.55;draw()}};window.pad={down,motion,up};return {resize,frame,down')
    .replaceAll('requestAnimationFrame(frame)','void 0').replace('port.resize(w,h,devicePixelRatio||1,parseFloat(inset.paddingTop)||0,parseFloat(inset.paddingBottom)||0)','port.resize(w,h,1,84,34)')
  await p.route('http://route.test/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}))
  await p.goto('http://route.test/')
  const snap=async(name)=>{await p.evaluate(()=>window.preview());await p.screenshot({path:'测试/'+name+'.png'})}
  const view=()=>p.evaluate(()=>{const s=checkDive;return {mode:s.mode,level:s.level,hint:s.getHint()?.key,
    ammo:s.ammo,capacity:s.capacity,gun:s.weapon,bubbles:s.bubbles,tanks:s.tanks,kills:s.kills,nets:s.nets,guide:s.guide,music:s.music,sound:s.sound,
    time:s.elapsed,d:s.startY-s.p.y,air:s.air}})
  const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.evaluate(()=>window.settleBoard())}
  const visibleText=()=>p.evaluate(()=>{
    const ctx=document.querySelector('main canvas').getContext('2d'),draw=ctx.fillText,words=[]
    ctx.fillText=function(text,...args){words.push(text);return draw.call(this,text,...args)}
    try{window.preview()}finally{delete ctx.fillText}
    return words.join('')
  })
  const finishRadio=async()=>{
    assert.equal((await view()).mode,'ready')
    await tap(187,210)
    const reply=await view()
    assert.equal(reply.mode,'ready');assert.equal(reply.time,0);assert.equal(reply.air,100)
    await tap(187,210)
    const start=await view()
    assert.equal(start.mode,'play');assert.equal(start.time,0);assert.equal(start.air,100)
    assert.deepEqual(start.ammo,reply.ammo,'点按接听不能连带开枪')
  }
  const go=async(d)=>p.evaluate(d=>{
    const s=checkDive
    for(let i=0;i<1100&&s.startY-s.p.y<d&&s.mode==='play';i++)s.tick(1/60)
    window.preview()
  },d)
  const aim=()=>p.evaluate(()=>{pad.down(202,311,731);pad.motion(202,311,689);preview()})
  const release=()=>p.evaluate(()=>{pad.up(202,311,689);preview()})
  await tap(92,731);await tap(195,670)
  await p.waitForFunction(()=>!!checkDive.account.user)
  await p.evaluate(()=>window.preview())
  await tap(195,666) // 首页主按钮直接进入首关教学
  assert.equal((await view()).mode,'intro')
  await snap('首次出发');await tap(132,631);await snap('关闭教学')
  assert.equal(await p.evaluate(()=>checkDive.guideCheck),false)
  await tap(132,631);await tap(155,698)
  await finishRadio();await snap('出发')
  assert.equal((await view()).hint,'move')
  await tap(35,117);await tap(280,490);await snap('敌人图鉴')
  await tap(131,261);await snap('武器图鉴');await tap(195,261);await snap('道具图鉴')
  await tap(259,261);await snap('收集品-未发现');await tap(334,310);await snap('收集品-未解锁')
  await tap(187,668);await tap(193,432)
  await tap(209,632);assert.equal((await view()).gun,0)
  await p.evaluate(()=>{pad.down(101,79,731);pad.motion(101,79,683)})
  const waitFrames=n=>p.evaluate(n=>{while(n-->0)checkDive.tick(1/60);window.preview()},n)
  const next=async level=>{
    await tap(195,545)
    assert.equal((await view()).mode,'transit')
    await waitFrames(30);await snap('转场-第'+(level+1)+'关')
    if(level===3){
      await waitFrames(46);await snap('潜艇-穿越海沟')
      await waitFrames(104);await snap('潜艇-抵达船坞')
      assert(await p.evaluate(()=>checkDive.dock.aboard&&checkDive.dock.arrival>0&&checkDive.dock.arrival<1))
      await waitFrames(90);await snap('潜艇-等待出舱')
      assert(await p.evaluate(()=>checkDive.dock.arrival===1&&!checkDive.dock.open))
    }else{
      assert.equal((await view()).mode,'transit')
      if(level===1)await waitFrames(42)
      else await tap(195,410)
    }
    const state=await view()
    assert.equal(state.mode,'ready');assert.equal(state.level,level)
    assert.equal(state.time,0);assert.equal(state.air,100)
    assert.deepEqual(state.ammo,state.capacity)
  }
  await waitFrames(220);let held=await view();assert.equal(held.hint,'aim')
  await p.evaluate(()=>pad.up(101,79,683))
  await waitFrames(15);await snap('教学-瞄准')
  await p.evaluate(()=>{pad.down(202,311,731);pad.motion(202,311,717);preview()})
  assert.equal((await view()).hint,'fire');assert.equal((await view()).ammo[0],12)
  await snap('教学-开火');await p.evaluate(()=>pad.motion(202,311,689))
  await waitFrames(45);await release()
  await snap('教学-换弹')
  assert.equal((await view()).hint,'reload')
  await tap(195,731);await waitFrames(150)
  assert.equal((await view()).air,held.air);assert.equal((await view()).time,held.time)
  await p.evaluate(()=>{pad.down(3,340,632);pad.up(3,340,632,true);pad.down(4,340,632);pad.up(4,320,510)})
  assert.equal((await view()).hint,'reload')
  await tap(341,635);assert.equal((await view()).hint,'loading');await waitFrames(31)
  await snap('教学-装填中');await tap(340,635);await waitFrames(40)
  assert.equal((await view()).hint,'loading');await waitFrames(1);assert.equal((await view()).ammo[0],12)
  assert.equal((await view()).hint,'drop');await snap('教学-气泡')
  await p.evaluate(()=>{pad.down(101,79,731);pad.motion(101,79,683)})
  await go(499);assert.equal((await view()).bubbles,1)
  await waitFrames(122);assert.equal((await view()).hint,'dash')
  assert.match(await p.evaluate(()=>checkDive.getHint().text),/冲刺破网.*无敌.*不会受伤/)
  await snap('教学-冲刺')
  await tap(195,731);await go(862);assert.equal((await view()).nets,1)
  await p.evaluate(()=>pad.up(101,79,683))
  await snap('教学-宝箱')
  assert.equal(await p.evaluate(()=>checkDive.getHint().control),'right')
  await aim();await waitFrames(40);await release()
  assert.equal(await p.evaluate(()=>checkDive.getHint().control),'left')
  await snap('教学-增益')
  await p.evaluate(()=>{pad.down(101,79,731);pad.motion(101,79,683)})
  await waitFrames(110);await p.evaluate(()=>pad.up(101,79,683))
  assert.equal((await view()).mode,'play');assert.equal((await view()).gun,0);assert.equal((await view()).ammo[1],150)
  assert.equal((await view()).hint,'equip');await snap('教学-切枪')
  await tap(184,632);assert.equal((await view()).gun,1)
  await p.evaluate(()=>{pad.down(101,79,731);pad.motion(101,79,683)})
  await aim();await go(1150);await snap('教学-连射');await go(1615);await release()
  const rifle=(await view()).ammo[1];assert(rifle<150&&rifle>0, 'rifle remaining '+rifle)
  await tap(340,635);assert.equal((await view()).ammo[1],rifle)
  await go(1722);await snap('教学-氧气瓶')
  await go(1812);await snap('首件藏品');await go(1872);assert.equal((await view()).tanks,1)
  await go(2025);await snap('教学-气闸')
  await go(2220);await waitFrames(45);await snap('教学-入舱');await waitFrames(65);await snap('教学-送达')
  let st=await view();console.log('Tutorial result',st);assert.equal(st.mode,'win');assert.equal(st.guide,false);assert.equal(st.air,100)
  await next(1)
  await tap(35,117);await tap(183,489);await snap('航线图')
  await tap(180,520);assert.equal((await view()).mode,'pause')
  await tap(280,679);await tap(195,434);assert.equal((await view()).mode,'ready')
  await p.evaluate(src=>{window.drive=eval('('+src+')')},drive.toString())
  for(let i=1;i<=4;i++){
   const pts=await p.evaluate(src=>eval('('+src+')')(checkDive,false,true),path.toString())
   await snap('第'+(i+1)+'关-安全屋');await finishRadio()
   const phases=new Set()
   let shot=0,called=false
   for(const pt of pts){
    let frame=0
    while(frame<1800+battleFrames){
     const a=await p.evaluate(pt=>{
       const g=checkDive
       const done=()=>!g.boss?.active&&Math.hypot(pt.x-g.p.x,pt.y-g.p.y)<=2
       for(let j=0;j<60&&!done()&&['play','ready'].includes(g.mode);j++)window.drive(g,g.boss?.state==='dead'&&(g.boss.mailDrop||g.boss.lampDrop)||pt)
       window.preview()
       return {done:done(),mode:g.mode,d:g.nav().d,call:g.dock.call?.key,phase:g.boss?.state==='fight'?g.boss.phase:null}
     },pt)
     if(a.call==='gate'){
       assert(!called);called=true
       const moment=await view()
       await waitFrames(52);await snap('灯母-让路通话')
       assert.match(await visibleText(),/塔底下那道光/)
       await tap(192,210);await waitFrames(61);assert.match(await visibleText(),/一亮就喊我/)
       const after=await view()
       assert.equal(after.time,moment.time);assert.equal(after.air,moment.air)
       assert(await p.evaluate(()=>!!checkDive.boss.lampDrop&&!checkDive.queenDrop),'夜灯要留给玩家拾取')
       await tap(192,210)
     }
     if(a.mode==='fan'){
       assert.equal(i,2)
       await snap('首次遇见逆流风扇')
       assert.match(await visibleText(),/射击风扇中央的橙色阀门.*停转 6 秒.*右摇杆/)
       const card=await view();await waitFrames(180);assert.deepEqual(await view(),card)
       await tap(193,549);assert.equal((await view()).mode,'play')
     }else if(a.mode!=='play')break
     if(a.phase!=null&&!phases.has(a.phase)){
       phases.add(a.phase);await snap('第'+(i+1)+'关-首领阶段'+a.phase)
     }
     if(i===1&&pt.x===625&&a.d===1250&&frame===120)await snap('支舱寻物')
     if(i===1||i===2||i===4){
       const events=i===1?[[835,'横穿分拣桥'],[1248,'分拣桥-支路'],[1575,'分拣桥-捷径'],[2300,'分拣桥-上行']]:i===2?[[410,'珊瑚窄峡-右行'],[1040,'窄峡-斜行'],[1810,'珊瑚窄峡-阀门'],[2130,'珊瑚窄峡-捷径'],[2660,'窄峡-怪群']]:[[990,'航标塔-阀门'],[4050,'航标塔-下潜'],[9950,'航标塔-南门']]
       if(shot<events.length&&a.d>=events[shot][0])await snap(events[shot++][1])
     }
     if(i===3&&a.d>2200&&shot===0){await snap('船坞-船腹');shot++}
     if(a.done){if(await p.evaluate(()=>Math.hypot(checkDive.p.x-checkDive.sea.room.x,checkDive.p.y-checkDive.sea.room.y)<5))await snap('侧舱-'+(i+1));break}
     frame+=60
    }
    assert(frame<1800+battleFrames,'路线超时 '+JSON.stringify([i+1,pt]))
    if((await view()).mode==='win')break
   }
   st=await view();console.log('Route',i+1,st.mode,st.time.toFixed(1),st.kills);assert.equal(st.mode,'win')
   assert(await p.evaluate(()=>checkDive.progress().found===checkDive.progress().total&&checkDive.nets===0))
   if(i===2||i===4)assert.equal(await p.evaluate(()=>checkDive.boss.state),'dead')
   if(i===4){
     assert(called)
     await waitFrames(70)
     for(const phrase of [/三号塔亮了/,/您能放心歇着了/,/还用上/,/窗边那帮人/,/末班船快靠岸了.*接接他们/]){
       await waitFrames(90);assert.match(await visibleText(),phrase)
       if(phrase.source.includes('末班船'))await snap('灯母-调度接船')
       await tap(195,220)
     }
     assert.equal(await p.evaluate(()=>checkDive.dock.call),null)
     for(const phrase of [/阿波，你不来吗/,/谁守着电台/,/那你不要挂断，我带你一起去听船笛。/]){
       await waitFrames(58);assert.match(await visibleText(),phrase)
       const revealed=phrase.source.includes('听船笛')
       const harborLit=await p.evaluate(()=>{
         const c=document.querySelector('main canvas').getContext('2d')
         // 取渡船所在区域，避开对话和底部按钮。
         const data=c.getImageData(40,305,90,80).data
         return data.some((v,i)=>i%4!==3&&v>10)
       })
       assert.equal(harborLit,revealed,'听船笛之前应保持黑场')
       if(revealed)await snap('第一章-码头通话')
       await tap(194,394)
     }
     const beats=await p.evaluate(()=>{
       const s=checkDive,ctx=document.querySelector('main canvas').getContext('2d')
       const radial=ctx.createRadialGradient,text=ctx.fillText,events=[]
       let lit=null,last=null
       const words=[],sky=s.route.finale
       ctx.createRadialGradient=function(x,y,...a){
         if(x===384&&y===323)lit='船'
         if(x===586&&y===509)lit='珠'
         return radial.call(this,x,y,...a)
       }
       ctx.fillText=function(v,...a){
         if((v===sky.caption?this.globalAlpha>.95:/我在这儿|我看见你啦/.test(v))&&!words.some(line=>line[0]===v)){
           words.push([v,events.length])
         }
         return text.call(this,v,...a)
       }
       try{
         for(let j=0;j<120&&s.clock-s.screenStart<s.dock.finaleAt+sky.signalAt+5.15;j++){
           for(let f=0;f<4;f++)s.tick(1/60)
           lit=null;window.preview()
           if(lit&&lit!==last)events.push(lit)
           last=lit
         }
       }finally{delete ctx.createRadialGradient;delete ctx.fillText}
       return {events,words,time:s.elapsed}
     })
     assert.deepEqual(beats,{events:['船','船','珠','珠','珠'],words:[
       ['今晚，青屿港的末班船按时靠岸了。',5]
     ],time:st.time})
     await snap('第一章-回港暗号')
   }
   const delay=await p.evaluate(()=>Math.max(0,Math.ceil((checkDive.resultDelay-(checkDive.clock-checkDive.screenStart))*60)))
   await waitFrames(delay+40);await snap(i===4?'回港':'投递成功-'+i)
   if(i===2){
     assert(await p.evaluate(()=>checkDive.boss.letterUnlocked&&checkDive.bossRecords[2].kills===1))
     await tap(196,203);await snap('蟹不让-首胜拆信')
     assert.equal(await p.evaluate(()=>checkDive.boss.letterUnlocked),false)
     await tap(195,675);assert.equal((await view()).mode,'win')
   }
   if(i===4){
     assert(await p.evaluate(()=>checkDive.boss.lampUnlocked&&checkDive.queenDrop&&checkDive.bossRecords[4].kills===1))
     // 通过触控点开真实结算奖励。仅检查一帧主画布上的文字，避免把其他页的缓存当作当前页。
     assert.match(await visibleText(),/查看申请单/)
     await tap(196,203);await snap('灯母-首胜维修申请单')
     const sheet=await visibleText()
     for(const word of ['设施维修申请单','三号塔的小住户们','影响我妈睡觉。','返回结算','小传'])assert(sheet.includes(word),'点夜灯应直接显示申请单，缺少 '+word)
     assert.doesNotMatch(sheet,/她的影子里|值班表|读后记/)
     assert.equal(await p.evaluate(()=>checkDive.boss.lampUnlocked),false)
     await tap(84,406);assert.match(await visibleText(),/后记/)
     const cdp=await p.context().newCDPSession(p)
       const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
       await touch('touchStart',{x:199,y:555})
       await touch('touchMove',{x:199,y:336})
       await touch('touchEnd')
       await cdp.detach()
     await p.evaluate(()=>window.settleBoard());await snap('灯母-首胜后记')
     assert.match(await visibleText(),/小家伙已经睡在了她的影子里。/)
     await tap(195,675);assert.equal((await view()).mode,'win')
     const result=await visibleText()
     assert.match(result,/开启第二章 · 雪落无声/);assert.match(result,/重温回港/)
     const record=()=>p.evaluate(()=>{const s=checkDive;return [s.elapsed,s.bests,s.bossRecords,s.album,s.stamps,s.runId]})
     const before=await record()
     await tap(118,601);await waitFrames(68);assert.match(await visibleText(),/查看结算/)
     await tap(195,746);await waitFrames(46);assert.match(await visibleText(),/重温回港/)
     assert.match(await visibleText(),/主界面/)
     assert.deepEqual(await record(),before,'回看不能重复记分、延长通关用时或发放藏品')
     assert.doesNotMatch(result,/影响我妈睡觉|设施维修申请单|她的影子里/)
   }
   await next(i+1)
  }
  await snap('第二章-摄影委托')
  assert.equal(await p.evaluate(()=>checkDive.dock.photoIntro),0)
  await tap(327,111)
  assert.equal(await p.evaluate(()=>checkDive.dock.photoIntro),-1)
  await finishRadio()
  await tap(35,117);await tap(183,489)
  assert.match(await visibleText(),/海沟里的摄影师/)
  await tap(290,205)
  assert.match(await visibleText(),/青屿港邮路/)
  await snap('第一章-全线点亮');await tap(150,350);assert.equal((await view()).level,0)
  await tap(35,117);await tap(280,490);await tap(259,261)
  for(let i=1;i<=5;i++){await snap('收集图鉴-'+i);if(i<5)await tap(334,310)}
  await tap(188,669);await tap(191,431);await finishRadio()
  await p.evaluate(()=>{checkDive.move(0,-1);for(let k=0;k<7060;k++)checkDive.tick(1/60);window.preview()})
  assert.equal((await view()).mode,'lost');await snap('耗氧失败')
  await tap(191,504);await tap(188,562);assert.equal((await view()).mode,'lost')
  for(let i=0;i<2;i++){
    await tap(190,503);await p.evaluate(()=>{for(let k=0;k<183;k++)checkDive.tick(1/60);window.preview()})
    await tap(188,559);assert.equal((await view()).mode,'play');assert.equal((await view()).air,100)
    await p.evaluate(()=>{for(let k=0;k<6200;k++)checkDive.tick(1/60);window.preview()})
    assert.equal((await view()).mode,'lost')
  }
  await tap(190,503);assert.equal(await p.evaluate(()=>checkDive.adBusy),false)
  await tap(132,569);assert.equal((await view()).mode,'ready')
  await tap(35,117);await tap(292,580);assert.equal((await view()).hint,'move')
  await tap(35,117);await tap(292,580);assert.equal((await view()).mode,'ready')
  await finishRadio()
  await p.keyboard.down('Space');await waitFrames(11);await p.keyboard.up('Space')
  await p.keyboard.press('KeyR');assert(await p.evaluate(()=>checkDive.reload>1))
  await waitFrames(73);assert.equal((await view()).ammo[0],12)
  assert.deepEqual(errors,[]);console.log('PASS touch tutorial, levels, UI, manuals, loss, rewarded revival cap, free retry')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
