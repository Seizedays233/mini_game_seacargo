'use strict'
// 真实输入从闸门外游到收件舱，不重写首领血量、弹药或氧气。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {swimSpeed}=require('../minigame/impact')
const deep=require('../minigame/deep-battle')
const {drive,seeded}=require('./balance.cjs')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
function gate(level){
 const data={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-last':level,'harbor-v1-arsenalBits':level===7?3:7}
 const s=create({read:k=>data[k],write:(k,n)=>data[k]=n,random:seeded(79),desktop:true,bossPreview:level+1,gatePreview:true})
 s.begin()
 return s
}
function huntLamp(s){
 const p=s.p,a=s.boss.cast
 // 有真灯就中断清兵，打断围猎后继续横移、清理远程增援并回收补给。
 if(a?.move!=='trio'||a.age<1.2||a.age>=4.37||a.broken!=null)return drive(s,s.goal)
 if(s.weapon!==0){s.off();s.choose(0)}
 if(s.aimLock)s.off()
 s.aim(a.lamp.x-p.x,a.lamp.y-p.y,40)
 s.tick(1/60)
}
function battle(level){
 const s=gate(level),b=s.boss,states=new Set(),seen=new Set()
 // 同帧可能有多枚子弹连续命中。逐次核对锁血值，再验证整场战斗确实跨过每道门槛。
 const expected=level===7?[2800,1120]:[3900,2535,1170]
 const copy=gate(level)
 const encounter=require('../minigame/boss')(copy,{sound(){},music(){}})
 encounter.enter(true)
 if(level===9)encounter.awaken(true)
 assert.equal(copy.boss.hp,expected[0])
 for(const hp of expected.slice(1)){
   encounter.hit(5000)
   assert.equal(copy.boss.hp,hp)
 }
 const phases=new Set()
 assert.equal(b.dir,1);assert.equal(b.state,'waiting')
 for(let i=0;i<12000&&s.mode==='play';i++){
   if(b.phase===3&&b.active&&s.canFight())huntLamp(s)
   else drive(s,s.goal)
   phases.add(b.phase)
   assert(b.hp<=expected[b.phase-1])
   states.add(b.state)
   if(!b.cast||seen.has(b.cast.move))continue
   seen.add(b.cast.move)
   const snap=capture({...s,mode:'lost'})
   assert(valid(s,snap),b.cast.move+' 快照损坏')
   const restored=gate(level)
   assert(restore(restored,snap))
   assert.deepEqual(restored.boss.cast,b.cast)
   assert.equal(restored.boss.name,b.name)
   snap.boss.cast.age=10
   assert(!valid(s,snap))
 }
 assert.deepEqual([...phases],expected.map((_,i)=>i+1))
 // 阶段可以在抽完四招前结束，实战仅要求每段招牌招都已实际施放。
 for(const set of deep.pools[level])assert(seen.has(set[0]),'未见 '+set[0])
 assert.deepEqual([...states],['waiting',...(level===9?['ambush']:[]),'fight','shift','dying','dead'])
 assert.equal(s.mode,'win')
 assert.equal(s.revives,0)
 assert.equal(s.bossDamage,b.max)
 assert.equal(b.active,false);assert.equal(b.gate,0)
 assert(!b.lampDrop&&!b.mailDrop)
 assert(s.bossMet[level]);assert.equal(s.bossRecords[level].kills,1)
 assert.equal(s.goal.station,level+1)
 console.log('PASS',b.name,Math.round(b.time)+'s',s.goal.name,'阶段、预警、救援恢复、开门、停靠、图鉴')
}
function mobs(){
 const p={x:100,y:0,r:12},s={p,darts:[]}
 const actions={blocked:()=>false,hurt:()=>false,slide:()=>false,sound:()=>{},powder:{strike:()=>false}}
 const enemy=type=>({x:0,y:0,ox:0,oy:0,r:14,angle:0,id:2,wait:0,state:'patrol',type})
 function step(e,dt){
   e.wait-=dt;deep.enemy(e,s,dt,actions,p.x,p.y,Math.hypot(p.x,p.y))
 }
 const front={k:0,a:Math.PI},back={k:6,a:0,back:true}
 const fish=enemy(5)
 step(fish,.01);assert.equal(fish.state,'flank')
 step(fish,.4);assert.equal(fish.state,'rush')
 const shell=enemy(6)
 assert.equal(deep.impact(shell,10,front),0)
 step(shell,.01);assert.equal(deep.impact(shell,10,front),45)
 step(shell,deep.clam.wind);assert.equal(s.darts.length,5)
 assert(s.darts.splice(0).every(b=>b.heat))
 assert.equal(deep.impact(shell,10,back),45)
 step(shell,deep.clam.exposed);assert.equal(deep.impact(shell,10,back),0)
 const worm=enemy(7)
 step(worm,.01);assert.equal(worm.state,'pull')
 deep.impact(worm,10,back);assert.equal(worm.state,'rest')
 const mirror=enemy(8)
 assert(deep.impact(mirror,10,front)<10)
 assert.equal(deep.impact(mirror,10,back),10)
 const sponge=enemy(9)
 for(let j=0;j<9;j++)deep.impact(sponge,7,{k:4,a:j*.1+Math.PI})
 step(sponge,.9);assert.equal(s.darts.length,1)
 assert(Math.cos(s.darts[0].a)>.99&&s.darts[0].muzzleRange>0)
 console.log('PASS 五种海沟生物的攻击、减伤、断索及单次回声')
}
// 单独校验危险区域，去除小怪和角色受击无敌时间的干扰。
function fixture(big,phase,index=0,hz=60){
 const b={deep:big?9:7,big,cx:0,cy:0,x:0,y:96,r:big?62:43,phase,cooldown:0}
 const s={p:{x:0,y:0},items:[],darts:[]},hits=[],tones=[]
 const actions={sound:key=>tones.push(key),hurt:n=>hits.push(n),random:()=>.26}
 deep.reset(b)
 // 先标记本轮其余招式已用，让单招断言不依赖随机源与洗牌实现。
 if(index){
   b.recent=deep.pools[b.deep][phase-1].map((_,i)=>i).filter(i=>i!==index)
   b.round=b.recent.length
 }
 const tick=()=>deep.step(b,s,1/hz,actions)
 tick()
 const a=b.cast
 function to(time){while(a.age+1e-8<time&&a===b.cast)tick()}
 return {a,b,s,p:s.p,tones,hits,to,tick,sound:actions.sound}
}
function moves(){
 for(const hz of [30,60,120]){
   const get=(big,phase,round)=>fixture(big,phase,round,hz)
   const dash=get(false,1,0)
   dash.to(1.31);assert.equal(dash.hits.length,0)
   dash.to(3);assert.equal(dash.hits.length,1)
   assert(dash.b.exposed>0);assert.equal(deep.hit(dash.b,100,dash.sound),145)
   const slam=get(false,1,1)
   slam.to(1.45);assert(deep.hidden(slam.b));slam.p.x=86
   slam.to(2.48);assert.equal(slam.a.target.x,0);assert(!slam.hits.length)
   const impact=get(false,1,1)
   impact.to(3.2);assert.equal(impact.hits.length,1)
   const pendulum=get(false,2,0)
   pendulum.p.x=41;pendulum.to(4);assert.equal(pendulum.hits.length,2)
   const inside=get(false,2,0)
   inside.p.x=-135;inside.to(4);assert(!inside.hits.length)
   const rock=get(true,1,0)
   Object.assign(rock.p,{x:130,y:-92});rock.to(2.22)
   assert(rock.b.cover);assert.equal(rock.p.x,130)
   rock.to(3);assert(rock.b.exposed>0&&!rock.s.darts.length)
   const whirl=get(true,1,0)
   whirl.to(2.6);assert.equal(whirl.hits.length,1)
   const hunt=get(true,2,0)
   hunt.to(.9);assert(deep.hidden(hunt.b))
   deep.onShot(hunt.b,{x:-80,y:-85},hunt.sound);hunt.to(2.1)
   deep.onShot(hunt.b,{x:96,y:24},hunt.sound);hunt.to(3.45)
   deep.onShot(hunt.b,{x:11,y:80},hunt.sound)
   assert.deepEqual(hunt.a.target,{x:96,y:24})
   hunt.p.x=96;hunt.p.y=24;hunt.to(5.6)
   assert.equal(hunt.hits.length,1)
   const quiet=get(true,2,0)
   quiet.to(5);assert(!quiet.hits.length);assert(quiet.b.exposed>0)
   const fail=get(true,3,0)
   fail.to(2.1);fail.p.x=37;fail.p.y=24
   assert.equal(fail.a.targets.filter(v=>Math.hypot(v.x-37,v.y-24)<=53).length,2)
   fail.to(4.9);assert.equal(fail.hits.length,1)
   for(let i=0;i<55*hz&&(fail.b.cast===fail.a||fail.b.cast?.move!=='trio');i++)fail.tick()
   assert.equal(fail.b.cast?.move,'trio')
   assert.notEqual(fail.a.real,fail.b.cast.real)
 }
 console.log('PASS 30/60/120 Hz 扫掠、重砸、回摆、岩柱、最后枪声、静默扑空、围猎重叠和真身换位')
}
function newMoves(){
 for(const hz of [30,60,120]){
   const get=(phase,move)=>{
     const big=move!=='snare'&&move!=='haul'
     const index=deep.pools[big?9:7][phase-1].indexOf(move)
     assert(index>=0)
     const f=fixture(big,phase,index,hz)
     assert.equal(f.a.move,move)
     return f
   }
   const trap=get(1,'snare')
   trap.p.x=35;trap.to(.8);trap.p.x=0
   trap.to(1.99);assert(!trap.hits.length);assert.equal(trap.a.center.x,35)
   trap.to(2.3);assert.equal(trap.hits.length,1);assert.equal(trap.b.exposed,0)
   const swim=get(1,'snare')
   swim.to(.8);swim.p.x=107;swim.to(3);assert(!swim.hits.length)
   for(const phase of [1,2]){
     const rope=get(phase,'haul'),pass=get(phase,'haul')
     rope.to(1.95);assert(!rope.hits.length)
     rope.to(3.5);assert.equal(rope.hits.length,1);assert.equal(rope.b.exposed,0)
     pass.p.x=pass.a.gapX;pass.to(3.5);assert(!pass.hits.length)
     const bait=get(phase,'snap'),dodge=get(phase,'snap')
     bait.to(1.1);assert(!bait.hits.length)
     for(let j=0;j<phase+1;j++){
       dodge.to(.3+1.25*j)
       if(j===2){
         const [, ,l,r]=dodge.a.spots
         assert(l.x<dodge.p.x&&r.x>dodge.p.x&&l.at===r.at)
         dodge.p.y+=74
       }else{
         assert.equal(dodge.a.spots[j].x,dodge.p.x)
         dodge.p.x+=(j%2?-74:74)
       }
     }
     dodge.to(4);assert(!dodge.hits.length)
     bait.to(4);assert.equal(bait.hits.length,phase+1);assert(bait.b.exposed>0)
   }
   for(const phase of [1,2,3]){
     const pulse=get(phase,'sonar'),pass=get(phase,'sonar')
     pulse.to(1.3);assert(!pulse.hits.length)
     pulse.to(1.75);assert.equal(pulse.hits.length,1)
     pulse.to(pulse.a.span-.3);assert(pulse.b.exposed>0)
     const slot=angle=>({x:pass.b.x+90*Math.cos(angle),y:pass.b.y+90*Math.sin(angle)})
     Object.assign(pass.p,slot(pass.a.angle))
     pass.to(2);assert(!pass.hits.length)
     if(phase>1){
       const stall=get(phase,'sonar')
       Object.assign(stall.p,slot(stall.a.angle))
       stall.to(2);assert(!stall.hits.length)
       stall.to(stall.a.span-.3);assert.equal(stall.hits.length,1)
       const r=pass.a.reply
       assert.equal(r.reverse,phase===3)
       assert(Math.abs(r.angle-pass.a.angle)>r.arc+pass.a.arc)
       swimTo(pass,slot(r.angle),2.96,hz)
       pass.to(r.launch+.55)
       assert(phase===3?r.radius>300:r.radius<160)
     }
     pass.to(pass.a.span-.3);assert(!pass.hits.length)
   }
   for(const phase of [1,3]){
     const blast=get(phase,'hush')
     blast.to(2.25);assert(!blast.hits.length)
     blast.to(3);assert.equal(blast.hits.length,1)
     blast.to(blast.a.span-.3);assert(blast.b.exposed>0);assert.equal(blast.hits.length,phase===3?3:1)
     for(let j=0;j<2;j++){
       const shelter=get(phase,'hush')
       Object.assign(shelter.p,shelter.a.safe[j])
       shelter.to(3);assert(!shelter.hits.length);assert.equal(shelter.a.inside,j)
       if(phase===3){
         shelter.to(5);assert.equal(shelter.hits.length,2)
         const follow=get(phase,'hush')
         Object.assign(follow.p,follow.a.safe[j])
         follow.to(2.65)
         swimTo(follow,follow.a.safe[j],5,hz)
         assert.equal(follow.a.inside,j);assert.equal(follow.hits.length,0)
       }
     }
   }
   const breath=get(2,'breath')
   Object.assign(breath.b,{x:-132,y:-130})
   Object.assign(breath.a.from,{x:-132,y:-130})
   Object.assign(breath.p,{x:130,y:-92});breath.to(.76)
   assert.deepEqual([breath.b.x,breath.b.y],[0,96])
   breath.to(2.2);assert(breath.b.cover);assert.equal(breath.p.x,130)
   breath.to(3.68);assert.equal(breath.hits.length,0)
   breath.to(4);assert.equal(breath.hits.length,1);assert(breath.b.exposed>0)
   for(const side of [-1,1]){
     const dodge=get(2,'breath')
     Object.assign(dodge.p,{x:side*130,y:-92})
     dodge.to(2.3);assert(dodge.b.cover)
     dodge.to(2.8)
     swimTo(dodge,{x:0,y:-92},4,hz)
     assert(!dodge.hits.length)
   }
   const still=get(3,'hunt'),swimmer=get(3,'hunt')
   for(const f of [still,swimmer]){
     f.to(.9);deep.onShot(f.b,{x:111,y:68},f.sound)
     f.to(5.1);assert.equal(f.hits.length,0)
     assert.equal(f.a.echo.x,0);assert.equal(f.a.echo.y,0)
     assert.equal(f.b.exposed,0)
   }
   still.to(6.2);assert.equal(still.hits.length,1)
   swimTo(swimmer,{x:-95,y:0},6.2,hz)
   assert(!swimmer.hits.length);assert(swimmer.b.exposed>0)
 }
 console.log('PASS 30/60/120 Hz 绳套锁定、穿网、断弧、连咬、双气泡、潜猎后归位与反击窗口')
}
// 按基础游速模拟离开掩体、游向声波豁口和追随移动气泡，不用冲刺。
function swimTo(f,dest,until,hz){
 const stride=swimSpeed(f.b.deep,true)/hz
 while(f.a.age<until&&f.b.cast===f.a){
   const dx=dest.x-f.p.x,dy=dest.y-f.p.y,k=Math.min(1,stride/Math.hypot(dx,dy))
   f.p.x+=dx*k;f.p.y+=dy*k;f.tick()
 }
}
function upgradedReel(){
 const {inner,outer,shockDelay}=deep.reelRules
 for(const hz of [30,60,120]){
   const move=(id,phase=2)=>fixture(false,phase,deep.pools[7][phase-1].indexOf(id),hz)
   // 无论收网是否命中都不进入眩晕，不播断索，不给易伤。双套交叉处不能扣两次氧。
   for(const id of ['snare','haul'])for(const phase of [1,2]){
     const f=move(id,phase)
     while(f.b.cast){
       f.tick();assert.equal(f.b.exposed,0);assert.equal(deep.hit(f.b,100,f.sound),100)
     }
     assert(!f.tones.includes('cableSnap'))
     assert.equal(f.hits.length,id==='haul'?phase:1)
   }
   const dodge=move('haul')
   dodge.p.x=dodge.a.gapX
   dodge.to(2.24)
   const dest=dodge.a.second.gapX,stride=swimSpeed(dodge.b.deep,true)/hz
   for(;dodge.b.cast;dodge.tick()){
     dodge.p.x+=Math.sign(dest-dodge.p.x)*Math.min(stride,Math.abs(dest-dodge.p.x))
   }
   assert(!dodge.hits.length)
   const stay=move('haul')
   stay.p.x=stay.a.gapX;stay.to(5.2);assert.equal(stay.hits.length,1)
   const escape=move('snare')
   escape.to(.8);escape.p.y=95;escape.to(2.5);assert(!escape.hits.length)
   for(const side of [-1,1]){
     const f=move('snare')
     f.to(.8);f.p.x=side*110;f.to(2.5);assert.equal(f.hits.length,1)
   }
   const bounce=move('rush')
   bounce.to(1.8);assert.equal(bounce.hits.length,1);assert.equal(bounce.b.exposed,0)
   bounce.to(3.6);assert.equal(bounce.hits.length,2);assert(bounce.b.exposed>0)
   assert.equal(bounce.tones.filter(k=>k==='cableSnap').length,1)
   const juke=move('rush')
   juke.p.x=73;juke.to(1.8)
   const aim=juke.a.rebound.to.x
   assert(aim>0);juke.p.x=-75;juke.to(3.6)
   assert.equal(juke.b.x,aim);assert(!juke.hits.length)
   for(const r of [76,inner-1,inner,150,outer,outer+1]){
     const f=move('slam')
     f.to(1.5);f.p.y=r;f.to(f.a.land+shockDelay-.08)
     assert(!f.hits.length);assert(f.b.exposed>0)
     f.to(3.65);assert.equal(f.hits.length,+(r>=inner&&r<=outer))
   }
 }
 console.log('PASS 30/60/120 Hz 收绳无眩晕和易伤、双网换边、双套交叠、折返重锁、余震内外沿')
}
function rotations(){
 for(const level of [7,9]){
   const s=gate(level),b=s.boss
   const actions={sound(){},music(){},hurt(){},random:seeded(730)}
   const encounter=require('../minigame/boss')(s,actions)
   encounter.enter(true)
   if(level===9)encounter.awaken(true)
   for(const [phase,pool] of deep.pools[level].entries()){
     assert.equal(b.phase,phase+1)
     assert.equal(new Set(pool).size,level===7&&phase===1?5:4)
     const orders=new Set()
     let last=''
     for(let cycle=0;cycle<6;cycle++){
       const order=[]
       for(let j=0;j<pool.length;j++){
         for(let i=0;i<180&&!b.cast;i++)deep.step(b,s,1/60,actions)
         const a=b.cast
         if(cycle===0&&j===0)assert.equal(a.move,pool[0])
         assert.notEqual(a.move,last)
         order.push(a.move);last=a.move
         while(a.age<a.span*.67)deep.step(b,s,1/60,actions)
         if(cycle===0){
           const snap=capture({...s,mode:'lost'})
           assert(valid(s,snap),a.move+' 施放中快照')
           const restored=gate(level)
           assert(restore(restored,snap))
           assert.deepEqual(restored.boss.cast,a)
           assert.deepEqual(restored.boss.recent,b.recent)
           if(a.move==='snare'&&a.other){
             // 小数坐标加减 57 后，两绳套的距离可能与 114 相差一个浮点尾数。
             const x=b.cx-84.8
             snap.boss.cast.center.x=x-57;snap.boss.cast.other.x=x+57
             assert(valid(s,snap))
             snap.boss.cast.other.x+=1;assert(!valid(s,snap))
             snap.boss.cast.other.x=x+57
           }
           snap.boss.cast.move='unknown';assert(!valid(s,snap))
         }
         if(a.move==='breath')assert.deepEqual([b.x,b.y],[b.cx,b.cy+96])
         while(b.cast)deep.step(b,s,1/60,actions)
         assert(!b.cover&&!b.exposed)
       }
       assert.deepEqual(new Set(order),new Set(pool))
       orders.add(order.join(' '))
     }
     assert(orders.size>1)
     console.log('PASS',b.name,b.phase+'阶段，6 轮无连发、抽全、快照示例',Array.from(orders)[0])
     if(phase+1<deep.pools[level].length){
       encounter.hit(b.max)
       assert.equal(b.state,'shift');assert.equal(b.recent.length,0)
       while(b.state==='shift')encounter.step(1/60)
     }
   }
 }
}
// 用游戏实际弹体检测星灯，包含玩家在下方、鱼身挡住灯芯的情况。
function fireAtLamp(slot,expected){
 const data={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-last':9,'harbor-v1-arsenalBits':7}
 const heard=[],s=create({read:k=>data[k],write:(k,v)=>data[k]=v,random:()=>.44,desktop:true,bossPreview:10,
   sound:k=>heard.push(k)})
 s.begin()
 const b=s.boss
 assert(b.active)
 for(let i=0;i<360&&b.state==='ambush';i++)drive(s,s.goal)
 assert.equal(b.state,'fight');s.move(0,0);s.p.x=b.cx
 assert(heard.includes('echoBite'));heard.length=0
 b.phase=3;b.hp=1170;b.y=b.cy-98;b.riseFrom=b.cy+96;b.cooldown=0
 s.p.y=b.cy+55;b.spawn=4
 s.choose(slot)
 const tick=n=>{while(n-->0)s.tick(1/60)}
 tick(100)
 const a=b.cast
 assert.equal(a.move,'trio')
 const age=a.age
 s.pause();tick(44);assert.equal(a.age,age);s.resume()
 const shot=()=>{s.aim(a.lamp.x-s.p.x,a.lamp.y-s.p.y,40);s.off()}
 shot();tick(22)
 if(!slot){assert.equal(a.hits,1);shot();tick(22);assert.equal(a.hits,2);shot();tick(22)}
 assert.equal(a.hits,expected)
 if(expected===3){
   assert(heard.includes('lureBreak')&&a.broken!=null&&b.exposed>0)
   const snap=capture({...s,mode:'lost'})
   assert(valid(s,snap));snap.boss.cast.real=3;assert(!valid(s,snap))
   tick(190)
   assert(!heard.includes('echoBite'))
 }else{
   assert.equal(a.broken,null)
   s.air=.001;tick(2);assert.equal(s.mode,'lost')
   s.revive();s.demoTime=0;s.closeDemo()
   assert.equal(s.mode,'play');assert.equal(b.cast,null);assert.equal(b.exposed,0)
 }
}
if(require.main===module){
 mobs()
 moves()
 newMoves()
 upgradedReel()
 rotations()
 fireAtLamp(0,3);fireAtLamp(1,1);fireAtLamp(2,3)
 console.log('PASS 铆钉三击、霰弹单次、蓄满一击、围猎打断、暂停、快照与复活')
 battle(7)
 battle(9)
}
module.exports={huntLamp}
