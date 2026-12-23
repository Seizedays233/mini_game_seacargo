'use strict'
// node tools/clear-cloud-check.cjs。只在内存中运行云函数和多文档事务。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {merge}=require('../minigame/archive')
const {makeRun,validRun}=require('../minigame/clear-record')
const {review}=require('./clear-review.cjs')
const createHarbor=require('../cloudfunctions/harbor/service')
const create=require('../minigame/core'),{drive,seeded}=require('./balance.cjs')
const copy=v=>JSON.parse(JSON.stringify(v))

function fake(){
 const ids={APPID:'example',OPENID:'alice'}
 const accounts=new Map(),clears=new Map(),tables={harbor_accounts:accounts,harbor_clears:clears}
 let retries=0,rejectAccount=false
 const api={
   getWXContext:()=>ids,
   getOpenData:async({list:[id]})=>({list:[{cloudID:id,data:{openGId:'group',watermark:{
     timestamp:Math.floor(now/1000),appid:ids.APPID
   }}}]}),
   database:()=>({async runTransaction(f){
     for(let i=0;i<12;i++){
       const reads=[],writes=[]
       const result=await f({collection:name=>({doc:key=>({
         async get(){
           assert(!writes.length)
           const table=tables[name],current=table.get(key)
           reads.push(()=>table.get(key)===current)
           return {data:current?{_id:key,...copy(current)}:null}
         },
         async set({data}){
           if(rejectAccount&&name==='harbor_accounts')throw Error('simulated outage')
           const row=copy(data)
           writes.push(()=>tables[name].set(key,row))
         }
       })})})
       if(!reads.every(stillCurrent=>stillCurrent())){retries++;continue}
       for(const write of writes)write()
       return result
     }
     throw Error('retry limit')
   }})
 }
 return {ids,api,accounts,clears,retries:()=>retries,failAccount:value=>rejectAccount=value}
}
let now=1811111111555
async function main(){
 const local=path.join(__dirname,'../minigame/clear-record.js')
 const built=path.join(__dirname,'../cloudfunctions/harbor/clear-record.js')
 assert(fs.readFileSync(local).equals(fs.readFileSync(built)),'请重新运行构建')
 const save={'harbor-v1-guide':'off','harbor-v1-intros':14}
 const s=create({read:k=>save[k],write:(k,v)=>save[k]=v,random:seeded(42)})
 for(let i=0;i<60*120&&s.mode!=='win';i++)drive(s,s.goal)
 assert.equal(s.mode,'win')
 const first=makeRun(s,'demoClear001',now-86400000)
 assert(validRun(first));assert.equal(first.stage,1)
 const second={...first,id:'demoClear002',finishedAt:now-1000}
 const other={...first,finishedAt:now}
 assert(validRun(other))
 const db=fake(),send=createHarbor(db.api,merge,{clock:()=>now,groupRevival:true})
 const login=()=>send({action:'login'})
 const {user}=await login()
 const post=runs=>send({action:'clears',user,runs})
 const sync=()=>send({action:'sync',user,data:merge({open:2})})
 for(const runs of [undefined,[],Array(7).fill(first),[first,null],[{...first,stage:0}],
   [{...first,user:'foreign'}],[{...first,verified:true}],[{...first,serverAt:now}],[{...first,rankCandidate:true}],
   [{...first,elapsedMs:-1}],[{...first,id:'x'.repeat(132000)}]]){
   assert.equal((await post(runs)).reason,'INVALID')
 }
 assert.equal((await post([first,other])).reason,'CONFLICT')
 assert.equal(db.clears.size,0);assert.equal(db.accounts.size,0)
 db.failAccount(true)
 assert.equal((await post([first])).reason,'UNAVAILABLE')
 assert.equal(db.clears.size,0,'统计写入失败时，流水必须一并回滚')
 db.failAccount(false)
 const receipt=await post([first,first])
 assert.equal(receipt.user,user);assert.deepEqual(receipt.accepted,[first.id])
 assert.equal(receipt.clearStats.clears,1)
 const row=[...db.clears.values()][0]
 assert.deepEqual(row,{...first,user,rankCandidate:false,verified:false,serverAt:now})
 now+=10000
 assert.deepEqual(await post([first]),receipt)
 assert.equal([...db.clears.values()][0].serverAt,row.serverAt)
 assert.equal((await post([second,other])).reason,'CONFLICT')
 assert.equal(db.clears.size,1)
 const third={...first,id:'demoClear003',finishedAt:now-172800000}
 const [r1,r2,archive]=await Promise.all([post([first,second]),post([second,third]),sync()])
 assert.deepEqual(r1.accepted,[first.id,second.id])
 assert.deepEqual(r2.accepted,[second.id,third.id])
 assert(archive.ok&&db.retries()>0)
 const {data,clearStats:stats}=await login()
 assert.equal(data.open,2);assert.equal(data.clearStats,undefined)
 assert.equal(stats.clears,3);assert.equal(stats.stages[0].clears,3)
 assert.equal(stats.stages[0].bestMs,first.elapsedMs)
 assert.equal(db.clears.size,3);assert.equal(db.accounts.size,1)
 assert.deepEqual((await sync()).clearStats,stats)
 const {ticket}=await send({action:'ticket',user})
 assert(ticket);assert.deepEqual((await login()).clearStats,stats)
 assert((await send({action:'redeem',user,ticket,group:'test'})).ok)
 assert.deepEqual((await login()).clearStats,stats)
 db.ids.OPENID='bob'
 assert.equal((await post([first])).reason,'AUTH')
 const bob=await login()
 assert.equal(bob.clearStats,undefined)
 const separate=await send({action:'clears',user:bob.user,runs:[other]})
 assert.equal(separate.clearStats.clears,1)
 assert.equal(db.clears.size,4);assert.equal(db.accounts.size,2)
 db.ids.OPENID='alice'
 assert.deepEqual((await login()).clearStats,stats)
 assert.deepEqual((await login()).data,data)
 const batch=Array.from({length:6},(_,i)=>({...first,id:'demoBatch00'+i}))
 const result=await post(batch)
 assert.deepEqual(result.accepted,batch.map(run=>run.id))
 assert.equal(result.clearStats.clears,9)
 assert.equal(result.clearStats.collected,first.collected,'重复收集同一件物品不应增加累计件数')
 assert.equal(result.clearStats.stagesCleared,1)
 assert.deepEqual(await post(batch),result)
 assert.equal(db.clears.size,10)
 // 新用户在该关普通航程胜利前，不能仅凭本局邮戳提交标准挑战。
 db.ids.OPENID='chris'
 const chris=(await login()).user
 const submit=runs=>send({action:'clears',user:chris,runs})
 const challenge={...first,id:'challenge001',mode:'challenge',elapsedMs:first.elapsedMs+1000}
 assert(validRun(challenge))
 assert.equal((await submit([challenge])).reason,'LOCKED')
 assert.equal((await login()).clearStats,undefined)
 const synced=await send({action:'sync',user:chris,data:merge({stages:[{stamps:1}]})})
 assert(synced.ok)
 for(const gear of [{...first.gear,mods:['last']},{...first.gear,damage:1.01},{...first.gear,drain:.99},
    {...first.gear,rifle:1.01},{...first.gear,sonic:1.11},{...first.gear,pierce:1.06},
    {...first.gear,speed:1.1},{...first.gear,armor:.99}]){
   assert.equal((await submit([{...challenge,gear}])).reason,'INVALID')
 }
 // 普通、旧版、舞台预览和带强化档案都不能替换标准挑战的整关计时。
 const {gear,mode,preview,guns,...v1}=first
 const legacy={...v1,id:'legacyrun001',v:1,rules:'chapter1-140-v1'}
 const practice={...challenge,id:'practice0001',preview:true,elapsedMs:first.elapsedMs}
 const normal={...first,id:'normalrun001',gear:{...gear,damage:1.15,mods:['last','reserve']}}
 const mixed=[normal,practice,legacy,challenge]
 const received=await submit(mixed)
 assert.equal(received.clearStats.challengeClears,1)
 const stage=received.clearStats.stages[0]
 assert.equal(stage.bestNormalMs,normal.elapsedMs)
 assert.equal(stage.bestChallengeMs,challenge.elapsedMs)
 assert.equal(stage.challengeClears,1)
 assert.deepEqual(await submit(mixed),received)
 const docs=[...db.clears.values()].filter(r=>r.user===chris)
 assert.deepEqual(docs.filter(r=>r.rankCandidate).map(r=>r.id),[challenge.id])
 assert(docs.every(r=>r.verified===false))
 const screened=review(docs,{challenge:true}).groups
 assert.equal(screened.length,1);assert.equal(screened[0].runs,1);assert.equal(screened[0].mode,'challenge')
 assert.equal(screened[0].verifiedPlayers,0)
 assert.deepEqual(review(docs.map(r=>({...r,rankCandidate:r.mode==='normal'})),{challenge:true}).groups,[])
 assert.deepEqual((await login()).clearStats,received.clearStats)
 const {rifle,pierce,sonic,speed,armor,scatter,charged,disc,...shared}=gear
 const {guns:loadout,...older}=challenge
 const v2={...older,id:'oldshared001',v:2,rules:'chapter1-140-v2',gear:shared}
 assert.equal((await submit([{...challenge,id:'badshared001',gear:shared}])).reason,'INVALID')
 const migrated=await submit([v2,{...v2,id:'oldnormal001',mode:'normal',gear:{...shared,damage:1.15}}])
 assert.equal(migrated.clearStats.challengeClears,2)
 assert.equal(migrated.clearStats.clears,6)
 const syncPlan=data=>send({action:'sync',user:chris,data})
 const plan={at:now,levels:[1,2,0,0,0,0,0,1,1,2,3,4,5],mods:[]}
 const previous={at:now-1,levels:[5,2,3,0,1,0,0,1],mods:[]}
 const oldUpload=await syncPlan({...merge(),workshop:previous})
 assert.deepEqual(oldUpload.data.workshop.levels,[0,2,3,0,1,0,0,1,0,0,0,0,0,0,0,0])
 previous.levels[0]=9
 assert.equal((await syncPlan({...merge(),workshop:previous})).reason,'INVALID')
 assert.equal((await syncPlan({...merge(),pluginBits:8})).reason,'INVALID')
 assert.deepEqual((await syncPlan({...merge(),pluginBits:2,workshop:plan})).data.workshop,{...plan,levels:[...plan.levels,0,0,0],picks:[null,null]})
 assert.equal((await syncPlan({...merge(),pluginBits:1})).data.pluginBits,3)
 assert.equal((await syncPlan(merge())).data.pluginBits,3,'旧版上报不能覆盖插件进度')
 console.log('PASS 首通解锁、固定属性、候选复核、普通和旧版成绩隔离、重复上报及多设备读回')
 console.log('PASS 通关明细校验、并发去重、事务回滚、冲突拒绝、账号隔离及存档与票据兼容')
}
main().catch(error=>{console.error(error);process.exitCode=1})
