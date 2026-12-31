'use strict'
const secrets=require('./secrets')
const fauna=require('./shore-life')
const shrimpRoom=require('./shrimp-room')
const {createRogue}=require('./rogue')
const photoStory=require('./photo-story')
const teaStory=require('./tea-story')
const armed=require('./armed')
const deepBattle=require('./deep-battle')
const teaBattle=require('./tea-battle')
const heavyFoes=require('./heavy-foes')
const lure=require('./lure')
const {createImpact,shotDamage,swimSpeed}=require('./impact')
const arsenal=require('./arsenal')
const {weapons:wp,enemies:foes,plugins}=require('./studio-stats')
const oxygen=require('./oxygen')
const placePowder=require('./powder')
const {createExplosives}=require('./explosives')
const {profile,bestKey}=require('./profile')
const {version}=require('./product')
const workshop=require('./workshop')
const createEncounter=require('./boss')
const createDocking=require('./docking')
const voice=require('./voice')
const createRescue=require('./rescue')
const createExploration=require('./exploration')
const {sonic,blastDamage}=require('./sonic')
const {cutView}=require('./channels')
const {level:crabLevel}=require('./crab')
const {albums,loadAlbum,placeRelics,refreshSupplies,progress,crabMailBit,bossDrops}=require('./collection')
const {enemyThresholds}=require('./archive')
const {routes,layout,units,inside,base}=require('./voyage')
// 子弹擦过背包和脚蹼不算受伤，贴身碰撞和地形继续用角色外轮廓。
const bulletRadius=9
// 与章节提示同样按账号合并。中途退出只记出发，播完或主动跳过才记已读。
const openingBit=4
// 无敌从按下的那一帧开始，位移结束后保留短暂保护，避开弹幕边缘。
const fanStop=6,fanHintBit=64,chestHintBit=128 // 老存档的 4 只代表见过旧水流短提示。
const dashRules={cost:3,duration:.22,grace:.12,cooldown:3,speed:500}
function createDive(env){
  const W=390,endY=112,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hypot=Math.hypot
  const {weapons,colors,sounds}=arsenal
  const boost=key=>s.buffs[key]?arsenal.buffs[key].factor:1
  const extraTips=['靠近再开火，'+(wp[4].pellets===9?'九':wp[4].pellets)+'弹齐发','停火蓄力，满蓄 '+wp[5].chargeTime+' 秒','横移引导环刃回击']
  const keyTips=['按 R 换弹，打空自动装填','按住左键连射，每秒 '+wp[1].rate+' 发','按住左键连射，贯穿重甲','按住左键连射，爆心伤害最高',...extraTips]
  const tips=['点换弹补满，打空自动装填','推住连射，每秒 '+wp[1].rate+' 发','推住连射，贯穿重甲和多个目标','推住连射，爆心伤害最高',...extraTips]
  const account=profile(env),{save,load}=account
  const localDash={...dashRules,get cost(){return dashRules.cost/s.gear.tank}}
  const s={W,endY,fanStop,bulletRadius,account,readLayout:account.readLayout,saveLayout:account.saveLayout,bossRecords:account.records(),dashRules:localDash,keyboard:!!env.desktop,numbers:env.read('port-numbers')!=='off',sonic,weapons,colors,tips,routes,units,clock:0,sound:env.read('port-sound')!=='off',
    music:load('music')!=='off',guide:load('guide')!=='off',guideCheck:true,optedOut:load("skip")==="yes",
    taught:+load('taught')||0,intros:+load('intros')||0,album:loadAlbum(load),
    hints:+load('hints')||0,arsenalNotice:false,
    unlocked:clamp(Math.floor(+load('open')||0),0,routes.length-1),
    bests:routes.map((_,i)=>+load(bestKey(i))||0),stamps:routes.map((_,i)=>+load('stamps'+i)||0)}
  env.audioPreferences?.(s.sound,s.music)
  const sound=k=>{if(s.sound&&env.sound)env.sound(k)}
  // 登录页也会读出上次的关卡，此时不应提前播放开场音乐。null 表示尚在登录。
  let inHarbor=env.lobby?null:false
  function music(){
    if(s.cinema?.playing)return
    const deep=s.level>=5,ready=s.mode==='ready'
    // 暂停仍选中原曲，恢复时从原位置续播。万响的诱灯还不算正式开战。
    const opening=deep&&s.dock.photoIntro>=0&&(ready||s.mode==='pause'&&s.before==='ready')
    const fight=s.boss?.active&&s.boss.state!=='ambush'
    let track=deep?'trench':'tide'
    if(inHarbor)track='harbor'
    else if(opening)track='memory'
    else if(fight)track=deep?'predator':'battle'
    const voyage=s.mode==='play'||deep&&ready&&awaitingRadio()
    env.music?.(s.music&&(inHarbor===true||inHarbor===false&&voyage),track)
  }
  function harborMusic(active){
    if(active===inHarbor)return
    inHarbor=active
    music()
  }
  const notice=(msg,sec=1.6,action='')=>{s.notice=msg;s.noticeTime=sec;s.noticeAction=action}
  const effect=(type,x,y,color,life,size,more={})=>s.effects.push({type,x,y,color,life,max:life,size,...more})
  function syncGuide(){
    s.enemyCounts=account.enemyCounts()
    s.enemyUnlockedAt=account.enemyTimes()
    const pending=s.relicUnlockedAt?.[s.level]
    s.relicUnlockedAt=account.relicTimes()
    s.bossMet=routes.map((_,i)=>account.metBoss(i))
    for(const i of Object.keys(bossDrops))if(!s.bossRecords[i].kills)s.album[i]&=~bossDrops[i].bit
    s.queenDrop=account.hasQueenDrop()
    if(s.queenDrop&&s.boss)s.boss.lampDrop=null
    s.crabMail=account.hasCrabMail()
    if(s.crabMail){
      s.album[crabLevel]|=crabMailBit
      if(s.boss)s.boss.mailDrop=null
    }
    // 同步途中保留本趟沿途已拿、尚未送达的藏品顺序。
    if(pending&&s.cacheMask)for(const {id,bit} of albums[s.level]){
      if(pending[id]&&(s.cacheMask&bit)&&!(s.album[s.level]&bit))(s.relicUnlockedAt[s.level]??={})[id]=pending[id]
    }
  }
  syncGuide()
  workshop.restoreCredit(s)
  function earnPlugin(i){
    // 独立审关可检查拾取效果，不能向登录档发放奖励。
    if(!workshop.grant(s,i)&&!(env.previewRun&&s.previewRun&&!s.replay&&!s.challenge))return
    s.pluginToast={...workshop.plugins[i],until:s.clock+(i===2?5:2.5)}
    sound('pickup')
  }
  function recordBoss(seconds){
    if(s.chamber)return
    if(s.level===4)earnPlugin(2)
    account.defeated(s.level,seconds)
    s.bossRecords=account.records()
    s.bossMet[s.level]=true
  }
  const rogue=createRogue(s,env,{sound,music,controlsOff})
  if(env.chamber){
    s.chamber=env.chamber
    s.chamber.stats=rogue.stats
  }
  s.recentRoute=rogue.recent
  const impact=createImpact(s,sound,effect)
  const encounter=createEncounter(s,{sound,music,notice,hurt:(n,source)=>hurt(n,source,s.boss.name.split('·').pop()),controlsOff,effect,recordBoss,random:env.random||Math.random})
  const docking=createDocking(s,sound)
  const powder=createExplosives(s,{damage,hurt:(n,source)=>hurt(n,source,null,'被爆炸桶波及'),effect,sound,blocked,visible})
  s.rescue=createRescue(s,env,refill)
  function claimArsenal(){
    if(!arsenal.claim(s))return false
    workshop.clearEarlyPicks(s)
    return true
  }
  account.beforeChange=()=>s.exploration?.flush()
  account.onChange=kind=>{
    s.unlocked=clamp(Math.floor(+load('open')||0),0,routes.length-1)
    s.bests=routes.map((_,i)=>+load(bestKey(i))||0)
    s.stamps=routes.map((_,i)=>+load('stamps'+i)||0)
    s.album=loadAlbum(load);s.bossRecords=account.records();syncGuide()
    workshop.restoreCredit(s)
    s.intros=+load('intros')||0
    // 登录前的占位地图不能代表当前账号。先恢复未读，再按合并后的首通记录补发。
    if(kind!=='sync'){
      s.arsenalNotice=!!(account.user&&+account.get('newArsenal-'+account.user))
      const guide=load('guide')
      s.chosen=!!guide
      s.guide=guide!=='off'&&!s.unlocked
      s.taught=+load('taught')||0
      s.hints=+load('hints')||0
      s.optedOut=load('skip')==='yes'
    }
    if(account.user&&claimArsenal()&&kind==='sync'){
      // 本次同步正在结束，等其释放后再把新获得的资格写回云端。
      const owner=account.user
      account.flush().then(()=>{if(account.user===owner)account.flush()})
    }
    if(kind==='sync')s.exploration?.importSurvey()
    else{
      // 切换账号时旧地图只能写回原账号。退出后重新进入本机游客的补给站。
      s.exploration=null
      if(kind==='logout'||kind==='switch'||s.level>s.unlocked||kind==='auto'&&['ready','intro'].includes(s.mode)){
        if(kind==='logout')s.adBusy=false
        const paused=s.mode==='pause'
        const preview=kind==='auto'&&(env.explicitStage||env.tutorial)
        reset(preview?s.level:clamp(Math.floor(+load('last')||0),0,s.unlocked),!!(preview&&s.replay))
        if(paused)pause(true)
        return
      }
      if(kind==='login'&&!env.lobby)save('last',s.level)
      s.exploration=createExploration(s,load,save)
    }
    s.best=s.bests[s.level]
    refreshSupplies(s,s.boss?.active?s.boss.route.items:s.items)
    const trophy=bossDrops[s.level]
    if(trophy&&(s.album[s.level]&trophy.bit))for(const o of s.items)if(o.key===trophy.key)o.gone=true
  }
  function next(){
    if(s.challenge||s.mode!=='win'||s.level+1>s.unlocked)return
    const level=s.level+1
    reset(level,false,false,createDocking.crossesSea(level)||require('./chapters').hasTransit(level)?'transit':'ready','next')
  }
  function skipTransit(){
    if(s.mode!=='transit')return
    // 跳过海沟时只切断航行声，让靠泊和后续对讲各自在画面到位时播放。
    const {depart,arrive,duration}=createDocking.atlasTravel
    const sailing=createDocking.crossesSea(s.level)&&s.transit>=depart/duration&&s.transit<arrive/duration
    if(sailing||s.level===3&&s.transit>0&&s.transit<1-1e-8)env.stopSound?.('subVoyage')
    s.transit=1;s.mode='ready';s.screenStart=s.clock
    if(s.level>=5)music()
  }
  const lureActions={sound,slide,finish,awaken:encounter.awaken}
  function reset(level=s.level,replay=false,challenge=false,initialMode='ready',origin='select'){
    if(s.adBusy||!Number.isInteger(level)||level<0||level>s.unlocked)return
    const previewRun=!!(env.previewRun||env.explicitStage||env.bossPreview||env.dockPreview||env.tutorial)
    if(challenge&&(replay||previewRun||!workshop.cleared(s,level)))return false
    if(s.secret?.inside)shrimpRoom.switchRoom(s,false)
    const retryFilm=origin==='retry'||origin==='select'&&level===s.level&&(s.mode==='lost'||s.mode==='pause')
    s.cinema?.stop()
    const build=rogue.source(level,origin)
    s.challenge=!!challenge;s.previewRun=previewRun;s.replay=replay;s.reserveUsed=false;s.earned=0
    if(!env.lobby||account.user){
      claimArsenal()
      if(arsenal.enter(s,level,replay))workshop.clearEarlyPicks(s)
    }
    s.gear=workshop.loadout(s,challenge||replay||previewRun)
    s.oldChallenge=challenge?workshop.stats(s)[level]?.bestChallengeMs||0:0
    s.rescue.discard()
    if(s.exploration)s.exploration.flush()
    const route=routes[level],startY=endY+route.length
    Object.assign(s,{gameVersion:version,runId:'',retries:0,dashes:0,criticals:0,damageDealt:0,bossDamage:0,shotCounts:[0,0,0,0],
      retriedBoss:false,breakTime:0,hitSound:0,critSound:0,hitNumbers:[],findLeft:0,findName:'',lesson:'',replay,catchup:level===0&&!replay&&s.guide&&s.taught<11,tipKey:'',tipLeft:0,mode:'ready',level,route,startY,best:s.bests[level],elapsed:0,approachTime:null,approachRevives:0,atBossGate:false,air:100,revives:0,protected:true,adBusy:false,adStatus:'',rewardType:env.reward?env.reward.type:'demo',darts:[],screenStart:s.clock,hits:0,kills:0,bonus:0,arrivalAir:0,
      weapon:0,salvaged:0,buffs:{},stowedReload:[0,0,0,0],stowedSpan:[0,0,0,0],reload:0,reloadSpan:0,cd:[0,0,0,0],nextShot:[],nets:0,bubbles:0,tanks:0,fired:0,
      p:{x:195,y:startY,r:13,angle:-Math.PI/2,face:-Math.PI/2,inv:0,dash:0,boost:0,shield:0,deflect:0},goal:{x:195,y:endY},
      shots:[],effects:[],enemies:[],items:[],walls:[],pumps:[],notice:'',noticeTime:0,noticeAction:'',seen:{},medals:[],record:false,
      lowAlarm:0,lowPulse:0,flash:0,aimLock:false,knock:0,hint:null,lastGun:-1,pickupTime:0,attackDelay:0})
    if(challenge)s.catchup=false
    const plan=workshop.read(s),picks=plan.picks?.[+challenge]
    arsenal.assign(s,replay||s.catchup?[0,1,2,3]:arsenal.loadout(s,level,challenge,picks))
    s.charge=0
    const gunLevels=challenge||replay||previewRun||workshop.cost(plan.levels)>workshop.total(s)
      ?[]:workshop.groups[0].slots.map(slot=>plan.levels[slot])
    rogue.prepare(build,origin,gunLevels)
    layout(s);placeRelics(s);placePowder(s)
    s.relicUnlockedAt=account.relicTimes()
    const randomRoute=s.rogue?.seed&&!s.rogue.trainingPath
    if(randomRoute||s.sea&&(s.rogue||origin==='next'))require('./rogue-map').build(s)
    encounter.setup();lure.setup(s)
    if(!env.studioTemplate){
      require('./shoal').build(s)
      placePowder.finish(s)
    }
    s.sponges=null
    s.secret=env.studioTemplate?null:secrets.setup(s)
    s.fauna=fauna.setup(s)
    // 插件不占藏品位或固定补给位，旧存档和复活快照沿用原有物品顺序。
    const hunt=level===2&&!challenge&&!replay&&(!previewRun||env.previewRun)
    s.pluginToast=null;s.fanFocus=null
    s.gatePlugin=hunt&&!workshop.unlocked(s,0)
    s.pluginPickup=hunt&&!workshop.unlocked(s,1)?(s.sea.designAt||s.sea.at)(s.sea.data.pumps[0]-314):null
    s.home.station=level;s.home.name=route.from
    s.goal.station=level+1;s.goal.name=route.to
    docking.reset()
    if(s.dock.photoIntro===0&&env.waitForNarration?.())s.dock.waitForPlay=true
    // 转场和冷启动复活直接进入相应状态，避免先闪过一次 ready 层的配乐。
    s.mode=initialMode;s.transit=initialMode==='transit'?0:1
    s.previewBoss=!!(s.boss&&env.bossPreview===level+1)
    s.previewPhase=false
    s.gatePreview=!!(s.keyboard&&s.previewBoss&&env.gatePreview)
    s.dockPreview=!!(s.keyboard&&level===2&&env.dockPreview&&!s.previewBoss)
    s.lookX=s.home.ux;s.lookY=s.home.uy
    s.previewLure=!!(previewRun&&env.lurePreview===level+1&&s.lure&&!s.lure.final)
    s.previewClam=!!(previewRun&&level===6&&env.clamPreview?.(s))
    // 定点试打从遭遇前待机，暂停或战败后重试也重新布置同一场战斗。
    s.previewEncounter=!!(previewRun&&env.encounterPreview?.(s))
    if(s.previewLure)lure.preview(s)
    else if(s.dockPreview){
      // 本地审关直接从蟹不让战后的水道开始，仍要亲自游进潜艇。
      s.boss.state='dead';s.boss.hp=0
      s.p.x=s.goal.x;s.p.y=s.goal.y+172;s.p.angle=s.p.face=-Math.PI/2
      s.lookX=0;s.lookY=-1;s.protected=false
    }else if(s.gatePreview){
      // 电脑审关从瓶前起步，便于验证正常入场和补氧，使用临时进度。
      s.p.x=s.boss.cx;s.p.y=s.boss.cy-s.boss.dir*334;s.lookX=0;s.lookY=s.boss.dir
      s.p.angle=s.p.face=s.boss.dir*Math.PI/2
      s.air=60;s.protected=false;s.weapon=1
    }else if(s.previewBoss){
      encounter.enter(true)
      s.previewPhase=!!env.phasePreview?.(s,encounter.awaken)
      if(!s.previewPhase)lure.approach(s,()=>{})
    }
    s.exploration=createExploration(s,load,save);controlsOff();music()
    if(!challenge&&!level&&(!s.chosen&&!load('guide')&&!s.unlocked&&!replay||env.tutorial&&replay&&!s.chosen)){s.mode='intro';s.guideCheck=true}
    else if(!challenge&&!level&&(replay||s.guide&&(!s.taught||origin==='continue'&&s.taught===1)))lesson('move')
    if(!replay&&!challenge)save('last',s.level)
    // 登录时的占位地图不预播。手动重开 1-1 仍可重看，继续原航程不重复播放。
    if(!level&&!replay&&!challenge&&env.lobby&&origin==='continue'&&(+load('featureBits')&openingBit)){
      s.dock.openingDone=true
      if(s.mode==='ready')begin()
    }else if(origin!=='afterIntro'&&!(env.lobby&&!level&&origin==='select'))s.cinema?.prepare(retryFilm)
    return true
  }
  function canRetryBoss(){
    return !s.challenge&&s.mode==='lost'&&!!s.boss?.active&&!s.adBusy&&!s.rescue.phase
  }
  function retryBoss(){
    if(!canRetryBoss())return false
    if(s.previewPhase)return reset(s.level)
    s.retries++
    s.rescue.discard()
    // 首领战把外部航道冻结在 route 中。取回原物件，保留探索、已捡藏品和本次实际用时。
    const world=s.boss.route
    s.items=world.items;s.enemies=world.enemies
    encounter.setup();lure.setup(s)
    const b=s.boss,angle=b.dir*Math.PI/2
    s.p={x:b.cx,y:b.cy-b.dir*235,r:s.p.r,angle,face:angle,inv:0,boost:0,dash:0,shield:0,deflect:0}
    Object.assign(s,{mode:'ready',retriedBoss:true,breakTime:0,hitNumbers:[],atBossGate:true,screenStart:s.clock,air:100,lowAlarm:0,lowPulse:0,protected:false,fatalHit:null,resultDelay:0,
      lookX:0,lookY:b.dir,knock:0,flash:0,noticeTime:0,findLeft:0,tipLeft:0,adStatus:'',
      ammo:s.capacity.slice(),weapon:1,charge:0,shots:[],effects:[],darts:[],attackDelay:0,reload:0,reloadSpan:0,stowedReload:[0,0,0,0],stowedSpan:[0,0,0,0],buffs:{},pickupTime:0,lastGun:-1})
    s.cd.fill(0);rogue.retryGate()
    controlsOff();music();sound('oxygen')
    return true
  }
  function finishOpening(seen=true){
    s.dock.openingDone=true
    if(seen&&env.lobby&&account.user&&!s.previewRun&&!s.replay&&!s.challenge&&!(+load('featureBits')&openingBit)){
      save('featureBits',(+load('featureBits')||0)|openingBit)
      account.flush()
    }
    // 第一次先停在教学选择。重温片头后直接出航。
    if(s.mode==='ready')begin()
  }
  function optIn(yes){
    if(s.mode!=='intro')return
    const afterOpening=s.dock.openingDone||env.lobby&&!env.image&&!s.replay&&!env.tutorial
    s.mode='ready';s.chosen=true;sound('click')
    s.optedOut=!yes
    if(!s.replay){save('skip',yes?'no':'yes');s.guide=yes;s.catchup=yes;save('guide',yes?'on':'off')}
    if(yes)lesson('move')
    else{
      s.catchup=false
      // 初次出发选择跳过教学，尚未开航，直接使用第一关的随机航道。
      if(!s.replay&&s.rogue?.trainingPath)reset(0,false,false,'ready',afterOpening?'afterIntro':'fresh')
    }
    if(afterOpening)begin()
  }
  function understood(){
    if(s.mode!=='fan')return
    if(s.pluginToast?.until>s.fanFocus.start)s.pluginToast.until+=s.clock-s.fanFocus.start
    s.fanFocus.until=s.clock+5
    controlsOff();s.mode='play';music();sound('click')
  }
  function off(){
    if(s.secret)secrets.release(s,sound)
    s.shooting=false;s.aiming=false;s.aimLock=false
  }
  function controlsOff(){
    if(s.secret)secrets.release(s,sound,true)
    s.mx=s.my=0;off();s.left=s.right=null;s.dock.queuedDash=s.dock.queuedShot=false
  }
  // 这里仅判断需要接收翻页输入的电台。移动出发后，剩余对话在正常航行中播完。
  function awaitingRadio(){
    if(s.dock.call)return (s.mode==='play'||s.mode==='win')&&s.dock.call.age>=0
    return s.mode==='ready'&&!s.atBossGate&&!s.previewBoss&&!s.dockPreview&&!s.previewLure&&!s.previewClam&&!s.previewEncounter
  }
  function advanceScene(skip=false){
    const d=s.dock,rows=s.level===10?teaStory.shots:photoStory.intro
    if(d.waitForPlay&&!skip){d.waitForPlay=false;d.playFromStart=true;return}
    const previous=rows[d.photoIntro]
    for(const [,id] of previous.cues||[])env.stopSound?.(id)
    for(const beat of (s.level===10?teaStory.phrase(teaStory.intro[d.photoIntro]):voice.intro(previous)).beats){
      if(beat.at<=d.introAge&&d.introAge-beat.at<.2)env.stopSound?.(beat.key)
    }
    d.photoIntro=skip||d.photoIntro+1>=rows.length?-1:d.photoIntro+1
    d.introAge=0
    if(d.photoIntro<0){music();sound('click');return}
    for(const [at,id] of rows[d.photoIntro].cues||[])if(at===0)sound(id)
  }
  function advanceRadio(skip=false){
    if(s.cinema?.ready())return s.cinema.act(skip?'filmSkip':'filmNext')
    if(!awaitingRadio()||s.dock.arrival<1)return
    if(s.dock.photoIntro>=0)return advanceScene(skip)
    if(s.dock.call){docking.advanceCall();sound('click');return}
    if(s.dock.reply){begin();return}
    s.dock.reply=true;s.dock.radio=0;sound('click')
  }
  function begin(){if(s.mode==='ready'){
    if(!s.runId)s.runId=account.runId()
    s.mode='play';s.noticeTime=0;sound(s.boss?.state==='ambush'?'baitGlow':s.boss?.active?'bossCall':'start');music()
  }}
  function pause(quiet=false){
    s.cinema?.pause()
    if(s.exploration)s.exploration.flush()
    account.flush()
    if(s.mode==='play'||s.mode==='ready'){s.before=s.mode;s.mode='pause';controlsOff();music();if(!quiet)sound('click')}
  }
  function resume(){if(s.mode==='pause'){s.mode=s.before;controlsOff();sound('click');music()}}
  function toggle(k){
    if(k==='numbers'){s.numbers=!s.numbers;env.write('port-numbers',s.numbers?'on':'off');s.hitNumbers.length=0}
    if(k==='sound'){s.sound=!s.sound;env.write('port-sound',s.sound?'on':'off')}
    if(k==='music'){s.music=!s.music;save(k,s.music?'on':'off')}
    if(k==='music'||k==='sound')env.audioPreferences?.(s.sound,s.music)
    if(k==='music')music()
    sound('click')
  }
  function skip(){
    if(!s.lesson&&!s.catchup)return
    if(!s.replay){s.optedOut=true;save('skip','yes')}
    s.catchup=false;s.lesson='';s.guide=false
    if(!s.replay)save('guide','off')
    controlsOff();sound('click')
  }
  function training(){s.click();s.chosen=true;reset(0,true)}
  function lesson(step){
    s.lesson=step
    const n=lessonHint().step
    if(!s.replay&&s.taught<n){s.taught=n;save('taught',n)}
    if(!s.replay&&n===6&&step==='dash'){s.hints|=1;save('hints',s.hints)}
    if(!s.replay&&step==='equip'){s.hints|=chestHintBit;save('hints',s.hints)}
    if(!s.replay&&n===11){s.hints|=2;save('hints',s.hints)}
    s.noticeTime=0;s.notice=''
    if(['aim','reload','equip','dash'].includes(step)){off();sound('click')}
    if(step==='aim')s.p.angle=s.p.face=-Math.PI/2
  }
  function reloadDuration(){
    // 本轮开始装填后固定时长，途中升星不改变已经显示的装填进度。
    if(s.reload&&s.reloadSpan)return s.reloadSpan
    return wp[s.guns[s.weapon]].reload*s.gear.reload/(s.rogue?.reloadSpeed?.[s.weapon]||1)
  }
  function canLoad(k){
    return s.owned[k]&&s.ammo[k]<s.capacity[k]&&!s.reload
  }
  function canReload(){
    return canLoad(s.weapon)&&(!s.lesson||['reload','fight','tank','exit'].includes(s.lesson))
  }
  function reloadGun(auto=false){
    if(lure.busy(s.lure)||s.dock.call||s.mode!=='play'||!(auto?canLoad(s.weapon):canReload()))return false
    s.reload=s.reloadSpan=reloadDuration();sound('load')
    if(!auto&&s.lesson==='reload')lesson('loading')
    return true
  }
  function switchGun(k){
    arsenal.swapSlot(s,k)
    if(!s.ammo[k]&&!s.reload)reloadGun(true)
  }
  function tickReload(dt){
    for(let i=0;i<s.stowedReload.length;i++){
      if(!s.stowedReload[i])continue
      s.stowedReload[i]=Math.max(0,s.stowedReload[i]-dt-1e-10)
      if(!s.stowedReload[i]){s.ammo[i]=s.capacity[i];s.stowedSpan[i]=0}
    }
    if(!s.reload){
      if(!s.ammo[s.weapon])reloadGun(true)
      return
    }
    s.reload=Math.max(0,s.reload-dt-1e-10)
    if(s.reload)return
    s.reloadSpan=0
    s.ammo[s.weapon]=s.capacity[s.weapon]
    sound('ready')
    if(s.lesson==='loading')lesson('drop')
  }
  function move(x,y){
    if(s.dock.call||s.mode!=='ready'&&s.mode!=='play')return
    const d=hypot(x,y)
    if(d>.025){
      if(s.mode==='ready'&&s.dock.photoIntro<0&&awaitingRadio())s.dock.autoRadio=2
      begin()
    }
    const scale=Math.max(1,d);s.mx=x/scale;s.my=y/scale
    if(d>.025&&!s.p.dash&&!waiting()){s.p.face=Math.atan2(y,x);if(!s.aiming)s.p.angle=s.p.face}
  }
  function aim(x,y,d){
    if(lure.busy(s.lure)||s.dock.call||s.mode!=='play'&&s.mode!=='ready')return
    if(s.lesson&&!['aim','fire','practice','cache','burst','fight','tank','exit'].includes(s.lesson))return
    if(d<=18&&(s.shooting||s.aimLock))off()
    s.aiming=d>=8
    if(s.aiming)s.p.angle=Math.atan2(y,x)
    if(s.aiming&&(s.lesson==='aim'||s.lesson==='fire'||s.lesson==='cache')){
      const target=s.lesson==='cache'?lessonSupply():s.enemies.find(e=>e.training)
      if(target){
        const a=Math.atan2(target.y-s.p.y,target.x-s.p.x)
        if(Math.cos(s.p.angle-a)>.93){s.p.angle=a;if(s.lesson==='aim')lesson('fire')}
      }
    }
    if(d>=30&&!s.aimLock&&!s.shooting&&!s.p.dash){
      begin();s.shooting=true
      if(s.secret)secrets.press(s)
      shoot()
    }
  }
  function choose(k){
    if(s.dock.call||lure.busy(s.lure))return
    if(s.lesson&&!['fight','tank','exit'].includes(s.lesson)){
      if(s.lesson==='equip'&&k===1){off();switchGun(1);lesson('burst');sound('click')}
      return
    }
    if(s.right||s.shooting||!Number.isInteger(k)||k<0||k>3||!['ready','play'].includes(s.mode))return
    const id=s.guns[k]
    off();switchGun(k);sound('click');notice(weapons[id]+' · '+(s.keyboard?keyTips:tips)[id],1.6)
  }
  function nearNet(){
    const p=s.p
    return s.walls.find(b=>{
      if(b.k!=='net'||b.gone)return false
      if(!b.axis)return p.x>b.x-5&&p.x<b.x+b.w+5&&p.y>=b.y+b.h&&p.y-b.y-b.h<=106
      const {ux,uy}=b.axis,x=b.x-p.x,y=b.y-p.y
      if(Math.abs(x*uy-y*ux)>=b.half+4||Math.abs(x*ux+y*uy)>=105)return false
      return b.axis.kind!=='cut'||s.sea.locate(p).edge===b.axis
    })
  }
  function immunity(){return Math.max(s.p.inv,s.p.shield,s.p.dash)}
  // s.air 始终是百分比。受击、冲刺和自然耗氧统一折算，氧气囊每趟只能触发一次。
  function spendAir(points){
    if(s.chamber)return
    s.air-=points/s.gear.tank
    if(s.air<=plugins.reserveAt&&!s.reserveUsed&&s.gear.mods.includes('reserve')){
      s.reserveUsed=true
      const gain=plugins.reserve/s.gear.tank
      s.air+=gain
      if(s.air>0){
        sound('oxygen');effect('pop',s.p.x,s.p.y,'#6efbf2',.5,55)
        effect('text',s.p.x,s.p.y,'#a4ffec',1.5,14,{text:'应急氧气囊 +'+Number(gain.toFixed(1))+'%'})
      }
    }
    s.air=Math.max(0,s.air)
  }
  function dash(){
    if(s.secret?.door)return
    const p=s.p
    if(s.dock.call||!['ready','play'].includes(s.mode))return
    if(lure.busy(s.lure)){lure.dodge(s,sound);return}
    if(s.lesson&&!['dash','fight','tank','exit'].includes(s.lesson))return
    if(!encounter.canFight()&&s.boss?.state!=='ambush')return
    const {cost,duration,grace,cooldown}=s.dashRules
    if(p.boost>0||s.air<=cost){sound('empty');notice(s.air<=cost?'氧气不足，冲刺消耗 '+Number(cost.toFixed(1))+'%':'冲刺冷却中',.8);return}
    begin()
    if(s.dock.aboard){s.dock.queuedDash=true;return}
    spendAir(dashRules.cost);p.dash=duration;p.boost=cooldown;s.dashes++
    if(s.rogue)s.rogue.dashReady=true
    p.shield=duration+grace;p.deflect=0
    teaBattle.breakCup(s.boss,sound)
    // 教学网前停住或斜着推摇杆，都能顺利向前破网。
    const b=nearNet()
    p.dir=s.lesson==='dash'||b&&!b.axis&&s.my<=0?-Math.PI/2:p.face
    if(b&&b.axis){
      const e=b.axis,sign=Math.sign((b.x-p.x)*e.ux+(b.y-p.y)*e.uy)
      if(!s.mx&&!s.my||sign*(s.mx*e.ux+s.my*e.uy)>-.1)p.dir=e.angle+(sign<0?Math.PI:0)
    }
    sound('dash');effect('pop',p.x,p.y,'#82f8ff',.36,41)
  }
  function collide(a,b){
    if(b.axis){
      const {ux,uy}=b.axis,x=a.x-b.x,y=a.y-b.y
      return Math.abs(x*ux+y*uy)<a.r+b.thick&&Math.abs(x*uy-y*ux)<b.half+a.r
    }
    return hypot(a.x-clamp(a.x,b.x,b.x+b.w),a.y-clamp(a.y,b.y,b.y+b.h))<a.r}
  function slide(a,dx,dy,pass=false){
    if(a===s.p&&s.secret?.inside)return shrimpRoom.move(s,dx,dy)
    if(a===s.p&&s.secret?.enterable&&shrimpRoom.approach(s,dx,dy))return false
    // 斜墙不能只按横纵轴依次回退。先尝试完整位移，再沿实际岸线滑行。
    // 实体门框、障碍物和冲刺破网仍走下面的碰撞规则。
    if(a===s.p&&s.sea?.glide&&!s.boss?.active&&(dx||dy)){
      const x=a.x+dx,y=a.y+dy
      const direct=base(s,x,y,a.r,'player')
      const q=direct?{x,y}:s.sea.glide(a,dx,dy)
      if(q&&(direct||base(s,q.x,q.y,a.r,'player'))){
        const candidate={x:q.x,y:q.y,r:a.r}
        if(!s.walls.some(b=>!b.gone&&collide(candidate,b))){
          a.x=q.x;a.y=q.y
          return !direct
        }
      }
    }
    let hit=false
    for(const axis of ['x','y']){
      const old=a[axis];a[axis]+=axis==='x'?dx:dy
      if(!base(s,a.x,a.y,a.r,a===s.p?'player':'enemy')){a[axis]=old;hit=true;continue}
      for(const b of s.walls){
        if(b.gone||!collide(a,b))continue
        if(pass&&b.k==='net'){
          b.gone=true;s.nets++;if(s.lesson==='dash')lesson('cache');sound('net');effect('pop',a.x,a.y,'#ffdc70',.44,55)
          for(let i=0;i<16;i++)effect('spark',b.axis?b.x-b.axis.uy*(i-7.5)*b.half/8:b.x+(i+.5)*b.w/16,b.axis?b.y+b.axis.ux*(i-7.5)*b.half/8:b.y+6,'#ffc35a',.45,3,{a:i*2.4,v:80})
          notice('突破拦网！',1.1);continue
        }
        a[axis]=old;hit=true;break
      }
    }
    return hit
  }
  // 捷径里的驻守者、弹道和掉落共享水道视野。藏在雾后的敌人不会隔墙索敌。
  function visible(a){
    if(!a.inCut)return true
    if(Math.abs(s.p.x-a.x)>260||Math.abs(s.p.y-a.y)>260)return false
    const dest=s.sea.locate(a),route=dest.edge.cut
    if(!route)return true
    const loc=s.sea.locate(s.p)
    return cutView(s,route,loc).some(([lo,hi])=>dest.along>=lo&&dest.along<=hi)
  }
  // 爆炸桶也走正常击败流程，但不参与武器连击。
  function damage(e,n,shot,owner='player',blast){
    if(e.hp<=0||n<=0)return
    // 合壳挡弹不参与连击、取整余数、暴击、飘字或普通硬直。
    if(deepBattle.closedClam(e)){
      deepBattle.repel(e,shot,blast,slide)
      if(!s.hitSound){sound('impact');s.hitSound=.14}
      return
    }
    const crit=shot&&impact.combo(e)
    if(shot)n=impact.power(e,n*boost('damage'),crit,shot.k)
    if(e.type>=10)n=heavyFoes.impact(e,n,shot)
    else if(e.type>=5)n=deepBattle.impact(e,n,shot)
    // 飘字表示这一击的威力。残血只限制实际扣血，不把暴击缩成最后 1 点。
    if(crit)s.criticals++
    s.damageDealt+=Math.min(n,e.hp)
    e.hp=Math.max(0,e.hp-n)
    impact.strike(e,shot,n,crit,false)
    // 蚌露珠后按开合动画吐弹和收壳，普通受击不暂停这段计时。
    if(shot&&shot.k!==3&&e.type!==6&&e.type<10&&e.hp>0&&!e.training&&!e.brace){
      // 硬直有独立冷却，连射不能永久打断敌人。冲锋的计时照走，不延长扑击。
      e.stagger=e.elite?.055:crit?.145:.105
      e.brace=.46
    }
    if(e.hp<=0){
      if(e.training&&(s.lesson||s.catchup)){
        if(s.lesson||s.taught<4)lesson(s.reload>0||s.ammo[0]===s.capacity[0]?'practice':'reload')
        else if(s.taught<5)lesson('drop')
      }
      s.kills++
      if(owner==='player'&&!s.chamber)rogue.onKill(e)
      // 只记录玩家直接击败或亲手引爆的敌人。与复活、结算和首领清场解耦。
      if(owner==='player'&&!e.training&&!s.replay&&!s.previewBoss&&!s.dockPreview&&account.defeatEnemy(e.type)){
        s.enemyCounts[e.type]++
        if(s.enemyCounts[e.type]===enemyThresholds[e.type])s.enemyUnlockedAt=account.enemyTimes()
      }
      for(const item of s.items)if(item.hidden&&item.trigger&&item.guardId===e.id){
        item.hidden=false;notice(item.kind==='gun'?'增益宝箱已出现':'满氧瓶已出现',1.6)
      }
      if(e.group>=0&&!s.enemies.some(a=>a.hp>0&&a.group===e.group)){
        for(const item of s.items)if(item.hidden&&item.group===e.group){item.hidden=false;notice('前方发现满氧瓶',1.6)}
      }
      sound('pop')
      const gun=e.gun==null?-1:s.guns.indexOf(e.gun)
      const supplied=arsenal.canSupply(s,gun)
      if(e.powderMate?e.powderBubble:!e.schoolMate||e.schoolBubble){
        const bubble={kind:'bubble',x:e.x,y:e.y,age:0,amount:oxygen.reward(e),inCut:e.inCut,reinforcement:e.reinforcement}
        // 宝箱的外形与命中点重合，气泡挪到旁边的水域，避免两份奖励叠在一起。
        if(supplied)for(const [dx,dy] of [[37,0],[-37,0],[0,33],[0,-33]]){
          if(!bulletWall({x:e.x+dx,y:e.y+dy,r:11})){bubble.x+=dx;bubble.y+=dy;break}
        }
        s.items.push(bubble)
      }
      if(supplied)s.items.push({kind:'gun',gun,x:e.x,y:e.y,age:0,dropped:true,
        inCut:e.inCut,reinforcement:e.reinforcement})
      for(let i=0;i<10;i++)effect('spark',e.x,e.y,i%2?'#ffca62':'#aaffef',.37+(i%4)*.06,2+i%3,{a:i*2.4,v:60+i*6})
    }
  }
  function stopPump(m){
    if(m.rest>0)return
    m.rest=fanStop;sound('net');notice('阀门已关闭 · 水流暂停 '+fanStop+' 秒',1.5)
    effect('pop',m.x,m.y,'#5fffeb',.5,68)
  }
  function bossZone(b,shot){
    if(b.deep)return deepBattle.zone(b,shot)
    return hypot(shot.x-b.x,shot.y-b.y)<=shot.r+b.r?'body':''
  }
  function hitBoss(n,shot,zone,primary=false){
    const b=s.boss
    if(!b?.active||n<=0||!encounter.canFight()||b.deep&&deepBattle.hidden(b))return
    // 挡住的子弹只触发盾面反馈，不能续连击或积累小数伤害。
    if(b.tea&&teaBattle.room(b)===0){encounter.hit(n,shot,zone);return}
    // 普通航程：铆钉主弹的第三击奖励持续瞄准，蓄满的主弹不受一秒连击窗口限制。
    // 副弹和联动弹仍走原规则，防止散射或持续伤害多次吃到单发奖励。
    const main=s.rogue&&primary
    const crit=impact.combo(b)||!!(main&&shot.k===5&&shot.charge>=arsenal.chargeTime)
    n=impact.power(b,n*boost('damage'),crit,shot.k)
    if(main&&crit&&shot.k===0)n*=2
    const dealt=encounter.hit(n,shot,zone)
    if(dealt){
      s.damageDealt+=dealt;s.bossDamage+=dealt
      if(crit)s.criticals++
      // 普通航程的弱点、连击减伤和转阶段截断均已结算，跳字直接显示实际扣血。
      impact.strike(b,shot,(s.rogue||b.tea)?dealt:Math.max(n,dealt),crit,true)
    }
  }
  const upgrades=require('./rogue-fire').create(s,{damage,hitBoss,effect,sound,visible,bulletWall,
    canFight:()=>encounter.canFight(),hidden:b=>!!b.deep&&deepBattle.hidden(b)})
  function shock(shot){
    const {x,y}=shot
    if(shot.resonance)upgrades.pairs.anchor(shot,shot)
    const rad=shot.radius||1,radius=sonic.radius*rad,tech=shot.mods?.[2]||0
    const reaches=target=>!shot.mods||upgrades.canReach(shot,target)
    const wave=d=>d>=radius?0:Math.max(blastDamage(d/rad),shot.extra?0:sonic.peak*[0,.25,.35,.5][tech])
    powder.wave({x,y},radius,'player')
    if(chests.length)openHitBoxes(shot,radius)
    effect('wave',x,y,shot.echo?'#94ffff':colors[3],.4,radius)
    effect('wave',x,y,'#f6d9ff',.27,radius*.64)
    for(const e of s.enemies){
      const power=wave(Math.max(0,hypot(e.x-x,e.y-y)-(e.type>=10?e.r:0)))
      if(!power||!visible(e)||!reaches(e))continue
      upgrades.direct(shot,e,power)
      if(e.type===6)continue
      // 声爆震停精英一瞬，保留已经锁定的冲锋、投弹和卸压进度。
      if(e.type>=10){
        if(!e.brace){e.freeze=.12;e.brace=.85}
        continue
      }
      e.rounds=0;e.freeze=Math.max(e.freeze,.3+power/sonic.peak*.9);e.state='rest';e.wait=.4
    }
    const boss=s.boss
    if(boss&&boss.active&&reaches(boss))upgrades.direct(shot,boss,wave(Math.max(0,hypot(boss.x-x,boss.y-y)-boss.r)),shot.zone)
    if(encounter.canFight())upgrades.echoes(shot)
    for(const m of s.pumps)if(hypot(m.x-x,m.y-y)<radius&&reaches(m))stopPump(m)
  }
  function shoot(){
    if(s.secret?.door)return
    if(s.dock.aboard){s.dock.queuedShot=true;return}
    const {p,weapon:k}=s
    if(!encounter.canFight())return
    if(p.dash||s.aimLock||!s.ammo[k]||s.reload>0||s.cd[k]>0)return
    const a=p.angle,id=s.guns[k]
    s.ammo[k]--;s.flash=id===4?0:.068;s.fired++;s.shotCounts[k]++;sound(sounds[id])
    if(s.boss?.deep)deepBattle.onShot(s.boss,p,sound)
    s.cd[k]=s.cadence[k]/boost('rate')
    if(!s.ammo[k])reloadGun(true)
    if(s.lesson==='practice'&&s.ammo[0])lesson('reload')
    if(s.lesson==='burst'&&k===1)lesson('fight')
    const origin=id===4||id===6?0:10,rangeScale=boost('range')
    const b={x:p.x+Math.cos(a)*origin,y:p.y+Math.sin(a)*origin,r:[4,4,6,8,1,5,7][id],k:id,a,v:wp[id].v,
      distance:0,len:wp[id].range*rangeScale,rangeScale,hit:[]}
    if(id===5){b.charge=s.charge;s.charge=0}
    if(id===6)b.back=false
    // 按实际弹种拦截这次扣弹生成的主弹和副弹，步枪联动射出的穿甲弹也能贯穿。
    const first=s.shots.length
    upgrades.launch(b,k)
    if(teaBattle.trapped(s.boss)){
      let end=first
      for(let i=first;i<s.shots.length;i++)if(s.shots[i].k===2)s.shots[end++]=s.shots[i]
      s.shots.length=end
      s.flash=0
      teaBattle.shootCup(s.boss,a,s.cadence[k],sound,end>first)
    }
    upgrades.pace(k)
  }
  function bulletWall(b){
    return !base(s,b.x,b.y,b.r)||s.walls.some(w=>!w.gone&&w.k!=='net'&&collide(b,w))
  }
  // 只响应真实弹道撞岸，不让视线检查、模拟轨迹和敌人的子弹触发岸上的互动。
  function hitWall(b){
    if(!bulletWall(b))return false
    if((s.sponges||s.fauna)&&!s.secret?.inside&&!s.boss?.active){
      const shore=s.sea?!s.sea.water(b.x,b.y,b.r):b.x<20+b.r||b.x>370-b.r
      if(shore){
        const hitSponge=s.sponges&&secrets.strikeSponge(s,b)
        if(!hitSponge&&s.fauna)fauna.strike(s,b,sound)
      }
    }
    return true
  }
  function bulletPump(b){
    for(const m of s.pumps)if(!m.rest&&hypot(m.x-b.x,m.y-b.y)<m.r+b.r){stopPump(m);return true}
    return false
  }
  // 每帧首次检测时只筛一次可击破的箱子。不会挡弹，也不会被同一轮散射反复打开。
  const chests=[]
  function openHitBoxes(b,blastRadius=0){
    for(const a of chests){
      if(a.gone)continue
      const dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y)
      if(blastRadius){
        if(dx*dx+dy*dy>blastRadius**2||!upgrades.canReach(b,a))continue
      }else if(dx>22+b.r||dy>17+b.r)continue
      if(s.secret?.inside){
        shrimpRoom.hit(s,a,sound)
        if(!blastRadius&&b.k!==2&&b.k!==6)return true
        continue
      }
      const training=(s.lesson||s.catchup)&&a===lessonSupply()
      const token=arsenal.openChest(s,a,env.random)
      if(!token)continue
      if(training){
        token.training=true
        if(s.lesson==='cache')off()
      }
      effect('pop',a.x,a.y,'#ffc44d',.29,42)
      for(let i=0;i<8;i++)effect('spark',a.x,a.y,i%2?'#ff844d':'#ffdf69',.36,3,{a:i*Math.PI/4,v:66+i*7})
      sound('pop')
    }
  }
  // 各弹道分别检验遮挡；以目标为单位结算一次连击、暴击和受击反馈。
  function scatter(b){
    const hits=new Map(),targets=s.enemies.filter(e=>e.hp>0&&visible(e))
    // 整轮弹丸在同一帧结算。喷流与尾迹只读取本次射击的起点和真实截停位置。
    effect('scatterBurst',b.x,b.y,colors[4],.32,0,{a:b.a})
    if(s.boss?.active)targets.push(s.boss)
    const fan=((b.pellets||wp[4].pellets)-1)/2,spread=wp[4].spread*(wp[4].pellets-1)/(2*fan)
    for(let i=-fan;i<=fan;i++){
      const a=b.a+i*spread*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),pellet={...b,a}
      let stop=''
      for(let d=5;d<=b.len;d+=5){
        pellet.x=b.x+ux*d;pellet.y=b.y+uy*d
        if(hitWall(pellet)||bulletPump(pellet)||powder.strike(pellet,'player')){stop='wall';break}
        if(chests.length&&openHitBoxes(pellet)){stop='hit';break}
        pellet.distance=d
        const target=targets.find(e=>e===s.boss?bossZone(e,pellet):(e.x-pellet.x)**2+(e.y-pellet.y)**2<=(e.r+pellet.r)**2)
        if(!target)continue
        stop='hit'
        const hit=hits.get(target)||{shot:pellet,n:0,near:0}
        if(d<=100)hit.near++
        if(target===s.boss&&bossZone(target,pellet)==='lamp')hit.zone='lamp'
        hit.n+=shotDamage[4]*(b.mods?.[1]&&d<=100?1.25+.25*b.mods[1]:1)
        if(Math.abs(a-b.a)<Math.abs(hit.shot.a-b.a))hit.shot=pellet
        hits.set(target,hit)
        break
      }
      effect('pellet',pellet.x,pellet.y,colors[4],.32,2,{a,i,stop,range:hypot(pellet.x-b.x,pellet.y-b.y)})
    }
    for(const [target,hit] of hits)upgrades.direct(hit.shot,target,hit.n,hit.zone,hit.near)
    b.done=true
  }
  function reverseDisc(b){
    if(b.turret)upgrades.pairs.turn(b)
    if(b.volts)b.discharged=false
    b.back=true;b.hit=[];b.distance=0;b.len=500
  }
  function bulletStep(dt){
    if(!s.shots.length)return
    chests.length=0
    if(s.secret?.inside)chests.push(...s.secret.crates)
    for(const a of s.items)if(arsenal.isChest(s,a)&&visible(a))chests.push(a)
    for(const b of s.shots){
      if(b.delay>0&&(b.delay-=dt)>1e-9)continue
      if(b.echo){
        if(b.style==='pulse')upgrades.pairs.pulse(b)
        else shock(b)
        b.done=true;if(!encounter.canFight())return
        continue
      }
      // 玩家正好贴在箱子上时，高速子弹首帧就可能越过箱沿，先检测一次枪口。
      if(chests.length&&!b.distance&&!b.extra&&!bulletWall(b)&&openHitBoxes(b)&&b.k!==4){
        b.done=true
        if(b.k===3)shock(b)
        continue
      }
      if(b.k===4){scatter(b);if(!encounter.canFight())return;continue}
      if(b.track!=null||b.seek)upgrades.pairs.track(b)
      const disc=b.k===6,pierces=disc||b.k===2&&(!b.extra||b.linkFrom!=null)
      const n=b.k===5?shotDamage[5]+wp[5].bonus*b.charge/arsenal.chargeTime:disc&&b.back?wp[6].back:shotDamage[b.k]
      const j=disc?Math.min(b.v*dt,b.len-b.distance):b.v*dt,x=b.x,y=b.y
      if(disc&&b.back){
        upgrades.carry(b)
        if(hypot(s.p.x-x,s.p.y-y)<=j+4){upgrades.caught(b);if(!encounter.canFight())return;continue}
        b.a=Math.atan2(s.p.y-y,s.p.x-x)
      }
      b.x+=Math.cos(b.a)*j;b.y+=Math.sin(b.a)*j;b.distance+=j
      const wall=hitWall(b)
      if(wall&&upgrades.bounce(b,x,y))continue
      b.done=wall||b.distance>b.len||bulletPump(b)
      if(disc&&!b.back&&b.done){b.x=x;b.y=y;b.done=false;reverseDisc(b);continue}
      if(!b.done&&powder.strike(b,'player')&&!pierces)b.done=true
      if(!b.done&&chests.length&&openHitBoxes(b))b.done=true
      if(!b.done&&b.volts){
        upgrades.pairs.discharge(b)
        if(!encounter.canFight())return
      }
      if(!b.done)for(const e of s.enemies){
        const r=e.r+b.r,dx=b.x-e.x,dy=b.y-e.y
        if(e.hp<=0||Math.abs(dx)>r||Math.abs(dy)>r||dx*dx+dy*dy>r*r||b.hit.includes(e.id)||!visible(e))continue
        b.hit.push(e.id)
        if(b.k!==3)upgrades.direct(b,e,n)
        if(!encounter.canFight())return
        if(!pierces&&b.pierce>0){b.pierce--;continue}
        if(!pierces){
          // 直接击中时以目标中心起爆，擦到的相邻单位按距离衰减。
          if(b.k===3){b.x=e.x;b.y=e.y}
          b.done=true;break
        }
      }
      const target=s.boss
      const zone=!b.done&&target?.active&&!b.hit.includes('boss')&&bossZone(target,b)
      if(zone){
        b.hit.push('boss')
        if(b.k!==3)upgrades.direct(b,target,n,zone)
        else b.zone=zone
        if(!pierces&&b.pierce>0)b.pierce--
        else b.done=!pierces
      }
      if(disc&&b.distance>=b.len){if(b.back)b.done=true;else reverseDisc(b)}
      if(b.done&&b.k===3){
        // 从撞墙前最后一个可达位置起爆，避免主弹和余震从墙内向另一面扩散。
        if(wall&&b.mods){b.x=x;b.y=y}
        shock(b)
      }
      if(!encounter.canFight())return
    }
    s.shots=s.shots.filter(b=>!b.done)
  }
  function cleanRun(){return !s.hits&&!s.revives&&!s.retriedBoss}
  // source 是攻击源坐标，或从玩家指向来袭方向的角度。范围伤害没有可靠方向时传 null。
  function hurt(amount,source,enemy=foes[source?.type]?.name,cause){
    const p=s.p
    if(immunity()||s.protected){
      if(p.shield)p.deflect=.105
      return false
    }
    // 靶场受击不扣氧、不晃屏，仍让冲撞的陪练正常折返。
    if(s.chamber)return true
    if(s.buffs.shield&&amount>0){
      delete s.buffs.shield
      p.inv=.6
      effect('pop',p.x,p.y,'#70c8ff',.36,54)
      effect('text',p.x,p.y-24,'#abe7ff',.86,14,{text:'护盾抵挡'})
      sound('impact')
      return false
    }
    if(cleanRun()){s.breakTime=.6;sound('badgeBreak')}
    const before=s.air
    amount*=s.gear.armor??1
    const loss=Math.min(before,amount/s.gear.tank)
    const angle=Number.isFinite(source)?source:source&&hypot(source.x-p.x,source.y-p.y)>1?
      Math.atan2(source.y-p.y,source.x-p.x):null
    // 反馈只随一次有效受击触发，不打断连射、蓄能、装填或冲刺输入。
    spendAir(amount);s.hits++;p.inv=1.2;s.knock=.27
    env.onHit?.(cause||enemy||'环境',loss)
    // 只在这一击实际耗尽氧气后记录。气囊救回、无敌免伤和上一次受伤都不影响后续判定。
    if(before>0&&!s.air)s.fatalHit={angle,title:cause||(enemy?'被'+enemy+'击败':'被敌人击败')}
    sound('hurt');effect('leak',p.x,p.y,'#ff987f',.9,14,{before,angle,amount:Number(loss.toFixed(1))})
    effect('pop',p.x,p.y,'#ff795a',.35,47);if(env.vibrate)env.vibrate(s.boss?.active||loss>=10?'medium':'light')
    return true
  }
  function blocked(b){
    return !base(s,b.x,b.y,b.r)||s.walls.some(w=>!w.gone&&collide(b,w))
  }
  function enemyShot(b,dt){
    const x=b.x,y=b.y,step=Math.min(b.range,b.v*dt)
    b.x+=Math.cos(b.a)*step;b.y+=Math.sin(b.a)*step;b.life-=dt;b.range-=step
    if(!visible(b)){b.life=0;return}
    const p=s.p,dist=hypot(p.x-b.x,p.y-b.y),wall=blocked(b),barrel=!wall&&powder.strike(b,'enemy'),hit=!wall&&!barrel&&dist<bulletRadius+b.r
    // 环刃穿过目标后沿原路折返。发射点固定，守卫被击败也不会让刀刃追踪玩家。
    if(b.gun===6){
      if(hit&&!b.hit){
        b.hit=true;hurt(b.damage,b.a+Math.PI,foes[b.shooter]?.name)
        effect('enemyImpact',b.x,b.y,colors[6],.21,18,{gun:6,a:b.a})
      }
      if(!wall&&!barrel&&b.range>1e-6&&b.life>0)return
      if(wall){b.x=x;b.y=y}
      const dx=b.origin.x-b.x,dy=b.origin.y-b.y
      if(!b.back&&hypot(dx,dy)>1){
        b.back=true;b.hit=false;b.a=Math.atan2(dy,dx)
        b.range=b.muzzleRange=hypot(dx,dy);b.life=b.range/b.v
        effect('enemyImpact',b.x,b.y,colors[6],.20,19,{gun:6,a:b.a})
        return
      }
      b.life=0;return
    }
    if(!wall&&!barrel&&!hit&&b.range>0&&b.life>0)return
    b.life=0
    effect('enemyImpact',b.x,b.y,colors[b.gun],b.gun===3?.34:.21,b.gun===3?44:b.gun===2?23:16,{gun:b.gun,a:b.a})
    if(b.gun===3){
      powder.wave(b,44,'enemy')
      if(dist>44+p.r)return
      // 声爆碰壁后只伤及爆点这一侧的玩家。
      for(let i=1;i<6;i++)if(blocked({x:b.x+(p.x-b.x)*i/6,y:b.y+(p.y-b.y)*i/6,r:1}))return
      hurt(Math.max(1,Math.ceil(b.damage*(1-Math.max(0,dist-p.r-b.r)/44))),hit?b.a+Math.PI:b,foes[b.shooter]?.name)
    }else if(hit)hurt(b.damage,b.a+Math.PI,foes[b.shooter]?.name)
  }
  function dartStep(dt){
    for(const b of s.darts){
      if(b.cargo||b.cinder){heavyFoes.round(b,s,dt,hostileActions);continue}
      if(b.gun!=null){enemyShot(b,dt);continue}
      const unit=foes[b.heat?6:b.burst?4:2],speed=unit.v
      b.x+=Math.cos(b.a)*dt*speed;b.y+=Math.sin(b.a)*dt*speed;b.life-=dt
      if(!visible(b)){b.life=0;continue}
      if(blocked(b)||b.life>0&&powder.strike(b,'enemy'))b.life=0
      if(b.life>0&&hypot(b.x-s.p.x,b.y-s.p.y)<b.r+bulletRadius){hurt(unit.projectile,b.a+Math.PI,unit.name);b.life=0}
      if(b.heat&&b.life<=0)effect('pop',b.x,b.y,'#ffad60',.16,10)
      else if(!b.burst&&b.life<=0)effect('venomHit',b.x,b.y,'#ff66bf',.21,16,{a:b.a})
    }
    s.darts=s.darts.filter(b=>b.life>0)
  }
  // 六发按出手时的玩家位置左右甩射，出膛后方向固定。末发后按整轮冷却计时。
  const squidArc=[0,-.085,-.16,0,.085,.16]
  function squidStep(e,dist,dx,dy){
    if(e.wait>1e-8)return
    const entering=e.state!=='burst',aim=Math.atan2(dy,dx)
    if(entering){
      e.angle=aim;e.state='patrol'
      if(dist>205||Math.abs(dx+40*s.lookX)>178)return
    }
    // 每次出手检查到玩家的视线，退到掩体后立即停射。偏转弹由实际飞行碰撞拦截。
    if(dist>300||armed.clearLane(e,aim,5,dist,blocked)<dist-1e-8){
      e.state='patrol';e.rounds=0
      return
    }
    if(entering)e.rounds=squidArc.length
    e.angle=aim+squidArc[squidArc.length-e.rounds]
    s.darts.push({x:e.x,y:e.y,a:e.angle,r:5,life:1.5,burst:true,inCut:e.inCut})
    sound('sting');e.rounds--
    e.state=e.rounds?'burst':'rest';e.wait=e.rounds?foes[4].interval:foes[4].cool
  }
  const hostileActions={blocked,slide,sound,hurt,powder,visible,effect}
  function enemyStep(e,dt){
    if(e.hp<=0)return
    e.flash=Math.max(0,e.flash-dt)
    if(e.brace)e.brace=Math.max(0,e.brace-dt)
    if(e.comboLeft)e.comboLeft=Math.max(0,e.comboLeft-dt)
    if(e.fireFlash)e.fireFlash=Math.max(0,e.fireFlash-dt)
    if(e.training||s.protected||s.boss&&s.boss.state==='shift')return
    if(e.freeze>0){e.freeze-=dt;return}
    if(e.stagger>0){
      e.stagger=Math.max(0,e.stagger-dt)
      if(e.state==='rush')e.wait-=dt
      return
    }
    const p=s.p,dx=p.x-e.x,dy=p.y-e.y
    if(dx*dx+dy*dy>430*430||!visible(e)){
      if(e.state==='burst'||e.state==='charge'){e.state='patrol';e.rounds=0}
      return
    }
    const range=e.type===2,fast=e.type===3,unit=foes[e.type]
    let dist=hypot(dx,dy)
    if(e.barrelGuard!=null&&placePowder.hold(s,e,dx,dy,dist))return
    e.wait-=dt;e.phase+=dt
    if(e.type>=10&&e.gun==null)return heavyFoes.step(e,s,dt,hostileActions,dx,dy,dist)
    if(e.type>=5&&e.gun==null)return deepBattle.enemy(e,s,dt,hostileActions,dx,dy,dist)
    if(e.gun!=null)armed(e,s,dt,hostileActions)
    else if(e.type===4)squidStep(e,dist,dx,dy)
    else if(e.state!=='rush'&&(e.state!=='rest'||e.wait<=1e-8)){
      e.state='patrol'
      e.angle=Math.atan2(dy,dx)
      let sight=e.reinforcement||Math.abs(dx)<(s.sea?215:290)&&dist<(range?298:fast?238:213)
      if(sight)for(let i=1;i<18;i++){
        const x=e.x+dx*i/18,y=e.y+dy*i/18
        if(!base(s,x,y,3)||s.walls.some(w=>!w.gone&&collide({x,y,r:4},w))){sight=false;break}
      }
      if(sight&&range){
        s.darts.push({x:e.x,y:e.y,a:e.angle,r:6,life:2.24,inCut:e.inCut})
        e.state='rest';e.wait=unit.cool;e.fireFlash=.16;sound('sting')
      }else if(sight&&dist<(fast?178:156)){
        e.state='rush';e.wait=(fast?.46:.61)-dt
        if(s.attackDelay<=0){sound('attack');s.attackDelay=.19}
      }else{
        const tx=sight?p.x:e.ox+Math.sin(e.phase*1.55+e.id)*(range?19:33),ty=sight?p.y:e.oy
        const sx=tx-e.x,sy=ty-e.y,l=Math.max(1,hypot(sx,sy)),v=(sight?unit.speed:25)*dt
        slide(e,sx/l*v,sy/l*v)
      }
    }
    if(e.state==='rush'){
      const v=unit.rush
      if(slide(e,v*Math.cos(e.angle)*dt,v*Math.sin(e.angle)*dt)||powder.strike(e,'enemy')||e.wait<=0){e.state='rest';e.wait=unit.cool}
      dist=hypot(p.x-e.x,p.y-e.y)
    }
    if(dist<p.r+e.r){
      if(!hurt(unit.touch??8,e)||e.type===4)return
      e.state='rest';e.wait=1.55;e.rounds=0
      const away=Math.atan2(e.y-p.y,e.x-p.x)
      for(let j=0;j<13;j++)if(slide(e,Math.cos(away)*3.5,Math.sin(away)*3.5))break
    }
  }
  function refill(){
    if(s.challenge||s.mode!=='lost'||s.revives>=2)return
    s.revives++;s.air=100;s.darts=[];s.p.inv=3;s.p.dash=s.p.shield=s.p.deflect=s.p.boost=0
    const ambushed=s.lure?.stage==='caught'
    lure.revive(s)
    if(s.boss?.tea&&s.boss.state==='fight'){require('./tea-battle').reset(s.boss);s.boss.cooldown=1}
    if(s.boss?.deep&&s.boss.state==='fight'){
      deepBattle.reset(s.boss);s.boss.cooldown=1
    }
    s.mode='play';s.knock=0;s.hitNumbers.length=0;s.effects=[];s.fatalHit=null;s.resultDelay=0
    controlsOff();music();sound('oxygen')
    effect('pop',s.p.x,s.p.y,'#72f8df',.55,70);notice(ambushed?'已在星灯前复活':'原地复活 · 满氧护盾已开启',2)
  }
  function revive(){
    if(s.challenge||s.mode!=='lost'||s.revives>=2||s.adBusy||s.rewardType==='none'||s.rescue.busy())return
    s.rescue.discard()
    const player=s.p
    s.adBusy=true;s.adStatus='';sound('click')
    function done(ok,failed){
      if(!s.adBusy||s.mode!=='lost'||s.p!==player)return
      s.adBusy=false
      if(!ok){s.adStatus=failed?'视频暂不可用，次数未扣除':'未看完，次数未扣除';return}
      refill()
    }
    if(s.rewardType==='demo'){s.demoDone=done;s.demoTime=3}
    else {try{env.reward.play(done)}catch(_){done(false,true)}}
  }
  function closeDemo(){if(s.adBusy&&s.demoDone){const grant=s.demoTime<=0;s.demoDone(grant,false);s.demoDone=null}}
  function cacheRelic(item){
    if(!((s.album[s.level]|s.cacheMask)&item.bit)){
      const row=s.relicUnlockedAt[s.level]??={}
      row[item.id]=account.now()
    }
    s.cacheMask|=item.bit
  }
  function bankRelics(mask){
    const added=mask&~s.album[s.level]
    s.album[s.level]|=mask
    save('album'+s.level,s.album[s.level])
    account.bankRelics(s.level,added,s.relicUnlockedAt[s.level]||{})
  }
  function collect(item,dt){
    if(s.chamber)return
    if(item.gone||item.hidden||item.inCut&&!visible(item))return
    // 旧救援现场可能留有已废弃的基础枪掉落。
    if(item.kind==='gun'&&!arsenal.canSupply(s,item.gun)){item.gone=true;return}
    const p=s.p,dist=hypot(p.x-item.x,p.y-item.y)/s.gear.magnet
    // 标准航程的补给固定，未入柜的藏品仍可在同一位置取得。
    if(item.extra&&dist<=(item.kind==='gun'?44:s.level>=3?42:34)&&!((s.album[s.level]|s.cacheMask)&item.extra.bit)){
      cacheRelic(item.extra);s.findName=item.extra.name;s.findLeft=2.25
      s.findNumber=progress(s,s.level,true).found;sound('pickup')
    }
    if(item.kind==='relic'){
      if(dist<=34){
        // 首领掉落与普通沿途收藏分开。战后游近立即入柜，离开或重试不丢失。
        if(item.key&&bossDrops[s.level]?.key===item.key){
          if(s.boss?.state!=='dead'||!s.bossRecords[s.level].kills)return
          if(s.album[s.level]&item.bit){item.gone=true;return}
          cacheRelic(item)
          bankRelics(item.bit);account.flush()
          notice('稀有藏品「'+item.name+'」已入柜',2.3)
        }else cacheRelic(item)
        item.gone=true
        const q=progress(s,s.level,true)
        s.findName=item.name;s.findLeft=2.25;s.findNumber=q.found
        sound('pickup');effect('pop',item.x,item.y,'#ffde78',.55,55)
      }
      return
    }
    if(item.kind==='buff'){
      item.age+=dt
      if(item.age<.23)return
      if(dist>28){
        if(dist<76){item.x+=(p.x-item.x)*dt*8;item.y+=(p.y-item.y)*dt*8}
        return
      }
      const key=item.key,buff=arsenal.buffs[key]
      let text=arsenal.buffLabel(key)
      if(key==='oxygen'){
        if(s.air>=99.95&&!(item.training&&s.lesson==='cache'))return
        const gain=Math.min(100-s.air,buff.amount)
        s.air+=gain;s.bonus+=gain
        text=s.air>=99.95?'满氧':text
      }else s.buffs[key]=buff.duration
      item.gone=true
      if(item.fromGuard)s.salvaged++
      if(s.lesson==='cache'&&item.training)lesson('equip')
      sound(key==='oxygen'?'oxygen':'pickup')
      effect('pop',p.x,p.y,'#fff0a4',.4,45)
      effect('text',p.x,p.y-28,'#fff3ae',1.1,15,{text})
      return
    }
    if(item.kind==='gun'){
      if(item.dropped)item.age+=dt
      return
    }
    // 拾取门前的满氧瓶也能领取插件。已满氧时照样能取，其他满氧瓶仍可留着回头用。
    const gate=item.gateSupply&&s.gatePlugin&&dist<=32
    if(gate){s.gatePlugin=false;earnPlugin(0)}
    const bubble=item.kind==='bubble'
    if(bubble){
      item.age+=dt
      if(item.age<.23)return
      // 第二、三章首领房需要主动靠近增援气泡。
      const reach=item.reinforcement?(s.rogue&&(s.boss?.deep||s.boss?.tea)?82:110):66
      if(dist>27&&dist<reach){item.x+=(p.x-item.x)*dt*7;item.y+=(p.y-item.y)*dt*7}
    }
    const teaching=bubble?s.lesson==='drop':s.lesson==='tank'
    if(dist>(bubble?27:s.level>=3?42:32)||s.air>=99.95&&!teaching&&!gate)return
    const value=bubble?oxygen.amount(item)*s.gear.bubble/s.gear.tank:100
    const gain=Math.min(100-s.air,value)
    item.gone=true;s.air+=gain;s.bonus+=gain
    if(bubble)s.bubbles++;else s.tanks++
    if(teaching)lesson(bubble?'approach':'exit')
    sound('oxygen');effect('pop',p.x,p.y,'#6efbf2',.5,55)
    s.effects=s.effects.filter(f=>f.type!=='text')
    effect('text',p.x,p.y,'#a4ffec',1.2,14,{text:bubble?(s.air>=99.95?'气泡 · 满氧':'气泡 +'+Number(value.toFixed(1))+'%'):'氧气瓶 · 满氧'})
  }
  function finish(win){
    if(s.secret?.inside)shrimpRoom.switchRoom(s,false)
    if(s.exploration)s.exploration.flush()
    controlsOff();s.mode=win?'win':'lost';s.screenStart=s.clock;music()
    docking.finish(win)
    if(win){
      rogue.station()
      s.berth={x:s.p.x,y:s.p.y};s.p.dash=s.p.shield=s.p.deflect=s.p.inv=s.flash=s.reload=0;sound('oxygen')
      s.shots=[];s.darts=[];s.effects=[];s.hitNumbers.length=0;s.noticeTime=0
      s.arrivalAir=s.air;s.air=100;s.protected=true
      // 三号塔的时限只考核首次抵达，进入战斗后的复活和重试不改变到塔成绩。
      const tower=s.route.parAtBoss,seconds=tower?s.approachTime:s.elapsed
      const onTime=seconds!=null&&seconds<=s.route.par+1e-8&&!(tower?s.approachRevives:s.revives)
      // 游近首领藏品时已经入柜，先从原进度扣除本趟拿到的那一件，避免结算漏报。
      const trophy=s.level===crabLevel&&s.boss?.letterUnlocked?crabMailBit:(bossDrops[s.level]?.bit||0)&s.cacheMask
      const prior=workshop.stagePay(s,s.level,s.album[s.level]&~trophy)
      if(s.level===9&&!(s.album[9]&2))cacheRelic(albums[9][1])
      s.medals=[true,onTime,cleanRun()]
      s.record=!s.challenge&&!s.previewBoss&&!s.dockPreview&&!s.replay&&(!s.best||s.elapsed<s.best)
      if(s.record){s.bests[s.level]=s.best=s.elapsed;save(bestKey(s.level),s.best)}
      // 从暂停菜单重练教学不授予首通、津贴或挑战资格。首次普通航程包含教学，照常结算。
      if(!s.replay){
        s.stamps[s.level]|=1|(s.medals[1]?2:0)|(s.medals[2]?4:0)
        save('stamps'+s.level,s.stamps[s.level])
        bankRelics(s.cacheMask)
        s.unlocked=Math.max(s.unlocked,Math.min(s.level+1,routes.length-1))
        save('open',s.unlocked);if(!s.challenge)save('last',Math.min(s.level+1,s.unlocked))
        if(s.level===4)claimArsenal()
      }
      s.lesson=''
      if(s.level===0&&s.guide&&!s.replay){s.guide=false;save('guide','off')}
      if(!s.previewBoss&&!s.dockPreview&&!s.replay&&!s.previewRun){
        account.recordClear(s)
        s.earned=Math.max(0,workshop.stagePay(s,s.level)-prior)
        if(s.challenge){
          const best=workshop.stats(s)[s.level]?.bestChallengeMs
          s.record=!!best&&(!s.oldChallenge||best<s.oldChallenge)
        }
      }
    }
    account.flush(!win)
    if(!win)sound('lose')
  }
  // 训练按动作推进。等待时仍推进弹道与装填，避免整局暂停卡住下一步。
  function waiting(){return ['aim','fire','practice','reload','loading','dash','equip','burst'].includes(s.lesson)}
  // 宝箱可能在冲刺前就被远射击破。跟随本次开箱掉出的增益，已拾取时直接教切枪。
  function lessonSupply(){
    // 只认教学直道上、第一波敌人之前的宝箱。回放时后方可能另有已收集藏品替换出的箱子。
    const box=s.items.find(a=>a.kind==='gun'&&!a.dropped&&!a.hidden&&a.y>s.startY-1190&&arsenal.canSupply(s,a.gun))
    if(box&&!box.gone)return box
    return s.items.find(a=>a.kind==='buff'&&a.training&&!a.gone)
  }
  function lessonStep(){
    const p=s.p,run=s.startY-p.y
    if(s.catchup&&!s.lesson){
      if(run>=240&&s.taught<3&&s.enemies.some(e=>e.training))lesson(s.taught<2?'aim':'fire')
      else if(run>=487&&s.taught<6)lesson('approach')
      else if(run>=760&&s.taught<=7)lesson('cache')
      else if(run>=970&&s.taught===8)lesson('equip')
      else if(run>=1680&&s.taught<10&&!s.tanks)lesson('tank')
      else if(run>=1915&&s.taught<11)lesson('exit')
    }
    if(!s.lesson)return
    if(s.lesson==='move'&&run>=240)lesson('aim')
    if(s.lesson==='drop'&&run>=407)p.y=s.startY-407
    if(s.lesson==='approach'&&run>=654)lesson('dash')
    if(s.lesson==='cache'){
      const a=lessonSupply()
      if(!a)lesson('equip')
      else p.y=Math.max(p.y,a.y+(a.kind==='gun'?60:0))
    }
    if(s.lesson==='fight'&&run>=1680)lesson(s.tanks?'exit':'tank')
    if(s.lesson==='tank')p.y=Math.max(p.y,s.items.find(t=>t.kind==='tank')?.y??s.startY-1900)
  }
  const dashHint=()=>(s.keyboard?'按空格':'点')+'冲刺破网，冲刺期间无敌，不会受伤'
  const keyboardGuide={
    move:'按 W 向上游，WASD 移动',aim:'移动鼠标，瞄准机械蟹',fire:'按住鼠标左键开火',
    practice:'单击左键，试射一发',reload:'按 R 补满弹匣',drop:'按 W 靠近氧气泡',
    approach:'按 W 游到橙色拦网',dash:'按空格冲刺破网，冲刺期间无敌',
    equip:'按 2 切换自带的潮汐步枪',burst:'按住左键，用步枪连射',
    fight:'按 A、D 躲避冲撞，左键反击'
  }
  function lessonHint(){
    const crab=s.enemies.find(e=>e.training),item=kind=>s.items.find(a=>a.kind===kind&&!a.gone)
    const hint=(step,key,text,control,target)=>{
      if(s.keyboard&&keyboardGuide[s.lesson]&&!(s.lesson==='practice'&&s.reload))text=keyboardGuide[s.lesson]
      return {step,key,text,control,target}
    }
    switch(s.lesson){
      case 'move':return hint(1,'move','向上拖动左摇杆','left')
      case 'aim':return hint(2,'aim','轻推右摇杆，瞄准机械蟹','right',crab)
      case 'fire':return hint(3,'fire','推到外圈，按住开火','right',crab)
      case 'practice':return hint(3,'fire',s.reload?'自动装填中':'推右摇杆，试射一发','right')
      case 'reload':return hint(4,'reload','点换弹，补满弹匣','reload')
      case 'loading':return hint(4,'loading','装填中，等待进度环转满','loading')
      case 'drop':return hint(5,'drop','拖动左摇杆，靠近氧气泡','left',item('bubble'))
      case 'approach':return hint(6,'approach','向前游到橙色拦网','left',{x:195,y:s.startY-731})
      case 'dash':return hint(6,'dash',dashHint(),'dash',{x:195,y:s.startY-731})
      case 'cache':{
        const a=lessonSupply()
        if(a?.kind==='buff')return hint(7,'cache','游近拾取随机补给','left',a)
        if(a&&hypot(a.x-s.p.x,a.y-s.p.y)>wp[s.guns[s.weapon]].range)return hint(7,'cache','游近宝箱','left',a)
        return hint(7,'cache',s.keyboard?'左键射击，打开宝箱':'推右摇杆，射击宝箱','right',a)
      }
      case 'equip':return hint(8,'equip','点枪格，切换自带的步枪','gun1')
      case 'burst':return hint(9,'fire','推住右摇杆，步枪连射','right',s.enemies.find(e=>e.hp>0))
      case 'fight':return hint(9,'fight','边游边射，向两侧躲开冲撞','both')
      case 'tank':return hint(10,'tank','靠近蓝色氧气瓶，回满氧气','left',item('tank'))
      case 'exit':return hint(11,'exit','游进中途补给舱，完成投递','left',s.goal)
    }
  }
  function nav(){
    const p=s.p
    if(s.sea)return s.sea.locate(p)
    const d=clamp(s.startY-p.y,0,s.route.length)
    return {d,remain:s.route.length-d}
  }
  function current(m){
    const {ux,uy}=m.axis,x=m.x-s.p.x,y=m.y-s.p.y,d=x*ux+y*uy
    return !m.rest&&d>0&&d<255&&Math.abs(x*uy-y*ux)<76
  }
  // 只在首次实际展示这段水道时打开教学卡。比逆流区提前 20 像素，沿边游也能学到。
  function introduceFan(inView){
    if(s.mode!=='play'||!s.pumps.length||s.hints&fanHintBit||s.optedOut||s.challenge||s.replay||
       s.lesson||s.dock.aboard||s.dock.call||s.boss?.active)return false
    const pump=s.pumps.find(m=>{
      const x=m.x-s.p.x,y=m.y-s.p.y,d=x*m.axis.ux+y*m.axis.uy
      return d>0&&d<275&&Math.abs(x*m.axis.uy-y*m.axis.ux)<110&&(!inView||inView(m))&&s.sea.locate(s.p).edge===m.axis
    })
    if(!pump)return false
    s.fanFocus={pump,start:s.clock}
    s.hints|=fanHintBit;save('hints',s.hints)
    s.mode='fan';controlsOff();music()
    return true
  }
  function optionalTip(cacheInView){
    if(s.lesson||s.optedOut)return null
    const {remain}=nav()
    if(nearNet()&&!s.p.dash)return {bit:1,key:'dash',text:dashHint()}
    if(remain<228)return {bit:2,key:'exit',text:'游进绿色舱门，补满氧气并存档'}
    if((!(s.hints&32)||s.tipLeft>0&&s.tipKey==='barrel')&&s.barrels.some(b=>!b.gone&&hypot(b.x-s.p.x,b.y-s.p.y)<208&&Math.abs(b.x-s.p.x)<162&&visible(b)))return {bit:32,key:'barrel',text:'敌我攻击都能引爆红桶，远离红圈'}
    if(!(s.hints&chestHintBit)||s.tipLeft>0&&s.tipKey==='loot'){
      if(s.items.some(a=>arsenal.isChest(s,a)&&hypot(a.x-s.p.x,a.y-s.p.y)<180&&visible(a)&&(!cacheInView||cacheInView(a))))return {bit:chestHintBit,key:'loot',text:'射击宝箱，游近拾取随机补给'}
    }
    return null
  }
  function getHint(cacheInView){
    if(s.boss&&s.boss.active)return null
    if(s.lesson&&['ready','play'].includes(s.mode))return lessonHint()
    if(s.mode!=='play')return null
    const h=optionalTip(cacheInView)
    if(!h)return null
    if(s.hints&h.bit)return s.tipLeft>0&&s.tipKey===h.key?h:null
    s.tipLeft=2.8;s.tipKey=h.key;s.hints|=h.bit;save('hints',s.hints)
    return h
  }
  function tick(dt){
    if(s.cinema?.step(dt))return
    s.clock+=dt
    if(s.mode==='rogue'){
      if(s.adBusy&&s.demoDone)s.demoTime=Math.max(0,s.demoTime-dt)
      return
    }
    if(s.mode==='play'&&s.rogue?.free&&!s.dock.call){rogue.start();return}
    if(s.mode==='transit'){
      docking.transit(dt)
      if(s.transit>=1-1e-8)skipTransit()
      return
    }
    if(s.adBusy&&s.demoDone)s.demoTime=Math.max(0,s.demoTime-dt)
    if(s.mode==='win'||s.mode==='lost'){docking.settle();return}
    if(s.mode==='ready'){
      s.noticeTime=Math.max(0,s.noticeTime-dt)
      // 单独试打的待机画面只让星灯呼吸，不开启咬合或计时。
      if(s.lure?.stage==='bait')s.lure.age+=dt
    }
    if(s.mode!=='play'&&s.mode!=='ready')return
    if(s.secret?.door){shrimpRoom.cross(s,dt);return}
    // 战后对讲不消耗氧气、无敌时间或通关计时，掉落物等玩家恢复操作后再拾取。
    if(s.dock.call){docking.tickCall(dt);return}
    // 出发前的通信在潜艇靠稳后开始。
    if(awaitingRadio()&&s.dock.photoIntro>=0){
      const d=s.dock,scene=(s.level===10?teaStory.shots:photoStory.intro)[d.photoIntro],before=d.introAge
      if(d.waitForPlay)return
      d.introAge+=dt
      ;(s.level===10?teaStory.phrase(teaStory.intro[d.photoIntro]):voice.intro(scene)).play(d.introAge,dt,sound)
      for(const [at,id] of scene.cues||[])if(before<at&&d.introAge>=at)sound(id)
      const span=scene.seconds||(d.photoIntro===0&&d.playFromStart?4.75:0)
      if(d.autoIntro&&span&&d.introAge>=span)advanceScene()
      return
    }
    const dock=s.dock
    if(dock.autoRadio&&(s.boss?.active||lure.busy(s.lure)))dock.autoRadio=0
    if(dock.arrival===1&&(awaitingRadio()||dock.autoRadio&&!s.noticeTime&&!s.findLeft)){
      const phrase=voice.radio(s)
      dock.radio+=dt
      phrase.play(dock.radio,dt,sound)
      // 完整显示后再停两秒。移动前已读出的文字和像素音不重放，暂停、升级弹窗时不计时。
      if(dock.autoRadio&&phrase.count(dock.radio-dt)===phrase.letters.length){
        dock.autoRadio-=dt
        if(dock.autoRadio<1e-8){
          if(dock.reply)dock.autoRadio=0
          else{dock.reply=true;dock.radio=0;dock.autoRadio=2}
        }
      }
    }
    if(docking.launch(dt)||s.mode==='ready')return
    if(s.fatalHit&&s.air>0)s.fatalHit=null
    if(s.lure&&lure.tick(s,dt,lureActions))return
    if(s.dock.queuedDash){s.dock.queuedDash=false;dash()}
    if(s.dock.queuedShot&&!s.p.dash){s.dock.queuedShot=false;shoot()}
    for(const k of ['findLeft','tipLeft','noticeTime','attackDelay','pickupTime','flash','knock','breakTime','hitSound','critSound'])s[k]=Math.max(0,s[k]-dt)
    impact.age(dt)
    const p=s.p
    // 先统一护盾时间，再结算首领和小怪，确保同帧攻击共用同一个无敌窗口。
    p.shield=Math.max(0,p.shield-dt);p.deflect=Math.max(0,p.deflect-dt)
    const boss=s.boss
    if(boss){
      if(boss.state==='waiting')boss.clock+=dt
      if(boss.state==='dead')boss.release=Math.max(0,(boss.release||0)-dt/1.05)
    }
    // 换阶段只暂停关卡计时、自然耗氧和敌方攻击，玩家照常行动。
    const shifting=boss&&boss.state==='shift'
    if(boss&&boss.active){
      if(!encounter.step(dt)){
        if(boss.state==='dead'&&s.route.finale&&!s.cinema?.canEnd()&&!s.challenge){controlsOff();docking.openCall('gate')}
        return
      }
      if(s.air<=0){finish(false);return}
    }
    const hold=waiting(),free=shifting||hold||s.lesson&&!['fight','tank','exit'].includes(s.lesson)&&!s.mx&&!s.my&&!p.dash
    if(!free)s.elapsed+=dt
    s.protected=!s.secret?.inside&&inside(s.home,p.x,p.y)
    if(s.protected||s.secret?.trial)s.air=100
    else if(!free&&!((s.level===9||s.level===17)&&boss?.state==='dead'))spendAir(dt*s.route.drain*s.gear.drain*(boss?.active&&boss.tea ? .52 : 1))
    if(!s.air){finish(false);return}
    p.inv=Math.max(0,p.inv-dt);p.boost=Math.max(0,p.boost-dt)
    for(let k=0;k<s.cd.length;k++)s.cd[k]=Math.max(0,s.cd[k]-dt-1e-10)
    if(!shifting&&!s.dock.aboard&&!s.shooting&&s.guns[s.weapon]===5){
      s.charge+=dt
      if(s.charge>=arsenal.chargeTime-1e-9)s.charge=arsenal.chargeTime
    }
    if(!shifting&&!hold)for(const key in s.buffs){
      if((s.buffs[key]-=dt)<=1e-9)delete s.buffs[key]
    }
    tickReload(dt)
    for(const m of s.pumps){
      m.rest=Math.max(0,m.rest-dt)
      if(m.rest)continue
      m.phase+=dt
      if(!p.dash&&current(m)){
        const d=-dt*(m.force+7*Math.sin(m.phase*4))*(s.gear.mods.includes('current')?1-plugins.current/100:1)
        slide(p,d*m.axis.ux,d*m.axis.uy)
      }
    }
    if(p.dash>0){
      const d=s.dashRules.speed*Math.min(dt,p.dash)
      slide(p,Math.cos(p.dir)*d,Math.sin(p.dir)*d,true);p.dash=Math.max(0,p.dash-dt)
      fauna.wake(s,sound)
    }else{
      const v=swimSpeed(s.level,boss?.active)*(s.gear.speed??1)*boost('speed')*dt
      if(!hold){
        slide(p,s.mx*v,s.my*v)
        if(boss?.cast?.move==='gaiwan')teaBattle.confine(boss,p)
        if(s.lesson==='move'&&Math.abs(p.x-195)>49)p.x=clamp(p.x,146,244)
      }
      if(s.shooting)shoot()
    }
    if(s.level>=5&&s.level<10&&!s.challenge&&!boss?.active){
      const fraction=nav().d/s.route.length
      // 万籁井的第三次快门留到万响落败，最后一张留给投递员。
      const remaining=16-(s.level-5)*3-Number(fraction>.19)-Number(fraction>.47)-Number(s.level!==9&&fraction>.76)
      if(remaining<s.dock.remaining){
        s.dock.remaining=remaining;s.dock.photoAt=s.clock;sound('shutter')
      }
    }
    if(s.secret?.inside){
      // 保持原武器的换弹、弹道和射速，洞外战斗、探索以及里程奖励不随洞内坐标推进。
      secrets.tick(s,dt,sound)
      for(const item of s.items)collect(item,dt)
      bulletStep(dt)
      s.effects=s.effects.filter(f=>(f.life-=dt)>0)
      return
    }
    if(!hold&&!boss?.active&&s.sea?.hazards)s.sea.hazards(s,dt,hurt,slide,free?null:sound)
    if(s.sea&&(s.mx||s.my)){
      s.lookX+=(s.mx-s.lookX)*dt*4.1;s.lookY+=(s.my-s.lookY)*dt*4.1
    }
    if(s.exploration){
      s.exploration.visit()
      for(const b of s.sea.branches)if(!b.visited&&hypot(b.room.x-p.x,b.room.y-p.y)<70){
        b.visited=true
        if(b.reserve)b.reserve.hidden=false
      }
    }
    if(s.secret)secrets.tick(s,dt,sound)
    const gateNow=boss&&boss.state==='waiting'&&nav().remain<=535
    const arrived=(!boss||boss.state==='dead')&&inside(s.goal,p.x,p.y)
    if(s.rogue&&!s.chamber&&!s.previewLure&&rogue.step(nav().d,dt,gateNow||arrived))return
    if(gateNow){
      rogue.gate()
      if(s.route.parAtBoss&&s.approachTime==null&&!s.previewBoss){
        s.approachTime=s.elapsed;s.approachRevives=s.revives
      }
      s.atBossGate=false
      encounter.enter();lure.approach(s,sound);return
    }
    if(s.lure&&lure.approach(s,sound)){off();return}
    if(s.pluginPickup&&!boss?.active&&hypot(p.x-s.pluginPickup.x,p.y-s.pluginPickup.y)<=34*s.gear.magnet){
      earnPlugin(1)
      effect('pop',s.pluginPickup.x,s.pluginPickup.y,'#ffdc73',.5,52)
      s.pluginPickup=null
    }
    if(boss?.mailDrop&&boss.state==='dead'&&!s.crabMail){
      const mail=boss.mailDrop
      if(hypot(p.x-mail.x,p.y-mail.y)<=29*s.gear.magnet&&account.takeCrabMail()){
        syncGuide();s.cacheMask|=crabMailBit;boss.letterUnlocked=true
        notice('稀有藏品「未送达的信」已入柜',2.5)
        sound('pickup');effect('pop',mail.x,mail.y,'#ffdc73',.45,44)
      }
    }
    if(boss?.lampDrop&&boss.state==='dead'&&!s.queenDrop){
      const lamp=boss.lampDrop
      if(hypot(p.x-lamp.x,p.y-lamp.y)<=29*s.gear.magnet&&account.takeQueenDrop()){
        syncGuide();boss.lampUnlocked=true
        notice('熄灭的夜灯',4,'readLampNow')
        sound('pickup');effect('pop',lamp.x,lamp.y,'#a6ffef',.45,44)
      }
    }
    if(arrived){finish(true);return}
    s.protected=inside(s.home,p.x,p.y);if(s.protected)s.air=100
    powder.step(dt)
    if(s.air<=0){finish(false);return}
    lessonStep()
    for(const item of s.items)collect(item,dt)
    if(boss&&boss.active)s.items=s.items.filter(a=>!a.gone&&a.age<15)
    bulletStep(dt)
    if(!encounter.canFight())return
    if(!hold){dartStep(dt);for(const e of s.enemies)enemyStep(e,dt)}
    s.enemies=s.enemies.filter(e=>e.hp>0)
    s.effects=s.effects.filter(f=>(f.life-=dt)>0)
    if(s.air<=0){finish(false);return}
    // 同帧的受击、补给和应急氧气囊都结算后再报警。用战斗时间逐声触发，暂停或补氧即停。
    if(s.air>=10||!s.sound||s.chamber){
      s.lowAlarm=s.lowPulse=0
    }else if((s.lowAlarm-=dt)<=0){
      sound('low')
      s.lowPulse=(s.lowPulse+1)%3
      s.lowAlarm=s.lowPulse?.16:s.air<5?.61:1.1
    }
  }
  // 仅供离线模拟脚本指定起点。正式入口按原有登录、教学与关卡解锁流程出发。
  if(env.previewRun&&env.studioStart)s.secretPreview=kind=>secrets.preview(s,kind)
  if(env.rogueStart&&!env.lobby&&!env.wx){
    const {level,mode}=env.rogueStart
    s.unlocked=mode==='stage'?routes.length-1:Math.max(s.unlocked,level)
    // 手机端从第一关试玩时，照常走教学直道，完成教学后再按本章进度升星。
    if(!(env.stagePreview&&level===0&&s.guide)){s.guide=false;s.taught=11;s.intros=127;s.chosen=true}
    reset(level,false,false,'ready',mode)
  }else if(env.tutorial)reset(0,!!load('guide')||!!s.unlocked)
  else reset(clamp(Math.floor(+load('last')||0),0,s.unlocked))
  return Object.assign(s,{finishOpening,rogueInput:rogue.input,harborMusic,refreshMusic:music,cleanRun,immunity,canFight:encounter.canFight,canRetryBoss,retryBoss,next,skipTransit,pierSound:docking.pierSound,replayFinale:docking.showFinale,advancePier:docking.advancePier,skipFinale:docking.skipFinale,visible,progress:(i=s.level,live=true)=>progress(s,i,live),reset,begin,awaitingRadio,advanceRadio,aim,off,move,choose,optIn,understood,nav,canReload,reloadDuration,nearNet,dash,tick,pause,resume,controlsOff,notice,toggle,skip,training,reloadGun:()=>reloadGun(false),getHint,introduceFan,revive,closeDemo,click:()=>sound('click')})
}
module.exports=createDive
module.exports.dashRules=Object.freeze({...dashRules})
