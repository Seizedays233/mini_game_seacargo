'use strict'
// 所有时间均由游戏帧推进。泊位始终使用原航道坐标，艇身移动时镜头留在码头。
const voice=require('./voice')
const photos=require('./photo-story')
const tea=require('./tea-story')
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(a,b,t){
 const k=clamp((t-a)/(b-a))
 return k*k*(3-2*k)
}
const voyageSeconds=2.45,arrivalSeconds=1.55
// 在航行声两端各留一段镜头，由地方详图拉远到海域，再推近下一站。
const atlasTravel={depart:.82,arrive:.82+voyageSeconds,duration:.82+voyageSeconds+1.03}
const crossesSea=level=>level===5||level===10
// 测潮桩、兜雪篮、冷凝炉、沉星吊舱、翻镜潜钟。可随时跳过，不占用航程氧气。
const diveSeconds=[2.3,2.5,2.5,2.7,2.7]
// 与过场绘制共用进度，跳过水闸时直接切场，不补播后续动作。
const lockTiming={closed:.32,reopen:.61}
// 救援艇驶入、放索、扣合和冲出水面。画面和音效共用同一组时刻。
const rescueTiming={arrive:.10,reel:.43,catchAt:.92,dash:1.49,end:2.16}
module.exports=function createDocking(s,sound){
 function reset(){
   const aboard=s.level===3
   s.dock={photoIntro:(s.level===5||s.level===10)&&!s.challenge?0:-1,introAge:0,autoIntro:true,remaining:16-(s.level-5)*3,photoAt:-5,radio:0,reply:false,arrival:aboard?0:1,open:0,opening:0,aboard,diver:aboard?0:1,
     close:0,depart:0,queuedDash:false,queuedShot:false}
   s.resultDelay=0;s.fatalHit=null
 }
 // 对讲可以点按推进，松手阅读时也会依次播完。只在一段结束时交回操作。
 const hold=3.35
 function openCall(key,delay=0){
   s.dock.call={key,index:0,age:-delay}
 }
 function advanceCall(){
   const d=s.dock,call=d.call
   if(!call||call.age<0)return
   if(++call.index<s.route.finale[call.key].length){call.age=0;return}
   d.call=null
   if(call.key==='tower')showFinale()
   else s.controlsOff()
 }
 function tickCall(dt){
   if(!s.dock.call)return
   s.dock.call.age+=dt
   voice.radio(s).play(s.dock.call.age,dt,sound)
   if(s.dock.call.age>=hold-1e-8)advanceCall()
 }
 function finish(win){
   s.dock.settled=0
   s.dock.clearPending=win
   // 失败立即冻结战斗，邮局打捞艇提起邮包后再落下结算牌。吞食已播过扑咬，只留短暂收暗。
   s.resultDelay=win?(s.level===2?2.83:1.12):s.lure?.stage==='caught'?.28:rescueTiming.end
   if(win&&s.cinema?.canEnd())return showFinale(s.resultDelay)
   if(win&&s.route.finale&&!s.challenge){
     openCall('tower',s.resultDelay)
     // 自动播放的预计结束时间。提前点完时以实际收线时间重排插画和结算。
     showFinale(s.resultDelay+s.route.finale.tower.length*hold)
   }
   if(win&&(s.level===9||s.level===17)&&!s.challenge)showFinale(s.resultDelay)
 }
 // 等关舱、离港或回港剧情结束再响起通关旋律。重温回港只重放面板链条声。
 function resultSound(){
   if(s.dock.clearPending){
     s.dock.clearPending=false
     sound('clear')
   }
   sound('chainDrop')
 }
 // 以关门后经过的时间为基准。回看只改变结算面板的出场时间，不再次结算。
 function showFinale(at=s.clock-s.screenStart){
   if(s.mode!=='win'||!s.route.finale&&s.level!==9&&s.level!==17)return
   s.dock.finaleAt=at
   if(s.cinema?.canEnd()){
     s.resultDelay=at+s.cinema.end(at)
     return
   }
   s.resultDelay=at+(s.level===17?tea.ending.length*tea.span:s.level===9?photos.finale.length*photos.span:s.route.finale.duration)
 }
 // 在插画中翻到下一句，只平移演出时间轴，通关耗时和奖励不再更新。
 function advancePier(){
   const {pierSpan,signalAt}=s.route.finale||(s.level===17
     ?{pierSpan:tea.span,signalAt:tea.span*tea.ending.length}
     :{pierSpan:photos.span,signalAt:photos.finale.length*photos.span})
   const age=s.clock-s.screenStart
   const t=age-s.dock.finaleAt
   if(s.mode!=='win'||t<0||t>=signalAt)return
   const next=Math.floor((t+1e-8)/pierSpan)+1
   if(s.level===9&&next===photos.finale.length||s.level===17&&next===tea.ending.length)return skipFinale()
   showFinale(age-next*pierSpan)
   if(s.level===9)sound(next===1?'shutter':'click')
   if(s.level===17)sound('click')
 }
 function skipFinale(){
   const age=s.clock-s.screenStart
   if(s.mode!=='win'||!(age>=s.dock.finaleAt&&age<s.resultDelay))return
   s.resultDelay=age
   resultSound()
 }
 function dockAt(t){
   const d=s.dock
   if(t>=1-1e-8)t=1
   if(!d.arrival&&t>0)sound('subArrive')
   if(d.arrival<1&&t>=1)sound('gateLock')
   d.arrival=clamp(t)
 }
 function transit(dt){
   const prev=s.transit,sub=s.level===3
   if(crossesSea(s.level)){
     const {duration,depart}=atlasTravel
     s.transit=Math.min(1,prev+dt/duration)
     if(prev<depart/duration&&s.transit>=depart/duration)sound('subVoyage')
     return
   }
   const deep=s.level>=5&&s.level<10
   if(s.level>=10){
     s.transit=Math.min(1,prev+dt/2.15)
     if(!prev)sound('subEngine')
     if(prev<.78&&s.transit>=.78)sound('gateLock')
     return
   }
   s.transit=Math.min(1,prev+dt/(deep?diveSeconds[s.level-5]:sub?voyageSeconds:1.2))
   if(deep){
     if(!prev)sound('subEngine')
     if(prev<.77&&s.transit>=.77)sound('hatchOpen')
     return
   }
   if(sub){
     if(prev===0&&s.transit>0)sound('subVoyage')
     return
   }
   if(prev===0&&s.transit>0)sound('gateClose')
   if(prev<lockTiming.closed&&s.transit>=lockTiming.closed)sound('gateLock')
   if(prev<lockTiming.reopen&&s.transit>=lockTiming.reopen)sound('hatchOpen')
 }
 // 独立预览、首次回港与回看均按演出时间播放。跳句不补播已跳过的短音。
 function pierSound(prev,t){
   const {pier,pierSpan,signalAt}=s.route.finale
   if(t<0)return
   if(t<signalAt-1e-8){
     const i=Math.floor(t/pierSpan)
     voice.pier(pier[i]).play(t-i*pierSpan,t-prev,sound)
   }
   if(prev<signalAt+.16&&t>=signalAt+.16)sound('horn')
 }
 function settle(){
   const d=s.dock,sub=s.level===2,t=s.clock-s.screenStart,prev=d.settled
   d.settled=t
   if(s.mode==='lost'){
     if(s.resultDelay>1){
       const {arrive,reel,catchAt,dash}=rescueTiming
       if(prev<arrive&&t>=arrive)sound('subArrive')
       if(prev<reel&&t>=reel)sound('reelWind')
       if(prev<catchAt&&t>=catchAt)sound('anchorSet')
       if(prev<dash&&t>=dash)sound('dash')
     }
     if(t>=s.resultDelay&&prev<s.resultDelay)sound('chainDrop')
     return
   }
   tickCall(t-prev)
   if(s.level===17&&t>=d.finaleAt&&t<s.resultDelay){
     tea.playEnding(t-d.finaleAt,t-prev,sound)
   }
   if(!s.cinema?.clip&&s.level===9&&t<s.resultDelay&&prev<d.finaleAt+photos.span&&t>=d.finaleAt+photos.span)sound('shutter')
   if(!s.cinema?.clip&&s.route.finale&&t<s.resultDelay)pierSound(prev-d.finaleAt,t-d.finaleAt)
   const k=clamp(t/.62),q=1-(1-k)**2
   s.p.x=s.berth.x+(s.goal.x-s.berth.x)*q
   s.p.y=s.berth.y+(s.goal.y-s.berth.y)*q
   if(sub){
     d.diver=1-ease(.37,.71,t)
     d.depart=clamp((t-1.36)/1.43)
     if(t>=1.3&&prev<1.3)sound('subEngine')
   }
   const start=sub?.71:.3,stop=sub?1.24:.9
   if(t>=start&&prev<start)sound('gateClose')
   if(t>=stop&&prev<stop)sound('gateLock')
   d.close=ease(start,stop,t)
   if(t>=s.resultDelay&&prev<s.resultDelay)resultSound()
 }
 // 返回 true 表示还在潜艇内。已按下的方向和扳机留到出舱结束，无需再按一次。
 function launch(dt){
   const d=s.dock,a=s.home,p=s.p
   if(s.level!==3){
     if(d.open<1&&!s.previewBoss&&!s.dockPreview){
       if(!d.opening)sound('hatchOpen')
       d.opening+=dt
       const ahead=(p.x-a.x)*a.ux+(p.y-a.y)*a.uy
       // 近门冲刺时闸门加速退入门框，正常游动不等待动画。
       d.open=Math.max(d.open,ease(0,.53,d.opening),ease(8,54,ahead))
     }
     return false
   }
   if(!d.aboard)return false
   s.air=100
   if(d.arrival<1){
     dockAt(d.arrival+dt/arrivalSeconds)
     return true
   }
   if(s.mode==='ready')return true
   if(!d.opening)sound('hatchOpen')
   d.opening+=dt
   d.open=ease(0,.47,d.opening)
   d.diver=ease(.34,.69,d.opening)
   const out=ease(.55,1.16,d.opening)
   p.x=a.x+a.ux*86*out;p.y=a.y+a.uy*86*out
   d.aboard=out<1
   return d.aboard
 }
 return {reset,finish,transit,settle,launch,pierSound,openCall,tickCall,advanceCall,showFinale,advancePier,skipFinale}
}
module.exports.voyageSeconds=voyageSeconds
module.exports.atlasTravel=atlasTravel
module.exports.crossesSea=crossesSea
module.exports.diveSeconds=diveSeconds
module.exports.arrivalSeconds=arrivalSeconds
module.exports.lockTiming=lockTiming
module.exports.rescueTiming=rescueTiming
