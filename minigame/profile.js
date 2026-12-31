'use strict'
const config=require('./product')
const {merge,crabMailOwned,crabMailBit,enemyLogs,enemyThresholds,totalDefeats,bossLevels,bossVisits,defeated:hasDefeat,queenDropOwned}=require('./archive')
const {level:crabLevel}=require('./crab')
const {loadAlbum,albums}=require('./collection')
const clearLog=require('./clear-log')
const bestKey=i=>(bossLevels.includes(i)?'bestBoss':i?'bestB':'best')+i
const prefix='harbor-v1-'
function parse(value,fallback=null){
 try{return typeof value==='string'&&value?JSON.parse(value):fallback}catch(_){return fallback}
}
function keys(n){return Array.from({length:require('./chapters').stageCount},(_,i)=>n(i))}
// 微信服务异常时要允许返回，不让登录框或复活面板永久阻塞。
function timed(work,delay=12000){
 let timer
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),delay)})
 return Promise.race([work,timeout]).finally(()=>clearTimeout(timer))
}
function profile(env){
 const read=env.deviceRead||env.read,write=env.deviceWrite||env.write,now=env.now||Date.now
 const get=k=>read('harbor-account-'+k),put=(k,v)=>write('harbor-account-'+k,v)
 const wx=env.wx
 let dev=false
 try{dev=wx?.getAccountInfoSync?.().miniProgram.envVersion==='develop'}catch(_){}
 const demo=!env.cloud&&(!wx||dev&&!config.cloudEnv)
 const enabled=!!env.cloud||demo||!!(wx?.cloud&&config.cloudEnv)
 const dispatch=async(action,args)=>{
   if(env.cloud)return env.cloud({action,...args})
   if(!enabled)throw Error('offline')
   if(!demo){
     if(!ready){wx.cloud.init({env:config.cloudEnv,traceUser:false});ready=true}
     const {result}=await wx.cloud.callFunction({name:config.cloudFunction,data:{action,...args}})
     return result
   }
   // 浏览器仅演练同一设备内的两个存储区，不会接入正式账号。
   const user='demo',data=merge(parse(get('demo')),null)
   if(action==='sync'){
     const next=merge(data,args.data,now())
     if(put('demo',JSON.stringify(next))===false)throw Error('storage')
     return {ok:true,user,data:next}
   }
   return {ok:true,user,data}
 }
 async function request(action,args={}){
   const gen=seq
   const result=await timed(dispatch(action,args))
   if(gen!==seq)return {ok:false,reason:'AUTH'}
   if(args.user&&(result?.reason==='AUTH'||result?.ok&&result.user!==args.user)){
     logout()
     return {ok:false,reason:'AUTH'}
   }
   return result
 }
 let ready=false,session='',seq=0,revision=0,pending=null,layout=null
 let storedDevice=get('device')
 const device=storedDevice||('d'+now().toString(36)+Math.random().toString(36).slice(2,12))
 function writerId(){
   if(!storedDevice&&put('device',device)!==false)storedDevice=device
   return session?device:device+'-guest'
 }
 const account={enabled,demo,user:'',busy:false,state:'guest',device,now,get,put,request,timed,canShare:demo}
 if(demo&&!wx&&env.trialCredit)account.trialCredit=env.trialCredit
 const journal=clearLog(account)
 function runId(){
   // 本地局号只用于断网重传去重，不是排位凭据。复活、门口重试继续沿用它。
   return 'r'+now().toString(36)+'_'+Math.random().toString(36).slice(2,13)+'_'+Math.random().toString(36).slice(2,13)
 }
 function recordClear(s){
   try{
     if(!journal.append(s)){account.logError=true;return}
     changed()
     if(!journal.retryWrites())account.state='storage'
   }catch(_){account.logError=true}
 }
 // 教学选择和步骤保存在本机，按账号区分。声音和输入偏好仍由同一设备共享。
 const tutorialKeys=['guide','taught','skip','hints']
 const scoped=k=>/^(open|last|letters|crabMail|queenDrop|bossMet|enemyLog|enemyUnlockedAt|relicUnlockedAt|best(B|Boss)?[0-9]+|album[0-9]+|stamps[0-9]+|bossLog[0-9]+|survey[0-9]+|featureBits|intros|layout|layoutAt|workshop|pluginBits|arsenalBits|fragmentBits|started)$/.test(k)
 // 存储空间紧张时先保留本次运行的最新值，上传不能从旧缓存读回过期成绩。
 const deferred=new Map()
 const slot=k=>session&&(scoped(k)||tutorialKeys.includes(k)||/^waterView[0-9]+$/.test(k))?session+'-'+k:''
 // 装备和图鉴每帧都要判断锁定状态，避免反复同步读取微信存储。
 let arsenalOwner,arsenalBits,fragmentOwner,fragmentMask
 function local(k){
   if(k==='arsenalBits'&&arsenalOwner===session)return arsenalBits
   const key=slot(k),id=key||prefix+k
   const value=deferred.has(id)?deferred.get(id):key?get(key):env.read(id)
   if(k==='pluginBits'||k==='arsenalBits'){
     const bits=Number.isInteger(+value)&&+value>=0&&+value<=7?+value:0
     if(k==='arsenalBits'){arsenalOwner=session;arsenalBits=bits}
     return bits
   }
   // 第一章旧版的最后一个开放索引是 4，通关后也不会再增长。
   if(k==='open'&&+value===9&&((+local('stamps9')&1)||+local(bestKey(9))>0))return 10
   if(k==='open'&&+value===4&&((+local('stamps4')&1)||+local(bestKey(4))>0))return 5
   return value
 }
 function store(k,v){
   if(k==='enemyLog')enemies=null
   if(k==='arsenalBits')arsenalOwner=undefined
   if(k==='fragmentBits')fragmentOwner=undefined
   const key=slot(k),id=key||prefix+k
   const ok=key?put(key,v):env.write(id,v)
   if(ok===false)deferred.set(id,v)
   else deferred.delete(id)
 }
 function pendingWrites(){
   for(const id of deferred.keys())if(id.startsWith(session+'-'))return true
   return false
 }
 const log=i=>parse(local('bossLog'+i),{})||{}
 // 按账号缓存类型计数，图鉴绘制时不反复读取微信存储。切换账号或合入云档时刷新。
 let enemies=null,enemyOwner=''
 function enemyLog(){
   if(!enemies||enemyOwner!==session){
     enemies=enemyLogs(parse(local('enemyLog')))
     enemyOwner=session
   }
   return enemies
 }
 function enemyCounts(){
   return enemyLog().map(totalDefeats)
 }
 function times(key){
   const v=parse(local(key))
   return v&&typeof v==='object'&&!Array.isArray(v)?v:{}
 }
 const enemyTimes=()=>times('enemyUnlockedAt'),relicTimes=()=>times('relicUnlockedAt')
 // 沿途物品结算后才入柜。这里接收首次拾到的时间，不能用送达的时间覆盖。
 function bankRelics(level,mask,row){
   if(!mask)return
   const data=relicTimes()
   const current={...data[level]}
   for(const {id,bit} of albums[level]){
     if(mask&bit&&row[id]&&!current[id])current[id]=row[id]
   }
   if(!Object.keys(current).length)return
   data[level]=current
   save('relicUnlockedAt',JSON.stringify(data))
 }
 function defeatEnemy(i){
   const entries=enemyLog()
   if(!Number.isInteger(i)||i<0||i>=entries.length)return false
   const counts=entries[i],writer=writerId()
   counts[writer]=Math.min(100000000,(counts[writer]||0)+1)
   // 立即在本机入档，沿用暂停、结算和切后台的批量同步。
   save('enemyLog',JSON.stringify(entries))
   enemies=entries
   if(totalDefeats(counts)===enemyThresholds[i]){
     const times=enemyTimes()
     times[i]=now()
     save('enemyUnlockedAt',JSON.stringify(times))
   }
   return true
 }
 function metBoss(i){
   return bossLevels.includes(i)&&(!!(bossVisits(+local('bossMet'))&(1<<i))||hasDefeat(log(i).counts))
 }
 function meetBoss(i){
   if(!bossLevels.includes(i)||metBoss(i))return false
   save('bossMet',bossVisits(+local('bossMet'))|(1<<i))
   return true
 }
 function hasQueenDrop(){
   return queenDropOwned(log(4).counts,local('queenDrop'))
 }
 function takeQueenDrop(){
   if(hasQueenDrop()||!hasDefeat(log(4).counts))return false
   save('queenDrop','1')
   flush()
   return true
 }
 function hasCrabMail(){
   return crabMailOwned(log(crabLevel).counts,local('crabMail'))
 }
 // 旧版只保存了信件阅读权限。补记时保留其他藏品，孤立的第 4 位不能解锁信件。
 function syncCrabAlbum(){
   const key='album'+crabLevel,old=Number(local(key))||0
   const mask=hasCrabMail()?old|crabMailBit:old&~crabMailBit
   if(mask!==old)store(key,mask)
 }
 function takeCrabMail(){
   if(hasCrabMail()||!crabMailOwned(log(crabLevel).counts,1))return false
   save('crabMail','1')
   syncCrabAlbum()
   bankRelics(crabLevel,crabMailBit,{[Math.log2(crabMailBit)]:now()})
   flush()
   return true
 }
 function fragmentBits(){
   if(fragmentOwner!==session){
     const bits=Number(local('fragmentBits'))
     fragmentMask=Number.isInteger(bits)&&bits>=0&&bits<=15?bits:0
     fragmentOwner=session
   }
   return fragmentMask
 }
 function takeFragment(bit){
   // 只有前两片已开放。拾取时就写入，与本关是否送达无关。
   if((bit!==1&&bit!==2)||(fragmentBits()&bit))return false
   save('fragmentBits',fragmentBits()|bit)
   flush()
   return true
 }
 function snapshot(){
   const album=loadAlbum(local)
   const plan=parse(local('workshop'))
   const intros=session&&+local('intros')
   return {open:+local('open')||0,...(intros?{intros}:{}),...(+local('featureBits')?{featureBits:+local('featureBits')}:{}),...(+local('started')===1?{started:1}:{}),pluginBits:local('pluginBits'),arsenalBits:local('arsenalBits'),...(plan?{workshop:plan}:{}),stages:keys(i=>({
     best:+local(bestKey(i))||0,stamps:+local('stamps'+i)||0,album:album[i],
     bossBest:log(i).best||0,counts:log(i).counts||{},survey:local('survey'+i)||''
   })),layout:parse(local('layout')),layoutAt:+local('layoutAt')||0,crabMail:Number(hasCrabMail()),
     fragmentBits:fragmentBits(),enemyCounts:enemyLog(),enemyUnlockedAt:enemyTimes(),relicUnlockedAt:relicTimes(),
     bossMet:bossVisits(+local('bossMet')),queenDrop:Number(hasQueenDrop())}
 }
 function install(data){
   store('open',data.open)
   store('featureBits',data.featureBits||0)
   store('intros',data.intros||0)
   store('started',data.started||0)
   store('pluginBits',data.pluginBits||0)
   store('arsenalBits',data.arsenalBits||0)
   store('fragmentBits',data.fragmentBits||0)
   if(data.workshop)store('workshop',JSON.stringify(data.workshop))
   store('crabMail',crabMailOwned(data.stages[crabLevel].counts,data.crabMail)?'1':'0')
   store('enemyLog',JSON.stringify(data.enemyCounts||enemyLogs()))
   store('enemyUnlockedAt',JSON.stringify(data.enemyUnlockedAt||{}))
   store('relicUnlockedAt',JSON.stringify(data.relicUnlockedAt||{}))
   store('bossMet',data.bossMet||0)
   store('queenDrop',data.queenDrop?'1':'0')
   for(const [i,r] of data.stages.entries()){
     store(bestKey(i),r.best);store('stamps'+i,r.stamps);store('album'+i,r.album)
     store('bossLog'+i,JSON.stringify({counts:r.counts,best:r.bossBest}))
     if(r.survey)store('survey'+i,r.survey)
   }
   if(JSON.stringify(layout)!==JSON.stringify(data.layout))layout=data.layout
   store('layout',JSON.stringify(layout));store('layoutAt',data.layoutAt)
 }
 function changed(){
   revision++
   if(session){put(session+'-dirty',1);account.state='pending'}
 }
 function save(k,v){
   if(k==='pluginBits'||k==='arsenalBits'){
     if(!Number.isInteger(v)||v<0||v>7)return
     v|=local(k)
   }
   store(k,v)
   if(scoped(k)&&k!=='last')changed()
 }
 function readLayout(){return layout}
 function saveLayout(value){
   layout=value
   save('layout',JSON.stringify(value));save('layoutAt',Math.max(now(),(+local('layoutAt')||0)+1))
   flush()
 }
 function records(){
   return keys(i=>{
     const {best,counts}=log(i)
     return {kills:Object.values(counts||{}).reduce((n,v)=>n+(Number(v)||0),0),best:+best||0}
   })
 }
 function defeated(i,seconds){
   meetBoss(i)
   // 在第一笔新击破写入之前明确标记尚未拾取，避免被当作老档。
   if(i===crabLevel&&!hasCrabMail())save('crabMail','0')
   if(i===4&&!hasQueenDrop())save('queenDrop','0')
   const r=log(i),counts=r.counts||{}
   const writer=writerId()
   counts[writer]=(counts[writer]||0)+1
   save('bossLog'+i,JSON.stringify({counts,best:Math.min(seconds,r.best||Infinity)}))
   flush()
 }
 function access(reply){
   if(typeof reply.canShare==='boolean')account.canShare=reply.canShare
 }
 // 回包与发起请求时的账号和本地修订号绑定。网络中断时保留该账号完整待传档。
 function flush(force=false){
   if(!session){
     if(journal.retryWrites()&&account.state==='storage')account.state='guest'
     return Promise.resolve(false)
   }
   if(pending)return pending
   if(!force&&!['pending','offline','storage'].includes(account.state)&&!+get(session+'-dirty'))return Promise.resolve(true)
   const gen=seq,user=session
   pending=(async()=>{
     try{
       while(gen===seq){
         const before=revision,data=merge(null,snapshot())
         account.state='syncing'
         const reply=await request('sync',{user,data})
         if(gen!==seq)return false
         if(!reply?.ok||reply.user!==user)throw Error('sync')
         if(before!==revision)continue
         access(reply)
         const combined=merge(reply.data,data,now())
         // 其他设备没有更新时保留内存里的本局状态，避免每次存档都重写全部关卡。
         const refresh=pendingWrites()||JSON.stringify(combined)!==JSON.stringify(data)
         if(refresh)install(combined)
         await journal.sync(user,reply.clearStats,()=>gen===seq)
         if(gen!==seq)return false
         if(before!==revision)continue
         const retained=!journal.retryWrites()||pendingWrites()
         put(user+'-dirty',retained?1:0);account.state=retained?'storage':'synced'
         account.onChange?.('sync')
         return !retained
       }
     }catch(_){if(gen===seq)account.state='offline';return false}
   })().finally(()=>{if(gen===seq)pending=null})
   return pending
 }
 async function login(expected=''){
   if(account.busy||session||!enabled)return false
   const gen=++seq
   account.busy=true;account.state='login'
   try{
     const reply=await request('login')
     if(gen!==seq)return false
     if(!reply?.ok||!/^[a-zA-Z0-9_-]{1,80}$/.test(reply.user))throw Error('login')
     if(expected&&reply.user!==expected){put('auto','');account.state='guest';return false}
     account.beforeChange?.()
     const owner=get('owner'),guest=(!owner||owner===reply.user)?snapshot():null
     // 先持久化游客档归属，避免存储失败后把同一档案导入两个不同账号。
     if(!owner&&put('owner',reply.user)===false)throw Error('storage')
     if(put('auto',reply.user)===false)throw Error('storage')
     session=account.user=reply.user
     access(reply)
     let data=merge(reply.data,snapshot(),now())
     if(guest)data=merge(data,guest,now())
     install(data);changed()
     // 坏页留待同步流程处理，不能因统计不可读而把已登录账号卡在登录界面。
     try{journal.acceptStats(session,reply.clearStats)}catch(_){account.logError=true}
     account.onChange?.(expected?'auto':guest?'login':'switch')
     flush()
     return true
   }catch(_){if(gen===seq)account.state='failed';return false}
   finally{if(gen===seq)account.busy=false}
 }
 function logout(){
   account.beforeChange?.()
   seq++;pending=null;account.busy=false;account.canShare=demo
   const saved=put('auto','')!==false
   put('rescue','');put('consent','');account.user=session='';layout=parse(local('layout'))
   account.state='guest';account.onChange?.('logout')
   return saved
 }
 function start(){
   const expected=get('auto')
   return expected&&enabled?login(expected):Promise.resolve(false)
 }
 syncCrabAlbum()
 layout=parse(local('layout'))
 return Object.assign(account,{load:local,save,login,logout,start,flush,records,defeated,hasCrabMail,takeCrabMail,readLayout,saveLayout,
   fragmentBits,takeFragment,enemyCounts,defeatEnemy,enemyTimes,relicTimes,bankRelics,metBoss,meetBoss,hasQueenDrop,takeQueenDrop,runId,recordClear,clearStats:journal.stats})
}
module.exports={profile,bestKey}
