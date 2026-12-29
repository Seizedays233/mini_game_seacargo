'use strict'
// 新旧结算、每关累计津贴和旧改装保值，全部使用内存存档。
const assert=require('node:assert/strict')
const {albums,progress}=require('../minigame/collection')
const {validRun,addRun,currentStats}=require('../minigame/clear-record')
const shop=require('../minigame/workshop')
const {startDive}=require('./balance.cjs')
const create=require('../minigame/core')
const disk=()=>({'harbor-v1-guide':'off','harbor-v1-open':17,'harbor-v1-intros':127})
const load=store=>create({read:k=>store[k],write:(k,v)=>{store[k]=v}})
function visit(s,obj){
 Object.assign(s.p,{x:obj.x,y:obj.y})
 s.tick(1/60)
}
function deliver(s,time,hits=1){
 s.elapsed=time-1/60;s.hits=hits
 if(s.boss)s.boss.state='dead'
 visit(s,s.goal)
 assert.equal(s.mode,'win')
}
for(const [i,row] of albums.entries()){
 const s={stamps:albums.map(()=>0),album:albums.map(()=>0)}
 for(let n=0;n<=row.length;n++){
   s.album[i]=(1<<n)-1
   for(const stamps of [0,1,3,5,7]){
     s.stamps[i]=stamps
     const q=progress(s,i),part=Math.round(n*40/row.length)
     assert.equal(q.collectionScore,part)
     assert.equal(q.score,(stamps?50:0)+part+(stamps&4?10:0))
     assert.equal(shop.total(s,[{clears:600}]),stamps?2*q.score:0)
   }
 }
}
{
 const s=load(disk()),level=3
 for(const [n,time,hits,score,gain] of [[-1,160,1,50,100],[-1,101,1,50,0],[1,99,1,63,26],[0,141,1,77,28],[2,122,0,100,46],[-1,100,0,100,0]]){
   s.reset(level);startDive(s)
   if(n>=0)visit(s,s.relics[n])
   deliver(s,time,hits)
   assert.equal(s.progress().score,score)
   assert.equal(s.earned,gain)
   assert.equal(shop.total(s),score*2)
 }
 assert.equal(Math.round(s.bests[level]),99)
 assert.equal(s.stamps[level],7)
 assert.equal(shop.stats(s)[level].score,100)
}
{
 // 先送达，再回去拿蟹不让的信。游近时入柜，送达页仍显示本次新赚的 20。
 const data={...disk(),'harbor-v1-stamps2':1},s=load(data)
 s.reset(2);startDive(s);s.account.defeated(2,16)
 s.boss.state='dead';s.boss.mailDrop={x:s.p.x,y:s.p.y}
 s.tick(1/60);assert.equal(shop.total(s),120)
 deliver(s,190);assert.equal(s.earned,20)
 const next=load(data)
 next.reset(2);startDive(next);deliver(next,191)
 assert.equal(next.earned,0)
}
{
 const data=disk(),s=load(data)
 s.reset(0);startDive(s);deliver(s,39)
 const row=JSON.parse(data['harbor-account-clears-guest-head']).rows[0]
 assert.equal(row.v,5);assert.equal(row.score,50);assert(validRun(row))
 assert(!validRun({...row,score:60}))
 const old={...row,v:4,rules:'photo-v4',score:60,runScore:60}
 assert(validRun(old));assert(!validRun({...old,score:50}))
 assert.equal(addRun(null,old).stages[0].score,50)
 const prior={stages:[{score:60,stamps:3,album:0,bestMs:39000}]}
 assert.equal(currentStats(prior).stages[0].score,50)
 assert.equal(prior.stages[0].score,60)
}
{
 const data={...disk(),'harbor-v1-stamps0':1,'harbor-v1-workshop':JSON.stringify({at:110,levels:[5]})}
 const s=load(data)
 assert.equal(shop.total(s),150)
 assert.equal(shop.loadout(s,false).damage,1.15)
 assert.equal(shop.change(s,'down',0),'')
 const next=load(data)
 assert.equal(shop.total(next)-shop.cost(shop.read(next).levels),40)
 assert.equal(shop.change(next,'up',0),'')
 next.reset(0);startDive(next);deliver(next,51,0)
 assert.equal(next.earned,20)
 assert.equal(shop.total(load(data)),170)
}
console.log('PASS 18 关完成度、三等分四舍五入、复玩补差、永久收藏、历史记录和已购升级退款')
