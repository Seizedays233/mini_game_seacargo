'use strict'
// 微信头像仅用于本次展示。账号身份始终由 harbor 云函数核验，头像信息不写入存档。
const ok={ok:true,message:''}
const fail=message=>({ok:false,message})
const canceled=fail('')
const retry=fail('授权超时，请重新登录')
const unsupported=fail('当前微信不支持此功能，请更新微信')
const refused=fail('未授权微信头像，可重新选择')
const privacy=fail('未确认微信隐私指引，请重试')
const granted=data=>!!data?.userInfo&&typeof data.userInfo==='object'&&!/fail|cancel|deny/i.test(data.errMsg||'')

module.exports=function identity(env,account){
 const wx=env.wx
 let generation=0,stop=null,button=null,portrait=null,loading=null
 function cancel(){
   generation++
   stop?.()
 }
 function clear(){
   cancel()
   if(loading)loading.onload=loading.onerror=null
   loading=portrait=null
 }
 function image(url,id){
   // 直接使用微信 Image，加载失败时保持默认头像，不记录带身份信息的 URL。
   if(!wx.createImage||typeof url!=='string'||!url)return
   const src=url.replace(/^http:\/\/([a-z0-9.-]+\.qlogo\.cn)\//i,'https://$1/')
   if(!/^https:\/\//i.test(src))return
   try{
     const img=loading=wx.createImage()
     img.onload=()=>{if(loading===img&&generation===id){portrait=img;loading=null}}
     img.onerror=()=>{if(loading===img)loading=null}
     img.src=src
   }catch(_){loading=null}
 }
 // 取消、超时和正常回调共用清理路径。旧窗口的授权不能完成另一轮登录。
 function wait(start,ms,failure){
   return new Promise(resolve=>{
     let done=false
     function finish(result){
       if(done)return
       done=true;stop=null
       clearTimeout(timer)
       if(button){
         try{button.hide?.()}catch(_){}
         try{button.destroy()}catch(_){}
         button=null
       }
       resolve(result)
     }
     const timer=setTimeout(()=>finish(retry),ms)
     stop=()=>finish(canceled)
     try{start(finish)}catch(_){finish(failure)}
   })
 }
 function request(name,extra={},failure=unsupported,ms=7000){
   return wait(finish=>wx[name]({...extra,success:data=>finish({ok:true,data}),fail:()=>finish(failure)}),ms,failure)
 }
 function nativeAvatar(rect){
   if(!wx.createUserInfoButton||!rect)return unsupported
   const {left,top,width,height}=rect
   if(![left,top,width,height].every(Number.isFinite)||width<=0||height<=0)return fail('请重新点击登录')
   return wait(finish=>{
     // 按钮只能覆盖画面上明确标注的登录区域，电脑微信的左右留白已由调用方计入。
     button=wx.createUserInfoButton({type:'text',text:'授权微信头像并登录',withCredentials:false,lang:'zh_CN',
       style:{left:Math.round(left),top:Math.round(top),width:Math.round(width),height:Math.round(height),
         lineHeight:Math.round(height),fontSize:Math.max(12,Math.min(18,Math.round(height*.36))),
         borderRadius:Math.round(height*.32),textAlign:'center',backgroundColor:'#69f2d2',color:'#06253b'}})
     button.onTap(data=>finish(granted(data)?{ok:true,data}:refused))
     button?.show?.()
   },60000,unsupported)
 }
 async function run(checked,rect,withAvatar,automatic){
   clear()
   const id=generation
   if(!checked)return fail('请先阅读并同意隐私保护指引')
   if(!account.enabled)return fail('微信登录尚未配置')
   if(account.demo)return ok
   if(!wx)return unsupported
   // 自动恢复只查已有许可。微信隐私指引有变、用户撤回或查询失败都返回登录页。
   if(automatic||!wx.requirePrivacyAuthorize){
     const state=await request('getPrivacySetting',{},privacy)
     if(id!==generation)return canceled
     if(!state.ok||state.data?.needAuthorization!==false)return privacy
   }else{
     const consent=await request('requirePrivacyAuthorize',{},privacy,60000)
     if(id!==generation)return canceled
     if(!consent.ok)return consent
   }
   if(!withAvatar)return ok
   const settings=await request('getSetting')
   if(id!==generation)return canceled
   let result
   if(settings.data?.authSetting?.['scope.userInfo']===true&&wx.getUserInfo){
     result=await request('getUserInfo',{withCredentials:false,lang:'zh_CN'},refused)
     if(id!==generation)return canceled
   }
   if(!granted(result?.data)){
     if(automatic)return refused
     result=await nativeAvatar(rect)
     if(id!==generation)return canceled
     if(!result.ok)return result
   }
   image(result.data.userInfo.avatarUrl,id)
   return ok
 }
 return {
   authorize:(checked,rect,withAvatar=true)=>run(checked,rect,withAvatar,false),
   // 外层已经核对账号与本地协议版本，才允许尝试恢复。
   restore:async(withAvatar=true)=>(await run(true,null,withAvatar,true)).ok,
   avatar:()=>portrait,waiting:()=>!!button,cancel,clear
 }
}
