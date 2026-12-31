'use strict'
// node tools/shore-life-check.cjs。保留水道、岸线、实体墙和真实弹道，移除沿途敌人和可破坏物。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {stageCount}=require('../minigame/chapters')
const {seeded}=require('./balance.cjs')
const life=require('../minigame/shore-life')

function fixture(level,seed=0){
  const save={'harbor-v1-open':17,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-skip':'yes',
    'harbor-v1-enemyTips':65535,'harbor-v1-intros':127,'harbor-v1-taught':11}
  const env={read:k=>save[k],write:(k,v)=>{save[k]=v;return true},random:seeded(1)}
  if(seed)env.rogueStart={level,seed,mode:'stage'}
  const s=create(env),a=s.fauna[0]
  assert(a&&s.level===level,'缺少场景互动 '+level+' '+seed)
  if(s.sea){
    const {edge:e,u}=s.sea.locate(a)
    Object.assign(s.p,{x:e.a.x+e.ux*u,y:e.a.y+e.uy*u})
  }else Object.assign(s.p,{x:195,y:a.y})
  Object.assign(s.dock,{open:1,aboard:false,diver:1,autoRadio:0})
  s.enemies=[];s.barrels=[];s.items=[];s.pumps=[]
  s.begin()
  return {s,a,p:s.p}
}
function tick(s,n){
  for(let j=0;j<n;j++){
    s.tick(1/60)
    if(s.mode==='rogue')s.rogueInput(0)
  }
}

const kinds=new Set()
for(const seed of [0,123456,109874,...Array.from({length:17},(_,i)=>111111+i*45103)]){
  for(let i=0;i<stageCount;i++){
    const {s,a,p}=fixture(i,seed)
    assert.deepEqual(life.setup(s),s.fauna,'布置不能依赖观察位置和战斗随机数')
    for(const v of s.fauna){
      kinds.add(v.kind)
      if(s.sea)assert(!s.sea.water(v.x,v.y,-26),'互动对象必须在水道外')
      if(s.sponges)assert(s.sponges.every(b=>Math.hypot(b.x-v.x,b.y-v.y)>=95))
    }
    s.aim(a.x-p.x,a.y-p.y,44);s.off()
    tick(s,96)
    assert(a.hitAt!=null,'中线射击没有打到 '+[i,seed,a.kind])
    assert.equal(s.fauna.filter(v=>v.hitAt!=null).length,1)
    assert.equal(s.kills,0)
    assert.equal(s.account.fragmentBits(),0)
  }
}
assert.equal(kinds.size,15)
console.log('PASS 三章十八关 × 20 组布置，15 种互动、实弹触发、不计击杀与碎片')

for(const i of [0,2,3,5,6,7,10,11,13,16]){
  const {s,a,p}=fixture(i)
  const d=Math.hypot(a.x-p.x,a.y-p.y)
  p.x=a.x-67*(a.x-p.x)/d-35*a.ux
  p.y=a.y-67*(a.y-p.y)/d-35*a.uy
  s.move(a.ux,a.uy);tick(s,7)
  assert.equal(a.hitAt,undefined,'普通游动不能惊动住客')
  s.dash();tick(s,8)
  assert(p.dash>0)
  assert.equal(a.hitAt!=null,!['stack','pot'].includes(a.kind),'贴岸冲刺 '+a.kind)
  assert.equal(s.secret?.hitAt,undefined)
}
{
  const {s,a,p}=fixture(7,852040)
  const b=s.fauna[1]
  assert(a.kind==='lantern'&&b.kind==='lantern')
  s.aim(a.x-p.x,a.y-p.y,44);s.off();tick(s,72)
  assert(b.replyAt>a.hitAt&&b.hitAt==null,'点灯鱼只回应灯光，不传播命中')
}
console.log('PASS 贴岸冲刺、轻重物件区别、点灯鱼应答和特殊虾独立触发')
