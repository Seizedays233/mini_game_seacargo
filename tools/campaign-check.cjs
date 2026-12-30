'use strict'
// node tools/campaign-check.cjs [profile ...]。每轮独立本地账号，从首关沿正常航线送到第三章末。
const assert=require('node:assert/strict')
const {profile,pilot,fit}=require('./voyage100.cjs')
const {play}=require('./rogue-play50.cjs')
const {seeded}=require('./balance.cjs')
const {steer}=require('./tea-100.cjs')
const dodge=require('./tea-dodge.cjs')
const create=require('../minigame/core')

// 沿提示完成操作教学，切换步枪后交回常规驾驶。
function tutorial(s){
  for(let f=0;f<60*45&&s.lesson!=='fight';f++){
    switch(s.lesson){
      case 'aim':case 'fire':case 'burst':case 'practice':
        s.move(0,0);s.aim(0,-1,43);break
      case 'reload':s.off();s.reloadGun();break
      case 'dash':s.move(0,0);s.dash();break
      case 'cache':{
        const {control,target}=s.getHint()
        if(control==='right'){s.move(0,0);s.aim(target.x-s.p.x,target.y-s.p.y,45)}
        else{s.off();s.move(0,-1)}
        break
      }
      case 'equip':s.choose(1);break
      default:s.move(0,-1)
    }
    s.tick(1/60)
  }
  assert.equal(s.lesson,'fight')
  assert.equal(s.weapon,1)
}

async function campaign(n){
  const disk={},rows=[]
  const env={lobby:true,random:seeded(41971+19087*n),read:k=>disk[k],write:(k,v)=>{disk[k]=v;return true},
    reward:{type:'mock',play:done=>done(true)}}
  Math.random=seeded(59813+n)
  const s=create(env)
  assert(await s.account.login())
  assert.equal(s.unlocked,0)
  assert(s.reset(0,false,false,'ready','fresh'))
  s.finishOpening()
  assert.equal(s.mode,'intro')
  s.optIn(n===0)
  if(n===0)tutorial(s)
  let bosses=0,speedFrames=0
  for(let l=0;l<18;l++){
    const ch=l<5?0:l<10?1:2,c=profile(n,ch)
    const prev=s.rogue.level
    if(l===5)fit(s,c)
    if(l)s.next()
    assert.equal(s.level,l)
    assert.deepEqual(s.guns,c.slots)
    if(l!==0&&l!==5&&l!==10)assert.equal(s.rogue.level,prev)
    const seed=s.rogue.seed
    for(let attempt=0;attempt<6;attempt++){
      for(let f=0;f<60*30&&s.mode==='transit';f++)s.tick(1/60)
      assert.notEqual(s.mode,'transit')
      assert.equal(s.rogue.seed,seed)
      const style=attempt?[4,1,0][(attempt-1)%3]:c.style
      const policy=pilot(s,n,c,attempt)
      policy.openChests=true
      const frame=policy.frame
      policy.frame=(...args)=>{
        if(s.mode==='play'&&s.buffs.speed>0)speedFrames++
        frame(...args)
      }
      if(ch===2){
        const cruise=policy.cruise
        policy.cruise=(step,d)=>steer(s,cruise(step,d),d,style)
        policy.fight=(step,d)=>dodge(s,step,d,style,c.primary)
      }
      const row=play(s,style,37513+712*n+97*l+131*attempt,attempt?'retry':l?'next':'fresh',policy)
      rows.push(row)
      if(row.downs.length)console.log('REVIVE',n,row.stage,JSON.stringify({downs:row.downs,lowAir:row.falls}))
      console.log(n,row.stage,seed,row.outcome,row.seconds,'s',row.air,'air',row.downs.length,'downs',row.level,'lv',row.longestStop,'stop')
      if(s.mode==='win')break
      assert.equal(s.mode,'lost',JSON.stringify(row.stuck))
      assert(attempt<5,'retry limit')
      if(s.canRetryBoss())s.retryBoss()
      else s.reset(l,false,false,'ready','retry')
    }
    assert(s.stamps[l]&1)
    assert.equal(s.unlocked,Math.min(17,l+1))
    if(s.boss){
      assert.equal(s.boss.state,'dead')
      bosses++
    }
    for(let f=0;f<60*70&&s.clock-s.screenStart<(s.resultDelay||0)+.8;f++)s.tick(1/60)
    await s.account.flush()
  }
  assert.equal(bosses,6)
  const loaded=create(env)
  assert(await loaded.account.login())
  assert.equal(loaded.unlocked,17)
  assert.deepEqual(loaded.stamps,s.stamps)
  assert.deepEqual(loaded.bests,s.bests)
  const sum=fn=>rows.reduce((a,r)=>a+fn(r),0)
  console.log('DONE',JSON.stringify({n,bosses,wins:sum(r=>Number(r.outcome==='win')),retries:rows.length-18,
    downs:sum(r=>r.downs.length),seconds:Math.round(sum(r=>r.seconds)),speedSeconds:Math.round(speedFrames/60),
    maxStop:Math.max(...rows.map(r=>r.longestStop)),
    guns:[...new Set(rows.flatMap(r=>r.slots.filter((id,i)=>r.shots[i]>0)))]}))
}
async function main(){
  const profiles=process.argv.slice(2).map(Number)
  for(const n of profiles.length?profiles:[0,11,7,13,19])await campaign(n)
}
main().catch(e=>{console.error(e);process.exitCode=1})
