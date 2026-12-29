'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {pos,base}=require('../minigame/channels')
let cases=0,turns=0,stalledBefore=0
for(const seed of [123462,147514,267900,617309,806286]){
 const s=create({read:()=>null,write:()=>{},rogueStart:{mode:'stage',level:10,seed}})
 for(let level=10;level<18;level++){
   s.reset(level);s.dock.photoIntro=-1;s.dock.aboard=false;s.dock.arrival=1
   s.begin();s.tick(1/60)
   if(s.mode==='rogue')s.rogueInput(-2)
   // 只测输入和实际物理，不让战斗、补给或升星暂停影响连续贴边。
   s.enemies=[];s.items=[];s.sea.hazards=null;s.rogue=null;s.pumps=[]
   const {sea,p}=s
   for(const e of sea.main){
     if(Math.abs(e.ux)<.26||Math.abs(e.uy)<.26)continue
     for(const side of [-1,1]){
       const start=pos(e,e.len/2,(e.r-p.r-.002)*side)
       const dx=side*e.ux*e.uy>0?0:Math.sign(e.ux),dy=dx?0:Math.sign(e.uy)
       if(!base(s,start.x,start.y,p.r,'player')||sea.water(start.x+dx,start.y+dy,p.r))continue
       Object.assign(p,start)
       s.move(dx,dy)
       for(let i=0;i<12;i++){
         s.tick(1/60)
         assert.equal(s.mode,'play')
         assert(base(s,p.x,p.y,p.r,'player'),'贴墙滑动不能穿出海床')
       }
       const advance=(p.x-start.x)*e.ux+(p.y-start.y)*e.uy
       assert(advance>4,'按住单方向不应卡在斜边 '+[seed,level,side,advance])
       stalledBefore++
     }
   }
   for(const e of sea.main.slice(1,-1)){
     for(const u of [0,20,e.len-20,e.len])for(const side of [-1,1]){
       const start=pos(e,u,side*(e.r-p.r-.001))
       for(let i=0;i<16;i++){
         const ang=i*Math.PI/8,dx=Math.cos(ang)*3,dy=Math.sin(ang)*3
         const q=sea.glide({...start,r:p.r},dx,dy)
         if(!q)continue
         assert(sea.water(q.x,q.y,p.r))
         assert(Math.hypot(q.x-start.x,q.y-start.y)<=3.001)
         assert((q.x-start.x)*dx+(q.y-start.y)*dy>0)
         turns++
       }
     }
   }
   cases++
 }
}
assert(cases===40&&stalledBefore>30&&turns>500)
console.log('PASS',cases,'张随机图，',stalledBefore,'次单向贴斜墙前进，',turns,'个弯道碰撞点不穿墙、不倒退')
