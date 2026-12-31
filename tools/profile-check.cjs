'use strict'
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {merge,workshop}=require('../minigame/archive')
const {geometry}=require('../minigame/controls')
const {drive,seeded}=require('./balance.cjs')

let user='Alice',offline=false,stamp=3e11,stall
const archives={}
async function cloud({action,user:id,data}){
 if(offline)throw Error('offline')
 if(action==='login')return {ok:true,user,data:merge(archives[user])}
 assert.equal(action,'sync')
 if(id!==user)return {ok:false,reason:'AUTH'}
 if(stall){const hold=stall;stall=null;await hold}
 const result=archives[id]=merge(archives[id],data)
 return {ok:true,user:id,data:result}
}
function phone(store={},extra={}){
 const data={'harbor-v1-guide':'off','harbor-v1-intros':14,...store}
 const env={read:k=>data[k],write:(k,v)=>{data[k]=v},cloud,now:()=>++stamp,...extra}
 return {env,data,game:create(env)}
}
const geo=geometry(844,0,0,57),base=geo.base
const layout=geo.encode({...base,left:base.right,right:base.left})
async function checkWorkshop(){
 const original={at:900,levels:[5,2,4,0,3,0,1,2],mods:['reserve']}
 const migrated=workshop(original)
 assert.deepEqual(migrated.levels,[0,2,4,0,3,0,1,2,0,0,0,0,0,0,0,0])
 assert.deepEqual(migrated.picks,[null,null])
 assert.deepEqual(workshop(migrated),migrated)
 assert.equal(original.levels[0],5)
 assert.deepEqual(merge({workshop:original}).workshop,migrated)
 assert.equal(merge({pluginBits:3},{pluginBits:5}).pluginBits,7)
 assert.equal(merge({pluginBits:3},{pluginBits:8}).pluginBits,3)
 user='Mechanic'
 const local=phone({'harbor-v1-workshop':JSON.stringify(original),'harbor-v1-pluginBits':'1'})
 const a=local.game.account,b=phone().game.account
 assert.equal(a.load('pluginBits'),1)
 assert(await a.login()&&await a.flush())
 assert.deepEqual(JSON.parse(a.load('workshop')),migrated)
 assert.deepEqual(archives.Mechanic.workshop,migrated)
 assert(await b.login()&&await b.flush())
 assert.equal(b.load('pluginBits'),1)
 a.save('pluginBits',2);b.save('pluginBits',4)
 a.save('arsenalBits',1);b.save('arsenalBits',6)
 const next={...migrated,at:1200,levels:[1,2,0,0,1,0,2,3,1,2,3,4,5,0,1,2],mods:['last'],picks:[[5,2,4],[6,3,1]]}
 b.save('workshop',JSON.stringify(next))
 assert(await b.flush()&&await a.flush()&&await b.flush(true))
 assert.deepEqual(JSON.parse(a.load('workshop')),next)
 for(const account of [a,b])assert.equal(account.load('pluginBits'),7)
 assert.equal(archives.Mechanic.pluginBits,7)
 for(const account of [a,b])assert.equal(account.load('arsenalBits'),7)
 a.logout()
 assert.equal(a.load('pluginBits'),1)
 user='NewMechanic'
 assert(await a.login()&&await a.flush())
 assert.equal(a.load('arsenalBits'),0)
 assert.equal(a.load('pluginBits'),0)
 assert(!a.load('workshop'))
 a.save('pluginBits',8);a.save('pluginBits',-1)
 assert.equal(a.load('pluginBits'),0)
 a.logout();user='Mechanic'
 assert(await a.login()&&await a.flush())
 assert.equal(a.load('pluginBits'),7)
 assert.deepEqual(JSON.parse(a.load('workshop')),next)
 console.log('PASS 旧八项改装仅退回首项、十六项和配装同步、武器和插件多端合并和换号隔离')
}
async function checkFragments(){
 const phoneA=phone(),a=phoneA.game.account,b=phone().game.account
 assert.equal(a.fragmentBits(),0)
 for(const id of [0,3,4,8,-1,'2'])assert.equal(a.takeFragment(id),false)
 assert(a.takeFragment(2));assert(!a.takeFragment(2))
 assert.equal(create(phoneA.env).account.fragmentBits(),2)
 user='Cartographer'
 assert(await a.login()&&await a.flush())
 assert(await b.login()&&await b.flush())
 assert.equal(b.fragmentBits(),2)
 offline=true;assert(b.takeFragment(1));assert.equal(await b.flush(),false)
 offline=false;assert(await b.flush()&&await a.flush(true))
 assert.equal(a.fragmentBits(),3)
 a.logout()
 user='NewCartographer'
 assert(await a.login()&&await a.flush())
 assert.equal(a.fragmentBits(),0)
 a.logout()
 user='Cartographer'
 assert(await a.login()&&await a.flush())
 assert.equal(a.fragmentBits(),3)
 console.log('PASS 残图逆序拾取、游客导入、重启、断网重传、换号和跨设备合并')
}
async function checkFieldGuide(){
 const blank=Array(12).fill(0)
 const old=JSON.stringify({counts:{phone:1},best:20})
 const legacy=phone({'harbor-v1-bossLog2':old,'harbor-v1-bossLog4':old,
   'harbor-account-clears-guest-head':JSON.stringify({stats:{kills:99},rows:[],offset:0})}).game.account
 assert(legacy.metBoss(2)&&legacy.metBoss(4))
 assert(legacy.hasCrabMail()&&!legacy.hasQueenDrop(),'旧灯母击破只解锁相遇，不补发夜灯')
 assert.deepEqual(legacy.enemyCounts(),blank,'不得根据总击退数推断各类小怪')
 const orphan=phone({'harbor-v1-queenDrop':'1'}).game.account
 assert(!orphan.hasQueenDrop()&&!orphan.takeQueenDrop())
 orphan.defeated(4,22)
 assert(!orphan.hasQueenDrop(),'无效的旧标记不能在新击破后自动生效')
 assert(orphan.takeQueenDrop()&&!orphan.takeQueenDrop())
 orphan.defeated(4,20)
 assert(orphan.hasQueenDrop())

 user='Scout'
 let requests=0
 const local=phone({}, {cloud:event=>{requests++;return cloud(event)}})
 const a=local.game.account
 assert(!a.meetBoss(1)&&!a.metBoss(1)&&!a.metBoss(2)&&!a.metBoss(4))
 assert(a.meetBoss(2)&&!a.meetBoss(2)&&a.metBoss(2)&&!a.hasCrabMail())
 for(const i of [-1,1.5,12,'0',NaN])assert(!a.defeatEnemy(i))
 for(const i of [0,1,2,3,4,4])assert(a.defeatEnemy(i))
 const guestCounts=[1,1,1,1,2,0,0,0,0,0,0,0]
 const cold=create(local.env).account
 assert(cold.metBoss(2)&&!cold.metBoss(4))
 assert.deepEqual(cold.enemyCounts(),guestCounts)
 assert(await a.login()&&await a.flush())
 const count=requests
 a.meetBoss(4)
 assert(!a.takeQueenDrop()&&!a.hasQueenDrop())
 a.defeatEnemy(1);a.defeatEnemy(4)
 assert.equal(requests,count,'击败小怪时不应逐只发出同步请求')
 assert(await a.flush())
 const b=phone().game.account
 assert(await b.login()&&await b.flush())
 assert(b.metBoss(2)&&b.metBoss(4)&&!b.hasQueenDrop())
 assert.deepEqual(b.enemyCounts(),[1,2,1,1,3,0,0,0,0,0,0,0])
 a.defeatEnemy(4);b.defeatEnemy(4)
 await Promise.all([a.flush(),b.flush()])
 await a.flush(true);await b.flush(true)
 assert.deepEqual(a.enemyCounts(),[1,2,1,1,5,0,0,0,0,0,0,0])
 assert.deepEqual(a.enemyCounts(),b.enemyCounts())
 b.defeated(4,31);await b.flush();await a.flush(true)
 assert(!a.hasQueenDrop()&&!a.hasCrabMail())
 offline=true
 a.defeatEnemy(1)
 assert(a.takeQueenDrop()&&a.hasQueenDrop()&&!await a.flush())
 a.logout()
 assert(!a.hasQueenDrop()&&!a.metBoss(4)&&a.metBoss(2))
 assert.deepEqual(a.enemyCounts(),guestCounts)
 offline=false;user='Pilot'
 assert(await a.login()&&await a.flush())
 assert(!a.metBoss(2)&&!a.metBoss(4)&&!a.hasQueenDrop())
 assert.deepEqual(a.enemyCounts(),blank)
 a.logout();user='Scout'
 const returner=create(local.env).account
 assert(await returner.login()&&await returner.flush())
 assert(await b.flush(true))
 assert(b.hasQueenDrop()&&!b.takeQueenDrop())
 assert.deepEqual(b.enemyCounts(),[1,3,1,1,5,0,0,0,0,0,0,0])
 assert.equal(archives.Scout.stages[4].album,0,'夜灯不占沿途藏品位')
 assert.equal(archives.Scout.bossMet,20)
 let resume
 stall=new Promise(resolve=>{resume=resolve})
 const pending=returner.flush(true)
 returner.defeatEnemy(2);returner.defeatEnemy(2)
 resume()
 assert(await pending&&await b.flush(true))
 assert.deepEqual(b.enemyCounts(),[1,3,3,1,5,0,0,0,0,0,0,0],'上一轮同步的回包不能清掉刚击败的小怪')
 const low=phone(),write=low.env.write
 let full=true
 low.env.write=(k,v)=>full&&k.endsWith('-Scout-enemyLog')?false:write(k,v)
 const limited=create(low.env).account
 assert(await limited.login())
 limited.defeatEnemy(3)
 assert(!await limited.flush())
 assert.equal(limited.state,'storage')
 assert.deepEqual(limited.enemyCounts(),[1,3,3,2,5,0,0,0,0,0,0,0])
 full=false
 assert(await limited.flush()&&await b.flush(true))
 assert.deepEqual(b.enemyCounts(),[1,3,3,2,5,0,0,0,0,0,0,0],'本机空间恢复后补写，不重复累计')
 user='Alice'
 console.log('PASS 分类击退、多端合并、游客归属、首领初遇、灯母夜灯、断网与换号')
}
async function checkFirstRun(){
 const prev=user
 const {game:s}=phone({},{lobby:true})
 const a=s.account
 user='NewDiver'
 assert(await a.login())
 s.reset(0,false,false,'ready','fresh')
 assert.equal(s.mode,'intro')
 assert(!s.optedOut&&!s.taught&&!s.intros)
 a.save('started',1)
 s.finishOpening(false)
 assert.equal(+a.load('featureBits')||0,0,'加载失败不记录已看完')
 s.finishOpening();s.optIn(false)
 a.save('hints',32);a.save('intros',2)
 assert(await a.flush())
 assert.equal(archives.NewDiver.started,1)
 assert.equal(archives.NewDiver.featureBits,4)
 a.logout()
 user='SecondDiver'
 assert(await a.login())
 assert(!s.chosen&&!s.optedOut&&!s.taught&&!s.intros&&!s.hints)
 assert(!+a.load('started')&&!+a.load('featureBits'))
 s.reset(0,false,false,'ready','fresh')
 s.optIn(true)
 assert.equal(s.lesson,'move')
 assert(await a.flush())
 a.logout()
 user='NewDiver'
 assert(await a.login())
 assert(s.chosen&&s.optedOut&&!s.taught)
 assert.equal(s.hints,32);assert.equal(s.intros,2)
 a.logout();user=prev
 console.log('PASS 同机换号独立记录教学、提示与开场状态')
}
async function check(){
 await checkFirstRun()
 await checkWorkshop()
 await checkFragments()
 await checkFieldGuide()
 const marker='harbor-v1-crabMail',bossKey='harbor-v1-bossLog2',albumKey='harbor-v1-album2'
 const log=JSON.stringify({counts:{old:1},best:24})
 for(const [flag,owned] of [[undefined,true],['',true],[0,false],[1,true],['0',false],['1',true]]){
   const legacy=phone({[bossKey]:log,[marker]:flag,[albumKey]:3}).game.account
   assert.equal(legacy.hasCrabMail(),owned,'旧版、微信空值及数值标志')
   assert.equal(legacy.load('album2'),owned?11:3,'旧档保留原藏品，仅补记已解锁的信件')
   legacy.defeated(2,28)
   assert.equal(legacy.hasCrabMail(),owned,'再次击破保留原拾取状态')
 }
 const missed=phone({[albumKey]:15,[bossKey]:log,[marker]:'0'}).game.account
 assert.equal(missed.load('album2'),7)
 assert(!missed.hasCrabMail())
 const guest=phone({[marker]:1,[albumKey]:2}).game.account
 assert(!guest.hasCrabMail()&&!guest.takeCrabMail(),'无击破不能只凭标志开信')
 guest.defeated(4,30)
 assert(!guest.takeCrabMail(),'灯母不能掉落蟹不让的信')
 guest.defeated(2,30)
 assert(!guest.hasCrabMail()&&guest.takeCrabMail()&&guest.hasCrabMail())
 assert.equal(guest.load('crabMail'),'1')
 assert.equal(guest.load('album2'),10)
 assert(!guest.takeCrabMail(),'同一封信不能重复领取')
 guest.defeated(2,29)
 assert(guest.hasCrabMail())
 console.log('PASS legacy and current guest mail, manual pickup, repeat defeat and unrelated boss')
 const first=phone({'harbor-v1-open':4,'harbor-v1-last':2,'harbor-v1-album2':1,'harbor-v1-bestBoss2':124})
 const a=first.game
 a.begin();a.pause()
 a.saveLayout(layout)
 a.account.defeated(2,26)
 assert.equal(first.data[marker],'0')
 assert.equal(create(first.env).account.hasCrabMail(),false,'击破后未拾取，重启仍应锁定')
 assert(await a.account.login())
 assert(await a.account.flush())
 assert.equal(a.level,2)
 assert.equal(a.mode,'pause')
 assert.equal(archives.Alice.stages[2].album,1)
 assert.equal(archives.Alice.stages[2].best,124)
 assert.equal(archives.Alice.crabMail,0)
 assert.deepEqual(archives.Alice.layout,layout)
 const b=phone().game
 await b.account.login()
 await b.account.flush()
 assert.equal(b.unlocked,4)
 assert.equal(b.bests[2],124)
 assert.equal(b.album[2],1)
 assert.deepEqual(b.bossRecords[2],{kills:1,best:26})
 assert(!b.account.hasCrabMail())
 assert.deepEqual(b.readLayout(),layout)
 b.reset(2)
 const visit=(s,d)=>{
   const {x,y}=s.sea.at(d)
   Object.assign(s.p,{x,y})
   s.exploration.visit()
 }
 visit(b,2610)
 b.exploration.flush()
 const prior=a.exploration.percent()
 visit(a,1720)
 b.account.save('bestBoss2',115)
 b.account.save('album2',3)
 b.account.defeated(2,32)
 b.saveLayout(null)
 await b.account.flush()
 await a.account.flush(true)
 assert(a.exploration.percent()>prior)
 a.exploration.flush()
 await a.account.flush()
 const map=archives.Alice.stages[2].survey
 assert(map.includes('|')&&map.split('|')[1].split('1').length>10,'双端已探索区段未合并')
 assert.equal(a.bests[2],115)
 assert.equal(a.album[2],3)
 const coral=a.relics[1],supply=a.items.find(k=>k.x===coral.x&&k.y===coral.y)
 assert(coral.gone&&supply.kind==='tank','同步到已入柜的红珊瑚枝后，原位应替换为满氧瓶')
 supply.gone=true
 await a.account.flush(true)
 assert(a.items.includes(supply)&&supply.gone,'再次同步不能刷新已领取的补给')
 assert.equal(a.readLayout(),null)
 assert.deepEqual(a.bossRecords[2],{kills:2,best:26})
 assert(!a.account.hasCrabMail(),'双端只击破未拾取不应解锁')
 assert.deepEqual(create(first.env).readLayout(),layout,'游客按键独立')
 // 登录后网络断开，先在本机保存，退出且重启后仅向原账号补传。
 offline=true
 a.account.save('album2',7)
 a.account.defeated(2,20)
 assert(a.account.takeCrabMail())
 assert.equal(first.data['harbor-account-Alice-crabMail'],'1')
 assert.equal(first.data['harbor-account-Alice-album2'],15)
 assert.equal(first.data[albumKey],1)
 assert.equal(first.data[marker],'0')
 assert(!await a.account.flush())
 assert.equal(a.account.state,'offline')
 assert.equal(archives.Alice.stages[2].album,3)
 assert.equal(archives.Alice.crabMail,0)
 a.account.logout()
 assert(!a.account.hasCrabMail())
 assert.equal(a.mode,'pause')
 assert.equal(a.album[2],1)
 assert.equal(await create(first.env).account.start(),false)
 offline=false;user='Bob'
 archives.Bob=merge({open:4})
 a.elapsed=99;a.cacheMask=2
 await a.account.login()
 await a.account.flush()
 assert.equal(a.mode,'pause')
 assert.equal(a.cacheMask,0)
 assert.equal(a.elapsed,0)
 assert.equal(a.readLayout(),null)
 assert.equal(a.bossRecords[2].kills,0)
 assert(!a.account.hasCrabMail())
 assert.equal(archives.Bob.stages[2].album,0)
 a.reset(2);assert(!a.relics.some(r=>r.gone))
 user='Alice'
 assert(!await a.account.flush(true))
 assert.equal(a.account.user,'','云端身份明确拒绝时退出')
 const c=create(first.env)
 await c.account.login();await c.account.flush()
 assert.deepEqual(c.bossRecords[2],{kills:3,best:20})
 assert(c.account.hasCrabMail())
 assert.equal(archives.Alice.crabMail,1)
 assert(await b.account.flush(true))
 assert(b.account.hasCrabMail()&&!b.account.takeCrabMail(),'旧回包不得覆盖已拾取的信')
 assert.equal(archives.Alice.stages[2].album,15)
 assert.equal(b.account.load('album2'),15)
 assert.equal(b.album[2],15)
 // 请求期间再次保存，回包不得抹掉新资料。退出后旧回包无权切回旧账号。
 let resume
 stall=new Promise(r=>{resume=r})
 c.saveLayout(layout)
 const pending=c.account.flush()
 c.account.save('bestBoss2',102);c.account.defeated(2,21)
 resume()
 assert(await pending)
 assert.equal(c.bests[2],102)
 assert.deepEqual(c.bossRecords[2],{kills:4,best:20})
 stall=new Promise(r=>{resume=r})
 const delayed=c.account.flush(true)
 c.account.logout()
 user='Bob'
 await c.account.login();await c.account.flush()
 resume()
 assert(!await delayed)
 assert.equal(c.account.user,'Bob')
 assert.equal(c.album[2],0)
 user='Alice'
 const next=create(first.env)
 assert(!await next.account.start(),'重启后微信换号不应直接导入')
 assert.equal(next.account.user,'')
 assert.equal(first.data['harbor-account-auto'],'')
 const low=phone()
 const write=low.env.write
 low.env.write=(k,v)=>k.endsWith('-owner')?false:write(k,v)
 assert(!await create(low.env).account.login())
 low.env.write=(k,v)=>k.endsWith('-Alice-album3')?false:write(k,v)
 const d=create(low.env)
 await d.account.login()
 d.account.save('album3',4)
 assert(!await d.account.flush(true))
 assert.equal(d.account.load('album3'),4)
 assert.equal(d.account.state,'storage')
 assert.equal(archives.Alice.stages[3].album,4)
 console.log('PASS two-device sync, best records, layout reset, per-user isolation, offline retries, late replies and storage failure')

 const demo=phone({'harbor-v1-open':4},{cloud:undefined,random:seeded(42),bossPreview:3})
 const g=demo.game
 await g.account.login()
 await g.account.flush()
 g.reset(2);g.begin()
 for(let i=0;i<6000&&g.boss.active&&g.mode==='play';i++)drive(g,g.goal)
 await g.account.flush()
 assert.equal(g.bossRecords[2].kills,1)
 assert(g.bossRecords[2].best>1)
 assert(!g.account.hasCrabMail()&&g.boss.mailDrop,'击破后需要亲自游近拾取信件')
 for(let i=0;i<300&&g.boss.mailDrop;i++){
   const drop=g.boss.mailDrop
   g.move(drop.x-g.p.x,drop.y-g.p.y)
   g.tick(1/60)
 }
 await g.account.flush()
 assert.equal(g.account.load('album2'),8,'拾取后立即存入藏品，不必送达')
 assert.equal(g.album[2],8)
 assert.equal(g.cacheMask,8)
 const cold=create(demo.env)
 assert(await cold.account.start())
 await cold.account.flush()
 assert.equal(cold.level,2)
 assert.deepEqual(cold.bossRecords,g.bossRecords)
 assert.equal(cold.account.load('album2'),8)
 assert.equal(cold.album[2],8)
 assert(cold.account.hasCrabMail())
 cold.account.logout()
 assert.equal(cold.bossRecords[2].kills,0)
 assert.equal(cold.album[2],0)
 console.log('PASS real encounter defeat, manual rare letter pickup, saved before delivery, remembered login and logout')
}
check().catch(e=>{console.error(e);process.exitCode=1})
