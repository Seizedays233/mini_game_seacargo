'use strict'
// node tools/cinema-sound-check.cjs。不加载图片、不改存档；在不同帧率下对齐字幕与短音。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const create=require('../minigame/cinema/sound'),scripts=require('../minigame/cinema/script')
const available=new Set(fs.readdirSync(path.join(__dirname,'../minigame/audio')))
function setup(){
 const tones=[],scores=[],stops=[],s={sound:true,music:true}
 const audio=create(s,{
   music(on,name,cue){
     assert(available.has(name+'.mp3'))
     if(cue)assert(cue.volume>=0&&cue.volume<=1)
     scores.push({on,name,cue})
   },
   sound(key,cue){
     assert(available.has(key+'.wav'))
     assert(cue.pitch>0&&cue.volume>0&&cue.volume<=1)
     tones.push(key)
   },
   stopSound:key=>stops.push(key)
 })
 return {audio,s,tones,scores,stops,tick:(id,t)=>audio.tick(id,t,scripts[id])}
}
for(const [id,script] of Object.entries(scripts)){
 const end=script.at(-1).t+script.at(-1).seconds
 const beats=script.flatMap(r=>r.beats.map(b=>b.key))
 for(const hz of [10,30,60,120]){
   const {audio,tick,tones,scores,stops}=setup()
   assert(!audio.active)
   for(let frame=0;frame<end*hz;frame++){
     tick(id,frame/hz)
     if(frame%31===0)tick(id,frame/hz) // 绘制两次同一帧不能重复播音。
   }
   assert(audio.active)
   assert.deepEqual(scores.filter(x=>x.cue.offset!=null).map(x=>x.name),
     id==='ending'?['memory','harbor','memory']:['harbor'])
   assert.deepEqual(tones.filter(k=>k.startsWith('talk')),beats)
   const count=k=>tones.filter(x=>x===k).length
   if(id==='intro')assert.equal(count('horn'),1)
   if(id==='home'){
     assert.equal(count('horn'),1)
     assert.equal(count('lurePing'),5) // 塔灯两次短音、珍珠三次回音
   }
   if(id==='ending')assert.equal(count('shutter'),2)
   audio.stop();assert(!audio.active);assert(!scores.at(-1).on);assert(stops.length)
 }
 console.log('PASS',id,end+' 秒',beats.length+' 个对白节拍')
}
{
 const {audio,s,tones,scores,stops,tick}=setup()
 s.music=false
 tick('home',0);assert(tones.includes('cameraSink'));assert(!scores.at(-1).on)
 s.sound=false;s.music=true
 tick('home',.05);assert(stops.includes('cameraSink'));assert(scores.at(-1).on)
 tones.length=0
 for(let i=4;i<=90;i++)tick('home',i/60)
 assert(!tones.length)
 s.sound=true
 tick('home',33.6);assert(!tones.length,'跳句时不能补播所有旧音效')
 tick('home',33.64);assert.deepEqual(tones,['horn'])
 audio.pause();assert(!scores.at(-1).on);assert(stops.includes('horn'))
 tick('home',33.68);assert(scores.at(-1).on);assert.deepEqual(tones,['horn'])
 s.sound=s.music=false
 tick('ending',0);tick('ending',6.65)
 assert(!scores.at(-1).on);assert.deepEqual(tones,['horn'])
 s.music=s.sound=true
 tick('ending',6.5);tick('ending',6.66);assert.deepEqual(tones,['horn','shutter'])
 audio.stop();assert(!scores.at(-1).on)
}
// 复用微信入口，确保每次对白压低音量时只调整原播放器，不重建曲目。
{
 let env,unlock,hide,show
 const players=[],noop=()=>{}
 const wx={createCanvas:noop,onHide:f=>hide=f,onShow:f=>show=f,createInnerAudioContext(){
   const p={plays:0,playbackRate:1,play(){this.plays++;this.paused=false},
     pause(){this.paused=true},stop(){this.paused=true},destroy(){this.destroyed=true}}
   players.push(p);return p
 }}
 const mocks={
   './port':(_,e)=>{env=e;return {start:async()=>{},enter:noop}},
   './wechat-input':{createInput(_,f){unlock=f;return {connect:noop,hide:noop,show:noop}}},
   './reward':noop
 }
 const code=fs.readFileSync(require.resolve('../minigame/game'),'utf8')
 new Function('wx','require','requestAnimationFrame',code)(wx,id=>mocks[id],noop)
 const audio=create({music:true,sound:true},env)
 unlock()
 for(const [id,script] of Object.entries(scripts)){
   const end=script.at(-1).t+script.at(-1).seconds
   players.length=0
   for(let i=0;i<end*60;i++)audio.tick(id,i/60,script)
   const songs=players.filter(p=>p.loop)
   assert.equal(songs.length,id==='ending'?3:1)
   assert.equal(songs[0].startTime||0,id==='home'?3:0)
   assert(songs.every(p=>p.plays===1))
   audio.stop();assert(songs.every(p=>p.destroyed))
 }
 env.music(true,'tide');assert.equal(players.at(-1).volume,1)
 hide();assert(players.at(-1).paused)
 show();assert(!players.at(-1).paused)
}
console.log('PASS 音乐音效分离、静音、跳句、暂停续播、微信播放器复用与前后台切换')
