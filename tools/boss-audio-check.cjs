'use strict'
// node tools/boss-audio-check.cjs。用正式的 tick 和声音开关跑完单招，记录送给播放端的声音。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const deep=require('../minigame/deep-battle')
const tea=require('../minigame/tea-battle')
const {soundBank}=require('./score.cjs')
const bosses=[[2,2,'reef',8],[4,3,'reef',12],[7,2,'trench',5],[9,3,'trench',6],[13,2,'tea',4],[17,3,'tea',6]]
function play(level,phase,mute){
 const save={'harbor-v1-open':17,'harbor-v1-last':level,'harbor-v1-guide':'off'}
 const sounds=[],attacks=[]
 let roll=0
 const s=create({read:key=>save[key],write:(key,value)=>save[key]=value,bossPreview:level+1,
   random:()=>roll,sound:id=>sounds.push(id),phasePreview:(s,awaken)=>{
     const b=s.boss
     if(b.state==='ambush'){s.lure=null;awaken(true)}
     b.phase=phase
     b.spawn=999
     if(b.tea)tea.reset(b)
     return true
   }})
 const b=s.boss,reef=!b.tea&&!b.deep
 s.toggle('sound')
 if(!mute)s.toggle('sound')
 assert.equal(s.sound,!mute)
 s.begin()
 const count=b.deep?deep.pools[level][phase-1].length:b.tea?tea.menu(b).length:4
 for(let i=0;i<count;i++){
   // 第一章每次抽招排除上一招。清空历史后将随机数固定在第 i 个等宽区间。
   // 后两章每轮无放回抽取，顺序跑完整个阶段即可。
   if(reef){b.recent.length=0;roll=(i+.5)/count}
   b.cooldown=0
   s.p.inv=20;s.air=100
   sounds.length=0
   s.tick(1/60)
   const skill=reef?b.skill:b.cast?.move
   assert(skill,b.name+' 未能起手 '+phase+'-'+i)
   if(i===0){
     s.pause()
     const at=b.time,n=sounds.length
     for(let frame=0;frame<65;frame++)s.tick(1/60)
     assert.equal(b.time,at)
     assert.equal(sounds.length,n,skill+' 暂停期间仍播放声音')
     s.resume()
   }
   // 飞钳和激光的落地声与发射声分开，不能用后来命中的声音顶替漏播的发射声。
   if(reef)for(let f=0;b.prep>0&&f<120;f++)s.tick(1/60)
   const launch=sounds.slice()
   const active=()=>reef?b.prep>0||b.flight>0||b.follow||!!b.volley:!!b.cast
   for(let f=0;active()&&f<600;f++)s.tick(1/60)
   assert(!active(),skill+' 未收招')
   assert.equal(s.mode,'play')
   if(mute)assert.deepEqual(sounds,[],skill+' 关闭音效后仍有声音')
   attacks.push({skill,launch,sounds:sounds.slice()})
 }
 return attacks
}

// 单声道 16 位 PCM。用音频正文比较，不能靠给同一份采样换文件名通过。
function pcm(bank,id){
 const wav=bank[id]
 assert(Buffer.isBuffer(wav)&&wav.length>44,id+' 音效未生成')
 assert.equal(wav.toString('ascii',0,4),'RIFF',id)
 assert.equal(wav.toString('ascii',8,16),'WAVEfmt ',id)
 assert.equal(wav.readUInt16LE(20),1,id)
 assert.equal(wav.readUInt16LE(22),1,id)
 const rate=wav.readUInt32LE(24)
 assert(rate>=8000&&rate<=48000,id)
 assert.equal(wav.readUInt32LE(28),rate*2,id)
 assert.equal(wav.readUInt16LE(34),16,id)
 assert.equal(wav.toString('ascii',36,40),'data',id)
 const data=wav.subarray(44)
 assert.equal(wav.readUInt32LE(40),data.length,id)
 assert.equal(data.length%2,0,id)
 let energy=0
 for(let i=0;i<data.length;i+=2)energy+=data.readInt16LE(i)**2
 assert(Math.sqrt(energy/(data.length/2))/32768>.001,id+' 音效接近静音')
 return data
}
const samples=new Map(),owners=new Map(),bank=soundBank()
for(const [level,phases,prefix,count] of bosses){
 const voices=new Map()
 for(let phase=1;phase<=phases;phase++){
   const enabled=play(level,phase,false),muted=play(level,phase,true)
   assert.deepEqual(muted.map(a=>a.skill),enabled.map(a=>a.skill))
   for(const {skill,launch,sounds} of enabled){
     const key=level+' / '+skill
     const own=id=>id.startsWith(prefix)
     if(skill==='skip'){
       assert.deepEqual(sounds.filter(own),['teaFracture',...Array(phase+1).fill('teaGold')],key+' 离壶和每次拍水都要有声音')
     }
     // 海沟首领在起手当帧给出声音。首章在发射时播放，飞钳和落雷还有落点音。
     for(const id of sounds){
       assert(typeof id==='string'&&id,key+' 缺少声音映射')
       if(!samples.has(id))samples.set(id,pcm(bank,id))
     }
     const id=(prefix==='tea'?sounds:launch).find(own)
     assert(id,key+' 未触发专属音效')
     assert.notEqual(id,'trenchRush','不要借用海沟转场音效')
     if(voices.has(skill)){
       assert.equal(voices.get(skill),id,key+' 跨阶段主音效不一致')
       continue
     }
     for(const [other,owner] of owners){
       assert(!samples.get(id).equals(samples.get(other)),key+' 与 '+owner+' 复用了同一采样')
     }
     owners.set(id,key)
     voices.set(skill,id)
   }
 }
 assert.equal(voices.size,count,'第 '+(level+1)+' 关漏测招式')
}
assert.equal(owners.size,41)
for(const id of ['teaChill','teaLid','teaRage'])pcm(bank,id)
console.log('PASS 六位首领 41 招触发独立音效，PCM 有效，暂停不播放，静音和重新开启生效')
