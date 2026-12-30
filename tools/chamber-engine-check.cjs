'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/range-engine')
const {base,capture,encode}=require('../minigame/range-saves')
const {linkStart}=require('../minigame/rogue-catalog')
const {groups}=require('../minigame/workshop')
const arsenal=require('../minigame/arsenal')
const untouched=()=>assert.fail('试射不应接触原航程读写接口')
const env={read:untouched,write:untouched,random:()=>.48,desktop:true,readLayout:()=>({x:5})}
const tick=(s,n)=>{for(let i=0;i<n;i++){s.tick(1/60);assert.equal(s.mode,'play')}}
function fire(s){
 const q=s.chamber.target()
 assert.ok(q)
 s.aim(q.x-s.p.x,q.y-s.p.y,60)
}
const snap=base()
snap.slots=[0,4,1,6]
snap.weapon=2
snap.mods=['last','reserve']
for(const id of [1,4])snap.levels[groups[0].slots[id]]=2
snap.guns[1]={stars:6,perks:[0,1,2,3,4,0],evos:[0,linkStart+4]}
snap.guns[4]={stars:3,perks:[0,1,2],evos:[0]}
snap.guns[6]={stars:3,perks:[8,1,2],evos:[2]}
const code=encode(snap)
assert.ok(code)
const s=create(env,snap),c=s.chamber
assert.deepEqual(s.readLayout(),{x:5})
assert.notEqual(s.guns,snap.slots)
assert.notEqual(s.rogue.guns[1].evos,snap.guns[1].evos)
assert.deepEqual({...capture(s),level:snap.level},snap)
assert.equal(s.weapon,2)
assert.ok(s.capacity[2]>arsenal.capacity[1]&&s.cadence[2]<arsenal.cadence[1]&&s.rogue.reloadSpeed[2]>1)
assert.ok(s.owned.every(Boolean))
assert.equal(c.target().dummy,true)
// 配装按武器 ID 恢复，不能把第 2 槽错算成穿甲枪。真实开花弹在第 4 发触发。
s.shotCounts[2]=3
fire(s)
assert.ok(s.shots.some(b=>b.bloom))
tick(s,40)
assert.ok(c.dps>0&&s.damageDealt===c.dps)
s.choose(1)
assert.equal(s.weapon,1)
s.ammo[1]=1
fire(s)
assert.equal(s.ammo[1],0)
assert.ok(s.reload>0)
s.off()
tick(s,Math.ceil(s.reload*60))
assert.equal(s.ammo[1],s.capacity[1])
assert.equal(s.weapon,1);assert.equal(s.reload,0);assert(!s.aimLock)
tick(s,65)
assert.equal(c.dps,0)
// 检查插件的真实增伤和恒定氧量；冲刺不能触发应急氧气囊。
s.choose(0)
function one(low){
 c.reset(0)
 c.setLow(low)
 fire(s);s.off();tick(s,35)
 return s.damageDealt
}
const normal=one(false),boost=one(true)
assert.ok(normal&&boost>normal)
const air=s.air
s.dash();tick(s,18)
assert.equal(s.air,air)
assert.equal(s.reserveUsed,false)
// 密集靶位按各自的倒计时重建，实战敌群存活数有上限。
c.reset(1)
const count=s.enemies.length
assert.ok(count>=15)
s.choose(1)
fire(s);s.off();tick(s,3)
assert.ok(s.kills>0&&s.enemies.length<count)
tick(s,42)
assert.equal(s.enemies.length,count)
c.reset(2)
tick(s,165)
assert.ok(c.wave>1&&s.enemies.length<=17)
assert.equal(s.air,air)
assert.equal(s.rogue.xp,0)
assert.equal(s.rogue.level,12)
// 保留首领击败演出，随后自动复位。击杀不写战绩、不掉信件、不离开试射。
c.reset(3)
s.choose(1)
const first=s.boss
Object.assign(first,{phase:2,hp:1,cooldown:4,spawn:4})
fire(s);tick(s,35)
assert.equal(first.state,'dying')
tick(s,120)
assert.notEqual(s.boss,first)
assert.equal(c.wave,2)
assert.equal(s.boss.state,'fight')
assert.equal(s.boss.hp,s.boss.max)
assert.equal(s.bossRecords[2].kills,0)
assert.equal(s.earned,0)
assert.equal(s.air,air)
assert.equal(encode(snap),code)
const plain=create(env,base())
plain.chamber.setLow(true)
assert.equal(plain.air,100)
assert.equal(plain.chamber.low,false)
console.log('chamber engine: 4 scenes, loadout, live shots, reload, low oxygen, isolation OK')
