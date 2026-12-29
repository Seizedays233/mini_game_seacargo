// 普通网页的账号、教程、设置与进度共用本机独立存储，首次打开不导入旧试玩档。
const bossLevel=requireLocal('./archive').bossLevels.find(i=>String(i+1)===params.get('boss'))
const fullTrial=params.get('gallery')==='1'||params.get('full')==='1'
const sandboxKey=bossLevel!=null||fullTrial?'seacargo-trial-':'seacargo-play-'
const desktop=keyboardInput
const playerOptions={desktop,lobby:true,deviceRead,deviceWrite,read:deviceRead,write:deviceWrite}
// 关卡、账号、设备设置都留在本页，不向普通档写入模拟进度。
if(bossLevel!=null||fullTrial){
 const memory=new Map()
 const read=k=>memory.get(k)??null,write=(k,v)=>{memory.set(k,String(v));return true}
 Object.assign(playerOptions,{read,write,deviceRead:read,deviceWrite:write})
 const name=requireLocal('./brand').name
 if(bossLevel!=null){
   const stage=bossLevel+1
   // 默认直接进入第一阶段，万响跳过诱灯。指定盖婶招式时依然按首次出现的阶段开始。
   const {phasePreview,teaKit}=bossTrial(stage,true,1)
   document.title=name+' · 首领试玩'
   write('harbor-v1-open',requireLocal('./voyage').routes.length-1)
   write('harbor-v1-last',bossLevel)
   write('harbor-v1-guide','off');write('harbor-v1-taught',11);write('harbor-v1-intros',127)
   Object.assign(playerOptions,{lobby:false,previewRun:true,explicitStage:true,bossPreview:stage,phasePreview,
     exitReview:()=>{location.search=fullTrial?'?gallery=1':''}})
   if(teaKit&&phasePreview)playerOptions.rogueStart={level:bossLevel,mode:'stage'}
 }else{
   document.title=name+' · 全存档试玩'
   const {profile,credit}=demoProgress(false,true)
   write('harbor-account-demo',JSON.stringify(profile))
   for(const [key,value] of Object.entries({guide:'off',skip:'yes',taught:11,intros:127}))write('harbor-account-demo-'+key,value)
   Object.assign(playerOptions,{fullTrial:true,trialCredit:credit})
 }
}
