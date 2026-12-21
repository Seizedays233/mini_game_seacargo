'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {drive,battleFrames}=require('./balance.cjs')
const {base}=require('../minigame/channels')
const run=(s,n)=>{while(n-->0)s.tick(1/60)}
function dive(level,preview=false){
 const tracks=[],sounds=[],save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-last':level}
 const s=create({read:k=>save[k],write:(k,v)=>save[k]=v,music:(on,name)=>tracks.push([on,name]),
  sound:name=>sounds.push(name),bossPreview:preview?level+1:0})
 return {s,tracks,sounds}
}
for(let i=1;i<=4;i++){
 const {s}=dive(i)
 const a=s.home
 assert.equal(a.station,i)
 assert.equal(a.name,s.routes[i-1].to)
 s.move(-a.ux,-a.uy);s.dash();run(s,120)
 assert((s.p.x-a.x)*a.ux+(s.p.y-a.y)*a.uy>=-63)
 assert(!base(s,a.x-a.ux*117,a.y-a.uy*117,s.p.r,'player'))
 assert.equal(s.air,100);assert.equal(s.mode,'play')
}
for(const i of [2,4]){
 const {s,tracks,sounds}=dive(i),b=s.boss
 s.begin();s.p.x=s.goal.x;s.p.y=s.goal.y;run(s,1)
 assert(b.active);assert.equal(s.mode,'play');assert.equal(b.state,'intro')
 assert.deepEqual(tracks.at(-1),[true,'battle'])
 assert(!base(s,s.goal.x,s.goal.y,13,'player'))
 const entry=s.elapsed
 run(s,90);assert.equal(s.elapsed,entry);assert.equal(s.air,100)
 s.pause();const at=b.progress;run(s,60);assert.equal(at,b.progress)
 assert.deepEqual(tracks.at(-1),[false,'battle']);s.resume()
 let frames=0,shifts=0,dying=0,last='',crowd=0
 while(b.active&&s.mode==='play'&&++frames<battleFrames){
   drive(s,s.goal)
   if(b.state!==last&&b.state==='shift'){
     shifts++;assert.equal(b.hp,b.max*(shifts===1?.6:.2))
     assert.equal(b.bolts.length+b.hazards.length+s.darts.length,0)
   }
   if(b.state==='dying')dying++
   if(b.active)crowd=Math.max(crowd,s.enemies.length)
   last=b.state
 }
 assert.equal(b.state,'dead');assert(!b.active);assert.equal(shifts,i===4?2:0)
 assert(dying>=115);assert(sounds.includes('bossFall'));assert.deepEqual(tracks.at(-1),[true,'tide'])
 assert(b.serial>=3&&crowd<=(i===4?3:2));assert(s.bubbles>0&&s.salvaged>0)
 for(let n=0;s.mode==='play'&&n<500;n++)drive(s,s.goal)
 assert.equal(s.mode,'win')
 if(i===2){
   s.next();assert.equal(s.mode,'transit');run(s,239)
   assert.equal(s.mode,'transit');run(s,1);assert.equal(s.mode,'ready')
   assert.equal(s.elapsed,0);assert.equal(s.home.name,'潜艇补给舱')
 }
 // 复活保留首领血量和阶段。重新挑战要清空残余伤害、弹幕和掉落。
 const trial=dive(i,true),g=trial.s
 assert.equal(g.mode,'ready');g.begin();run(g,125)
 assert.equal(g.boss.state,'fight')
 g.boss.hp-=12;g.air=.001;run(g,1);assert.equal(g.mode,'lost')
 g.revive();run(g,182);g.closeDemo();assert.equal(g.mode,'play');assert.equal(g.air,100)
 assert.equal(g.boss.hp,g.boss.max-12);assert.deepEqual(trial.tracks.at(-1),[true,'battle'])
 g.reset();assert(g.boss.active);assert.equal(g.boss.hp,g.boss.max)
 assert.equal(g.enemies.length+g.items.length+g.boss.bolts.length,0)
}
// 分阶段模拟不还击，只检查各阶段实际攻击类型及伤害，防止同一触发点重复结算伤害。
for(let phase=1;phase<=3;phase++){
 const {s}=dive(4,true),b=s.boss
 s.begin();run(s,112);b.phase=phase;b.spawn=100
 const moves=new Set()
 for(let j=0;j<60*16;j++){
   s.p.inv=1;s.air=100;run(s,1)
   if(b.skill)moves.add(b.skill)
 }
 assert.equal(moves.size,4)
 b.bolts=[{x:s.p.x,y:s.p.y,vx:0,vy:0,r:5}];s.p.inv=0;s.air=100
 run(s,1)
 assert.equal(Math.round(100-s.air),[0,8,11,14][phase])
}
console.log('PASS one-way stations, transit, boss gates, 60/20 transitions, summons, loot, revival, music, defeat, 12 attacks')
