'use strict'
// 离线从 3-1 连玩到 3-8，沿用原有 5 种操作习惯。失败即止，不重开、复活或领取选关补星。
// node tools/tea-voyage-check.cjs [每种习惯的种子数量]
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {seeded}=require('./balance.cjs')
const {play}=require('./rogue-play50.cjs')

function chapter(j,seed){
  const store={'harbor-v1-open':10,'harbor-v1-last':10}
  const s=create({read:k=>store[k],write:(k,v)=>{store[k]=v;return true},
    random:seeded(seed),rogueStart:{mode:'fresh',level:10,seed}})
  const rows=[],caps=[2,5,8,12,15,18,21,24]
  let level=0
  for(let i=0;i<8;i++){
    const stage='3-'+(i+1)
    if(i)s.next()
    assert.equal(s.level,10+i,stage)
    assert.equal(s.mode,i===3||i===5?'transit':'ready',stage)
    for(let t=0;t<60*10&&s.mode==='transit';t++)s.tick(1/60)
    assert.equal(s.mode,'ready',stage)
    assert.equal(s.rogue.seed,seed,stage)
    assert.equal(s.rogue.free,0,stage)
    assert.equal(s.rogue.level,level,stage)
    assert.equal(s.rogue.cap,caps[i],stage)
    const r=play(s,j,seed,i?'next':'fresh')
    const stars=r.events.filter(c=>c[0]==='star')
    assert.equal(r.level,level+stars.length,stage)
    assert(r.level<=caps[i])
    assert(['win','lost'].includes(s.mode),stage+' '+s.mode+' '+JSON.stringify(r.stuck))
    level=r.level
    const last=stars.at(-1)
    rows.push({stage,seed,profile:r.profile,won:r.outcome==='win',level,cap:r.cap,
      capAt:r.cap===level?last?.[2]:null,seconds:r.seconds,kills:r.kills,hits:r.hits,
      boss:r.firstBoss===null?null:Math.round((r.finishBoss??r.seconds)-r.firstBoss),
      combat:r.combat,stars:r.stars})
    if(s.mode==='lost')break
    if(i===3||i===7){
      assert.equal(r.boss,'dead')
      assert(r.finishBoss>r.firstBoss)
    }
    if(i===7)assert(s.dock.finaleAt>0&&s.resultDelay>s.dock.finaleAt)
    for(let t=0;t<60*40&&s.clock-s.screenStart<s.resultDelay+.5;t++)s.tick(1/60)
    assert(s.clock-s.screenStart>=s.resultDelay)
    assert.equal(s.unlocked,Math.min(17,11+i))
  }
  return rows
}

if(require.main===module){
  const count=Number(process.argv[2]||1),rows=[]
  assert(Number.isSafeInteger(count)&&count>0)
  for(let n=0;n<count;n++)for(let j=0;j<5;j++){
    const seed=100000+(23462+101*j+39019*n)%900000
    const run=chapter(j,seed)
    rows.push(...run)
    console.log(seed,run[0].profile,run.map(r=>r.level+(r.won?'':'败')).join(' → '),
      run.filter(r=>r.boss!==null).map(r=>r.stage+'首领 '+r.boss+'s').join(' '))
  }
  for(let i=0;i<8;i++){
    const stage='3-'+(i+1),all=rows.filter(r=>r.stage===stage),wins=all.filter(r=>r.won)
    const full=wins.filter(r=>r.level===r.cap),dist=full.map(r=>r.capAt)
    console.log(stage,'通过',wins.length+'/'+all.length,'过关达上限',full.length+'/'+wins.length,
      dist.length?'达上限时路程 '+Math.round(Math.min(...dist)*100)+'%–'+Math.round(Math.max(...dist)*100)+'%':'')
  }
  assert(rows.some(r=>r.stage==='3-8'&&r.won&&r.level===24),'本组模拟未达成 24 级通关')
}
module.exports={chapter}
