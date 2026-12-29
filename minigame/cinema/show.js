'use strict'
const film=require('./player'),files=require('./files'),makeAudio=require('./sound')

// 只在出航和靠泊的空档接管时钟。角色、掉落、氧气和记录仍归原航程。
module.exports=function createCinema(s,env,c,{label,box,register,clear}){
 const audio=makeAudio(s,env)
 let images={},job=null,run=null
 // 藏品柜和好友卡可先于尾声打开。共用这一份解码结果，未访问时不占用额外内存。
 let loadingShot=false
 function shot5(){
   if(!env.image)return null
   if(images.shot5===undefined&&!loadingShot){
     loadingShot=true
     env.image(files.shot5,img=>{loadingShot=false;images.shot5=img||null})
   }
   return images.shot5
 }
 function warm(clip){
   if(job===clip)return
   job=clip
   const keys=film.assets[clip]
   for(const id of Object.keys(images))if(!keys.includes(id))delete images[id]
   for(const id of keys)if(!images[id]){
     if(id==='shot5'){shot5();continue}
     env.image(files[id],img=>{if(img&&film.assets[job]?.includes(id))images[id]=img})
   }
 }
 function prepare(retry=false){
   stop()
   const clip=s.level===4?'home':s.level===9?'ending':s.level===0?'intro':''
   if(!clip||s.challenge||s.replay||env.tutorial||!env.image||env.finalePreview||s.mode==='play')return
   if(clip==='intro'&&(retry||s.atBossGate||s.dockPreview||s.previewBoss))return
   warm(clip)
   if(clip==='intro')start(clip)
 }
 function start(clip,at=0){
   stop()
   warm(clip)
   run={clip,at,time:0,wait:0,auto:true,held:false}
   clear()
 }
 function ready(){
   return run&&(run.clip==='intro'?(s.mode==='ready'||s.mode==='intro'):s.mode==='win'&&s.clock-s.screenStart>=run.at)
 }
 function stop(){
   if(!run)return
   run=null;audio.stop()
 }
 function finish(seen=true){
   const first=run.clip==='intro'
   stop();clear()
   if(first)s.finishOpening(seen)
   else{
     // 实际结束时间才结算音效，跳句/暂停/重温不会重跑关卡奖励。
     s.skipFinale()
     s.refreshMusic()
   }
 }
 function loaded(){return film.assets[run.clip].every(key=>!!images[key])}
 function current(){
   const rows=film.scripts[run.clip]
   let i=0
   while(i+1<rows.length&&rows[i+1].t<=run.time+1e-8)i++
   return rows[i]
 }
 function act(key){
   if(!ready())return
   if(key==='filmSkip'){finish();return}
   if(!loaded())return
   if(key==='filmAuto'){run.auto=!run.auto;if(run.auto)run.held=false;return}
   const row=current()
   if(key!=='filmNext'||!row.who)return
   const rows=film.scripts[run.clip]
   run.time=rows[rows.indexOf(row)+1]?.t??film.duration[run.clip];run.held=false
   if(run.time>=film.duration[run.clip]-1e-7)finish()
   else audio.tick(run.clip,run.time,film.scripts[run.clip])
 }
 function step(dt){
   if(!ready())return false
   if(!loaded()){
     run.wait+=dt
     // 加载超时也让玩家出发，保留以后观看开场的机会。
     if(run.wait>6)finish(false)
     return true
   }
   if(run.held)return true
   const row=current()
   run.time+=dt
   // 停在对白已读完、镜头尚未淡出的画面。
   const hold=row.t+row.seconds-(run.clip==='intro'&&row.t===7.9?.75:.42)
   if(!run.auto&&row.who&&run.time>=hold){
     run.time=hold;run.held=true
     audio.pause();return true
   }
   if(run.time>=film.duration[run.clip]-1e-8){finish();return true}
   audio.tick(run.clip,run.time,film.scripts[run.clip])
   return true
 }
 function draw(H,top,bottom){
   if(!ready())return false
   const waiting=!loaded(),{x,y,scale:z}=film.layout(H,top,bottom)
   if(waiting){
     c.fillStyle='#04172e';c.fillRect(0,0,390,H)
     label('正在接通信号…',195,H/2,15,'#8bfde1',true)
   }else film.draw(c,run.clip,run.time,images,H,top,bottom)
   c.save();c.translate(x,y);c.scale(z,z)
   box(302,13,70,34,15,'#071d36db','#a1bed7',1)
   label('跳过  ›',337,30,14,'#fff6dc',true)
   register('filmSkip',x+296*z,y+7*z,84*z,47*z)
   if(!waiting&&current().who){
     label(run.auto?'自动  Ⅱ':'手动  ▷',336,578,12.8,'#bae7f2',true)
     register('filmAuto',x+290*z,y+553*z,86*z,45*z)
     label('点击继续  ›',327,660,12,'#71f5de',true)
     register('filmNext',0,0,390,H)
   }
   c.restore()
   return true
 }
 return {prepare,step,act,draw,stop,pause:audio.pause,ready,shot5,
   canEnd:()=>!!env.image&&!env.finalePreview&&!s.challenge&&(s.level===4||s.level===9),
   end(at){
     const clip=s.level===4?'home':'ending'
     start(clip,at)
     return film.duration[clip]
   },
   get playing(){return audio.active},
   get clip(){return run?.clip},get time(){return run?.time}}
}
