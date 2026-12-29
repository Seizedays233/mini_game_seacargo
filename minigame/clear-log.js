'use strict'
const {makeRun,validRun,addRun,currentStats}=require('./clear-record')
// 一个写入区只追加自己的记录。游客记录按首次绑定的账号补传，不复制到下一位登录者。
// 热页和本机统计一起写，满页后先封存再换页。断线重启从服务端已确认的序号继续。
const pageSize=24
function clearLog(account){
 const {get,put,now}=account,dirty=new Map()
 function read(key,fallback){
   const raw=dirty.get(key)||get(key)
   return raw?JSON.parse(raw):fallback
 }
 function write(key,value){
   const text=JSON.stringify(value)
   if(put(key,text)===false)dirty.set(key,text)
   else dirty.delete(key)
 }
 const scope=user=>user?'u-'+user:'guest'
 const base=owner=>'clears-'+owner+'-'
 const head=owner=>read(base(owner)+'head',{offset:0,rows:[],stats:null})
 const receipt=user=>read('confirmed-'+user,{guest:0,own:0,stats:null})
 function owners(user){
   return get('owner')===user?['guest',scope(user)]:[scope(user)]
 }
 function append(s){
   const run=makeRun(s,s.runId,now())
   if(!validRun(run))return false
   const owner=scope(account.user),h=head(owner)
   if(h.rows.some(r=>r.id===run.id))return true
   if(h.rows.length>=pageSize){
     write(base(owner)+h.offset,h.rows)
     h.offset+=h.rows.length;h.rows=[]
   }
   h.rows.push(run);h.stats=addRun(h.stats,run)
   write(base(owner)+'head',h)
   return true
 }
 function batch(user,ack){
   for(const owner of owners(user)){
     const index=owner==='guest'?'guest':'own',start=ack[index],h=head(owner)
     if(start>=h.offset+h.rows.length)continue
     const offset=start-start%pageSize
     const page=offset===h.offset?h.rows:read(base(owner)+offset,[])
     const runs=page.slice(start-offset,start-offset+6)
     if(!runs.length||!runs.every(validRun))throw Error('invalid page')
     return {index,runs,owner}
   }
 }
 function retryWrites(){
   for(const [key,text] of dirty)if(put(key,text)!==false)dirty.delete(key)
   return dirty.size===0
 }
 function stats(){
   const user=account.user
   if(!user)return currentStats(head('guest').stats)
   const ack=receipt(user)
   let part
   while((part=batch(user,ack))){
     ack.stats=part.runs.reduce(addRun,ack.stats)
     ack[part.index]+=part.runs.length
   }
   return currentStats(ack.stats)
 }
 // 登录时先导入新设备的统计，供首页计算津贴。丢回包时服务器可能已计入待传局，
 // 必须等原局号逐批确认后再使用服务器总数，不能把本地待传局叠加两次。
 function acceptStats(user,remote,ack){
   if(!remote||user!==account.user)return
   if(!ack){
     ack=receipt(user)
     if(batch(user,ack))return
   }
   if(JSON.stringify(remote)!==JSON.stringify(ack.stats)){
     ack.stats=remote;write('confirmed-'+user,ack)
   }
 }
 async function sync(user,remote,current){
   const ack=receipt(user)
   let part=batch(user,ack)
   if(!part)acceptStats(user,remote,ack)
   while(part&&current()){
     const {index,runs,owner}=part
     const reply=account.demo?{ok:true,accepted:runs.map(r=>r.id),clearStats:runs.reduce(addRun,ack.stats)}:
       await account.request('clears',{user,runs})
     if(!current())return
     if(!reply?.ok||!reply.clearStats||!runs.every(r=>reply.accepted?.includes(r.id)))throw Error('clears')
     ack.stats=reply.clearStats;ack[index]+=runs.length
     write('confirmed-'+user,ack)
     // 真实云档逐局留存。只回收已整页确认的旧本机副本，试玩版保留全部本地明细。
     if(!account.demo&&!dirty.size&&ack[index]%pageSize===0&&ack[index]>pageSize){
       put(base(owner)+(ack[index]-2*pageSize),'')
     }
     part=batch(user,ack)
   }
 }
 return {append,stats,acceptStats,sync,retryWrites}
}
module.exports=clearLog
