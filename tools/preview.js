// 本机审关入口和临时进度仅加入试玩目录里的离线版本。
const bossPreview=Number(params.get('boss')),previewLevel=[3,5].includes(bossPreview)?bossPreview:Number(params.get('preview'))
const desktopTools=params.get('desktop')==='1'||false/*OFFLINE_DESKTOP*/
const review=Number.isInteger(previewLevel)&&previewLevel>=1&&previewLevel<=5||params.get('tutorial')==='1'
const desktop=desktopTools||(!review&&keyboardInput)
const trial=review&&(desktop||params.get('tutorial')==='1')?{'harbor-v1-open':4,'harbor-v1-last':previewLevel>=1&&previewLevel<=5?previewLevel-1:0,
  'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-taught':11}:Number.isInteger(previewLevel)&&previewLevel>=1&&previewLevel<=5?
  {'harbor-v1-open':4,'harbor-v1-last':previewLevel-1,'harbor-v1-guide':previewLevel===1?'on':'off'}:null
// 桌面审关、临时试玩和正常网页版的账户、模拟复活、布局分别保存。
const sandboxKey=desktopTools?(review?'seacargo-pc-':'seacargo-port-'):trial?'seacargo-preview-':'seacargo-web-'
const trialPersistent=k=>/^harbor-v1-(layout(At)?|enemyLog|bossMet|bossLog[24]|crabMail|queenDrop)$/.test(k)
const finalePreview=previewLevel===5&&!bossPreview&&params.get('ending')==='1'&&!params.get('relic')
if(finalePreview)unlock(false)
const playerOptions={
 review(n,boss,gate,dock){
   location.search='?desktop=1&'+(boss?'boss':'preview')+'='+(n+1)+(gate?'&approach=1':'')+(dock?'&dock=1':'')
 },
 deviceRead,deviceWrite,lobby:!review,previewRun:review,explicitStage:!!previewLevel,
 exitReview:review?()=>{location.search=desktop?'?desktop=1':''}:null,
 desktop,bossPreview,dockPreview:desktop&&previewLevel===3&&params.get('dock')==='1',
 fanPreview:previewLevel===3&&!bossPreview&&params.get('fan')==='1'&&!params.get('dock')&&!params.get('relic'),
 gatePreview:desktop&&[3,5].includes(bossPreview)&&params.get('approach')==='1',
 finalePreview,previewAudioReady:()=>!audio||audio.state==='running',
 switchPhone:desktopTools?()=>{port.setPhone(true);fit()}:null,tutorial:params.get('tutorial')==='1',
 read(k){if(trial)return trialPersistent(k)?deviceRead(k):trial[k];try{return localStorage.getItem(k)}catch(e){}},
 write(k,v){if(trial){if(trialPersistent(k))return deviceWrite(k,v);trial[k]=v;return true}try{localStorage.setItem(k,v);return true}catch(e){return false}},
}
