'use strict'
// 仅在独立小游戏有激励视频单元后填写。正式版未配置时只提供安全屋重试。
const unitId=''
function createReward(wx){
 let dev=false
 try{dev=wx.getAccountInfoSync().miniProgram.envVersion==='develop'}catch(_){}
 if(!unitId||!wx.createRewardedVideoAd)return {type:dev?'demo':'none'}
 let ad=null,busy=false
 return {type:'video',play(done){
   if(busy){done(false,true);return}
   busy=true;let settled=false,showing=false
   function close(e){finish(!!(e&&e.isEnded===true),false)}
   function error(){if(showing)finish(false,true)}
   function finish(ok,failed){
     if(settled)return
     settled=true;busy=false
     if(ad&&ad.offClose)ad.offClose(close)
     if(ad&&ad.offError)ad.offError(error)
     done(ok,failed)
   }
   try{
     if(!ad)ad=wx.createRewardedVideoAd({adUnitId:unitId})
     ad.onClose(close);ad.onError(error)
     Promise.resolve().then(()=>ad.show()).catch(()=>ad.load().then(()=>ad.show()))
       .then(()=>{showing=true}).catch(()=>finish(false,true))
   }catch(_){finish(false,true)}
 }}
}
module.exports=createReward
