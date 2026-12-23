'use strict'
const armed=require('./armed')
const {createImpact,shotDamage,swimSpeed}=require('./impact')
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
const {loadAlbum,placeRelics,refreshSupplies,progress,crabMailBit}=require('./collection')
const {routes,layout,units,inside,base}=require('./voyage')
// 子弹擦过背包和脚蹼不算受伤，贴身碰撞和地形继续用角色外轮廓。
const bulletRadius=9
// 无敌从按下的那一帧开始，位移结束后保留短暂保护，避开弹幕边缘。
const fanStop=6,fanHintBit=64 // 老存档的 4 只代表见过旧水流短提示。
const dashRules={cost:3,duration:.22,grace:.12,cooldown:3,speed:500}
function createDive(env){
  const W=390,endY=112,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hypot=Math.hypot
  const weapons=['铆钉枪','潮汐步枪','穿甲枪','声爆炮'],colors=['#ffbf50','#6effcf','#88dbff','#da9dff']
  const keyTips=['按 R 换弹，打空自动装填','按住左键连射，每秒 12 发','单击左键，贯穿重甲','单击左键，爆心伤害最高']
  const tips=['点换弹补满，打空自动装填','推住连射，每秒 12 发','可贯穿重甲和多个目标','一推一发，爆心伤害最高']
  const capacity=[12,100,10,8],account=profile(env),{save,load}=account
  const cadence=[1/5,1/12,.36,.88],salvage=[12,42,3,3]
  const localDash={...dashRules,get cost(){return dashRules.cost/s.gear.tank}}
  const s={W,endY,fanStop,bulletRadius,account,readLayout:account.readLayout,saveLayout:account.saveLayout,bossRecords:account.records(),dashRules:localDash,keyboard:!!env.desktop,numbers:env.read('port-numbers')!=='off',sonic,cadence,weapons,colors,tips,capacity,routes,units,clock:0,sound:env.read('port-sound')!=='off',
    music:load('music')!=='off',guide:load('guide')!=='off',guideCheck:true,optedOut:load("skip")==="yes",
    taught:+load('taught')||0,intros:+load('intros')||0,album:loadAlbum(load),
    hints:+load('hints')||0,
    unlocked:clamp(Math.floor(+load('open')||0),0,routes.length-1),
    bests:routes.map((_,i)=>+load(bestKey(i))||0),stamps:routes.map((_,i)=>+load('stamps'+i)||0)}
  env.audioPreferences?.(s.sound,s.music)
  const sound=k=>{if(s.sound&&env.sound)env.sound(k)}
  // 从暂停页回港仍保留航程状态，按当前所在的界面选曲。
  let inHarbor=false
  function music(){
    const track=inHarbor?'harbor':s.boss?.active?'battle':'tide'
    env.music?.(s.music&&(inHarbor||s.mode==='play'),track)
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
    s.bossMet=routes.map((_,i)=>account.metBoss(i))
    s.queenDrop=account.hasQueenDrop()
    if(s.queenDrop&&s.boss)s.boss.lampDrop=null
    s.crabMail=account.hasCrabMail()
    if(s.crabMail){
      s.album[crabLevel]|=crabMailBit
      if(s.boss)s.boss.mailDrop=null
    }
  }
  syncGuide()
  function earnPlugin(i){
    // 独立审关可检查拾取效果，不能向登录档发放奖励。
    if(!workshop.grant(s,i)&&!(env.previewRun&&s.previewRun&&!s.replay&&!s.challenge))return
    s.pluginToast={...workshop.plugins[i],until:s.clock+(i===2?5:2.5)}
    sound('pickup')
  }
  function recordBoss(seconds){
    if(s.level===4)earnPlugin(2)
    account.defeated(s.level,seconds)
    s.bossRecords=account.records()
    s.bossMet[s.level]=true
  }
  const impact=createImpact(s,sound,effect)
  const encounter=createEncounter(s,{sound,music,notice,hurt,controlsOff,effect,recordBoss,random:env.random||Math.random})
  const docking=createDocking(s,sound)
  const powder=createExplosives(s,{damage,hurt,effect,sound,blocked,visible})
  s.rescue=createRescue(s,env,refill)
  account.beforeChange=()=>s.exploration?.flush()
  account.onChange=kind=>{
    s.unlocked=clamp(Math.floor(+load('open')||0),0,routes.length-1)
    s.bests=routes.map((_,i)=>+load(bestKey(i))||0)
    s.stamps=routes.map((_,i)=>+load('stamps'+i)||0)
    s.album=loadAlbum(load);s.bossRecords=account.records();syncGuide()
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
  }
  function next(){
    if(s.challenge||s.mode!=='win'||s.level+1>s.unlocked)return
    reset(s.level+1)
    s.mode='transit';s.transit=0
  }
  function skipTransit(){
    if(s.mode!=='transit')return
    // 跳过海沟时只切断航行声，让靠泊和后续对讲各自在画面到位时播放。
    if(s.level===3&&s.transit>0&&s.transit<1-1e-8)env.stopSound?.('subVoyage')
    s.transit=1;s.mode='ready';s.screenStart=s.clock
  }
  function reset(level=s.level,replay=false,challenge=false){
    if(s.adBusy||!Number.isInteger(level)||level<0||level>s.unlocked)return
    const previewRun=!!(env.previewRun||env.explicitStage||env.bossPreview||env.dockPreview||env.tutorial)
    if(challenge&&(replay||previewRun||!workshop.cleared(s,level)))return false
    s.challenge=!!challenge;s.previewRun=previewRun;s.reserveUsed=false;s.earned=0
    s.gear=workshop.loadout(s,challenge||replay||previewRun)
    s.oldChallenge=challenge?workshop.stats(s)[level]?.bestChallengeMs||0:0
    s.rescue.discard()
    if(s.exploration)s.exploration.flush()
    const route=routes[level],startY=endY+route.length
    Object.assign(s,{gameVersion:version,runId:'',retries:0,dashes:0,criticals:0,damageDealt:0,bossDamage:0,shotCounts:[0,0,0,0],
      retriedBoss:false,breakTime:0,hitSound:0,critSound:0,hitNumbers:[],findLeft:0,findName:'',lesson:'',replay,catchup:level===0&&!replay&&s.guide&&s.taught<11,tipKey:'',tipLeft:0,mode:'ready',level,route,startY,best:s.bests[level],elapsed:0,approachTime:null,approachRevives:0,atBossGate:false,air:100,revives:0,protected:true,adBusy:false,adStatus:'',rewardType:env.reward?env.reward.type:'demo',darts:[],screenStart:s.clock,hits:0,kills:0,bonus:0,arrivalAir:0,
      weapon:0,salvaged:0,ammo:[12,0,0,0],owned:[true,false,false,false],reload:0,cd:[0,0,0,0],nets:0,bubbles:0,tanks:0,fired:0,
      p:{x:195,y:startY,r:13,angle:-Math.PI/2,face:-Math.PI/2,inv:0,dash:0,boost:0,shield:0,deflect:0},goal:{x:195,y:endY},
      shots:[],effects:[],enemies:[],items:[],walls:[],pumps:[],notice:'',noticeTime:0,noticeAction:'',seen:{},medals:[],record:false,
      timeLow:11,flash:0,aimLock:false,knock:0,hint:null,lastGun:-1,pickupTime:0,attackDelay:0})
    if(challenge)s.catchup=false
    layout(s);placeRelics(s);placePowder(s);encounter.setup()
    // 插件不占藏品位或固定补给位，旧存档和复活快照沿用原有物品顺序。
    const hunt=level===2&&!challenge&&!replay&&(!previewRun||env.previewRun)
    s.pluginToast=null;s.fanFocus=null
    s.gatePlugin=hunt&&!workshop.unlocked(s,0)
    s.pluginPickup=hunt&&!workshop.unlocked(s,1)?s.sea.at(s.sea.data.pumps[0]-314):null
    s.home.station=level;s.home.name=route.from
    s.goal.station=level+1;s.goal.name=route.to
    docking.reset()
    s.transit=1;s.previewBoss=!!(s.boss&&env.bossPreview===level+1)
    s.gatePreview=!!(s.keyboard&&s.previewBoss&&env.gatePreview)
    s.dockPreview=!!(s.keyboard&&level===2&&env.dockPreview&&!s.previewBoss)
    s.lookX=s.home.ux;s.lookY=s.home.uy
    if(s.dockPreview){
      // 本地审关直接从蟹不让战后的水道开始，仍要亲自游进潜艇。
      s.boss.state='dead';s.boss.hp=0
      s.p.x=s.goal.x;s.p.y=s.goal.y+172;s.p.angle=s.p.face=-Math.PI/2
      s.lookX=0;s.lookY=-1;s.protected=false
    }else if(s.gatePreview){
      // 电脑审关从瓶前起步，便于验证正常入场和补氧，使用临时进度。
      s.p.x=s.boss.cx;s.p.y=s.boss.cy-s.boss.dir*334;s.lookX=0;s.lookY=s.boss.dir
      s.p.angle=s.p.face=s.boss.dir*Math.PI/2
      s.air=60;s.protected=false;s.owned[1]=true;s.ammo[1]=capacity[1];s.weapon=1
    }else if(s.previewBoss)encounter.enter(true)
    s.exploration=createExploration(s,load,save);controlsOff();music()
    if(!challenge&&!level&&(!s.chosen&&!load('guide')&&!s.unlocked&&!replay||env.tutorial&&replay&&!s.chosen)){s.mode='intro';s.guideCheck=true}
    else if(!challenge&&!level&&(replay||s.guide&&!s.taught))lesson('move')
    if(!replay&&!challenge)save('last',s.level)
    return true
  }
  function canRetryBoss(){
    return !s.challenge&&s.mode==='lost'&&!!s.boss?.active&&!s.adBusy&&!s.rescue.phase
  }
  function retryBoss(){
    if(!canRetryBoss())return false
    s.retries++
    s.rescue.discard()
    // 首领战把外部航道冻结在 route 中。取回原物件，保留探索、已捡藏品和本次实际用时。
    const world=s.boss.route
    s.items=world.items;s.enemies=world.enemies
    encounter.setup()
    const b=s.boss,angle=b.dir*Math.PI/2
    s.p={x:b.cx,y:b.cy-b.dir*235,r:s.p.r,angle,face:angle,inv:0,boost:0,dash:0,shield:0,deflect:0}
    Object.assign(s,{mode:'ready',retriedBoss:true,breakTime:0,hitNumbers:[],atBossGate:true,screenStart:s.clock,air:100,timeLow:11,protected:false,
      lookX:0,lookY:b.dir,knock:0,flash:0,noticeTime:0,findLeft:0,tipLeft:0,adStatus:'',
      ammo:capacity.slice(),weapon:1,shots:[],effects:[],darts:[],attackDelay:0,reload:0,pickupTime:0,lastGun:-1})
    s.owned.fill(true);s.cd.fill(0)
    controlsOff();music();sound('oxygen')
    return true
  }
  function optIn(yes){
    if(s.mode!=='intro')return
    s.mode='ready';s.chosen=true;sound('click')
    s.optedOut=!yes
    if(!s.replay){save('skip',yes?'no':'yes');s.guide=yes;s.catchup=yes;save('guide',yes?'on':'off')}
    if(yes)lesson('move')
    else s.catchup=false
  }
  function understood(){
    if(s.mode==='fan'){
      if(s.pluginToast?.until>s.fanFocus.start)s.pluginToast.until+=s.clock-s.fanFocus.start
      s.fanFocus.until=s.clock+5
    }else if(s.mode!=='weapon')return
    controlsOff();s.mode='play';music();sound('click')
  }
  function off(){s.shooting=false;s.aiming=false;s.aimLock=false}
  function controlsOff(){s.mx=s.my=0;off();s.left=s.right=null;s.dock.queuedDash=s.dock.queuedShot=false}
  // 普通出发由两次确认推进。试打首领、门口重试和登艇预览沿用直接操作。
  function awaitingRadio(){
    if(s.dock.call)return (s.mode==='play'||s.mode==='win')&&s.dock.call.age>=0
    return s.mode==='ready'&&!s.atBossGate&&!s.previewBoss&&!s.dockPreview
  }
  function advanceRadio(){
    if(!awaitingRadio()||s.dock.arrival<1)return
    if(s.dock.call){docking.advanceCall();sound('click');return}
    if(s.dock.reply){begin();return}
    s.dock.reply=true;s.dock.radio=0;sound('click')
  }
  function begin(){if(s.mode==='ready'){
    if(!s.runId)s.runId=account.runId()
    s.mode='play';s.noticeTime=0;sound(s.boss&&s.boss.active?'bossCall':'start');music()
  }}
  function pause(quiet=false){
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
    if(!s.replay&&n===11){s.hints|=2;save('hints',s.hints)}
    s.noticeTime=0;s.notice=''
    if(['aim','reload','equip','dash'].includes(step)){off();sound('click')}
    if(step==='aim')s.p.angle=s.p.face=-Math.PI/2
  }
  function canReload(){
    return s.weapon===0&&s.ammo[0]<12&&!s.reload&&(!s.lesson||['reload','fight','tank','exit'].includes(s.lesson))
  }
  function reloadGun(auto=false){
    if(s.dock.call||s.mode!=='play'||s.weapon!==0||s.reload>0||s.ammo[0]===capacity[0])return false
    if(!auto&&!canReload())return false
    s.reload=1.2*s.gear.reload;sound('load')
    if(!auto&&s.lesson==='reload')lesson('loading')
    return true
  }
  function move(x,y){
    if(s.dock.call||s.mode!=='ready'&&s.mode!=='play')return
    const d=hypot(x,y);if(d>.025)begin()
    const scale=Math.max(1,d);s.mx=x/scale;s.my=y/scale
    if(d>.025&&!s.p.dash&&!waiting()){s.p.face=Math.atan2(y,x);if(!s.aiming)s.p.angle=s.p.face}
  }
  function aim(x,y,d){
    if(s.dock.call||s.mode!=='play'&&s.mode!=='ready')return
    if(s.lesson&&!['aim','fire','practice','burst','fight','tank','exit'].includes(s.lesson))return
    if(d<=18){s.shooting=false;s.aimLock=false}
    s.aiming=d>=8
    if(s.aiming)s.p.angle=Math.atan2(y,x)
    if(s.aiming&&(s.lesson==='aim'||s.lesson==='fire')){
      const target=s.enemies.find(e=>e.training)
      if(target){
        const a=Math.atan2(target.y-s.p.y,target.x-s.p.x)
        if(Math.cos(s.p.angle-a)>.93){s.p.angle=a;if(s.lesson==='aim')lesson('fire')}
      }
    }
    if(d>=30&&!s.aimLock&&!s.shooting&&!s.p.dash){begin();s.shooting=true;shoot()}
  }
  function choose(k){
    if(s.dock.call)return
    if(s.lesson&&!['fight','tank','exit'].includes(s.lesson)){
      if(s.lesson==='equip'&&k===1&&s.ammo[1]){off();s.weapon=1;lesson('burst');sound('click')}
      return
    }
    if(s.right||s.shooting||!Number.isInteger(k)||k<0||k>3||!['ready','play'].includes(s.mode))return
    if(k&&!s.ammo[k]){
      sound('empty');notice(weapons[k]+(s.owned[k]?'弹药已耗尽':'需要在途中拾取'),1.55);return
    }
    off();s.weapon=k;sound('click');notice(weapons[k]+' · '+(s.keyboard?keyTips:tips)[k],1.6)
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
    s.air-=points/s.gear.tank
    if(s.air<=10&&!s.reserveUsed&&s.gear.mods.includes('reserve')){
      s.reserveUsed=true
      const gain=8/s.gear.tank
      s.air+=gain
      if(s.air>0){
        sound('oxygen');effect('pop',s.p.x,s.p.y,'#6efbf2',.5,55)
        effect('text',s.p.x,s.p.y,'#a4ffec',1.5,14,{text:'应急氧气囊 +'+Number(gain.toFixed(1))+'%'})
      }
    }
    s.air=Math.max(0,s.air)
  }
  function dash(){
    const p=s.p
    if(s.dock.call||!['ready','play'].includes(s.mode))return
    if(s.lesson&&!['dash','fight','tank','exit'].includes(s.lesson))return
    if(!encounter.canFight())return
    const {cost,duration,grace,cooldown}=s.dashRules
    if(p.boost>0||s.air<=cost){sound('empty');notice(s.air<=cost?'氧气不足，冲刺消耗 '+Number(cost.toFixed(1))+'%':'冲刺冷却中',.8);return}
    begin()
    if(s.dock.aboard){s.dock.queuedDash=true;return}
    spendAir(dashRules.cost);p.dash=duration;p.boost=cooldown;s.dashes++
    p.shield=duration+grace;p.deflect=0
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
  function damage(e,n,shot,owner='player'){
    if(e.hp<=0||n<=0)return
    const crit=shot&&impact.combo(e)
    if(shot)n=impact.power(e,n,crit,shot.k)
    // 飘字表示这一击的威力。残血只限制实际扣血，不把暴击缩成最后 1 点。
    if(crit)s.criticals++
    s.damageDealt+=Math.min(n,e.hp)
    e.hp=Math.max(0,e.hp-n)
    impact.strike(e,shot,n,crit,false)
    if(shot&&shot.k!==3&&e.hp>0&&!e.training&&!e.brace){
      // 硬直有独立冷却，连射不能永久打断敌人。冲锋的计时照走，不延长扑击。
      e.stagger=e.elite?.055:crit?.145:.105
      e.brace=.46
    }
    if(e.hp<=0){
      if(e.training&&(s.lesson||s.catchup)){
        if(s.lesson||s.taught<4)lesson(s.reload>0||s.ammo[0]===12?'practice':'reload')
        else if(s.taught<5)lesson('drop')
      }
      s.kills++
      // 只记录玩家直接击败或亲手引爆的敌人。与复活、结算和首领清场解耦。
      if(owner==='player'&&!e.training&&!s.replay&&!s.previewBoss&&!s.dockPreview&&account.defeatEnemy(e.type)){
        s.enemyCounts[e.type]++
      }
      if(e.group>=0&&!s.enemies.some(a=>a.hp>0&&a.group===e.group)){
        for(const item of s.items)if(item.hidden&&item.group===e.group){item.hidden=false;notice('前方发现满氧瓶',1.6)}
      }
      sound('pop')
      s.items.push({kind:'bubble',x:e.x,y:e.y,age:0,amount:oxygen.reward(e),inCut:e.inCut,reinforcement:e.reinforcement})
      if(e.gun!=null){
        s.items.push({kind:'gun',gun:e.gun,x:e.x,y:e.y,amount:salvage[e.gun],age:0,dropped:true,
          inCut:e.inCut,reinforcement:e.reinforcement})
      }
      for(let i=0;i<10;i++)effect('spark',e.x,e.y,i%2?'#ffca62':'#aaffef',.37+(i%4)*.06,2+i%3,{a:i*2.4,v:60+i*6})
    }
  }
  function stopPump(m){
    if(m.rest>0)return
    m.rest=fanStop;sound('net');notice('阀门已关闭 · 水流暂停 '+fanStop+' 秒',1.5)
    effect('pop',m.x,m.y,'#5fffeb',.5,68)
  }
  function hitBoss(n,shot){
    const b=s.boss
    if(!b?.active||n<=0||!encounter.canFight())return
    const crit=impact.combo(b)
    n=impact.power(b,n,crit,shot.k)
    const dealt=encounter.hit(n)
    if(dealt){
      s.damageDealt+=dealt;s.bossDamage+=dealt
      if(crit)s.criticals++
      impact.strike(b,shot,n,crit,true)
    }
  }
  function shock(shot){
    const {x,y}=shot
    powder.wave({x,y},sonic.radius,'player')
    effect('wave',x,y,colors[3],.4,sonic.radius);effect('wave',x,y,'#f6d9ff',.27,sonic.radius*.64)
    for(const e of s.enemies){
      const power=blastDamage(hypot(e.x-x,e.y-y))
      if(!power||!visible(e))continue
      damage(e,power,shot);e.rounds=0;e.freeze=Math.max(e.freeze,.3+power/sonic.peak*.9);e.state='rest';e.wait=.4
    }
    const boss=s.boss
    if(boss&&boss.active)hitBoss(blastDamage(Math.max(0,hypot(boss.x-x,boss.y-y)-boss.r)),shot)
    for(const m of s.pumps)if(hypot(m.x-x,m.y-y)<sonic.radius)stopPump(m)
  }
  function shoot(){
    if(s.dock.aboard){s.dock.queuedShot=true;return}
    const {p,weapon:k}=s
    if(!encounter.canFight())return
    if(p.dash||s.aimLock||!s.ammo[k]||(!k&&s.reload>0)||s.cd[k]>0)return
    const a=p.angle
    s.ammo[k]--;s.flash=.068;s.fired++;s.shotCounts[k]++;sound(['nail','rifle','spear','wave'][k])
    s.cd[k]=cadence[k]
    if(!k&&!s.ammo[0])reloadGun(true)
    if(s.lesson==='practice'&&s.ammo[0])lesson('reload')
    if(s.lesson==='burst'&&k===1)lesson('fight')
    s.shots.push({x:p.x+Math.cos(a)*10,y:p.y+Math.sin(a)*10,r:[4,4,6,8][k],k,a,v:[515,630,765,415][k],
      distance:0,len:[340,395,495,245][k],hit:[]})
    if(k>=2||k&&!s.ammo[k]){s.aimLock=true;s.shooting=false}
    if(k&&!s.ammo[k]){s.weapon=0;notice(weapons[k]+'耗尽，已切回铆钉枪',1.7)}
  }
  function bulletStep(dt){
    for(const b of s.shots){
      const j=b.v*dt;b.x+=Math.cos(b.a)*j;b.y+=Math.sin(b.a)*j;b.distance+=j
      b.done=!base(s,b.x,b.y,b.r)||b.distance>b.len||s.walls.some(w=>!w.gone&&w.k!=='net'&&collide(b,w))
      if(!b.done)for(const m of s.pumps)if(!m.rest&&hypot(m.x-b.x,m.y-b.y)<m.r+b.r){stopPump(m);b.done=true;break}
      if(!b.done&&powder.strike(b,'player')&&b.k!==2)b.done=true
      if(!b.done)for(const e of s.enemies){
        const r=e.r+b.r,dx=b.x-e.x,dy=b.y-e.y
        if(e.hp<=0||Math.abs(dx)>r||Math.abs(dy)>r||dx*dx+dy*dy>r*r||b.hit.includes(e.id)||!visible(e))continue
        b.hit.push(e.id)
        if(b.k!==3)damage(e,shotDamage[b.k],b)
        if(b.k!==2){
          // 直接击中时以目标中心起爆，擦到的相邻单位按距离衰减。
          if(b.k===3){b.x=e.x;b.y=e.y}
          b.done=true;break
        }
      }
      const target=s.boss
      if(!b.done&&target&&target.active&&!b.hit.includes('boss')&&hypot(b.x-target.x,b.y-target.y)<=b.r+target.r){
        b.hit.push('boss')
        if(b.k!==3)hitBoss(shotDamage[b.k],b)
        b.done=b.k!==2
      }
      if(b.done&&b.k===3)shock(b)
      if(!encounter.canFight())return
    }
    s.shots=s.shots.filter(b=>!b.done)
  }
  function cleanRun(){return !s.hits&&!s.revives&&!s.retriedBoss}
  function hurt(amount){
    const p=s.p
    if(immunity()||s.protected){
      if(p.shield)p.deflect=.105
      return false
    }
    if(cleanRun()){s.breakTime=.6;sound('badgeBreak')}
    amount*=s.gear.armor??1
    spendAir(amount);s.hits++;p.inv=1.2;s.knock=.27
    sound('hurt');effect('leak',p.x,p.y,'#ff987f',.68,14,{amount:Number((amount/s.gear.tank).toFixed(1))})
    effect('pop',p.x,p.y,'#ff795a',.35,47);if(env.vibrate)env.vibrate()
    return true
  }
  function blocked(b){
    return !base(s,b.x,b.y,b.r)||s.walls.some(w=>!w.gone&&collide(b,w))
  }
  function enemyShot(b,dt){
    const step=Math.min(b.range,b.v*dt)
    b.x+=Math.cos(b.a)*step;b.y+=Math.sin(b.a)*step;b.life-=dt;b.range-=step
    if(!visible(b)){b.life=0;return}
    const p=s.p,dist=hypot(p.x-b.x,p.y-b.y),wall=blocked(b),barrel=!wall&&powder.strike(b,'enemy'),hit=!wall&&!barrel&&dist<bulletRadius+b.r
    if(!wall&&!barrel&&!hit&&b.range>0&&b.life>0)return
    b.life=0
    effect('enemyImpact',b.x,b.y,colors[b.gun],b.gun===3?.34:.21,b.gun===3?44:b.gun===2?23:16,{gun:b.gun,a:b.a})
    if(b.gun===3){
      powder.wave(b,44,'enemy')
      if(dist>44+p.r)return
      // 声爆碰壁后只伤及爆点这一侧的玩家。
      for(let i=1;i<6;i++)if(blocked({x:b.x+(p.x-b.x)*i/6,y:b.y+(p.y-b.y)*i/6,r:1}))return
      hurt(Math.max(1,Math.ceil(b.damage*(1-Math.max(0,dist-p.r-b.r)/44))))
    }else if(hit)hurt(b.damage)
  }
  function dartStep(dt){
    for(const b of s.darts){
      if(b.gun!=null){enemyShot(b,dt);continue}
      const speed=b.burst?200:178
      b.x+=Math.cos(b.a)*dt*speed;b.y+=Math.sin(b.a)*dt*speed;b.life-=dt
      if(!visible(b)){b.life=0;continue}
      if(blocked(b)||b.life>0&&powder.strike(b,'enemy'))b.life=0
      if(b.life>0&&hypot(b.x-s.p.x,b.y-s.p.y)<b.r+bulletRadius){hurt(b.burst?8:10);b.life=0}
      if(!b.burst&&b.life<=0)effect('venomHit',b.x,b.y,'#ff66bf',.21,16,{a:b.a})
    }
    s.darts=s.darts.filter(b=>b.life>0)
  }
  // 六发按出手时的玩家位置左右甩射，出膛后方向固定。末发到下一轮首发间隔一秒。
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
    e.state=e.rounds?'burst':'rest';e.wait=e.rounds?.1:1
  }
  const hostileActions={blocked,slide,sound}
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
      if(e.state==='burst'){e.state='patrol';e.rounds=0}
      return
    }
    const range=e.type===2,fast=e.type===3
    let dist=hypot(dx,dy)
    e.wait-=dt;e.phase+=dt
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
        e.state='rest';e.wait=.85;e.fireFlash=.16;sound('sting')
      }else if(sight&&dist<(fast?178:156)){
        e.state='rush';e.wait=(fast?.46:.61)-dt
        if(s.attackDelay<=0){sound('attack');s.attackDelay=.19}
      }else{
        const tx=sight?p.x:e.ox+Math.sin(e.phase*1.55+e.id)*(range?19:33),ty=sight?p.y:e.oy
        const sx=tx-e.x,sy=ty-e.y,l=Math.max(1,hypot(sx,sy)),v=(sight?(fast?108:e.elite?34:49):25)*dt
        slide(e,sx/l*v,sy/l*v)
      }
    }
    if(e.state==='rush'){
      const v=fast?410:e.elite?205:235
      if(slide(e,v*Math.cos(e.angle)*dt,v*Math.sin(e.angle)*dt)||powder.strike(e,'enemy')||e.wait<=0){e.state='rest';e.wait=fast?.72:1.22}
      dist=hypot(p.x-e.x,p.y-e.y)
    }
    if(dist<p.r+e.r){
      if(!hurt(e.elite?14:fast?10:8)||e.type===4)return
      e.state='rest';e.wait=1.55;e.rounds=0
      const away=Math.atan2(e.y-p.y,e.x-p.x)
      for(let j=0;j<13;j++)if(slide(e,Math.cos(away)*3.5,Math.sin(away)*3.5))break
    }
  }
  function refill(){
    if(s.challenge||s.mode!=='lost'||s.revives>=2)return
    s.revives++;s.air=100;s.darts=[];s.p.inv=3;s.p.dash=s.p.shield=s.p.deflect=s.p.boost=0
    s.mode='play';s.knock=0;s.hitNumbers.length=0;s.effects=[];controlsOff();music();sound('oxygen')
    effect('pop',s.p.x,s.p.y,'#72f8df',.55,70);notice('原地复活 · 满氧护盾已开启',2)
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
  function collect(item,dt){
    if(item.gone||item.hidden||item.inCut&&!visible(item))return
    const p=s.p,dist=hypot(p.x-item.x,p.y-item.y)/s.gear.magnet
    // 标准航程的补给固定，未入柜的藏品仍可在同一位置取得。
    if(item.extra&&dist<=(item.kind==='gun'?44:s.level>=3?42:34)&&!((s.album[s.level]|s.cacheMask)&item.extra.bit)){
      s.cacheMask|=item.extra.bit;s.findName=item.extra.name;s.findLeft=2.25
      s.findNumber=progress(s,s.level,true).found;sound('pickup')
    }
    if(item.kind==='relic'){
      if(dist<=34){
        item.gone=true;s.cacheMask|=item.bit
        const q=progress(s,s.level,true)
        s.findName=item.name;s.findLeft=2.25;s.findNumber=q.found
        sound('pickup');effect('pop',item.x,item.y,'#ffde78',.55,55)
      }
      return
    }
    if(item.dropped){
      item.age+=dt
      const k=item.gun
      if(item.age<.24||s.ammo[k]>=capacity[k])return
      if(dist>28){
        if(dist<(item.reinforcement?110:66)){
          item.x+=(p.x-item.x)*dt*7;item.y+=(p.y-item.y)*dt*7
        }
        return
      }
      const gain=Math.min(item.amount,capacity[k]-s.ammo[k])
      item.gone=true;s.salvaged++;s.ammo[k]+=gain;s.owned[k]=true
      if(!k)s.reload=0
      if(!s.challenge&&k&&!item.reinforcement&&!(s.intros&(1<<k))){
        s.lastGun=k;s.intros|=1<<k;save('intros',s.intros)
        s.mode='weapon';controlsOff();music()
      }
      sound('pickup');effect('pop',p.x,p.y,colors[k],.3,37)
      notice(weapons[k]+'  +'+gain+' 发',1.25)
      return
    }
    if(item.kind==='gun'){
      if(dist>44)return
      const k=item.gun;item.gone=true;s.owned[k]=true;s.ammo[k]=capacity[k];s.lastGun=k;s.pickupTime=3.3
      // 连射时只入袋，避免已按下的扳机误耗刚捡的弹药。
      const equip=!s.right&&!s.shooting&&(!s.aiming||s.keyboard)&&!s.aimLock
      if((s.lesson==='cache'||s.catchup&&s.taught<8)&&k===1)lesson('equip')
      else if(equip)s.weapon=k
      if(s.catchup&&s.taught===8&&k===1&&s.weapon===1)lesson('burst')
      if(!s.challenge&&!(s.intros&(1<<k))){
        s.intros|=1<<k;save('intros',s.intros)
        s.mode='weapon';controlsOff();s.noticeTime=0;music()
      }
      sound('pickup');effect('pop',p.x,p.y,colors[k],.43,53);return
    }
    // 拾取门前的满氧瓶也能领取插件。已满氧时照样能取，其他满氧瓶仍可留着回头用。
    const gate=item.gateSupply&&s.gatePlugin&&dist<=32
    if(gate){s.gatePlugin=false;earnPlugin(0)}
    const bubble=item.kind==='bubble'
    if(bubble){
      item.age+=dt
      if(item.age<.23)return
      if(dist>27&&dist<(item.reinforcement?110:66)){item.x+=(p.x-item.x)*dt*7;item.y+=(p.y-item.y)*dt*7}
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
    if(s.exploration)s.exploration.flush()
    controlsOff();s.mode=win?'win':'lost';s.screenStart=s.clock;music()
    docking.finish(win)
    if(win){
      s.berth={x:s.p.x,y:s.p.y};s.p.dash=s.p.shield=s.p.deflect=s.p.inv=s.flash=s.reload=0;sound('oxygen')
      s.shots=[];s.darts=[];s.effects=[];s.hitNumbers.length=0;s.noticeTime=0
      s.arrivalAir=s.air;s.air=100;s.protected=true
      // 三号塔的时限只考核首次抵达，进入战斗后的复活和重试不改变到塔成绩。
      const tower=s.route.parAtBoss,seconds=tower?s.approachTime:s.elapsed
      const onTime=seconds!=null&&seconds<=s.route.par+1e-8&&!(tower?s.approachRevives:s.revives)
      const prior=workshop.total(s)
      s.medals=[true,onTime,cleanRun()]
      s.record=!s.challenge&&!s.previewBoss&&!s.dockPreview&&!s.replay&&(!s.best||s.elapsed<s.best)
      if(s.record){s.bests[s.level]=s.best=s.elapsed;save(bestKey(s.level),s.best)}
      // 从暂停菜单重练教学不授予首通、津贴或挑战资格。首次普通航程包含教学，照常结算。
      if(!s.replay){
        s.stamps[s.level]|=1|(s.medals[1]?2:0)|(s.medals[2]?4:0)
        save('stamps'+s.level,s.stamps[s.level])
        s.album[s.level]|=s.cacheMask;save('album'+s.level,s.album[s.level])
        s.unlocked=Math.max(s.unlocked,Math.min(s.level+1,routes.length-1))
        save('open',s.unlocked);if(!s.challenge)save('last',Math.min(s.level+1,s.unlocked))
      }
      s.lesson=''
      if(s.level===0&&s.guide&&!s.replay){s.guide=false;save('guide','off')}
      if(!s.previewBoss&&!s.dockPreview&&!s.replay&&!s.previewRun){
        account.recordClear(s)
        s.earned=Math.max(0,workshop.total(s)-prior)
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
  function lessonStep(){
    const p=s.p,run=s.startY-p.y
    if(s.catchup&&!s.lesson){
      if(run>=240&&s.taught<3&&s.enemies.some(e=>e.training))lesson(s.taught<2?'aim':'fire')
      else if(run>=487&&s.taught<6)lesson('approach')
      else if(run>=760&&s.taught<7)lesson('cache')
      else if(run>=1040&&s.taught<9&&s.weapon===1)lesson('burst')
      else if(run>=1680&&s.taught<10&&!s.tanks)lesson('tank')
      else if(run>=1915&&s.taught<11)lesson('exit')
    }
    if(!s.lesson)return
    if(s.lesson==='move'&&run>=240)lesson('aim')
    if(s.lesson==='drop'&&run>=407)p.y=s.startY-407
    if(s.lesson==='approach'&&run>=654)lesson('dash')
    if(s.lesson==='cache'&&run>=1008)p.y=s.startY-1008
    if(s.lesson==='fight'&&run>=1680)lesson(s.tanks?'exit':'tank')
    if(s.lesson==='tank'&&run>=1900)p.y=s.startY-1900
  }
  const dashHint=()=>(s.keyboard?'按空格':'点')+'冲刺破网，冲刺期间无敌，不会受伤'
  const keyboardGuide={
    move:'按 W 向上游，WASD 移动',aim:'移动鼠标，瞄准机械蟹',fire:'按住鼠标左键开火',
    practice:'单击左键，试射一发',reload:'按 R 补满弹匣',drop:'按 W 靠近氧气泡',
    approach:'按 W 游到橙色拦网',dash:'按空格冲刺破网，冲刺期间无敌',
    cache:'靠近武器箱，拾取步枪',equip:'按 2 切换潮汐步枪',burst:'按住左键，用步枪连射',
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
      case 'cache':return hint(7,'cache','游近武器箱，拾取步枪','left',item('gun'))
      case 'equip':return hint(8,'equip','点亮起的枪格，切换步枪','gun1')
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
  function optionalTip(){
    if(s.lesson||s.optedOut)return null
    const {d,remain}=nav()
    if(nearNet()&&!s.p.dash)return {bit:1,key:'dash',text:dashHint()}
    if(remain<228)return {bit:2,key:'exit',text:'游进绿色舱门，补满氧气并存档'}
    if((!(s.hints&32)||s.tipLeft>0&&s.tipKey==='barrel')&&s.barrels.some(b=>!b.gone&&hypot(b.x-s.p.x,b.y-s.p.y)<208&&Math.abs(b.x-s.p.x)<162&&visible(b)))return {bit:32,key:'barrel',text:'敌我攻击都能引爆红桶，远离红圈'}
    if(!(s.hints&16)||s.tipLeft>0&&s.tipKey==='loot'){
      if(s.items.some(a=>a.dropped&&!a.gone&&hypot(a.x-s.p.x,a.y-s.p.y)<166&&visible(a)))return {bit:16,key:'loot',text:'靠近掉落的枪，补充同款弹药'}
    }
    if(s.level===1&&d>96&&d<240&&!s.owned[2])return {bit:8,key:'cache',text:'靠近亮起的武器箱，拾取穿甲枪'}
    return null
  }
  function getHint(){
    if(s.boss&&s.boss.active)return null
    if(s.lesson&&['ready','play'].includes(s.mode))return lessonHint()
    if(s.mode!=='play')return null
    const h=optionalTip()
    if(!h)return null
    if(s.hints&h.bit)return s.tipLeft>0&&s.tipKey===h.key?h:null
    s.tipLeft=2.8;s.tipKey=h.key;s.hints|=h.bit;save('hints',s.hints)
    return h
  }
  function tick(dt){
    s.clock+=dt
    if(s.mode==='transit'){
      docking.transit(dt)
      if(s.transit>=1-1e-8)skipTransit()
      return
    }
    if(s.adBusy&&s.demoDone)s.demoTime=Math.max(0,s.demoTime-dt)
    if(s.mode==='win'){docking.settle();return}
    if(s.mode==='ready')s.noticeTime=Math.max(0,s.noticeTime-dt)
    if(s.mode!=='play'&&s.mode!=='ready')return
    // 战后对讲不消耗氧气、无敌时间或通关计时，掉落物等玩家恢复操作后再拾取。
    if(s.dock.call){docking.tickCall(dt);return}
    // 出发前的通信在潜艇靠稳后开始。
    if(awaitingRadio()&&s.dock.arrival===1){
      s.dock.radio+=dt
      voice.radio(s).play(s.dock.radio,dt,sound)
    }
    if(docking.launch(dt)||s.mode==='ready')return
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
        if(boss.state==='dead'&&s.route.finale){controlsOff();docking.openCall('gate')}
        return
      }
      if(s.air<=0){finish(false);return}
    }
    const hold=waiting(),free=shifting||hold||s.lesson&&!['fight','tank','exit'].includes(s.lesson)&&!s.mx&&!s.my&&!p.dash
    if(!free)s.elapsed+=dt
    s.protected=inside(s.home,p.x,p.y)
    if(s.protected)s.air=100
    else if(!free)spendAir(dt*s.route.drain*s.gear.drain)
    if(!s.air){finish(false);return}
    if(s.air<=10&&Math.ceil(s.air)<s.timeLow){sound('low');s.timeLow=Math.ceil(s.air)}
    if(s.air>10)s.timeLow=11
    p.inv=Math.max(0,p.inv-dt);p.boost=Math.max(0,p.boost-dt)
    for(let k=0;k<4;k++)s.cd[k]=Math.max(0,s.cd[k]-dt-1e-10)
    if(s.reload>0){s.reload=Math.max(0,s.reload-dt-1e-10);if(s.reload===0){s.ammo[0]=12;sound('ready');if(s.lesson==='loading')lesson('drop')}}
    for(const m of s.pumps){
      m.rest=Math.max(0,m.rest-dt)
      if(m.rest)continue
      m.phase+=dt
      if(!p.dash&&current(m)){
        const d=-dt*(m.force+7*Math.sin(m.phase*4))*(s.gear.mods.includes('current')?.5:1)
        slide(p,d*m.axis.ux,d*m.axis.uy)
      }
    }
    if(p.dash>0){
      const d=dashRules.speed*Math.min(dt,p.dash)
      slide(p,Math.cos(p.dir)*d,Math.sin(p.dir)*d,true);p.dash=Math.max(0,p.dash-dt)
    }else{
      const v=swimSpeed(s.level,boss?.active)*(s.gear.speed??1)*dt
      if(!hold){
        slide(p,s.mx*v,s.my*v)
        if(s.lesson==='move'&&Math.abs(p.x-195)>49)p.x=clamp(p.x,146,244)
      }
      if(s.shooting)shoot()
    }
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
    if(boss&&boss.state==='waiting'&&nav().remain<=535){
      if(s.route.parAtBoss&&s.approachTime==null&&!s.previewBoss){
        s.approachTime=s.elapsed;s.approachRevives=s.revives
      }
      s.atBossGate=false
      encounter.enter();return
    }
    if(s.pluginPickup&&!boss?.active&&hypot(p.x-s.pluginPickup.x,p.y-s.pluginPickup.y)<=34*s.gear.magnet){
      earnPlugin(1)
      effect('pop',s.pluginPickup.x,s.pluginPickup.y,'#ffdc73',.5,52)
      s.pluginPickup=null
    }
    if(boss?.mailTank&&boss.state==='dead')collect(boss.mailTank,dt)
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
    if((!boss||boss.state==='dead')&&inside(s.goal,p.x,p.y)){finish(true);return}
    s.protected=inside(s.home,p.x,p.y);if(s.protected)s.air=100
    powder.step(dt)
    if(s.air<=0){finish(false);return}
    lessonStep()
    for(const item of s.items){collect(item,dt);if(s.mode==='weapon')return}
    if(boss&&boss.active)s.items=s.items.filter(a=>!a.gone&&a.age<15)
    bulletStep(dt)
    if(!encounter.canFight())return
    if(!hold){dartStep(dt);for(const e of s.enemies)enemyStep(e,dt)}
    s.enemies=s.enemies.filter(e=>e.hp>0)
    s.effects=s.effects.filter(f=>(f.life-=dt)>0)
    if(s.air<=0){finish(false);return}

  }
  if(env.tutorial)reset(0,!!load('guide')||!!s.unlocked)
  else reset(clamp(Math.floor(+load('last')||0),0,s.unlocked))
  return Object.assign(s,{harborMusic,refreshMusic:music,cleanRun,immunity,canFight:encounter.canFight,canRetryBoss,retryBoss,next,skipTransit,pierSound:docking.pierSound,replayFinale:docking.showFinale,advancePier:docking.advancePier,skipFinale:docking.skipFinale,visible,progress:(i=s.level,live=true)=>progress(s,i,live),reset,begin,awaitingRadio,advanceRadio,aim,off,move,choose,optIn,understood,nav,canReload,nearNet,dash,tick,pause,resume,controlsOff,notice,toggle,skip,training,reloadGun:()=>reloadGun(false),getHint,introduceFan,revive,closeDemo,click:()=>sound('click')})
}
module.exports=createDive
