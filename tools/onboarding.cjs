'use strict'
const assert=require('node:assert/strict'),create=require('../minigame/core')
function harness(st={}){
  const g=create({read:k=>st[k],write:(k,v)=>st[k]=v})
  const run=n=>{while(n-->0)g.tick(1/60)}
  const pick=k=>{const item=g.items.find(a=>a.kind==='gun'&&a.gun===k&&!a.gone);g.begin();g.p.x=item.x;g.p.y=item.y;run(1)}
  return {g,run,pick}
}
const d={}
let {g,run,pick}=harness(d)
assert.equal(g.mode,'intro')
g.move(0,-1);g.dash();g.aim(0,-1,45);run(240)
assert.equal(g.elapsed,0);assert.equal(g.ammo[0],12);assert.equal(g.air,100)
g.optIn(false);assert.equal(g.mode,'ready');assert.equal(g.getHint(),null)
g.reset();assert.equal(g.mode,'ready');assert(!g.lesson)
pick(1);assert.equal(g.mode,'weapon');const t=g.elapsed,air=g.air
g.move(1,1);g.aim(1,1,40);run(3600);assert.equal(g.elapsed,t);assert.equal(g.air,air)
g.understood();assert.equal(g.mode,'play')
g.reset();pick(1);assert.equal(g.mode,'play')
d['harbor-v1-open']=4
for(const k of [2,3]){
 const z=harness(d)
 z.g.reset(1);z.pick(k);assert.equal(z.g.mode,'weapon')
 z.g.understood();z.g.reset();z.pick(k);assert.equal(z.g.mode,'play')
}
const r=harness(d)
assert.equal(r.g.intros,14);assert.equal(r.g.mode,'ready')
assert(!r.g.lesson)
const q={},a=harness(q)
a.g.optIn(true);assert.equal(a.g.getHint().step,1)
a.g.move(0,-1);a.run(185);assert.equal(a.g.lesson,'aim')
const b=harness(q)
assert.equal(b.g.mode,'ready');assert(!b.g.getHint())
b.g.move(0,-1);b.run(185);assert.equal(b.g.lesson,'fire')
b.g.pause();b.g.skip();b.g.resume();assert(!b.g.lesson);b.g.training();assert.equal(b.g.lesson,'move')
assert.equal(harness(q).g.getHint(),null)
for(let i=0;i<5;i++){
  const s=r.g;s.reset(i)
  s.begin();s.air=30;r.run(1);assert.equal(s.air,100)
  const a=s.home
  if(i===3){
    r.run(165);assert(!s.dock.aboard);assert(s.p.x<a.x-80)
    s.move(-a.ux,-a.uy);r.run(54)
  }
  s.move(-a.uy,a.ux);r.run(120);assert(Math.hypot(s.p.x-a.x,s.p.y-a.y)<65)
  assert.equal(s.tanks,0);assert.deepEqual(s.ammo,[12,0,0,0])
  if(s.boss)s.boss.state='dead' // 已开闸，从最后 14.1 米测试入舱
  s.p.x=s.goal.x+141*s.goal.ux;s.p.y=s.goal.y+141*s.goal.uy
  s.air=22;s.move(-s.goal.ux,-s.goal.uy);r.run(20)
  assert.equal(s.mode,'play');assert(s.air<22);r.run(23);assert.equal(s.mode,'win');assert.equal(s.air,100)
  r.run(80);assert.equal(s.p.x,s.goal.x);assert.equal(s.p.y,s.goal.y)
}
console.log('PASS first-run opt-in/out, no repeated steps, one intro per gun, cabin walls and 5 entry saves')
const z=harness({'harbor-v1-guide':'on','harbor-v1-intros':14}),u=z.g
u.move(0,-1);z.run(170);assert.equal(u.lesson,'aim');u.move(0,0)
u.aim(1,0,40);z.run(180);u.off();assert.equal(u.ammo[0],2)
z.run(20);u.aim(0,-1,40);z.run(20);u.off();z.run(91)
assert.equal(u.ammo[0],12);assert.equal(u.lesson,'practice')
u.aim(0,-1,40);u.off();assert.equal(u.lesson,'reload')
assert(u.reloadGun());assert(!u.reloadGun());assert.equal(u.lesson,'loading')
u.pause();z.run(200);assert.equal(u.reload,1.2)
u.resume();z.run(72);assert.equal(u.lesson,'drop');assert.equal(u.ammo[0],12)
console.log('PASS last-round kill, automatic reload, extra practice shot, manual reload and pause')
// 第一台风扇前拦下正常投递，读完后可直接射击。看过旧的水流短提示也能看到新版图解。
{
 const save={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-hints':4,'harbor-v1-stamps2':1}
 const game=harness(save),s=game.g
 function approach(g,challenge=false){
   assert(g.reset(2,false,challenge));g.begin()
   const d=g.sea.data.pumps[0]
   Object.assign(g.p,g.sea.at(d-320));assert(!g.introduceFan())
   Object.assign(g.p,g.sea.at(d-270))
 }
 const skipped=harness({...save,'harbor-v1-skip':'yes'}).g
 approach(skipped);assert(!skipped.introduceFan())
 approach(s,true);assert(!s.introduceFan());assert.equal(s.hints,4)
 approach(s);s.move(0,-1);assert(!s.introduceFan(()=>false),'短屏中阀门未露出前不触发')
 assert(s.introduceFan(()=>true));assert.equal(s.mode,'fan')
 const m=s.pumps[0],snapshot=()=>[s.p.x,s.p.y,s.elapsed,s.air,s.ammo[0],s.fired,s.dashes,m.phase,m.rest]
 const frozen=snapshot()
 s.move(1,0);s.aim(0,-1,40);s.dash();game.run(300);assert.deepEqual(snapshot(),frozen)
 s.understood();assert.equal(s.mode,'play');assert(!s.introduceFan());assert.equal(s.my,0)
 s.aim(0,-1,40)
 for(let n=0;n<90&&!m.rest;n++)game.run(1)
 s.off();assert.equal(m.rest,6);assert.equal(s.fanStop,m.rest)
 const stopped=m.phase
 game.run(359);assert.equal(m.phase,stopped)
 game.run(2);assert.equal(m.rest,0);assert(m.phase>stopped)
 const after=harness(save).g
 approach(after);assert(!after.introduceFan())
 after.reset(4);after.begin();Object.assign(after.p,after.sea.at(after.sea.data.pumps[0]-150));assert(!after.introduceFan())
 console.log('PASS 风扇首次教学、跳过与挑战隔离、停表、打中停转 6 秒及跨关与重登不重复')
}
