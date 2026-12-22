'use strict'
// 真实关卡、账号、复活流程和云函数逻辑。时钟、微信回调、缓存、数据库均在本进程内模拟。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const config=require('../minigame/product')
const {merge}=require('../minigame/archive')
const harbor=require('../cloudfunctions/harbor/service')
const hour=3600000
function device(){
 const store={'harbor-v1-guide':'off','harbor-v1-open':4}
 const d={store,now:1811111111555}
 d.env={read:k=>store[k],write:(k,v)=>{store[k]=v;return true},now:()=>d.now,random:()=>.23}
 d.boot=()=>create(d.env)
 return d
}
function run(s,n=1){for(let i=0;i<n;i++)s.tick(1/60)}
function lose(s){
 if(s.mode==='ready')s.begin()
 assert.equal(s.mode,'play')
 if(!s.level)s.p.y=s.startY-260
 s.air=.001;run(s)
 assert.equal(s.mode,'lost');assert.equal(s.air,0)
}
function lost(s,n=0){
 assert.equal(s.mode,'lost');assert.equal(s.revives,n)
 assert.equal(s.air,0);assert(!s.adBusy);assert(!s.rescue.busy())
}
function alive(s,n=1){
 assert.equal(s.mode,'play');assert.equal(s.revives,n)
 assert.equal(s.air,100);assert(s.p.inv>0);assert(!s.adBusy)
 assert.equal(s.rescue.phase,'');assert(!s.rescue.eligible())
}
async function demo(){
 const d=device(),s=d.boot()
 assert(s.rescue.demo);assert(!s.rescue.eligible())
 lose(s);assert(s.rescue.eligible())
 await s.rescue.begin();assert.equal(s.rescue.phase,'card')
 s.rescue.back();await s.rescue.tapCard();lost(s);assert(s.rescue.eligible())
 await s.rescue.begin();assert(await s.rescue.tapCard());alive(s)
 await s.rescue.tapCard();alive(s)
 lose(s);assert(!s.rescue.eligible())
 await s.rescue.begin();assert.equal(s.rescue.phase,'')
 s.revive();run(s,60);s.closeDemo();lost(s,1)
 s.revive();run(s,185);s.closeDemo();alive(s,2)
 lose(s);s.revive();lost(s,2)
 d.now+=4*hour-1
 const next=d.boot();lose(next);assert(!next.rescue.eligible())
 d.now++;assert(next.rescue.eligible());assert(!s.rescue.eligible())
 await next.rescue.begin();assert(await next.rescue.tapCard());alive(next)
 s.reset(0);lose(s);assert.equal(s.revives,0)
 console.log('PASS demo card, cancel, ad completion, two revives per run, restart and exact four-hour boundary')
}
async function video(){
 const d=device(),callbacks=[]
 d.env.reward={type:'video',play:done=>callbacks.push(done)}
 const s=d.boot()
 s.revive();assert.equal(callbacks.length,0)
 lose(s);s.revive();s.revive();assert.equal(callbacks.length,1)
 assert(s.adBusy);assert(!s.rescue.eligible());await s.rescue.begin();assert.equal(s.rescue.phase,'')
 callbacks[0](false,false);lost(s);assert(s.rescue.eligible())
 s.revive();callbacks[1](false,true);lost(s)
 d.env.reward.play=()=>{throw Error('offline')}
 s.revive();lost(s)
 d.env.reward.play=done=>callbacks.push(done)
 s.revive();callbacks[2](true,false);callbacks[2](true,false);alive(s)
 lose(s);assert(s.rescue.eligible())
 await s.rescue.begin();assert(await s.rescue.tapCard());alive(s,2)
 lose(s);s.revive();lost(s,2);assert.equal(callbacks.length,3)
 d.env.reward={type:'none'}
 const next=d.boot();lose(next);next.revive();lost(next)
 console.log('PASS video unavailable, interrupted, failed, completed, duplicate taps and shared revive cap')
}
function wechat(){
 const d=device(),records=new Map()
 Object.assign(d,{identity:'diver',proof:'group',cards:[],requests:[],lookups:0})
 // 战败时会同步档案，签发票据也会写同一条记录。用串行事务避免模拟库丢写。
 const tx={collection:()=>({doc:key=>({
   get:()=>({data:records.get(key)}),set:({data})=>records.set(key,data)
 })})}
 let commit=Promise.resolve()
 const api={
   getWXContext:()=>({APPID:'test-app',OPENID:d.identity}),
   database:()=>({runTransaction(fn){commit=commit.then(()=>fn(tx));return commit}}),
   getOpenData:({list:[id]})=>({list:[{cloudID:id,data:{openGId:id==='group'?'group-1':'',
     watermark:{appid:'test-app',timestamp:Math.floor(d.now/1000)}}}]})
 }
 const server=harbor(api,merge,{clock:d.env.now,groupRevival:true})
 d.env.cloud=async event=>{
   d.requests.push(event.action)
   const reply=await server(event)
   if(d.response)return d.response(event,reply)
   return reply
 }
 d.env.wx={
   shareAppMessage:options=>d.cards.push(options),
   getGroupEnterInfo:({success,fail})=>{
     d.lookups++
     if(!d.proof)return fail()
     success({cloudID:d.proof})
   }
 }
 d.join=async (cold=false)=>{
   const s=d.boot()
   assert(await (cold?s.account.start():s.account.login()))
   assert(await s.account.flush())
   return s
 }
 d.issue=async s=>{
   const before=d.cards.length
   assert(s.rescue.eligible());await s.rescue.begin()
   assert.equal(s.rescue.phase,'waiting');assert.equal(d.cards.length,before+1)
   const rescue=new URLSearchParams(d.cards[before].query).get('rescue')
   assert(rescue)
   return {scene:1044,query:{rescue}}
 }
 return d
}
async function group(){
 const d=wechat()
 config.groupRevival=false
 const disabled=await d.join()
 lose(disabled);assert(!disabled.rescue.enabled);assert(!disabled.rescue.eligible())
 config.groupRevival=true
 const guest=d.boot();lose(guest);assert(!guest.rescue.eligible())
 const s=await d.join();lose(s)
 const cancelled=await d.issue(s)
 d.cards[0].fail();assert(!await s.rescue.enter(cancelled));lost(s)
 const card=await d.issue(s)
 for(const options of [{},{scene:1044},{...card,scene:1007},{...card,scene:1001},cancelled]){
   assert(!await s.rescue.enter(options));lost(s)
 }
 assert.equal(d.lookups,0)
 s.rescue.back();assert(!await s.rescue.enter(card));lost(s)
 for(const proof of ['', 'private']){
   d.proof=proof
   assert(!await s.rescue.enter(await d.issue(s)));lost(s);assert(s.rescue.eligible())
 }
 d.proof='group'
 const stale=await d.issue(s);d.now+=15*60000
 assert(!await s.rescue.enter(stale));lost(s)
 const valid=await d.issue(s)
 const results=await Promise.all([s.rescue.enter(valid),s.rescue.enter(valid)])
 assert.equal(results.filter(Boolean).length,1);alive(s)
 assert(!await s.rescue.enter(valid));alive(s)
 lose(s);assert(!s.rescue.eligible())
 d.now+=4*hour-1
 const other=await d.join(true);lose(other);await other.account.flush();assert(!other.rescue.eligible())
 d.now++;assert(await other.account.flush(true));assert(other.rescue.eligible())
 console.log('PASS group gate, guest, wrong scene or card, cancel, invalid proof, expiry, duplicate return and server cooldown')
}
async function coldStart(){
 const d=wechat(),s=await d.join()
 s.reset(2);s.begin()
 const b=s.boss
 Object.assign(s.p,{x:b.cx,y:b.cy-b.dir*150})
 run(s,149);assert(b.active);assert.equal(b.state,'fight')
 s.ammo[1]=51;b.hp-=270
 lose(s);s.revive();run(s,185);s.closeDemo();alive(s)
 lose(s);await s.account.flush()
 const card=await d.issue(s)
 const next=await d.join(true)
 assert(!await next.rescue.enter(card));assert(!await next.rescue.enter({...card,scene:1007},true))
 assert.equal(next.mode,'ready');assert.equal(d.lookups,0)
 assert(await next.rescue.enter(card,true));alive(next,2)
 assert.equal(next.level,2);assert.equal(next.elapsed,s.elapsed)
 assert.equal(next.p.x,s.p.x);assert.equal(next.p.y,s.p.y);assert.deepEqual(next.ammo,s.ammo)
 assert(next.boss.active);assert.equal(next.boss.time,b.time);assert.equal(next.boss.hp,b.hp)
 assert(!await next.rescue.enter(card));alive(next,2)
 run(next,2);assert(next.boss.time>b.time)
 const again=await d.join(true)
 assert(!await again.rescue.enter(card,true));assert.equal(again.mode,'ready')
 assert.equal(d.requests.filter(action=>action==='redeem').length,1)
 console.log('PASS cold group return restores crab fight, ammo, clock and prior video revive exactly once')
}
async function invalid(){
 const d=wechat(),s=await d.join();lose(s)
 const card=await d.issue(s)
 const key='harbor-account-rescue',raw=d.store[key]
 d.identity='visitor'
 const stranger=d.boot();assert(!await stranger.account.start())
 assert(!await stranger.rescue.enter(card,true));assert.equal(stranger.mode,'ready')
 d.identity='diver'
 const g=await d.join()
 for(const value of ['bad JSON',JSON.stringify({...JSON.parse(raw),snapshot:null})]){
   d.store[key]=value
   assert(!await g.rescue.enter(card,true));assert.equal(g.mode,'ready')
 }
 assert.equal(d.lookups,0);assert(!d.requests.includes('redeem'))
 console.log('PASS switched user and corrupt storage rejected before redemption')
}
// 只推进发起请求时安装的单个超时器，避免真实等待网络超时。
function expire(work){
 const schedule=global.setTimeout
 let fire
 try{
   global.setTimeout=callback=>{fire=callback}
   const pending=work()
   assert.equal(typeof fire,'function')
   fire()
   return pending
 }finally{global.setTimeout=schedule}
}
async function interruptions(){
 const d=wechat(),s=await d.join();lose(s)
 const request=d.env.cloud
 let later
 d.env.cloud=()=>new Promise(resolve=>{later=resolve})
 await expire(()=>s.rescue.begin());lost(s);assert(s.rescue.eligible())
 later({ok:true,user:s.account.user,ticket:'expired'})
 await Promise.resolve();assert.equal(d.cards.length,0)
 d.env.cloud=request
 const card=await d.issue(s)
 d.env.wx.getGroupEnterInfo=({success})=>{later=success}
 assert(!await expire(()=>s.rescue.enter(card)));lost(s)
 later({cloudID:'group'});await Promise.resolve();assert(!d.requests.includes('redeem'))
 const another=await d.issue(s)
 const pending=s.rescue.enter(another)
 s.reset();later({cloudID:'group'})
 assert(!await pending);assert(!d.requests.includes('redeem'))
 assert.equal(s.mode,'ready');assert.equal(s.revives,0)
 const full=wechat(),write=full.env.write
 full.env.write=(k,v)=>k==='harbor-account-rescue'&&v?false:write(k,v)
 const blocked=await full.join();lose(blocked)
 await blocked.rescue.begin();lost(blocked)
 assert.equal(full.cards.length,0)
 console.log('PASS delayed ticket, timed-out group lookup, retry reset, late callback and full storage')
}
async function mismatched(){
 for(const action of ['ticket','redeem']){
   const d=wechat(),s=await d.join();lose(s)
   d.response=(event,reply)=>event.action===action?{...reply,user:'different'}:reply
   if(action==='ticket'){
     await s.rescue.begin()
     assert.equal(d.cards.length,0)
   }else assert(!await s.rescue.enter(await d.issue(s)))
   assert.equal(s.account.user,'');assert(!s.rescue.busy())
   assert.equal(s.mode,'ready');assert.equal(s.revives,0)
 }
 console.log('PASS mismatched user in ticket or redemption response closes stale session')
}
async function check(){
 const before={...config}
 try{
   config.cloudEnv=''
   await demo();await video();await group();await coldStart();await invalid()
   await interruptions();await mismatched()
 }finally{Object.assign(config,before)}
}
check().catch(error=>{console.error(error);process.exitCode=1})
