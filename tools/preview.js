// 本机审关入口和临时进度仅加入试玩目录里的离线版本。
const bossPreview=Number(params.get('boss')),previewLevel=[3,5,8,10].includes(bossPreview)?bossPreview:Number(params.get('preview'))
// 本机首领分段试玩。仅显式指定有效阶段时跳过诱灯，进度与普通审关也隔离。
const phase=Number(params.get('phase'))
const localReview=location.protocol==='file:'||['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const rangeTrial=localReview&&params.get('range')==='1'&&!['preview','boss','tutorial','relic'].some(k=>params.has(k))
const defeatTrial=localReview&&bossPreview===8&&!params.has('approach')&&['hit','air'].includes(params.get('defeat'))
const phaseTrial=localReview&&
  !params.has('approach')&&Number.isInteger(phase)&&phase>=1&&phase<=(bossPreview===8?2:bossPreview===10?3:0)
const desktopTools=params.get('desktop')==='1'||false/*OFFLINE_DESKTOP*/
const review=rangeTrial||Number.isInteger(previewLevel)&&previewLevel>=1&&previewLevel<=10||params.get('tutorial')==='1'
const desktop=desktopTools||((!review||rangeTrial)&&keyboardInput)
const trial=review&&(rangeTrial||desktop||params.get('tutorial')==='1')?{'harbor-v1-open':9,'harbor-v1-last':rangeTrial?9:previewLevel>=1&&previewLevel<=10?previewLevel-1:0,
  'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-taught':11}:Number.isInteger(previewLevel)&&previewLevel>=1&&previewLevel<=10?
  {'harbor-v1-open':9,'harbor-v1-last':previewLevel-1,'harbor-v1-guide':previewLevel===1?'on':'off'}:null
// 桌面审关、临时试玩和正常网页版的账户、模拟复活、布局分别保存。
const secondSave=desktopTools&&!review&&params.get('chapter')==='2'&&!params.has('upgrades')&&!params.has('gallery')&&params.get('unlock')!=='1'
const sandboxKey=desktopTools?(secondSave?'seacargo-ch2-':review?'seacargo-pc-':'seacargo-port-'):trial?'seacargo-preview-':'seacargo-web-'
// 连续试玩使用独立的本机模拟账号，只预置第一章通关。武器解锁、配装、升级和挑战走正常流程。
if(secondSave&&!deviceRead('harbor-account-demo')){
 const stages=Array.from({length:5},()=>({stamps:1}))
 deviceWrite('harbor-account-demo',JSON.stringify({open:5,started:1,stages}))
 deviceWrite('harbor-v1-guide','off');deviceWrite('harbor-v1-taught',11);deviceWrite('harbor-v1-intros',14)
}
const trialPersistent=k=>!rangeTrial&&!phaseTrial&&!defeatTrial&&/^harbor-v1-(layout(At)?|enemyLog|bossMet|bossLog[2479]|crabMail|queenDrop)$/.test(k)
const finalePreview=previewLevel===5&&!bossPreview&&params.get('ending')==='1'&&!params.get('relic')
if(finalePreview)unlock(false)
const playerOptions={
 // 直接打开片头没有主页上的解锁手势，让第一句也能带声音完整播放。
 waitForNarration:()=>previewLevel===6&&!interacted,
 review(n,boss,gate,dock){
   location.search='?desktop=1&'+(boss?'boss':'preview')+'='+(n+1)+(gate?'&approach=1':'')+(dock?'&dock=1':'')
 },
 deviceRead,deviceWrite,lobby:!review,previewRun:review,explicitStage:!!previewLevel,
 phasePreview:phaseTrial?(s,awaken)=>{
   if(s.level+1!==bossPreview)return false
   const b=s.boss
   if(b.state==='ambush'){s.lure=null;awaken(true)}
   b.phase=phase
   b.hp=Math.round(b.max*(phase===1?1:!b.big?.4:phase===2?.65:.30))
   if(phase===3){
     b.riseFrom=b.y;b.y=b.cy-98
     s.p.y=b.cy+150;s.p.angle=s.p.face=-Math.PI/2;s.lookY=-1
   }
   return true
 }:null,
 exitReview:review?()=>{location.search=desktopTools?'?desktop=1':''}:null,
 ventPreview:previewLevel===7&&params.get('vent')==='1'&&!params.has('clam'),
 // 用黑烟花园的第一只野生滤壳蚌演示合壳压制。只移动试玩起点，不替换战斗逻辑。
 clamPreview:previewLevel===7&&params.get('clam')==='1'?s=>{
   const target=s.enemies.find(e=>e.type===6)
   if(!target)return false
   Object.assign(s.p,{x:target.x,y:target.y-166,face:Math.PI/2,angle:Math.PI/2})
   s.protected=false;s.dock.open=1
   target.wait=.85
   return true
 }:null,
 lurePreview:!bossPreview&&params.get('lure')==='1'?previewLevel:0,
 desktop,bossPreview,dockPreview:desktop&&previewLevel===3&&params.get('dock')==='1',
 fanPreview:previewLevel===3&&!bossPreview&&params.get('fan')==='1'&&!params.get('dock')&&!params.get('relic'),
 gatePreview:desktop&&[3,5,8,10].includes(bossPreview)&&params.get('approach')==='1',
 finalePreview,previewAudioReady:()=>!audio||audio.state==='running',
 switchPhone:desktopTools?()=>{port.setPhone(true);fit()}:null,tutorial:params.get('tutorial')==='1',
 read(k){if(trial)return trialPersistent(k)?deviceRead(k):trial[k];if(secondSave)return deviceRead(k);try{return localStorage.getItem(k)}catch(e){}},
 write(k,v){if(trial){if(trialPersistent(k))return deviceWrite(k,v);trial[k]=v;return true}if(secondSave)return deviceWrite(k,v);try{localStorage.setItem(k,v);return true}catch(e){return false}},
}
if(phaseTrial||defeatTrial||rangeTrial){playerOptions.deviceRead=playerOptions.read;playerOptions.deviceWrite=playerOptions.write}
// 联动与衍生试射只在本机开放。刷新后恢复示例，收藏和装备不写入真实账号。
if(rangeTrial)playerOptions.rangeSample=()=>{
 const sample=requireLocal('./range-saves').base()
 const {linkStart,linkLevel,gated,farPerk}=requireLocal('./rogue-catalog')
 const parts=requireLocal('./workshop').groups[0].slots
 Object.assign(sample,{level:9,weapon:1,slots:[0,1,4,6],mods:['reserve','last']})
 sample.levels[parts[1]]=sample.levels[parts[4]]=linkLevel
 sample.guns[1]={stars:9,perks:[0,1,2,0,1,3,0,1,4],evos:[0,linkStart+4,0]}
 sample.guns[4]={stars:9,perks:[0,1,2,0,1,3,0,1,4],evos:[0,linkStart+1,gated]}
 sample.guns[6]={stars:3,perks:[farPerk,1,0],evos:[gated]}
 return sample
}
// 临时审关只预置低氧和首招。开火后走真实伤害、应急氧气和失败流程。
if(defeatTrial)playerOptions.phasePreview=s=>{
 if(s.level!==7)return false
 const b=s.boss
 b.cooldown=8
 if(params.get('defeat')==='hit'){
   s.air=9
   b.cast={move:'slam',age:0,span:3.23,from:{x:b.x,y:b.y},target:{x:s.p.x,y:s.p.y},lock:1.35,land:2.35}
 }else s.air=s.route.drain*s.gear.drain*1.85/s.gear.tank
 return false
}
