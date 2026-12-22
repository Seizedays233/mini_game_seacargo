'use strict'
const assert=require('node:assert/strict')
const identity=require('../minigame/identity')
const {profile}=require('../minigame/profile')
const area={left:591.35,top:465.78,width:256.4,height:45.7}
const avatarUrl='https://thirdwx.qlogo.cn/example/0'
const info={userInfo:{avatarUrl,nickName:'仅用于模拟微信昵称'}}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function setup(){
 const calls=[],images=[],buttons=[],auth={},writes=new Map()
 const wx={
   requirePrivacyAuthorize(o){calls.push('privacy');o.success({})},
   getPrivacySetting(o){calls.push('check');o.success({needAuthorization:false})},
   getSetting(o){calls.push('grants');o.success({authSetting:auth})},
   getUserInfo(o){calls.push('profile');assert.equal(o.withCredentials,false);o.success(info)},
   createUserInfoButton(params){
     calls.push('button')
     const button={params,onTap(fn){this.tap=fn},show(){this.shown=true},hide(){this.shown=false},destroy(){this.destroyed=true}}
     buttons.push(button)
     return button
   },
   createImage(){const image={};images.push(image);return image},
   getPhoneNumber(){calls.push('forbidden')}
 }
 const env={wx,read:k=>writes.get(k),write:(k,v)=>{writes.set(k,v);return true},
   async cloud(event){
     calls.push(event.action)
     const body=JSON.stringify(event)
     assert(!body.includes(avatarUrl)&&!body.includes(info.userInfo.nickName))
     return {ok:true,user:'test_user',data:event.data}
   }}
 const account=profile(env)
 const ui=identity(env,account)
 return {wx,calls,images,buttons,auth,writes,account,ui}
}
async function check(){
 {
   const {wx,calls,ui}=setup()
   assert.equal((await ui.authorize(false,area)).ok,false)
   assert.equal((await identity({wx},{enabled:false}).authorize(true,area)).ok,false)
   assert.equal((await identity({wx},{enabled:true,demo:true}).authorize(true,area)).ok,true)
   assert.deepEqual(calls,[])
   wx.requirePrivacyAuthorize=o=>o.fail({})
   assert.equal((await ui.authorize(true,area)).ok,false)
   assert.deepEqual(calls,[])
   wx.getPrivacySetting=o=>o.success({needAuthorization:true})
   assert.equal(await ui.restore(),false)
   assert.deepEqual(calls,[])
 }
 {
   const {ui,buttons,calls,images,writes,account}=setup()
   const pending=ui.authorize(true,area)
   await tick()
   assert(ui.waiting())
   const b=buttons[0],style=b.params.style
   assert(b.shown&&b.params.text.includes('授权微信头像'))
   assert.equal(b.params.withCredentials,false)
   assert.deepEqual([style.left,style.top,style.width,style.height],[591,466,256,46])
   b.tap({...info,errMsg:'getUserInfo:fail auth deny'})
   assert.equal((await pending).ok,false)
   assert(!b.shown&&b.destroyed&&!ui.waiting()&&!account.user)
   assert.equal(images.length,0)
   const retry=ui.authorize(true,area)
   await tick()
   buttons[1].tap(info)
   assert((await retry).ok)
   assert.deepEqual(calls,['privacy','grants','button','privacy','grants','button'])
   assert.equal(ui.avatar(),null)
   assert.equal(images[0].src,avatarUrl)
   images[0].onload()
   assert.equal(ui.avatar(),images[0])
   assert(await account.login())
   assert(await account.flush())
   assert.equal(account.user,'test_user')
   const all=JSON.stringify([...writes])
   assert(!all.includes(avatarUrl)&&!all.includes(info.userInfo.nickName))
   ui.clear();account.logout()
   assert(!ui.avatar()&&!account.user&&!calls.includes('forbidden'))
 }
 {
   const {ui,buttons,images,auth,calls}=setup()
   const pending=ui.authorize(true,area)
   await tick()
   ui.cancel()
   assert.equal((await pending).ok,false)
   assert(buttons[0].destroyed)
   buttons[0].tap(info)
   assert(!ui.avatar()&&images.length===0)
   calls.length=0
   assert.equal(await ui.restore(),false)
   assert.deepEqual(calls,['check','grants'])
   auth['scope.userInfo']=true
   calls.length=0
   assert(await ui.restore())
   assert.deepEqual(calls,['check','grants','profile'])
   const stale=images[0].onload
   ui.clear();stale()
   assert.equal(ui.avatar(),null)
   calls.length=0
   assert((await ui.authorize(true,area,false)).ok)
   assert(await ui.restore(false))
   assert.deepEqual(calls,['privacy','check'])
 }
 {
   const {ui,wx,buttons,calls}=setup()
   let delayed
   wx.requirePrivacyAuthorize=o=>{delayed=o}
   const pending=ui.authorize(true,area)
   ui.cancel();delayed.success({})
   assert.equal((await pending).ok,false)
   assert.deepEqual(calls,[])
   delete wx.requirePrivacyAuthorize
   delete wx.createUserInfoButton
   assert.equal((await ui.authorize(true,area)).ok,false)
   assert.equal(buttons.length,0)
 }
 {
   // 仅在本次测试进程提供云环境配置。由 profile 使用正式 wx.cloud 调用路径。
   const product=require('../minigame/product'),envId=product.cloudEnv
   const {wx,auth,calls,writes}=setup(),requests=[]
   auth['scope.userInfo']=true
   wx.getAccountInfoSync=()=>({miniProgram:{envVersion:'release'}})
   wx.cloud={
     init(options){requests.push(options)},
     async callFunction({name,data}){
       requests.push({name,data})
       return {result:{ok:true,user:'cloud_user',data:data.data}}
     }
   }
   try{
     product.cloudEnv='test-only'
     const env={wx,read:k=>writes.get(k),write:(k,v)=>{writes.set(k,v);return true}}
     const account=profile(env),ui=identity(env,account)
     assert(account.enabled&&!account.demo)
     assert((await ui.authorize(true,area)).ok)
     assert.deepEqual(calls,['privacy','grants','profile'])
     assert.deepEqual(requests,[])
     assert(await account.login()&&await account.flush())
     assert.equal(account.user,'cloud_user')
     assert.deepEqual(requests[0],{env:'test-only',traceUser:false})
     assert.deepEqual(requests[1],{name:product.cloudFunction,data:{action:'login'}})
     assert.equal(requests[2].data.action,'sync')
     assert(!JSON.stringify(requests).includes(avatarUrl))
   }finally{product.cloudEnv=envId}
 }
 console.log('PASS 微信头像授权、原生按钮、拒绝重试、自动恢复、退出、默认头像与账号隔离（模拟接口）')
}
check().catch(error=>{console.error(error);process.exitCode=1})
