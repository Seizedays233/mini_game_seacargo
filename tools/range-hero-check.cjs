'use strict'
// node tools/range-hero-check.cjs。运行试验场打包后的模型，不启动服务，不读写本机草稿。
const assert=require('node:assert/strict')
const html=require('./range.cjs').page()
const start=html.indexOf('const originals='),end=html.indexOf('const diskState=',start)
assert(start>=0&&end>start)
const {base,blank,flat,heroDefs,validStore,readStore,report}=new Function('localStorage',
 html.slice(start,end)+'\nreturn {base,blank,flat,heroDefs,validStore,readStore,report}')({
   getItem:()=>JSON.stringify(store)
 })
const store={draft:blank(),saves:[{name:'旧方案',model:blank()}]}
const draft=store.draft
const guns=draft.plans.map(flat)
const engine=base.use('engine')(),s=engine.s
const steps=n=>{for(let i=0;i<n;i++)engine.step()}
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' ≠ '+b)
const defaults=Object.fromEntries(heroDefs.map(f=>[f.sub,f.value]))
assert.deepEqual(engine.hero(),{...defaults,max:defaults.hp})
assert.equal(defaults.speed,base.use('impact').swimSpeed(s.level))
assert.equal(defaults.dashSpeed,base.use('core').dashRules.speed)
assert.equal(defaults.cooldown,base.use('core').dashRules.cooldown)
assert.deepEqual(readStore(),store)
assert.deepEqual(report(draft).changes,[])
const params=draft.params={'hero.speed':155,'hero.hp':250,'hero.dashSpeed':650,'hero.cooldown':1.5,'hero.armor':35}
assert.deepEqual(readStore(),store)
const diff=report(draft).changes
assert.equal(diff.length,5)
for(const field of heroDefs){
 const row=diff.find(v=>v.key===field.key)
 assert.equal(row.weapon,'主角')
 assert.equal(row.from,field.value)
 assert.equal(row.to,params[field.key])
 const good=params[field.key]
 for(const bad of [null,true,String(good),Infinity,NaN,field.min-field.step,field.max+field.step,good+field.step/2]){
   params[field.key]=bad
   assert(!validStore(store))
 }
 params[field.key]=good
}
store.saves[0].model.params['hero.unknown']=1
assert.equal(readStore(),null)
console.log('PASS 旧方案读取、主角参数校验、保存回读和差异报告')

engine.equip(4,guns,params)
assert.deepEqual(engine.hero(),{hp:250,max:250,speed:155,dashSpeed:650,cooldown:1.5,armor:35})
const from=s.p.x
engine.move(1,0);steps(60);engine.move(0,0)
near(s.p.x-from,155)
assert.equal(engine.hurt(10),6.5)
const x=s.p.x
engine.dash();steps(15)
near(s.p.x-x,650*s.dashRules.duration)
near(s.p.boost,1.25)
assert.equal(engine.hero().hp,243.5)
engine.add(-1,s.p.x+90,s.p.y)
engine.aim(1,0,true);steps(1)
const before=[s.p.x,s.p.y,s.weapon,s.ammo[4],s.shooting,engine.metrics()]
assert(before[5].damage>0)
engine.setHero({...params,'hero.hp':100,'hero.cooldown':1,'hero.speed':80})
assert.equal(engine.hero().hp,97.4)
near(s.p.boost,1-16/60)
assert.deepEqual([s.p.x,s.p.y,s.weapon,s.ammo[4],s.shooting,engine.metrics()],before)
assert.equal(engine.hurt(1000),97.4)
steps(120)
assert.equal(s.mode,'play')
assert.equal(engine.hero().hp,0)
assert(s.fired>1)
engine.stop();engine.dash();steps(18)
assert.equal(engine.hero().hp,0)
engine.heal()
assert.equal(engine.hero().hp,100)
engine.hurt();engine.reset()
assert.equal(engine.hero().hp,100)
assert.equal(engine.hero().speed,80)
engine.equip(4,guns)
assert.deepEqual(engine.hero(),{...defaults,max:defaults.hp})
console.log('PASS 实际游速、冲刺位移和冷却、生命折算、持续射击、零血恢复和重测')
