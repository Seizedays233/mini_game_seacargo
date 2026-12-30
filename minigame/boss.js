'use strict'
const {guardGun}=require('./arsenal')
const {bosses:tuning}=require('./studio-stats')
const crab=require('./crab')
const queen=require('./queen')
const deep=require('./deep-battle')
const tea=require('./tea-battle')
const {bosses:teaBosses}=require('./tea-bosses')
const stats=i=>tuning[i]||teaBosses[i]
const {spawnBossDrop}=require('./collection')
// 关底场地与最后一段主路共用世界坐标。转阶段、登场和退场都按游戏帧计时。
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const tau=Math.PI*2
// 第一章以招式名区分同个动作在不同阶段的声音。飞行物发射和命中分开，暂停期间不调度声音。
const reefSounds={
 钳击:'reefPincer',碎礁散射:'reefChip',双钳重击:'reefTwins',刺环:'reefSpine',
 三重刺环:'reefCrown',连环追击:'reefChase',交错碎礁:'reefCross',双钳震海:'reefQuake',
 扇形弹幕:'reefFan',落雷:'reefBolt',星环:'reefHalo',触须横扫:'reefWhip',
 雷幕:'reefCurtain',交错弹幕:'reefWeave',连环落雷:'reefChain',双重星环:'reefOrbit',
 螺旋弹幕:'reefSpiral',雷狱:'reefPrison',追猎:'reefHunt',暴雨:'reefRain'
}
// 普通航程的首领沿用创作台的基础值，强化系数按关卡固定，不随玩家抽到的牌变动。
// 档案演示、固定关和标准挑战仍使用原数值，挑战榜校验也读取同一份基础值。
const voyageBoost={
 2:{life:1.6,attack:1.16,span:5},4:{life:2.1,attack:1.2,span:6},
 7:{life:1.4,attack:1.16,span:9},9:{life:1.5,attack:1.2,span:11},
 13:{life:1.6,attack:1.14},17:{life:1.7,attack:1.16}
}
// 台词使用战斗时钟，每场共用一份不重复的台词池。转段立即让位给固定对白。
function fixedEnd(b,spans){
 if(b.phase===1)return spans.enter
 if(!b.big)return b.rageAt+spans.rage
 return (b.phaseAt||0)+(b.phase===2?spans.phase2:spans.rage)
}
function beamLine(b,key){
 const chat=b.chat,{spans}=queen
 // 每句每场最多一次。错过时机不补播，不抢入场、转段或已经说了一半的台词。
 if(!chat||chat.phase!==b.phase||chat[key]!=null||b.time<fixedEnd(b,spans))return
 if(chat.id>=0&&b.time-chat.at<spans.banter)return
 chat[key]=b.time
 chat.next=Math.max(chat.next,b.time+spans[key]+1.25)
}
function chatStep(b,s){
 const {banter,spans}=b.big?queen:crab
 const chat=b.chat||(b.chat={pool:banter.map((_,i)=>i)})
 if(chat.phase!==b.phase){
   chat.phase=b.phase;chat.id=-1
   chat.next=fixedEnd(b,spans)+1.6+Math.random()*1.4
 }
 if(b.time<chat.next||!chat.pool.length||b.clawTargets.length||b.laneTargets.length||b.after>0)return
 let pick
 if(b.big){
   if(b.flight>0&&b.hazards[0]?.kind==='lane')return
   // 只在当帧有对应动作时抽取，不用战斗随机源，不改变出招顺序。
   let n=0
   for(let i=0;i<chat.pool.length;i++){
     if(!queen.matches(chat.pool[i],b,s))continue
     n++
     if(Math.random()<1/n)pick=i
   }
   if(pick==null)return
 }else{
   if(b.flight>0)return
   pick=Math.floor(Math.random()*chat.pool.length)
 }
 chat.id=chat.pool.splice(pick,1)[0]
 chat.at=b.time
 chat.next=b.time+6.5+Math.random()*2.5
}
function createEncounter(s,{sound,music,notice,hurt,controlsOff,effect,recordBoss,random}){
 function setup(){
   const special=teaBosses[s.level],spec=special||deep.bosses[s.level],big=s.level===4||s.level===9||s.level===17
   if(!spec&&!big&&s.level!==2){s.boss=null;return}
   const boost=s.rogue&&!s.challenge?voyageBoost[s.level]:null
   const dir=big||spec?1:-1,cx=s.goal.x,cy=s.goal.y-dir*365,max=Math.round(stats(s.level).hp*(boost?.life||1))
   s.boss={big,dir,cx,cy,halfX:180,halfY:200,x:cx,y:cy+dir*96,r:spec?spec.r:big?68:39,
     name:spec?spec.name:big?queen.name:crab.fullName,phase:1,hp:max,max,active:false,state:'waiting',
     progress:0,time:0,clock:0,flash:0,strike:0,bolts:[],hazards:[],clawTargets:[],laneTargets:[],serial:0,spawn:1.45,recent:[],
     gate:0,doorTime:0,prep:0,flight:0,after:0,move:'',follow:false}
   if(boost){s.boss.attackScale=boost.attack;s.boss.guardSpan=boost.span}
   if(special){s.boss.tea=s.level;tea.reset(s.boss)}
   else if(spec){s.boss.deep=s.level;deep.reset(s.boss)}
   if((!big||spec)&&!s.items.some(a=>a.gateSupply))s.items.push({kind:'tank',gateSupply:true,group:-1,x:cx,y:cy-dir*247})
 }
 // 只有击败动画锁住操作。进门和转阶段期间仍可移动、开火并造成伤害。
 function canFight(){
   const b=s.boss
   return !b||!b.active||b.state==='fight'||b.state==='shift'
 }
 function cut(b,state,span){
   if(b.deep)deep.reset(b)
   if(b.tea)tea.reset(b)
   b.state=state;b.progress=0;b.span=span;b.strike=b.flight=b.after=0;b.volley=null;b.skill='';b.prep=0;b.move='';b.follow=false
   b.bolts.length=b.hazards.length=b.clawTargets.length=b.laneTargets.length=0;s.darts=[]
   if(state!=='shift'){
     s.shots=[];s.effects=[];s.p.dash=s.p.shield=s.p.deflect=0;s.knock=0;s.noticeTime=0;s.flash=0
     controlsOff()
   }
   sound(state==='dying'?'bossFall':state==='shift'&&!b.big?'crabRage':'bossCall')
 }
 function enter(preview=false){
   const b=s.boss
   if(!b||b.state!=='waiting')return
   b.active=true
   // 单独试打没有经过身后的水道，胜利后不在出口旁突然刷出未交手的巡逻兵。
   b.route={items:s.items,enemies:preview?[]:s.enemies}
   s.enemies=[];s.items=[]
   const p=s.p
   s.protected=false;s.ammo=s.capacity.slice()
   s.stowedReload.fill(0);s.stowedSpan.fill(0);s.reloadSpan=0
   s.reload=s.findLeft=s.pickupTime=0;s.lastGun=-1
   if(preview){
     Object.assign(p,{x:b.cx,y:b.cy-b.dir*150,face:b.dir*Math.PI/2,angle:b.dir*Math.PI/2,boost:0,inv:0})
     s.air=100;s.weapon=1;s.cd.fill(0)
   }
   // 正常入场只关闭闸门。沿用玩家的位置、朝向、扳机、冲刺和在途子弹。
   // 航标塔自动补氧，窄峡仍需拾取门前的瓶子。
   if(b.big)s.air=100
   s.darts=[];s.noticeTime=0
   if(b.deep===9){
     // 先关闸，入口只亮一盏灯。躲过扑咬之前不显示血条、登记相遇或开始首领计时。
     if(!s.challenge)s.dock.remaining=2
     b.state='ambush';b.progress=1;b.cooldown=.72;s.shots=[]
     return
   }
   awaken(preview)
 }
 function awaken(preview=false){
   const b=s.boss
   s.account.meetBoss(s.level)
   s.bossMet[s.level]=true
   if(b.state==='ambush'){s.air=100;s.shots=[];s.ammo=s.capacity.slice();s.reload=s.reloadSpan=0;s.stowedReload.fill(0);s.stowedSpan.fill(0)}
   b.state='fight';b.progress=1;b.cooldown=b.big?.72:.28
   if(!preview){sound('bossCall');music()}
 }
 function hit(n,shot,zone){
   const b=s.boss
   if(!b||!b.active||!canFight()||n<=0)return 0
   const limits=b.tea?tea.cuts[b.tea]:b.big?(b.deep?[1,.65,.30,0]:[1,.6,.2,0]):[1,.4,0]
   const floor=Math.round(b.max*limits[b.phase])
   // 每段起手的数秒内，按本段半管血的速度恢复全额伤害额度，最多积攒 1.2 秒。
   // 极端回弹、贴身齐射超出的部分仍扣血。破灯、撞晕等弱点加成在减伤后单独结算。
   if(b.guardSpan&&b.state==='fight'&&b.time-(b.guardAt||0)<b.guardSpan){
     const rate=b.max*(limits[b.phase-1]-limits[b.phase])/(2*b.guardSpan)
     const room=b.guardPhase===b.phase?Math.min(rate*1.2,b.room+(b.time-b.lastHit)*rate):rate*1.2
     b.guardPhase=b.phase;b.lastHit=b.time;b.room=Math.max(0,room-n)
     if(n>room)n=Math.max(1,Math.round(room+(n-room)*.12))
   }
   if(b.deep)n=deep.hit(b,n,sound,shot,zone)
   if(b.tea){
     // 普通航程的四片护甲全碎后奖励集中输出。每次转段都恢复护甲和原来的伤害上限。
     n=tea.hit(b,n,shot)
     if(tea.exposed(s))n*=2
     if(!n)return 0
   }
   // 过渡时仍能走位、开火。海沟首领的招式时长较长，转段时多留一部分生命值。
   if(s.rogue&&b.state==='shift'){
     const start=Math.round(b.max*limits[b.phase-1])
     const reserve=floor+Math.ceil((start-floor)*(b.guardSpan&&b.deep?.9:.75))
     n=Math.min(n,b.hp-reserve)
     if(n<=0)return 0
   }
   const before=b.hp
   b.hp=Math.max(floor,b.hp-n)
   const dealt=before-b.hp
   b.trailHp=Math.max(before,b.trailHp||0);b.trailTime=.35
   b.flash=.075
   if(b.hp>floor)return dealt
   b.flash=0
   if(b.hp===0){
     // 落点留在战场内，避开邮差当前的位置，战败动画结束后要亲自游近。
     const side=b.x>b.cx?-1:1,y=b.y-b.dir*75
     let x=b.x+side*57
     if(Math.hypot(x-s.p.x,y-s.p.y)<68)x=clamp(b.x-side*65,b.cx-133,b.cx+133)
     // 海沟的首领藏品在退场后随原航道的物件一起出现。
     if(!b.deep&&!b.tea){
       if(b.big){
         if(!s.queenDrop)b.lampDrop={x,y}
       }else if(!s.crabMail)b.mailDrop={x,y}
     }
     // 击败当帧就恢复氧气。退场演出期间没有耗氧，也不计作拾取。
     s.air=100
     recordBoss(Math.max(b.time,1/60))
     s.kills++;s.enemies=[];cut(b,'dying',b.big?2.55:1.95)
   }else{
     if(b.deep===9&&b.phase===2)b.riseFrom=b.y
     if(b.big)b.phaseAt=b.time
     else b.rageAt=b.time
     b.phase++;b.recent.length=0
     cut(b,'shift',b.big?1.48:1.1)
     // 两侧护甲脱落时漏出小气泡。玩家可在换招空隙主动游过去，整场不追增援也能周旋。
     if(b.tea){
       for(const side of [-1,1])s.items.push({kind:'bubble',x:b.cx+side*96,y:b.cy-46,age:0,amount:8})
     }
     // 首场首领战给一次主动回氧的机会。左右各一颗，横向避招时能顺路捡到。
     if(s.rogue&&s.level===2&&!s.challenge){
       for(const side of [-1,1])s.items.push({kind:'bubble',x:b.cx+side*112,y:b.cy+77,age:0,amount:12})
     }
     // 射线消退，小兵取消冲撞，给下一轮留出反应时间。
     for(const e of s.enemies){e.state='rest';e.wait=1.3}
   }
   return dealt
 }
 function leave(b){
   b.active=false;b.state='dead';b.gate=0;b.release=1
   s.enemies=b.route.enemies;s.items=b.route.items;b.route=null
   s.p.inv=1.2;s.lookX=0;s.lookY=b.dir
   effect('pop',s.p.x,s.p.y,'#7affdf',.5,53)
   // 不要把掉落物直接塞进角色的拾取范围，也别放进门柱或井外。
   const x=clamp(clamp(b.x,s.p.x-104,s.p.x+104),b.cx-115,b.cx+115)
   const y=clamp(clamp(b.y,s.p.y-92,s.p.y+92),b.cy-110,b.cy+110)
   const item=(b.deep||b.tea)&&spawnBossDrop(s,{x:Math.hypot(s.p.x-x,s.p.y-y)<72?s.p.x+(s.p.x>=b.cx?-86:86):x,y})
   notice(item?'掉落「'+item.name+'」，游近拾取':b.lampDrop?'灯母掉了一盏小夜灯，游近拾取':b.mailDrop?'蟹不让掉了一封信，游近拾取':'闸门已开，向'+(b.dir>0?'下':'上')+'游往'+s.goal.name,2.8)
   music();sound('oxygen')
 }
 function spawn(b){
   if(s.enemies.length>=(b.deep||b.tea?1:b.big?3:2))return
   // 远离潜水员的一侧亮起舱灯，再放出守卫；同屏数量和掉落均有上限。
   const side=b.side,bx=b.cx+side*154,by=b.cy-b.dir*54
   const type=b.deep?5:b.big&&b.phase>1&&b.serial%3===2?3:0
   // 轮流派出武装守卫和冲锋守卫，补给由玩家打落和拾取。
   const slots=b.deep?[1,null,2,null,3,null]:b.big?[2,null,1,null,3,null,1,null]:[1,null,2,null]
   const gun=guardGun(s,slots[b.serial%slots.length])
   const hp=s.units[type][1],id=10000+b.serial++
   const guard={x:bx,y:by,ox:bx,oy:by,r:s.units[type][2],id,hp,max:hp,type,gun,group:-1,reinforcement:true,
     state:'rest',wait:.55,freeze:0,flash:0,phase:0,angle:side>0?Math.PI:0}
   s.enemies.push(guard)
   if(b.deep)require('./shoal').reinforce(s,b,guard)
   effect('pop',bx,by,'#76ffd8',.45,31)
 }
 const attacks={
   claw:[['claw','钳击',.4],['fan','碎礁散射',.36],['double','双钳重击',.5],['ring','刺环',.44]],
   rage:[['ring','三重刺环',.48],['claw','连环追击',.32],['fan','交错碎礁',.32],['double','双钳震海',.48]],
   one:[['扇形弹幕',.42],['落雷',.48],['星环',.5],['触须横扫',.72]],
   two:[['雷幕',.78],['交错弹幕',.44],['连环落雷',.48],['双重星环',.5]],
   three:[['螺旋弹幕',.52],['雷狱',.8],['追猎',.4],['暴雨',.45]]
 }
 // 每次起手才抽招。排除上一招，压低来回交替的概率，给久未出现的技能更高权重。
 function choose(b,list){
   const h=b.recent
   const weights=list.map((_,i)=>i===h[0]?0:i===h[1]?.45:h.length>=4&&!h.includes(i)?2:1)
   let roll=random()*weights.reduce((sum,n)=>sum+n,0)
   const index=weights.findIndex(n=>(roll-=n)<0)
   h.unshift(index);if(h.length>5)h.pop()
   return list[index]
 }
 function prepare(b){
   if(b.big){
     const [skill,span]=choose(b,[null,attacks.one,attacks.two,attacks.three][b.phase])
     b.move=b.skill=skill;b.prep=b.prepare=span
     if(skill==='雷幕'||skill==='雷狱'||skill==='触须横扫'){
       lockLanes(b);beamLine(b,'laser')
     }
   }else{
     const [move,skill,span]=choose(b,b.phase===1?attacks.claw:attacks.rage)
     b.move=move;b.skill=skill;b.prep=b.prepare=span
     if(move==='claw'||move==='double')lockClaws(b,false)
   }
 }
 // 粗激光从蓄力第一帧锁定。外侧两束与主束分开，靠墙也有走得出去的空隙。
 function lockLanes(b){
   const p=s.p,dx=p.x-b.cx,side=dx>=0?1:-1
   const lane=(x,w)=>b.laneTargets.push({kind:'lane',x,w,y:p.y})
   b.travel=b.phase===3?.75:.85
   if(b.skill==='触须横扫')return lane(p.x,76)
   lane(p.x,54);lane(b.cx-side*116,54)
   if(b.skill==='雷狱')lane(b.cx+side*(Math.abs(dx)>88?0:148),48)
 }
 function lockClaws(b,second){
   const p=s.p,dual=b.move==='double'
   if(second)b.prepare=b.after
   b.travel=b.phase===2?.76:.85
   function land(x,y,side,r){
     b.clawTargets.push({kind:'blast',x,y,r,side,fromX:b.x+side*43,fromY:b.y-12})
   }
   land(p.x,p.y,second?1:-1,dual?45:44)
   if(dual)land(b.cx+(p.x>=b.cx?-1:1)*88,Math.min(b.cy+162,p.y+34),1,43)
 }
 function castClaws(b,second=false){
   b.hazards=b.clawTargets;b.clawTargets=[]
   b.follow=b.phase===2&&b.move==='claw'&&!second
   b.after=0;b.flight=1;b.strike=1
   sound(reefSounds[b.skill])
 }
 function attackCrab(b){
   const rage=b.phase===2
   b.cooldown=(rage?.68:.9)+(random()-.5)*.20
   if(b.move==='claw'||b.move==='double')return castClaws(b)
   const angle=Math.atan2(s.p.y-b.y,s.p.x-b.x)
   b.volley=b.move==='ring'
     ?{n:11,count:rage?3:1,gap:.34,spin:tau/33,spread:0,ring:true,i:0,angle}
     :{n:rage?7:5,count:rage?2:1,gap:.35,spin:.14,spread:rage?.28:.31,ring:false,i:0,angle}
   burst(b)
 }
 function attackQueen(b){
   const q=b.skill,p=s.p
   // 起手占用原有攻击间隔的一部分，为高压阶段留出反击时间。
   b.cooldown=[0,1.38,1.08,.9][b.phase]+(random()-.5)*.24
   const blast=(x,y,r)=>b.hazards.push({kind:'blast',x,y,r})
   if(q==='落雷')blast(p.x,p.y,44)
   if(q==='连环落雷'){
     blast(p.x,p.y,45)
     blast(b.cx+(p.x>=b.cx?-1:1)*88,p.y-b.dir*34,43)
   }
   if(b.laneTargets.length){b.hazards=b.laneTargets;b.laneTargets=[]}
   if(b.hazards.length){
     // 激光沿原预警带推进，落雷只在实际出手时取一次位置。
     b.strike=1;b.flight=1;b.travel=b.hazards[0].kind==='lane'?(b.phase===3?.75:.85):1.1
     for(const h of b.hazards){
       h.fromX=h.x
       h.fromY=b.cy+(h.y>=b.cy?-1:1)*(b.halfY-16)
     }
     sound(reefSounds[b.skill])
     return
   }
   // 弹数、波数、每波间隔、转角、扇面间距；环形弹按整圆等分。
   const [n,count,gap,spin,spread]={
     '扇形弹幕':[7,1,0,0,.24],'星环':[15,1,0,0,0],
     '交错弹幕':[6,2,.48,.14,.31],'双重星环':[12,2,.55,.26,0],
     '螺旋弹幕':[6,6,.21,.17,0],'追猎':[3,3,.28,-.16,.34],'暴雨':[9,2,.43,.15,.3]
   }[q]
   b.volley={n,count,gap,spin,spread,ring:!spread,i:0,angle:Math.atan2(p.y-b.y,p.x-b.x)}
   burst(b)
 }
 function strike(b,n,source=b){return hurt(Math.max(1,Math.round(n*stats(s.level).damage[b.phase]*(b.attackScale||1))),source)}
 function damage(b){return b.big?[0,8,11,14][b.phase]:b.phase===2?10:7}
 function bolt(b,a,speed){
   const vx=Math.cos(a),vy=Math.sin(a)
   b.bolts.push({x:b.x+vx*b.r*.77,y:b.y+vy*b.r*.77,vx:vx*speed,vy:vy*speed,r:b.phase===3?5.5:5,move:b.move,wave:b.volley.i-1})
 }
 function burst(b){
   const v=b.volley,i=v.i++,a=v.angle,phase=b.phase
   b.strike=1
   const speed=b.big?[0,114,130,146][phase]:phase===2?144:119
   if(v.ring){
     for(let j=0;j<v.n;j++)bolt(b,a+j*tau/v.n+i*v.spin,speed*.83)
   }else{
     for(let j=0;j<v.n;j++)bolt(b,a+(j-(v.n-1)/2)*v.spread+i*v.spin,speed)
   }
   // 最快的螺旋弹幕每 210 毫秒发射，短声均在下一波前收尾。
   sound(reefSounds[b.skill])
   if(v.i===v.count)b.volley=null
   else v.wait=v.gap
 }
 function impact(b){
   let inBeam=false
   for(const h of b.hazards){
     const p=s.p
     if(h.kind==='lane'?Math.abs(p.x-h.x)<h.w/2+p.r:dist(h,p)<h.r+p.r){
       if(h.kind==='lane')inBeam=true
       strike(b,damage(b)+3,h.kind==='lane'?{x:h.x,y:b.y}:h)
     }
     if(!b.big&&b.phase===2&&b.move==='double'){
       // 两处重击各向外震出六枚碎片，彼此错开半个扇区。
       for(let i=0;i<6;i++){
         const a=tau*(i+(h.side>0?.5:0))/6
         b.bolts.push({x:h.x,y:h.y,vx:112*Math.cos(a),vy:112*Math.sin(a),r:5,move:'double',wave:0})
       }
     }
   }
   // 冲刺或受击保护可能免伤，只有离开全部光带才算激光落空。
   if(!inBeam&&b.big&&b.hazards[0]?.kind==='lane')beamLine(b,'miss')
   b.after=.32;sound(reefSounds[b.skill]+'Hit')
   // 第一钳的余波和第二钳的预警同时显示，不额外延长连击间隔。
   if(b.follow)lockClaws(b,true)
 }
 function step(dt){
   const b=s.boss
   b.clock+=dt
   if(b.state!=='dying'){
     const wasOpen=b.gate<1
     if(!b.doorTime&&dt>0)sound('gateClose')
     b.doorTime+=dt
     const q=clamp(b.doorTime/.72,0,1)
     b.gate=q*q*(3-2*q)
     if(wasOpen&&b.gate>=1)sound('gateLock')
   }
   if(b.state==='ambush')return true
   if(canFight())b.time+=dt
   b.flash=Math.max(0,b.flash-dt)
   if(b.comboLeft)b.comboLeft=Math.max(0,b.comboLeft-dt)
   // 以游戏时钟追上当前血量，连发时从上帧可见的余量续接，暂停时冻结。
   if(b.trailTime>0){
     const left=Math.max(0,b.trailTime-dt)
     b.trailHp=b.hp+(b.trailHp-b.hp)*left/b.trailTime
     b.trailTime=left
   }
   if(b.state!=='fight'){
     const shifting=b.state==='shift'
     if(shifting&&b.deep===9&&b.phase===3){
       const t=clamp((b.progress-.1)/.74,0,1),end=b.cy-98+Math.sin(1.8*(b.motion||0))*14
       b.y=b.riseFrom+(end-b.riseFrom)*t*t*(3-2*t)
     }
     if(shifting&&!b.deep)separate(b,false)
     const previous=b.progress
     b.progress=Math.min(1,b.progress+dt/b.span)
     if(shifting&&b.tea===17){
       // 只在掀盖和花瓣散开的那一帧发声，暂停、重绘不会叠音。
       const at=b.phase===2?.32:.46
       if(previous<at&&b.progress>=at)sound(b.phase===2?'teaLid':'teaRage')
     }
     if(b.state==='dying'){
       // 跟随退场时钟跨过快门帧，只响一次。挑战模式保留对白音效，不计底片。
       if(b.deep===9){
         const at=deep.bosses[9].shutterAt/b.span
         if(previous<at&&b.progress>=at){
           if(!s.challenge)s.dock.remaining=1
           sound('shutter')
         }
       }
       const closed=b.gate===1,q=clamp((b.progress-.57)/.4,0,1)
       b.gate=1-q*q*(3-2*q)
       if(closed&&b.gate<1)sound('gateOpen')
     }
     if(b.progress>=1-1e-8){
       if(b.state==='dying')leave(b)
       else{
         b.state='fight';b.cooldown=b.big?.72:.14;b.progress=1;s.p.inv=Math.max(s.p.inv,.85)
         if(b.guardSpan)b.guardAt=b.time
         b.spawn=Math.min(b.spawn,1.5)
       }
     }
     return shifting
   }
   b.strike=Math.max(0,b.strike-dt/.28)
   if(b.after>0){b.after-=dt;if(b.after<=0)b.hazards.length=0}
   if(b.spawn>1&&b.spawn-dt<=1)b.side=s.p.x>b.cx?-1:1
   if((b.spawn-=dt)<=0){
     spawn(b)
     b.spawn=stats(s.level).spawn[b.phase]
   }
   if(b.deep){deep.step(b,s,dt,{hurt,sound,random});return true}
   if(b.tea){tea.step(b,s,dt,{strike,sound,random});separate(b,true);return true}
   if(b.prep>0){
     b.prep-=dt
     if(b.prep<1e-8){b.prep=0;if(b.big)attackQueen(b);else attackCrab(b)}
   }else if(b.follow&&!b.flight){
     if(b.after<=0)castClaws(b,true)
   }else if(b.flight>0){
     b.flight=Math.max(0,b.flight-dt/b.travel)
     if(b.flight<1e-8){b.flight=0;impact(b)}
   }else if(b.volley){
     if((b.volley.wait-=dt)<=0)burst(b)
   }else{
     b.motion=(b.motion||0)+dt*(b.big?.83:b.phase===2?1.7:1.23)
     b.x=b.cx+Math.sin(b.motion)*(b.big?53:93)
     b.y=b.cy+b.dir*(96+Math.sin(b.motion*1.78)*13)
     if((b.cooldown-=dt)<=1e-8)prepare(b)
   }
   for(const u of b.bolts){
     u.x+=dt*u.vx;u.y+=dt*u.vy
     if(dist(u,s.p)<s.bulletRadius+u.r){strike(b,damage(b),Math.atan2(-u.vy,-u.vx));u.done=true}
   }
   b.bolts=b.bolts.filter(u=>!u.done&&Math.abs(u.x-b.cx)<b.halfX&&Math.abs(u.y-b.cy)<b.halfY)
   chatStep(b,s)
   separate(b,true)
   return true
 }
 function separate(b,contactDamage){
   const p=s.p,d=dist(p,b),radius=b.r+p.r
   if(d<radius){
     if(contactDamage)strike(b,b.tea?6+b.phase*2:b.big?8+b.phase*3:damage(b)+2)
     const a=Math.atan2(p.y-b.y,p.x-b.x)
     p.x=clamp(b.x+Math.cos(a)*radius,b.cx-b.halfX+p.r,b.cx+b.halfX-p.r)
     p.y=clamp(b.y+Math.sin(a)*radius,b.cy-b.halfY+p.r,b.cy+b.halfY-p.r)
   }
 }
 return {setup,enter,awaken,step,hit,canFight}
}
module.exports=createEncounter
