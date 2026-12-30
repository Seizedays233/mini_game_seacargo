'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {seeded,path}=require('./balance.cjs')
const story=require('../minigame/photo-story')
const {startOf}=require('../minigame/chapters')
const deep=require('../minigame/deep-battle')
const commission=require('../minigame/commission')
const voice=require('../minigame/voice')
const {makeRun,validRun}=require('../minigame/clear-record')
const drive=require('./rogue-boss-stress.cjs').createDeepDriver(79)
const save={'harbor-v1-open':4,'harbor-v1-stamps4':1,'harbor-v1-last':4,'harbor-v1-guide':'off'}
const tones=[]
const env=()=>({read:k=>save[k],write:(k,x)=>save[k]=x,random:seeded(79),sound:k=>tones.push(k)})
for(const [i,scene] of story.intro.entries()){
 const line=voice.intro(scene),text=scene.lines.join('')
 assert.equal(line.count(0),0)
 assert(line.count(.9)>0&&line.count(.9)<text.length)
 assert.equal(line.count((scene.seconds||4.75)-.55),text.length)
 assert(line.beats.length>2)
 assert(line.beats.every(b=>b.key.startsWith(scene.who==='阿波'?'talkBo':'talkJiao')))
 for(const beat of line.beats){
   const letter=line.letters.indexOf(beat.at)
   assert(letter>=0&&!/[，。？！…]/.test(text[letter]))
 }
 if(i===7)assert(line.beats[0].at>.3,'接收器变成 16 再说话')
}
// 机械计数窗与快门共用一条时间轴。验证跳过、停留、极短屏和长屏的绘制，不依赖浏览器或原画加载。
{
 const {dive,intro}=story
 assert.deepEqual(intro[3].cues,[[dive.flash,'shutter']])
 assert.deepEqual(intro[4].cues,[[0,'trenchRush'],[.76,'cameraSink']])
 assert.match(intro[6].lines.join(''),/十七张/)
 assert.doesNotMatch(intro[6].lines.join(''),/二十三|23/)
 assert.match(intro[7].lines[0],/十六张/)
 for(const [height,top,bottom] of [[568,42,20],[844,84,34],[935,65,24]]){
   function frame(photoIntro,introAge,cinematic=false){
     const words=[],stack=[]
     const c=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){
       assert(stack.length);this.globalAlpha=stack.pop()
     },fillText(text){words.push(text)},drawImage(){}},{get(o,k){
       if(k in o)return o[k]
       if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}})
       return (...args)=>{assert(args.every(Number.isFinite),'绘图坐标非法 '+String(k))}
     }})
     const ui={label(text){
       if(/^\d+$/.test(text))words.push(text)
       if(cinematic)assert.doesNotMatch(text,/跳过|点击|接下委托|自动  Ⅱ|手动  ▷/)
     },box(){},register(key,x,y,w,h){
       assert(!cinematic,'导出画面不应包含可交互的控件')
       assert(x>=0&&y>=top&&x+w<=390&&y+h<=height-bottom,key+' 超出安全区')
     }}
     commission(c,height,top,bottom,ui,{photoIntro,introAge,autoIntro:false,cinematic},{receiver:{}})
     assert.equal(stack.length,0)
     return words
   }
   assert.deepEqual(frame(2,120),['24'])
   assert.deepEqual(frame(3,dive.flash-.02),['24'])
   assert.deepEqual(frame(3,dive.flash+.02),['23'])
   for(const age of [0,dive.snap-.01,dive.snap+.01,1.3,1.75,3,120])frame(4,age)
   for(const cinema of [false,true]){
     for(const age of [0,.22,3.32,5.6,120])assert.deepEqual(frame(6,age,cinema),['17'])
     assert.deepEqual(frame(7,0,cinema),['17'])
     assert.deepEqual(frame(7,.13,cinema),['17','16'])
     assert.deepEqual(frame(7,.26,cinema),['16'])
     for(const i of [8,9])for(const age of [0,.14,120])assert.deepEqual(frame(i,age,cinema),['16'])
   }
 }
}
// 初始镜头和最后一帧等玩家，回忆段连续自动播放。切到后台时画面和音效一起停下。
{
 const read=k=>({'harbor-v1-open':9,'harbor-v1-last':5,'harbor-v1-guide':'off'})[k]
 const cues=()=>heard.filter(k=>k!=='click'&&!k.startsWith('talk'))
 const heard=[],test=create({read,write:()=>true,previewRun:true,sound:k=>heard.push(k)})
 const step=n=>{while(n-->0)test.tick(1/60)}
 step(420);assert.equal(test.dock.photoIntro,0)
 assert.deepEqual(heard,voice.intro(story.intro[0]).beats.map(b=>b.key))
 test.advanceRadio();step(40);test.pause(true)
 assert(heard.some(k=>k.startsWith('talkJiao')))
 const age=test.dock.introAge,total=heard.length;step(120);assert.equal(test.dock.introAge,age);assert.equal(heard.length,total)
 test.resume();test.dock.autoIntro=false;step(325);assert.equal(test.dock.photoIntro,1)
 test.dock.autoIntro=true;step(60*39)
 assert.equal(test.dock.photoIntro,story.intro.length-1)
 assert.deepEqual(cues(),['pierBell','shutter','trenchRush','cameraSink','receiver','shutter','receiver'])
 assert.equal(test.elapsed,0);assert.equal(test.air,100);assert.equal(test.fired,0)
 test.advanceRadio();assert(test.awaitingRadio())
 test.reset(5);test.advanceRadio();test.advanceRadio(true)
 assert.equal(test.dock.photoIntro,-1)
 heard.length=0;step(120)
 assert(!heard.some(k=>k.startsWith('talkJiao')))
 assert(!heard.some(k=>['shutter','trenchRush','cameraSink','receiver'].includes(k)))
 test.reset(5);test.dock.autoIntro=false
 for(let n=0;n<6;n++)test.advanceRadio()
 heard.length=0;step(420)
 assert.deepEqual(cues(),['receiver'])
 test.advanceRadio()
 assert.equal(test.dock.photoIntro,7)
 assert.deepEqual(cues(),['receiver','shutter'])
 step(22);test.advanceRadio();step(300);test.advanceRadio();step(180)
 assert.deepEqual(cues(),['receiver','shutter','receiver'])
}
// 正常诱灯和指定阶段都通过同一条时间线。战败前不补拍，快门先响完起音再开口。
for(const hz of [30,60,120]){
 const heard=[],run=create({...env(),read:k=>k==='harbor-v1-open'||k==='harbor-v1-last'?9:save[k],
   write(){},sound:k=>heard.push(k),bossPreview:10})
 const b=run.boss,noop=()=>{},fight=require('../minigame/boss')(run,{sound:k=>heard.push(k),music:noop,controlsOff:run.controlsOff,recordBoss:noop,notice:noop,effect:noop})
 run.begin();assert.equal(b.state,'ambush');assert.equal(run.dock.remaining,2)
 run.lure=null;fight.awaken(true)
 assert.equal(deep.cue(b).words.join(''),'送上门的……哎哟，算你跑的快！')
 for(let i=0;i<3;i++)fight.hit(b.max)
 assert.equal(b.state,'dying');assert(!deep.cue(b))
 const count=()=>heard.filter(t=>t==='shutter').length
 let seen=false
 for(let i=0;i<3*hz&&b.active;i++){
   fight.step(1/hz)
   const cue=b.active&&deep.cue(b)
   assert.equal(count(),Number(b.progress>=deep.bosses[9].shutterAt/b.span))
   assert.equal(run.dock.remaining,2-count())
   if(cue){
     assert.equal(count(),1);assert(b.progress*b.span>=deep.bosses[9].shutterAt+.35-1e-8)
     assert.equal(cue.words.join(''),'刚才那声咔嚓……可不是我学的。')
     seen=true
   }
 }
 assert(seen);assert.equal(count(),1)
}
console.log('PASS 万响扑空开场，30/60/120 Hz 战败快门单次、对白错拍和剩余底片')
const s=create(env())
assert.equal(s.unlocked,5,'通关旧档须开放海沟')
s.reset(5)
for(let level=5;level<10;level++){
 if(level>5){
   s.next();assert.equal(s.mode,'transit')
   for(let i=0;i<180&&s.mode==='transit';i++)s.tick(1/60)
 }
 assert.equal(s.level,level)
 assert.equal(s.mode,'ready')
 if(level===5){
   for(let n=0;n<story.intro.length;n++){
     assert.equal(s.dock.photoIntro,n)
     s.tick(.22);s.advanceRadio()
   }
   assert.equal(tones.filter(k=>k==='shutter').length,1)
 }
 assert.equal(s.dock.photoIntro,-1)
 s.advanceRadio();s.advanceRadio()
 assert.equal(s.mode,'play');assert.equal(s.elapsed,0)
 tones.length=0
 for(const target of path(s,true,false)){
   let frames=0
   while((Math.hypot(target.x-s.p.x,target.y-s.p.y)>2||s.boss?.active)&&!['win','lost'].includes(s.mode)){
     assert(++frames<15500,'超时 '+s.route.name+' '+s.mode)
     if(level===9&&s.boss.active&&s.boss.state!=='dying'){
       assert.equal(s.dock.remaining,2)
       assert.equal(tones.filter(k=>k==='shutter').length,2)
     }
     drive(s,target)
     if(s.mode==='lost'&&s.canRetryBoss()&&s.retries<2){s.retryBoss();s.begin()}
   }
   if(s.mode==='win'||s.mode==='lost')break
 }
 console.log(s.route.name,s.mode,s.dock.remaining+' 张',s.elapsed.toFixed(1)+' 秒',s.retries+' 次门前重试')
 assert.equal(s.mode,'win')
 const record=makeRun(s,'photo_test_0000'+level,10000)
 assert(validRun(record))
 assert.equal(s.account.clearStats().stages[level].clears,1)
 assert.equal(record.chapter,2)
 assert.equal(s.dock.remaining,16-3*(level-4))
 assert.equal(tones.filter(k=>k==='shutter').length,3)
 assert.equal(+s.account.load('arsenalBits'),7)
 for(let i=0;i<120;i++)s.tick(1/60)
}
assert(s.album[9]&2)
for(let i=0;i<story.finale.length;i++)s.advancePier()
assert(s.resultDelay<=s.clock-s.screenStart+1e-8)
assert.equal(tones.filter(k=>k==='shutter').length,4)
assert.equal(tones.filter(k=>k==='clear').length,1)
s.replayFinale();s.skipFinale()
assert.equal(tones.filter(k=>k==='clear').length,1)
assert.equal(s.account.clearStats().clears,5)
const next=create(env())
assert.equal(next.unlocked,startOf(2),'万籁井底送达后重读存档应开放第三章首关')
assert(next.album[9]&2)
assert.equal(+next.account.load('arsenalBits'),7)
console.log('PASS 海沟连续航程、底片计数、照片入柜、重复播放、跨关日志与存档')
