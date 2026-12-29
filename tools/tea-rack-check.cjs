'use strict'
// 固定甲有余的下一招。预警、碰撞、扣氧、推移及玩家输入都由游戏逐帧处理。
const assert=require('node:assert/strict')
const createGame=require('../minigame/core')
const {field,moves,release,reset}=require('../minigame/tea-battle')
const {seeded}=require('./balance.cjs')

function setup(phase,side,row=0,dt=1/60){
 const s=createGame({read:()=>null,write:()=>{},rogueStart:{mode:'stage',level:13,seed:4242},bossPreview:14,random:seeded(42)})
 s.begin();s.tick(dt);s.rogueInput(-2)
 const {boss:b,p}=s
 b.phase=phase;b.hp=phase===1?b.max:Math.round(b.max/2)
 reset(b);b.deck=[moves[b.tea].findIndex(([move])=>move==='rack')];b.lastMove='';b.cooldown=0;b.spawn=4
 p.x=b.cx+side*105;p.y=b.cy-125
 const tick=()=>{s.tick(dt);assert.equal(s.mode,'play');assert.equal(b.cast?.move,'rack')}
 function until(t){for(let i=0;b.cast.age<t;i++){assert(i<3/dt,'技能计时没有推进');tick()}}
 tick()
 // 从实际柜门的两个终点读取缺口，第二排测试时先避开第一排。
 function opening(id){
   const edges=[]
   field(b,e=>{if(e.kind==='rack'&&e.id===id)edges.push(e)})
   assert.equal(edges.length,2)
   return {x:(edges[0].gx+edges[1].gx)/2,y:edges[0].y}
 }
 until(release.rack-.4)
 const first=opening(0),start=release.rack+row*.92
 if(row){p.x=first.x;until(start-.2)}
 const gap=opening(row)
 if(row)assert((gap.x-b.cx)*(first.x-b.cx)<0,'第二排缺口应在另一侧')
 p.y=gap.y
 assert.equal(s.hits,0)
 return {s,b,p,tick,until,gap,start,end:start+.65}
}

function push(phase,side,row,dir,dt){
 const {s,b,p,tick,gap,start,end}=setup(phase,side,row,dt)
 const label=`阶段${phase} 第${row+1}排 柜门${dir} 缺口${gap.x} @${Math.round(1/dt)}fps`
 const x=p.x=b.cx+dir*135
 let hitAt,landed,between=false
 while(b.cast.age<end){
   const prev=p.x,air=s.air
   tick()
   if(!s.hits){assert.equal(p.x,x,label+' 命中前发生位移');continue}
   if(hitAt===undefined){
     hitAt=b.cast.age
     assert(hitAt>=start&&air-s.air>1,label+' 命中未正常扣氧')
   }
   assert.equal(s.hits,1,label+' 重复扣血')
   assert(p.inv>0,label+' 受击保护丢失')
   assert.equal(p.y,gap.y,label+' 纵向漂移')
   assert((prev-p.x)*dir>=-1e-6&&(p.x-gap.x)*dir>=-1e-6,label+' 推反或越过缺口')
   if(Math.abs(p.x-gap.x)<.01)landed??=b.cast.age
   else if(p.x!==x)between=true
 }
 assert(between&&landed!=null,label+' 应连续推至缺口中央')
 assert(landed-hitAt>=.16-dt-1e-6&&landed-hitAt<=.36+dt+1e-6,label+' 推移时长异常')
}

for(const dt of [1/30,1/60])for(const phase of [1,2])for(const side of [-1,1])for(let row=0;row<phase;row++){
 for(const dir of [-1,1])push(phase,side,row,dir,dt)
 const {s,p,gap,end,until}=setup(phase,side,row,dt)
 p.x=gap.x+12
 until(end)
 assert.equal(s.hits,0,'缺口内不受伤')
 assert.equal(p.x,gap.x+12,'安全位置不吸附')
}
for(const guard of ['inv','shield','dash']){
 const {s,p,until,end,start}=setup(2,1)
 const x=p.x
 if(guard==='dash'){
   until(start+.065)
   s.move(0,-1);s.dash();s.move(0,0)
   assert(p.dash>0)
 }else p[guard]=2
 until(start+.18)
 if(guard!=='inv')assert(p.deflect>0,'须实际穿过柜门判定')
 until(end)
 assert.equal(s.hits,0,guard+' 期间不受伤')
 assert.equal(p.x,x,guard+' 期间不推移')
}
{
 const {s,b,p,until,end,gap}=setup(2,1,1)
 b.x=gap.x;b.y=gap.y;p.x=b.cx-125
 until(end)
 assert.equal(s.hits,1)
 assert(Math.abs(p.x-gap.x)<.01&&Math.hypot(b.x-p.x,b.y-p.y)>=b.r+p.r,'首领堵住缺口时沿外缘滑开')
}
{
 const {s,p,until,start,end,gap}=setup(2,1)
 const from=p.x
 until(start+.16)
 const x=p.x
 assert(x<from&&x>gap.x,'冲刺前须已经开始推移')
 s.move(0,1);s.dash();s.move(0,0)
 until(end)
 assert(s.dashes===1&&p.y>gap.y&&Math.abs(p.x-x)<.01,'中途冲刺应立即摆脱横向推移')
}
{
 const {s,p,tick,gap,until,start}=setup(2,1)
 const x=p.x
 s.aim(0,-1,42)
 until(start+.16)
 assert.equal(s.hits,1)
 const fired=s.fired
 s.move(0,.3)
 for(let i=0;i<12;i++){tick();assert(s.shooting)}
 assert(s.fired>fired&&p.y>gap.y&&p.x<x,'受击推移期间仍可移动和连射')
 until(start+.6)
 assert(Math.abs(p.x-gap.x)<.01)
}
console.log('PASS 甲有余排柜：两阶段、左右柜门、错位缺口、受击保护、冲刺免疫、边移动边开火（30/60 帧）')
