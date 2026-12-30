'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {swimSpeed}=require('../minigame/impact')
const {drive,battleFrames,seeded}=require('./balance.cjs')
const {base}=require('../minigame/channels')
const run=(s,n)=>{while(n-->0)s.tick(1/60)}
function dive(level,preview=false,random=seeded(42)){
 const tracks=[],sounds=[],save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-last':level}
 const s=create({random,read:k=>save[k],write:(k,v)=>save[k]=v,music:(on,name)=>tracks.push([on,name]),
  sound:name=>sounds.push(name),bossPreview:preview?level+1:0})
 return {s,tracks,sounds}
}
// 正常关卡和单独试玩使用同一血条。入场对白、攻击预警与转阶段均不得显示招名或解法。
{
 const labels=[],noop=()=>{}
 const {hud}=require('../minigame/boss-view')({}, {box:noop,gradient:noop,label:t=>labels.push(t)})
 for(const level of [2,4,7,9]){
   const s=create({read:k=>({'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-last':level})[k],write:noop,bossPreview:level+1})
   const b=s.boss
   const skills={2:'双钳重砸',4:'触须横扫',7:'绞盘拖网 · 从缺口穿过去',9:'吞潮 · 躲到岩柱后方'}
   for(const preview of [true,false])for(const keyboard of [true,false]){
     for(let phase=1;phase<=(b.big?3:2);phase++)for(const state of ['ready','fight','shift']){
       Object.assign(s,{previewBoss:preview,keyboard,mode:state==='ready'?'ready':'play',
         noticeTime:1.5,notice:'穿甲枪 · 按住连射',noticeAction:''})
       Object.assign(b,{active:true,state:state==='ready'?'fight':state,phase,time:8,phaseAt:0,rageAt:0,
         prep:.5,skill:skills[level],cast:{move:'hush',age:.34,cover:true,hit:2.32}})
       labels.length=0;hud(s,0)
       assert.deepEqual(labels,[b.name,Math.ceil(b.hp)+' / '+b.max],
         [level,phase,state,preview,keyboard].join(' '))
     }
   }
 }
}
for(let i=1;i<=4;i++){
 const {s}=dive(i)
 const a=s.home
 assert.equal(a.station,i)
 assert.equal(a.name,s.routes[i-1].to)
 s.move(-a.ux,-a.uy);s.dash();run(s,120)
 assert((s.p.x-a.x)*a.ux+(s.p.y-a.y)*a.uy>=-63)
 assert(!base(s,a.x-a.ux*117,a.y-a.uy*117,s.p.r,'player'))
 assert.equal(s.air,100);assert.equal(s.mode,'play')
}
// 沿末段斜水道接近铁门，正常过弯或斜向冲刺都能拾瓶，沿右侧绕行则带着余氧进场。
for(const approach of ['swim','dash','skip']){
 const {s}=dive(2),b=s.boss,skip=approach==='skip'
 const bottles=s.items.filter(a=>a.gateSupply)
 assert.equal(bottles.length,1)
 const [tank]=bottles
 assert(base(s,b.cx+75,b.cy+197,s.p.r,'player'))
 assert(!base(s,b.cx+110,b.cy+197,s.p.r,'player'),'不能穿过门柱')
 assert.equal(tank.kind,'tank');assert.equal(tank.x,b.cx);assert.equal(tank.y,b.cy+247)
 const turn=s.sea.main.at(-1).a,start=s.sea.at(turn.d-100)
 Object.assign(s.p,start)
 s.air=37;s.move(skip?0:turn.x-start.x,turn.y-start.y)
 if(approach==='dash')s.dash()
 for(let j=0;!b.active&&j<150;j++){
   const picked=tank.gone
   if(s.p.y<=turn.y+1)s.move(0,-1)
   run(s,1)
   if(!picked&&tank.gone){
     assert(!skip&&!b.active)
     if(approach==='dash')assert(s.p.dash>0)
     assert.equal(s.air,100)
   }
 }
 assert.equal(b.state,'fight');assert.equal(s.tanks,skip?0:1)
 assert.equal(!!tank.gone,!skip)
 if(skip)assert(Math.abs(s.air-(37-s.elapsed*s.route.drain))<1e-6,'绕过补给瓶时不能自动回氧')
 else assert(s.air>90&&s.air<100,'补氧之后要继续正常耗氧')
}
// 拾信独立于击破和通关。停留超过普通掉落物的寿命，再分别验证绕过和游近。
for(const collect of [false,true]){
 const {s}=dive(2,true),b=s.boss
 s.begin()
 for(let i=0;i<battleFrames&&b.state!=='dead';i++)drive(s,s.goal)
 assert.equal(b.state,'dead')
 assert.equal(s.bossRecords[2].kills,1)
 assert(b.mailDrop&&!s.crabMail&&!b.letterUnlocked)
 const at={...b.mailDrop}
 assert(Math.hypot(at.x-s.p.x,at.y-s.p.y)>29)
 s.move(0,0);run(s,16*60)
 assert.deepEqual(b.mailDrop,at,'原地等候时信应留在落点')
 assert(!s.account.hasCrabMail())
 assert.equal(s.progress(2,false).found,0)
 if(collect){
   for(let i=0;i<180&&b.mailDrop;i++)drive(s,at)
   assert(!b.mailDrop&&s.crabMail&&b.letterUnlocked)
   const saved=s.progress(2,false)
   assert.equal(saved.total,4)
   assert.equal(saved.found,1)
   assert.equal(saved.list.find(q=>q.bit&saved.mask).rarity,'稀有')
   assert.equal(saved.score,10,'登艇前就应记入收集进度（藏品占 40 分，已找到 1/4）')
   assert(Math.hypot(at.x-s.p.x,at.y-s.p.y)<=29)
 }else{
   // 先水平移到信件的另一侧，再绕过落点游向闸口。
   const x=b.cx+(at.x<b.cx?105:-105)
   for(const pt of [{x,y:s.p.y},{x,y:b.cy-115}]){
     for(let i=0;i<180&&Math.hypot(pt.x-s.p.x,pt.y-s.p.y)>5;i++)drive(s,pt)
   }
 }
 for(let i=0;i<600&&s.mode==='play';i++)drive(s,s.goal)
 assert.equal(s.mode,'win')
 assert.equal(!!b.letterUnlocked,collect)
 assert.equal(s.account.hasCrabMail(),collect)
 assert.equal(s.progress(2,false).found,Number(collect))
 // 已入柜后不重复发信，也不再掉瓶。开闸时自动满氧。
 if(collect){
   s.reset(2);s.begin()
   for(let i=0;i<battleFrames&&s.boss.state!=='dead';i++)drive(s,s.goal)
   assert(!s.boss.mailTank&&!s.boss.mailDrop&&!s.boss.letterUnlocked)
   assert.equal(s.progress().added,0)
   assert.equal(s.air,100)
   assert.equal(s.progress().found,1)
 }
}
// 夜灯留在地上就离开。再次击破仍能拿到，读过后不再重复掉落。
{
 const {s}=dive(4,true)
 for(const pick of [false,true,null]){
   s.reset(4);s.begin()
   for(let j=0;j<battleFrames&&s.boss.active;j++)drive(s,s.goal)
   const b=s.boss
   assert.equal(b.state,'dead')
   assert(s.awaitingRadio());s.advanceRadio();s.advanceRadio();assert(!s.awaitingRadio())
   if(pick==null){
     assert(!b.lampDrop&&s.queenDrop,'已解锁不重复掉落')
     break
   }
   const at=b.lampDrop
   assert(at)
   if(pick)for(let n=0;n<180&&b.lampDrop;n++)drive(s,at)
   else{
     const x=b.cx+(at.x<b.cx?102:-102)
     for(const pt of [{x,y:s.p.y},{x,y:b.cy+120}])
       for(let n=0;n<180&&Math.hypot(pt.x-s.p.x,pt.y-s.p.y)>5;n++)drive(s,pt)
   }
   for(let n=0;n<500&&s.mode==='play';n++)drive(s,s.goal)
   assert.equal(s.mode,'win')
   assert.equal(s.account.hasQueenDrop(),pick)
   assert.equal(!!b.lampUnlocked,pick)
 }
}
// 冲刺跨门时不打断正在生效的无敌，也不能重置冲刺冷却。
for(const level of [2,4]){
 const {s}=dive(level),b=s.boss,p=s.p
 Object.assign(p,{x:b.cx-38,y:b.cy-b.dir*205})
 s.move(0,b.dir);s.dash()
 const initial={...p}
 run(s,5)
 assert.equal(b.state,'fight');assert.equal(p.x,initial.x)
 assert(Math.abs(p.y-initial.y-b.dir*s.dashRules.speed*5/60)<1e-6)
 for(const k of ['dash','shield','boost'])assert(Math.abs(p[k]-initial[k]+5/60)<1e-6,k)
}
for(const i of [2,4]){
 const {s,tracks,sounds}=dive(i),b=s.boss
 run(s,90);s.begin()
 // 偏离中线游进闸门，持续斜向射击；两间首领房都不得重置位置、朝向或子弹。
 Object.assign(s.p,{x:b.cx+23,y:b.cy-b.dir*173})
 if(b.big)s.air=48
 s.move(0,b.dir);s.aim(-.16,b.dir,40)
 const startY=s.p.y
 run(s,1)
 assert.equal(b.state,'waiting')
 assert(!s.bossMet[i]&&!s.account.metBoss(i),'门外未登记相遇')
 const {x,y,face,angle}=s.p,clock=b.clock,shot=s.shots[0]
 run(s,1)
 assert.equal(s.p.inv,0,'关门时不应触发受伤闪烁')
 assert(Math.abs(b.clock-clock-1/60)<1e-8,'进门时延续同一段待机动画')
 assert.equal(b.state,'fight');assert.equal(s.weapon,0)
 assert(s.bossMet[i]&&s.account.metBoss(i)&&!s.bossRecords[i].kills,'第一次入场解锁基础小传')
 assert.equal(s.p.x,x);assert(Math.abs((s.p.y-y)-(y-startY))<1e-6)
 assert.equal(s.p.face,face);assert.equal(s.p.angle,angle)
 assert.equal(s.my,b.dir);assert(s.shooting&&shot&&s.shots.includes(shot))
 if(b.big)assert.equal(s.air,100);else assert(s.air<100)
 assert.deepEqual(s.ammo,s.capacity)
 assert(b.active);assert.equal(s.mode,'play')
 assert.deepEqual(tracks.at(-1),[true,'battle'])
 assert(!base(s,s.goal.x,s.goal.y,13,'player'))
 const entry=s.elapsed
 assert.equal(b.gate,0)
 run(s,18);assert(b.gate>0&&b.gate<1);assert(s.elapsed>entry&&s.fired>1)
 s.pause();const at=b.gate;run(s,60);assert.equal(at,b.gate)
 assert.deepEqual(tracks.at(-1),[false,'battle']);s.resume()
 run(s,26);assert.equal(b.gate,1);assert(sounds.includes('gateLock'))
 assert(!base(s,b.cx,b.cy-b.dir*(b.halfY+10),13,'player'),'封闸后不能退回水道')
 let frames=0,shifts=0,dying=0,last='',crowd=0,opening=false
 while(b.active&&s.mode==='play'&&++frames<battleFrames){
   const gate=b.gate
   drive(s,s.goal)
   if(b.state!==last&&b.state==='shift'){
     shifts++;assert.equal(b.hp,b.max*(b.big?(shifts===1?.6:.2):.4))
     assert.equal(b.phase,1+shifts)
     assert.equal(b.bolts.length+b.hazards.length+s.darts.length,0)
   }
   if(b.state==='dying'){
     dying++
     assert(b.gate<=gate)
     if(b.gate>0&&b.gate<1)opening=true
   }
   if(b.active)crowd=Math.max(crowd,s.enemies.length)
   last=b.state
 }
 assert.equal(b.state,'dead');assert(!b.active);assert.equal(shifts,i===4?2:1)
 assert(opening,'击败首领后闸门应逐帧开启')
 assert.equal(b.gate,0)
 if(!b.big)assert(sounds.includes('crabRage'))
 assert(base(s,b.cx,b.cy+b.dir*(b.halfY+10),13,'player'),'击败后出口应畅通')
 assert(dying>=115);assert(sounds.includes('bossFall'));assert.deepEqual(tracks.at(-1),[true,'tide'])
 assert(b.serial>=3&&crowd<=(i===4?3:2));assert(s.bubbles>0&&s.salvaged>0)
 assert.equal(s.enemyCounts.reduce((a,n)=>a+n,0),s.kills-1,'只计亲手击败的增援，不计首领与清场')
 assert(!s.crabMail&&!s.queenDrop,'只击败没有拾取不解锁藏品正文')
 if(b.big){
   const at={...b.lampDrop}
   assert(Math.hypot(s.p.x-at.x,s.p.y-at.y)>29)
   const time=s.elapsed,air=s.air
   assert(s.awaitingRadio());run(s,401)
   assert(s.awaitingRadio());assert.equal(s.elapsed,time);assert.equal(s.air,air)
   run(s,1);assert(!s.awaitingRadio())
   s.move(0,0);run(s,16*60)
   assert.deepEqual(b.lampDrop,at,'夜灯须原地等待')
   assert(!s.account.hasQueenDrop())
   for(let n=0;n<180&&b.lampDrop;n++)drive(s,at)
   assert(!b.lampDrop&&s.account.hasQueenDrop()&&s.queenDrop&&b.lampUnlocked)
   assert.equal(s.progress().total,3,'独立故事掉落不改变普通藏品任务')
 }
 for(let n=0;s.mode==='play'&&n<500;n++)drive(s,s.goal)
 assert.equal(s.mode,'win')
 if(i===2){
   s.next();assert.equal(s.mode,'transit');run(s,146)
   assert.equal(s.mode,'transit');run(s,1);assert.equal(s.mode,'ready')
   assert.equal(s.dock.arrival,0);run(s,92);assert(s.dock.arrival<1)
   run(s,1);assert.equal(s.dock.arrival,1);assert.equal(s.dock.open,0)
   assert.equal(s.elapsed,0);assert.equal(s.home.name,'潜艇补给舱')
 }
 // 复活保留首领血量和阶段。重新挑战要清空残余伤害、弹幕和掉落。
 const trial=dive(i,true),g=trial.s
 assert.equal(g.mode,'ready')
 assert.equal(g.boss.state,'fight');assert.equal(g.air,100)
 assert.deepEqual(g.ammo,g.capacity)
 g.begin();run(g,125)
 assert.equal(g.boss.state,'fight')
 g.boss.hp-=120;g.air=.001;run(g,1);assert.equal(g.mode,'lost')
 g.revive();run(g,182);g.closeDemo();assert.equal(g.mode,'play');assert.equal(g.air,100)
 assert.equal(g.boss.hp,g.boss.max-120);assert.deepEqual(trial.tracks.at(-1),[true,'battle'])
 g.reset();assert(g.boss.active);assert.equal(g.boss.hp,g.boss.max)
 assert.equal(g.enemies.length+g.items.length+g.boss.bolts.length,0)
}
// 用实弹跨过每道血线。转阶段时只有首领停招，玩家可继续走位、开火、换弹和冲刺。
for(const [level,phase,ratio] of [[2,1,.4],[4,1,.6],[4,2,.2]]){
 for(const dashFirst of [false,true]){
   const {s}=dive(level,true,()=>0),b=s.boss,p=s.p,threshold=b.max*ratio
   s.begin()
   Object.assign(b,{phase,hp:threshold+1,spawn:100,cooldown:b.big?5:1/60})
   // 8 发/秒的步枪拉开约半个射击间隔的距离，保证首发触发转阶段时第二发已在途中。
   p.y=b.cy-b.dir*((b.big?60:25)+(dashFirst?0:55))
   if(dashFirst)s.choose(0)
   s.move(1,0);s.aim(0,b.dir,40)
   if(dashFirst){s.off();assert(s.reloadGun());s.dash()}
   run(s,1)
   if(!b.big)assert.equal(b.clawTargets.length,1)
   for(let i=1;i<20&&b.state==='fight';i++)run(s,1)
   assert.equal(b.state,'shift');assert.equal(b.phase,phase+1);assert.equal(b.hp,threshold)
   assert.equal(b.trailHp,threshold+1)
   assert(b.trailTime>0)
   assert.equal(b.clawTargets.length,0,'转阶段应取消上个阶段的落点提示')
   const {air,fired,reload,elapsed}=s,x=p.x
   if(dashFirst){
     assert(p.dash>0&&reload>0,'转阶段不能中断正在进行的冲刺和装填')
     run(s,10)
     assert(p.x>=b.cx+109&&s.reload<reload&&s.reload>0)
     assert.equal(s.air,air)
   }else{
     assert(s.shooting&&s.shots.length>0,'连射不中断，已发出的步枪子弹应保留')
     const next=s.shots[0],y=next.y
     run(s,1)
     assert((next.y-y)*b.dir>0&&p.x>x,'移动和在途子弹不应停顿')
     run(s,12)
     assert(s.fired>fired&&b.hp<threshold,'持续射击可在转阶段期间造成伤害')
     assert.equal(s.air,air)
     s.off();s.choose(0);assert.equal(s.weapon,0)
     s.aim(0,b.dir,40);s.off()
     assert.equal(s.ammo[0],11);assert(s.reloadGun())
     s.move(-1,0);s.dash();assert(p.dash>0)
     const start=p.x
     run(s,14)
     assert(Math.abs(start-p.x-110)<1e-6&&s.reload>0&&s.reload<1.2)
     assert.equal(s.air,air-3,'转阶段只扣主动冲刺的氧气')
   }
   assert.equal(b.state,'shift');assert.equal(s.elapsed,elapsed)
   run(s,90)
   assert.equal(b.state,'fight');assert.equal(s.reload,0);assert.equal(s.ammo[0],12)
   assert.equal(b.trailHp,b.hp);assert.equal(b.trailTime,0)
 }
}
// 第一章发射和落点分别发声，每一波只响一次。用实际播放回调检查暂停与时序。
const reefFires=new Set(),reefHits=new Set()
function checkFire(sounds,skill,name){
 const id='reef'+name
 assert.deepEqual(sounds.filter(k=>k.startsWith('reef')),[id],skill)
 reefFires.add(id)
 return id
}
function checkHit(sounds,skill,id){
 assert.deepEqual(sounds.filter(k=>k.startsWith('reef')),[id,id+'Hit'],skill)
 reefHits.add(id+'Hit')
}
// 只有飞钳在起手时锁定路径与落点。起手和飞行期间均不跟随游动的玩家。
for(const [phase,order] of [[1,['claw','fan','double','ring']],[2,['ring','claw','fan','double']]]){
 const rage=phase===2
 for(const [step,move] of order.entries()){
   const smash=move==='claw'||move==='double'
   for(const dodge of smash?['','early','late']:['']){
     const {s,sounds}=dive(2,true,()=>(step+.5)/4),b=s.boss
     s.begin();s.p.inv=0
     Object.assign(b,{phase,hp:rage?b.max*.4:b.max,spawn:100,cooldown:1/60})
     run(s,1);assert.equal(b.move,move)
     assert(b.prep>0&&b.prep<=b.prepare,b.skill)
     const prep=b.prep,{x,y}=s.p,targets=(b.clawTargets||[]).map(h=>({...h}))
     assert.equal(targets.length,smash?(move==='double'?2:1):0,b.skill)
     if(smash){
       assert.equal(targets[0].x,x);assert.equal(targets[0].y,y)
       for(const h of targets)assert(Number.isFinite(h.fromX)&&Number.isFinite(h.fromY)&&h.r>0)
     }
     s.pause();run(s,10);assert.equal(b.prep,prep);s.resume()
     if(dodge==='early')s.move(1,0)
     for(let i=0;b.prep>0;i++){
       assert(i<90,b.skill+' 起手未结束')
       assert.equal(b.bolts.length+b.hazards.length+s.hits,0,b.skill)
       assert.deepEqual(b.clawTargets||[],targets)
       run(s,1)
     }
     assert.equal(b.strike,1,b.skill)
     const id=checkFire(sounds,b.skill,(rage?['Crown','Chase','Cross','Quake']:['Pincer','Chip','Twins','Spine'])[step])
     assert.equal(b.clawTargets?.length||0,0)
     if(smash){
       assert.equal(b.flight,1)
       assert.equal(b.hazards.length,move==='double'?2:1)
       assert.deepEqual(b.hazards,targets,'实际飞钳路径必须匹配起手提示')
       assert.equal(s.p.x>x,dodge==='early')
       s.pause();run(s,10);assert.equal(b.flight,1);s.resume()
       if(dodge)s.move(1,0)
       for(let i=0;b.flight>0;i++){
         assert(i<80,b.skill+' 未能落地')
         assert.equal(b.hazards[0].x,x);assert.equal(b.hazards[0].y,y)
         assert.equal(s.hits,0,b.skill)
         if(rage&&move==='claw'&&s.p.x>x+70)s.move(0,0)
         s.air=100;run(s,1)
       }
       assert(b.after>0,b.skill)
       checkHit(sounds,b.skill,id)
       assert.equal(s.hits,dodge?0:1,b.skill)
       assert.equal(Math.round(100-s.air),dodge?0:rage?13:10,b.skill)
       if(move==='double'){
         assert.equal(b.bolts.length>0,rage,'双钳震波弹')
         if(rage&&dodge)assert.equal(b.bolts.length,12,'暴怒双钳的两处落点各发六枚碎片')
       }
       if(rage&&move==='claw'){
         const follow=b.clawTargets.map(h=>({...h}))
         assert.equal(follow.length,1);assert.equal(follow[0].x,s.p.x,'第一钳落地时重新锁定')
         if(dodge)s.move(-1,0)
         for(let i=0;i<90&&!b.flight;i++){
           assert.deepEqual(b.clawTargets,follow)
           run(s,1)
         }
         assert.deepEqual(sounds.filter(k=>k.startsWith('reef')),[id,id+'Hit',id])
         assert(b.flight>0&&b.move==='claw','暴怒后应有第二次飞钳')
         assert.deepEqual(b.hazards,follow,'第二次追击不能偏离预警位置')
         if(dodge)assert(s.p.x<follow[0].x)
       }
     }else{
       // 逐帧收集每一波新弹，已飞出场地的弹丸也计入它原本所属的那一圈。
       const waves=new Map(),ring=move==='ring'
       for(let frame=0;;frame++){
         assert(frame<120,b.skill+' 连发未结束')
         for(const u of b.bolts){
           assert.equal(u.move,move)
           if(!waves.has(u.wave))waves.set(u.wave,new Set())
           waves.get(u.wave).add(u)
         }
         if(!b.volley)break
         run(s,1)
       }
       assert.deepEqual(sounds.filter(k=>k.startsWith('reef')),Array(waves.size).fill(id),b.skill)
       assert.deepEqual([...waves.values()].map(w=>w.size),ring?(rage?[11,11,11]:[11]):rage?[7,7]:[5],b.skill)
       if(rage&&ring){
         const directions=[...waves.values()].map(w=>{
           const u=[...w][0]
           return Math.atan2(u.vy,u.vx)
         })
         for(let j=1;j<3;j++)assert(Math.abs(Math.sin((directions[j]-directions[j-1])*11/2))>.01,'相邻刺环应错开')
       }
       b.bolts=[{x:s.p.x,y:s.p.y,vx:0,vy:0,r:5}];s.p.inv=0;s.air=100
       run(s,1)
       assert.equal(Math.round(100-s.air),rage?10:7)
     }
   }
 }
}
// 用随机源的四个区间逐个验证灯母起手、发射、命中与闪避，预警须在发射前出现。
for(const [level,phase,counts] of [[4,1,[7,0,15,0]],[4,2,[0,6,0,12]],[4,3,[6,0,3,9]]]){
 for(const [index,n] of counts.entries()){
   for(const dodge of n?[false]:[false,true]){
     const {s,sounds}=dive(level,true,()=>(index+.5)/4),b=s.boss
     s.begin();s.p.inv=0
     Object.assign(b,{phase,spawn:100,cooldown:2/60})
     run(s,1)
     assert.equal(b.bolts.length+b.hazards.length+b.strike,0)
     run(s,1)
     assert(b.prep>=.4&&b.prepare===b.prep)
     const lanes=b.laneTargets.map(({x,y,w})=>({x,y,w}))
     assert.equal(lanes.length,({'触须横扫':1,'雷幕':2,'雷狱':3})[b.skill]||0)
     if(lanes.length)assert(b.prep+b.travel>=1.5)
     for(let i=0;b.prep>0;i++){
       assert(i<60)
       assert.equal(b.strike+b.flight+b.bolts.length+s.hits,0)
       run(s,1)
     }
     assert.equal(b.laneTargets.length,0)
     if(lanes.length)assert.deepEqual(b.hazards.map(({x,y,w})=>({x,y,w})),lanes)
     assert.equal(b.strike,1,b.skill)
     const id=checkFire(sounds,b.skill,[null,['Fan','Bolt','Halo','Whip'],['Curtain','Weave','Chain','Orbit'],['Spiral','Prison','Hunt','Rain']][phase][index])
     assert.equal(b.clawTargets?.length||0,0)
     assert.equal(b.bolts.length,n,b.skill);assert.equal(s.hits,0)
     if(n){
       const count=b.volley?.count||1
       for(let i=0;b.volley;i++){
         assert(i<120,b.skill)
         run(s,1)
       }
       assert.deepEqual(sounds.filter(k=>k.startsWith('reef')),Array(count).fill(id),b.skill)
       continue
     }
     assert.equal(b.flight,1);assert(b.hazards.length)
     const {x,y}=s.p
     s.pause();run(s,10);assert.equal(b.flight,1);s.resume()
     const frames=Math.round(b.travel*60)-1
     if(dodge&&b.skill==='雷狱'){
       // 游到两道雷束的空隙中央就停，持续横移会撞上相邻雷束。
       const offset=(lanes[1].x-lanes[0].x)/2
       const n=Math.round(Math.abs(offset)*60/swimSpeed(level,true))
       assert(n>0&&n<=frames,'落雷前应能游到空隙中央')
       s.move(Math.sign(offset),0);run(s,n);s.move(0,0);run(s,frames-n)
     }else{
       if(dodge)s.move(1,0)
       run(s,frames)
     }
     assert.equal(b.hazards[0].x,x);assert.equal(b.hazards[0].y,y)
     assert.equal(s.hits,0,b.skill);assert(b.flight>0)
     s.air=100;run(s,1)
     assert.equal(b.flight,0);assert(b.after>0)
     assert.equal(s.hits,dodge?0:1,b.skill)
     checkHit(sounds,b.skill,id)
     assert.equal(Math.round(100-s.air),dodge?0:[0,11,14,17][phase])
     s.p.inv=0;run(s,8);assert.equal(s.hits,dodge?0:1,'余波不能重复伤害')
   }
 }
}
// 单独测试粗激光。覆盖两端墙角和每个整数横坐标，先原地反应 300 ms，再以正常游速躲避。
let positions=0,maxFrames=0
for(const [phase,index] of [[1,3],[2,0],[3,1]]){
 const {s:arena}=dive(4,true),limit=arena.boss.halfX-arena.p.r
 for(let dx=-limit;dx<=limit;dx++){
   const {s}=dive(4,true,()=>(index+.5)/4),b=s.boss
   s.begin()
   Object.assign(s.p,{x:b.cx+dx,y:b.cy-100,inv:0})
   Object.assign(b,{phase,spawn:100,cooldown:1/60})
   run(s,1)
   const zones=b.laneTargets.map(({x,w})=>({x,w}))
   assert.equal(zones.length,phase)
   assert.equal(zones[0].x,s.p.x)
   run(s,18)
   const stride=swimSpeed(s.level,true)/60
   let dest
   for(let n=1;n<=70&&!dest;n++)for(const side of [-1,1]){
     const x=s.p.x+stride*n*side
     if(Math.abs(x-b.cx)<=limit&&zones.every(h=>Math.abs(x-h.x)>=h.w/2+s.p.r+4)){dest={side,n};break}
   }
   assert(dest,b.skill+' 无横移空间 '+dx)
   s.move(dest.side,0);run(s,dest.n);s.move(0,0)
   assert(!b.after&&s.p.inv===0)
   for(let i=0;!b.after&&i<110;i++)run(s,1)
   assert(b.after>0)
   assert.equal(s.hits,0,b.skill+' 横移受击 '+dx)
   assert.deepEqual(b.hazards.map(({x,w})=>({x,w})),zones)
   maxFrames=Math.max(maxFrames,dest.n);positions++
 }
}
console.log('PASS laser lanes',positions,'positions, max swim frames after 300 ms reaction',maxFrames)
// 分阶段采样招式。这里只检查抽招、重复限制与弹幕伤害，实战另见 no-hit-check.cjs。
for(const [level,phase] of [[2,1],[2,2],[4,1],[4,2],[4,3]]){
 const {s}=dive(level,true),b=s.boss
 s.begin()
 b.phase=phase;b.spawn=100
 const moves=[]
 for(let j=0;j<60*70;j++){
   s.p.inv=1;s.air=100;run(s,1)
   if(b.prep>0&&b.prep===b.prepare)moves.push(b.skill)
 }
 assert(moves.length>15)
 assert.equal(new Set(moves).size,4)
 assert(moves.every((m,i)=>m!==moves[i-1]),'同一招不应连抽')
 assert(moves.some((m,i)=>i>=4&&m!==moves[i-4]),'不应按固定四招轮换')
 if(!b.big)continue
 b.bolts=[{x:s.p.x,y:s.p.y,vx:0,vy:0,r:5}];s.p.inv=0;s.air=100
 run(s,1)
 assert.equal(Math.round(100-s.air),[0,8,11,14][phase])
}
assert.equal(reefFires.size,20);assert.equal(reefHits.size,9)
console.log('PASS 第一章 20 招独立发声，9 种落点响声，飞钳追击和多波弹幕逐波触发')
console.log('PASS continuous entry, gates, locked claw warnings, 40/60/20 transitions with movement, firing, dash and reload, 8 crab moves, 12 queen moves, summons, loot, revival, music, defeat and dodging')
