'use strict'
// 只固定下一张动作牌，走位、射击、冲刺、受伤和破盏均由实战逻辑推进。
const assert=require('node:assert/strict')
const createGame=require('../minigame/core')
const {field,menu,release,reset,currentCup,holdTime,trapped}=require('../minigame/tea-battle')
const {seeded}=require('./balance.cjs')
const start=release.gaiwan,end=start+holdTime+.28
function setup(x=0,y=-125,fps=60){
 const dt=1/fps
 const s=createGame({read:()=>null,write:()=>{},rogueStart:{mode:'stage',level:17,seed:4242},bossPreview:18,random:seeded(42)})
 s.begin();s.tick(dt);s.rogueInput(-2)
 const {boss:b,p}=s
 b.phase=3;b.hp=Math.round(.3*b.max);reset(b)
 const index=menu(b).findIndex(([move])=>move==='gaiwan')
 assert(index>=0,'第三轮缺少扣盏留客')
 b.deck=[index];b.cooldown=0;b.spawn=9
 p.x=b.cx+x;p.y=b.cy+y
 const tick=()=>{
   s.tick(dt);assert.equal(s.mode,'play');assert.equal(b.cast?.move,'gaiwan')
   assert(Math.abs(p.x-b.cx)+p.r<=b.halfX+1e-6&&Math.abs(p.y-b.cy)+p.r<=b.halfY+1e-6,'掉出首领房')
   assert(Math.hypot(p.x-b.x,p.y-b.y)>=b.r+p.r-1e-6,'被困在首领身体内')
 }
 function until(t){for(let i=0;b.cast.age<t;i++){assert(i<6*fps,'动作时钟停滞');tick()}}
 tick();until(start-.82)
 let e
 field(b,o=>{if(o.kind==='gaiwan')e=o})
 assert(e&&!e.hot&&e.k<1,'命中前须出现茶盏预告')
 assert.equal(e.x,p.x);assert.equal(e.y,p.y)
 assert.equal(s.hits,0)
 return {s,b,p,tick,until,e,dt}
}

for(const fps of [15,30,60])for(const side of [-1,1])for(const [x,y] of [[98,-120],[167,-187],[167,187],[148,97]]){
 const {s,b,p,e,dt,tick}=setup(side*x,y,fps)
 const air=s.air
 while(b.cast.age<start)tick()
 const trapped=currentCup(b)
 assert(trapped?.caught&&s.hits===1&&air-s.air>1)
 assert.equal(trapped.x,p.x);assert.equal(trapped.y,p.y)
 // 不反击时普通游动只能在盏内小范围挪动。伤害判定完毕前绝不自动开盏。
 s.move(-side,0)
 while(b.cast.age<trapped.hitAt-dt){
   tick()
   assert(Math.hypot(p.x-e.x,p.y-e.y)<=10.01,'罩住时只能在盏内行动')
   assert.equal(s.hits,1)
   assert(trapped.broken==null)
 }
 const before=s.air
 while(b.cast.age<end)tick()
 assert(trapped.landed&&trapped.broken>=trapped.hitAt)
 assert(Math.abs(p.x-e.x)>18,'砸盏后恢复自由移动')
 assert.equal(s.hits,2);assert(before-s.air>10)
}
const arsenal=require('../minigame/arsenal')
for(const fps of [15,30,60])for(let id=0;id<7;id++){
 const {s,b,p,tick,until}=setup(0,-125,fps)
 if(id>0&&id<4)arsenal.assign(s,[0,1,2,3])
 const k=s.guns.indexOf(id)
 s.ammo[k]=s.capacity[k];s.owned[k]=true;s.choose(k)
 until(start+.12)
 const cup=currentCup(b),hp=b.hp,ammo=s.ammo[k],fired=s.fired,at=b.cast.age
 s.aim(0,1,42)
 assert(trapped(b)&&cup.damage>0&&cup.damage<1,'一枪不能直接打碎瓷盏')
 if(id===2){
   until(at+1)
   assert(trapped(b)&&b.hp<hp,'瓷盏仍然完整时，穿甲弹就能命中盖婶')
 }
 while(trapped(b)){
   const was=cup.damage
   tick()
   if(id!==2){
     assert.equal(b.hp,hp)
     assert.equal(s.shots.length,0,'普通弹、声爆、霰弹、环刃和非穿甲联动都不得穿盏')
   }else assert(s.shots.every(t=>t.k===2))
   assert(cup.damage>=was)
 }
 if(id===2)assert(cup.pierced&&cup.holes.length&&b.hp<hp,'穿甲弹必须穿过内壁，照常命中首领')
 const elapsed=cup.broken-at
 assert(cup.damage===1&&elapsed>=1.5&&elapsed<2.35,arsenal.weapons[id]+' 连射耗时 '+elapsed)
 assert.equal(ammo-s.ammo[k],s.fired-fired)
 assert(s.fired-fired>=3)
 assert(!cup.landed&&s.hits===1)
 s.aim(0,0,0);s.move(1,0)
 until(end)
 assert(cup.landed&&s.hits===1&&p.x>cup.x+61,'碎盏后可游开，金蟾只砸原位置')
 s.aim(0,1,42);assert(s.shots.length>0,'破盏后弹道应恢复')
}
// 步枪双轨联动中，中央普通弹被挡住，两条穿甲弹道能打到外面。
{
 const {s,b,until}=setup()
 const {linkLevel,linkStart}=require('../minigame/rogue-catalog')
 arsenal.assign(s,[0,1,2,3]);s.owned[1]=true;s.ammo[1]=100;s.choose(1)
 s.rogue.weaponLevels=Array(7).fill(linkLevel)
 s.rogue.guns[1]={stars:6,perks:[],evos:[0,linkStart+2]}
 s.rogue.guns[2]={stars:3,perks:[],evos:[1]}
 until(start+.1)
 s.shotCounts[1]=4
 s.aim(0,1,42);s.aim(0,0,0)
 assert(trapped(b)&&currentCup(b).pierced)
 assert.deepEqual(s.shots.map(shot=>shot.k),[2,2])
 const hp=b.hp
 until(start+1)
 assert(trapped(b)&&b.hp<hp)
}
// 打破后停在落点仍会挨砸，逃离后回到落点也是如此。
{
 const {s,b,until}=setup()
 until(start+.05);s.aim(1,0,42);until(start+2.45);s.aim(0,0,0)
 assert(currentCup(b).damage===1&&!trapped(b))
 until(end);assert.equal(s.hits,2)
}
// 空匣换弹期间点按开火不能挣脱，松开后也不应补射。冲刺冷却结束仍可破盏。
{
 const {s,b,p,until}=setup()
 p.boost=3
 until(start+.15)
 const fired=s.fired
 s.ammo[s.weapon]=0;assert(s.reloadGun())
 s.aim(1,0,42);s.off();until(3.55)
 assert.equal(s.fired,fired);assert.equal(s.ammo[s.weapon],s.capacity[s.weapon])
 assert(trapped(b)&&currentCup(b).damage===0)
 s.move(1,0);s.dash()
 assert(!trapped(b));until(end);assert.equal(s.hits,1)
}
for(const guard of ['inv','shield','dash','walk']){
 const {s,b,p,until,e}=setup()
 if(guard==='walk'){
   s.move(1,0);until(start-.02);s.move(0,0)
 }else if(guard==='dash'){
   until(start-.04);s.move(1,0);s.dash();s.move(0,0)
   until(start+.04);assert(p.deflect>0&&p.dash>0,'冲刺须穿过茶盏判定')
 }else p[guard]=2
 until(2.55)
 assert(!currentCup(b).caught&&!currentCup(b).launched)
 assert.equal(s.hits,0,guard+' 不应受伤')
 assert.equal(p.y,e.y,guard+' 不应被拉动')
 if(guard==='inv'||guard==='shield')assert.equal(p.x,e.x)
}
{
 const {s,b,p,until}=setup()
 until(start+.15);assert.equal(s.hits,1)
 const {x,y}=p
 s.move(1,0);s.dash();s.move(0,0);until(start+.20)
 assert(currentCup(b).broken<start+.21);until(end)
 assert.equal(s.dashes,1)
 assert(Math.abs(p.y-y)<.01&&p.x>x+75,'中途冲刺应立刻撞碎茶盏')
}
// 冲刺或格挡后不再补判，也不会在走回落点后被罩住。
{
 const {s,b,until}=setup()
 until(start-.02);s.p.inv=.045;until(start+.16)
 assert.equal(s.hits,0);assert.equal(currentCup(b).caught,false)
 reset(b);assert(!currentCup(b))
}
console.log('PASS 扣盏留客预警、边角、金蟾追击、免疫、冲刺破盏、穿甲弹贯穿、其余弹种拦截和持续射击破盏（15/30/60 帧）')
// 与实际绘制共用的落盏几何。覆盖旧版反向投掷的上门、旧切换边界和另外三边。
const {fall}=require('../minigame/tea-gaiwan')
assert.equal(start,1.1)
for(const dx of [-167,0,167])for(const dy of [-187,-150,-88,-87,0,160,187]){
 const cx=310,cy=2840,x=cx+dx,y=cy+dy
 const b={cx,cy,cast:{move:'gaiwan',x,y}}
 let prev
 for(let j=0;j<=132;j++){
   b.cast.age=j/120
   const pose=fall(b)
   assert.equal(pose.x,x)
   assert(pose.y<=y&&pose.y-40*pose.scale>=cy-243,'落盏不得反向或藏进血条')
   if(prev){
     assert(pose.y>=prev.y&&pose.scale>=prev.scale,'落地前茶盏应持续下落放大')
     assert(pose.y-40*pose.scale>=prev.y-40*prev.scale,'圈足也不能反向上升')
   }else assert(y-pose.y>=38,'贴墙时也要有可读的下落距离')
   prev=pose
 }
 assert.equal(prev.y,y)
 assert.equal(prev.scale,1)
}
console.log('PASS 扣盏留客在 21 处落点均从正上方垂直扣下')
