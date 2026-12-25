// 两个网页入口共用。音乐、短音效各自遵循游戏设置，共用一个前台音频会话。
let audio,musicNode,musicGain,musicOffset=0,musicStart=0,musicEnabled=false,musicName='tide',backgrounded=document.hidden
let effectsEnabled=true,audioWanted=true,ownsSession=false,mediaOnly=false,interacted=false
let musicVolume=1,mediaSeek=null
const buffers={},activeSounds=new Set(),recent={}
function playbackSession(enable){
 // iOS 默认可能将 Web Audio 当作随响铃开关静音的环境音。仅在游戏有声时申请媒体播放。
 try{
   const session=navigator.audioSession
   if(!session)return
   if(enable&&session.type==='auto'){
     session.type='playback';ownsSession=true
   }else if(!enable&&ownsSession){
     if(session.type==='playback')session.type='auto'
     ownsSession=false
   }
 }catch(e){/* 部分浏览器仅提供只读接口，仍然可以使用普通音频输出。 */}
}
function audioPreferences(effects,score){
 const wasMuted=!audioWanted
 effectsEnabled=effects
 audioWanted=effects||score
 if(!effects)stopSounds()
 if(!audioWanted)playbackSession(false)
 else if(wasMuted)unlock()
}
// 缺少 AudioContext 时使用原生媒体播放。同一首配乐复用元素，避免反复触摸叠加音轨。
const mediaSounds=new Map(),failedScores=new Set()
let mediaTrack,mediaName
function playMediaTrack(){
 if(!mediaTrack){mediaTrack=new Audio();mediaTrack.loop=true}
 if(mediaName!==musicName){
   mediaName=musicName
   mediaTrack.src='data:audio/mpeg;base64,'+musicTracks[mediaName]
 }
 if(mediaSeek!=null){try{mediaTrack.currentTime=mediaSeek}catch(e){}mediaSeek=null}
 mediaTrack.volume=musicVolume
 if(mediaTrack.paused)mediaTrack.play()?.catch(()=>{}) // 若被拦截，下一次真实手势会重试。
}
function playMediaSound(k,cue){
 let el=mediaSounds.get(k)
 if(!el){
   if(mediaSounds.size>=12){
     const first=mediaSounds.keys().next().value
     mediaSounds.get(first).pause();mediaSounds.delete(first)
   }
   el=new Audio('data:audio/wav;base64,'+tones[k])
 }else{
   mediaSounds.delete(k)
   el.currentTime=0
 }
 mediaSounds.set(k,el)
 el.volume=cue?.volume??1
 el.playbackRate=cue?.pitch??1
 el.play()?.catch(()=>{})
}
function clip(key){
 if(buffers[key])return buffers[key]
 // 生成器固定写入 44 字节的单声道 PCM 头。按各音效的实际采样率播放。
 const raw=atob(tones[key]),rate=raw.charCodeAt(24)+256*raw.charCodeAt(25)
 const buf=audio.createBuffer(1,(raw.length-44)/2,rate),samples=buf.getChannelData(0)
 for(let j=0;j<samples.length;j++){
   const n=raw.charCodeAt(44+j*2)|(raw.charCodeAt(45+j*2)<<8)
   samples[j]=(n>=32768?n-65536:n)/32768
 }
 return buffers[key]=buf
}
// 长曲异步解码。并发请求同一首时共享一次解码，完成时重新核对播放状态。
const decoding=new Set()
let lastScore
function loadScore(name){
 if(buffers[name]||decoding.has(name))return
 decoding.add(name)
 const raw=atob(musicTracks[name]),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 const failed=e=>{
   if(!decoding.delete(name))return
   console.warn('改用媒体元素播放配乐',name,e)
   failedScores.add(name)
   if(name===musicName&&musicEnabled)music(true)
 }
 try{
   audio.decodeAudioData(bytes.buffer,buffer=>{
     decoding.delete(name)
     // 快速跳过开场后，迟到的解码不能抢播。六首立体声全留在内存会占用上百 MB。
     if(name!==musicName)return
     for(const key of Object.keys(musicTracks))if(key!==lastScore)delete buffers[key]
     buffers[name]=buffer
     if(musicEnabled&&!document.hidden&&!backgrounded&&!musicNode)music(true)
   },failed)?.catch(failed)
 }catch(e){failed(e)}
}
function music(enabled,trackName=musicName,cue){
 // 片内跳句时重定位。手势解锁和异步解码回调只续播，不重复定位。
 const changed=trackName!==musicName||cue?.offset!=null
 const oldVolume=musicVolume
 if(cue||changed)musicVolume=cue?.volume??1
 musicName=trackName
 musicEnabled=enabled
 const play=enabled&&!document.hidden&&!backgrounded
 if(changed)mediaSeek=cue?.offset??null
 if(!audio&&!mediaOnly){
   if(changed)musicOffset=cue?.offset??0
   // 已登录的玩家可能直接回到主页。能自动播放就直接开始，否则由首个按键或触摸解锁。
   if(play&&trackName==='harbor')unlock(false)
   return
 }
 try{
   if(mediaTrack&&(changed||!play)){
     mediaTrack.pause()
     if(changed)mediaTrack.currentTime=0
   }
   if(musicNode&&(changed||!play)){
     const now=audio.currentTime,gain=musicGain.gain
     musicOffset=(musicOffset+now-musicStart)%musicNode.buffer.duration
     gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now)
     gain.linearRampToValueAtTime(0,now+.09)
     musicNode.stop(now+.09);musicNode=musicGain=null
   }
   if(changed)musicOffset=cue?.offset??0
   if(play&&musicNode&&oldVolume!==musicVolume){
     const now=audio.currentTime,g=musicGain.gain
     g.cancelScheduledValues(now);g.setValueAtTime(g.value,now)
     g.linearRampToValueAtTime(musicVolume,now+.045)
   }
   if(play&&!musicNode){
     if(mediaOnly||failedScores.has(musicName))return playMediaTrack()
     if(!buffers[musicName])return loadScore(musicName)
     lastScore=musicName
     const node=audio.createBufferSource(),gain=audio.createGain()
     node.buffer=buffers[musicName];node.loop=true;node.connect(gain);gain.connect(audio.destination)
     node.onended=()=>{node.disconnect();gain.disconnect()}
     musicStart=audio.currentTime
     gain.gain.setValueAtTime(0,musicStart);gain.gain.linearRampToValueAtTime(musicVolume,musicStart+(musicName==='harbor'?.28:.065))
     node.start(0,musicOffset);musicNode=node;musicGain=gain
   }
 }catch(e){console.warn('无法播放配乐',musicName,e)}
}
function musicBlocked(){
 if(!musicEnabled)return false
 if(mediaOnly||failedScores.has(musicName))return !mediaTrack||mediaTrack.paused
 return audio?.state!=='running'
}
function unlock(gesture=true){
 if(document.hidden)return
 if(gesture){
   // iOS 回到本页时可能只收到触摸，没有 focus。
   backgrounded=false
   interacted=true
 }
 if(backgrounded||!audioWanted)return
 // 自动登录时不抢占其他应用的音频。首次操作后，前后台切换也恢复只开音效的会话。
 if(interacted)playbackSession(true)
 if(!mediaOnly&&(!audio||audio.state==='closed')){
   musicNode=musicGain=null
   activeSounds.clear()
   try{audio=new (window.AudioContext||window.webkitAudioContext)()}
   catch(e){audio=null;mediaOnly=true}
 }
 // 不等待按下时可能一直挂起的 resume，抬手时必须在手势回调内同步重试。
 try{
   if(audio&&audio.state!=='running'){
     audio.resume()?.catch(()=>{})
     if(gesture?.type==='touchend'){
       const pulse=audio.createBufferSource()
       pulse.buffer=audio.createBuffer(1,1,audio.sampleRate)
       pulse.connect(audio.destination);pulse.onended=()=>pulse.disconnect();pulse.start(0)
     }
   }
 }catch(e){console.warn('等待下一次触摸恢复音频',e)}
 if(musicEnabled&&!musicNode)music(true)
}
function wake(){
 if(document.hidden)return
 backgrounded=false
 if(audio||mediaOnly||musicEnabled)unlock(false)
}
function stopSounds(){
 for(const node of activeSounds){try{node.stop();node.disconnect()}catch(e){}}
 activeSounds.clear()
 for(const el of mediaSounds.values())el.pause()
}
function stopSound(k){
 mediaSounds.get(k)?.pause()
 for(const node of activeSounds)if(node.buffer===buffers[k])node.stop()
}
function hush(){
 backgrounded=true
 music(musicEnabled)
 stopSounds()
 playbackSession(false)
}
function sound(k,cue){
 if(!effectsEnabled||(!audio&&!mediaOnly)||document.hidden||backgrounded||!tones[k])return
 try{
   if(!cue&&(k==='clear'||k==='lose'||k==='horn')){
     musicOffset=0
     if(mediaTrack?.paused)mediaTrack.currentTime=0
   }
   const t=performance.now()/1000
   if(t-recent[k]<(k==='attack'||k==='hurt'||k==='barrage'?.135:.035))return
   recent[k]=t
   if(mediaOnly)return playMediaSound(k,cue)
   // 中断期间音频时钟会停住，避免恢复时把积压的射击声一次放完。
   if(audio.state!=='running'&&activeSounds.size)stopSounds()
   if(activeSounds.size>=12){
     const old=activeSounds.values().next().value
     old.stop();activeSounds.delete(old)
   }
   const node=audio.createBufferSource()
   node.buffer=clip(k)
   const gain=cue?audio.createGain():null
   if(gain){
     node.playbackRate.value=cue.pitch;gain.gain.value=cue.volume
     node.connect(gain);gain.connect(audio.destination)
   }else node.connect(audio.destination)
   node.onended=()=>{activeSounds.delete(node);node.disconnect();gain?.disconnect()}
   node.start();activeSounds.add(node)
 }catch(e){console.warn('无法播放音效',k,e)}
}
