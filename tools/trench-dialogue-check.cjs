'use strict'
// node tools/trench-dialogue-check.cjs。逐句核对战况，再通过真实战斗、绘制及音效接口检查时间线。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dialogue=require('../minigame/trench-dialogue')
const deep=require('../minigame/deep-battle')
const voice=require('../minigame/voice')
const create=require('../minigame/core')
const encounter=require('../minigame/boss')
const {capture,valid,restore}=require('../minigame/rescue-snapshot')
const {seeded}=require('./balance.cjs')
const noop=()=>{},all=new Set()
function boss(id,phase=1){
 const b={...deep.bosses[id],deep:id,big:id===9,phase,active:true,state:'fight',time:6,x:0,y:0,hp:deep.bosses[id].max}
 deep.reset(b)
 return b
}
function frame(b,id,a=null,{distance=185,dash=false,landed=false,contact=landed}={}){
 const state={p:{x:distance,y:0,dash}}
 dialogue.step(b,state,a,1/60,{landed,contact,delay:deep.reelRules.netDelay,random:()=>.999})
 const message=deep.cue(b)
 if(!id)return assert(!message)
 assert.equal(b.talk.id,id,'应触发 '+id)
 assert.equal(message.words,dialogue.banter[b.deep][id])
 assert(dialogue.valid(b))
 all.add(b.deep+'-'+id)
}
// 命中、射击与蓄力不同。铆钉笑话的第二句必须先听到第一句。
const reel=boss(7)
for(let i=0;i<3;i++)deep.hit(reel,1,noop,{k:1})
frame(reel,null)
deep.hit(reel,1,noop,{k:0})
frame(reel,'rivet')
assert(reel.talk.next-reel.time>=7&&reel.talk.next-reel.time<=10)
reel.time=reel.talk.next-.01
for(let i=0;i<3;i++)deep.hit(reel,1,noop,{k:0})
frame(reel,null)
reel.time+=.02;frame(reel,'enough')
reel.time+=10;deep.hit(reel,1,noop,{k:0});frame(reel,null)
const rush={move:'rush',age:.5}
frame(boss(7),'anchor',rush)
frame({...boss(7),exposed:1},'crash',{...rush,age:2})
frame(boss(7),'slam',{move:'slam',age:2.4,land:2.35})
frame(boss(7),'knot',{move:'snare',age:2.1,tight:2.04})
frame(boss(7),null,{move:'snare',age:2.1,tight:2.04},{landed:true})
frame(boss(7),null,{move:'snare',age:2.1,tight:2.04},{contact:true})
const net={move:'haul',age:3.05,fromY:-190,toY:190,launch:1.18,netY:160}
frame(boss(7),'gap',net)
frame(boss(7),'cargo',net,{landed:true})
frame(boss(7),null,net,{contact:true})
frame(boss(7),'near',null,{distance:80})
frame(boss(7),'dash',null,{dash:true})
const close=boss(7);deep.hit(close,1,noop,{k:1});frame(close,'beard',null,{distance:73})
frame({...boss(7,2),exposed:.3},'stars',{move:'swing',age:4.12})
frame(boss(7,2),'swing',{move:'swing',age:2})
frame(boss(7,2),'rebound',{...rush,rebound:{}})
frame(boss(7,2),'twin',{move:'snare',age:1,other:{},tight:2.04})
for(const landed of [true,false]){
 const b=boss(7,2)
 frame(b,'replace',{...net,second:{netY:-160}})
 b.time+=2.56
 frame(b,landed?null:'hole',{...net,age:5.5,second:{netY:190}},{landed})
}
frame({...boss(7,2),hp:12},'leave')
frame(boss(9),'near',null,{distance:93})
frame(boss(9),'far',null,{distance:259})
const bag=boss(9)
for(let i=0;i<3;i++)deep.onShot(bag,{},noop)
frame(bag,'bag')
frame(boss(9),'breath',{move:'breath',age:1})
frame({...boss(9),cover:true},'rock',{move:'breath',age:1})
frame({...boss(9),exposed:1},'empty',{move:'snap',age:3})
frame(boss(9),'sonar',{move:'sonar',launch:1.12,end:3.32,age:2})
frame(boss(9),'bubble',{move:'hush',age:2,cover:true,hit:2.32})
frame(boss(9),'yesterday')
const hunt={move:'hunt',age:1}
frame(boss(9,2),'hunt',hunt)
frame(boss(9,2),'heard',{...hunt,mark:{}})
for(const shot of [true,false]){
 const b=boss(9,2)
 frame(b,'quiet')
 b.time+=2.56
 if(shot)deep.onShot(b,{},noop)
 frame(b,shot?null:'answer')
}
frame(boss(9,2),'miss',{...hunt,mark:{},age:5})
const tough=boss(9,2)
for(let i=0;i<3;i++)deep.hit(tough,1,noop,{k:1})
frame(tough,'tough')
frame(boss(9,2),'fork',{move:'snap',fork:true,spots:[{},{},{},{}],age:3})
frame(boss(9,2),'jet',{move:'breath',age:3.78,backwash:{at:3.76}},{landed:true})
frame(boss(9,2),'dash',null,{dash:true})
const trio={move:'trio',age:1.6,hits:0,fish:[{x:0,y:0},{x:110,y:0},{x:220,y:0}],real:0,scale:.146,lamp:{x:0,y:-50}}
frame(boss(9,3),'trio',trio)
const fish={...boss(9,3),cast:trio}
assert.equal(deep.zone(fish,{x:110,y:0,r:4}),'')
frame(fish,'decoy',trio)
const real=boss(9,3);deep.hit(real,1,noop,{k:0})
frame(real,'found',trio)
const sign={...boss(9,3),cast:{...trio}}
for(let i=0;i<3;i++)deep.hit(sign,1,noop,{k:0},'lamp')
frame(sign,'sign',sign.cast)
sign.time+=2.56;frame(sign,'closed')
frame(boss(9,3),'echo',{...hunt,age:4.8,echo:{at:6.05}})
frame(boss(9,3),'table',{move:'hush',age:3.5,cover:true,drift:{begin:2.32,end:4.88}})
const cold=boss(9,3)
cold.talk.misses=2;frame(cold,'cold')
frame({...boss(9,3),hp:12},'business')
assert.equal(all.size,Object.values(dialogue.banter).reduce((n,a)=>n+Object.keys(a).length,0))
console.log('PASS 卷师傅、万响共 '+all.size+' 句战况闲聊，包含前后句、沉默打断、真身和分身')
const labels=[],audio=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>o[k]??noop})
const view=require('../minigame/boss-view')(ctx,{box:noop,line:noop,ring:noop,gradient:noop,label:t=>labels.push(t)})
function bubble(s){
 labels.length=0
 view.speech(s,195,315,1,0,620,195,190)
 return labels.join('')
}
for(const id of [7,9]){
 for(const words of [...dialogue.lines[id],...Object.values(dialogue.banter[id])]){
   assert(words.length<=2&&words.join('').length<=22)
   const {beats}=voice.boss(words,id===9,id)
   assert(beats.length>=2)
   for(const beat of beats)assert(fs.existsSync(path.join(__dirname,'..','minigame','audio',beat.key+'.wav')))
   if(id===9)assert.equal(beats.at(-1).key,beats.at(-2).key)
 }
 const data={'harbor-v1-open':9,'harbor-v1-last':id,'harbor-v1-guide':'off','harbor-v1-arsenalBits':7}
 const make=()=>create({read:k=>data[k],write:noop,bossPreview:id+1,random:seeded(39)})
 const s=make(),b=s.boss,sound=k=>audio.push(k)
 const fight=encounter(s,{sound,recordBoss:noop,controlsOff:s.controlsOff,music:noop})
 const tick=()=>{s.tick(1/60);view.speak(s,1/60,sound)}
 assert.equal(bubble(s),'')
 s.begin()
 if(id===9){
   audio.length=0
   for(let i=0;i<20;i++){tick();assert.equal(bubble(s),'')}
   assert.equal(audio.length,0)
   s.lure=null;fight.awaken(true)
 }
 const rows=dialogue.lines[id]
 assert.equal(bubble(s),rows[0].join(''))
 audio.length=0;s.p.inv=10
 if(id===7)fight.hit(1,{k:0})
 for(let i=0;i<480&&!b.talk.id;i++)tick()
 assert(audio.some(k=>k.startsWith('talk')))
 const line=bubble(s)
 assert(b.talk.id&&line===dialogue.banter[id][b.talk.id].join(''))
 const now=b.time
 s.pause();for(let i=0;i<180;i++)s.tick(1/60)
 s.resume();assert.equal(now,b.time);assert.equal(line,bubble(s))
 const snap=capture({...s,mode:'lost'})
 assert(valid(s,snap))
 const replay=make();assert(restore(replay,snap))
 assert.deepEqual(replay.boss.talk,b.talk)
 deep.reset(replay.boss)
 assert.deepEqual(replay.boss.talk.seen,b.talk.seen)
 assert.equal(replay.boss.talk.id,'')
 snap.boss.talk.seen.push('bad-id');assert(!valid(s,snap))
 delete snap.boss.talk;assert(valid(s,snap))
 for(const words of rows.slice(1,-1)){
   fight.hit(b.max)
   assert.equal(bubble(s),words.join(''))
   assert.equal(b.talk.id,'')
 }
 audio.length=0;fight.hit(b.max)
 if(id===9){
   assert.equal(bubble(s),'')
   for(let i=0;i<60;i++)fight.step(1/60)
   assert.equal(audio.filter(k=>k==='shutter').length,1)
 }
 assert.equal(bubble(s),rows.at(-1).join(''))
 s.reset()
 assert.equal(s.boss.talk.seen.length,0)
}
console.log('PASS 诱灯静默、气泡和像素声、暂停、快照、复活、转段让位、战败快门与重试重置')
