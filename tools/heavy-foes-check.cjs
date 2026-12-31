'use strict'
// node tools/heavy-foes-check.cjs。实际地图和固定帧主循环，不读取账号或创作台草稿。
const assert=require('node:assert/strict')
const {project}=require('./studio/project.cjs')
const game=project(),snap=game.use('./rescue-snapshot'),heavy=game.use('./heavy-foes')
const noop=()=>{}
const {createEnemyFile,entries,thresholds}=game.use('./enemy-file')
function play(level,seed,move){
 const s=game.spawn(level,seed),e=s.enemies.find(e=>e.type>=10),truck=level===10
 assert(e&&e.type===(truck?10:11)&&e.gun==null&&e.elite)
 const dist=s.sea.locate(e).d
 Object.assign(s.p,s.sea.at(dist-155))
 s.enemies=[e]
 s.guide=false;s.lesson='';s.catchup=false;s.protected=false
 s.begin()
 if(s.rogue?.free){s.tick(0);s.rogueInput(-2)}
 const stages=[],seen=new Set()
 let a
 for(let i=0;i<160;i++){
   if(i===8){
     a=e.angle
     if(move)s.move(-Math.sin(a),Math.cos(a))
   }
   if(move==='stop'&&i===55)s.move(0,0)
   if(move==='turn'&&i===60)s.move(Math.cos(a),Math.sin(a))
   if(i===95)s.move(0,0)
   s.tick(1/60)
   if(i<50)assert.equal(s.hits,0)
   if(i<39)assert.equal(s.darts.length,0)
   for(const b of s.darts){assert(truck?b.cargo:b.cinder);seen.add(b)}
   if(!stages.includes(e.state)){
     stages.push(e.state)
     assert.equal(heavy.impact(e,10,{k:0}),!truck&&['rest','vent'].includes(e.state)?15:10)
     if(!seed){
       s.mode='lost'
       const data=snap.capture(s)
       assert(snap.valid(s,data),e.state+' 的救援快照无效')
       if(s.darts.length){
         data.run.darts[0].index=4
         assert(!snap.valid(s,data),'不接受越界弹序')
       }
       s.mode='play'
     }
   }
 }
 assert.deepEqual(stages,truck?['wind','rush','unload','reverse','rest']:['wind','kiln','vent','rest'])
 assert.deepEqual([...seen].map(b=>b.index),[0,1,2])
 if(truck)assert.equal(new Set([...seen].map(b=>b.a)).size,3)
 if(!truck&&move)assert.equal(new Set([...seen].map(b=>b.x+','+b.y)).size,3)
 assert.equal(s.hits,move==='turn'?0:1)
 assert.equal(s.darts.length,0)
}
for(const level of [10,15]){
 play(level,null,false)
 play(level,123462,false)
 play(level,123462,'stop')
 play(level,123462,'turn')
 const e=game.spawn(level,null).enemies.find(e=>e.type>=10)
 assert.equal(e.r,level===10?50:52)
 const shot={eliteHits:{}}
 const armor=heavy.impact(e,2000,shot)+heavy.impact(e,1000,shot)
 assert(armor<e.max*.35)
 e.state=level===10?'unload':'vent'
 assert(heavy.impact(e,2000,{eliteHits:{}})>armor)
}
const labels=[],ids=[],s={units:game.units,clock:0,mode:'play',p:{},dock:{},elapsed:10,enemyCounts:thresholds.slice(),
 account:{load:()=>0,save:(k,v)=>ids.push(v)}}
const gradient=()=>({addColorStop:noop})
const file=createEnemyFile(new Proxy({},{get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?gradient:noop}),s,{enemy:noop},{
 box:noop,ring:noop,line:noop,gradient:noop,label:text=>labels.push(text),measure:x=>x.length*12,register:id=>ids.push(id)
})
file.catalog.act('enemyMore');file.catalog.act('enemyMore')
file.list(0)
assert.deepEqual(ids,['enemyOpen8','enemyOpen9','enemyOpen10','enemyOpen11'])
for(const type of [10,11]){
 file.beginFrame();file.observe({type,r:game.units[type][2],hp:145},165,240,0,450)
 for(let k=0;k<5;k++){s.clock+=.1;file.firstSight(0)}
 assert(labels.includes('初遇'))
 for(const line of entries[type].tip)assert(labels.includes(line))
 file.detail(0,type,0,noop);file.detail(0,type,1,noop)
 for(const line of entries[type].story)assert(labels.includes(line))
 for(const [,v] of entries[type].facts)assert(labels.includes(v))
 for(let k=0;k<55;k++){s.clock+=.1;file.firstSight(0)}
}
assert(ids.includes(1<<10)&&ids.includes(3<<10))
console.log('PASS 重载车鲎三箱卸货和倒退、背炉石斑三炉投炭和卸压、侧游避让、快照、初遇和图鉴')
