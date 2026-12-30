'use strict'
// 单招验收。没有小兵、冲刺、护盾和受击保护，按初始游速直游，长追击允许贴墙转一次弯。
const assert=require('node:assert/strict')
const {menu,reset,step,field,touches,release}=require('../minigame/tea-battle')
const {swimSpeed}=require('../minigame/impact')
const {cos,sin,hypot,PI}=Math
const none=()=>{},bosses=[[-77,65],[76,110],[0,96],[48,70],[-42,102]]
const fps=30,speed=swimSpeed(17,true)/fps,reaction=Math.floor(.3*fps)
const directions=Array.from({length:16},(_,i)=>[speed*cos(i*PI/8),speed*sin(i*PI/8)])
function canDodge(b,start,frames){
 function swim(dx,dy,n,back=false){
   const p={...start}
   for(let frame=0;frame<frames.length;frame++){
     const again=back&&b.phase===3&&frame>=93
     if(back&&frame===54||again&&frame===93){dx=-dx;dy=-dy}
     if(frame>reaction&&frame<=reaction+n||back&&frame>=54&&frame<54+n||again&&frame<93+n){
       p.x=Math.max(-167,Math.min(167,p.x+dx))
       p.y=Math.max(-187,Math.min(187,p.y+dy))
       if(hypot(p.x-b.x,p.y-b.y)<b.r+p.r)return false
     }
     for(const e of frames[frame])if(touches(e,p,9))return false
   }
   return true
 }
 if(swim(0,0,0))return 'safe'
 for(const n of [16,20,22,24,30,31,45,60,90]){
   for(const [dx,dy] of directions)if(swim(dx,dy,n)||b.cast.move==='blend'&&swim(dx,dy,n,true))return 'dodge'
 }
 return null
}
// 金蟾和茶印会重新瞄准，逐次用真实帧驱动，不能把站桩时的预报拿来复用。
function dynamic(b,start){
 function run(dx,dy,n,turn=0){
   const p={...start},s={p,air:100},fight={...b,cast:{...b.cast,age:0,marks:[]}}
   let hit=false
   const hooks={random:()=>.8,sound:none,strike:()=>{hit=true}}
   for(let frame=0;fight.cast&&frame<140;frame++){
     step(fight,s,1/fps,hooks)
     if(hit)return false
     if(turn&&frame===Math.round(1.58*fps))[dx,dy]=[-turn*dy,turn*dx]
     if(frame>reaction&&frame<=reaction+n){
       p.x=Math.max(-167,Math.min(167,p.x+dx));p.y=Math.max(-187,Math.min(187,p.y+dy))
       if(hypot(p.x-b.x,p.y-b.y)<b.r+p.r)return false
     }
   }
   return !hit
 }
 assert(!run(0,0,0),'金蟾和茶印应能威胁站桩 '+b.x+','+b.y+' '+start.x+','+start.y+' '+b.cast.move)
 for(const n of [68,46,92,105]){
   for(const [dx,dy] of directions)if(run(dx,dy,n))return 'dodge'
 }
 for(const [dx,dy] of directions){
   if(run(dx,dy,92,1)||run(dx,dy,92,-1))return 'dodge'
 }
 return null
}
// 逐段抽完整两轮，验收新招首发、洗牌、不断档、各招实际落地次数。
const order=['toad','kiln','blend','ink','skip','gaiwan']
for(const phase of [1,2,3]){
 const b={tea:17,phase,x:0,y:90,cx:0,cy:0,r:57,cooldown:0,time:0}
 reset(b)
 const moves=order.slice(0,3+phase),s={p:{x:-75,y:-60},air:100}
 const count={toad:phase+1,kiln:phase*2+1,blend:phase,ink:phase+2,skip:phase+1,gaiwan:1}
 assert.deepEqual(menu(b).map(m=>m[0]),moves)
 let previous
 for(let round=0;round<2;round++){
   const played=new Set()
   for(let i=0;i<moves.length;i++){
     step(b,s,0,{random:()=>.8,sound:none,strike:none})
     const a=b.cast
     if(!i&&!round)assert.equal(a.move,['toad','skip','gaiwan'][phase-1])
     assert.notEqual(a.move,previous)
     played.add(previous=a.move)
     while(b.cast)step(b,s,1/30,{random:()=>.8,sound:none,strike:none})
     assert.equal(a.marks.length,count[a.move],phase+' '+a.move)
     b.cooldown=0
   }
   assert.deepEqual(played,new Set(moves))
 }
}
// 持续直游能躲，游开一次就停仍会被末跳或末印命中。预警一旦落下就不能再挪。
function pursuit(move,phase,count,rate,stop){
 const b={tea:17,big:true,phase,x:0,y:90,cx:0,cy:0,r:57,state:'fight',hp:1350,max:4600}
 reset(b);b.cooldown=0;b.deck=[menu(b).findIndex(m=>m[0]===move)]
 // 沿斜线全速直游，让末击前的路径留在场内，避免提前撞墙停步。
 const start={x:-162,y:-165}
 const p={...start,r:13},s={p,air:100},cues=[],hits=new Set(),positions=new Map()
 const hooks={random:()=>.5,sound:id=>cues.push(id),strike:(boss,n,e)=>hits.add(e.id)}
 for(let i=0;i<5*rate;i++){
   const d=swimSpeed(b.tea,true)*Math.min(i/rate,stop)
   p.x=start.x+d*.8;p.y=start.y+d*.6
   assert(Math.abs(p.x)<=167&&Math.abs(p.y)<=187&&hypot(p.x-b.x,p.y-b.y)>=b.r+p.r,'追击测试路线必须可通行')
   step(b,s,1/rate,hooks)
   if(!b.cast)break
   field(b,e=>{
     if(!positions.has(e.id)){
       assert(!e.hot)
       assert.equal(e.x,p.x)
       assert.equal(e.y,p.y)
       positions.set(e.id,{x:e.x,y:e.y})
     }
     assert.equal(positions.get(e.id).x,e.x)
     assert.equal(positions.get(e.id).y,e.y)
   })
 }
 assert.equal(positions.size,count)
 assert.equal(cues.filter(id=>id===(move==='ink'?'teaScald':'teaPour')).length,count)
 if(Number.isFinite(stop))assert(!hits.has(0)&&hits.has(count-1),move+' 停步后末击失效 '+rate)
 else assert.equal(hits.size,0,move+' '+phase+' '+rate+'fps 命中 '+[...hits])
}
for(const phase of [1,2,3])for(const rate of [15,30,60])for(const stop of [1.22,Infinity]){
 pursuit('toad',phase,phase+1,rate,stop)
 pursuit('ink',phase,phase+2,rate,stop)
}
// 水漂只锁起手位置。壶盖落水时中心受伤，浪头推开后原处可穿过。
function skipLid(rate,dir,phase){
 const b={tea:17,big:true,phase,x:0,y:90,cx:0,cy:0,r:57,state:'fight',hp:2850,max:4600}
 reset(b);b.cooldown=0;b.deck=[menu(b).findIndex(m=>m[0]==='skip')]
 const p={x:-20,y:-95,r:13},s={p,air:100},spots=[],landed=[],clear=new Set()
 const hooks={random:()=>.5,sound:none,strike:none}
 step(b,s,0,hooks)
 assert.equal(b.cast.move,'skip')
 for(let i=0;b.cast&&i<5*rate;i++){
   field(b,e=>{
     const {id,x,y,r}=e
     if(!spots[id])spots[id]=[x,y]
     assert.deepEqual([x,y],spots[id])
     if(!e.hot)return
     if(landed[id]==null){
       landed[id]=b.cast.age
       assert(Math.abs(b.cast.age-release.skip-id*(phase===3?.54:.61))<=1/rate+1e-6)
       assert(touches(e,e,9),'落水瞬间应命中中心')
     }
     assert(touches(e,{x:x+r,y},9),'浪头应有判定')
     if(!touches(e,e,9))clear.add(id)
     else assert(!clear.has(id),'浪头通过后不能再伤到中心')
   })
   p.x+=dir*swimSpeed(17,true)/rate
   if(Math.abs(p.x)>145)dir=-dir
   step(b,s,1/rate,hooks)
 }
 if(phase===2)assert.deepEqual(spots[0],[-20,-95])
 assert.deepEqual([...clear],phase===2?[0,1,2]:[0,1,2,3])
 return spots
}
for(const phase of [2,3])for(const rate of [15,30,60])assert.deepEqual(skipLid(rate,1,phase),skipLid(rate,-1,phase))
// 直接采样绘制出来的壶盖底沿。仅检查水花坐标会漏掉触水瞬间反向的弧线。
function checkSkipHeading(b){
 const {cast:a,phase}=b,spots=[],gap=phase===3?.54:.61
 let pos
 const {airborne}=require('../minigame/tea-stove').create({
   save:none,restore:none,beginPath:none,rect:none,clip:none,rotate:none,scale:none,
   translate(x,y){pos={x,y:y+7}}
 },{oval:none,bubble:none,path:none,lid:none})
 const at=t=>{a.age=t;airborne(b,t);return pos}
 const start=at(.23),dx=a.x-start.x,dy=a.y-start.y
 const label='壶盖从 '+start.x+','+start.y+' 飞向 '+a.x+','+a.y
 let last=start
 for(let i=0;i<=phase;i++){
   const t=release.skip+i*gap,p=at(t)
   field(b,e=>{if(e.id===i)spots[i]=e})
   assert(hypot(p.x-spots[i].x,p.y-spots[i].y)<1e-6,label+' 水花和落点不一致')
   assert(Math.abs((p.x-start.x)*dy-(p.y-start.y)*dx)<1e-6,label+' 水漂偏离出手方向')
   assert((p.x-last.x)*dx+(p.y-last.y)*dy>0,label+' 落点反向')
   last=p
 }
 for(const rate of [15,30,60]){
   last=start
   for(let frame=1;.23+frame/rate<release.skip+phase*gap;frame++){
     const p=at(.23+frame/rate)
     assert((p.x-last.x)*dx+(p.y-last.y)*dy>0,label+' 空中轨迹倒退 '+a.age)
     last=p
   }
 }
}
// 招式预览的原始站位，增加一跳也应沿着同一方向。
for(const phase of [2,3])checkSkipHeading({phase,x:12,y:99,cx:0,cy:0,cast:{move:'skip',x:-86,y:-83}})
const totals=new Map()
function check(b,p,index){
 const [move,,span]=menu(b)[index],tag=b.phase+' '+move
 const label=tag+' boss '+b.x+','+b.y+' player '+p.x+','+p.y
 b.deck=[index];b.cooldown=0;b.cast=null;b.lastMove=''
 step(b,{p,air:100},0,{random:()=>.8,sound:none,strike:none})
 assert.equal(b.cast.move,move)
 if(move==='skip')checkSkipHeading(b)
 const frames=[],warned=new Set()
 let impacts=0
 for(let frame=0;frame/fps<span;frame++){
   const active=[]
   b.cast.age=frame/fps
   field(b,e=>{
     assert(Number.isFinite(e.x+e.y+e.r+e.k+e.q+e.fade),label)
     assert(Math.abs(e.x)<=180&&Math.abs(e.y)<=200,label)
     if(e.k<1){
       assert(!e.hot,label)
       warned.add(e.id)
     }
     if(!e.hot)return
     assert(warned.has(e.id)&&b.cast.age>=release[move],label)
     active.push(e);impacts++
   })
   frames.push(active)
 }
 assert(impacts>0,label)
 const result=['ink','toad'].includes(move)?dynamic(b,p):canDodge(b,p,frames)
 assert(result,'找不到普通游速的避让路线 '+label)
 const counts=totals.get(tag)||{safe:0,dodge:0}
 counts[result]++
 totals.set(tag,counts)
}
for(const [x,y] of bosses)for(let phase=1;phase<=3;phase++){
 const b={x,y,r:57,cx:0,cy:0,tea:17,phase}
 reset(b)
 for(const px of [-167,-144,-100,0,100,144,167]){
   for(const py of [-187,-168,-150,-100,0,95,150,168,187]){
     if(hypot(px-x,py-y)<b.r+13)continue
     for(const index of menu(b).keys())check(b,{x:px,y:py,r:13},index)
   }
 }
}
assert.equal(totals.size,4+5+6)
let count=0
for(const [key,{dodge,safe}] of totals){
 assert(dodge>safe,key+' 站桩过于安全')
 count+=dodge+safe
}
console.log('PASS 盖婶 6 招、三阶段 '+totals.size+' 种形态，共 '+count+' 次位置采样，预警先于命中，基础游速可躲')
