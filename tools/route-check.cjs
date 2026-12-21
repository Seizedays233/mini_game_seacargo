'use strict'
// 通过触控接口投递完整教学关。固定 60 帧模拟，屏幕顶部为微信胶囊预留 84px。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const {drive,path,battleFrames}=require('./balance.cjs')
;(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const raw=fs.readFileSync('试玩/深海急送_Demo.html','utf8')
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  const html=raw.replace('return {resize,frame,down','window.checkDive=s;window.preview=draw;window.pad={down,motion,up};return {resize,frame,down')
    .replaceAll('requestAnimationFrame(frame)','void 0').replace('port.resize(w,h,devicePixelRatio||1,parseFloat(inset.paddingTop)||0,parseFloat(inset.paddingBottom)||0)','port.resize(w,h,1,84,34)')
  await p.setContent(html)
  const snap=async(name)=>{await p.evaluate(()=>window.preview());await p.screenshot({path:'测试/'+name+'.png'})}
  const view=()=>p.evaluate(()=>{const s=checkDive;return {mode:s.mode,level:s.level,hint:s.getHint()?.key,
    ammo:s.ammo,gun:s.weapon,bubbles:s.bubbles,tanks:s.tanks,kills:s.kills,nets:s.nets,guide:s.guide,music:s.music,sound:s.sound,
    time:s.elapsed,d:s.startY-s.p.y,air:s.air}})
  const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.evaluate(()=>window.preview())}
  const go=async(d)=>p.evaluate(d=>{
    const s=checkDive
    for(let i=0;i<1100&&s.startY-s.p.y<d&&s.mode==='play';i++)s.tick(1/60)
    window.preview()
  },d)
  const aim=()=>p.evaluate(()=>{pad.down(202,311,731);pad.motion(202,311,689);preview()})
  const release=()=>p.evaluate(()=>{pad.up(202,311,689);preview()})
  assert.equal((await view()).mode,'intro')
  await snap('首次出发');await tap(132,631);await snap('关闭教学')
  assert.equal(await p.evaluate(()=>checkDive.guideCheck),false)
  await tap(132,631);await tap(155,698)
  await snap('出发')
  assert.equal((await view()).hint,'move')
  await tap(35,117);await tap(280,490);await snap('敌人图鉴')
  await tap(156,315);await snap('武器图鉴');await tap(235,316);await snap('道具图鉴')
  await tap(312,316);await snap('收集品-未发现');await tap(322,363);await snap('收集品-未解锁')
  await tap(187,604);await tap(193,432)
  await tap(209,632);assert.equal((await view()).gun,0)
  await p.evaluate(()=>{pad.down(101,79,731);pad.motion(101,79,683)})
  const waitFrames=n=>p.evaluate(n=>{while(n-->0)checkDive.tick(1/60);window.preview()},n)
  const next=async level=>{
    await tap(195,545)
    assert.equal((await view()).mode,'transit')
    await waitFrames(30);await snap('转场-第'+(level+1)+'关')
    if(level===3){
      await waitFrames(90);await snap('潜艇-穿越海沟')
      await waitFrames(90);await snap('潜艇-抵达船坞')
    }
    assert.equal((await view()).mode,'transit')
    if(level===1)await waitFrames(42)
    else await tap(195,410)
    const state=await view()
    assert.equal(state.mode,'ready');assert.equal(state.level,level)
    assert.equal(state.time,0);assert.equal(state.air,100)
    assert.deepEqual(state.ammo,[12,0,0,0])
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
  await snap('教学-冲刺')
  await tap(195,731);await go(862);assert.equal((await view()).nets,1)
  await snap('教学-武器箱')
  await waitFrames(100);assert.equal((await view()).mode,'weapon');await snap('首次拾取步枪')
  const intro=await view();await waitFrames(120);assert.deepEqual(await view(),intro)
  await tap(195,549);assert.equal((await view()).gun,0);assert.equal((await view()).ammo[1],100)
  assert.equal((await view()).hint,'equip');await snap('教学-切枪')
  await tap(184,632);assert.equal((await view()).gun,1)
  await p.evaluate(()=>{pad.down(101,79,731);pad.motion(101,79,683)})
  await aim();await go(1150);await snap('教学-连射');await go(1615);await release()
  const rifle=(await view()).ammo[1];assert(rifle<40&&rifle>0, 'rifle remaining '+rifle)
  await tap(340,635);assert.equal((await view()).ammo[1],rifle)
  await go(1722);await snap('教学-氧气瓶')
  await go(1812);await snap('首件藏品');await go(1872);assert.equal((await view()).tanks,1)
  await go(2025);await snap('教学-气闸')
  await go(2220);await waitFrames(45);await snap('教学-入舱');await waitFrames(45);await snap('教学-送达')
  let st=await view();console.log('Tutorial result',st);assert.equal(st.mode,'win');assert.equal(st.guide,false);assert.equal(st.air,100)
  await next(1)
  await tap(35,117);await tap(183,489);await snap('航线图')
  await tap(180,520);assert.equal((await view()).mode,'pause')
  await tap(170,600);await tap(195,434);assert.equal((await view()).mode,'ready')
  await p.evaluate(src=>{window.drive=eval('('+src+')')},drive.toString())
  for(let i=1;i<=4;i++){
   const pts=await p.evaluate(src=>eval('('+src+')')(checkDive,false,true),path.toString())
   await snap('第'+(i+1)+'关-安全屋')
   const phases=new Set()
   let shot=0
   for(const pt of pts){
    let frame=0
    while(frame<1800+battleFrames){
     const a=await p.evaluate(pt=>{
       const g=checkDive
       const done=()=>!g.boss?.active&&Math.hypot(pt.x-g.p.x,pt.y-g.p.y)<=2
       for(let j=0;j<60&&!done()&&['play','ready'].includes(g.mode);j++)window.drive(g,pt)
       window.preview()
       return {done:done(),mode:g.mode,d:g.nav().d,k:g.lastGun,phase:g.boss?.state==='fight'?g.boss.phase:null}
     },pt)
     if(a.mode==='weapon'){
       await snap('首次拾取-'+a.k);await tap(193,549)
     }else if(a.mode!=='play')break
     if(a.phase!=null&&!phases.has(a.phase)){
       phases.add(a.phase);await snap('第'+(i+1)+'关-首领阶段'+a.phase)
     }
     if(i===1&&pt.x===625&&a.d===1250&&frame===120)await snap('支舱寻物')
     if(i===1||i===2||i===4){
       const events=i===1?[[835,'横穿分拣桥'],[1248,'分拣桥-支路'],[1575,'分拣桥-捷径'],[2300,'分拣桥-上行']]:i===2?[[410,'珊瑚窄峡-右行'],[1040,'窄峡-斜行'],[1810,'珊瑚窄峡-阀门'],[2130,'珊瑚窄峡-捷径'],[2660,'窄峡-怪群']]:[[990,'航标塔-阀门'],[4050,'航标塔-下潜'],[21000,'航标塔-南门']]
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
   assert(await p.evaluate(()=>checkDive.progress().found===checkDive.relics.length&&checkDive.nets===0))
   if(i===2||i===4)assert.equal(await p.evaluate(()=>checkDive.boss.state),'dead')
   await waitFrames(88);await snap(i===4?'回港':'投递成功-'+i)
   if(i<4)await next(i+1)
   else await tap(195,545)
  }
  await snap('全线点亮');await tap(150,323);assert.equal((await view()).level,0)
  await tap(35,117);await tap(280,490);await tap(312,316)
  for(let i=1;i<=5;i++){await snap('收集图鉴-'+i);if(i<5)await tap(322,363)}
  await tap(188,605);await tap(191,431)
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
  await p.keyboard.down('Space');await waitFrames(11);await p.keyboard.up('Space')
  await p.keyboard.press('KeyR');assert(await p.evaluate(()=>checkDive.reload>1))
  await waitFrames(73);assert.equal((await view()).ammo[0],12)
  assert.deepEqual(errors,[]);console.log('PASS touch tutorial, levels, UI, manuals, loss, rewarded revival cap, free retry')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
