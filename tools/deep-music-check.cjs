'use strict'
// node tools/deep-music-check.cjs。用关卡事件和微信播放器回调核对第二章的选曲与停播。
const assert=require('node:assert/strict'),fs=require('node:fs')
const create=require('../minigame/core')
const {drive,seeded}=require('./balance.cjs')
const {huntLamp}=require('./deep-battle-check.cjs')
const {capture,restore}=require('../minigame/rescue-snapshot')
function start(level,options={}){
 const store={'harbor-v1-open':9,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':127}
 const tracks=[],tones=[]
 const s=create({read:k=>store[k],write:(k,v)=>store[k]=v,random:seeded(79),
   music:(on,key)=>tracks.push(on?key:null),sound:key=>tones.push(key),...options})
 const tick=n=>{for(let i=0;i<n;i++)s.tick(1/60)}
 return {s,tracks,tones,tick,expect:key=>assert.equal(tracks.at(-1),key)}
}
{
 const {s,expect,tick}=start(5,{lobby:true})
 expect(null);s.harborMusic(true);expect('harbor');s.harborMusic(false);expect('memory')
 s.advanceRadio();s.pause();expect(null);s.resume();expect('memory')
 tick(60*43);expect('memory');s.advanceRadio();expect('trench')
 s.advanceRadio();s.advanceRadio();expect('trench')
 s.pause();expect(null);s.toggle('music');s.resume();expect(null)
 s.toggle('music');expect('trench')
 s.reset(5);expect('memory');s.advanceRadio(true);expect('trench')
 s.harborMusic(null);expect(null)
}
{
 const {s,tracks,expect}=start(4)
 expect(null);s.begin();expect('tide')
 s.boss.state='dead';Object.assign(s.p,{x:s.goal.x,y:s.goal.y});s.tick(1/60)
 expect(null);s.next();assert.equal(s.mode,'transit');expect(null)
 assert(!tracks.includes('memory'),'转场不能提前启动片头曲')
 s.skipTransit();expect('memory')
}
{
 const {s,tick}=start(5)
 s.advanceRadio(true);s.begin();Object.assign(s.p,s.sea.at(374))
 s.air=.001;tick(2);assert.equal(s.mode,'lost')
 const cold=start(0)
 assert(restore(cold.s,capture(s)))
 assert(!cold.tracks.includes('memory'),'冷启动恢复不能重播片头')
 cold.s.revive();cold.tick(185);cold.s.closeDemo();cold.expect('trench')
}
for(const level of [7,9]){
 const {s,tracks,tones,tick,expect}=start(level,{desktop:true,bossPreview:level+1,gatePreview:true})
 expect(null);s.begin();expect('trench')
 for(let frame=0;frame<12000&&s.mode==='play';frame++){
   const b=s.boss
   expect(['waiting','ambush','dead'].includes(b.state)?'trench':'predator')
   if(b.phase===3&&b.active&&s.canFight())huntLamp(s)
   else drive(s,s.goal)
 }
 assert.equal(s.mode,'win');expect(null)
 assert.deepEqual(tracks.filter(Boolean),['trench','predator','trench'])
 tick(100)
 if(level===9){s.advancePier();s.skipFinale();assert(tones.includes('shutter'))}
 tick(60);expect(null);assert.equal(tones.filter(k=>k==='clear').length,1)
}
// 微信的 InnerAudioContext 可在旧曲被销毁后才送来回调，或在切后台后延迟开始。
{
 let env,unlock,hide,show
 const players=[],noop=()=>{}
 const wx={createCanvas:noop,onHide:f=>hide=f,onShow:f=>show=f,createInnerAudioContext(){
   const player={plays:0,play(){this.plays++;this.paused=false},pause(){this.paused=true},
     stop(){this.paused=true},destroy(){this.destroyed=true},onPlay(f){this.started=f},onError(f){this.error=f}}
   players.push(player);return player
 }}
 const modules={
   './port':(_,e)=>{env=e;return {start:async()=>{},enter:noop}},
   './wechat-input':{createInput(_,f){unlock=f;return {connect:noop,hide:noop,show:noop}}},
   './reward':noop
 }
 const code=fs.readFileSync(require.resolve('../minigame/game'),'utf8')
 new Function('wx','require','requestAnimationFrame',code)(wx,id=>modules[id],noop)
 env.music(true,'memory');assert.equal(players.length,0)
 unlock();unlock();assert.equal(players[0].plays,1)
 env.music(true,'trench');players[0].error()
 assert(players[0].destroyed);assert.equal(players[1].plays,1)
 hide();players[1].started();assert(players[1].paused)
 show();assert.equal(players[1].plays,2)
 env.music(true,'predator');env.music(false);players[2].started();assert(players[2].paused)
 assert.deepEqual(players.map(p=>p.src),['audio/memory.mp3','audio/trench.mp3','audio/predator.mp3'])
 assert(players.every(p=>p.loop))
}
console.log('PASS 第二章开场、跳过、前后台、微信音轨、两场首领战及结尾收音')
