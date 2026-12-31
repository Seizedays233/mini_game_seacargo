'use strict'
const {chapterOf,labels:chapterLabels,isLast}=require('./chapters')
const createDive=require('./core')
const upgradedShot=require('./rogue-fire')
const {discRange,discRank}=require('./rogue-catalog')
const picture=require('./photo-art')
const drawLure=require('./lure-art')
const lure=require('./lure')
const drawCommission=require('./commission')
const photoStory=require('./photo-story')
const teaStory=require('./tea-story')
const features=require('./feature-notices')
const notes=require('./studio-notes')
const arsenal=require('./arsenal')
const {weapons:wp}=require('./studio-stats')
const {clam,hidden:bossHidden}=require('./deep-battle')
const voice=require('./voice')
const createLobby=require('./lobby')
const harborUI=require('./harbor-ui')
const {courier}=require('./voyage')
const oxygen=require('./oxygen')
const {visibleGate}=require('./seascape')
const createHitView=require('./hit-view')
const createScatterArt=require('./scatter-art')
const createSprites=require('./sprites')
const createReef=require('./reef')
const createPilot=require('./pilot')
const createBattleView=require('./boss-view')
const {trapped:underCup,currentCup}=require('./tea-battle')
const {createFile,canRead}=require('./crab-file')
const {createEnemyFile}=require('./enemy-file')
const createCrabMail=require('./crab-mail')
const createTransit=require('./transit')
const {crossesSea}=require('./docking')
const createGuide=require('./guidance')
const createRogueView=require('./rogue-view')
const createControls=require('./controls')
const createCabinet=require('./cabinet')
const createPowderArt=require('./powder-art')
const {radius:blastRadius,cost:blastCost}=require('./explosives')
const createSettings=require('./settings')
const equipmentArt=require('./equipment-art')
const createShare=require('./relic-share')
const createCollectionView=require('./collection-view')
const {createBrand,name:gameName}=require('./brand')
const presets=require('./range-saves')
const createChamber=require('./range-engine')
const createRangeView=require('./range-view')
function createPort(canvas,env,session){
 const c=canvas.getContext('2d'),s=session?createChamber(env,session.loadout,session.mode):createDive(env),art=createSprites(c,env.layer,()=>!session&&s.level<5&&!!env.image,()=>!session&&s.level>=5,env.image),map=createReef(c)
 if(session){s.readLayout=session.readLayout;s.keyboard=!!env.desktop&&!session.phone}
 else if(env.previewRun)env.studioStart?.(s)
 const teaFilm=require('./tea-film').create(c,env)
 let feature=null,featureAge=0,featureDock=null
 const brand=createBrand(c,s,art,{box,ring,line,label,register,gradient},env)
 const coast=require('./coast')(c,env.image,env.layer)
 const secretArt=require('./secret-art').create(c,env.image,{box,label})
 if(!session)coast.ready(s.level)
 const boosts=require('./buff-view')(c,s,art,{box,line,ring,label})
 const cinema=s.cinema=require('./cinema/show')(s,env,c,{box,label,register,clear})
 const collection=createCollectionView(c,s,{box,ring,line,label,register,measure,gradient,layer:env.layer,shot5:cinema.shot5})
 const battle=createBattleView(c,{box,line,label:playLabel,ring,gradient,layer:env.layer}),transit=createTransit(c)
 const teach=createGuide(c,{box,ring,line,label:playLabel,measure,art})
 const controls=createControls(c,s,art,{box,ring,line,label,gradient,clear})
 const atlas=require('./atlas').create(env.image)
 const tools={box,ring,label,line,gradient,measure,register,collection,layer:env.layer,shot5:cinema.shot5,atlas,sheet:session?.sheet||brand.sheet,pressed}
 const {suspension,board,plateButton,skin}=Object.assign(tools,harborUI(c,tools))
 const pilot=createPilot(c,s,art,map,{box,ring,label:playLabel,line,register,coast,skin},env.layer)
 const rogueView=createRogueView(c,s,art,tools)
 const equipment=tools.equipment=equipmentArt(c,art,tools)
 const share=createShare(c,s,tools,env)
 const powderArt=createPowderArt(c,tools)
 const hits=createHitView(c,s,tools)
 const range=session&&createRangeView(c,s,art,{...tools,clear,battle},session)
 const scatter=createScatterArt(c)
 const mail=createCrabMail(c,tools),bossFile=createFile(c,s,{...tools,lamp:mail.lamp})
 const enemyFile=createEnemyFile(c,s,art,tools)
 let bossIndex=-1,bossPage=0,readingLamp=false,enemyIndex=-1,enemyPage=0
 let faunaChapter=0
 const cabinet=createCabinet(c,s,{...tools,shareRelic:share.open})
 const settings=createSettings(s,{...tools,art,brand,barrel:powderArt.barrel,seal:hits.seal,openControls:controls.open,atHome:()=>lobby.active(),logout:()=>s.account.logout()},env)
 const trialHome=!!(env.previewRun&&env.exitReview)
 let launchOptions=null,parked=false,routeChoice=null,unlockAt=null
 function activeRun(){
   if(!env.lobby||trialHome)return null
   if(s.mode==='pause'&&s.rogue&&!s.challenge&&!s.replay)return {live:true,level:s.level,seed:s.rogue.seed}
   return s.recentRoute()
 }
 function askRoute(prior,level,resume,restart){
   if(!prior)return false
   const saved=s.recentRoute(1+chapterOf(level))
   routeChoice={prior,level,resume,restart,saved}
   clear();buttons=[]
   return true
 }
 function routeDecision(id){
   if(!routeChoice)return
   const choice=routeChoice
   routeChoice=null;clear();buttons=[];s.click()
   if(id==='routeResume')choice.resume()
   else if(id==='routeRestart')choice.restart()
 }
 function drawChoice(){
   const {prior,level,saved}=routeChoice
   const stage=n=>s.routes[n].chapter.id+'-'+s.routes[n].number
   const y=top+(H-top-bottom-324)/2
   c.setTransform(ratio,0,0,ratio,margin,0);c.globalAlpha=1
   buttons=[]
   box(0,0,W,H,0,'rgba(0,12,30,.82)')
   skin.frame(23,y,344,324,23)
   skin.sprite(6,77,y+36,38)
   label('还有一趟航程没结束',210,y+36,21,'#fff4ca',true)
   const code=prior.seed?'航线 #'+prior.seed:'经典航线'
   label(stage(prior.level)+'  '+s.routes[prior.level].name+'   ·   '+code,195,y+69,14,mint,true)
   const place=prior.live?'从暂停处继续':prior.pending?'继续出发前的强化':'从本关起点继续'
   label(place+'，保留原航线和配装。',195,y+101,13.5,pale)
   label('重开会生成新航线'+(saved?'，替换 '+stage(saved.level)+' 的进度。':'，保留另一章的进度。'),195,y+123,13.5,gold)
   for(const [i,id,title] of [[0,'routeResume','继续航程  ·  '+stage(prior.level)],[1,'routeRestart','重新开局  ·  '+stage(level)],[2,'routeCancel','返回']]){
     const yy=y+147+55*i
     if(i<2)skin.key(47,yy,296,45,i?'blue':'gold')
     label(title,195,yy+22,i===2?14:16,i?i===1?white:pale:navy,true)
     register(id,47,yy,296,45)
   }
 }
 const lobby=createLobby(c,s,{...tools,brand,newStamp,privacy:settings.privacy,home:toHome,lift,gunInfo:pilot.modal,
   nextChapter:()=>act('next'),
   currentLevel:()=>parked||trialHome?s.level:(s.recentRoute()?.level??s.unlocked),
   rect:(x,y,w,h)=>({left:margin*scale/ratio+x*scale,top:y*scale,width:w*scale,height:h*scale}),
   hasLaunchTarget:()=>!!(launchOptions?.query?.rescue||launchOptions?.query?.relic),
   entered:async()=>{const options=launchOptions;launchOptions=null;await enter(options||{},true)},
   confirmRoute:(level,go)=>{
     if(env.lobby){
       const prior=activeRun()
       return askRoute(prior,level,()=>lift(()=>go(prior.level,false,true),true),()=>lift(()=>go(level,false),true))
     }
     if(!env.askRoute||trialHome||s.mode!=='pause'||!s.rogue)return false
     env.askRoute({level:s.level,seed:s.rogue.seed,live:true},level,
       ()=>lift(()=>go(s.level,false,true),true),()=>lift(()=>go(level,false),true))
     return true
   },
   launch:(i,challenge,resume)=>{
     if(!s.account.user&&!trialHome)return false
     if(resume&&(parked||env.askRoute||env.lobby&&s.rogue)&&s.mode==='pause'&&s.level===i&&!challenge)s.resume()
     else{
       if(trialHome){env.bossPreview=env.lurePreview=0;env.gatePreview=env.dockPreview=false}
       const origin=env.lobby&&!challenge?(resume&&(s.recentRoute()?.level===i||i===0&&+s.account.load('started'))?'continue':'fresh'):
         env.askRoute&&!trialHome&&!challenge?'pick':'select'
       if(!s.reset(i,false,challenge,'ready',origin))return false
       coast.ready(i)
     }
     parked=false
     clear();book=-1;menu=false;survey='';last=acc=0
     return true
   }
 },env)
 function toHome(){
   if(!env.lobby&&!trialHome){env.exitReview?.();return}
   clear();book=-1;menu=false;survey='';readingLamp=false
   s.exploration?.flush();s.rescue.discard();s.account.flush()
   parked=s.mode==='pause'&&(trialHome||!s.challenge&&!s.replay)
   if(!parked){s.cacheMask=0;s.lesson='';s.mode='home';s.challenge=false}
   lobby.open('home')
 }
 if(env.lobby){
   const change=s.account.onChange
   s.account.onChange=kind=>{
     change(kind)
     if(kind==='logout'){
       parked=false;routeChoice=null;unlockAt=null;settings.close();share.close();controls.cancel();cabinetOpen=false
       survey='';book=-1;readingLamp=false;menu=false;clear();launchOptions=null
       lobby.open('login')
     }else if(kind==='sync'&&lobby.active())lobby.refresh()
   }
 }
 let cabinetOpen=false
 // 热泉预览停在第一处喷口前的安全水域，直接展示正式关卡的完整周期。
 if(env.previewRun&&env.ventPreview&&s.level===6){
   const z=s.sea.zones.find(zone=>zone.kind==='vents')
   if(z){
     Object.assign(s.p,{x:z.x-z.axis.ux*131,y:z.y-z.axis.uy*131,angle:z.axis.angle,face:z.axis.angle})
     s.protected=false;s.dock.open=1;s.begin()
   }
 }
 // 独立审关从第一台风扇前起步，复用真实触发、瞄准和水流逻辑。
 if(env.previewRun&&env.fanPreview&&s.level===2&&s.pumps.length){
   const {x,y,axis}=s.pumps[0]
   Object.assign(s.p,{x:x-axis.ux*155,y:y-axis.uy*155,face:axis.angle,angle:axis.angle})
   s.lookX=axis.ux;s.lookY=axis.uy
   s.begin()
 }
 const previewTea=!!(env.finalePreview&&s.level===17)
 let previewFinale=!!(env.finalePreview&&(s.route.finale||previewTea)),previewTime=0
 let previewWait=previewFinale&&!!env.previewAudioReady&&!env.previewAudioReady()
 const panel=()=>lobby.active()||share.active()||settings.active()||cabinetOpen||previewFinale
 let pads=null
 const W=390,tau=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const desktop=!!env.desktop
 let margin=0
 let starting=false,frozen=false,phone=!!session?.phone,mouse=null,playerX=195,playerY=330
 const navy='#06253b',mint='#69f2d2',gold='#ffc15c',white='#f5ffff',pale='#b3d6df'
 let survey='',book=-1,menu=false,guide=null,H=844,scale=1,ratio=1,top=0,bottom=0,cam=0,row,cy,R,midx,playBottom,slotW,slotX,cardY,buttons=[],pending={},keys={},space=false
 function box(x,y,w,h,r,fill,stroke,lw=1){
   r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
   c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
   c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
   if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
 }
 function line(x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function ring(x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
 function arc(x,y,r,p,k,w){c.beginPath();c.arc(x,y,r,-tau/4,-tau/4+clamp(p,0,1)*tau);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function label(str,x,y,size,k=white,bold=false,align='center'){
   c.font=(bold?'bold ':'')+size+'px sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=k;c.fillText(String(str),x,y)
 }
 // 调换摇杆后，操作提示始终按功能指认，避免按左右手误导。
 function playLabel(str,...args){
   if(pads&&typeof str==='string')str=str.replace('左摇杆','移动杆').replace('右摇杆','射击杆')
   label(str,...args)
 }
 function gradient(y,h,a,b){const k=c.createLinearGradient(0,y,0,y+h);k.addColorStop(0,a);k.addColorStop(1,b);return k}
 let child=null,dimensions
 let fullRatio=1,scaledLevel=-1,sampleMs=0,sampleCount=0,slowCount=0
 function setPixels(value){
   const [w,,,,,windowWidth]=dimensions
   ratio=value
   canvas.width=Math.round(windowWidth*ratio/scale);canvas.height=Math.round(H*ratio)
   margin=(windowWidth-w)*.5*ratio/scale
 }
 // 只改变绘制像素。窗口、摇杆坐标和 60 Hz 物理步长保持不变，切关恢复原画质。
 function checkFrameTime(ms){
   if(!dimensions||fullRatio<1.8||range)return
   const inStage=s.level>=0&&s.level<=17&&!lobby.active()&&!previewFinale
   if(scaledLevel>=0){
     if(inStage&&scaledLevel===s.level&&!['win','lost','transit'].includes(s.mode))return
     setPixels(fullRatio);scaledLevel=-1
   }
   if(!inStage||s.mode!=='play'||feature||s.dock.call||s.dock.aboard||ms<=0||ms>150){
     sampleMs=sampleCount=slowCount=0;return
   }
   sampleMs+=ms;sampleCount++
   if(ms>36)slowCount++
   if(sampleMs<1600)return
   // 正常的 30 帧锁帧、单次资源加载和偶发抖动均不触发。
   if(slowCount*2>=sampleCount&&sampleMs>36*sampleCount){
     setPixels(Math.max(1.5,fullRatio*.75));scaledLevel=s.level
   }
   sampleMs=sampleCount=slowCount=0
 }
 function resize(w,h,dpr,safeTop=0,safeBottom=0,windowWidth=w){
   dimensions=[w,h,dpr,safeTop,safeBottom,windowWidth]
   if(child)return child.resize(...dimensions)
   lobby.cancel();scale=w/W;H=h/scale
   const density=Math.min(2.25,dpr||1,4096/Math.max(windowWidth,h))
   fullRatio=desktop&&!env.wx?Math.max(2,Math.min(3,dpr*scale)):density*scale
   scaledLevel=-1;sampleMs=sampleCount=slowCount=0
   setPixels(fullRatio)
   top=safeTop/scale;bottom=safeBottom/scale
   const use=H-top-bottom;R=clamp(use*.075,47,57);cy=H-bottom-R-22;row=cy-R-74;slotW=71;slotX=10
   controls.resize(H,top,bottom,R)
   cardY=top+(use-406)/2
   clear();draw()
 }
 // 自动升星打断战斗时，只延续原来仍按住的方向和射击。失焦、暂停、调整窗口或松手都会取消。
 let held=null
 const direction=/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/
 function keyMove(){
   const n=k=>keys[k]?1:0
   if(!s.left)s.move(n('KeyD')+n('ArrowRight')-n('KeyA')-n('ArrowLeft'),n('KeyS')+n('ArrowDown')-n('KeyW')-n('ArrowUp'))
 }
 function clear(){held=null;mouse=null;pending={};s.controlsOff();keys={};space=false}
 function resumeHeld(h){
   if(!h||s.mode!=='play')return
   for(const k in h.keys)if(direction.test(k)&&h.keys[k])keys[k]=true
   s.left=h.left;s.right=h.right;mouse=h.mouse
   if(h.aimLock&&(s.right||mouse?.held))s.aimLock=true
   keyMove()
   for(const p of [s.left,s.right])if(p&&p.lastX!==undefined)motion(p.id,p.lastX,p.lastY)
 }
 // 靶场有独立的输入、镜头、战斗内核和时钟。原航程保留在父端，退出时不需要还原存档。
 function enterChamber(sample){
   if(session||child||!dimensions||s.adBusy||s.rescue.phase)return
   const home=lobby.active()&&!parked
   const original=sample||(home?presets.base(s):presets.capture(s))
   if(!original)return
   const bank=presets.create(s,env)
   const room={
     bank,original,readLayout:s.readLayout,phone,home:home&&!sample,sheet:brand.sheet,
     copyText:env.copyText,input:env.rangeInput,
     load(loadout,mode=0){
       child?.clear()
       room.phone=phone
       const next=createPort(canvas,{desktop,layer:env.layer,read:()=>null,write:()=>true,
         sound:key=>{if(s.sound)env.sound?.(key)}},{...room,loadout,mode})
       child=next
       child.resize(...dimensions)
     },
     leave(){
       child?.clear();child=null;last=acc=0
       if(sample&&env.exitReview){env.exitReview();return}
       resize(...dimensions)
       s.refreshMusic()
     }
   }
   clear();buttons=[];s.click()
   room.load(original)
 }
 function pause(quiet=true){
   if(feature)return
   if(range){range.pause();clear();return}
   if(frozen||starting||lobby.active())return
   s.pause(quiet);readingLamp=false;book=-1;menu=false;survey='';clear()
 }
 function act(id){
   if(feature){
     if(id!=='featureOK')return
     features.acknowledge(s,feature)
     feature=features.pending(s);featureAge=0;buttons=[]
     last=acc=0;clear();s.click()
     return
   }
   if(range&&id.startsWith('range')){range.act(id);return}
   if(id==='chamber'){enterChamber();return}
   if(routeChoice){routeDecision(id);return}
   if(unlockAt!=null){
     if(s.clock-unlockAt<.4||!['equipNew','readUnlock'].includes(id))return
     const fromWin=!lobby.active()
     clear();buttons=[];s.click()
     unlockAt=null;s.arsenalNotice=false
     if(s.account.user)s.account.put('newArsenal-'+s.account.user,0)
     if(id==='equipNew')lobby.equipNew(fromWin)
     return
   }
   if(lobby.page()==='login'){
     if(settings.active())settings.act(id)
     else lobby.act(id)
     return
   }
   if(s.adBusy){if(id==='endad')s.closeDemo();return}
   if(s.rescue.phase){
     if(id==='rescueCard')s.rescue.tapCard()
     else if(id==='rescueCancel')s.rescue.back()
     return
   }
   if(id==='rescue'){clear();s.rescue.begin();return}
   if(share.active()){s.click();share.act(id);return}
   if(cabinetOpen){s.click();if(cabinet.act(id))lift(()=>{cabinetOpen=false});return}
   if(settings.active()){s.click();settings.act(id);return}
   if(id==='cabinet'){clear();s.click();cabinet.open();cabinetOpen=true;return}
   if(id==='settings'){clear();s.click();settings.open();return}
   if(lobby.active()&&book<0&&id!=='library'){
     clear();s.click();lobby.act(id);return
   }
   if(id==='harborHome'){toHome();return}
   if(id==='map'&&env.lobby){clear();s.click();lobby.open('routes',true);return}
   if(id==='check'){s.click();s.guideCheck=!s.guideCheck;return}
   if(id==='beginGame'||id==='skipIntro'){clear();s.optIn(id==='beginGame'&&s.guideCheck);return}
   if(id==='understood'){clear();s.understood();return}
   if(id.startsWith('film')){clear();cinema.act(id);return}
   if(id==='playFinale'){clear();previewWait=false;return}
   if(id==='skipFinale'){
     clear();env.stopSound?.('horn')
     if(previewFinale){previewFinale=false;s.dock.radio=0}
     else s.skipFinale()
     return
   }
   if(id==='nextPier'){
     clear()
     if(previewFinale&&previewTea){
       const i=Math.floor(previewTime/teaStory.span)+1
       if(i>=teaStory.ending.length)act('skipFinale')
       else{previewTime=i*teaStory.span;s.click()}
     }else s.advancePier()
     return
   }
   if(id==='replayFinale'){clear();s.replayFinale();return}
   if(id==='transit'){clear();s.skipTransit();return}
   if(id==='autoPhoto'){s.dock.autoIntro=!s.dock.autoIntro;s.click();return}
   if(id==='skipPhoto'){clear();s.advanceRadio(true);return}
   if(id==='radio'){clear();s.advanceRadio();return}
   if(id==='pause'){pause(false);return}
   if(id==='surveyNow'||id==='survey'){
     if(!s.exploration)return
     if(id==='surveyNow')pause()
     survey=id;s.click();return
   }
   if(id==='closeSurvey'){
     if(survey==='surveyNow'){clear();s.resume()}else s.click()
     survey='';return
   }
   if(id==='ad'){s.revive();return}
   if(id==='retryBoss'){
     if(!s.canRetryBoss())return
     s.click();clear();s.retryBoss();return
   }
   if(id==='reload'){s.reloadGun();return}
   if(id==='coach'){if(desktop&&!phone&&env.switchPhone)env.switchPhone();clear();menu=false;book=-1;if(s.lesson||s.catchup){s.skip();s.resume()}else s.training();return}
   if(book===3&&(id.startsWith('relicSlot')||id.startsWith('cab'))){cabinet.act(id,true);s.click();return}
   if(id==='readLetter'&&s.mode==='win'&&s.boss?.letterUnlocked&&canRead(s)){
     book=4;bossIndex=2;bossPage=2;s.boss.letterUnlocked=false;s.click();return
   }
   if(id==='readLampNow'&&s.mode==='play'&&s.boss?.lampUnlocked&&s.queenDrop){
     pause()
     if(s.mode!=='pause')return
     s.noticeTime=0;readingLamp=true;book=4;bossIndex=4;bossPage=2;s.click();return
   }
   if(id==='closeLamp'&&readingLamp){
     lift(()=>{readingLamp=false;book=bossIndex=-1;clear();s.resume()});return
   }
   if(id==='readLamp'&&s.mode==='win'&&s.boss?.lampUnlocked&&s.queenDrop){
     book=4;bossIndex=4;bossPage=2;s.boss.lampUnlocked=false;s.click();return
   }
   if(book===4&&id.startsWith('boss')){
     if(id==='bossList'){faunaChapter=chapterOf(bossIndex);bossIndex=-1}
     else if(id.startsWith('bossChapter'))faunaChapter=+id.slice(-1)
     else if(id.startsWith('bossOpen')&&s.bossMet[+id.slice(8)]){bossIndex=+id.slice(8);bossPage=0;bossFile.reset()}
     else if(id.startsWith('bossPage')&&s.bossMet[bossIndex])bossPage=+id.slice(-1)
     s.click();return
   }
   if(book===0&&id.startsWith('enemy')){
     if(id.startsWith('enemyOpen')&&enemyFile.unlocked(+id.slice(9))){enemyIndex=+id.slice(9);enemyPage=0}
     else if(id.startsWith('enemyPage'))enemyPage=+id.slice(-1)
     else if(id==='enemyList'){enemyFile.catalog.show(enemyIndex);enemyIndex=-1}
     else if(enemyIndex<0)enemyFile.catalog.act(id)
     else if(id==='enemyPrev'||id==='enemyNext'){
       enemyIndex=enemyFile.step(enemyIndex,id==='enemyNext'?1:-1)
     }
     s.click();return
   }
   if(id==='tab3')cabinet.open()
   if(id==='closebook'){
     s.click();lift(()=>{book=enemyIndex=bossIndex=-1;readingLamp=false});return
   }
   if(id==='library'||id.startsWith('tab')){
     enemyIndex=bossIndex=-1;readingLamp=false
     if(id==='library')faunaChapter=chapterOf(s.level)
     book=id==='library'?0:+id.slice(-1);s.click();return
   }
   if(menu&&id.startsWith('stage')){
     s.click()
     const level=+id.slice(5)
     const start=()=>lift(()=>{
       menu=false;env.dockPreview=env.gatePreview=false;env.bossPreview=env.lurePreview=0
       s.reset(level,false,false,'ready',env.rogueStart?'pick':'select')
     },true)
     if(!env.rogueStart||!env.askRoute||!s.rogue){start();return}
     const seed=s.rogue.seed
     if(s.mode==='pause'){
       env.askRoute({live:true,level:s.level,seed},level,()=>lift(continueRun,true),start)
     }else if(s.mode==='lost'){
       env.askRoute({level:s.level,seed,trial:s.rogue.isTrial},level,
         ()=>lift(()=>{menu=false;act('reset')},true),start)
     }else if(s.mode==='win'&&!s.rogue.isTrial&&!isLast(s.level)){
       env.askRoute({level:s.level+1,seed},level,()=>lift(()=>{menu=false;act('next')},true),start)
     }else start()
     return
   }
   if(id==='reset'||id==='next'||id.startsWith('stage')){
     s.click();clear();menu=false;book=-1
     if(id!=='reset'){env.dockPreview=env.gatePreview=false;env.bossPreview=env.lurePreview=0}
     if(id==='next'&&isLast(s.level)&&env.lobby&&s.rogue){
       const prior=s.recentRoute(2+chapterOf(s.level))
       if(askRoute(prior,s.level+1,()=>s.reset(prior.level,false,false,'ready','continue'),()=>s.next()))return
     }
     if(id==='next'&&s.rogue?.nextChapterSaved)return env.exitReview?.()
     if(id==='next')s.next()
     else s.reset(id==='reset'?s.level:+id.slice(5),id==='reset'&&s.replay,id==='reset'&&s.challenge,'ready',id==='reset'||id==='stage'+s.level?'retry':'select')
     return
   }
   if(id==='map'){menu=true;s.click();return}
   if(id==='back'){s.click();lift(()=>{menu=false});return}
   if(id==='resume'){clear();s.resume();return}
   if(['sound','music'].includes(id)){s.toggle(id);return}
   if(id==='dash'){s.dash();return}
   if(id.startsWith('gun'))s.choose(+id[3])
 }
 function inside(b,x,y){return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h&&(!b.hitTest||b.hitTest(x,y))}
 function register(id,x,y,w,h,hitTest){buttons.push({id,x,y,w,h,hitTest})}
 // 只匹配当前控件；拖动关卡列表、划出按键或取消时立即解除按下外观。
 function pressed(cx,cy){
   for(const id in pending){
     const b=pending[id]
     if(!b.outside&&!b.routeDrag?.moved&&Math.abs(b.x+b.w/2-cx)<4&&Math.abs(b.y+b.h/2-cy)<5)return true
   }
   return false
 }
 function upgradeButton(x,y){
   if(range)return null
   if(!s.rogue||routeChoice||panel()||controls.active()||menu||book>=0||survey||s.rescue.phase)return
   return s.rogue.buttons.find(b=>(!s.adBusy||b.index===-4)&&inside(b,x,y))
 }
 function upgrade(index){
   const previous=held
   if(!s.rogueInput(index))return
   clear()
   if(s.mode==='rogue')held=previous
   else resumeHeld(previous)
 }
 function showingDefeat(){
   return s.mode==='lost'&&s.clock-s.screenStart<s.resultDelay
 }
 function down(id,X,Y){
   if(starting||lifting||showingDefeat())return
   if(controls.active())return controls.down(id,X/scale,Y/scale)
   const x=X/scale,y=Y/scale,b=buttons.find(b=>inside(b,x,y))
   if(feature){if(b?.id==='featureOK')pending[id]=b;return}
   if(range&&(range.blocked()||range.clean())){
     if(b)pending[id]=b
     return
   }
   const upgradeHit=upgradeButton(x,y)
   if(upgradeHit){pending[id]={...upgradeHit,id:'chooseUpgrade',cards:s.rogue.cards};return}
   if(s.mode==='rogue'&&!panel())return
   // 短片和战后电台仍独占输入。出发电台允许玩家直接拖动移动杆。
   if(!panel()&&cinema.ready()){
     if(b?.id.startsWith('film'))pending[id]=b
     return
   }
   const radio=!panel()&&s.awaitingRadio()&&b?.id!=='pause'&&b?.id!=='skipPhoto'&&b?.id!=='autoPhoto'
   if(radio){
     if(s.dock.arrival!==1)return
     pending[id]={id:'radio',x,y}
     if(s.dock.photoIntro>=0||s.dock.call)return
   }
   if(b){
     if(b.id==='bossScroll'){pending[id]={...b,drag:bossFile.beginScroll(x,y)};return}
     if(b.id==='routeScroll'||b.id.startsWith('route-')){
       pending[id]={...b,routeDrag:{x,y,last:y,moved:false}}
       return
     }
     if(b.id==='dash'){s.dash();return}
     pending[id]=b;return
   }
   if(panel()||s.mode!=='ready'&&s.mode!=='play')return
   if(desktop&&!phone)return
   // 默认布局保留原有浮动摇杆区域。自定义后按摇杆的新位置判断，兼容交换左右手。
   if(pads){
     if(y>H-bottom)return
     const d=k=>Math.hypot(x-pads[k].x,y-pads[k].y)
     const key=d('left')<d('right')?'left':'right'
     if((!radio||key==='left')&&!s[key]&&d(key)<=R+12)s[key]={id,x,y,dx:0,dy:0}
     return
   }
   if(y<row-3||y>H-bottom+4)return
   if(x<164&&!s.left){s.left={id,x,y,dx:0,dy:0};return}
   if(!radio&&x>228&&y>row+62&&!s.right){s.right={id,x,y,dx:0,dy:0}}
 }
 function motion(id,X,Y){
   if(controls.active())return controls.motion(id,X/scale,Y/scale)
   const tap=pending[id]
   if(tap?.w)tap.outside=!inside(tap,X/scale,Y/scale)
   if(tap?.routeDrag){
     const d=tap.routeDrag,y=Y/scale
     if(!d.moved&&Math.hypot(X/scale-d.x,y-d.y)<6)return
     d.moved=true
     lobby.scrollBy(d.last-y);d.last=y
     return
   }
   if(tap?.drag){bossFile.drag(tap.drag,Y/scale);return}
   if(tap?.id==='radio'&&Math.hypot(X/scale-tap.x,Y/scale-tap.y)>16)delete pending[id]
   const active=held||s
   const p=active.left?.id===id?active.left:active.right?.id===id?active.right:null
   if(!p)return
   p.lastX=X;p.lastY=Y
   if(held)return
   const dx=X/scale-p.x,dy=Y/scale-p.y,d=Math.hypot(dx,dy),m=Math.min(p===s.right?(R-7)*scale/30:1,(R-7)/Math.max(d,1))
   p.dx=dx*m;p.dy=dy*m
   if(p===s.left){const r=clamp((d-5)/25,0,1)/Math.max(1,d);s.move(dx*r,dy*r)}
   else s.aim(dx,dy,d*scale)
 }
 function up(id,X,Y,cancel){
   if(controls.active())return controls.up(id,X/scale,Y/scale,cancel)
   if(held?.left?.id===id)held.left=null
   if(held?.right?.id===id)held.right=null
   if(s.left&&s.left.id===id){s.left=null;s.move(0,0)}
   if(s.right&&s.right.id===id){s.right=null;s.off()}
   const b=pending[id];delete pending[id]
   if(b?.routeDrag){
     const d=b.routeDrag
     if(d.moved||b.id==='routeScroll'||Math.hypot(X/scale-d.x,Y/scale-d.y)>=6)return
   }
   if(b?.id==='chooseUpgrade'){
     if(!cancel&&b.cards===s.rogue?.cards&&upgradeButton(X/scale,Y/scale)?.index===b.index)upgrade(b.index)
     return
   }
   if(s.mode==='rogue'&&!panel())return
   if(b?.drag)return
   if(b?.id==='radio'){
     if(!cancel&&!panel()&&s.awaitingRadio()&&Math.hypot(X/scale-b.x,Y/scale-b.y)<=16)act('radio')
     return
   }
   if(!cancel&&b&&inside(b,X/scale,Y/scale)&&buttons.some(j=>j.id===b.id))act(b.id)
 }
 function wheel(X,Y,delta){
   if(starting||lifting)return false
   if(buttons.some(b=>b.id==='routeScroll'&&inside(b,X/scale,Y/scale))){
     for(const tap of Object.values(pending))if(tap.routeDrag)tap.routeDrag.moved=true
     return lobby.scrollBy(delta/scale)
   }
   return buttons.some(b=>b.id==='bossScroll'&&inside(b,X/scale,Y/scale))&&bossFile.scrollBy(delta/scale)
 }
 function key(code,on){
   if(feature){if(on&&(code==='Enter'||code==='Space'))act('featureOK');return}
   if(range&&range.key(code,on))return
   if(showingDefeat())return
   if(unlockAt!=null){
     if(on&&['Escape','Enter','Space'].includes(code))act(code==='Escape'?'readUnlock':'equipNew')
     return
   }
   if(routeChoice){
     if(on&&['Escape','Enter','Space'].includes(code))routeDecision(code==='Escape'?'routeCancel':'routeResume')
     return
   }
   if(on&&(code==='ArrowDown'||code==='ArrowUp')&&buttons.some(b=>b.id==='bossScroll')){
     bossFile.scrollBy(code==='ArrowDown'?48:-48);return
   }
   if(starting||lifting)return
   if(on&&(code==='ArrowDown'||code==='ArrowUp')&&buttons.some(b=>b.id==='routeScroll')){
     lobby.scrollBy(code==='ArrowDown'?lobby.routeStep:-lobby.routeStep);return
   }
   if(controls.active()){if(on&&code==='Escape')controls.cancel();return}
   if(previewFinale){
     if(on&&['Escape','Enter','Space'].includes(code))act(code==='Escape'?'skipFinale':previewWait?'playFinale':previewTea?'nextPier':'skipFinale')
     return
   }
   if(on&&!share.active()&&(cabinetOpen||book===3||book===0)){
     const enemy=!cabinetOpen&&book===0,detail=enemy?enemyIndex>=0:cabinet.reading()
     if(code==='ArrowLeft'||code==='ArrowRight'){
       const prev=code==='ArrowLeft'
       act((enemy?'enemy':'cab')+(detail?(prev?'Prev':'Next'):(prev?'Less':'More')));return
     }
     if(code==='Escape'&&detail){act(enemy?'enemyList':'cabBack');return}
   }
   if(lobby.active()&&!settings.active()&&!share.active()&&!cabinetOpen){
     if(on&&book<0&&lobby.readingGun()){
       if(code==='ArrowLeft'||code==='ArrowRight')act(code==='ArrowLeft'?'prevGunInfo':'nextGunInfo')
       else if(['Escape','Space','Enter'].includes(code))act('closeGunInfo')
       return
     }
     if(on&&code==='Escape'){
       if(book>=0)act(book===4&&bossIndex>=0?'bossList':book===0&&enemyIndex>=0?'enemyList':'closebook')
       else lobby.back()
     }else if(on&&book<0&&lobby.page()==='home'&&(code==='Space'||code==='Enter'))act('depart')
     return
   }
   if(panel()||s.rescue.phase){
     if(on&&code==='Escape'){
       if(share.active())share.close()
       else if(settings.active())settings.back()
       else if(cabinetOpen)act('cabBack')
       else s.rescue.back()
     }
     return
   }
   if(cinema.ready()){
     if(on&&['Escape','Space','Enter'].includes(code))act(code==='Escape'?'filmSkip':'filmNext')
     return
   }
   if(s.mode==='rogue'){
     if(held&&direction.test(code))held.keys[code]=on
     if(!on)return
     if(s.adBusy){
       if(s.demoDone&&['Escape','Enter','Space'].includes(code))upgrade(-4)
       return
     }
     if(s.rogue.cards.kind==='summary'){
       if(['KeyB','Space','Escape','Enter'].includes(code))upgrade(-1)
     }else if(/^Digit[123]$/.test(code))upgrade(Number(code.slice(-1))-1)
     else if(code==='KeyF')upgrade(-2)
     else if(code==='KeyR')upgrade(-3)
     return
   }
   if(on&&code==='KeyB'&&s.rogue&&book<0&&!survey&&!menu&&!s.adBusy){upgrade(-1);return}
   if(on&&keys[code])return
   keys[code]=on
   if(s.adBusy)return
   if(on&&code==='KeyT'&&s.mode==='lost'&&!frozen&&buttons.some(b=>b.id==='retryBoss')){act('retryBoss');return}
   if(on&&code==='Escape'&&buttons.some(b=>b.id==='skipPhoto')){act('skipPhoto');return}
   if(buttons.some(b=>b.id==='skipFinale')){
     if(on&&(code==='Space'||code==='Escape'||code==='Enter')){
       act(code!=='Escape'&&buttons.some(b=>b.id==='nextPier')?'nextPier':'skipFinale')
     }
     return
   }
   if(s.mode==='transit'){if(on&&(code==='Space'||code==='Escape'))act('transit');return}
   if(s.mode==='fan'){
     if(on&&(code==='Space'||code==='Enter'||code==='Escape'))act('understood')
     return
   }
   if(s.mode==='intro'){
     if(on&&code==='Space')act('beginGame')
     if(on&&code==='Escape')act('skipIntro')
     return
   }
   if(survey){if(on&&(code==='Escape'||code==='KeyM'))act('closeSurvey');return}
   if(on&&book===4&&bossIndex>=0&&code==='Escape'){act(readingLamp?'closeLamp':s.mode==='win'?'closebook':'bossList');return}
   if(on&&code==='Escape'){if(book!==-1)act('closebook');else if(menu)act('back');else if(s.mode==='pause')act('resume');else pause(false);return}
   if(on&&code==='KeyM'&&!s.dock.call&&s.exploration&&(s.mode==='play'||s.mode==='ready')){act('surveyNow');return}
   if(s.awaitingRadio()){
     if(on&&(code==='Space'||code==='Enter')&&s.dock.arrival===1)act('radio')
     else if(direction.test(code)&&s.dock.arrival===1&&s.dock.photoIntro<0&&!s.dock.call)keyMove()
     return
   }
   if(on&&code==='KeyR'){act('reload');return}
   if(!['ready','play'].includes(s.mode))return
   keyMove()
   if(on&&/^Digit[1234]$/.test(code)){
     const k=+code.slice(-1)-1
     if(desktop&&mouse&&mouse.held&&k!==s.weapon){s.off();mouse.held=false}
     s.choose(k)
   }
   if(code==='ShiftLeft'||code==='ShiftRight'||desktop&&code==='Space'){
     if(on)dashToward()
     return
   }
   if(code==='Space'){space=on;if(on)s.aim(Math.cos(s.p.angle),Math.sin(s.p.angle),41);else s.off()}
 }
 // 优先按住的移动方向。停下后用准星方向，贴近拦网时由关卡处理破网方向。
 function dashToward(x,y){
   if(desktop&&!s.mx&&!s.my){
     if(x!=null)s.p.face=Math.atan2(y-playerY,x-playerX)
     else if(mouse)s.p.face=s.p.angle
   }
   s.dash()
 }
 function arena(scanEnemies){
   const p=s.p,t=s.clock,sea=s.sea,boss=s.boss,active=boss&&boss.active
   const follow=clamp(Math.hypot(p.x-s.home.x,p.y-s.home.y)/155,0,1)
   const mid=(top+80+playBottom)*.5,center=battleCenter()
   let streetX=sea?195-(32+8*follow)*s.lookX:p.x
   let streetY=sea?mid-62*s.lookY*follow+(1-follow)*Math.max(0,top+245-mid):
     Math.min(p.y+top+102,top+80+(playBottom-top-80)*.645)
   // 诱灯扑咬时镜头停在原位，避免向侧面冲刺时把鱼嘴甩出屏幕。
   const trap=s.lure
   if(trap&&!trap.final&&lure.busy(trap)){
     const q=trap.stage==='strike'?Math.min(1,trap.age/.17):trap.stage==='leave'?clamp((1.05-trap.age)/.42,0,1):1
     streetX+=(195+(p.x-trap.target.x)*.79-streetX)*q
     streetY+=(mid-15-streetY)*q
   }
   // 登艇时镜头留在泊位，出舱时再逐步跟回潜水员。
   if(s.level===2&&s.mode==='win')streetY+=.67*(p.y-s.berth.y)
   if(s.level===3){
     const dx=p.x-s.home.x
     streetX+=.67*dx*clamp((235-Math.abs(dx))/145,0,1)
   }
   // 在同一片海床上平移、缩放。角色、准星和水道都使用这一帧实际的相机变换。
   let focus=active?1:0
   if(boss&&!active){
     const d=Math.max(Math.abs(p.x-boss.cx),(boss.cy-p.y)*boss.dir)
     const k=boss.state==='dead'?boss.release||0:clamp((350-d)/180,0,1)
     focus=k*k*(3-2*k)
   }
   const scaleTo=Math.min(1,(playBottom-top-141)/426)
   const zoom=range?range.zoom(top,playBottom):1+focus*(scaleTo-1)
   const den=s.secret?.inside,door=s.secret?.door
   playerX=focus?streetX+focus*(195+(p.x-boss.cx)*scaleTo-streetX):streetX
   playerY=focus?streetY+focus*(center+(p.y-boss.cy)*scaleTo-streetY):streetY
   if(range){
     playerX=195+(p.x-s.chamber.cx)*zoom
     playerY=range.center(top,playBottom)+(p.y-s.chamber.cy)*zoom
   }
   if(den){
     playerX=p.x
     const span=playBottom-top-78
     const center=clamp(292+(p.y-292)*.61,Math.min(292,span*.5),Math.max(292,585-span*.5))
     playerY=mid+p.y-center
   }
   const left=p.x-playerX/zoom
   cam=p.y-playerY/zoom
   // 以实际镜头判断阀门是否露出。短屏等它游出氧气栏、小地图和拾取提示下方再打开教学。
   if(s.pumps.length&&s.introduceFan(m=>{
     const x=(m.x-left)*zoom,y=(m.y-cam)*zoom
     const above=x>216?192:s.noticeTime>0||s.findLeft>0?160:114
     return x>36&&x<W-36&&y>top+above&&y<row-94
   }))clear()
   // 宝箱进入可玩区后才提示，避免横向航道在屏外就消耗一次性教学。
   const cacheInView=a=>(a.x-26-left)*zoom>=0&&(a.x+26-left)*zoom<=W&&
     (a.y-20-cam)*zoom>=top+80&&(a.y+20-cam)*zoom<=playBottom
   guide=range||s.awaitingRadio()||lure.busy(s.lure)||s.lure?.stage==='report'?null:s.getHint(cacheInView)
   c.save()
   c.scale(zoom,zoom);c.translate(-left,-cam)
   if(den)secretArt.floor(s.secret,cam,H)
   else if(range)range.floor(left,cam,W/zoom,H/zoom)
   else pilot.terrain(left,cam,H/zoom,t,row/zoom,W/zoom)
   if(boss&&(active||Math.abs(boss.cx-p.x)<420&&Math.abs(boss.cy-p.y)<playBottom+225)){
     if(!range)battle.floor(boss,boss.clock,coast.ready(s.level)?coast:null)
     if(boss.state!=='ambush'&&(active||boss.state==='waiting'&&boss.deep!==9))battle.paint(s)
     if(!range?.clean()&&s.rogue&&active&&boss.state==='fight'&&!bossHidden(boss)&&boss.cast?.move!=='trio')rogueView.marks(boss)
   }
   const show=y=>active||!!range||y>cam-160&&y<cam+playBottom+165
   if(!active)for(const w of s.walls)if(!w.gone&&show(w.y)&&w.x<left+W+100&&w.x+(w.w||100)>left-100){
     if(w.k==='net'){
       if(!visibleGate(s,w))continue
       pilot.barrier(w)
       if(desktop&&!phone&&s.nearNet()===w){
         const x=w.x+(w.axis?0:w.w/2),y=w.y+(w.axis?0:5)
         register('dash',x-left-21,y-cam-21,42,42)
       }
     }
     else map.crate(w.x,w.y,w.w,w.h,w.k)
   }
   if(!active)for(const m of s.pumps){
     // 即使机身出了屏幕，也要保留吹进画面的水流。
     const reach=m.rest>0?0:250,x=m.x-reach*m.axis.ux,y=m.y-reach*m.axis.uy
     if(Math.max(x,m.x)<left-80||Math.min(x,m.x)>left+W+80||
        Math.max(y,m.y)<cam-80||Math.min(y,m.y)>cam+H+80)continue
     c.save();c.translate(m.x,m.y);c.rotate(m.axis.angle+Math.PI/2);pump(m);c.restore()
     if(m.rest>0)label(Math.ceil(m.rest),m.x,m.y,15,mint,true)
     else if(s.fanFocus?.pump===m&&s.fanFocus.until>t){
       valveFocus(m.x,m.y,t)
     }
   }
   if(!active)for(const b of s.barrels){
     if(b.gone||!show(b.y)||b.x<left-blastRadius||b.x>left+W+blastRadius||!s.visible(b))continue
     powderArt.barrel(b,t,Math.hypot(p.x-b.x,p.y-b.y)<blastRadius+40)
   }
   if(!active&&!range&&(s.secret||s.sponges))secretArt.world(s)
   if(!active&&s.pluginPickup&&Math.abs(s.pluginPickup.x-p.x)<300&&show(s.pluginPickup.y)){
     const {x,y}=s.pluginPickup
     ring(x,y,27+Math.sin(t*4)*2,'rgba(3,25,44,.86)',gold,1.6)
     equipment('current',x,y+Math.sin(t*4)*2,44)
     box(x-46,y+30,92,22,8,'#062938',gold,1)
     label('逆流推进器',x,y+41,13,gold,true)
   }
   if(!s.dock.aboard||s.dock.diver>0)for(const a of s.items)if(!a.gone&&!a.hidden&&Math.abs(a.x-p.x)<375&&show(a.y)){
     if(a.axis&&!visibleGate(s,a)||a.inCut&&!s.visible(a))continue
     if(a.kind==='relic'){collection.pickup(a,t);continue}
     if(a.kind==='gun'){
       if(!arsenal.isChest(s,a))continue
       c.save()
       if(a.reinforcement&&a.age>13)c.globalAlpha=.65+.35*Math.cos(t*12)
       art.buffChest(a.x,a.y,t)
       c.restore();continue
     }
     if(a.kind==='buff'){
       const color=art.buffColors[a.key],u=Math.min(1,a.age/.27)
       const y=a.y-17*Math.sin(Math.PI*u)-2*Math.sin(t*4)
       c.save()
       if(a.reinforcement&&a.age>13)c.globalAlpha=.65+.35*Math.cos(t*12)
       if(a.key!=='oxygen')ring(a.x,a.y+10,14,'rgba(1,21,36,.32)')
       art.buffIcon(a.x,y,a.key,24+14*u)
       if(u===1){
         const x=clamp(a.x,left+46,left+W/zoom-46)
         box(x-41,y+22,82,19,7,'rgba(2,26,44,.92)',color,1)
         label(arsenal.buffLabel(a.key),x,y+32,11.5,color,true)
       }
       c.restore();continue
     }
     if(a.kind==='bubble'){
       c.save();c.translate(a.x,a.y)
       const k=clamp(.4+a.age*3.6,.4,1)*oxygen.scale(oxygen.amount(a))
       c.scale(k,k);art.bubble(0,0,t);c.restore()
     }else{
       if(a.gateSupply){
         ring(a.x,a.y,23+2*Math.sin(4*t),'rgba(21,209,196,.14)','#77ffdf',1.4)
         if(s.gatePlugin){
           box(a.x-73,a.y+27,146,25,8,'#062938',gold,1)
           equipment('reserve',a.x-58,a.y+39,23)
           label('满氧瓶 ＋ 应急氧气囊',a.x+11,a.y+40,12,gold,true)
         }else{
           box(a.x-34,a.y+26,68,20,7,'#062938',mint,1)
           label('满氧瓶',a.x,a.y+36,12,mint,true)
         }
       }
       art.bottle(a.x,a.y,t)
     }
   }
   for(const e of s.enemies)if(e.x>left-(e.type>=10?180:42)&&e.x<left+W/zoom+(e.type>=10?180:42)&&show(e.y)&&s.visible(e)){
     art.enemy(e,t,range?.clean())
     if(s.rogue&&!range?.clean())rogueView.marks(e)
     if(scanEnemies&&!range)enemyFile.observe(e,(e.x-left)*zoom,(e.y-cam)*zoom,top,playBottom)
   }
   if(guide&&guide.target&&show(guide.target.y)){
     const a=guide.target,k=guide.key==='fire'||a.kind==='gun'?gold:mint
     const rad=(a.kind==='gun'?35:24)+2*Math.cos(t*5)
     for(let j=0;j<4;j++){
       const u=j*tau/4+t*.42
       c.beginPath();c.arc(a.x,a.y,rad,u,u+.74);c.strokeStyle=k;c.lineWidth=2;c.stroke()
     }
   }
   for(let i=0;i<24;i++){
     const y=cam+((i*193-t*(8+i%5)*1.6)%H+H)%H
     ring(left+27+(i*109)%328+5*Math.sin(t+i),y,i%4+1,null,'rgba(205,253,255,.34)',.7)
   }
   const burst=scatter.latest(s.effects)
   const recoil=s.guns[s.weapon]===4&&burst&&scatter.kick(burst)
   if((!underCup(boss)||s.guns[s.weapon]===2)&&!range?.clean()&&(s.aiming||s.shooting||s.mode==='ready'&&!s.dockPreview)&&s.canFight()&&!s.dock.aboard){
     const a=p.angle,id=s.guns[s.weapon],color=s.colors[id],dx=Math.cos(a),dy=Math.sin(a)
     const reachScale=s.buffs.range?arsenal.buffs.range.factor:1
     const reach=id===6?discRange(s.rogue?discRank(s.rogue.guns[id]):0)*reachScale:
       id===4?wp[4].range*reachScale:desktop&&!phone&&mouse&&!space?Math.hypot(mouse.x-playerX,mouse.y-playerY)/zoom:157
     if(id===4&&burst)c.globalAlpha=1-.78*Math.min(1,burst.life/.22)
     if(id===4){
       c.beginPath()
       for(const dir of [-1,1]){
         const ang=a+dir*wp[4].spread*(wp[4].pellets-1)*Math.PI/360,u=Math.cos(ang),v=Math.sin(ang)
         for(let d=29;d<reach-3;d+=13){c.moveTo(p.x+u*d,p.y+v*d);c.lineTo(p.x+u*(d+4),p.y+v*(d+4))}
       }
       stroke(color,1.4)
     }
     c.beginPath()
     for(let d=28;d<reach-3;d+=12){c.moveTo(p.x+dx*d,p.y+dy*d);c.lineTo(p.x+dx*(d+4),p.y+dy*(d+4))}
     stroke('rgba(245,255,236,.86)',1.55)
     c.globalAlpha=1
     const x=p.x+dx*reach,y=p.y+dy*reach
     if(s.buffs.range)boosts.brackets(x,y,20,6)
     ring(x,y,11,null,color,1.6)
     if(id===5)arc(x,y,17,s.charge/arsenal.chargeTime,s.charge===arsenal.chargeTime?gold:color,2.8)
     c.beginPath()
     for(const dir of [-1,1]){
       c.moveTo(x+dir*8,y);c.lineTo(x+dir*15,y)
       c.moveTo(x,y+dir*8);c.lineTo(x,y+dir*15)
     }
     stroke(color,1.8)
   }
   for(const b of s.shots){
     if(b.k===4||b.echo||b.delay>0)continue
     if(b.tint&&upgradedShot.trail(c,b))continue
     const k=s.colors[b.k],m=[11,16,30,10,6,20,16][b.k],dx=Math.cos(b.a)*m,dy=Math.sin(b.a)*m
     if(b.k===6){
       const q=b.back?mint:k
       line(b.x,b.y,b.x-dx,b.y-dy,b.back?'#25b9be':'#c88c26',3)
       ring(b.x,b.y,8,navy,q,2.6);ring(b.x,b.y,4,null,white,1.4)
       for(let i=0;i<3;i++){
         const a=t*16+i*tau/3
         line(b.x+Math.cos(a)*8,b.y+Math.sin(a)*8,b.x+Math.cos(a+.36)*11,b.y+Math.sin(a+.36)*11,q,2.5)
       }
       continue
     }
     line(b.x,b.y,b.x-dx,b.y-dy,k,b.k===3?9:b.k===5?4+6*b.charge/arsenal.chargeTime:4);line(b.x,b.y,b.x-dx,b.y-dy,white,1.4)
     if(b.k===5)ring(b.x,b.y,3+4.5*b.charge/arsenal.chargeTime,white,k,2)
   }
   if(burst){
     scatter.burst(burst)
     for(const f of s.effects)if(f.type==='pellet')scatter.pellet(f)
   }
   // 迎面射击时，危险弹头仍在玩家的弹道和准星上方。
   for(const b of s.darts){
     if(b.cargo||b.cinder){art.heavyRound(b,t);continue}
     if(b.heat){
       // 细尾迹只留在弹后，五颗弹丸的明亮外圈紧贴实际判定。
       const d=Math.min(14,Math.max(0,(clam.life-b.life)*clam.speed)),u=Math.cos(b.a),v=Math.sin(b.a)
       if(d>b.r){
         line(b.x-u*d,b.y-v*d,b.x,b.y,'rgba(255,88,43,.52)',5)
         line(b.x-u*d*.8,b.y-v*d*.8,b.x,b.y,'#ffb43e',2)
       }
       ring(b.x,b.y,b.r,'#ff4b27','#5b1724',2.8)
       ring(b.x,b.y,b.r,null,'#ffd179',1.25)
       ring(b.x-.4,b.y-.65,b.r*.54,'#fffcd3')
       continue
     }
     if(b.gun!=null){
       art.enemyRound(b)
       continue
     }
     if(!b.burst){art.venom(b);continue}
     line(b.x-Math.cos(b.a)*15,b.y-Math.sin(b.a)*15,b.x,b.y,'#ff9b37',4)
     ring(b.x,b.y,5,'#fff7b5','#ff7827',2.4)
   }
   for(const f of s.effects){
     const q=1-f.life/f.max;c.globalAlpha=1-q
     if(f.type==='text'||f.type==='leak')continue
     if(f.type==='strike'){hits.spark(f,q);continue}
     if(upgradedShot.drawEffect(c,f,q))continue
     if(f.type==='pellet'||f.type==='scatterBurst')continue
     if(f.type==='detonation'){powderArt.detonation(f,q);continue}
     if(f.type==='venomHit'){art.venomHit(f,q);continue}
     if(f.type==='enemyImpact'){art.enemyImpact(f,q);continue}
     if(f.type==='spark')ring(f.x+Math.cos(f.a)*q*f.v*.53,f.y+Math.sin(f.a)*q*f.v*.53,f.size*(1-q),f.color)
     else ring(f.x,f.y,Math.max(1,f.size*q),null,f.color,3)
   }
   c.globalAlpha=1
   const scene=s.lure?.stage
   if(scene!=='caught'&&(s.mx||s.my)&&!['aim','fire','practice','reload','loading','dash','equip','burst'].includes(s.lesson)||p.dash){
     for(let j=0;j<7;j++){
       const d=(j*8+t*48)%53,a=p.face+Math.sin(j*4+t)*.24
       ring(p.x-Math.cos(a)*(d+15),p.y-Math.sin(a)*(d+15),1+(j%3),null,'rgba(213,255,255,.64)',1)
     }
   }
   if(s.level===9&&s.boss?.state==='dead'&&s.mode==='play'){
     picture.friend(c,s.goal.x,s.goal.y-145,.43,s.clock)
   }
   if(scene==='bait'||scene==='strike'||scene==='leave'||scene==='caught')drawLure(c,s)
   // 失败后仍使用当前战场。角色、气泡和暗角在屏幕上绘制，不改变复活位置。
   if(s.mode==='lost'&&s.resultDelay>0){
     c.restore()
     // 用两次逻辑帧之间的余量绘制打捞，避免高刷新率或帧间隔有波动时重复同一姿势。
     hits.defeat(art,playerX,playerY,W,H,zoom,acc)
     return
   }
   const size=scene==='caught'?Math.max(0,1-s.lure.age/.145):s.dock.diver
   if(size>0){
     const boarding=s.mode==='win'&&s.level===2
     hits.guard(p)
     c.save();c.translate(p.x,p.y)
     if(door&&!door.enter){
       const k=Math.sin(Math.PI*door.t/.6)
       if(!den){
         const home=s.secret.cave
         c.translate((home.x-p.x)*k,(home.y-p.y)*k)
       }else c.translate(0,(562-p.y)*k)
       c.scale(1-.48*k,1-.48*k)
     }
     if(recoil)c.translate(-Math.cos(burst.a)*recoil,-Math.sin(burst.a)*recoil)
     if(s.knock>0){
       const k=s.knock/.27,bend=Math.sin((1-k)*Math.PI*3)*k
       c.rotate(.23*bend);c.scale(1+.12*bend,1-.12*bend)
     }
     if(scene==='caught'){
       c.translate(0,12*(1-size));c.rotate((1-size)*1.4);c.scale(size,size)
     }else if(size<1){
       c.globalAlpha=size
       c.scale(.48+.52*size,.48+.52*size)
     }
     const angle=door?(den?-Math.PI/2:Math.atan2(s.secret.mouth.ny,s.secret.mouth.nx))+(door.enter?0:Math.PI):
       boarding?-Math.PI/2:s.dock.aboard?s.home.angle:p.angle
     const showBuffs=!range&&scene!=='caught'&&!boarding&&!s.dock.aboard
     if(showBuffs)boosts.diver(t)
     art.diver(0,0,angle,t,!!(s.mx||s.my||boarding||s.dock.aboard),s.guns[s.weapon],p.inv>0,p.dash>0,p.shield,p.deflect,
       s.charge/arsenal.chargeTime,s.flash,burst,showBuffs&&s.buffs.speed?boosts.wake:null)
     c.restore()
   }
   if(boss?.cast?.move==='gaiwan'){
     battle.cover(boss)
     if(underCup(boss)){
       const cup=currentCup(boss)
       const above=cup.y>boss.cy+102||(cup.y>boss.cy-102&&cup.y<boss.y)
       const x=clamp(cup.x,boss.cx-118,boss.cx+118),y=cup.y+(above?-72:69)
       box(x-59,y-13,118,27,8,'#062034f5','#f7c760',1.2)
       label('冲刺或连射破盏',x,y-2,13,white,true)
       box(x-49,y+7,98,3,1.5,'#275068')
       if(cup.damage>0)box(x-49,y+7,98*cup.damage,3,1.5,gold)
     }
   }
   if(scene==='shadow')drawLure(c,s)
   if(s.flash>0&&s.guns[s.weapon]!==5)ring(p.x+Math.cos(p.angle)*31,p.y+Math.sin(p.angle)*31,4+42*s.flash,'#fffcc2','#ffb745',2)
   if(s.reload&&!range?.clean()&&!lure.busy(s.lure)){
     arc(p.x,p.y,28,1-s.reload/s.reloadDuration(),gold,3);box(p.x-34,p.y+30,68,20,6,navy);label('换弹 '+s.reload.toFixed(1),p.x,p.y+40,12,gold,true)
   }
   if(!range?.clean())hits.numbers(left,W/zoom,cam+(top+(active?112:76))/zoom)
   const injury=hits.recent()
   if(injury)hits.leak(injury)
   c.globalAlpha=1
   if(!range?.clean())for(const f of s.effects)if(f.type==='text'){
     const q=1-f.life/f.max,x=clamp(f.x,left+64,left+326),y=Math.min(f.y-40-42*q,p.y-42)
     c.globalAlpha=Math.min(1,3*(1-q));box(x-58,y-12,116,24,10,'rgba(3,42,52,.9)')
     label(f.text,x,y+1,f.size,f.color,true)
   }
   c.restore()
   if(door){
     c.save()
     c.globalAlpha=clamp(1.36-Math.abs(door.t-.30)*5.6,0,1)
     c.fillStyle='#01112c';c.fillRect(0,0,W,H);c.restore()
   }
   if(boss){
     const bx=(boss.x-left)*zoom,by=(boss.y-cam)*zoom
     const point=boss.big?!s.queenDrop&&boss.lampDrop:!s.crabMail&&boss.mailDrop
     if(point)mail.drop(boss,bx,by,(point.x-left)*zoom,(point.y-cam)*zoom,t,top,playBottom)
     if(active&&!range)battle.speech(s,bx,by,zoom,top,playBottom,playerX,playerY)
   }
 }
 function stroke(k,w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 let stream
 function pump(m,flow=true){
   const on=m.rest<=0,t=m.phase,k=on?'#ff914c':mint
   if(on&&flow){
     if(!stream)stream=gradient(0,250,'rgba(141,238,255,.24)','rgba(138,242,255,0)')
     c.fillStyle=stream;c.fillRect(-76,0,152,250)
     c.beginPath()
     for(let i=0;i<17;i++){
       const u=i*51%139-68,v=27+(i*34+t*104)%215
       c.moveTo(u,v-10);c.lineTo(u,v)
     }
     stroke('rgba(183,255,255,.42)',1.6)
     c.beginPath()
     for(let i=0;i<17;i+=3){
       const u=i*51%139-68,v=27+(i*34+t*104)%215
       c.moveTo(u-5,v-5);c.lineTo(u,v);c.lineTo(u+5,v-5)
     }
     stroke('#b3f4fb',1.8)
   }
   for(const j of [-1,1])box(j*54-17,-12,34,24,6,'#13334e','#538c9b',2)
   c.beginPath()
   for(const j of [-1,1])for(let i=-1;i<=1;i++){
     const x=j*54+i*7
     c.moveTo(x,-6);c.lineTo(x,6)
   }
   stroke(k,3)
   ring(0,0,34,'#102d43','#a6b8be',3)
   ring(0,0,28,'#173c54','#4c7184',2)
   c.beginPath()
   for(let i=0;i<6;i++){
     const a=i*tau/6+t*4
     c.moveTo(12*Math.cos(a),12*Math.sin(a));c.lineTo(23*Math.cos(a+.47),23*Math.sin(a+.47))
   }
   stroke('#8cb5c4',7)
   ring(0,0,15,'#1b3543',k,3)
   if(on){ring(0,0,8,'#ff8237','#ffe5b6',2);ring(0,0,3,'#fff3c0')}
 }
 function valveFocus(x,y,t){
   const d=19+Math.sin(t*6)*2
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2
     c.beginPath();c.arc(x,y,d,a-.48,a+.48);stroke(navy,5);stroke('#ffe46c',2.4)
   }
 }
 function fanLesson(y){
   const t=s.clock-s.fanFocus.start
   skin.frame(27,y+24,336,358,26)
   label('逆流风扇',195,y+63,24,white,true)
   c.save();c.translate(195,y+141);c.scale(1.37,1.37)
   pump({phase:t,rest:0},false);valveFocus(0,0,t);c.restore()
   label('射击风扇中央的橙色阀门',195,y+216,17,gold,true)
   label('风扇会停转 '+s.fanStop+' 秒，趁机游过去！',195,y+244,16,white,true)
   skin.key(53,y+278,284,54,'gold')
   label('知道了',195,y+306,17,navy,true)
   register('understood',53,y+278,284,54)
   playLabel(s.keyboard?'鼠标瞄准，按左键开火':'瞄准后把右摇杆推到外圈开火',195,y+355,13,pale)
 }
 const instruments=controls.panel
 instruments.cache(env.layer)
 function stick(x,y,p,f){
   const live=f&&(s.shooting||s.aimLock)
   if(p&&!pads){x=clamp(p.x,R+5,385-R);y=clamp(p.y,row+58+R,H-bottom-R-3)}
   instruments.draw(f?'aim':'move',x,y,R/57)
   if(p&&p.dx*p.dx+p.dy*p.dy>16){
     const angle=Math.atan2(p.dy,p.dx)
     c.beginPath();c.arc(x,y,R-2,angle-.48,angle+.48);stroke(live?'#ff7e2a':f?'#ffe187':mint,4)
     line(x,y,x+p.dx,y+p.dy,'#9bedfa55',6)
   }
   if(f&&s.guns[s.weapon]===5)arc(x,y,R-5,s.charge/arsenal.chargeTime,s.charge===arsenal.chargeTime?gold:s.colors[5],3)
   else if(f&&s.guns[s.weapon]>=2&&s.cd[s.weapon])arc(x,y,R-5,1-s.cd[s.weapon]/s.cadence[s.weapon],s.colors[s.guns[s.weapon]],3)
   if(f)ring(x,y,Math.min(R-10,18/scale),null,'rgba(233,251,251,.65)',1.1)
   instruments.draw(live?'firing':f?'aimKnob':'moveKnob',x+(p?p.dx:0),y+(p?p.dy:0))
 }
 function reloadButton(){
   const x=pads?pads.reload.x:340,v=pads?pads.reload.y-31:row,y=v+22,loading=s.reload>0,usable=s.canReload()
   const q=usable?'#ffda72':loading?mint:'#bcdae9'
   instruments.draw(usable?'ready':'reload',x,v+31)
   ring(x,y,13,'#062140','#345674',2.5)
   if(loading){
     arc(x,y,14,1-s.reload/s.reloadDuration(),mint,3.4)
     label(s.reload.toFixed(1),x,y+1,12,white,true)
   }else{
     c.beginPath();c.arc(x,y,13,-.22,4.58);c.strokeStyle=q;c.lineWidth=2.5;c.stroke()
     line(x-5,y-17,x+1,y-13,q,2.5);line(x-4,y-9,x+1,y-13,q,2.5)
     for(let j=-1;j<=1;j++){
       const a=x+j*5
       box(a-1.8,y-5,3.6,9.5,1.6,q)
       line(a-1.3,y+6,a+1.3,y+6,usable?'#ff9153':q,1.5)
     }
   }
   const k=s.weapon,full=s.ammo[k]===s.capacity[k]
   const status=loading?'装填中':full?'换弹 · 满':'换弹'
   label(status,x,v+48,usable?16:13,usable?'#fff0bd':q,true)
   register('reload',x-42,v-1,84,65)
 }
 function battleCenter(){return (top+141+playBottom)/2}
 // 两位说话人共用同一块屏幕。按整段累计字数换行，避免第二行提前出现。
 function radio(){
   const compact=H-top-bottom<720,scene=s.dock.call,auto=!scene&&s.dock.autoRadio>0
   const {call,reply:answer,finale}=s.route
   const dialogue=scene&&finale[scene.key],phrase=voice.radio(s)
   const reply=phrase.actor==='Chi',rows=phrase.rows,age=scene?scene.age:s.dock.radio
   // 移动只改变翻页方式。底板、头像和台词从第一帧到末句都保持原位。
   const x=19,y=top+84,w=352
   const lead=compact?18:20,font=compact?14.5:15.5
   const lineCount=scene?Math.max(...dialogue.map(a=>a.length-1)):Math.max(call.length,answer.length)
   const h=(compact?74:82)+(lineCount-2)*lead,head=y+(h-lineCount*lead)/2
   const accent=reply?gold:mint,name=reply?courier.name:'邮局调度员 · 阿波'
   const px=51,py=y+h/2,r=21
   // 两侧信封封条与黄铜舷窗，话筒音量与台词都在原框内更新。
   box(x-1,y+2,w+2,h,16,'#04192c','#021527',2)
   box(x,y,w,h,15,gradient(y,h,'#104768f5','#051e39f5'),reply?'#ffc367':'#69c7db',1.4)
   line(x+16,y+2,x+61,y+2,'#b2f9ff',1.4)
   for(let j=0;j<3;j++)line(x+10+j*10,y+h-2,x+14+j*10,y+h-5,j%2?'#fff6d3':'#fa6f56',2.2)
   ring(px,py,24,'#061a32','#021227',2)
   ring(px,py,23,null,gradient(py-23,46,'#fff3ad','#cf8128'),2)
   if(reply)brand.portrait(px,py,r)
   else art.portrait(px,py,r,'dispatch')
   ring(px-16,py-16,1.8,'#fff9d8')
   label(name,83,head,13,accent,true,'left')
   let remaining=phrase.count(age)
   for(let i=0;i<rows.length&&remaining>0;i++){
     const text=rows[i]
     label(text.slice(0,remaining),83,head+(i+1)*lead,font,white,true,'left')
     remaining-=text.length
   }
   const bars=reply?127:195,talking=phrase.speaking(age)
   for(let j=0;j<5;j++){
     const d=talking?2+Math.abs(Math.sin(age*24+j*.9))*4:2
     line(bars+j*4.5,head-d,bars+j*4.5,head+d,accent,2)
   }
   if(auto)return
   const dx=349+Math.sin(age*5)*1.4
   const last=scene&&scene.index===dialogue.length-1
   const hint=last?(scene.key==='gate'?'前往点灯':'去码头接船'):!scene&&reply?'点击出发':'点击继续'
   label(hint,337,head,12.5,accent,true,'right')
   line(dx-4,head-4,dx,head,accent,1.8);line(dx,head,dx-4,head+4,accent,1.8)
 }
 // 急报不需要先点对话框，冲刺热区跟随按键自定义布局。
 function telegram(a,urgent){
   const report=a.stage==='report',age=a.age
   if(a.stage==='leave'&&age>.22||report&&age<.38){
     const x=clamp(playerX,66,324),y=Math.max(top+98,playerY-55)
     c.save();c.globalAlpha=report?1-age/.38:Math.min(1,(age-.22)*7)
     box(x-54,y-17,108,34,15,'#fff8dc','#072d40',2)
     line(x,y+16,x+2,y+21,'#fff8dc',5)
     label(notes.telegram.safe,x,y,15,navy,true)
     c.restore()
   }
   if(!urgent&&(!report||age<.36))return
   const y=top+82,tint=urgent?'#ffca66':mint
   c.save()
   if(report)c.globalAlpha=Math.min(1,(age-.36)*7,(4.7-age)*3)
   box(27,y+2,336,60,15,'#04172c','#04172c',2)
   box(28,y,334,60,15,gradient(y,60,urgent?'#7e3535':'#134f71',urgent?'#42192a':'#06213c'),tint,1.6)
   ring(59,y+29,21,'#081934',gold,1.4)
   ring(59,y+29,18,urgent?'#b32e38':'#156282',tint,1.4)
   for(const side of [-1,1])for(let i=0;i<2;i++){
     const x=59+side*(5+i*5)
     c.beginPath();c.moveTo(x,y+24-i*3);c.quadraticCurveTo(x+side*(4+i*2),y+29,x,y+34+i*3)
     c.strokeStyle=tint;c.lineWidth=1.9;c.stroke()
   }
   ring(59,y+29,3.6,tint)
   label(urgent?'调度员阿波  ·  紧急电报':'调度员阿波  ·  电报',88,y+16,12.5,tint,true,'left')
   label(urgent?(desktop&&!phone?notes.telegram.keyboard:notes.telegram.touch):notes.telegram.report,88,y+38,urgent?19:15,white,true,'left')
   if(urgent)line(89,y+52,89+248*(1-age/a.window),y+52,'#ff8863',3)
   c.restore()
 }
 function hud(){
   const t=top+9,nav=s.nav(),progress=clamp(nav.d/s.route.length,0,1),low=s.air<=20,shade=s.air<=10?'#ff765a':low?'#ffbc53':mint
   c.fillStyle=gradient(0,top+118,'rgba(2,22,36,.90)','rgba(2,30,43,0)');c.fillRect(0,0,W,top+118)
   const injury=hits.recent()
   if(injury)hits.edge(injury,W,top+(s.boss?.active?119:78),playBottom,playerX,playerY)
   // 名牌与里程共用仪表底座，两侧不再叠放单独的信息卡。
   box(24,t+2,354,45,14,gradient(t,46,'#104764ef','#041d37ef'),'#02152c',2)
   line(48,t+3,363,t+3,'#4687a4',1.4)
   instruments.draw('pause',35,t+23)
   register('pause',9,t-3,52,51)
   label(s.challenge?'标准挑战':s.route.chapter.id+' - '+s.route.number,87,t+13,s.challenge?11:13,s.challenge?gold:mint,true)
   label(s.secret?.inside?'瓷藏洞':s.route.name,87,t+32,s.level===0?12:10,white,true)
   hits.oxygenHUD(t,injury,shade,low)
   const a=s.lure,urgent=lure.ready(a)&&!a.final,report=a?.stage==='report'
   const dodging=lure.busy(a)
   if(s.boss?.state==='ambush'){
     // 伏击尚未识破时，空房里只留星灯，不泄露名字、血条或提示。
     label('剩余路程',348,t+11,11,pale,true)
     label(Math.ceil(nav.remain/10)+' m',348,t+32,15,white,true)
   }else if(s.boss&&s.boss.active){
     label('小兵补氧',348,t+11,11,pale,true);label((s.boss.deep?oxygen.trenchGuards:s.boss.big?oxygen.queenGuards:oxygen.crabGuards).replace(/\d+/g,v=>Number((v*s.gear.bubble/s.gear.tank).toFixed(1))),348,t+32,s.gear.bubble===s.gear.tank?14:11,mint,true)
     battle.hud(s,t,battleCenter())
   }else{
     label('剩余路程',348,t+11,11,'#d0ecec',true);label(Math.ceil(nav.remain/10)+' m',348,t+32,15,white,true)
     const u=22+346*progress
     box(20,t+61,350,6,3,'#062441','#2e6080',.9)
     box(22,t+62,Math.max(5,346*progress),4,2,mint)
     for(let j=1;j<4;j++)line(22+86.5*j,t+62,22+86.5*j,t+66,'#418298',1.2)
     box(u-7,t+59,14,10,2,'#fff2bd','#041c36',1.6)
     line(u-5,t+61,u,t+65,'#ee593d',1.65);line(u,t+65,u+5,t+61,'#ee593d',1.65)
     if(!dodging&&!report&&!s.dock.autoRadio&&!s.dock.call)pilot.mini(top)
     if(!dodging)collection.toast(report?top+61:top)
     if(!report&&!dodging&&s.level>=5&&s.level<10&&!s.challenge&&s.mode==='play'&&s.clock-s.dock.photoAt<2.5){
       const a=s.clock-s.dock.photoAt
       box(126,t+76,138,29,14,'#092538',a<.3?white:gold)
       label('咔嚓  ·  剩余 '+s.dock.remaining+' 张',195,t+91,13,gold,true)
     }
     // 重试和审关在门前等候时，跳过入场说明和残留的航程提示。
     const atGate=s.mode==='ready'&&(s.atBossGate||s.gatePreview)
     if(s.mode==='ready'&&s.previewClam){
       box(52,t+79,286,32,12,navy,'#5e9a9e')
       label('合壳时连射压制，停火等它开口',195,t+95,14,mint,true)
     }else if(s.mode==='ready'&&s.previewLure){
       box(55,t+79,280,32,12,navy,'#5e9a9e')
       label(desktop&&!phone?'按 S 向下游':'向下拖动左摇杆',195,t+95,14,mint,true)
     }else if(s.mode==='ready'&&s.dockPreview){
       box(50,row-46,290,32,12,'rgba(4,31,47,.94)','#5e9a9e')
       label('按 W 游进潜艇，前往沉船船坞',195,row-30,14,white,true)
     }else if(!atGate&&s.dock.aboard&&s.dock.arrival<1){
       box(119,t+79,152,30,12,'rgba(4,31,47,.94)')
       label('潜艇正在靠泊',195,t+94,14,mint,true)
     }else if(s.mode==='play'&&s.noticeTime>0&&s.noticeAction==='readLampNow'&&s.queenDrop){
       box(50,t+76,290,44,13,'#0a3147',gold,1.4)
       mail.lamp(76,t+99,.72,-.12)
       label(s.notice,99,t+99,16,gold,true,'left')
       label('查看申请单  ›',322,t+99,14,mint,true,'right')
       register('readLampNow',50,t+76,290,44)
     }else if(!atGate&&!dodging&&!report&&['ready','play'].includes(s.mode)&&s.noticeTime>0&&!s.dock.call){
       box(42,t+77,306,31,13,'rgba(4,31,47,.94)');label(s.notice,195,t+93,14,white,true)
     }
     c.fillStyle=gradient(row-64,108,'rgba(2,30,44,0)','rgba(3,28,44,.85)');c.fillRect(0,row-64,W,H-row+64)
   }
   if(s.mode==='play'&&s.pluginToast?.until>s.clock){
     const {id,name,until}=s.pluginToast,v=row-34
     c.save();c.globalAlpha=Math.min(1,(until-s.clock)*4)
     box(74,v-23,242,46,14,'rgba(4,32,49,.95)',gold,1.3)
     equipment(id,100,v,36)
     label((s.previewRun?'试玩拾取  ·  ':'已解锁  ·  ')+name,125,v-8,14,gold,true,'left')
     label(s.previewRun?'独立试玩，不计入账号进度':'回改装室装配，下次出发生效',125,v+10,12,white,false,'left')
     c.restore()
   }
   if(a&&!a.final&&(dodging||report))telegram(a,urgent)
   hits.seal(294,t+24)
   weaponHud(nav,a,urgent,report,dodging)
   if(s.secret)secretArt.reward(s,top)
 }
 function weaponHud(nav={},a=null,urgent=false,report=false,dodging=false){
   const guided=guide&&guide.step
   const launchHint=!range&&s.mode==='play'&&s.elapsed<2&&nav.d<14&&!s.boss?.active&&!s.retriedBoss&&!s.previewBoss&&!s.dockPreview
   if(!range&&s.rogue&&s.mode==='play'&&!s.awaitingRadio()&&!guide&&!launchHint&&!dodging&&!report&&!(s.pluginToast?.until>s.clock)){
     rogueView.hud(row,desktop&&!phone)
   }
   if(!range&&s.mode==='play'){
     const notice=guide||launchHint||s.pluginToast?.until>s.clock
     boosts.hud(notice?row-78:playBottom-16)
   }
   const fx=!range&&s.rogue?.upgradeFx
   let rewardX,rewardY
   for(let i=0;i<4;i++){
     const pos=pads&&pads['gun'+i],v=pos?pos.y-31:row
     const x=pos?pos.x-32.5:slotX+(desktop&&!phone?i:3-i)*slotW,sel=s.weapon===i,id=s.guns[i],clr=s.colors[id],mark=guided&&guide.control==='gun'+i
     instruments.draw(sel?'current':'slot',x+32.5,v+31)
     art.gun(x+32,v+14,id)
     label(s.weapons[id],x+32,v+33,id>=4?11:12,clr,true)
     label(s.ammo[i]+'/∞',x+32,v+49,15,s.ammo[i]===0?'#ff937e':sel?'#ffdb74':white,true)
     const loading=sel?s.reload:s.stowedReload[i]
     // 避开金属折边，在底缘留深色槽，冷却、蓄力和装填都使用同一把刻度尺。
     const charging=id===5&&s.charge
     if(loading||charging||id>=2&&s.cd[i]){
       const q=loading?1-loading/(sel?s.reloadDuration():s.stowedSpan[i]):charging?s.charge/arsenal.chargeTime:1-s.cd[i]/s.cadence[i]
       box(x+6,v+56,53,4,2,'#03182f')
       box(x+7,v+56.5,51*clamp(q,0,1),3,1.5,loading?mint:charging&&s.charge===arsenal.chargeTime?gold:clr)
     }
     if(mark)box(x-2,v-2,69,66,13,null,'#ffea69',2.5+Math.sin(s.clock*9))
     if(s.rogue)rogueView.slotBadge(id,x,v)
     if(fx&&fx.id===id){rewardX=x+32.5;rewardY=v+31}
     register('gun'+i,x-2,v-1,69,65)
   }
   if(rewardX!=null)rogueView.reward(fx,playerX,playerY,rewardX,rewardY)
   reloadButton()
   const breakCup=underCup(s.boss)&&!s.p.boost&&s.air>s.dashRules.cost
   if(desktop&&!phone){
     for(let i=0;i<4;i++){
       const x=slotX+i*slotW
       label(i+1,x+9,row+11,10,s.weapon===i?gold:pale,true)
     }
     const cd=s.p.boost,disabled=!lure.ready(a)&&(cd>0||s.air<=s.dashRules.cost)
     const gate=!s.p.dash&&s.nearNet()
     const y=row+68
     box(9,y+1,232,36,11,navy,'#021b31',1.8)
     box(10,y,230,35,10,disabled?'#153c50':gradient(y,35,gate?'#fff1ac':'#ffdf6f','#ff8d26'),disabled?'#548493':'#ffed9c',1.5)
     if(!disabled)line(22,y+3,72,y+3,'#fff7c9',1.7)
     for(const x of [26,34]){
       line(x,y+12,x+5,y+17,disabled?pale:navy,2.4)
       line(x+5,y+17,x,y+22,disabled?pale:navy,2.4)
     }
     const caption=lure.ready(a)?'空格 / Shift  冲刺':cd?'冲刺冷却  '+(Math.ceil(cd*10)/10).toFixed(1)+' 秒':s.air<=s.dashRules.cost?'氧气不足':'空格 / Shift  '+ (breakCup?'冲刺破盏':gate?'冲刺破网':'无敌冲刺')+' −'+Number(s.dashRules.cost.toFixed(1))+'%'
     label(range&&!cd?'空格 / Shift  冲刺':caption,137,y+17,13,disabled?pale:navy,true)
     if(cd)box(20,y+30,210*(1-cd/s.dashRules.cooldown),3,1.5,gold)
     if(urgent||breakCup)box(8,y-2,234,39,12,null,'#fff8cf',3+Math.sin((breakCup?s.clock:a.age)*14))
     register('dash',10,y,230,35)
     box(246,y+1,135,36,11,navy,'#021b31',1.8)
     box(247,y,133,35,10,gradient(y,35,'#155479','#092845'),'#6099b1',1.3)
     label('R  换弹',313,y+18,13,white,true)
     register('reload',247,y,133,35)
     if(guide?.step)teach(guide,{keyboard:true,row,cam,top,clock:s.clock,player:s.p})
     else if(guide)coach(guide)
     else if(launchHint){
       box(82,row-46,226,32,14,'rgba(4,31,47,.94)','#5e9a9e')
       label(s.dock.aboard?'按 A 向左出发':'按 '+(Math.abs(s.home.ux)>.5?s.home.ux>0?'D':'A':s.home.uy>0?'S':'W')+' 出舱  ·  鼠标左键开火',195,row-29,14,mint,true)
     }
     return
   }
   const moveX=pads?pads.left.x:79,moveY=pads?pads.left.y:cy,aimX=pads?pads.right.x:311,aimY=pads?pads.right.y:cy
   stick(moveX,moveY,s.left,false);stick(aimX,aimY,s.right,true)
   const dx=pads?pads.dash.x:195,dy=pads?pads.dash.y:cy
   const d=s.p.boost,off=!lure.ready(a)&&(d>0||s.air<=s.dashRules.cost)
   if(urgent||breakCup){
     const u=((breakCup?s.clock:a.age)*2.5)%1
     ring(dx,dy,35+9*u,null,'rgba(255,212,113,'+(1-u)+')',4)
     ring(dx,dy,33,null,'#fff6c8',3)
   }
   instruments.draw(off?'off':'dash',dx,dy)
   if(d){arc(dx,dy,29,1-d/s.dashRules.cooldown,mint,3);label(d.toFixed(1),dx,dy,15,white,true)}
   else instruments.arrows(dx,dy,off)
   register('dash',dx-35,dy-35,70,70)
   label(range||lure.ready(a)?'冲刺':(breakCup?'冲刺破盏':'无敌冲刺')+' −'+Number(s.dashRules.cost.toFixed(1))+'%',dx,dy+47,12,'#ffddae',true)
   if(s.mode==='ready'||s.elapsed<9||s.lesson){
     label(s.mode==='ready'?'拖动出发':'移动',moveX,moveY+R+11,12,white,true)
     label('轻瞄 · 推远开火',aimX,aimY+R+11,12,white,true)
   }
   if(guide&&guide.step)teach(guide,{pads,row,cy,R,slotX,slotW,cam,top,H,bottom,clock:s.clock,left:s.left,right:s.right,player:s.p})
   else if(guide)coach(guide)
   else if(launchHint){
     box(79,row-46,232,32,14,'rgba(4,31,47,.94)','#5e9a9e')
     playLabel(s.dock.aboard?'向左拖动摇杆，游出潜艇':s.sea?((Math.abs(s.home.ux)>.5?s.home.ux>0?'向右':'向左':s.home.uy>0?'向下':'向上')+'拖动左摇杆，游出舱门'):'拖动左摇杆，开始投递',195,row-29,14,mint,true)
   }
 }
 function coach(h){
   const focus=h.key==='dash'||h.key==='wait'||h.key==='barrel'||h.key==='fire',k=focus?gold:mint
   const w=clamp(c.measureText?measure(h.text,15)+53:292,192,360),left=(W-w)*.5
   box(left,row-47,w,35,14,'#031832','#02142c',2)
   box(left,row-49,w,35,14,gradient(row-49,35,'#144867','#041c36'),k,1.4)
   ring(left+17,row-31,7,navy,k,1.4);ring(left+17,row-31,4,k)
   label(h.text,204,row-31,15,white,true)
   if(desktop&&!phone||!['move','fire','dash'].includes(h.key))return
   const dash=h.key==='dash',move=h.key==='move',p=pads&&pads[dash?'dash':move?'left':'right']
   const x=p?p.x:dash?195:move?79:311,cy0=p?p.y:cy,r=dash?31:R,q=s.clock%1.35/1.35
   if(!dash&&(move?s.left:s.right))return
   c.save()
   c.globalAlpha=.9*(1-q);ring(x,cy0,r+2+q*9,null,k,3)
   if(!dash){
     const y=cy0-5-Math.min(1,q*1.85)*(R-13)
     c.globalAlpha=.95*(1-Math.max(0,q-.65)/.35)
     line(x,cy0+4,x,y+4,'rgba(0,33,52,.77)',7);line(x,cy0+4,x,y+4,k,3.2)
     line(x-6,y+6,x,y,k,3);line(x+6,y+6,x,y,k,3)
     ring(x,y,11,'rgba(245,255,250,.29)','#fffce9',1.8)
   }
   c.restore()
 }
 function measure(str,size){c.font='bold '+size+'px sans-serif';return c.measureText(str).width}
 function catalog(y){
   if(book===0&&!enemyFile.unlocked(enemyIndex))enemyIndex=-1
   if(book===4&&!s.bossMet[bossIndex])bossIndex=-1
   board(y,2,'潜航图鉴',book===0?enemyFile.progress():book===3?cabinet.progress():null)
   const button=(id,dy,text,main,x=38,w=314,h=45)=>plateButton(id,x,y+dy,w,h,text,main,15)
   ;['敌人','武器','道具','收集品','首领'].forEach((n,i)=>{
     const x=32+i*66
     plateButton('tab'+i,x,y+66,62,40,n,i===book,14.5)
   })
   const back=lobby.active()?'返回主界面':s.mode==='win'?'返回结算':'返回暂停菜单'
   if(book===0){
     if(enemyIndex>=0)enemyFile.detail(y+10,enemyIndex,enemyPage,button)
     else{enemyFile.catalog.controls(tools,y);enemyFile.list(y);button('closebook',481,back,false)}
     return
   }
   if(book===4){
     if(bossIndex>=0){
       bossFile.detail(y+10,bossIndex,bossPage)
       const exit=readingLamp?'closeLamp':s.mode==='win'?'closebook':'bossList'
       const text=readingLamp?'继续投递':s.mode==='win'?back:'首领列表'
       button(exit,481,text,false)
     }
     else{
       for(let j=0;j<chapterLabels.length;j++)plateButton('bossChapter'+j,38+106*j,y+111,102,28,chapterLabels[j],j===faunaChapter,13)
       bossFile.list(y,faunaChapter);button('closebook',481,back,false)
     }
     return
   }
   if(book===3){
     cabinet.draw(y,true)
     if(!cabinet.reading())button('closebook',481,back,false)
     return
   }
   const guns=s.keyboard?notes.keyboard:notes.touch
   const specs=[wp[0].ammo+' 发一匣 · 每秒 '+wp[0].rate+' 发',wp[1].ammo+' 发 · 每秒 '+wp[1].rate+' 发',
     wp[2].ammo+' 发 · 穿透',wp[3].ammo+' 发 · 震晕',wp[4].ammo+' 发 · '+wp[4].damage+' × '+wp[4].pellets,
     wp[5].ammo+' 发 · '+wp[5].damage+'~'+(wp[5].damage+wp[5].bonus),wp[6].ammo+' 枚 · '+wp[6].damage+' + '+wp[6].back]
   const list=book===1?s.weapons.map((n,i)=>[n+'   /   '+specs[i],guns[i]]):
     [['氧气瓶   /   回满氧气',notes.items[0]],['氧气气泡   /   +'+oxygen.min+'–'+oxygen.max+'%',notes.items[1]],['小兵气泡   /   '+oxygen.guards,notes.items[2]],['爆炸桶   /   −'+blastCost+'% 氧气',notes.items[3]]]
   list.forEach(([name,desc],i)=>{
     const gun=book===1,locked=gun&&!arsenal.unlocked(s,i)
     const h=gun?46:89,a=y+118+i*h,height=h-(gun?3:8),v=a+height/2
     box(38,a,314,height,gun?9:13,locked?'#102844':gradient(a,height,'#124d76','#082646'),locked?'#24405e':'#3c7a9f')
     ring(68,v,gun?18:23,'#041a36',locked?'#325068':gun?s.colors[i]:'#ffcd6d',1.15)
     if(locked){
       ring(68,v-4,5,null,'#829ba7',2);box(60,v-4,16,13,3,'#829ba7')
       label(s.weapons[i]+'   /   未解锁',99,v-9,13,'#8da5b1',true,'left')
        label(arsenal.lockHint(i),99,v+9,12,'#9eb4be',false,'left')
       return
     }
     if(gun)art.gun(68,v,i)
     else if(i===3)powderArt.barrel({x:68,y:v},s.clock)
     else if(i===0)art.bottle(68,v,s.clock)
     else{
       const k=i===2?1.33:1
       c.save();c.translate(68,v);c.scale(k,k);art.bubble(0,0,s.clock);c.restore()
     }
     label(name,99,v-(gun?9:12),gun?Math.min(13,242*13/measure(name,13)):14.5,gun?s.colors[i]:mint,true,'left')
     label(desc,99,v+(gun?9:13),Math.min(gun?12:13,242*13/measure(desc,13)),white,false,'left')
   })
   if(book===1)label('开局携带四把枪，通关第一章后可更换副枪。',195,y+454,12,gold,true)
   button('closebook',481,back,false)
 }
 function overlay(){
   const win=s.mode==='win',paused=s.mode==='pause',last=s.level===s.routes.length-1
   const hanging=(win||s.mode==='lost')&&!s.adBusy&&!survey
   const t=hanging?Math.max(0,s.clock-s.screenStart-(s.resultDelay||0)):1
   // 链条拉紧后略微回弹。实际绘制坐标同时用于按钮命中，快速下落时不接收点击。
   const u=clamp(t/.35,0,1),v=clamp((t-.35)/.25,0,1)
   buttons=[]
   const y=cardY-(cardY+418)*(1-u*u*(3-2*u))+11*u*u*Math.cos(v*2.5*Math.PI)*(1-v)**2
   c.fillStyle='rgba(2,18,32,'+(.70*Math.min(1,t/.32))+')';c.fillRect(0,0,W,H)
   if(s.mode==='fan'){fanLesson(y);return}
   if(paused&&!survey&&y-top>90)brand.title((top+y)/2,Math.min(280,(y-top-12)*2.55))
   skin.frame(26,y,338,406,25)
   if(hanging){suspension(89,y);suspension(301,y)}
   const button=(id,dy,text,main,x=53,w=284,h=49)=>{
     const sy=y+dy,mid=sy+h/2-1
     const type=main?'gold':w>=245?'royal':'blue'
     skin.key(x,sy,w,h,type,h>=45?15:12)
     const mark={settings:7,cabinet:1,library:3,map:5,chamber:2}[id]
     const size=main?17:15,width=measure(text,size)
     const inset=mark==null||w-width<39?0:Math.min(31,h-8,w-width-16)
     const cx=x+w/2
     const show=inset&&skin.sprite(mark,cx-width/2-3,mid,inset)
     const maxWidth=w-(show?inset+10:main&&w/h>=3.85?1.95*h:13)
     label(text,cx+(show?inset/2+3:0),mid,Math.min(size,size*maxWidth/width),main?'#492512':white,true)
     if(t>=.43)register(id,x,y+dy,w,h)
   }
   if(survey){
     label(s.route.name,49,y+32,20,white,true,'left')
     label('已探索 '+s.exploration.percent()+'%',341,y+32,15,mint,true,'right')
     box(43,y+58,304,234,15,'#042033','#306073')
     pilot.chart(45,y+60,300,230)
     line(88,y+313,106,y+313,pilot.chartInk,4)
     label('已探索水道',116,y+313,13,pilot.chartInk,true,'left')
     ring(232,y+313,7,null,gold,1.2);ring(232,y+313,4,gold)
     label('你的位置',247,y+313,13,gold,true,'left')
     button('closeSurvey',338,survey==='surveyNow'?'继续投递':paused?'返回暂停菜单':'返回结算',true)
     return
   }
   if(s.rescue.phase){
     const demo=s.rescue.phase==='card'
     label(demo?'群聊卡片 · 试玩模拟':'群卡片复活',195,y+55,20,mint,true)
     if(s.rescue.busy()){
       label(s.rescue.phase==='claim'?'正在核对本次卡片…':'正在准备分享…',195,y+190,16,white,true)
     }else if(demo){
       label('点开下方卡片，模拟从群聊返回',195,y+103,14,pale)
       box(54,y+131,282,143,17,'#124960','#5fceb9',1.6)
       art.portrait(105,y+192,32,'diver')
       label(gameName,222,y+177,21,gold,true)
       label('一起潜入青屿港',222,y+208,14,white,true)
       label('点击卡片回到游戏  ›',195,y+248,13,mint,true)
       register('rescueCard',54,y+131,282,143)
       label('本机演练，不会发送消息',195,y+300,13,pale)
     }else{
       label('分享完成后，请从群聊中',195,y+159,16,pale,true)
       label('点开刚才的卡片返回本局',195,y+196,17,white,true)
       label('直接切回游戏不会消耗机会',195,y+247,13,mint)
     }
     if(!s.rescue.busy())button('rescueCancel',326,'返回复活选项',false)
     return
   }
   if(s.adBusy){
     label(s.demoDone?'激励视频 · 试玩模拟':'正在播放激励视频',195,y+88,21,mint,true)
     label('完整观看后满氧复活，保留当前配装',195,y+145,15,white)
     if(s.demoDone){
       label(s.demoTime>0?Math.ceil(s.demoTime):'可领取',195,y+212,30,gold,true)
       button('endad',292,s.demoTime>0?'放弃复活':s.lure?.stage==='caught'?'返回星灯前':'原地复活',s.demoTime<=0)
     }
     return
   }
   if(!paused){
     label(s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,45,y+30,13,mint,true,'left')
     if(win&&s.exploration)button('survey',10,'地图 '+s.exploration.percent()+'%',false,156,83,39)
     button('chamber',10,'靶场 ›',false,246,98,39)
   }else if(s.exploration){
     label(s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,48,y+30,14,mint,true,'left')
     button('survey',10,'地图  '+s.exploration.percent()+'%  ›',false,225,119,39)
   }else label((chapterLabels[chapterOf(s.level)]+' · ')+s.route.chapter.name+'    /    '+s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,195,y+31,13,mint,true)
   const lossTitle=s.lure?.stage==='caught'?'被万响吞下':s.fatalHit?.title||'氧气耗尽'
   const heading=paused?(s.challenge?'标准挑战暂停':'航程暂停'):win?(s.challenge?'标准挑战完成':isLast(s.level)?chapterLabels[chapterOf(s.level)]+' · 已送达':'抵达'+s.goal.name):lossTitle
   const ty=y+(win?67:paused?68:76),fs=Math.min(win?25:26,Math.floor(278/heading.length))
   const wing=measure(heading,fs)/2+13
   if(wing<131)for(const sign of [-1,1]){
     line(195+sign*wing,ty,195+sign*137,ty,'#4c94b1',1.4)
     twinkle(195+sign*wing,ty,4.2,win?gold:mint)
   }
   label(heading,195,ty+2,fs,'#001230',true)
   label(heading,195,ty,fs,win?'#ffdb76':paused?'#fff6d4':'#ffbf99',true)
   if(paused){
     const challenge=s.cleanRun()?'本次无伤':'本次无伤已中断'
     const timing=s.previewBoss||s.dockPreview?'单独试玩':'用时 '+s.elapsed.toFixed(1)+' 秒'
     label(timing+'   ·   '+challenge,195,y+94,12,s.cleanRun()?mint:pale,true)
     const q=s.routes.map((_,i)=>s.progress(i,false))
     button('cabinet',109,'藏品柜  '+q.reduce((n,r)=>n+r.found,0)+'/'+q.reduce((n,r)=>n+r.total,0),false,53,137,45)
     button('settings',109,'个人设置',false,200,137,45)
     const home=env.lobby||trialHome||env.rogueStart||env.exitReview
     button('resume',165,'继续投递',true,53,home?162:284,46)
     if(home)button('harborHome',165,env.rogueStart&&!env.lobby?'返回入口':'返回主页',false,225,112,46)
     button('reset',221,'重试',false,53,83,48)
     button('map',221,'关卡',false,144,83,48)
     button('library',221,'图鉴',false,235,102,48)
     const group=['music','sound','coach']
     const sy=321
     if(s.rogue&&!boardKey&&!panel())rogueView.pause(y)
     button('chamber',276,'靶场 ›',false,s.rogue?230:53,s.rogue?107:284,38)
     group.forEach((k,i)=>{
       const w=288/group.length,x=51+w*i
       if(k==='coach'){
         button('coach',sy,s.lesson||s.catchup?'跳过教学':'重练教学',false,x+3,w-6,70);return
       }
       box(x+3,y+sy,w-6,70,14,'#061c38','#235577')
       label({music:'背景音乐',sound:'游戏音效',guide:'新手引导'}[k],x+w/2,y+sy+19,13,pale,true)
       const on=s[k]
       const u=x+w/2,v=y+sy+45
       box(u-23,v-12,46,24,12,gradient(v-12,24,on?'#008283':'#16243c',on?'#34e5c8':'#4a6375'),on?'#72ffe1':'#688299',1.2)
       ring(u+(on?11:-11),v,9,gradient(v-9,18,'#ffffef',on?'#ffbc35':'#a0bbd1'),'#081835',1.8)
       ring(u+(on?11:-11)-3,v-4,2,'#ffffffed')
       register(k,x+3,y+sy,w-6,70)
     })
   }else{
     if(win){
       if(s.boss?.letterUnlocked&&canRead(s))mail.reward(y,cardY-top,t)
       if(s.boss?.lampUnlocked&&s.queenDrop)mail.reward(y,cardY-top,t,true)
       label(s.replay&&(env.lobby||env.rogueStart)?'重练教学不计成绩，选择普通航程可正式送达。':s.rogue?.saveFailed?'存档失败，关闭页面将丢失本次进度。':s.route.ending,195,y+100,s.replay?12.5:13.5,white,true)
       collection.result(y)
     }else{
       const caught=s.lure?.stage==='caught'
       const ambushResult=s.lure?.final?'星灯熄灭，投递中断':'星灯一暗，立刻冲刺躲开扑咬'
       label(caught?ambushResult:s.boss&&s.boss.active?s.boss.name+'还剩 '+Math.ceil(100*s.boss.hp/s.boss.max)+'% 生命':'距'+s.goal.name+'还有 '+Math.max(1,Math.ceil(s.nav().remain/10))+' 米',195,y+115,14,white,true)
       label('用时 '+s.elapsed.toFixed(1)+' 秒    ·    击退 '+s.kills+' 只    ·    补氧 '+Math.round(s.bonus)+'%',195,y+148,14,pale)
       if(s.challenge){
         label('标准挑战需从起点完成全程',195,y+194,16,gold,true)
         label('本次未计入挑战成绩',195,y+221,13,pale)
         button('reset',250,'重新挑战',true)
           button('map',313,'选择关卡',false,53,env.lobby?136:284)
           if(env.lobby)button('harborHome',313,'主界面',false,201,136)
         return
       }
       const left=2-s.revives,video=s.rewardType!=='none',group=s.rescue.eligible()
       const recoveryRow=(action,dy,text,h)=>{
         const home=env.lobby||env.exitReview
         button(action,dy,text,false,53,home?118:182,h)
         button('map',dy,'关卡',false,home?178:245,home?60:92,h)
         if(home)button('harborHome',dy,env.rogueStart&&!env.lobby?'返回入口':'返回主页',false,245,92,h)
       }
       if(s.canRetryBoss()){
         button('retryBoss',169,'从首领门口重试',true)
         label('免费重试，保留沿途藏品，首领恢复满血',195,y+234,12.5,pale)
         recoveryRow('stage'+s.level,251,'从头探索',44)
         if(left&&(group||video)){
           label(s.adStatus||(s.lure?.stage==='caught'?'复活后从星灯前继续':'原地复活保留首领血量')+'  ·  剩余 '+left+' 次',195,y+317,12.5,s.adStatus?gold:mint,true)
           if(group)button('rescue',334,s.rescue.demo?'群卡复活 · 模拟':'分享群卡复活',false,53,video?137:284,46)
           if(video)button('ad',334,s.rewardType==='demo'?'视频复活 · 模拟':'看视频复活',false,group?200:53,group?137:284,46)
         }else label(left?'当前暂无可用的复活方式':'本关原地复活次数已用完',195,y+347,14,pale)
         return
       }
       if(group)button('rescue',182,(s.rescue.demo?'群卡复活模拟':'分享群卡复活')+' · 剩余 '+left+' 次',!video,53,284,43)
       else label(left?'本关可复活 '+left+' / 2 次':'本关复活次数已用完',195,y+201,15,mint,true)
       if(left&&video)button('ad',236,s.lure?.stage==='caught'?'视频复活 · 返回星灯前':s.rewardType==='demo'?'模拟激励视频 · 原地复活':'看视频原地复活',true)
       else if(left&&!group)label('当前暂无可用的复活方式',195,y+252,14,pale)
       recoveryRow('reset',301,s.previewBoss?'重新挑战':'从补给站重试',49)
       label(s.adStatus||(s.previewBoss?'试玩不会改变正式存档':s.rogue?'恢复本关出发时的武器与强化':'免费重新出发，带齐四把武器'),195,y+376,12,s.adStatus?gold:pale)
       return
     }
     // 首行保留续关、重练或查看航线。次行统一排列可选操作。
     const actions=[]
     if(s.challenge||s.replay&&(env.lobby||env.rogueStart)){
       button('reset',272,s.challenge?'再次挑战':'再练一次',true)
       actions.push(['map','选择关卡'])
     }else if(!last){
       button('next',272,s.rogue?.nextChapterSaved?'返回入口 · 继续'+chapterLabels[chapterOf(s.level)+1]:(s.level===2?'驶向':s.level===3?'乘升降舱前往':s.level===4?'开启第二章 · ':s.level===9?'开启第三章 · ':'继续前往')+s.routes[s.level+1].name,true)
       actions.push(s.route.finale?['replayFinale','重温回港']:s.level===9?['replayFinale','重温相册']:['reset','再跑一次'],['map','选择关卡'])
     }else{
       button('map',272,'查看本章航线',true)
       actions.push(['replayFinale','重温茶会'])
       actions.push(['reset','再跑一次'])
     }
     if((env.lobby||env.exitReview)&&!s.rogue?.nextChapterSaved)actions.push(['harborHome',env.rogueStart?'返回入口':'主界面'])
     const gap=actions.length===3?10:12,w=(284-(actions.length-1)*gap)/actions.length
     actions.forEach(([id,text],i)=>button(id,334,text,false,53+i*(w+gap),w))
   }
 }
 // 回港短片、战后电台先播完。若玩家中途离开，下次回到主页也能签收。
 function unlockReady(){
   if(starting||!env.lobby||!s.account.user||!s.arsenalNotice||s.previewRun||routeChoice||
      boardKey||share.active()||settings.active()||controls.active()||s.rescue.phase)return false
   if(lobby.active())return lobby.page()==='home'
   return s.mode==='win'&&s.level===4&&!s.challenge&&!s.replay&&!cinema.clip&&
     !s.awaitingRadio()&&s.clock-s.screenStart>=s.resultDelay
 }
 function twinkle(x,y,r,k){
   c.beginPath();c.moveTo(x,y-r)
   for(const [a,b] of [[.7,0],[0,1],[-.7,0],[0,-1]])c.quadraticCurveTo(x,y,x+a*r,y+b*r)
   c.fillStyle=k;c.fill()
 }
 // 和顶上的飞信徽章呼应。三枚贴标依次弹起、摇两下停稳，给下方说明留出阅读时间。
 function newStamp(x,y,age,scale=1){
   if(age<0)return
   const pop=clamp(age/.18,0,1),phase=Math.min(1,(age%2.7)/.78)
   const lift=Math.sin(Math.PI*phase)**2
   const rock=Math.sin(phase*tau*2)*lift
   const size=scale*(1-(1-pop)**3+.09*Math.sin(Math.PI*pop)+.065*lift)
   c.save()
   c.translate(x+1.6*rock,y-2.3*lift)
   c.rotate(-.075+.15*rock);c.scale(size,size)
   for(let j=0;j<3;j++){
     const dy=j*5-5
     line(-39+4*j-3*lift,dy,-24,dy,j===1?'#ffac36':'#ffe476',2.6)
   }
   box(-28,-10,56,23,8,'#8d291d','#041d33',2.5)
   box(-28,-11,56,22,8,gradient(-11,22,'#ff6735','#cf163c'),'#ffdf71',2)
   line(-19,-8.5,17,-8.5,'#ffb17c',1.2)
   label('NEW',0,1.6,15,'#a11a26',true)
   label('NEW',0,.2,15,'#fffef5',true)
   twinkle(28,-7,4+3*lift,'#ffdf71')
   twinkle(28,-7,2+2*lift,white)
   c.restore()
 }
 function drawUnlock(){
   if(unlockAt==null){
     clear();unlockAt=s.clock
     if(s.sound)env.sound?.('pickup')
   }
   buttons=[]
   const t=s.clock-unlockAt,u=clamp(t/.32,0,1),h=488
   const z=Math.min(1,(H-top-bottom)/(h+58)),cx=195,cy=top+(H-top-bottom-h*z)/2+10*z
   c.save();c.setTransform(ratio,0,0,ratio,margin,0);c.globalAlpha=1
   box(0,0,W,H,0,'rgba(0,13,30,.81)')
   c.translate(cx,cy+z*(26*(1-u)**3-4*Math.sin(Math.PI*u)));c.scale(z,z);c.translate(-cx,0)
   c.globalAlpha=Math.min(1,u*2)
   skin.frame(18,0,354,h,25)
   for(const d of [-1,1]){
     for(let j=0;j<3;j++)line(cx+26*d,3+7*j,cx+(64-10*j)*d,-3+9*j,'#ffdb70',4)
     twinkle(cx+d*82,10,6+1.8*Math.sin(t*4),gold)
   }
   ring(cx,4,32,'#062438','#ffdf78',3)
   ring(cx,4,27,'#14506a','#42869a',1)
   equipment('last',cx,4,51)
   label('第一章  ·  首通奖励',cx,55,14,mint,true)
   label('解锁 3 把新武器',cx,84,25,'#ffe19c',true)
   const rows=[
     ['scatter','近身齐射，贴得越近越疼'],
     ['charged','停火自动蓄力，蓄满再打更强'],
     ['disc','去回各打一次，横移可改变回程']
   ]
   rows.forEach(([key,tip],i)=>{
     const id=i+4,k=s.colors[id],v=114+78*i,f=clamp((t-.055*i)/.26,0,1)
     c.save();c.globalAlpha=f;c.translate(15*(1-f)**2,v)
     box(40,3,310,69,14,'#05172c')
     box(40,0,310,69,14,gradient(0,69,'#14435a','#0a2c42'),'#387088',1.1)
     ring(82,34.5,29,'#041d33',k,1.5)
     ring(82,34.5,24,k+'20',k+'55',1)
     equipment(key,82,34,54)
     twinkle(104,15,4+1.4*Math.sin(t*4+i),white)
     label(s.weapons[id],125,23,17,k,true,'left')
     label(tip,125,47,13.1,'#dcf2f6',false,'left')
     newStamp(297,21,t-.17-i*.19)
     c.restore()
   })
   label('主页 › 选择关卡 › 武器配装',cx,364,13.5,pale,true)
   skin.key(46,385,298,51,'gold')
   label('立即配装   ›',cx,411,19,navy,true)
   label(lobby.active()?'稍后再说':'先看通关结算',cx,462,14,'#c7e7ee',true)
   c.restore()
   if(t>=.4){
     register('equipNew',cx-149*z,cy+385*z,298*z,52*z)
     register('readUnlock',cx-120*z,cy+442*z,240*z,42*z)
   }
 }
 function drawScene(){
   if(!previewFinale&&!range&&!starting&&!routeChoice&&!lobby.active()&&s.mode==='ready'&&featureDock!==s.dock){
     featureDock=s.dock;feature=features.pending(s);featureAge=0
     if(feature){clear();s.click()}
   }
   if(feature&&(s.dock!==featureDock||lobby.active()||s.mode!=='ready'))feature=null
   drawGame()
   if(feature){
     c.setTransform(ratio,0,0,ratio,margin,0);c.globalAlpha=1
     buttons=[]
     box(0,0,W,H,0,'rgba(0,12,32,.79)')
     features.draw(c,tools,feature,top+(H-top-bottom)/2,featureAge,s.level)
     return
   }
   if(unlockReady())drawUnlock()
   else{
     unlockAt=null
     if(routeChoice)drawChoice()
   }
 }
 function draw(){
   if(!margin)return drawScene()
   // 频繁缩放窗口也不能让关卡背景越过可点击的游戏区域。
   c.save()
   c.setTransform(1,0,0,1,0,0)
   c.fillStyle='#041c2a'
   c.fillRect(0,0,canvas.width,canvas.height)
   c.beginPath();c.rect(margin,0,W*ratio,canvas.height);c.clip()
   drawScene()
   c.restore()
 }
 // 关卡预览也使用同一副吊链，保留独立试玩原有的收集进度和邮戳。
 function previewRoutes(y){
   board(y,4,s.route.chapter.name,chapterLabels[chapterOf(s.level)])
   s.routes.forEach((r,i)=>{
     if(r.chapter.id!==s.route.chapter.id)return
     const open=i<=s.unlocked
     if(r.chapter.id===3){
       const v=y+72+49*(r.number-1)
       box(32,v,326,45,11,open?'#10465b':'#092438',open?'#5d9da8':'#204559')
       label('3-'+r.number,58,v+23,14,open?mint:pale,true)
       label(r.name,87,v+23,14,open?white:pale,true,'left')
       if(open&&s.bests[i])label('最佳 '+s.bests[i].toFixed(1)+' 秒',211,v+23,12,pale,true)
       label(open?s.progress(i,false).score+'%   ›':'未解锁',333,v+23,14,open?gold:pale,true,'right')
       if(open)register('stage'+i,32,v,326,45)
       return
     }
     const t=y+78+78*(r.number-1)
     box(32,t,326,68,14,open?'#10465b':'#092438',open?'#5d9da8':'#204559')
     label(r.chapter.id+'-'+r.number,60,t+34,15,open?mint:'#7492a3',true)
     label(r.name,91,t+22,15,open?white:pale,true,'left')
     const best=s.bests[i]&&(r.parAtBoss?'全程最佳 ':'最佳 ')+s.bests[i].toFixed(1)+' 秒'
     label(!open?'通关 '+s.routes[i-1].chapter.id+'-'+s.routes[i-1].number+' 后解锁':best||'暂无记录',91,t+46,12,pale,false,'left')
     if(open){
       const q=s.progress(i,false)
       label(q.score+'%',291,t+22,16,q.score===100?gold:mint,true)
       label('收集 '+q.found+'/'+q.total,291,t+46,12,pale,true)
       register('stage'+i,32,t,326,68)
       line(335,t+28,341,t+34,mint,2);line(335,t+40,341,t+34,mint,2)
     }
   })
   plateButton('back',32,y+481,326,45,'返回')
 }
 // 只在进出整块面板时移动。链环、吊耳、内容和命中区共用 boardY。
 let boardKey='',boardY=0,boardShade=0,droppedAt=0,lifting=null
 const offscreen=-556
 function lift(done,depart=false){
   if(!boardKey){done();return}
   if(lifting)return
   clear();buttons=[]
   lifting={at:s.clock,y:boardY,shade:boardShade,done,depart}
 }
 function placeBoard(){
   const key=cabinetOpen?'cabinet':book>=0?'library':menu?'previewRoutes':lobby.boardPage()
   if(key!==boardKey){
     boardKey=key;droppedAt=s.clock;lifting=null;pending={}
   }
   if(!key)return
   if(lifting){
     const u=clamp((s.clock-lifting.at)/.30,0,1)
     if(u>=1){
       const {done}=lifting
       lifting=null;boardKey='';done()
       return
     }
     // 先绷紧，再把整块吊牌提离画面。进入关卡前不重新露出首页。
     const pull=Math.max(0,(u-.1)/.9)
     boardY=lifting.y+4*Math.sin(u*Math.PI)+(offscreen-lifting.y)*pull*pull*(2.4-1.4*pull)
     boardShade=lifting.shade*(lifting.depart?1:1-u*u*(3-2*u))
     return
   }
   const rest=top+(H-top-bottom-544)/2,t=s.clock-droppedAt
   const u=clamp(t/.32,0,1),bounce=clamp((t-.32)/.18,0,1)
   const slack=clamp(H-bottom-rest-551,0,16)
   boardY=offscreen+(rest-offscreen)*u*u*(2.25-1.25*u)+slack*u*u*Math.cos(bounce*2*Math.PI)*(1-bounce)**2
   boardShade=clamp(t/.25,0,1)
 }
 function drawField(scanEnemies=false){
   c.fillStyle=navy;c.fillRect(0,0,W,H);arena(scanEnemies)
 }
 function drawBoard(){
   if(lobby.active()&&!lobby.fromGame())lobby.backdrop(H,top,bottom,boardShade)
   else{
     drawField();if(s.mode!=='lost')hud()
     if(boardShade<1&&!readingLamp){
       c.save();c.globalAlpha=1-boardShade;overlay();c.restore()
     }
     c.fillStyle='rgba(2,18,32,'+.75*boardShade+')';c.fillRect(0,0,W,H)
   }
   // 底层首页或暂停菜单在过渡期间可见，但不能误触。
   buttons=[]
   if(cabinetOpen)cabinet.draw(boardY)
   else if(book>=0)catalog(boardY)
   else if(menu)previewRoutes(boardY)
   else lobby.drawBoard(boardY)
   if(lifting||s.clock-droppedAt<.36)buttons=[]
 }
 function teaEnding(t){
   const span=teaStory.span
   teaFilm(true,H,top,bottom,Math.floor(t/span),t%span,{label,register,box,gradient})
 }
 let activeCall
 function drawGame(){
   if(s.rogue)s.rogue.buttons=[]
   // 过场即使跳过整个场景绘制，也要及时撤掉未读的初遇提示。
   const scanEnemies=!range&&enemyFile.beginFrame()
   // 战斗中按住的鼠标和方向键不能在电台收线后继续触发。
   if(activeCall!==s.dock.call){activeCall=s.dock.call;clear()}
   placeBoard()
   const custom=desktop&&!phone?null:controls.layout()
   pads=custom&&custom.points
   row=desktop&&!phone?H-bottom-111:custom?custom.row:cy-R-74
   playBottom=range?(range.clean()?H-bottom:row-50):row-(s.rogue?40:10)
   c.setTransform(ratio,0,0,ratio,margin,0);c.lineCap='round';c.lineJoin='round';c.globalAlpha=1;buttons=[]
   if(starting){
     c.fillStyle=gradient(0,H,'#092f40','#041928');c.fillRect(0,0,W,H)
     brand.title(H/2-45,220)
     label(s.rescue.busy()?'正在核对群卡片…':'正在读取个人档案…',195,H/2+45,15,mint,true)
     return
   }
   if(controls.active()){controls.draw();return}
   if(previewFinale){
     if(!previewTea)brand.loadFinale()
     if(previewWait){
       c.fillStyle='#000';c.fillRect(0,0,W,H)
       const cy=top+(H-top-bottom)*.47
       box(85,cy-26,220,52,26,'#0c3546','#75e9da',1.5)
       c.fillStyle=mint;c.beginPath();c.moveTo(120,cy-9);c.lineTo(134,cy);c.lineTo(120,cy+9);c.fill()
       label(previewTea?'点击播放街坊茶会':'点击播放回港片段',211,cy,17,white,true)
       register('playFinale',0,0,W,H)
     }else if(previewTea)teaEnding(previewTime)
     else brand.finale(H,top,bottom,previewTime,true)
     return
   }
   if(!settings.active()&&!share.active()){
     if(boardKey){drawBoard();return}
     if(lobby.active()){lobby.draw(H,top,bottom);return}
   }
   if(panel()){
     lobby.backdrop(H,top,bottom,1)
     const y=top+(H-top-bottom-490)/2
     if(share.active())share.draw(y)
     else settings.draw(y)
     return
   }
   // 跨章结束即释放两张地区图和剖面图，不让战斗常驻三张全尺寸解码图。
   if(s.mode!=='transit')atlas.release()
   if(!session&&(s.level===5||s.level===10)&&s.mode==='ready'&&s.dock.photoIntro>=0)coast.ready(s.level)
   if(cinema.draw(H,top,bottom))return
   if(s.mode==='intro'){brand.intro(H,top,bottom);return}
   if(s.mode==='ready'&&s.dock.photoIntro>=0&&s.awaitingRadio()){
     if(s.level===10)teaFilm(false,H,top,bottom,s.dock.photoIntro,s.dock.introAge,{label,register,box,gradient})
     else drawCommission(c,H,top,bottom,{label,register,box},s.dock,brand.storyArt())
     return
   }
   if(s.route.finale&&!cinema.canEnd())brand.loadFinale()
   if(s.mode!=='transit'||!crossesSea(s.level))drawField(scanEnemies)
   if(range){
     buttons=[]
     if(!range.clean())weaponHud()
     if(range.blocked())buttons=[]
     range.draw(H,top,bottom,row)
     return
   }
   if(s.mode==='lost'){
     buttons=[]
     if(!showingDefeat())overlay()
     return
   }
   if(s.mode==='transit'){
     if(s.level===5)brand.storyArt()
     transit(s,W,H,top,bottom,atlas)
     register('transit',0,0,W,H)
     if(s.level>=5||s.level===3){
       box(132,H-bottom-66,126,32,16,'rgba(2,22,38,.76)','#528394')
       label('轻触跳过  ›',195,H-bottom-49,13,pale,true)
     }
     return
   }
   hud()
   if(s.rogue?.cards&&s.mode==='rogue'){
     buttons=[]
     rogueView.modal(H,top,bottom,desktop&&!phone)
     return
   }
   if(s.awaitingRadio()){
     buttons=s.mode==='win'?[]:buttons.filter(b=>b.id==='pause')
     if(s.dock.call||s.dock.arrival<1){c.fillStyle='rgba(1,19,31,.38)';c.fillRect(0,row-8,W,H-row+8)}
     if(s.dock.arrival===1)radio()
     return
   }
   if(s.mode==='play'&&s.dock.autoRadio&&s.dock.arrival===1){
     if(!s.noticeTime&&!s.findLeft)radio()
     return
   }
   if(scanEnemies)enemyFile.firstSight(top)
   if(s.mode==='win'&&s.clock-s.screenStart<s.resultDelay){
     buttons=[]
     const t=s.clock-s.screenStart-s.dock.finaleAt
     if(t>=0){
       if(s.level===9)picture.slide(c,H,top,bottom,{label,register,box,shot5:cinema.shot5},Math.floor(t/photoStory.span),t%photoStory.span,s.clock)
       else if(s.level===17)teaEnding(t)
       else brand.finale(H,top,bottom,t)
       return
     }
     box(57,row-59,276,44,15,navy,mint,1.5)
     const msg=s.route.finale?'正在装入灯芯…':s.level===2?(s.dock.depart>0?'潜艇启航   ·   '+pilot.stationStatus():s.dock.close>0?'密封舱门   ·   满氧 100%':'正在登艇'):'已入舱   ·   满氧 100%   ·   '+pilot.stationStatus()
     label(msg,195,row-36,15,mint,true)
   }else if(!['ready','play'].includes(s.mode)&&!unlockReady())overlay()
 }
 // 键鼠瞄准使用实际屏幕上的潜水员位置，兼容水道跟随镜头与首领战的缩放。
 function aimAtMouse(){
   if(!mouse||s.right||space||s.awaitingRadio()||!['ready','play'].includes(s.mode))return
   const x=mouse.x-playerX,y=mouse.y-playerY
   if(Math.hypot(x,y)>2)s.aim(x,y,mouse.held?41:14)
 }
 function point(op,id,X,Y,button){
   if(feature)return false
   if(range&&(range.blocked()||range.clean()))return false
   if(starting||controls.active()||panel())return false
   if(frozen)return
   if(cinema.ready()||s.awaitingRadio())return button===2
   const x=X/scale,y=Y/scale,playing=s.mode==='play'||s.mode==='ready'
   if(held?.mouse?.id===id){
     if(op==='up'&&button!==2)held.mouse=null
     else if(op==='motion'){held.mouse.x=x;held.mouse.y=y}
   }
   if(op==='up'){
     if(mouse&&mouse.id===id&&mouse.held&&button!==2){mouse.held=false;s.off()}
     return false
   }
   if(op==='leave'){if(mouse&&!mouse.held){mouse=null;if(!space&&!s.right)s.off()}return true}
   if(!playing||s.left||s.right||pending[id]||upgradeButton(x,y))return false
   if(op==='down'&&button===2){
     dashToward(x,y);return true
   }
   if(!(mouse&&mouse.held)&&(y>=row||buttons.some(b=>inside(b,x,y)))){
     if(mouse){mouse=null;if(!space)s.off()}
     return false
   }
   if(op==='down'&&button!==0)return false
   mouse={x,y,id,held:op==='down'||!!(mouse&&mouse.held)}
   aimAtMouse()
   return true
 }
 function inspect(){
   const nav=s.nav(),b=s.boss
   return {level:s.level,name:s.route.name,feature:feature?.title,mode:lobby.page()||s.mode,film:cinema.ready()?cinema.clip:null,filmTime:cinema.time,challenge:s.challenge,x:s.p.x,y:s.p.y,angle:s.p.angle,air:s.air,ammo:s.ammo.slice(),reload:s.reload,stowedReload:s.stowedReload.slice(),buffs:{...s.buffs},
     chamber:range?.status(),loss:s.mode==='lost'?(s.lure?.stage==='caught'?'被万响吞下':s.fatalHit?.title||'氧气耗尽'):null,
     rogue:s.rogue&&{level:s.rogue.level,cap:s.rogue.cap,kind:s.rogue.cards?.kind,free:s.rogue.free,stars:s.guns.map(id=>s.rogue.guns[id].stars),
       seed:s.rogue.seed,isTrial:s.rogue.isTrial,saveFailed:!!s.rogue.saveFailed},
     weapon:s.weapon,guns:s.guns.slice(),charge:s.charge,fired:s.fired,elapsed:s.elapsed,clock:s.clock,frozen,boss:!!(b&&b.active),
     lure:s.lure?.stage,dash:s.p.dash,shield:s.p.shield,boost:s.p.boost,nets:s.nets,preview:s.previewBoss,gatePreview:s.gatePreview,dockPreview:s.dockPreview,phase:b&&b.phase,d:nav.d,remaining:nav.remain,phone,lesson:s.lesson}
 }
 function continueRun(){
   if(range)return
   clear();book=-1;menu=false;survey='';last=acc=0
   s.resume()
 }
 function retry(){
   if(range){range.act('rangeReset');return}
   if(env.rogueStart){clear();act('reset');draw();return}
   if(!env.lobby)return jump(s.level,s.previewBoss,s.gatePreview,s.dockPreview)
   if(!s.account.user||starting||panel()||controls.active()||s.adBusy||s.rescue.phase||s.rescue.busy())return
   frozen=false;survey='';menu=false;book=-1;readingLamp=false;last=acc=0
   act('reset');draw()
 }
 function jump(n,trial=false,gatePreview=false,dockPreview=false){
   if(range)return
   if(env.lobby){
     // 电脑版审关必须切换到独立试玩分区，不能在登录存档中跳关。
     env.review?.(n,trial,gatePreview,dockPreview);return
   }
   if(starting||s.adBusy||s.account.busy||s.rescue.busy()||n<0||n>=s.routes.length)return
   controls.cancel();share.close();settings.close();cabinetOpen=previewFinale=false
   clear();frozen=false;survey='';menu=false;book=-1;readingLamp=false;last=acc=0
   if(trialHome&&lobby.active()){parked=false;lobby.open('')}
   env.bossPreview=trial?n+1:0;env.gatePreview=gatePreview
   env.lurePreview=0;env.dockPreview=dockPreview
   // 通关后用侧栏或快捷键接着走，也要携带刚结算的强化。任意跳关才重新补选。
   if(env.stagePreview&&!trial&&!gatePreview&&!dockPreview&&s.mode==='win'&&s.rogue&&n===s.level+1)s.next()
   else s.reset(n)
   draw()
 }
 function freeze(value){
   if(s.adBusy)return
   frozen=value;last=acc=0
   if(!value)clear()
   if(frozen){cinema.pause();env.music?.(false)}
   else s.refreshMusic()
 }
 function step(){
   if(feature)return
   if(!frozen)freeze(true)
   if(!frozen)return
   if(!lobby.active()&&!range?.blocked()){range?.tick(false);s.tick(1/60)}draw()
 }
 let last=0,acc=0
 function frame(now){
   if(frozen)return
   checkFrameTime(last?now-last:0)
   if(feature){
     if(last)featureAge+=clamp((now-last)/1000,0,.1)
     last=now;acc=0;draw();return
   }
   if(last&&now-last>1600&&s.mode==='play')pause()
   acc+=last?clamp((now-last)/1000,0,.15)*(range?range.speed():1):0;last=now
   const dt=1/60
   while(acc>=dt){
     if(starting||lobby.active())s.clock+=dt
     else if(previewFinale){
       // 独立预览只走回港时间线，避免与关卡开场通话同时出声。
       if(env.previewAudioReady?.())previewWait=false
       if(!previewWait){
         const prev=previewTime
         if(previewTea){
           previewTime=(prev+dt)%(teaStory.span*teaStory.ending.length)
           if(s.sound&&env.sound)teaStory.playEnding(previewTime,dt,env.sound)
         }else{
           previewTime=(prev+dt)%s.route.finale.duration
           s.pierSound(previewTime<prev?0:prev,previewTime)
         }
       }
     }else{
       if(desktop&&!range?.automatic())aimAtMouse()
       range?.tick(!!s.right||!!mouse?.held)
       const modeBefore=s.mode,left=s.left,right=s.right,aimLock=s.aimLock
       s.tick(dt)
       if(s.mode==='lost'&&modeBefore!=='lost'){clear();buttons=[]}
       if(s.mode==='rogue'&&modeBefore!=='rogue'){
         const keep=modeBefore==='play'&&!s.rogue.free?{left,right,aimLock,keys,mouse:mouse?.held?mouse:null}:null
         clear();held=keep
       }
       if(!range&&s.sound&&env.sound&&s.mode==='play'&&s.boss?.active)battle.speak(s,dt,env.sound)
     }
     acc-=dt
   }
   draw()
 }
 async function enter(options={},cold=false){
   if(env.lobby&&!s.account.user){if(options.query?.rescue||options.query?.relic)launchOptions=options;return}
   const query=options.query||{}
   if(query.rescue){
     if(await s.rescue.enter(options,cold)){lobby.open('');clear();last=acc=0}
     return
   }
   if(query.relic&&!s.adBusy&&!controls.active()&&!s.rescue.phase&&share.show(query.relic)){
     if(s.mode==='play')pause()
     clear()
   }
 }
 async function start(options){
   starting=!!(s.account.enabled&&s.account.get('auto'))
   try{
     if(env.lobby){
       launchOptions=options
       if(!await lobby.start())return
       launchOptions=null
     }else if(!env.previewRun&&!env.rogueStart)await s.account.start()
     await enter(options,true)
     if(env.rangeSample)enterChamber(env.rangeSample(s))
   }
   finally{starting=false;last=acc=0}
 }
 if(!env.lobby&&s.level===0&&env.image&&!env.tutorial)cinema.prepare()
 function routed(api){
   if(range)return api
   for(const key of Object.keys(api)){
     if(['resize','start','setPhone'].includes(key))continue
     const raw=api[key]
     api[key]=(...args)=>child?child[key]?.(...args):raw(...args)
   }
   return api
 }
 function setPhone(v){phone=v;s.keyboard=!v;child?.setPhone?.(v)}
 if(desktop&&env.wx)return routed({point,resize,frame,down,motion,up,wheel,key,pause,clear,start,enter})
 if(desktop)return routed({point,inspect,continueRun,jump,retry,freeze,step,setPhone,resize,frame,down,motion,up,wheel,key,pause,clear,start,enter})
 return routed({resize,frame,down,motion,up,wheel,key,pause,clear,start,enter,...(env.rogueStart&&!env.wx?{inspect,continueRun}:{})})
}
module.exports=createPort
