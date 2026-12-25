'use strict'
// node tools/rogue-story-check.cjs
// 由肉鸽开局进入真实航道。只发玩家输入，不瞬移、不改血量、不启用剧情预览。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {starScale}=require('../minigame/collection')
const {drive,path}=require('./balance.cjs')
const seeds=[182651,307984,564250,522494]
function launch(level,seed){
 const saved={},audio=[]
 const s=create({rogueStart:{mode:'stage',level,seed},read:k=>saved[k],write:(k,v)=>saved[k]=v,
   random:()=>.31,sound:k=>audio.push(k)})
 assert.equal(s.rogue.seed,seed)
 return {s,audio}
}
// 额外抽查捷径的分合位置。2-4 必须先碰到灯才有第一个近路入口。
for(let i=0;i<128;i++)for(const level of [5,8,9]){
 const seed=100000+i*619,{s}=launch(level,seed),{sea,lure}=s
 const {d,edge}=sea.locate(lure)
 assert(sea.main.includes(edge),`诱灯离开主航道 level=${level} seed=${seed}`)
 for(const cut of [...sea.cuts,...sea.branches.filter(b=>b.loop)]){
   assert(level===8?cut.a.d>d:cut.b.d<d,`近路跨过剧情 level=${level} seed=${seed}`)
 }
 if(level===8)assert(edge.uy===1&&edge.r-s.p.r<134)
}
// 两张旧图的捷径和出口在外侧相通，曾能贴墙绕开阴影。按主路末段的轴向、法向记录摇杆目标。
const corners={
 307984:[[219,150],[188,106],[190,90]],
 564250:[[185,145],[173,110],[173,90]]
}
function approach({s,audio},seed,route){
 const {level,p,lure:a}=s,wall=route==='left'?-1:route==='right'?1:0
 const marks=path(s,route==='shortcut'||route==='corner',route==='branch')
 if(route==='corner'){
   const {a,ux,uy}=s.sea.main.at(-1)
   marks.splice(-2,1,...corners[seed].map(([u,v])=>({
     x:a.x+ux*u-uy*v,y:a.y+uy*u+ux*v,precise:true
   })))
 }
 const stages=[]
 let k=0,rushed=false,retreated=false
 for(let frame=0;frame<60*220;frame++){
   if(s.mode==='lost'||s.mode==='win')break
   if(s.mode==='ready'||s.awaitingRadio()){s.advanceRadio(true);s.tick(1/60);continue}
   if(s.mode==='rogue'){s.rogueInput(s.rogue.free?-2:0);continue}
   if(stages.at(-1)!==a.stage)stages.push(a.stage)
   if(level===5?a.stage==='done':a.stage==='strike')break
   if(route==='retreat'&&!retreated&&a.stage==='bait'){
     assert(!audio.includes('radioUrgent'))
     s.move(0,-1);s.tick(1/60)
     if(a.stage==='idle')retreated=true
     continue
   }
   if(wall&&a.stage==='bait'){
     // 离开中心线后，沿两侧提前冲刺，验证旧冲刺无法跳过伏击判定。
     if(wall*(p.x-a.x)>=(level===8?90:120)||rushed){
       s.move(0,1)
       if(!rushed&&a.y-p.y<119){s.dash();assert(p.dash>0);rushed=true}
     }else s.move(wall,0)
     s.tick(1/60)
     continue
   }
   const target=marks[k]||s.goal,dx=target.x-p.x,dy=target.y-p.y
   if(Math.hypot(dx,dy)<(target.precise?1.5:14))k++
   if(target.precise){s.move(dx,dy);s.tick(1/60)}
   else drive(s,target)
 }
 s.move(0,0);s.off()
 const info=`level=${level} seed=${seed} route=${route} mode=${s.mode} stages=${stages}`
 if(level===5){
   assert.deepEqual(stages,['idle','shadow','done'],info)
   assert.equal(audio.filter(k=>k==='shadowPass').length,1,info)
 }else{
   assert.deepEqual(stages,route==='retreat'?['idle','bait','idle','bait','strike']:['idle','bait','strike'],info)
   if(wall)assert(rushed&&wall*(p.x-a.x)>80,info)
   assert.equal(p.dash,0);assert.equal(p.boost,0);assert.equal(a.dodgeAt,null)
   assert(audio.includes('baitGlow'))
   assert.equal(audio.filter(k=>k==='radioUrgent').length,level===8?1:0)
   if(level===9)assert.equal(s.boss.state,'ambush')
   assert(!s.bossMet[9])
 }
}
function until(s,ok,limit=360){
 for(let i=0;i<limit&&!ok();i++)s.tick(1/60)
 assert(ok(),`level=${s.level} mode=${s.mode} stage=${s.lure?.stage} boss=${s.boss?.state}`)
}
const scales=s=>s.items.filter(o=>o.key===starScale.key)
function survive({s,audio},failFirst){
 const final=s.level===9
 if(failFirst){
   until(s,()=>s.mode==='lost')
   assert.equal(s.lure.stage,'caught');assert(audio.includes('swallowed'))
   assert(!s.bossMet[9]);assert.equal(scales(s).length,0)
   s.revive();for(let i=0;i<190;i++)s.tick(1/60);s.closeDemo()
   assert.equal(s.mode,'play');assert(s.lure.y-s.p.y>140)
   s.move(0,1);until(s,()=>s.lure.stage==='strike');s.move(0,0)
   assert.equal(s.lure.window,final?1.05:1.55)
 }
 until(s,()=>s.lure.age>.4);s.dash()
 until(s,()=>s.lure?.stage==='leave')
 assert(!s.bossMet[9]);assert(audio.includes('echoBite'))
 if(final){
   until(s,()=>!s.lure)
   assert(s.bossMet[9]);assert.equal(s.boss.state,'fight')
   assert.equal(s.boss.time,0);assert.equal(scales(s).length,0)
   assert(!audio.includes('radioUrgent'))
 }else{
   until(s,()=>s.lure.stage==='report')
   assert.equal(scales(s).length,1);assert(audio.includes('sigh'))
   until(s,()=>s.lure.stage==='done')
   assert(audio.includes('receiver'));assert.equal(scales(s).length,1)
   assert.equal(audio.filter(k=>k==='radioUrgent').length,failFirst?2:1)
 }
}
let runs=0
for(const seed of seeds)for(const level of [5,8,9]){
 const routes=['main','shortcut','branch']
 if(level!==5)routes.push('left','right')
 if(level===8)routes.push('retreat')
 if(level===5&&corners[seed])routes.push('corner')
 for(const route of routes){
   const run=launch(level,seed)
   approach(run,seed,route)
   if(level!==5)survive(run,route==='main')
   runs++
 }
}
console.log(`PASS 384 张地图的剧情点与岔口顺序，${runs} 次实走，覆盖阴影、两次诱灯、近路擦角、贴墙冲刺、退回再入、被吞复活、掉落与开战`)
