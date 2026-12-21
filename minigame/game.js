'use strict'
// 微信小游戏入口。无需 DOM，无网络请求，不调用生产广告。
const createPort=require('./port')
const canvas=wx.createCanvas()
let track=null,musicName='tide',hidden=false,unlocked=false,wantMusic=false,playing=false
const effects=new Map(),recent={}
function channel(k,loop=false){
 if(!wx.createInnerAudioContext)return null
 let a
 try{
   try{a=loop?wx.createInnerAudioContext():wx.createInnerAudioContext({useWebAudioImplement:true})}
   catch(e){a=wx.createInnerAudioContext()}
   a.loop=loop;a.src='audio/'+k+'.wav';return a
 }catch(e){if(a&&a.destroy)a.destroy();return null}
}
function music(enabled,trackName=musicName){
 wantMusic=enabled
 if(trackName!==musicName){
   const old=track
   musicName=trackName;track=null;playing=false
   if(old){try{old.stop()}catch(e){}try{old.destroy()}catch(e){}}
 }
 try{
   if(!enabled||hidden||!unlocked){
     if(track&&playing)track.pause()
     playing=false
   }else if(!playing){
     if(!track){
       const next=track=channel(musicName,true)
       if(next&&next.onError)next.onError(()=>{if(track===next)playing=false})
     }
     if(track){track.play();playing=true}
   }
 }catch(e){playing=false}
}
function sound(k){
 if(hidden||!unlocked)return
 try{
   const now=Date.now()
   if(now-recent[k]<(k==='attack'||k==='hurt'||k==='barrage'?135:35))return
   recent[k]=now
   if(['lose','clear','horn'].includes(k)&&track&&!playing)track.stop()
   let a=effects.get(k)
   if(a){effects.delete(k);a.stop()}
   else {
     if(effects.size>=10){
       const first=effects.keys().next().value,old=effects.get(first)
       effects.delete(first);old.stop();old.destroy()
     }
     a=channel(k)
   }
   if(a){effects.set(k,a);a.play()}
 }catch(e){}
}
const env={
 layer(width,height){
   if(wx.createOffscreenCanvas){
     try{return wx.createOffscreenCanvas({type:'2d',width,height})}catch(e){}
   }
   return wx.createCanvas()
 },
 image(path,done){
   if(!wx.createImage)return
   const img=wx.createImage()
   img.onload=()=>done(img)
   img.onerror=()=>console.warn('无法加载本地美术',path)
   img.src=path
 },
 read(k){try{return wx.getStorageSync(k)}catch(e){}},
 write(k,v){try{wx.setStorageSync(k,v)}catch(e){}},
 vibrate(){if(wx.vibrateShort)wx.vibrateShort({type:'light',fail(){}})},
 sound,music,reward:require('./reward')(wx)
}
const port=createPort(canvas,env)
function layout(){
 const v=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
 const w=v.windowWidth,h=v.windowHeight,sa=v.safeArea||{}
 let t=sa.top||0
 try{const a=wx.getMenuButtonBoundingClientRect();if(a&&a.bottom>0&&a.bottom<h/4)t=Math.max(a.bottom,t)}catch(e){}
 port.resize(w,h,v.pixelRatio,t,Math.max(0,h-(sa.bottom||h)))
}
layout()
function bind(fn,method,cancel=false){
 fn(e=>{if(method==='down'&&!unlocked){unlocked=true;if(wantMusic)music(true)}
   const a=e.changedTouches||e.touches||[]
   for(let i=0;i<a.length;i++){const q=a[i];port[method](q.identifier,q.clientX==null?q.pageX:q.clientX,q.clientY==null?q.pageY:q.clientY,cancel)}
 })
}
bind(wx.onTouchStart,'down');bind(wx.onTouchMove,'motion');bind(wx.onTouchEnd,'up');bind(wx.onTouchCancel,'up',true)
if(wx.onWindowResize)wx.onWindowResize(layout)

wx.onHide(()=>{hidden=true;port.pause();music(false);for(const a of effects.values()){try{a.stop()}catch(e){}}})
wx.onShow(()=>{hidden=false})
function frame(){if(!hidden)port.frame(Date.now());requestAnimationFrame(frame)}
requestAnimationFrame(frame)
