'use strict'
// 运行 node tools/rogue-link-check.cjs。只用内存档，走正式改装、补给站、发牌和战斗逻辑。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {buffs}=require('../minigame/arsenal')
const workshop=require('../minigame/workshop')
const {weapons}=require('../minigame/studio-stats')
const {ready,unlocked,paired,standard,links,discRange,far,farPerk}=require('../minigame/rogue-catalog')
const {deal,evolve,valid,applyStar}=require('../minigame/rogue')
const {seeded}=require('./balance.cjs')

function checkpoint(slots,build){
 const guns=weapons.map((_,i)=>{
   const evos=build[i]||[]
   return {stars:evos.length*3,evos}
 })
 return {v:1,level:9,seed:0,slots,owned:slots.map(()=>true),recovery:0,xp:0,guns}
}
function tick(s,n=1){while(n-->0)s.tick(1/60)}
function tap(s){s.aim(s.home.ux,s.home.uy,40);s.off()}
function arena(id,entry,levels={},expected=entry.guns[id].evos){
 const memory={}
 assert(valid(entry,9))
 const s=create({read:k=>memory[k],write:(k,v)=>{memory[k]=v},random:()=>.95,
   rogueStart:{mode:'stage',level:9,seed:0,entry}})
 for(const [i,lv] of Object.entries(levels)){
   s.stamps.fill(1)
   for(let n=0;n<lv;n++)assert.equal(workshop.change(s,'up',workshop.groups[0].slots[i]),'')
 }
 assert(s.reset(9,false,false,'ready','stage'))
 s.dock.open=1;s.dock.photoIntro=-1;s.dock.aboard=false;s.dock.call=null
 s.begin();tick(s)
 assert.equal(s.mode,'play')
 assert.deepEqual(s.guns,entry.slots)
 for(const [i,lv] of Object.entries(levels))assert.equal(s.rogue.weaponLevels[i],lv)
 assert.deepEqual(s.rogue.guns[id].evos,expected)
 s.enemies=[];s.items=[];s.lure=null;s.barrels=[]
 s.choose(s.guns.indexOf(id))
 assert.equal(s.guns[s.weapon],id)
 return s
}
function dummy(s){
 const e={id:0,x:s.p.x+s.home.ux*60,y:s.p.y+s.home.uy*60,r:14,type:0,group:-1,
   training:true,hp:5000,max:5000,phase:0,angle:0,wait:0,state:'patrol',freeze:0,flash:0}
 s.enemies.push(e)
 return e
}

function checkPool(id,p,slots){
 const levels=weapons.map((_,i)=>i===id||i===p?2:0)
 const stars=weapons.map((_,i)=>i===id?6:i===p?3:0)
 const context={slots,levels,stars},gun={stars:6,evos:[0]},random=seeded(19061+id*7+p)
 const hand=(ctx,g=gun,exclude=[])=>{
   const cards=evolve(id,g,random,exclude,ctx)
   assert.equal(new Set(cards.map(c=>c.branch)).size,3)
   for(const c of cards)assert(standard(id,g.evos).includes(c.branch)||c.branch===7+p)
   return cards
 }
 const has=cards=>cards.some(c=>c.partner===p)
 assert(ready(id,p,context))
 let count=0
 for(let i=0;i<48;i++){
   const cards=hand(context)
   if(has(cards))count++
   else assert(has(hand(context,gun,cards))) // 刷新优先发没出现过的牌
 }
 assert(count>0&&count<48)
 const invalid=[
   ...[id,p].flatMap(j=>[
     {...context,slots:slots.filter(i=>i!==j)},
     {...context,levels:levels.map((v,i)=>i===j?1:v)},
     {...context,stars:stars.map((v,i)=>i===j?v-1:v)}
   ])
 ]
 for(const ctx of invalid){
   assert(!ready(id,p,ctx))
   for(let i=0;i<12;i++)assert(!has(hand(ctx)))
 }
 for(let i=0;i<12;i++){
   assert(!has(hand(undefined)))
   assert(!has(hand({...context,stars:stars.map((v,j)=>id===j?9:v)},{stars:9,evos:[0,7+p]})))
 }
}

// 主弹、命中、折返各有触发时机。按真实战斗帧收集弹体和特效，不依赖开枪瞬间的弹数。
const patterns={
 '0-3':[3,{pulse:3},'pinWave'],    '3-0':[2,{pulse:3},'pinWave'],
 '0-6':[4,{sentry:1,nail:3},'gunNest'],'6-0':[2,{nail:5},'gunNest'],
 '1-2':[5,{rail:2},'railGate'],    '2-1':[2,{rail:6},'railGate'],
 '1-4':[4,{petal:12},'shellFlower'],'4-1':[2,{chase:3},'lockOn'],
 '5-6':[1,{coil:1},'coilSpark'],   '6-5':[1,{},'coilSpark']
}
function checkFire(id,p,slots,on){
 const code=id+'-'+p,[period,pattern,fx]=patterns[code]
 // 双向都已选，防止联动副弹继续触发联动，或意外给搭档累计集章。
 const entry=checkpoint(slots,{[id]:[3,7+p],[p]:[3,7+id]})
 const s=arena(id,entry,{[id]:2,[p]:on?2:1})
 const k=s.weapon,ammo=s.ammo.slice()
 const warmup=id===5?1:period-1
 for(let j=0;j<warmup;j++){
   tap(s)
   assert.equal(s.shots.length,1)
   assert(!s.shots[0].bloom&&!s.shots[0].resonance&&!s.shots[0].turret&&!s.shots[0].volley)
   tick(s,130)
 }
 const e=dummy(s),emitted=new Set(),effects=new Set(),seen={}
 tap(s)
 for(let i=0;i<130;i++){
   for(const b of s.shots)if(b.extra)emitted.add(b)
   for(const f of s.effects)if(f.type===fx)effects.add(f)
   tick(s)
 }
 for(const b of emitted){
   assert.equal(b.linkFrom,id)
   assert(Number.isFinite(b.scale)&&b.scale>0)
   assert.deepEqual(b.mods,[])
   seen[b.style]=(seen[b.style]||0)+1
 }
 assert.deepEqual(seen,on?pattern:{},code)
 assert.equal(effects.size,!on?0:fx==='pinWave'?3:fx==='coilSpark'?2:1,code)
 if(on&&fx==='gunNest'){
   const [nest]=effects
   const nails=[...emitted].filter(b=>b.style==='nail')
   assert.equal(nest.mount.a,nails[nails.length-1].a)
   assert(Math.abs(nest.mount.shotAt-(.035+.09*(nails.length-1)))<.04)
 }
 assert(Number.isFinite(e.hp)&&e.hp<e.max)
 assert.equal(s.shots.length,0)
 assert.equal(s.fired,warmup+1)
 assert.deepEqual(s.shotCounts,slots.map((_,i)=>i===k?s.fired:0))
 assert.deepEqual(s.ammo,ammo.map((n,i)=>n-(i===k?s.fired:0)))
 assert.deepEqual(e.stampsByGun,{[id]:1})
 return e.max-e.hp
}
const names=new Set()
let directions=0
for(let id=0;id<7;id++){
 const rows=links(id)
 assert(rows.length>=1&&rows.length<=2)
 for(let p=0;p<7;p++){
   const allowed=!!patterns[id+'-'+p],slots=[...new Set([0,p,id,1,2,3])].slice(0,4)
   const ctx={slots,stars:weapons.map(()=>9),levels:weapons.map(()=>5)}
   assert.equal(paired(id,p),allowed)
   assert.equal(unlocked(ctx.levels,id,p),allowed)
   assert.equal(rows.some(o=>o.partner===p),allowed)
   if(allowed)continue
   assert(!ready(id,p,ctx))
   const random=seeded(71+id*7+p)
   for(let j=0;j<16;j++){
     const cards=evolve(id,{stars:9,evos:[0,0]},random,[],ctx)
     assert(!cards.some(o=>o.partner===p))
   }
 }
 for(const {name,branch,partner:p,period} of rows){
   assert(p!==id&&branch===7+p)
   assert.equal(period,patterns[id+'-'+p][0])
   assert.equal(name,links(p).find(c=>c.partner===id).name)
   names.add(name)
   const slots=[...new Set([0,p,id,1,2,3])].slice(0,4)
   checkPool(id,p,slots)
   const base=checkFire(id,p,slots,false),linked=checkFire(id,p,slots,true)
   assert(linked>base,id+'-'+p+' 联动伤害 '+linked+' 应高于未解锁的 '+base)
   directions++
 }
}
assert.equal(names.size,5)
assert.equal(directions,10)

// 发射时的射程增益应传给联动产生的环刃，也传给环刃折返时才射出的铆钉。
{
 const s=arena(0,checkpoint([0,6,1,2],{0:[3,13],6:[3,7]}),{0:2,6:2})
 s.shotCounts[0]=3
 s.buffs.range=.05
 tap(s)
 const disc=s.shots.find(b=>b.style==='sentry')
 assert.equal(disc.len,weapons[6].range*buffs.range.factor)
 for(let i=0;i<90&&disc.turret;i++)tick(s)
 assert(!s.buffs.range)
 const nails=s.shots.filter(b=>b.style==='nail')
 assert.equal(nails.length,3)
 for(const b of nails)assert.equal(b.len,230*buffs.range.factor)
}

// 已退役的搭档只在读入时原位换成集章，仍在投放的进阶、随机地图和升星属性保留。
{
 const cp=checkpoint([0,1,4,6],{1:[0,13,11],4:[0],6:[0]})
 cp.seed=510719
 cp.guns[1].perks=[0,0,0,2,2,2,3,3,3]
 const key='rogue-checkpoint-2',memory={[key]:JSON.stringify(cp)}
 for(let load=0;load<2;load++){
   const game=create({read:k=>memory[k],write:(k,v)=>{memory[k]=v},rogueStart:{level:9,mode:'continue'}})
   assert.deepEqual(game.rogue.guns[1].evos,[0,3,11])
   const saved=JSON.parse(memory[key])
   assert(valid(saved,9))
   assert.deepEqual(saved.guns[1].evos,[0,3,11])
   assert.equal(saved.seed,cp.seed)
 }
 const s=arena(1,cp,{1:2,4:2,6:2},[0,3,11])
 assert.deepEqual(cp.guns[1].evos,[0,13,11])
 assert.equal(s.rogue.seed,cp.seed)
 assert.equal(s.rogue.level,15)
 assert.equal(s.rogue.guns[1].stars,9)
 assert.deepEqual(s.rogue.guns[1].perks,cp.guns[1].perks)
 const e=dummy(s)
 tap(s);tick(s,35)
 assert.deepEqual(e.stampsByGun,{1:1})
}

// 旧版换枪和首尾弹可读取并生效，不再发牌。新档拒绝提前进阶、缺搭档、自联和重复联动。
{
 const slots=[0,1,4,6]
 const old=checkpoint(slots,{1:[4,5]})
 const s=arena(1,old),e=dummy(s)
 tap(s);tick(s,20)
 assert.equal(e.parcel.id,1)
 assert(s.effects.some(f=>f.type==='rogueArc')||e.hp<e.max-e.parcel.power)
 for(const build of [{1:[11],4:[3]},{1:[3,11]},{1:[3,8]},{1:[3,11,11],4:[0]},{1:[6]},{1:[0,9]}])
   assert(!valid(checkpoint(slots,build),9))
 const cp=checkpoint(slots,{1:[3,11],4:[0]})
 for(const levels of [{1:2,4:1},{1:1,4:2}]){
   const game=arena(1,cp,levels)
   for(let i=0;i<4;i++){tap(game);assert.equal(game.shots.length,1);tick(game,60)}
 }
}
// 远投升星不占用往返进阶。旧档已选的远投和新升星合计最多三层。
for(let rank=0;rank<=3;rank++)for(let old=0;old<=rank;old++){
 const evos=Array(old).fill(far).concat(Array(3-old).fill(1))
 const entry=checkpoint([0,1,4,6],{6:evos})
 if(old<rank)entry.guns[6].perks=Array.from({length:9},(_,i)=>i<rank-old?farPerk:i%8)
 const s=arena(6,entry)
 tap(s)
 const b=s.shots[0],expected=Math.round(weapons[6].range*(1+.25*rank))
 assert.equal(discRange(rank),expected)
 let turns=0
 for(let f=0;f<500&&s.shots.length;f++){
   const back=b.back
   if(!back)assert.equal(b.len,expected)
   tick(s)
   if(!back&&b.back){
     turns++
     assert(Math.abs(Math.hypot(b.x-s.p.x,b.y-s.p.y)-expected)<1e-6)
   }
 }
 assert.equal(turns,4-old)
 assert.equal(s.shots.length,0)
}

console.log('通过 5 组、10 个方向的发牌、实弹和特效测试，退役联动旧档及 4 档环刃往返正常。')
// 21 次升星，固定携带 0/1/4/6，仅步枪、霰弹 Lv.2。优先升步枪，霰弹不到 3 星就暂缓第 6 星。
// 无目标时取首张其他武器，其他进阶取首张，不看广告。统计 6 星、9 星首次出现的局数。
function simulate(n){
 const slots=[0,1,4,6],levels=[0,2,0,0,2,0,0],random=seeded(484312)
 let roll6=0,roll9=0,found6=0,found9=0,attempted=0
 for(let i=0;i<n;i++){
   const guns=Array.from({length:7},()=>({stars:0,evos:[],perks:[]}))
   let rolled=false
   for(let step=1;step<=21;step++){
     const offers=deal(slots,guns,random)
     const need=guns[4].stars<3
     const priority=need&&guns[1].stars>=5?[4]:need?[1,4]:[1]
     const pick=priority.map(id=>offers.find(o=>o.id===id)).find(Boolean)||offers.find(o=>o.id!==1)||offers[0]
     const id=pick.id,g=applyStar(guns,pick)
     if(g.stars%3)continue
     const hand=evolve(id,g,random,[],{slots,levels,stars:guns.map(a=>a.stars)})
     if(id===1&&g.stars>=6&&guns[4].stars>=3){
       if(!rolled){attempted++;rolled=true}
       if(g.stars===6)roll6++;else roll9++
       if(hand.some(o=>o.partner===4)){
         if(g.stars===6)found6++;else found9++
         break
       }
     }
     g.evos.push(hand[0].branch)
   }
 }
 return {n,attempted,roll6,found6,roll9,found9,got:found6+found9,pct:((found6+found9)/n*100).toFixed(2)}
}
console.log(simulate(20000))
