'use strict'
const {name:gameName}=require('./brand')
const config=require('./product')
const {capture,restore,valid}=require('./rescue-snapshot')
const limit=4*60*60*1000,lifetime=15*60*1000
module.exports=function rescue(s,env,refill){
 const a=s.account,wx=env.wx,demo=a.demo
 const enabled=demo||!!(config.groupRevival&&wx?.shareAppMessage&&wx?.getGroupEnterInfo)
 const state={demo,phase:'',enabled}
 let issued=null,step=0,usedAt=Number(a.get('rescued'))||0
 function eligible(){
   if(s.challenge||!enabled||s.mode!=='lost'||s.revives>=2||s.adBusy||a.busy)return false
   if(!demo)return !!a.user&&a.canShare
   return !usedAt||a.now()-usedAt>=limit
 }
 function discard(){
   step++;state.phase=''
   if(issued){a.put('rescue','');issued=null}
 }
 function back(){
   if(state.phase==='claim')return
   discard()
   s.adStatus=''
 }
 function busy(){return ['request','claim'].includes(state.phase)}
 function fail(reason){
   if(reason==='LIMIT')a.canShare=false
   discard()
   s.adStatus=reason==='GROUP'?'请从本次群卡片进入':'分享暂不可用，请选择其他方式'
 }
 async function begin(){
   if(!eligible()||state.phase)return
   s.adStatus='';state.phase='request'
   const request=++step,player=s.p,user=a.user
   try{
     const reply=demo?{ok:true,ticket:'trial-'+a.now().toString(36)+'-'+request}:await a.request('ticket',{user})
     if(request!==step||s.p!==player||user!==a.user)return
     if(!reply.ok||!reply.ticket)return fail(reply.reason)
     const snapshot=capture(s)
     if(!snapshot)return fail('INVALID')
     issued={user,ticket:reply.ticket,at:a.now(),snapshot}
     if(!demo&&a.put('rescue',JSON.stringify(issued))===false)return fail('UNAVAILABLE')
     state.phase=demo?'card':'waiting'
     if(!demo){
       wx.showShareMenu?.({withShareTicket:true,fail(){}})
       wx.shareAppMessage({title:gameName+' · 一起潜入青屿港',query:'rescue='+reply.ticket,
         fail:()=>{if(step===request&&state.phase==='waiting')back()}})
     }
   }catch(_){if(step===request)fail('UNAVAILABLE')}
 }
 // 只有从同一张群卡片重入才核销。普通返回、取消、他人点卡、重复回调均不发放奖励。
 async function enter(options,cold=false){
   const token=options?.query?.rescue
   if(!enabled||!token||busy()||s.adBusy||(!demo&&Number(options.scene)!==1044))return false
   let item=issued
   if(!demo&&cold&&!item){try{item=JSON.parse(a.get('rescue')||'null')}catch(_){}}
   if(!item||item.ticket!==token||item.user!==a.user||(!demo&&!a.user))return false
   const sameRun=item===issued&&s.mode==='lost'&&s.revives<2
   if(!sameRun&&(!cold||!['intro','ready'].includes(s.mode)))return false
   // 本地试用群卡只在签发它的这局原地复活，不反序列化地图与扩容弹匣。
   const localRun=demo&&sameRun&&!!s.rogue&&item.snapshot.level===s.level
   if(a.now()-item.at>=lifetime||(!localRun&&!valid(s,item.snapshot))){a.put('rescue','');fail('TICKET');return false}
   state.phase='claim'
   const request=++step,player=s.p
   try{
     if(demo){
       usedAt=Math.max(usedAt,Number(a.get('rescued'))||0)
       if(!sameRun||!eligible()){discard();return false}
       usedAt=a.now()
       a.put('rescued',usedAt)
     }else{
       const group=await a.timed(new Promise((resolve,reject)=>wx.getGroupEnterInfo({success:r=>resolve(r.cloudID),fail:reject})))
       if(request!==step||player!==s.p||item.user!==a.user)return false
       if(!group)throw Error('GROUP')
       const reply=await a.request('redeem',{user:a.user,ticket:token,group})
       if(request!==step||player!==s.p)return false
       if(!reply?.ok){fail(reply?.reason);return false}
       a.canShare=false
     }
     if(!sameRun&&!restore(s,item.snapshot))return false
     a.put('rescue','')
     discard();refill()
     return true
   }catch(_){if(step===request)fail('GROUP');return false}
   finally{if(step===request)state.phase=''}
 }
 function tapCard(){
   if(state.phase==='card'&&demo&&issued)return enter({query:{rescue:issued.ticket}})
 }
 return Object.assign(state,{begin,back,discard,eligible,enter,tapCard,busy})
}
