'use strict'
// 离线模拟微信身份、开放数据与数据库事务，不接触正式账号。
const assert=require('node:assert/strict')
const {merge,crabMailBit}=require('../minigame/archive')
const createHarbor=require('../cloudfunctions/harbor/service')
const fs=require('node:fs'),path=require('node:path')
const copy=x=>JSON.parse(JSON.stringify(x))
const position={left:[.1,.7],right:[.9,.7],dash:[.5,.7],reload:[.8,.2],gun0:[.1,.2],gun1:[.25,.2],gun2:[.4,.2],gun3:[.55,.2]}
const first=merge(),second=merge()
for(const [i,items] of require('../minigame/collection').albums.entries()){
 const all=(1<<items.length)-1,input=merge()
 input.stages[i].album=all
 if([7,9,13,17].includes(i)){
   const trophy=items.at(-1)
   assert.equal(merge(input).stages[i].album,all&~trophy.bit,'未击败首领不能直接解锁掉落物')
   const other=merge()
   other.stages[i].counts={tablet:1}
   assert.equal(merge(other,input).stages[i].album,all&~trophy.bit,'不能用另一份档案补齐击败')
   input.stages[i].counts={guest:1}
   assert.equal(merge(input,other).stages[i].album,all)
 }
 if(i===2){
   assert.equal(items.find(v=>v.key==='crab-mail').bit,crabMailBit)
   input.crabMail=1;input.stages[i].counts={guest:1}
 }
 assert.equal(merge(input).stages[i].album,all,'新增藏品时请同步更新 archive.js 的关卡位图')
}
Object.assign(first,{open:3,layout:{v:1,points:position},layoutAt:10})
Object.assign(first.stages[2],{best:128.3,bossBest:35.8,album:3,stamps:1,counts:{pad:2,mobile:1},survey:'m,0,0,0,108,3|100'})
Object.assign(second.stages[2],{best:135,bossBest:32,album:6,stamps:5,counts:{pad:1,desktop:4},survey:'m,0,0,0,108,3|010'})
second.open=4
const joined=merge(first,second)
assert.deepEqual(joined.stages[2],{best:128.3,bossBest:32,album:15,stamps:5,counts:{pad:2,mobile:1,desktop:4},survey:'m,0,0,0,108,3|110'})
assert.deepEqual(merge(joined,second),joined)
assert.deepEqual(merge(second,first),joined)
const missed={...first,crabMail:0},picked={...second,crabMail:1}
const forged=copy(missed),orphan=merge()
forged.stages[2].album|=crabMailBit
orphan.stages[2].album=crabMailBit
assert.equal(merge(forged).stages[2].album,3,'单独的藏品位不能推翻明确的漏拾记录')
assert.equal(merge(orphan,missed).stages[2].album,3,'空档案的藏品位不能借另一档案的击破记录解锁')
assert.equal(merge(missed,merge()).stages[2].album,3)
assert.equal(merge(picked).stages[2].album,14,'补齐旧版已拾取信件的藏品位')
assert.equal(merge(missed,merge()).crabMail,0,'未拾取合入空旧档仍未拾取')
assert.equal(merge(missed,second).crabMail,1,'有击破记录的旧存档保留解锁')
assert.deepEqual(merge(missed,picked),merge(picked,missed))
assert.equal(merge(missed,picked).crabMail,1)
assert.deepEqual(merge(merge(missed,picked),missed),merge(missed,picked))
assert.equal(merge(missed,{crabMail:1}).crabMail,0,'不可用另一档案的击破数兑换无效标志')
assert.equal(joined.open,4)
assert.notEqual(joined.layout.points.left,position.left)
assert.equal(merge(joined,{layout:null,layoutAt:11}).layout,null)
assert.deepEqual(merge(joined,{layout:{v:1,points:{}},layoutAt:20}),joined)
assert.deepEqual(merge(joined,{layout:null,layoutAt:9}),joined)
const changed=copy(second)
changed.stages[2].survey='m,0,0,0,84,3|001'
assert.equal(merge(joined,changed).stages[2].survey,changed.stages[2].survey)
const hostile=copy(first)
hostile.stages[2].counts=JSON.parse('{"__proto__":1,"constructor":2,"a.b":1,"$set":3,"mobile":-1,"phone":6}')
assert.deepEqual(merge(hostile).stages[2].counts,{phone:6})
console.log('PASS archive best times, stamps, surveyed geometry, item masks, device counters and layout reset')

// 模拟同一事务先读取版本号，再尝试原子提交。并发冲突后重跑回调。
function fake(){
 const db=new Map(),ids={APPID:'example-app',OPENID:'openid_alice'}
 let retries=0
 const api={
   getWXContext:()=>ids,
   database(options){
     assert.equal(options.throwOnNotFound,false)
     return {async runTransaction(f){
       for(let i=0;i<10;i++){
         let old,last,key
         const result=await f({collection(name){
           assert.equal(name,'harbor_accounts')
           return {doc(k){
             key=k
             return {
               async get(){old=db.get(key);return {data:old&&copy(old)}},
               async set({data}){last=copy(data)}
             }
           }}
         }})
         if(old!==db.get(key)){retries++;continue}
         if(last)db.set(key,last)
         return result
       }
       throw Error('retry limit')
     }}
   }
 }
 return {api,db,ids,retries:()=>retries}
}
async function check(){
 const {api,db,ids,retries}=fake()
 let now=1811111111555,stamp=()=>Math.floor(now/1000)
 api.getOpenData=async({list:[id]})=>{
   if(id==='fail')throw Error('network')
   if(id==='bad')return {list:[{cloudID:id,errCode:-1}]}
   const data={openGId:id==='private'?'':'test-group',watermark:{appid:id==='foreign'?'other':ids.APPID,timestamp:stamp()}}
   if(id==='old')data.watermark.timestamp-=1
   if(id==='expired')data.watermark.timestamp-=301
   if(id==='future')data.watermark.timestamp+=1
   if(id==='plain')delete data.watermark
   if(id==='single')data.open_single_roomid='private'
   if(id==='lower'){data.opengid=data.openGId;delete data.openGId}
   return {list:[{cloudID:id==='wrong'?'mismatch':id,data}]}
 }
 const disabled=createHarbor(api,merge),guest=await disabled({action:'login'})
 assert(!guest.canShare)
 assert.equal((await disabled({action:'ticket',user:guest.user})).reason,'LIMIT')
 const service=createHarbor(api,merge,{clock:()=>now,groupRevival:true})
 const login=()=>service({action:'login'})
 const alice=await login(),user=alice.user
 assert(alice.ok&&alice.canShare)
 assert.match(user,/^[0-9a-f]{24}$/)
 assert(!JSON.stringify(alice).includes(ids.OPENID))
 const command=(action,fields={})=>service({action,user,...fields})
 const sync=data=>command('sync',{data})
 assert.equal((await command('bogus')).reason,'INVALID')
 assert.equal((await service({action:'sync',data:first})).reason,'AUTH')
 for(const data of [hostile,forged,orphan,{...first,usedAt:0},{...first,open:18},{...first,layoutAt:now+400000},{...first,layout:{v:1,points:{...position,dash:[-.1,0]}}}]){
   assert.equal((await sync(data)).reason,'INVALID')
 }
 await Promise.all([sync(first),sync(second)])
 assert(retries()>0)
 assert.deepEqual((await login()).data,joined)
 assert.deepEqual((await sync(second)).data,joined)
 const issue=async()=>{const out=await command('ticket');assert.match(out.ticket,/^[0-9a-f]{48}$/);return out.ticket}
 const redeem=(ticket,group='good')=>command('redeem',{ticket,group})
 const old=await issue(),id=await issue()
 assert(!JSON.stringify([...db.values()]).includes(id))
 assert.equal((await redeem(old)).reason,'TICKET')
 ids.OPENID='openid_bob'
 const bob=await login()
 assert.notEqual(bob.user,user);assert.deepEqual(bob.data,merge())
 assert.equal((await sync(first)).reason,'AUTH')
 const syncBob=data=>service({action:'sync',data,user:bob.user})
 assert.equal((await syncBob({...merge(),crabMail:1})).reason,'INVALID')
 assert.equal((await syncBob(missed)).data.crabMail,0)
 const pickup=await syncBob(picked)
 assert.equal(pickup.data.crabMail,1)
 assert.equal(pickup.data.stages[2].album,15)
 assert.deepEqual((await syncBob(pickup.data)).data,pickup.data)
 assert.equal((await syncBob(missed)).data.crabMail,1)
 assert.equal((await redeem(id)).reason,'AUTH')
 assert.equal((await service({action:'redeem',ticket:id,user:bob.user,group:'good'})).reason,'TICKET')
 ids.OPENID=''
 assert.equal((await login()).reason,'AUTH')
 ids.OPENID='openid_alice'
 const plain={openGId:'forged',watermark:{appid:ids.APPID,timestamp:stamp()}}
 for(const group of ['plain','old','expired','future','foreign','private','single','wrong',plain,{cloudID:'bad',data:plain}]){
   assert.equal((await redeem(id,group)).reason,'GROUP')
 }
 assert.equal((await redeem(id,'fail')).reason,'UNAVAILABLE')
 assert.equal((await login()).canShare,true)
 now+=900000
 assert.equal((await redeem(id)).reason,'TICKET')
 const next=await issue()
 const results=await Promise.all([redeem(next),redeem(next),redeem(next),sync(first)])
 assert.equal(results.slice(0,3).filter(r=>r.ok).length,1)
 assert.equal(results.slice(0,3).filter(r=>r.reason==='LIMIT').length,2)
 assert.equal((await login()).canShare,false)
 assert(!JSON.stringify([...db.values()]).includes('test-group'))
 assert.deepEqual((await login()).data,joined)
 now+=4*3600000-1
 assert.equal((await command('ticket')).reason,'LIMIT')
 assert.equal((await sync(second)).canShare,false)
 now++
 assert.equal((await login()).canShare,true)
 assert.equal((await redeem(next)).reason,'TICKET')
 assert((await redeem(await issue(),{cloudID:'lower'})).ok)
 now+=4*3600000
 const two={...merge(),open:9,enemyCounts:Array.from({length:10},()=>({})),stages:merge().stages.slice(0,10)}
 two.stages[9].stamps=1
 assert.equal((await sync({...two,open:10})).reason,'INVALID')
 const restored=(await sync(two)).data
 assert.equal(restored.open,10);assert.equal(restored.stages.length,18)
 assert.equal(restored.enemyCounts.length,12)
 const third=copy(restored)
 third.featureBits=1;third.intros=1<<5;third.open=17;third.stages[17].counts.phone=1
 assert((await sync(third)).ok)
 assert.equal((await sync({...third,intros:1<<2})).data.intros,36)
 const both=(await sync(two)).data
 assert.equal(both.intros,36)
 assert.equal(both.featureBits,1);assert.equal(both.stages[17].counts.phone,1)
 delete api.getOpenData
 assert.equal((await login()).canShare,false)
 console.log('PASS cloud account isolation, transaction retries, group proof rejection, owner, expiry, concurrent redemption and cooldown')
 // 旧客户端发来的档案仍按原字段校验。异步回传旧数据不能抹掉新版图鉴。
 ids.OPENID='openid_guide'
 const guide=await login()
 const push=data=>service({action:'sync',user:guide.user,data})
 const oldArchive=merge()
 oldArchive.stages[4].counts={mobile:1}
 assert.deepEqual((await push(oldArchive)).data,oldArchive)
 for(const bad of [{fragmentBits:16},{fragmentBits:-1},{fragmentBits:1.1},{queenDrop:1},{bossMet:2},{enemyCounts:[{}]},{enemyCounts:[{phone:-1},{},{},{},{}]}]){
   assert.equal((await push({...merge(),...bad})).reason,'INVALID')
 }
 assert.equal(merge(oldArchive,{queenDrop:1}).queenDrop,0,'旧击破不得与另一份空档的孤立夜灯拼接')
 const fromPhone=merge(oldArchive,{fragmentBits:1,bossMet:4,enemyCounts:[{mobile:4},{},{},{},{mobile:8}]})
 const fromPad=merge({...oldArchive,queenDrop:1},{fragmentBits:2,bossMet:16,enemyCounts:[{mobile:3,pad:1},{},{},{},{}]})
 const replies=await Promise.all([push(fromPhone),push(fromPad),push(fromPhone)])
 assert(replies.every(r=>r.ok))
 const synced=(await push(oldArchive)).data
 assert.deepEqual(synced.enemyCounts,[{mobile:4,pad:1},{},{},{},{mobile:8},{},{},{},{},{},{},{}])
 assert.equal(synced.bossMet,20);assert.equal(synced.queenDrop,1)
 assert.equal(synced.fragmentBits,3)
 assert.equal(synced.stages[4].album,0)
 assert.deepEqual((await push(synced)).data,synced)
 console.log('PASS 云端分类击退同步、初遇与夜灯校验、旧版兼容和并发去重')
 const built=path.join(__dirname,'../cloudfunctions/harbor/archive.js')
 if(fs.existsSync(built))assert(fs.readFileSync(built).equals(fs.readFileSync(path.join(__dirname,'../minigame/archive.js'))),'请重新构建，再部署云函数')
}
check().catch(error=>{console.error(error);process.exitCode=1})
