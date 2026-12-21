'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {albums}=require('../minigame/collection')
const fresh=()=>({'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14})
function dive(st,i){
 const g=create({read:k=>st[k],write:(k,v)=>st[k]=v})
 g.reset(i);g.begin()
 return g
}
function at(g,p){
 // 本组只测收藏结算，进舱前使用战后场景。实战通关另由 balance 和 boss-check 验证。
 if(p===g.goal&&g.boss)g.boss.state='dead'
 g.p.x=p.x;g.p.y=p.y;g.tick(1/60)
}
assert.equal(new Set(albums.flat().map(k=>k.name)).size,12)
let gates=0
for(let i=0;i<5;i++){
 const state=fresh(),g=dive(state,i)
 if(i){
   const nets=g.walls.filter(w=>w.k==='net')
   assert.equal(nets.length,g.sea.cuts.length)
   for(const w of nets){
     assert.equal(w.axis.kind,'cut');gates++
     const u=w.axis.ux,v=w.axis.uy
     g.p.x=w.x-u*62;g.p.y=w.y-v*62
     g.move(u,v)
     for(let j=0;j<52;j++)g.tick(1/60)
     assert(!w.gone);assert(g.nearNet()===w)
     assert((w.x-g.p.x)*u+(w.y-g.p.y)*v>=19)
     g.dash();for(let j=0;j<15;j++)g.tick(1/60)
     assert(w.gone);assert((g.p.x-w.x)*u+(g.p.y-w.y)*v>0)
     g.move(0,0);g.p.boost=0
   }
   const legacy=dive({...fresh(),'harbor-v1-letters':1<<i},i)
   assert.equal(legacy.progress().found,1);assert(legacy.relics[0].gone)
   assert.equal(legacy.progress(i-1).found,0)
 }
 const r=dive(fresh(),i)
 at(r,r.relics[0]);at(r,r.relics[0]);assert.equal(r.progress().found,1)
 assert.equal(r.progress(i,false).found,0)
 r.air=0;r.tick(1/60);assert.equal(r.mode,'lost')
 r.revive();for(let j=0;j<185;j++)r.tick(1/60);r.closeDemo()
 assert.equal(r.progress().found,1);assert.equal(r.mode,'play')
 at(r,r.goal);assert.equal(r.progress().score,50+30/r.relics.length)
 const z=dive(state,i)
 at(z,z.relics[0]);z.reset();assert.equal(z.progress().found,0)
 z.begin();z.hits=2;z.elapsed=500;at(z,z.goal);assert.equal(z.progress().score,50)
 z.reset();z.begin();at(z,z.goal);assert.equal(z.progress().score,70)
 for(let j=0;j<z.relics.length;j++){
   const g=dive(state,i)
   at(g,g.relics[j]);g.hits=1;g.elapsed=500;at(g,g.goal)
   assert.equal(g.progress().added,1)
   assert.equal(g.progress().score,70+30*(j+1)/g.relics.length)
 }
 const done=dive(state,i)
 assert(done.relics.every(k=>k.gone));assert.equal(done.progress().score,100)
 assert.equal(done.progress().added,0)
 done.revives=1;done.hits=5;at(done,done.goal);assert.equal(done.progress().score,100)
}
assert.equal(gates,7)
console.log('PASS 7 shortcut gates, 12 relics, retry, reward, migration, score accumulation across saves')