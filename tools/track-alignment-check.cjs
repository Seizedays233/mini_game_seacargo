'use strict'
const assert=require('node:assert/strict')
const deep=require('../minigame/deep-battle')
const wireDamage=require('../minigame/studio-stats').enemies[7].wire
const create=require('../minigame/core')
const noop=()=>{},gradient=()=>({addColorStop:noop})
const labels=[],curves=[]
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
 measureText:s=>({width:s.length*11}),fillText:t=>labels.push(t),quadraticCurveTo:(...p)=>curves.push(p)
},{get:(o,k)=>k in o?o[k]:noop})
const art=require('../minigame/deep-art')(ctx)
function stage(level,seed){return {desktop:true,read:noop,write:noop,rogueStart:{mode:'stage',level,seed}}}
// 用实际画布入口检查左右离屏、边缘、近身和击破后的开箱提示。只拦截本测试进程中创建的关卡。
let s,port
const moduleId=require.resolve('../minigame/core')
try{
 require.cache[moduleId].exports=env=>(s=create(env))
 port=require('../minigame/port')({getContext:()=>ctx},stage(1,123456))
}finally{require.cache[moduleId].exports=create}
port.resize(390,844,1,0,0)
s.rogue.free=s.rogue.cap=0
s.begin();Object.assign(s.p,s.sea.at(180))
s.lookX=s.lookY=0
const a={x:s.p.x,y:s.p.y,kind:'gun',gun:1}
s.items=[a];s.enemies=[]
const frame=dx=>{
 a.x=s.p.x+dx
 labels.length=0
 port.frame(1)
 return labels.filter(t=>t.includes('射击宝箱')).length
}
for(const dx of [-360,360,-205,205,180,-180])assert.equal(frame(dx),0,'屏外箱子 '+dx)
assert.equal(s.hints&128,0)
for(const dx of [-136,136,46])assert.equal(frame(dx),1,'入镜的箱子 '+dx)
assert.equal(s.hints&128,128)
a.x=s.p.x+20
s.tick(1/60)
assert(!a.gone);assert.equal(frame(20),1)
s.aim(1,0,45);s.off();s.tick(1/60);assert(a.gone)
assert.equal(frame(20),0)

// 将实际画布的二次曲线求值，与每帧蠕虫碰撞中心比对。
function aligned(e){
 const [l,r]=e.wire
 assert(e.x>=l&&e.x<=r)
 const u=r>l?(e.x-l)/(r-l):0
 curves.length=0;art.enemy(e,0)
 const [mx,my,endX,endY]=curves[0]
 assert.equal(endX,r);assert.equal(endY,e.oy);assert.equal(mx,(l+r)/2)
 const y=(1-u)**2*endY+2*(1-u)*u*my+u*u*endY
 assert(Math.abs(e.y-y)<1e-6,'虫身必须贴在画出的绳上')
}
function patrol(blocked=()=>false){
 const e={type:7,id:2,x:0,y:0,ox:0,oy:0,r:14,angle:0,state:'patrol',wait:0}
 const p={x:0,y:180,r:13},s={p,attackDelay:0}
 let hits=0
 const helpers={blocked,hurt:n=>{if(n===wireDamage)hits++},sound:noop,slide:(a,x,y)=>{
   a.x+=x;a.y+=y;assert(!blocked(a));return false
 }}
 function step(dt){
   e.wait-=dt
   const dx=p.x-e.x,dy=p.y-e.y
   deep.enemy(e,s,dt,helpers,dx,dy,Math.hypot(dx,dy))
   aligned(e)
 }
 for(let j=0;j<340;j++)step(j%2?1/30:1/60)
 p.y=0;p.x=e.wire[0]+10
 step(1/60)
 assert.equal(e.state,'pull')
 for(let i=0;i<75;i++)step(1/60)
 assert.equal(hits,1)
 assert.equal(e.state,'rest')
 return e
}
assert.equal(patrol().slack,17)
assert(patrol(o=>o.x+o.r>95||o.y+o.r>24).slack<17)
assert.equal(patrol(o=>Math.abs(o.x)>1).slack,0)
let checked=0
for(let level=7;level<=9;level++)for(let i=0;i<8;i++){
 const game=create(stage(level,234562+i*7919))
 game.rogue.free=game.rogue.cap=0
 game.dock.aboard=false;game.dock.call=null;game.begin()
 const targets=game.enemies.filter(e=>e.type===7)
 game.items=[];game.barrels=[];game.sea.zones=[];game.lure=null
 for(const e of targets){
   game.enemies=[e];e.wait=10
   Object.assign(game.p,{x:e.ox,y:e.oy,inv:200})
   for(let j=0;j<180;j++){
     game.tick(1/60)
     assert(e.wire)
     aligned(e)
     assert(game.sea.water(e.x,e.y,e.r))
   }
   checked++
 }
}
assert(checked>100)
console.log('PASS 宝箱离屏、入屏、靠近与击破，剪线蠕虫松绳、拉索、折返、窄道及随机航线',checked,'只')
