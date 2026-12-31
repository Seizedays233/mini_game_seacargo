// 本机审关入口和临时进度仅加入试玩目录里的离线版本。
// 只在试玩包支持彩蛋直达，局域网手机和电脑共用同一链接。已有审关参数优先。
const directTrial=!['preview','boss','id','tutorial','range','chapter','firstRun','upgrades','gallery','unlock','relic','rescue','ui','atlas','clam','vent','lure'].some(k=>params.has(k))
const secretTrial=directTrial&&['echo','shrimp'].includes(params.get('secret'))?params.get('secret'):null
const heavyTrial=directTrial&&!secretTrial&&['truck','kiln','both'].includes(params.get('heavy'))?params.get('heavy'):null
const isolatedTrial=secretTrial||heavyTrial
const bossPreview=Number(params.get('boss')),previewLevel=heavyTrial?(heavyTrial==='truck'?11:16):secretTrial?(secretTrial==='echo'?7:12):
 [3,5,8,10,14,18].includes(bossPreview)?bossPreview:Number(params.get('preview'))
// 本机首领分段试玩。仅显式指定有效阶段时跳过诱灯，进度与普通审关也隔离。
const localReview=location.protocol==='file:'||['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const {phaseTrial,phasePreview,phase,teaKit,teaPierce,teaRounds,firstTeaMove}=bossTrial(bossPreview,localReview&&(bossPreview>5||params.has('id')))
const rangeTrial=localReview&&params.get('range')==='1'&&!['preview','boss','tutorial','relic'].some(k=>params.has(k))
const defeatTrial=localReview&&bossPreview===8&&!params.has('approach')&&['hit','air'].includes(params.get('defeat'))
const teaReel=teaKit&&phaseTrial&&params.get('reel')==='1'
const menuReview=localReview&&(params.get('ui')==='1'||params.get('atlas')==='1')&&!['boss','preview','range','tutorial','chapter','firstRun','upgrades','gallery','unlock','relic','rescue'].some(k=>params.has(k))
const atlasReview=menuReview&&params.get('atlas')==='1'
const desktopTools=!isolatedTrial&&!teaReel&&(!menuReview||params.get('desktop')==='1')&&(params.get('desktop')==='1'||false/*OFFLINE_DESKTOP*/)
const review=rangeTrial||Number.isInteger(previewLevel)&&previewLevel>=1&&previewLevel<=18||params.get('tutorial')==='1'
const desktop=isolatedTrial?keyboardInput||params.get('desktop')==='1':desktopTools||((!review||rangeTrial)&&keyboardInput)
const trial=review&&(rangeTrial||desktop||params.get('tutorial')==='1')?{'harbor-v1-open':17,'harbor-v1-last':rangeTrial?9:previewLevel>=1&&previewLevel<=18?previewLevel-1:0,
  'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-taught':11}:Number.isInteger(previewLevel)&&previewLevel>=1&&previewLevel<=18?
  {'harbor-v1-open':17,'harbor-v1-last':previewLevel-1,'harbor-v1-guide':previewLevel===1?'on':'off'}:null
// 桌面审关、临时试玩和正常网页版的账户、模拟复活、布局分别保存。
const thirdSave=params.get('chapter')==='3'
const secondSave=desktopTools&&!review&&(params.get('chapter')==='2'||thirdSave)&&!params.has('upgrades')&&!params.has('gallery')&&params.get('unlock')!=='1'
// 每个首登测试编号都是独立的本机档。刷新同一编号验证回访，换编号可从空档开始。
const firstRun=localReview&&desktopTools&&!review&&!secondSave&&!['id','upgrades','gallery','unlock','relic','rescue'].some(k=>params.has(k))&&/^[1-9]\d{0,5}$/.test(params.get('firstRun'))?params.get('firstRun'):null
const sandboxKey=desktopTools?(firstRun?'seacargo-first-'+firstRun+'-':secondSave?(thirdSave?'seacargo-ch3-':'seacargo-ch2-'):review?'seacargo-pc-':'seacargo-port-'):trial?'seacargo-preview-':'seacargo-web-'
// 连续试玩使用独立的模拟账号，预置前面章节的通关和武器初遇记录。
if(secondSave&&!deviceRead('harbor-account-demo')){
 const stages=Array.from({length:thirdSave?10:5},()=>({stamps:1}))
 deviceWrite('harbor-account-demo',JSON.stringify({open:stages.length,started:1,stages,...(thirdSave?{arsenalBits:7,pluginBits:7}:{})}))
 deviceWrite('harbor-account-demo-guide','off');deviceWrite('harbor-account-demo-taught',11)
}
if(secondSave){
 const key='harbor-account-demo-intros',seen=+deviceRead(key)||0
 const prior=thirdSave?0b1111110:0b1110
 if((seen&prior)!==prior)deviceWrite(key,seen|prior)
}
const buffMode=previewLevel===2&&!bossPreview?params.get('buff'):null
const buffTypes=requireLocal('./arsenal').buffs
const activeBuffs=Object.keys(buffTypes).filter(k=>buffTypes[k].duration>0&&(buffMode==='all'||buffMode===k))
const buffTrial=buffMode==='1'||activeBuffs.length>0
const trialPersistent=k=>!isolatedTrial&&!buffTrial&&!rangeTrial&&!phaseTrial&&!defeatTrial&&/^harbor-v1-(layout(At)?|intros|enemyLog|enemyUnlockedAt|bossMet|bossLog(?:[2479]|13|17)|crabMail|queenDrop)$/.test(k)
if(trial&&previewLevel>=11)trial['harbor-v1-intros']=0b1111110
const finalePreview=[5,18].includes(previewLevel)&&!bossPreview&&params.get('ending')==='1'&&!params.get('relic')
if(finalePreview)unlock(false)
// 普通审关沿用整章的升级和重试。定点演示单独布置现场，创作台自行指定模板或种子。
const stagePreview=review&&previewLevel>=1&&!bossPreview&&!isolatedTrial&&!rangeTrial&&!buffTrial&&!finalePreview&&
 !params.has('id')&&!params.has('relic')&&!['tutorial','fan','dock','clam','vent','lure','transit','range'].some(k=>params.get(k)==='1')
const previewSeed=params.get('seed')
const playerOptions={
 ...(stagePreview?{stagePreview,rogueStart:{mode:'stage',level:previewLevel-1,
   seed:/^[1-9]\d{5}$/.test(previewSeed)?Number(previewSeed):requireLocal('./rogue').newSeed()}}:{}),
 // 直接打开片头没有主页上的解锁手势，让第一句也能带声音完整播放。
 waitForNarration:()=>previewLevel===6&&!interacted,
 review(n,boss,gate,dock){
   location.search='?desktop=1&'+(boss?'boss':'preview')+'='+(n+1)+(gate?'&approach=1':'')+(dock?'&dock=1':'')
 },
 deviceRead,deviceWrite,lobby:!review,previewRun:review,explicitStage:!!previewLevel,
 phasePreview,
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
 gatePreview:desktop&&[3,5,8,10,14,18].includes(bossPreview)&&params.get('approach')==='1',
 finalePreview,previewAudioReady:()=>!audio||audio.state==='running',
 switchPhone:desktopTools?()=>{port.setPhone(true);fit()}:null,tutorial:params.get('tutorial')==='1',
 read(k){
   if(trial){
     if(!trialPersistent(k))return trial[k]
     if(k==='harbor-v1-intros')return (+deviceRead(k)||0)|(+trial[k]||0)
     return deviceRead(k)
   }
   if(secondSave||firstRun)return deviceRead(k)
   try{return localStorage.getItem(k)}catch(e){}
 },
 write(k,v){if(trial){if(trialPersistent(k))return deviceWrite(k,v);trial[k]=v;return true}if(secondSave||firstRun)return deviceWrite(k,v);try{localStorage.setItem(k,v);return true}catch(e){return false}},
}
// 海图试玩用三种进度展示圆满、已送达和进行中。整份档案和逐局统计只存于本页内存。
if(menuReview){
 const {profile}=demoProgress(false,true),memory=new Map()
 const read=k=>memory.get(k)??null,write=(k,v)=>{memory.set(k,String(v));return true}
 profile.open=14
 const times=[48,56,95,107,151,82,92,139,108,173,73,76,89,142]
 profile.stages=profile.stages.map((st,i)=>i>=times.length?{}:{
   ...st,best:times[i],stamps:i<5?5:1,album:[6,12].includes(i)?0:st.album
 })
 profile.bossMet&=(1<<14)-1
 write('harbor-account-demo',JSON.stringify(profile))
 const stages=profile.stages.slice(0,5).map((st,i)=>({...st,bestChallengeMs:47000+9000*i}))
 write('harbor-account-confirmed-demo',JSON.stringify({guest:0,own:0,stats:{stages}}))
 for(const [k,v] of Object.entries({guide:'off',skip:'yes',taught:11,intros:127}))write('harbor-account-demo-'+k,v)
 Object.assign(playerOptions,{fullTrial:true,atlasReview,read,write,deviceRead:read,deviceWrite:write})
 document.title=(atlasReview?'邮路海图':'邮局首页')+' · 独立试玩'
}
// 第三章片尾先播放独立结局，退出短片后仍可检查该章的等级提示。
if(finalePreview&&previewLevel===18&&!params.has('id'))playerOptions.rogueStart={mode:'stage',level:17,seed:requireLocal('./rogue').newSeed()}
// 从过场起点审看，使用通关后同一套航行、跳过和靠泊逻辑。
if(localReview&&[4,6,11].includes(previewLevel)&&!bossPreview&&params.get('transit')==='1')
 playerOptions.studioStart=s=>s.reset(previewLevel-1,false,false,'transit')
// buff=1 保留五箱随机试玩。all 或单个增益键直接套用实战时长，刷新即可再试。
if(buffTrial)playerOptions.studioStart=s=>{
 const {x,y}=s.sea.at(buffMode==='1'?148:235)
 Object.assign(s.p,{x,y,face:-Math.PI/2,angle:-Math.PI/2})
 Object.assign(s.dock,{open:1,aboard:false,diver:1})
 s.protected=false;s.air=74;s.owned.fill(true);s.ammo=s.capacity.slice();s.weapon=1
 s.items=s.items.filter(o=>o.kind!=='gun'||Math.hypot(o.x-x,o.y-y)>250)
 if(buffMode==='1'){
   for(const [dx,dy] of [[-85,-95],[0,-108],[85,-95],[-45,-196],[45,-196]])
     s.items.push({kind:'gun',gun:1,x:x+dx,y:y+dy})
 }else{
   for(const key of activeBuffs)s.buffs[key]=buffTypes[key].duration
 }
 s.begin()
}
if(isolatedTrial){
 Object.assign(trial,{'harbor-v1-intros':127,'harbor-v1-taught':11,'harbor-v1-skip':'yes',
   'harbor-v1-enemyTips':2**requireLocal('./enemy-file').entries.length-1})
}
if(secretTrial){
 playerOptions.studioStart=s=>s.secretPreview(secretTrial)
 document.title=(secretTrial==='echo'?'回声的秘密':'做贼心虚')+' · 独立试玩'
}
if(phaseTrial||defeatTrial||rangeTrial||buffTrial||isolatedTrial){playerOptions.deviceRead=playerOptions.read;playerOptions.deviceWrite=playerOptions.write}
// 精英敌人试打。单挑沿用原关卡第一只的坐标和属性，同场仅给窑场增加一只车鲎。
if(heavyTrial){
 const {units}=requireLocal('./voyage')
 const modes={truck:units[10][0],kiln:units[11][0],both:'两只同场'}
 const level=()=>choice==='truck'?10:15
 let choice=heavyTrial,run,finishTime
 playerOptions.encounterPreview=s=>{
   if(s.level!==level())return false
   const enemy=s.enemies.find(e=>e.type===(choice==='truck'?10:11))
   if(!enemy)return false
   run=s;finishTime=null
   const {d,edge}=s.sea.locate(enemy),start=s.sea.at(d-155)
   const angle=Math.atan2(enemy.y-start.y,enemy.x-start.x)
   Object.assign(s.p,{...start,angle,face:angle})
   s.lookX=Math.cos(angle);s.lookY=Math.sin(angle)
   s.protected=false;s.dock.open=1;s.dock.photoIntro=-1
   // 交火时的流弹可能开箱并让玩家吃到随机增益，干扰不同场次的用时比较。
   for(const item of s.items)if(item.kind==='gun')item.gone=true
   s.enemies=[enemy]
   if(choice==='both'){
     const [,hp,r]=units[10],center=s.sea.at(d-30)
     const x=center.x+edge.uy*74,y=center.y-edge.ux*74
     s.enemies.push({...enemy,x,y,ox:x,oy:y,id:enemy.id+1,type:10,hp,max:hp,r,
       angle:Math.atan2(start.y-y,start.x-x)})
   }
   return true
 }
 const style=document.createElement('style'),bar=document.createElement('section'),info=document.createElement('output')
 style.textContent=`
 body.heavy-trial{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
 .heavy-trial main{flex:none}
 .heavy-trial aside{top:50%;transform:translateY(-50%)}
 #heavy-test{display:grid;grid-template-columns:repeat(3,1fr) .72fr;gap:5px;color:#ace5ed;font-size:13px;text-align:center}
 #heavy-test button{font:600 clamp(12px,3.6vw,15px) system-ui,sans-serif;padding:0 2px;height:39px;cursor:pointer;border-radius:12px;background:#123c50;color:#e2faff;border:1px solid #457189}
 #heavy-test button[aria-pressed=true]{background:#67efd6;border-color:#bdfff3;color:#042c37}
 #heavy-test button:last-of-type{background:#ffce72;color:#422711;border-color:#ffe6ad}
 #heavy-test output{grid-column:1/-1;line-height:20px;font-variant-numeric:tabular-nums}`
 document.head.append(style)
 bar.id='heavy-test';document.body.classList.add('heavy-trial')
 document.body.prepend(bar)
 function showMode(){
   document.title=modes[choice]+' · 独立试打'
   for(const b of bar.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===choice))
 }
 function restart(next=choice){
   if(!run||run.adBusy)return
   port.clear();choice=next;run.reset(level())
   if(location.protocol!=='file:'){
     const query=new URLSearchParams(location.search)
     query.set('heavy',choice);history.replaceState(null,'','?'+query)
   }
   showMode()
 }
 for(const [key,title] of Object.entries({...modes,retry:'重试'})){
   const b=document.createElement('button')
   b.textContent=title
   if(key!=='retry')b.dataset.mode=key
   b.onclick=()=>{b.blur();if(key!==choice)restart(b.dataset.mode)}
   bar.append(b)
 }
 bar.append(info);showMode()
 addEventListener('keydown',e=>{
   if(e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey)restart()
 })
 playerOptions.reviewFit=port=>{
   const inset=getComputedStyle(document.getElementById('safe'))
   const top=parseFloat(inset.paddingTop)||0,bottom=parseFloat(inset.paddingBottom)||0
   const h=Math.min(900,innerHeight-80-top-bottom),w=Math.min(innerWidth,Math.floor(h*390/720))
   bar.style.width=Math.min(innerWidth-12,Math.max(330,w))+'px'
   bar.style.marginTop=top+'px';surface.style.marginBottom=bottom+'px'
   surface.style.width=w+'px';surface.style.height=h+'px'
   port.resize(w,h,devicePixelRatio||1,0,0)
 }
 playerOptions.reviewTime=t=>{
   if(!run)return t
   if(!run.enemies.length&&finishTime===null)finishTime=run.elapsed
   const hint=run.mode==='ready'?'移动或开火开始'+(desktop?'  ·  T 重试':''):
     (finishTime===null?'交手 '+run.elapsed.toFixed(1):'击败用时 '+finishTime.toFixed(2))+' 秒  ·  受击 '+run.hits+' 次'
   if(hint!==info.textContent)info.textContent=hint
   return t
 }
}
// ?boss=18&kit=tea 直接进入普通航程的终战。只在本机内存预置装备，T 重试和战败重试均重新装填。
if(phaseTrial&&teaKit)playerOptions.rogueStart={level:17,mode:'stage'}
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

// 本地逐招审看。只给现有战斗选牌和移动输入，仍由 port.frame 驱动实际绘制、碰撞与音效。
if(teaReel){
 const {reset,cuts,currentCup,trapped,castSpan}=requireLocal('./tea-battle')
 // 按钮位置保持一致，方便在不同阶段对照同一招。连播时先展示该阶段新招。
 const groups=teaRounds.map(({menu},i)=>menu.map(([move,label],slot)=>({move,label,slot,phase:i+1})))
 const list=groups.flatMap((items,i)=>{
   const first=items.find(item=>item.move===teaRounds[i].opener)
   return [first,...items.filter(item=>item!==first)]
 })
 const panel=document.createElement('section'),style=document.createElement('style')
 document.body.classList.add('tea-reel')
 document.title='盖婶 · 招式预览'
 style.textContent=`
 .tea-reel{display:flex;justify-content:center;align-items:center;gap:clamp(16px,4vw,56px);background:radial-gradient(ellipse at 32% 32%,#134359,#031422 78%)}
 .tea-reel main{width:min(58vw,89dvh,710px);aspect-ratio:420/428;border-radius:16px;pointer-events:none;box-shadow:0 0 0 2px #49859a,0 12px 40px #010e19}
 .tea-reel canvas{position:absolute;width:116.191%;height:auto;left:-8.095%;top:-34.813%}
 .tea-reel aside,.tea-reel #rotate{display:none}
 #tea-cards{width:min(310px,35vw);max-height:96dvh;overflow:auto;scrollbar-width:thin;color:#f4f8fc;padding:18px;border-radius:18px;border:1px solid #39667a;background:#09293b;box-shadow:0 14px 48px #00142177;font-size:14px}
 #tea-cards,#tea-cards *{touch-action:pan-y}
 #tea-cards h1{margin:0 0 14px;font-size:clamp(16px,2.4vw,21px);line-height:29px;letter-spacing:.05em}
 #tea-cards a{float:right;text-decoration:none;font-size:14px;color:#86f9da;line-height:29px}
 #tea-cards header,#tea-cards footer{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
 #tea-cards nav{display:grid;grid-template-columns:1fr 1fr;gap:7px;min-height:140px;margin-top:12px}
 #tea-cards nav button:nth-child(5):last-child{grid-column:1/-1}
 #tea-cards button{font:inherit;cursor:pointer;padding:10px 2px;color:#e3f6ff;background:#113d54;border:1px solid #39667a;border-radius:10px}
 #tea-cards button:hover{border-color:#87e6de}
 #tea-cards button[aria-pressed=true]{background:#ffce69;color:#341e16;font-weight:bold;border-color:#fff099}
 #tea-cards header{background:#041d2c;padding:3px;border-radius:12px;gap:2px}
 #tea-cards header button{padding:7px 0;background:transparent;color:#a8ced8;border-color:transparent;font-size:13px}
 #tea-cards header button[aria-pressed=true]{background:#69ebd4;color:#05273a;border-color:#a7ffef}
 #tea-cards footer{margin-top:15px}
 #tea-cards footer button{background:#184c5e;color:#83ffe3}
 #tea-cards progress{width:100%;height:6px;display:block;accent-color:#65ebd4;margin-top:16px}
 @media(max-aspect-ratio:1/1){
  .tea-reel{flex-direction:column;gap:9px}
  .tea-reel main{width:min(94vw,63dvh);flex-shrink:0}
  #tea-cards{width:min(98vw,510px);padding:9px 12px;max-height:34dvh}
  #tea-cards h1{font-size:16px;line-height:24px;margin-bottom:4px}
  #tea-cards progress{display:none}
  #tea-cards header button{padding:4px 0}
  #tea-cards nav{grid-template-columns:repeat(6,1fr);margin-top:6px;min-height:0;gap:4px}
  #tea-cards nav button{grid-column:span 2}
  #tea-cards nav[data-phase="1"] button,#tea-cards nav[data-phase="2"] button:nth-child(n+4){grid-column:span 3}
  #tea-cards footer{margin-top:5px}
  #tea-cards button{font-size:13px;padding:6px 1px}
  #tea-cards a{line-height:23px}
 }
 `
 document.head.append(style)
 panel.id='tea-cards'
 panel.innerHTML='<a>进入实战 ›</a><h1>盖婶 · 招式预览</h1>'
 const battle=panel.querySelector('a'),tabs=document.createElement('header'),cards=document.createElement('nav')
 tabs.setAttribute('aria-label','首领阶段')
 cards.setAttribute('aria-label','当前阶段招式')
 panel.append(tabs,cards)
 let current=list.find(o=>o.phase===phase&&o.move===firstTeaMove)
 const examples=teaPierce?['pierce','hold','dash','shoot','avoid']:['hold','dash','shoot','avoid']
 let cupDemo=examples[0]
 let s,playing=true,repeat=params.get('loop')==='1',slow=false,clock=1,last=0
 const base=playerOptions.phasePreview
 playerOptions.phasePreview=(game,awaken)=>{
   const result=base(game,awaken)
   if(result){s=game;pick(current)}
   return result
 }
 function pick(item){
   if(current.move==='gaiwan'){
     // 中途切招时不能把上一遍的射击输入或冲刺带到下一招。
     if(s.shooting||s.aiming)s.aim(0,0,0)
     s.p.dash=s.p.shield=s.p.boost=0
   }
   const another=item.move==='gaiwan'&&repeat&&s.boss.dealtCasts>0&&current===item
   cupDemo=examples[another?(examples.indexOf(cupDemo)+1)%examples.length:0]
   if(item.move==='gaiwan'&&(cupDemo==='pierce'||cupDemo==='shoot')){
     const k=cupDemo==='pierce'?3:0
     s.ammo[k]=s.capacity[k];s.cd[k]=s.reload=0;s.weapon=k
   }
   s.shots=[]
   current=item;bar.value=0
   const {move,phase,slot}=item,b=s.boss
   if(cards.dataset.phase!==String(phase)){
     cards.dataset.phase=phase
     cards.replaceChildren()
     for(const option of groups[phase-1])button(cards,option.label,()=>select(option))
     stages.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===phase-1)))
   }
   Array.from(cards.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===slot)))
   battle.href='?boss=18&kit=tea&phase='+phase+'&move='+move+(teaPierce?'&pierce=1':'')
   b.phase=phase;b.roundPhase=0;reset(b)
   Object.assign(b,{deck:[slot],previewMove:move,spawn:999,cooldown:.23,
     motion:0,x:b.cx+12,y:b.cy+99,hp:Math.round(b.max*cuts[17][phase-1]),phaseAt:-20})
   s.mx=s.my=0;s.air=100
   const x=({ink:-112,toad:130,skip:-86,kiln:18,blend:-30})[move]??0
   Object.assign(s.p,{x:b.cx+x,y:b.cy-(move==='blend'?100:83),inv:0,face:Math.PI*.5,angle:Math.PI*.5})
 }
 function button(parent,text,action){
   const el=document.createElement('button')
   el.type='button';el.textContent=text
   el.onclick=()=>{unlock();action(el)}
   parent.append(el)
   return el
 }
 function select(item){
   pick(item);play(true)
 }
 function next(dir){
   return list[(list.indexOf(current)+dir+list.length)%list.length]
 }
 const stages=groups.map((items,i)=>button(tabs,['第一阶段','第二阶段','第三阶段'][i],()=>{
   const same=repeat&&items.find(o=>o.move===current.move)
   select(same||list.find(o=>o.phase===i+1))
 }))
 const bar=document.createElement('progress'),actions=document.createElement('footer')
 bar.setAttribute('aria-label','招式进度')
 panel.append(bar,actions);document.body.append(panel)
 function play(active){
   playing=active;pause.textContent=playing?'暂停':'继续'
   if(!active)stopSounds()
 }
 const pause=button(actions,'暂停',()=>play(!playing))
 button(actions,'半速',el=>{slow=!slow;el.setAttribute('aria-pressed',String(slow))})
 button(actions,'单招循环',el=>{repeat=!repeat;el.setAttribute('aria-pressed',String(repeat))}).setAttribute('aria-pressed',String(repeat))
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)){e.stopImmediatePropagation();return}
   if(e.code==='Space'){e.preventDefault();play(!playing)}
   if(e.code==='ArrowRight'||e.code==='ArrowLeft'){unlock();select(next(e.code==='ArrowRight'?1:-1))}
   e.stopImmediatePropagation()
 })
 // 统一竖屏逻辑尺寸，只取中间的首领房，保留实际角色渲染和遮挡顺序。
 playerOptions.reviewFit=port=>port.resize(488,876,Math.max(1.5,devicePixelRatio||1),0,0)
 playerOptions.reviewTime=t=>{
   const dt=last?Math.min(95,t-last):0
   last=t
   if(!s||!playing||document.hidden)return clock
   if(s.mode==='ready')s.begin()
   if(s.mode==='pause')s.resume()
   const b=s.boss
   if(!b.cast&&b.dealtCasts)pick(repeat?current:next(1))
   const a=b.cast
   bar.value=a?a.age/castSpan(b):0
   if(a?.move==='skip'){
     // 先侧游让过浪头，圈内平静后游回第一跳的落点。
     const u=a.age
     s.move(0,u>.26&&u<1.32?1:u>1.85&&u<2.91?-1:0)
   }else if(a?.move==='ink'){
     if(a.age<a.span-.78)s.move(.88,.43*Math.cos(a.age*5.4))
     else s.move(0,0)
   }else if(a?.move==='toad'){
     s.move(a.age>.26&&a.age<a.span-.33?-.93:0,0)
   }else if(a?.move==='blend'){
     // 每轮等炉火熄灭，再横移一格躲下一色。
     const left=a.age<.25||b.phase>=2&&a.age>1.86&&(b.phase===2||a.age<3.15)
     const dx=b.cx+(left?-30:30)-s.p.x
     s.move(Math.abs(dx)>3?Math.sign(dx):0,0)
   }else if(a?.move==='kiln'){
     s.move(a.age>.46&&a.age<1.37?1:0,0)
   }else if(a?.move==='gaiwan'){
     // 单招循环依次展示被困遭追击、冲刺破盏、持续开火破盏和提前游开。
     const cup=currentCup(b),locked=trapped(b),fire=cupDemo==='shoot'||cupDemo==='pierce'
     if(cupDemo==='dash'&&locked&&a.age>=cup.hitAt-.5){
       s.move(1,0)
       if(!s.p.boost)s.dash()
     }else if(fire&&locked&&a.age>=cup.at+.3){
       if(cupDemo==='pierce')s.aim(b.x-s.p.x,b.y-s.p.y,40)
       else s.aim(1,0,40)
     }else{
       if(s.shooting||s.aiming)s.aim(0,0,0)
       const leave=fire&&cup?.caught&&!locked||cupDemo==='avoid'&&a.age>.3
       s.move(leave&&s.p.x<b.cx+106?1:0,0)
     }
   }
   clock+=dt*(slow ? .5 : 1)
   return clock
 }
}
