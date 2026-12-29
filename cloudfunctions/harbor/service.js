'use strict'
const {createHash,randomBytes}=require('crypto')
const {isDeepStrictEqual}=require('util')
const {crabMailBit}=require('./archive')
const {validRun,addRun,challengeEligible}=require('./clear-record')
const TICKET_LIFE=15*60*1000,SHARE_COOLDOWN=4*60*60*1000,PROOF_LIFE=5*60*1000
const digest=s=>createHash('sha256').update(s).digest('hex')
const deny=reason=>({ok:false,reason})
const small=data=>Buffer.byteLength(JSON.stringify(data),'utf8')<=128*1024

// 同一局可能在离线补传、请求超时重试或两台设备同时同步时多次到达。
async function saveClears(tx,account,row,key,user,runs,now){
 const pending=[]
 const collection=tx.collection('harbor_clears')
 for(const run of runs.values()){
   const doc=collection.doc(digest(key+'\n'+run.id).slice(0,32))
   const old=(await doc.get()).data
   if(old){
     const {_id,user:owner,serverAt,verified,rankCandidate,...prior}=old
     if(owner!==user||!isDeepStrictEqual(prior,run))return deny('CONFLICT')
   }else{
     // 挑战资格看服务端已经保存的该关通关记录，不能用本局自己带的邮戳解锁。
     const stage=row.archive.stages[run.stage-1]
     if(run.mode==='challenge'&&!(stage.stamps&1)&&!stage.best)return deny('LOCKED')
     pending.push({doc,run})
   }
 }
 // 先完成整批读取与冲突检查。任何一条写入失败都让事务回滚，避免流水和总数不一致。
 for(const {doc,run} of pending){
   row.clearStats=addRun(row.clearStats,run)
   await doc.set({data:{...run,user,serverAt:now,rankCandidate:challengeEligible(run),verified:false}})
 }
 if(pending.length)await account.set({data:row})
 return {ok:true,user,accepted:[...runs.keys()],clearStats:row.clearStats}
}

async function groupProof(cloud,group,appid){
 // 客户端只传 CloudID。即使提供了完整的 data，也由服务端重新向微信换取。
 const id=typeof group==='string'?group:group&&group.cloudID
 if(typeof id!=='string'||!id||id.length>512||typeof cloud.getOpenData!=='function')return null
 const result=await cloud.getOpenData({list:[id]})
 const proof=result&&result.list&&result.list[0]
 if(!proof||proof.cloudID!==id||proof.errCode||!proof.data)return null
 const {watermark,open_single_roomid}=proof.data
 const groupId=proof.data.openGId||proof.data.opengid
 if(open_single_roomid||typeof groupId!=='string'||!groupId.trim()||!watermark||watermark.appid!==appid)return null
 if(!Number.isSafeInteger(watermark.timestamp)||watermark.timestamp<=0)return null
 return watermark.timestamp*1000
}

module.exports=function createHarbor(cloud,merge,{clock=Date.now,groupRevival=false}={}){
 const db=cloud.database({throwOnNotFound:false})
 return async function harbor(event){
   try{
     const {APPID,OPENID}=cloud.getWXContext()
     if(!APPID||!OPENID)return deny('AUTH')
     const {action,user:expected,data,ticket,group}=event||{}
     if(!['login','sync','clears','ticket','redeem'].includes(action))return deny('INVALID')
     const key=digest(APPID+'\n'+OPENID).slice(0,32),user=key.slice(0,24)
     // OpenID 只来自微信云上下文。换号后旧会话必须先重新登录。
     if(action!=='login'&&expected!==user)return deny('AUTH')
     const enabled=groupRevival&&typeof cloud.getOpenData==='function'
     if(!enabled&&(action==='ticket'||action==='redeem'))return deny('LIMIT')
     let runs
     if(action==='clears'){
       const batch=event.runs
       if(!Array.isArray(batch)||batch.length<1||batch.length>6||!small(batch))return deny('INVALID')
       runs=new Map()
       for(const run of batch){
         if(!validRun(run))return deny('INVALID')
         if(runs.has(run.id)&&!isDeepStrictEqual(runs.get(run.id),run))return deny('CONFLICT')
         runs.set(run.id,run)
       }
     }
     if(action==='sync'){
       if(!data||!small(data))return deny('INVALID')
       const checked=merge(data)
       // 仅把校验副本投影为已发布的旧格式，事务始终对完整档案做 merge。
       if(Array.isArray(data.stages)&&data.stages.length===5&&data.arsenalBits===undefined){
         if(!Number.isInteger(data.open)||data.open<0||data.open>4)return deny('INVALID')
         checked.stages=checked.stages.slice(0,5)
         if(data.open===4&&checked.open===5)checked.open=4
         if(checked.enemyCounts)checked.enemyCounts=checked.enemyCounts.slice(0,5)
       }
       if(Array.isArray(data.stages)&&data.stages.length===10){
         if(!Number.isInteger(data.open)||data.open<0||data.open>9||data.featureBits!==undefined||(data.bossMet||0)>=1024)return deny('INVALID')
         checked.stages=checked.stages.slice(0,10)
         if(data.open===9&&checked.open===10)checked.open=9
         if(checked.enemyCounts)checked.enemyCounts=checked.enemyCounts.slice(0,10)
       }
       const old=data.workshop?.levels
       if(Array.isArray(old)&&[8,13].includes(old.length)&&data.workshop.picks===undefined){
         checked.workshop.levels=checked.workshop.levels.slice(0,old.length)
         if(old.length===8&&Number.isInteger(old[0])&&old[0]>=0&&old[0]<=5)checked.workshop.levels[0]=old[0]
         delete checked.workshop.picks
       }
       // 旧客户端已解锁信件但没有对应藏品位。只容许缺这一位，后续合并仍补齐它。
       const reef=checked.stages[2]
       if((reef.album&crabMailBit)&&data.stages?.[2]?.album===(reef.album&~crabMailBit))reef.album&=~crabMailBit
       if(!isDeepStrictEqual(checked,data))return deny('INVALID')
       if(data.layoutAt>clock()+5*60*1000||data.workshop?.at>clock()+5*60*1000)return deny('INVALID')
     }
     let proofTime
     if(action==='redeem'){
       if(typeof ticket!=='string'||!/^[0-9a-f]{48}$/.test(ticket))return deny('TICKET')
       // 网络请求留在事务外，事务重试时只重读最新票据和冷却状态。
       proofTime=await groupProof(cloud,group,APPID)
       if(!proofTime)return deny('GROUP')
     }
     const nextTicket=action==='ticket'?randomBytes(24).toString('hex'):null
     return await db.runTransaction(async tx=>{
       const doc=tx.collection('harbor_accounts').doc(key)
       const saved=(await doc.get()).data||{}
       const now=clock()
       const canShare=enabled&&(!saved.usedAt||now-saved.usedAt>=SHARE_COOLDOWN)
       const archive=merge(saved.archive,action==='sync'?data:null,now)
       if(!small(archive))return deny('INVALID')
       const result={ok:true,user,data:archive,canShare}
       // 老账号沿用原文档 ID。以后 APP 或手机号在单独的身份表中关联此 uid。
       const row={uid:saved.uid||key,archive,usedAt:saved.usedAt||0,pending:saved.pending||null}
       if(saved.clearStats){
         row.clearStats=saved.clearStats
         if(action==='login'||action==='sync')result.clearStats=saved.clearStats
       }
       if(action==='login')return result
       if(action==='clears')return saveClears(tx,doc,row,key,user,runs,now)
       if(action==='ticket'){
         if(!canShare)return deny('LIMIT')
         row.pending={hash:digest(nextTicket),issuedAt:now}
         result.ticket=nextTicket
       }else if(action==='redeem'){
         const p=row.pending
         if(!canShare)return deny('LIMIT')
         if(!p||p.hash!==digest(ticket)||now<p.issuedAt||now-p.issuedAt>=TICKET_LIFE)return deny('TICKET')
         // 微信水印精确到秒。签发前的群信息、过期凭据都不能触发复活。
         if(proofTime<Math.floor(p.issuedAt/1000)*1000||proofTime>now||now-proofTime>=PROOF_LIFE)return deny('GROUP')
         row.pending=null;row.usedAt=now;result.canShare=false
       }
       await doc.set({data:row})
       return result
     })
   }catch(_){
     // 服务故障不能冲掉老档案，也不能降级为无凭据复活。
     return deny('UNAVAILABLE')
   }
 }
}
