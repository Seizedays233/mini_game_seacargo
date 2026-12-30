'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
const create=require('../minigame/core')
const saves={'harbor-v1-guide':'off','harbor-v1-intros':14},events=[],env={read:k=>saves[k],write:(k,v)=>saves[k]=v,sound:k=>events.push(k),music:on=>events.push(on)}
// 贴近宝箱测试连续射击时固定抽到移速，避免随机射速增益改变基准射击间隔。
env.random=()=>0
const g=create(env),tick=n=>{while(n-->0)g.tick(1/60)}
function fire(){g.aim(0,-1,40)}
function visit(k){const a=g.items.find(a=>a.gun===k);assert(a);g.p.x=a.x;g.p.y=a.y;g.begin();tick(1);assert(!a.gone);assert.equal(g.weapon,0)}
function lose(){g.p.y=g.startY-140;g.air=.005;g.begin();tick(1);assert.equal(g.mode,'lost')}
const pauseTest=()=>{
 g.pause();const air=g.air;tick(100);assert.equal(air,g.air);g.toggle('music');g.toggle('sound')
 const read=create(env);assert(!read.music&&!read.sound);g.toggle('music');g.toggle('sound');g.resume()
}
tick(90);g.aim(0,-1,12);tick(30);assert.equal(g.mode,'ready');assert.equal(g.ammo[0],12)
g.choose(1);assert.equal(g.weapon,1);assert.deepEqual(g.ammo,g.capacity);g.choose(0)
fire();tick(19);assert.equal(g.ammo[0],11);tick(1);assert.equal(g.ammo[0],10);tick(200);assert.equal(g.ammo[0],0);assert(g.reload>1.1);g.off();tick(72);assert.equal(g.ammo[0],12)
assert.equal(g.air,100);pauseTest();g.reset()
g.move(0,-1);tick(160);g.move(0,0);fire();tick(21);g.off();tick(20)
const bubble=g.items.find(i=>i.kind==='bubble');assert(bubble)
g.air=40;g.p.y=bubble.y;tick(15);assert(Math.abs(g.air-(43-g.route.drain*15/60))<1e-6);assert.equal(g.bubbles,1)
g.p.y=g.startY-708;g.move(0,-1);tick(15);assert.equal(g.nets,0);g.dash();tick(12);assert.equal(g.nets,1)
g.p.y=g.startY-1900;g.air=5;g.move(0,0);tick(1);assert.equal(g.air,100)
g.p.y=g.endY;tick(1);assert.equal(g.mode,'win');assert.equal(g.air,100)
assert.equal(create(env).level,1);assert.equal(g.unlocked,1)
g.reset(4);assert.equal(g.level,0)
g.reset();fire();visit(1);assert.equal(g.weapon,0);assert.equal(g.ammo[1],150);g.off();g.choose(1);g.enemies=[]
fire();tick(59);assert.equal(g.ammo[1],142);tick(1080);assert.equal(g.ammo[1],0);assert.equal(g.ammo[0],11);assert.equal(g.weapon,1)
assert(g.reload>0&&g.shooting&&!g.aimLock)
const remaining=Math.ceil(g.reload*60-1e-8)
tick(remaining-1);assert.equal(g.ammo[1],0)
tick(1);g.off();assert.equal(g.ammo[1],149);assert.equal(g.weapon,1)
for(const [k,max] of [[2,10],[3,12]]){
 g.reset(1);visit(k);g.choose(k);assert.equal(g.weapon,k);g.enemies=[]
 fire()
 const cooldown=Math.ceil(g.cadence[k]*60)
 for(let j=1;j<=max;j++){
   assert.equal(g.ammo[k],max-j);tick(cooldown-1)
   assert.equal(g.ammo[k],max-j);tick(1)
 }
 g.off()
 assert.equal(g.weapon,k);assert.equal(g.ammo[0],12);assert(g.reload>0)
 tick(Math.ceil(g.reload*60-1e-8));assert.equal(g.ammo[k],max)
}
g.reset(1);visit(2);g.choose(2);fire();tick(31);assert(g.kills>=2);g.off()
const ammo=g.ammo.slice();lose();const pos=[g.p.x,g.p.y]
g.revive();g.closeDemo();assert.equal(g.revives,0);assert.equal(g.mode,'lost')
for(let i=0;i<2;i++){
 g.revive();g.revive();tick(181);g.closeDemo();g.closeDemo()
 assert.equal(g.revives,i+1);assert.equal(g.mode,'play');assert.equal(g.air,100);assert(g.p.inv>0)
 assert.deepEqual(g.ammo,ammo);assert.deepEqual([g.p.x,g.p.y],pos);lose()
}
g.revive();assert(!g.adBusy);g.reset();assert.equal(g.level,1);assert.equal(g.air,100);assert.deepEqual(g.ammo,g.capacity)
console.log('PASS manual aim, reload, all loadout slots, continuous fire, save and retry, demo reward cap, preferences')
const tracks=fs.readdirSync('minigame/audio').filter(k=>k.endsWith('.wav')&&k!=='foam.wav')
for(const k of tracks){
 const b=fs.readFileSync('minigame/audio/'+k)
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.length-44,b.readUInt32LE(40))
 let peak=0;for(let j=44;j<b.length;j+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(j)))
 assert(peak>1000&&peak<30000)

}
const scores=['harbor','tide','battle','memory','trench','predator'],checked=[]
for(const key of scores){
 const bytes=fs.readFileSync('minigame/audio/'+key+'.mp3')
 const mp3=bytes.toString('ascii',0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224
 assert(mp3&&bytes.length>200000,key+' missing score')
 if(checked.length<3)assert(bytes.length>(key==='harbor'?450000:600000)&&bytes.includes('LAME'),key+' incomplete score')
 assert(!checked.some(b=>bytes.equals(b)),key+' duplicate score')
 checked.push(bytes)
 assert(!tracks.includes(key+'.wav'))
}
console.log('PASS',tracks.length,'non-silent effects and',scores.length,'MP3 scores')
async function checkAd(){
 const source=fs.readFileSync('minigame/reward.js','utf8')
 const mod={}
 new Function('module',source.replace("const unitId=''","const unitId='local-test'"))(mod)
 const handlers={},mock={onClose(fn){handlers.close=fn},onError(fn){handlers.error=fn},offClose(){},offError(){},show:async()=>{},load:async()=>{}}
 const reward=mod.exports({createRewardedVideoAd(){return mock}})
 const next=()=>new Promise(r=>setImmediate(r))
 let out=[]
 const done=(ok,failed)=>out.push([ok,failed])
 reward.play(done);await next();handlers.close({isEnded:false})
 reward.play(done);await next();handlers.close({isEnded:true});handlers.close({isEnded:true})
 mock.show=async()=>{throw Error('offline')};reward.play(done);await next()
 assert.deepEqual(out,[[false,false],[true,false],[false,true]])
 assert.equal(require('../minigame/reward')({}).type,'none')
 console.log('PASS mock video cancellation, duplicate event, completion, load failure and unconfigured production fallback')
}
checkAd().catch(e=>{console.error(e);process.exitCode=1})
