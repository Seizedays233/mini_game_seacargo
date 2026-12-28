'use strict'
// 微信小游戏入口。正式服务需在 product.js 和 reward.js 中单独配置。
const createPort=require('./port')
const canvas=wx.createCanvas()
let track=null,musicName='tide',hidden=false,unlocked=false,wantMusic=false,playing=false
let musicOffset=0,musicVolume=1
const effects=new Map(),recent={}
function channel(k,loop=false){
 if(!wx.createInnerAudioContext)return null
 let a
 try{
   try{a=loop?wx.createInnerAudioContext():wx.createInnerAudioContext({useWebAudioImplement:true})}
   catch(e){a=wx.createInnerAudioContext()}
   if(loop&&musicOffset>0)a.startTime=musicOffset
   a.loop=loop;a.src='audio/'+k+(loop?'.mp3':'.wav');return a
 }catch(e){if(a&&a.destroy)a.destroy();return null}
}
function music(enabled,trackName=musicName,cue){
 wantMusic=enabled
 if(trackName!==musicName||cue?.offset!=null){
   musicOffset=cue?.offset??0;musicVolume=cue?.volume??1
   const old=track
   musicName=trackName;track=null;playing=false
   if(old){try{old.stop()}catch(e){}try{old.destroy()}catch(e){}}
 }
 try{
   if(cue&&musicVolume!==cue.volume){
     musicVolume=cue.volume
     if(track)track.volume=musicVolume
   }
   if(!enabled||hidden||(!unlocked&&musicName!=='harbor')){
     if(track&&playing)track.pause()
     playing=false
   }else if(!playing){
     if(!track){
       const next=track=channel(musicName,true)
       // 真机可能在跳过片头、切后台后才通知播放开始，旧曲回调不能影响新曲。
       next?.onPlay?.(()=>{
         if(track===next&&(hidden||!wantMusic)){playing=false;try{next.pause()}catch(e){}}
       })
       next?.onError?.(()=>{
         if(track!==next)return
         track=null;playing=false
         try{next.destroy()}catch(e){}
       })
     }
     if(track){track.volume=musicVolume;playing=true;track.play()}
   }
 }catch(e){playing=false}
}
function sound(k,cue){
 if(hidden||!unlocked)return
 try{
   const now=Date.now()
   if(now-recent[k]<(k==='attack'||k==='hurt'||k==='barrage'?135:35))return
   recent[k]=now
   if(!cue&&['lose','clear','horn'].includes(k)&&track&&!playing)track.stop()
   let a=effects.get(k)
   if(a){effects.delete(k);a.stop()}
   else {
     if(effects.size>=10){
       const first=effects.keys().next().value,old=effects.get(first)
       effects.delete(first);old.stop();old.destroy()
     }
     a=channel(k)
   }
   if(a){
     effects.set(k,a)
     a.volume=cue?.volume??1
     // 复用短音时也要恢复原速，避免过场里的慢放影响下一关。
     try{if('playbackRate' in a)a.playbackRate=cue?.pitch??1}catch(e){}
     a.play()
   }
 }catch(e){}
}
const input=require('./wechat-input').createInput(wx,()=>{
 unlocked=true
 if(wantMusic&&!playing)music(true)
})
const env={
 wx,lobby:true,desktop:input.desktop,
 rangeInput(title,initial=''){
   return new Promise(resolve=>{
     if(!wx.showModal)return resolve(null)
     try{
       wx.showModal({title,editable:true,content:initial,
         placeholderText:title.includes('码')?'粘贴 SH1- 开头的配装码':'输入配装名称，最多 12 字',
         success:r=>resolve(r.confirm&&typeof r.content==='string'?r.content:null),
         fail:()=>resolve(null)})
     }catch(_){resolve(null)}
   })
 },
 copyText(text){
   return new Promise(resolve=>{
     if(!wx.setClipboardData)return resolve(false)
     wx.setClipboardData({data:text,success:()=>resolve(true),fail:()=>resolve(false)})
   })
 },
 layer(width,height){
   if(wx.createOffscreenCanvas){
     try{return wx.createOffscreenCanvas({type:'2d',width,height})}catch(e){}
   }
   return wx.createCanvas()
 },
 image(path,done){
   if(!wx.createImage)return done(null)
   const img=wx.createImage()
   img.onload=()=>done(img)
   img.onerror=()=>{console.warn('无法加载本地美术',path);done(null)}
   img.src=path
 },
 read(k){try{return wx.getStorageSync(k)}catch(e){}},
 write(k,v){try{wx.setStorageSync(k,v);return true}catch(e){return false}},
 vibrate(type='light'){if(wx.vibrateShort)wx.vibrateShort({type,fail(){}})},
 stopSound(k){try{effects.get(k)?.stop()}catch(e){}},
 sound,music,reward:require('./reward')(wx)
}
const port=createPort(canvas,env)
input.connect(port)
wx.onHide(()=>{hidden=true;input.hide();music(wantMusic);for(const a of effects.values()){try{a.stop()}catch(e){}}})
const starting=port.start(wx.getLaunchOptionsSync?wx.getLaunchOptionsSync():{})
wx.onShow(options=>{
 hidden=false;input.show()
 if(wantMusic)music(true)
 starting.then(()=>port.enter(options))
})
function frame(){if(!hidden)port.frame(Date.now());requestAnimationFrame(frame)}
requestAnimationFrame(frame)
