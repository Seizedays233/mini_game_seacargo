'use strict'
// 直接驱动本机试玩包的按钮和内存档案，不接触真实账号。
const assert=require('node:assert/strict')
const {setup,wait}=require('./range-play-check.cjs')
const {pending,acknowledge,changes}=require('../minigame/feature-notices')
const {limitAt,chapterLimit}=require('../minigame/rogue')
const {hasTransit}=require('../minigame/chapters')
async function check(){
 const stages=Array.from({length:8},(_,i)=>i+10)
 assert.deepEqual(stages.map(limitAt),[2,5,8,12,15,18,21,24])
 assert.deepEqual(stages.filter(hasTransit),[13,15])
 assert.deepEqual([0,4,5,9,10,17].map(chapterLimit),[21,21,21,21,24,24])
 const local=new Map(),account={load:k=>local.get(k),save:(k,v)=>local.set(k,v),flush:()=>{}}
 const state={account,mode:'ready',rogue:{},route:{chapter:{id:3}}}
 for(const override of [{challenge:true},{replay:true},{previewBoss:true},{mode:'play'},{rogue:null},{route:{chapter:{id:1}}},{route:{chapter:{id:2}}}]){
   assert.equal(pending({...state,...override}),null)
 }
 const first=pending(state)
 assert.deepEqual([first.title,first.from,first.to],['等级上限提升',21,24])
 const armor=pending({...state,level:13,account:{load:()=>first.bit}})
 assert.equal(armor.title,'首领护甲')
 assert.equal(pending({...state,level:17,account:{load:()=>first.bit}}),armor)
 assert.equal(pending({...state,level:10,account:{load:()=>first.bit}}),null)
 const extra={bit:1<<30,chapter:3,title:'测试规则',highlight:'示例'}
 changes.push(extra)
 try{
   acknowledge(state,first);assert.equal(pending(state),extra)
   acknowledge(state,extra);assert.equal(pending(state),null)
 }finally{changes.pop()}
 const g=await setup('?chapter=3',760)
 const click=async id=>{g.tap(id);await wait();await wait();g.frame(9)}
 g.frame(8);await click('consent');await click('signIn');await wait();g.frame(8)
 assert.equal(g.port.inspect().mode,'home')
 // 第三章每次送达后，个人资料和大厅的称号应相同，且不能超出表长。
 const ctx=g.canvas.getContext('2d'),output=[],draw=ctx.fillText
 ctx.fillText=function(text,...args){output.push(String(text));return draw.call(this,text,...args)}
 const stamps=g.focus().s.stamps
 const original=stamps.slice(),titles=new Set()
 for(let i=10;i<18;i++){
   stamps[i]=1
   output.length=0
   g.paint()
   assert(!output.includes('undefined'))
   const delivered=output.indexOf('已送达  '+(i+1)+'/18')
   assert(delivered>0)
   const name=output[delivered-1]
   assert(name&&name.length<=5)
   titles.add(name)
   g.focus().lobby.open('profile')
   output.length=0;g.paint()
   assert(output.includes(name),'个人资料缺少 '+name)
   g.focus().lobby.open('home')
 }
 assert.equal(titles.size,8)
 stamps.splice(0,18,...original)
 await click('depart')
 const {s}=g.focus()
 output.length=0;g.paint();ctx.fillText=draw
 assert.deepEqual(output.slice(output.lastIndexOf('从第三章起')),['从第三章起','等级上限提升','21 级','24 级','知道了'])
 assert(s.owned.every(Boolean));assert.deepEqual(s.ammo,s.capacity,'第三章独立试玩开局全部满匣')
 assert.equal(s.level,10);assert.equal(s.rogue.cap,2)
 assert.equal(g.port.inspect().feature,first.title)
 const status=()=>[s.clock,s.air,s.elapsed,s.mode,s.p.x,s.p.y]
 const before=status()
 g.port.down(5,4,4);g.port.up(5,4,4,false)
 g.port.key('KeyS',true);g.frame(14);g.port.key('KeyS',false)
 assert.deepEqual(status(),before)
 assert.deepEqual(g.focus().buttons().map(b=>b.id),['featureOK'])
 await click('featureOK')
 assert.equal(g.port.inspect().feature,undefined)
 assert(+s.account.load('featureBits')&first.bit)
 assert(g.focus().buttons().some(b=>b.id==='skipPhoto'))
 await click('skipPhoto')
 const again=await setup('?chapter=3',760)
 again.frame(9);again.tap('depart');again.frame(9)
 assert.equal(again.port.inspect().level,10)
 assert.equal(again.port.inspect().mode,'ready')
 assert.equal(again.port.inspect().feature,undefined)
 const review=await setup('?preview=14',680)
 review.frame(5);review.tap('featureOK');review.frame(10)
 assert.equal(review.port.inspect().feature,'首领护甲')
 review.tap('featureOK');review.frame(4)
 assert.equal(review.port.inspect().feature,undefined)
 for(const n of [14,18]){
   const battle=await setup('?boss='+n+'&phase=2')
   battle.frame(3);assert.equal(battle.port.inspect().feature,undefined)
   assert.equal(battle.focus().s.boss.phase,2)
 }
 // 结尾预览不写胜场、不触发出发提示。第 4 镜才在货单上盖签收章。
 const {ending}=require('../minigame/tea-story')
 assert.deepEqual(ending.map(turn=>turn[0]),['小虾','小虾','盖婶','阿波','阿驰'])
 // 前两镜由壶嘴租客出面解释，盖婶在第三镜回应。台词允许在创作台改动。
 for(const [, ...lines] of ending)assert(lines.every(line=>line.length<=18))
 const cues=[]
 const end=await setup('?preview=18&ending=1',710,true,{sound:id=>cues.push(id)})
 end.frame(2)
 for(let j=0;j<5;j++){
   assert.deepEqual(end.focus().buttons().map(b=>b.id),['skipFinale','nextPier'])
   end.frame(15)
   assert.equal(cues.filter(x=>x==='anchorSet').length,j<3?0:1)
   end.tap('nextPier');end.frame(1)
 }
 assert.equal(end.focus().s.stamps[17],0)
 assert.equal(end.port.inspect().feature,first.title)
 console.log('PASS 第三章八个主页称号、个人资料、街坊茶会独立预览和签收时机')
 console.log('PASS 第三章升级曲线、换乘位置、规则提示顺序、弹框暂停、防误触、账号记忆、首领直达')
}
check().catch(e=>{console.error(e);process.exitCode=1})
