'use strict'
// 运行真实战斗时钟，只记录头顶气泡画出的两行字。
const assert=require('node:assert/strict')
const {banter}=require('../minigame/crab')
const {seeded}=require('./balance.cjs')
const noop=()=>{},save={'harbor-v1-open':4,'harbor-v1-last':2,'harbor-v1-guide':'off'}
const s=require('../minigame/core')({bossPreview:3,random:seeded(42),read:k=>save[k],write:noop})
const {hit}=require('../minigame/boss')(s,{sound:noop,recordBoss:noop,controlsOff:s.controlsOff})
const ctx=new Proxy({globalAlpha:1},{get:(obj,key)=>obj[key]??noop})
const {speech}=require('../minigame/boss-view')(ctx,{gradient:noop,label:t=>text+=t})
let text
function bubble(){
 text=''
 speech(s,195,270,1,0,640,195,510)
 return text
}
function frames(n){while(n-->0)s.tick(1/60)}
assert.equal(bubble(),'')
s.begin()
assert.equal(bubble(),'站住！谁允许你从这里过去的？')
const pool=banter.map(pair=>pair.join('')),seen=new Set()
s.p.inv=90
for(let i=0;i<60*50&&seen.size<3;i++){
 frames(1)
 const line=bubble()
 if(!pool.includes(line))continue
 assert(!seen.has(line),'同一场重复闲聊 '+line)
 seen.add(line)
 if(seen.size===1){
   const time=s.boss.time
   s.pause();frames(600);s.resume()
   assert.equal(s.boss.time,time)
   assert.equal(bubble(),line)
   frames(180);assert.equal(bubble(),'')
 }else{
   // 刻意在闲聊中跨血线，确认固定台词能立即抢占气泡。
   hit(s.boss.max)
   assert.equal(bubble(),seen.size===2?'好好好，非得让我两只钳子一起上是吧！':'我可没让路……是你自己过去的……')
 }
}
assert.equal(seen.size,3)
frames(125);assert.equal(bubble(),'')
console.log('PASS 蟹不让战斗闲聊、暂停、转阶段与落败台词')
