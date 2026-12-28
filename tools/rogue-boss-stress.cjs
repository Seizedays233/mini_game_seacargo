'use strict'
// 首领房独立对照，非整章胜率。node tools/rogue-boss-stress.cjs [每枪种子数] [结果.json]
// 每种搭配复用同一发牌和技能种子。先尝试主枪，备弹耗尽切换，不改战斗中的弹药、伤害或氧气。
// 站桩组也会瞄准、换枪，但不主动移动。走位组会找气泡、读预警和冲刺，均在 60 Hz 下每 10 帧操作一次。
const assert=require('node:assert/strict'),fs=require('node:fs')
const create=require('../minigame/core'),shop=require('../minigame/workshop')
const {seeded,drive}=require('./balance.cjs')
const {validRoutes,validPerks,gated,isLink}=require('../minigame/rogue-catalog')
const {hidden}=require('../minigame/deep-battle')
const {weapons,assign,chargeTime}=require('../minigame/arsenal')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(v,n)=>Math.min(n,Math.max(-n,v))
function setup(level,id,seed){
 const later=level>4
 const order=(later?[[0,3,6,5],[1,4,2,0],[2,1,3,0],[3,0,5,6],[4,1,5,0],[5,6,4,0],[6,5,4,0]]:[[0,3,1,2],[1,2,3,0],[2,1,3,0],[3,0,2,1]])[id]
 const slots=[0,...order.filter(Boolean)],random=seeded(seed)
 const s=create({read:()=>null,write:()=>{},rogueStart:{mode:'stage',level},bossPreview:level+1,random})
 const b=s.boss,r=s.rogue
 assert(b.active&&r)
 // 使用首领入口仅剥离地图跑图、诱饵与台词，不改变敌人属性。按到达前已通关的关卡预支合理改装费。
 if(b.state==='ambush')Object.assign(b,{state:'fight',cooldown:.72})
 s.lure=null;s.dock.call=null;s.dock.aboard=false;s.dock.photoIntro=-1
 const levels=shop.parts.map(()=>0)
 for(const gun of order.slice(0,2))levels[shop.groups[0].slots[gun]]=2
 if(later)for(const slot of [1,2,3,5,11,12])levels[slot]=2
 assert(shop.cost(levels)<=level*100)
 s.gear=shop.gear({mods:later?['reserve','last']:['reserve'],levels})
 r.weaponLevels=shop.groups[0].slots.map(slot=>levels[slot])
 assign(s,slots)
 // 前置按游戏内的随机池和合法选择生成。入场给整匣和一匣备弹，独立对照中不带跑图压力。
 r.free=r.cap-1
 s.begin();s.tick(1/60)
 while(s.mode==='rogue'){
   const card=r.cards
   const score=o=>{
     if(card.kind==='evo'){
       const priority=[[1,3,0,2],[2,0,1,3],[2,3,1,0],[0,1,3,2],[0,1,2,3],[0,2,3,1],[1,0,3,2]][o.id]
       return isLink(o.branch)?9:o.branch===gated?8:4-priority.indexOf(o.branch)
     }
     const priority=order.indexOf(o.id)
     return (priority===1&&r.guns[id].stars>=3&&r.guns[o.id].stars<3?3:0)-priority*2+
         o.perks.reduce((n,k)=>n+[1.7,1.45,.7,.55,.3,.95,.1,.4,o.id===6?1.6:0][k],0)
   }
   const rank=card.options.map(score)
   assert(s.rogueInput(rank.indexOf(Math.max(...rank))))
 }
 assert.equal(r.level,r.cap-1)
 const stars=r.guns.map(g=>g.stars)
 r.guns.forEach((g,j)=>{
   assert(validRoutes(j,g.evos,slots,stars,g.perks)&&validPerks(g,j))
 })
 s.ammo=s.capacity.slice()
 s.reserveAmmo=s.capacity.map((n,k)=>k?n:0)
 s.weapon=slots.indexOf(id)
 return {s,b,order:order.map(j=>slots.indexOf(j))}
}
function createPilot(s,order,seed,walk){
 const b=s.boss,lastAim=seeded(seed+100)
 const p=s.p,range=o=>dist(p,o),closest=os=>os.sort((a,c)=>range(a)-range(c))[0]
 let side=1,firstEmpty=null
 const visible=()=>!b.deep||!hidden(b)
 function step(){
   const c=b.cast,dx=p.x-b.cx,low=s.air<55
   const bubble=low&&closest(s.items.filter(o=>o.kind==='bubble'&&!o.gone&&range(o)<220))
   const guard=closest(s.enemies.filter(e=>e.hp>0&&range(e)<(low?140:70)))
   const active=order.find(k=>!k||s.ammo[k]||s.reserveAmmo[k])
   const gun=s.guns[active]
   if(active!==order[0]&&firstEmpty==null)firstEmpty=b.time
   let target=guard||(visible()?b:null)
   const own=walk&&c?.move==='trio'&&c.broken==null&&c.age>=1.3
   if(own)target=c.lamp
   if(walk){
     if(Math.abs(dx)>109)side=-Math.sign(dx)
     let x=b.cx+side*136,y=b.cy-b.dir*62,dash=false
     if([3,4,6].includes(gun)&&target===b){
       x=b.x+side*62;y=b.y+(b.y>b.cy?-69:69)
     }
     if(bubble){x=bubble.x;y=bubble.y}
     if(!b.deep){
       for(const h of [...b.clawTargets,...b.laneTargets,...b.hazards]){
         if(h.kind==='lane'?Math.abs(p.x-h.x)<h.w/2+21:range(h)<h.r+16){
           side=Math.abs(dx)>95?-Math.sign(dx):Math.sign(p.x-h.x)||side
           x=p.x+side*110;y=p.y
         }
       }
       if(b.bolts.some(o=>range(o)<50)&&Math.abs(dx)<105)dash=true
     }else if(c&&c.age>.23){
       const t=c.age
       if(c.move==='haul'){
         x=c.second&&(c.struck||t>2.85)?c.second.gapX:c.gapX;y=b.cy
       }else if(c.move==='slam'&&t>c.lock&&t<c.land){
         x=b.cx+(c.target.x>b.cx?-128:128);y=p.y;dash=t>1.7&&range(c.target)<85
       }else if(c.move==='snare'&&t>c.lock&&t<c.tight){
         x=p.x;y=b.cy+(p.y>b.cy?-155:155)
       }else if(c.move==='swing'){x=b.cx+(c.pivot.x>b.cx?132:-132);y=b.cy}
       else if(c.move==='rush'&&(!b.exposed||c.rebound)){
         const dest=c.rebound||c
         x=b.cx+(dest.to.x>b.cx?-136:136);y=p.y
         dash=range(b)<99&&t>(c.rebound?2.95:1.17)
       }else if(c.move==='hush'){
         const safe=closest(c.safe.slice());x=safe.x;y=safe.y
       }else if(c.move==='breath'){
         x=b.cx+(dx<0?-117:117);y=b.cy-84
         if(t>2.45&&c.backwash){x=b.cx;y=b.cy-18}
       }else if(c.move==='sonar'){
         const w=c.reply&&c.reply.show<t&&c.radius>range(b)+12?c.reply:c
         dash=Math.abs(w.radius-range(b))<27
       }else if(c.move==='hunt'&&c.target){
         x=b.cx+((c.echo||c.target).x>b.cx?-121:121);y=b.cy
       }else if(c.move==='snap'&&c.spots.length){
         const last=c.spots.at(-1)
         x=b.cx+(last.x>b.cx?-135:135);y=b.cy
         dash=last.at-t<.35&&last.at>t&&range(last)<66
       }
     }
     x=b.cx+clamp(x-b.cx,145);y=b.cy+clamp(y-b.cy,154)
     const m=Math.hypot(x-p.x,y-p.y)
     s.move(m<11?0:x-p.x,m<11?0:y-p.y)
     if(dash&&m>20&&!s.immunity()&&!p.boost&&s.air>10){s.dash();return}
   }
   if(s.weapon!==active){s.off();s.choose(active);return}
   if(!target||gun===5&&s.charge<chargeTime){
     s.off()
     if(!target&&s.canReload()&&s.ammo[active]<s.capacity[active]*.5)s.reloadGun()
     return
   }
   if(s.aimLock)s.off()
   const angle=Math.atan2(target.y-p.y,target.x-p.x)+.16*(lastAim()-.5)
   s.aim(Math.cos(angle),Math.sin(angle),42)
 }
 return {step,get firstEmpty(){return firstEmpty}}
}
// 连续航程沿用原来的跑图、诱灯和进出场操作。只有第二章首领交战时接管，
// 优先霰弹枪、环刃、蓄能枪、铆钉枪，不套用压力测试的配装和补给。
function createDeepDriver(seed){
 let boss,pilot,frame
 return (s,target)=>{
   const b=s.boss
   if(!b?.deep||!b.active||b.state==='ambush'||!s.canFight())return drive(s,target)
   if(b!==boss){
     boss=b;frame=0
     pilot=createPilot(s,[1,3,2,0],seed,true)
   }
   if(frame++%10===0&&!s.p.dash)pilot.step()
   s.tick(1/60)
 }
}
function fight(level,id,seed,walk){
 const {s,b,order}=setup(level,id,seed)
 const p=s.p,pilot=createPilot(s,order,seed,walk),casts=[0,0,0]
 const g=s.rogue.guns[id],linked=g.evos.some(isLink),derived=g.evos.includes(gated)
 let air=100,prior=100
 for(let frame=0;frame<60*145&&s.mode==='play'&&b.hp>0;frame++){
   if(frame%10===0&&!p.dash)pilot.step()
   const cast=b.cast,prep=b.prep,phase=b.phase
   prior=s.air;s.tick(1/60)
   air=Math.min(air,s.air)
   if(b.deep?cast&&cast.age>=cast.span:prep>0&&b.prep===0&&b.strike>0)casts[phase-1]++
   if(s.mode==='weapon')s.understood()
 }
 assert(Number.isFinite(b.hp+s.air+b.time+p.x+p.y))
 assert(!s.dashes||walk)
 return {level,id,seed,walk,stars:g.stars,linked,derived,win:b.hp===0,casts:casts.slice(0,b.big?3:2),
   time:+b.time.toFixed(1),left:b.hp,hits:s.hits,minAir:Math.round(air),prevAir:Math.round(prior),
   fired:s.shotCounts,dashes:s.dashes,firstEmpty:pilot.firstEmpty==null?null:Math.round(pilot.firstEmpty)}
}
function summary(rows){
 const wins=rows.filter(r=>r.win)
 const median=(rs,fn)=>rs.map(fn).sort((a,b)=>a-b)[Math.floor(rs.length/2)]??'-'
 return [wins.length,median(wins,r=>r.time),median(rows,r=>r.hits),median(wins,r=>r.minAir),median(wins,r=>r.casts.reduce((a,b)=>a+b,0))].join('/')
}
module.exports={createDeepDriver}
if(require.main===module){
const runs=Number(process.argv[2]||12),rows=[]
console.log('武器 站桩与走位 [胜/胜局秒/受击/胜局最低氧/胜局完整技能数] 末列=主枪中位星/联动数/衍生数 每组 '+runs)
for(const level of [7,9,2,4]){
 for(let id=0;id<(level>4?7:4);id++){
   const a=[],b=[]
   for(let i=0;i<runs;i++){
     const seed=6461+level+i*72791
     a.push(fight(level,id,seed,false));b.push(fight(level,id,seed,true))
   }
   rows.push(...a,...b)
   console.log(level+1,weapons[id],summary(a),summary(b),a.map(r=>r.stars).sort()[Math.floor(a.length/2)],a.filter(r=>r.linked).length,a.filter(r=>r.derived).length)
 }
}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(rows))
}
