'use strict'
// node tools/queen-banter-check.cjs。以真实战斗时钟驱动，分别记录气泡和血条下的提示。
const assert=require('node:assert/strict')
const {lines:fixed,banter,spans,matches}=require('../minigame/queen')
const lines=Object.fromEntries(Object.entries(fixed).map(([key,rows])=>[key,rows.join('')]))
assert.deepEqual(Object.keys(lines),['enter','laser','miss','phase2','rage','defeat'])
for(const rows of [...Object.values(fixed),...banter]){
 assert.equal(rows.length,2)
 assert(rows.every(row=>row.length<=12)&&rows.join('').length<=21,'台词不宜遮挡战场 '+rows.join(''))
}
const {capture,restore}=require('../minigame/rescue-snapshot')
const {seeded}=require('./balance.cjs')
const noop=()=>{},data={'harbor-v1-open':4,'harbor-v1-last':4,'harbor-v1-guide':'off'}
const rng=seeded(42)
let forceBeam=false
const s=require('../minigame/core')({bossPreview:5,random:()=>forceBeam ? .99 : rng(),read:k=>data[k],write:(k,v)=>data[k]=v})
const {hit}=require('../minigame/boss')(s,{sound:noop,recordBoss:noop,controlsOff:s.controlsOff})
const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>o[k]??noop})
const labels=[]
const {speech,hud}=require('../minigame/boss-view')(ctx,{gradient:noop,box:noop,ring:noop,line:noop,label:t=>labels.push(t)})
function bubble(){
 labels.length=0
 const b=s.boss
 speech(s,195+b.x-b.cx,390+b.y-b.cy,1,0,640,195+s.p.x-b.cx,390+s.p.y-b.cy)
 return labels.join('')
}
function frames(n){while(n-->0)s.tick(1/60)}
function warn(state=s){
 labels.length=0;hud(state,9)
 assert(!labels.some(t=>t.includes('游出警戒带')||state.boss.skill&&t.includes(state.boss.skill)),'激光用场内光带预警，血条不写技能名和躲法')
 assert(labels.includes(['','一阶段','二阶段','三阶段'][state.boss.phase]))
}
function rescue(line){
 s.air=.001;frames(1);assert.equal(s.mode,'lost')
 const snap=JSON.parse(JSON.stringify(capture(s)))
 assert(restore(s,snap),'复活快照应能读回灯母的台词记录')
 s.revive();frames(185);s.closeDemo()
 assert.equal(s.mode,'play')
 assert.deepEqual(s.boss.chat,snap.boss.chat)
 assert.equal(bubble(),line,'复活时保留没说完的那一句')
}
const pool=new Set(banter.map(pair=>pair.join(''))),seen=new Set()
assert.equal(pool.size,banter.length)
assert.equal(banter.length,12)
for(let i=0;i<6;i++){
 const burst={strike:1,flight:0}
 assert(matches(i,{...burst,phase:1},s)&&matches(i,{...burst,phase:2},s))
 assert.equal(matches(i,{...burst,phase:3},s),i>=3,'最后阶段不再争辩灯光亮度')
}
assert.equal(bubble(),'')
s.begin();s.p.inv=20
assert.equal(bubble(),lines.enter)
// 强制首句与激光预警重叠，避免随机样本恰好只在静默时出现激光。
warn({...s,boss:{...s.boss,skill:'触须横扫',prep:.72,laneTargets:[{kind:'lane',x:s.p.x,y:s.p.y,w:76}]}})
// 不动也不开火。旧版第 2.05 秒会凭空认出灯芯，现在只保留入场台词。
frames(156);assert.equal(bubble(),lines.enter)
frames(Math.ceil(spans.enter*60)-156+1)
assert.equal(bubble(),'','没有新事件时，入场气泡应直接消失')

// 实际经过横扫蓄力、飞行和判定。即使无敌，留在光带里也不能触发躲开的对白。
forceBeam=true
for(const dodge of [false,true]){
 s.reset();s.begin();s.p.inv=20;s.boss.cooldown=3.1
 frames(187)
 assert.equal(bubble(),lines.laser)
 warn()
 if(dodge)s.move(1,0)
 frames(54);s.move(0,0);warn()
 frames(42)
 assert.equal(bubble(),dodge?lines.miss:'')
 if(dodge)rescue(lines.miss)
}
forceBeam=false
s.reset();s.begin()
// 只在抽取新句子时判重，避免把同一气泡持续显示的多帧当成重复。
let lastAt=-1,warnings=0
for(let i=0;i<60*banter.length*24&&seen.size<pool.size;i++){
 s.p.inv=2;s.air=100
 // 进入灯母背后、冲刺和命中三种事件，其他九句只在弹幕或落雷出手时能抽到。
 if(seen.size===9){
   const b=s.boss
   Object.assign(s.p,{x:b.cx+120,y:b.cy+172})
 }
 if(seen.size===10&&s.p.boost<=0)s.dash()
 if(seen.size===11&&i%25===0)hit(.01)
 frames(1)
 const b=s.boss
 const beam=b.laneTargets.length||b.flight>0&&b.hazards[0]?.kind==='lane'
 if(beam){warn();warnings++}
 if(b.chat?.id<0||b.chat?.at==null||b.chat.at===lastAt)continue
 assert(!beam,'粗激光预警中不应新抽闲聊')
 lastAt=b.chat.at
 const line=bubble()
 assert(pool.has(line),'未画出本次闲聊 '+line)
 assert(!seen.has(line),'同场重复闲聊 '+line)
 seen.add(line)
 if(seen.size===1){
   const time=b.time
   s.pause();frames(450);s.resume()
   assert.equal(s.boss.time,time);assert.equal(bubble(),line)
 }else if(seen.size===9||seen.size===10){
   hit(b.max)
   assert.equal(bubble(),seen.size===9?lines.phase2:lines.rage,'转阶段台词应立即抢占闲聊')
 }else if(seen.size===4)rescue(line)
}
assert.equal(seen.size,pool.size,'三个阶段应共用同一组不重复台词')
assert(warnings>0,'未覆盖粗激光预警')
hit(s.boss.max);assert.equal(bubble(),lines.defeat)
frames(160);assert.equal(s.boss.state,'dead');assert.equal(bubble(),'')
s.reset();assert.equal(bubble(),'')
s.begin();assert.equal(bubble(),lines.enter)
s.p.inv=25
for(let frame=0;frame<20*60&&!pool.has(bubble());frame++)frames(1)
assert(pool.has(bubble()),'新一场应能再次触发闲聊')
assert.equal(s.boss.chat.pool.length,banter.length-1,'重新挑战应重置台词池')
console.log('PASS 灯母进场转段与战败、激光蓄力与落空、'+seen.size+'句随机闲聊、暂停、跨阶段、冷启动复活、重试及激光预警')
