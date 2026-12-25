'use strict'
// 原片用的两首配乐和短音已经随游戏发布。跟随分镜时钟调度，跳句不补播，后台不留定时器。
const effects={
 intro:[
   [.25,'horn',-7.5],[3.97,'receiver',-8],[10.09,'shadowPass',-4,.89],[10.43,'cameraSink',-.25],
   [11.6,'lurePing',-5,.85],[11.88,'lurePing',-14,.85],[15.635,'pierBell',1.5,1.25],
   [15.65,'impact',2,.83],[19.36,'receiver',-8,.95],[22.61,'dash',-4,.92],[22.76,'cameraSink',2.5,1.06],
   [23.74,'ready',-4.2,.94]
 ],
 home:[
   [0,'cameraSink',-4,.79],[.02,'receiver',-2.6,.96],[2.55,'shadowPass',-9,.68],
   [6.39,'load',-4,.87,.09],[6.59,'baitGlow',1,.77],[6.79,'lurePing',-3,1.08],
   [7.4,'lurePing',1,1.24],[7.63,'baitGlow',-6,1.1],[9.83,'cameraSink',-7,.77],
   [12.02,'sigh',-3,.86],[12.99,'pierBell',-3,.98],[16.11,'receiver',-6],
   [23.8,'pierBell',-7,.83],[26.51,'receiver',-4.3,.93],[29.26,'receiver',-6,1.04],
   [33.615,'horn',-3.5],[39.37,'cameraSink',-3.5,.69],[40.33,'baitGlow',-6,1.46],
   [41.01,'pop',-11,1.13],[42.29,'sigh',-3.5,.79],[43.07,'pop',-13,.78]
 ],
 ending:[
   [0,'shadowPass',-4,.8],[.08,'cameraSink',1.3,.9],[4.08,'reelWind',-6,.82],
   [6.65,'shutter',3.8],[10.81,'pierBell',-.6],[22.585,'cameraSink',-3,1.12,.6],
   [27.77,'impact',-1,.77],[32.35,'pierBell',3.6],[36.5,'load',-3,.94,.074],
   [39.805,'net',-12,1.15,.29],[44,'impact',3,.76],[44.022,'load',1,1.12,.078],
   [45.09,'shadowPass',-5,.94],[45.26,'cameraSink',1,.91],[48.12,'shutter',4]
 ]
}
for(let i=0;i<3;i++){
 const at=35.7+i*.64
 effects.home.push([at,'lurePing',-1.4+i*.75,.94+i*.043],[at+.064,'baitGlow',-4+i*.5,.76+i*.025])
}
for(const [at,pitch] of [[16,1.22],[18.2,1.08],[20.4,1.15],[24.35,.97],[27.7,.81]]){
 effects.ending.push([at-.026,'load',-3.5,pitch,.105/pitch],[at-.04,'gillVent',-10,.93*pitch,.165/pitch])
}
const fade=x=>Math.max(0,Math.min(1,x))
function bed(id,t){
 if(id==='intro')return ['harbor',t,.8*fade(t/.52)*fade((26-t)/1.02)*(1-.38*fade((t-9.64)/1.2)*fade((15.45-t)/.9))]
 if(id==='home'){
   const deep=Math.max(fade((7.66-t)/1.4),fade((t-9.87)/.5)*fade((13.55-t)/.85),fade((t-39.23)/1.06))
   const horn=fade((t-32.88)/.67)*fade((36.6-t)/1.1)
   return ['harbor',t+3,.83*fade(t/.65)*fade((45-t)/1.54)*(1-.35*deep)*(1-.4*horn)]
 }
 if(t<10.72)return ['memory',t,fade(t/.18)*fade((10.98-t)/1.58)]
 if(t<44.91)return ['harbor',t-10.72,.8*fade((t-10.72)/.74)*fade((45.24-t)/1.36)]
 return ['memory',t-44.91,fade((t-44.91)/.56)*fade((49-t)/1.12)]
}
module.exports=function cinemaSound(s,env){
 let current,previous=-1,paused=false,track,enabled,level,events,spans,cursor
 const playing=new Map()
 function hush(){
   for(const key of playing.keys())env.stopSound?.(key)
   playing.clear()
 }
 function pause(){
   if(!current||paused)return
   paused=true
   hush()
   env.music?.(false,track)
 }
 function stop(){
   if(!current)return
   hush()
   env.music?.(false,track,{offset:0,volume:1})
   current=track=events=spans=null
   previous=-1;paused=false
 }
 function tick(id,t,script){
   if(t<0)return
   const first=current!==id
   if(first){
     stop()
     current=id
     events=effects[id].slice()
     spans=[]
     for(const row of script){
       const beats=row.beats
       if(!beats?.length)continue
       for(const {at,key} of beats)events.push([row.t+at,key,4])
       spans.push([row.t+beats[0].at,row.t+beats[beats.length-1].at+.135])
     }
     events.sort((a,b)=>a[0]-b[0])
   }
   const seek=first||t<previous||t-previous>.35
   if(seek){
     hush();cursor=0
     const from=first&&t<=.12?0:t-1e-6
     while(cursor<events.length&&events[cursor][0]<from)cursor++
   }
   const [song,offset,gain]=bed(id,t)
   let voice=0
   for(const [a,b] of spans)voice=Math.max(voice,fade((t-a+.22)/.22)*fade((b+.41-t)/.41))
   // 微信短音最大音量为 1，原片提亮人声的余量由背景音乐让出。
   const volume=Math.round(gain*(1-.48*voice)*32)/32
   const move=seek||paused||track!==song||enabled!==s.music
   if(move||enabled&&level!==volume){
     track=song;enabled=s.music;level=volume
     env.music?.(enabled,track,{offset:move?offset:undefined,volume})
   }
   previous=t;paused=false
   for(const [key,end] of playing)if(!s.sound||end<=t){
     env.stopSound?.(key);playing.delete(key)
   }
   while(cursor<events.length&&events[cursor][0]<=t+1e-6){
     const [at,key,db,pitch=1,span=Infinity]=events[cursor++]
     if(!s.sound||t>=at+span)continue
     env.sound?.(key,{volume:Math.min(1,10**((db-1)/20)),pitch})
     playing.set(key,at+span)
   }
 }
 return {tick,pause,stop,get active(){return !!current}}
}
