'use strict'
// node tools/workshop-check.cjs。只在内存中跑真实改装、结算、档案与云函数；不接触微信或玩家存档。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const shop=require('../minigame/workshop')
const {merge}=require('../minigame/archive')
const service=require('../cloudfunctions/harbor/service')
const {seeded,drive,battleFrames}=require('./balance.cjs')
const standard={damage:1,tank:1,drain:1,critical:1,combo:1,reload:1,magnet:1,bubble:1,
 rifle:1,pierce:1,sonic:1,speed:1,armor:1,scatter:1,charged:1,disc:1,mods:[]}
const docs={harbor_accounts:new Map(),harbor_clears:new Map()}
let identity='Alice',time=1811111111000
const now=()=>++time
const cloud=service({
  getWXContext:()=>({APPID:'workshop-test',OPENID:identity}),
  database:()=>({runTransaction:fn=>fn({collection:name=>({doc:id=>({
    get:async()=>({data:structuredClone(docs[name].get(id))}),
    set:async({data})=>docs[name].set(id,structuredClone(data))
  })})})})
},merge,{clock:now})
function createDevice(saved={},online=true){
 const device={'harbor-v1-guide':'off','harbor-v1-intros':14,...saved}
 return create({read:k=>device[k],write:(k,v)=>{device[k]=v;return true},cloud:online?cloud:undefined,now,random:seeded(42)})
}
async function login(g,name){
 identity=name
 assert(await g.account.login())
 assert(await g.account.flush())
}
function tick(g,n=1){while(n-->0)g.tick(1/60)}
function launch(g,challenge=false,i=0){
 assert.equal(g.reset(i,false,challenge),true)
 assert.equal(g.challenge,challenge)
 if(g.mode==='intro')g.optIn(false)
 g.begin()
}
async function arrive(g,seconds,hits=1){
 // 只移动到终点，奖励、解锁进度、成绩和云端候选都由真实结算生成。
 g.hits=hits;g.elapsed=seconds-1/60
 Object.assign(g.p,{x:g.goal.x,y:g.goal.y});tick(g)
 assert.equal(g.mode,'win')
 assert(!g.account.logError)
 assert(await g.account.flush())
}
function firstShot(g){
 const p=g.p
 p.y=g.startY-270
 const e={id:100,x:p.x+65,y:p.y,ox:p.x+65,oy:p.y,hp:120,max:120,elite:true,type:1,
   r:18,phase:0,angle:0,flash:0,wait:10,state:'rest',group:-1}
 g.enemies=[e]
 g.aim(1,0,40);g.off();tick(g,8)
 assert.equal(g.fired,1)
 return e.max-e.hp
}
function checkSupplies(){
 const fresh=createDevice({'harbor-v1-open':4},false),full=createDevice({'harbor-v1-open':4},false)
 full.account.save('pluginBits',7)
 for(let i=0;i<5;i++){
   fresh.stamps[i]=full.stamps[i]=1
   full.album[i]=[1,3,7,7,7][i]
   const supply=g=>g.items.filter(x=>x.extra).map(x=>[x.kind,x.gun,x.x,x.y])
   for(const g of [fresh,full]){
     launch(g,true,i)
     assert.deepEqual(g.gear,standard)
     assert.equal(supply(g).length,g.relics.length)
     assert(g.items.every(x=>x.kind!=='relic'))
   }
   assert.deepEqual(supply(fresh),supply(full),'挑战补给与藏品柜进度无关')
   if(i===2){
     assert(!fresh.gatePlugin&&!fresh.pluginPickup)
     const gate=fresh.items.find(item=>item.gateSupply)
     fresh.air=40;Object.assign(fresh.p,{x:gate.x,y:gate.y});tick(fresh)
     assert(gate.gone&&fresh.air===100)
     assert.equal(fresh.account.load('pluginBits'),0,'挑战中的满氧瓶仅补氧')
   }
   if(i===2||i===4){
     Object.assign(fresh.p,fresh.sea.at(fresh.route.length-520));tick(fresh)
     assert(fresh.boss.active)
     fresh.air=.001;tick(fresh)
     assert.equal(fresh.mode,'lost')
     assert.equal(fresh.retryBoss(),false)
     fresh.revive();assert(!fresh.adBusy&&fresh.mode==='lost')
   }
 }
 const s=createDevice({'harbor-v1-stamps0':1},false)
 launch(s,true)
 const item=s.items.find(x=>x.extra)
 Object.assign(s.p,{x:item.x,y:item.y+40});tick(s)
 assert.equal(s.ammo[1],150)
 s.p.y=item.y;tick(s)
 assert.equal(s.cacheMask,1,'从武器的拾取边缘游近，未入柜的藏品不能消失')
}
function checkLimits(){
 const s=createDevice({'harbor-v1-open':3,'harbor-v1-stamps0':1,'harbor-v1-stamps1':1,'harbor-v1-stamps2':1},false)
 assert(shop.plugins.every((_,i)=>!shop.unlocked(s,i)))
 s.account.save('pluginBits',7)
 assert(shop.plugins.every((_,i)=>shop.unlocked(s,i)))
 const funds=shop.total(s)
 for(let i=0;i<5;i++)assert.equal(shop.change(s,'up',0),'')
 assert(shop.change(s,'up',0))
 assert.equal(shop.loadout(s,false).damage,1.15)
 assert.equal(shop.cost(shop.read(s).levels),150)
 assert.equal(shop.change(s,'mod',0),'');assert.equal(shop.change(s,'mod',1),'')
 assert(shop.change(s,'mod',2))
 assert.deepEqual(shop.loadout(s,false).mods,['reserve','current'])
 assert.deepEqual(shop.loadout(s,true),standard)
 for(let i=0;i<5;i++)assert.equal(shop.change(s,'down',0),'')
 assert(shop.change(s,'down',0))
 assert.equal(shop.total(s)-shop.cost(shop.read(s).levels),funds)
 assert.equal(shop.parts.length,16)
 assert.deepEqual(shop.groups.flatMap(group=>group.slots).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i))
 for(let i=13;i<16;i++)assert.equal(shop.change(s,'up',i),'通关 1-5 解锁')
 for(let i=0;i<13;i++)assert.equal(shop.change(s,'up',i),'')
 assert.deepEqual(shop.loadout(s,false),{damage:1.03,tank:1.02,drain:.99,critical:1.04,combo:1.06,reload:.96,
   magnet:1.06,bubble:1.02,rifle:1.03,pierce:1.03,sonic:1.03,speed:1.02,armor:.98,scatter:1,charged:1,disc:1,mods:['reserve','current']})
 assert.deepEqual(shop.loadout(s,true),standard)
}
function fight(g){
 // 从正式航道进门，让角色实际开火、躲避、击破并等待退场。
 g.elapsed=63
 Object.assign(g.p,g.sea.at(g.route.length-520));tick(g)
 assert(g.boss.active)
 for(let j=0;j<battleFrames&&g.boss.active&&g.mode==='play';j++)drive(g,g.goal)
 assert.equal(g.boss.state,'dead');assert.equal(g.bossDamage,g.boss.max)
 if(g.route.finale){assert(g.awaitingRadio());g.advanceRadio();g.advanceRadio();assert(!g.awaitingRadio())}
 g.move(0,0);g.off()
}
async function checkPluginJourney(){
 const g=createDevice()
 await login(g,'Courier')
 for(const level of [0,1]){
   launch(g,false,level);await arrive(g,40)
   assert.equal(g.account.load('pluginBits'),0)
   assert(shop.plugins.every((_,i)=>!shop.unlocked(g,i)),'前两关首通不再发放插件')
 }
 launch(g,false,2)
 const item=g.pluginPickup,gate=g.items.find(a=>a.gateSupply)
 assert(item&&gate&&g.gatePlugin)
 Object.assign(g.p,{x:item.x,y:item.y})
 assert(g.nav().d>0&&g.nav().d<g.sea.data.pumps[0])
 tick(g)
 assert.equal(g.account.load('pluginBits'),2)
 assert.equal(g.pluginToast.id,'current');assert(!g.pluginPickup)
 g.air=100;Object.assign(g.p,{x:gate.x,y:gate.y});tick(g)
 assert(gate.gone&&g.air===100&&g.tanks===1&&!g.gatePlugin)
 assert.equal(g.account.load('pluginBits'),3)
 assert.equal(g.pluginToast.id,'reserve')
 assert.equal(g.cacheMask,0);assert.deepEqual(g.gear,standard)
 fight(g);await arrive(g,99)
 assert.equal(g.album[2],0)
 launch(g,false,2)
 assert(!g.pluginPickup&&!g.gatePlugin)
 assert(g.items.some(a=>a.gateSupply&&!a.gone),'插件解锁后保留补给瓶')
 launch(g,false,3);tick(g,185);await arrive(g,95)
 launch(g,false,4)
 assert(!shop.unlocked(g,2))
 fight(g)
 assert.equal(g.account.load('pluginBits'),7)
 assert.equal(g.pluginToast.id,'last')
 assert.equal(g.cacheMask,0)
 assert(!g.queenDrop&&g.boss.lampDrop,'解锁插件与手动捡夜灯分开')
 assert.deepEqual(g.gear,standard,'战斗中拿到插件不能改变本局装备')
 assert(!g.arsenalNotice&&g.account.load('arsenalBits')===0,'击败灯母、尚未到站时不提前发枪')
 await arrive(g,105)
 assert(g.arsenalNotice&&g.account.load('arsenalBits')===7)
 assert.equal(+g.account.get('newArsenal-'+g.account.user),1)
 assert.equal(g.album[4],0)
 assert.equal(shop.change(g,'mod',1),'');assert.equal(shop.change(g,'mod',2),'')
 assert(await g.account.flush())
 const next=createDevice()
 await login(next,'Courier')
 assert.equal(next.account.load('arsenalBits'),7)
 assert(!next.arsenalNotice,'已领武器跨设备不重复弹窗')
 assert.equal(next.account.load('pluginBits'),7)
 assert.deepEqual(shop.read(next).mods,['current','last'])
 launch(next,true,2)
 assert(!next.gatePlugin&&!next.pluginPickup)
 assert.deepEqual(next.gear,standard)
 launch(next,false,2)
 assert.deepEqual(next.gear.mods,['current','last'])
 assert(!next.pluginPickup&&!next.gatePlugin)
 console.log('PASS 1-1 与 1-2 不发插件、第一台风扇前拾取、满氧领气囊、击败灯母独立解锁、跨设备同步与挑战隔离')
}
async function checkMigration(){
 identity='Veteran'
 const {user}=await cloud({action:'login'})
 const old={at:now(),levels:[5,2,1,0,1,0,0,0],mods:['reserve']}
 const data=merge({open:3,stages:[{stamps:1},{stamps:1},{stamps:1}]})
 data.workshop=old
 const result=await cloud({action:'sync',user,data})
 assert(result.ok)
 const g=createDevice();await login(g,'Veteran')
 const migrated=shop.read(g)
 assert.deepEqual(migrated.levels,[0,2,1,0,1,0,0,0,0,0,0,0,0,0,0,0])
 assert.equal(shop.cost(old.levels)-shop.cost(migrated.levels),150)
 assert.equal(shop.total(g)-shop.cost(migrated.levels),215)
 assert.deepEqual(migrated.mods,[],'旧装配不代替新解锁条件')
 assert.equal(shop.change(g,'up',8),'')
 assert(await g.account.flush())
 const other=createDevice();await login(other,'Veteran')
 assert.equal(shop.total(other)-shop.cost(shop.read(other).levels),195)
 assert.equal(shop.loadout(other,false).rifle,1.03)
 assert.equal(shop.loadout(other,false).damage,1)
 identity='ChapterOne'
 const {user:previous}=await cloud({action:'login'})
 const legacy=merge({open:4,enemyCounts:[{first:2}],workshop:{at:now(),levels:[2],mods:[]}})
 legacy.stages=legacy.stages.slice(0,5);legacy.stages[4].stamps=1
 legacy.enemyCounts=legacy.enemyCounts.slice(0,5)
 legacy.workshop.levels=legacy.workshop.levels.slice(0,13);delete legacy.workshop.picks
 const sync=data=>cloud({action:'sync',user:previous,data})
 assert.equal((await sync({...legacy,open:5})).reason,'INVALID')
 assert.equal((await sync({...legacy,workshop:{...legacy.workshop,levels:Array(13).fill(9)}})).reason,'INVALID')
 const result13=await sync(legacy)
 assert(result13.ok)
 assert.equal(result13.data.open,5);assert.equal(result13.data.stages.length,18)
 assert.equal(result13.data.enemyCounts.length,12);assert.equal(result13.data.enemyCounts[0].first,2)
 assert.equal(result13.data.workshop.levels[0],2);assert.equal(result13.data.workshop.levels.length,16)
 assert.deepEqual(result13.data.workshop.picks,[null,null])
 const current={...result13.data,arsenalBits:7}
 current.workshop={...current.workshop,at:now(),picks:[[4,5,6],[2,3,6]]}
 current.stages[5].stamps=3
 assert((await sync(current)).ok)
 const secondSync=await sync(legacy)
 assert(secondSync.ok)
 assert.deepEqual(secondSync.data,current)
 assert.equal((await sync({...current,arsenalBits:8})).reason,'INVALID')
 assert.equal((await sync({...current,workshop:{...current.workshop,picks:[[1,1,2],null]}})).reason,'INVALID')
 console.log('PASS 旧客户端八项上传、全武器威力退款、重新分配和跨设备不重复退款')
}
async function main(){
 const a=createDevice()
 await login(a,'Alice')
 assert.equal(a.reset(0,false,true),false)
 assert.equal(shop.total(a),0)
 assert(shop.change(a,'up',0));assert(shop.change(a,'mod',0))
 launch(a);assert.deepEqual(a.gear,standard)
 await arrive(a,50)
 assert.equal(a.earned,100);assert.equal(shop.total(a),100)
 assert.equal(a.unlocked,1)
 assert.equal(a.reset(1,false,true),false,'解锁普通航程不等于通关')
 assert.equal(a.reset(0,true,true),false,'教学无法参加挑战')
 const change=(game,action,i)=>assert.equal(shop.change(game,action,i),'')
 change(a,'up',0);change(a,'up',0);change(a,'up',1);change(a,'up',2)
 assert.equal(shop.cost(shop.read(a).levels),85)
 assert(shop.change(a,'up',3),'禁止透支')
 assert(shop.change(a,'mod',0));a.account.save('pluginBits',1)
 change(a,'mod',0);assert(shop.change(a,'mod',1))
 assert(await a.account.flush())
 launch(a)
 assert.equal(a.gear.damage,1.06);assert.equal(a.gear.tank,1.02);assert.equal(a.gear.drain,.99)
 assert.deepEqual(a.gear.mods,['reserve'])
 assert(Object.isFrozen(a.gear)&&Object.isFrozen(a.gear.mods))
 assert.equal(firstShot(a),11)
 a.air=10.001;tick(a);assert(a.reserveUsed&&a.air>17)
 a.air=10.001;tick(a);assert(a.air<10,'同一局氧气囊只触发一次')
 await arrive(a,48)
 assert.equal(a.earned,0)
 assert.equal(shop.total(a),100)
 const before=shop.read(a),normalBest=a.bests[0]
 launch(a,true)
 assert.equal(a.oldChallenge,0)
 assert.deepEqual(a.gear,standard);assert.equal(firstShot(a),10)
 a.air=10.001;tick(a);assert(!a.reserveUsed&&a.air<10)
 await arrive(a,43)
 assert.equal(a.earned,0,'只改善时间不增加津贴')
 assert.equal(a.bests[0],normalBest)
 assert(a.record)
 launch(a,true);assert.equal(a.oldChallenge,43000)
 await arrive(a,46);assert(!a.record)
 launch(a);assert.deepEqual(a.gear,shop.gear(before))
 await arrive(a,39,0)
 assert.equal(a.earned,20,'首次无伤补发 20 津贴')
 const stats=shop.stats(a)[0]
 assert.equal(stats.bestNormalMs,39000);assert.equal(stats.bestChallengeMs,43000)
 assert.equal(stats.challengeClears,2)
 const rows=[...docs.harbor_clears.values()]
 assert.deepEqual(rows.filter(r=>r.rankCandidate).map(r=>r.elapsedMs),[43000,46000])
 assert(rows.every(r=>r.verified===false))
 assert.deepEqual(rows[1].gear,shop.gear(before))
 assert.deepEqual(rows[2].gear,standard)
 // 第二台设备登录，重配后第一台同步。已开局的属性不随其他设备更改。
 launch(a)
 const oldGear=a.gear
 const b=createDevice();await login(b,'Alice')
 assert.deepEqual(shop.read(b),before)
 assert.deepEqual(shop.stats(b)[0],stats)
 change(b,'down',0);change(b,'mod',0)
 assert.equal(shop.cost(shop.read(b).levels),60)
 assert(await b.account.flush())
 assert(await a.account.flush(true))
 assert.deepEqual(shop.read(a),shop.read(b))
 assert.equal(a.gear,oldGear)
 launch(a);assert.equal(a.gear.damage,1.03);assert.deepEqual(a.gear.mods,[])
 const after=shop.read(a)
 a.account.logout()
 await login(a,'Bob')
 assert.equal(shop.total(a),0);assert.equal(shop.stats(a).length,0)
 assert.equal(a.reset(0,false,true),false)
 launch(a);assert.deepEqual(a.gear,standard)
 a.account.logout()
 await login(a,'Alice')
 assert.deepEqual(shop.read(a),after)
 launch(a,true);assert.equal(a.oldChallenge,43000)
 checkSupplies();checkLimits()
 await checkPluginJourney();await checkMigration()
 console.log('PASS 普通首通与津贴、实弹伤害和插件、跨设备重配及换号、挑战解锁与全关补给统一、成绩分离与云端候选')
}
main().catch(e=>{console.error(e);process.exitCode=1})
