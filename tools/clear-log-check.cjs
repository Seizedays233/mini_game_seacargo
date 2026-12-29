'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core'),{merge}=require('../minigame/archive')
const {makeRun,validRun,addRun}=require('../minigame/clear-record')
const {capture,restore}=require('../minigame/rescue-snapshot')
const shop=require('../minigame/workshop')
const {drive,seeded}=require('./balance.cjs')
let user='Alice',failed=false,drop=false,delay,quota=false,clock=1800000000000
const players=new Map(),device={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-intros':14}
async function cloud({action,user:id,data,runs}){
 if(failed)throw Error('offline')
 if(action!=='login'&&user!==id)return {ok:false,reason:'AUTH'}
 if(!players.has(user))players.set(user,{archive:merge(),runs:new Map()})
 const p=players.get(user)
 if(action==='sync')p.archive=merge(p.archive,data)
 if(action!=='clears')return {ok:true,user,data:p.archive,clearStats:p.stats}
 assert(runs.length<=6&&runs.every(validRun))
 for(const run of runs)if(!p.runs.has(run.id)){
   p.runs.set(run.id,run);p.stats=addRun(p.stats,run)
 }
 const result={ok:true,user,accepted:runs.map(r=>r.id),clearStats:p.stats}
 if(drop){drop=false;throw Error('lost response')}
 if(delay){const d=delay;delay=null;await d()}
 return result
}
const start=(extra={})=>create({read:k=>device[k],write:(k,v)=>{
 if(quota&&k.includes('clears-'))return false
 device[k]=v;return true
},now:()=>++clock,random:seeded(42),cloud,...extra})
function tick(g,n=1){for(let j=0;j<n;j++)g.tick(1/60)}
function win(g,time=28,hits=0){
 g.reset(0);if(g.mode==='intro')g.optIn(false)
 g.begin();g.elapsed=time-1/60;g.hits=hits
 Object.assign(g.p,g.goal);tick(g,100);assert.equal(g.mode,'win');assert(!g.account.logError)
}
async function test(){
 let g=start()
 for(let i=0;i<5;i++){
   g.reset(i)
   assert.equal(g.route.par,[45,54,126,120,140][i])
 }
 g.reset(0)
 for(let i=0;i<7200&&g.mode!=='win';i++)drive(g,g.goal)
 const initial=makeRun(g,g.runId,clock)
 assert(validRun(initial));assert.equal(g.account.clearStats().clears,1)
 for(const edit of [{score:101},{medals:0},{onTime:false},{noHit:!initial.noHit},{parMs:99},{picked:7},{towerMs:1},{fired:initial.fired+1}]){
   assert(!validRun({...initial,...edit}))
 }
 g.reset(0);g.begin();g.air=.001;g.p.y-=200;tick(g)
 assert.equal(g.mode,'lost');assert.equal(g.account.clearStats().clears,1)
 const snapshot=capture(g),fresh=start()
 assert(restore(fresh,snapshot));assert.equal(fresh.runId,g.runId)
 fresh.revive();tick(fresh,185);fresh.closeDemo()
 Object.assign(fresh.p,fresh.goal);tick(fresh)
 assert.equal(fresh.mode,'win')
 assert.equal(fresh.account.clearStats().stages[0].assistedClears,1)
 g=start()
 for(let i=0;i<49;i++)win(g,50+i,i%2)
 assert.equal(g.account.clearStats().clears,51)
 assert.equal(g.account.clearStats().stagesCleared,1)
 assert.equal(g.account.clearStats().collected,1)
 assert.equal(g.account.clearStats().stages[0].score,100)
 const last=JSON.parse(device['harbor-account-clears-guest-head']).rows.at(-1)
 assert.equal(last.newCount,0);assert.equal(last.collected,1);assert.equal(last.runScore,60)
 drop=true
 assert(await g.account.login());assert(!await g.account.flush())
 const alice=players.get('Alice')
 assert.equal(alice.runs.size,6)
 g=start();assert(await g.account.start())
 assert.equal(g.account.clearStats().clears,51,'登录时不能把云端已接收但未确认的 6 局重复相加')
 assert(await g.account.flush())
 assert.equal(alice.runs.size,51);assert.equal(alice.stats.clears,51)
 assert.deepEqual(g.account.clearStats(),alice.stats)
 // 新设备先收到登录资料，首轮后台同步仍在等待。此时首页的津贴必须与原设备一致。
 const empty={},calls=[]
 let release
 const gate=new Promise(resolve=>{release=resolve})
 const other=start({read:k=>empty[k],write:(k,v)=>{
   if(k==='harbor-account-confirmed-Alice')calls.push(v)
   empty[k]=v;return true
 },cloud:async event=>{
   if(event.action==='sync')await gate
   return cloud(event)
 }})
 const changed=other.account.onChange
 let funds
 other.account.onChange=kind=>{
   changed(kind)
   if(kind==='login')funds=shop.total(other)
 }
 assert(await other.account.login())
 assert.equal(funds,shop.total(g))
 assert.deepEqual(other.account.clearStats(),alice.stats)
 assert.equal(calls.length,1)
 release();assert(await other.account.flush())
 assert.equal(calls.length,1,'后台同步返回同一份统计时不应重复写入')
 assert.equal(alice.runs.size,51)
 // 请求在途追加一局，晚到的回执不能吃掉它。
 let resolve,waiting
 const prepared=new Promise(ok=>{waiting=ok})
 delay=()=>new Promise(ok=>{resolve=ok;waiting()})
 win(g);await prepared;win(g);resolve();assert(await g.account.flush())
 assert.equal(alice.runs.size,53)
 failed=true;win(g)
 assert(!await g.account.flush());assert.equal(g.account.clearStats().clears,54)
 g.account.logout();user='Bob';failed=false
 assert(await g.account.login());assert(await g.account.flush())
 assert.equal(players.get('Bob').runs.size,0)
 win(g);await g.account.flush();assert.equal(players.get('Bob').runs.size,1)
 g.account.logout();user='Alice'
 assert(await g.account.login());assert(await g.account.flush())
 assert.equal(alice.stats.clears,54)
 quota=true;win(g);assert(!await g.account.flush());assert.equal(g.account.state,'storage')
 quota=false;assert(await g.account.flush());assert.equal(alice.stats.clears,55)
 g.account.logout()
 g=start({cloud:undefined});await g.account.login();await g.account.flush()
 win(g);await g.account.flush();assert.equal(g.account.clearStats().clears,1)
 const tutorial=start()
 tutorial.reset(0,true);tutorial.skip();tutorial.begin();Object.assign(tutorial.p,tutorial.goal);tick(tutorial)
 assert.equal(tutorial.mode,'win');assert.equal(tutorial.account.clearStats().clears,51)
 console.log('PASS 逐局明细、收藏去重、累计与本次评分、旧局复活、分页、丢回执、在途追加、换号、断网与存储故障恢复')
}
test().catch(err=>{console.error(err);process.exitCode=1})
