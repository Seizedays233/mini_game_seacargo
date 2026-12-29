'use strict'
// 两份本机存储和一个内存云档。只替换玩家脚下的掉落物，拾取和存档都走游戏逻辑。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const shop=require('../minigame/workshop')
const {merge}=require('../minigame/archive')

const archives=new Map()
function device(){
 const disk=new Map()
 return async user=>{
   const s=create({
     lobby:true,read:k=>disk.get(k),write:(k,v)=>disk.set(k,v),
     async cloud({action,user:id,data}){
       const prior=archives.get(user)||{started:1,open:10,arsenalBits:7}
       if(action==='login')return {ok:true,user,data:merge(prior)}
       assert.equal(action,'sync')
       assert.equal(id,user)
       const next=merge(prior,data)
       archives.set(user,next)
       return {ok:true,user,data:next}
     }
   })
   assert(await s.account.login()&&await s.account.flush())
   return s
 }
}
function start(s,level,picks){
 assert.equal(shop.select(s,level,false,picks),'')
 assert(s.reset(level,false,false,'ready','fresh'))
 s.begin()
 assert(s.rogue)
 assert.deepEqual(s.guns,[0,...picks])
}
function pick(s,id,dropped,first){
 const gun=s.guns.indexOf(id)
 assert(gun>0)
 const item={kind:'gun',gun,x:s.p.x,y:s.p.y,dropped,age:1,amount:6}
 const owned=s.owned[gun],ammo=s.ammo[gun],reserve=s.reserveAmmo[gun]
 s.items=[item]
 s.tick(1/60)
 const desc=s.weapons[id]+' / '+(dropped?'敌人掉落':'地图武器箱')
 assert(item.gone&&s.owned[gun],desc+' 未拾取')
 assert.equal(s.mode,first?'weapon':'play',desc+' 初次拾取提示错误')
 if(owned){
   assert.equal(s.ammo[gun],ammo,desc+' 不应直接补入弹匣')
   assert.equal(s.reserveAmmo[gun],reserve+(dropped?item.amount:s.capacity[gun]),desc+' 备弹不符')
 }
 if(first){
   assert.equal(s.guns[s.lastGun],id)
   s.understood()
 }
}
async function check(){
 const phone=device(),tablet=device()
 const a=await phone('Alice')
 start(a,5,[4,5,6])
 pick(a,5,false,true)
 pick(a,5,true,false)
 pick(a,5,false,false)
 // 重开第一章并换槽。原槽位换成另一把从未捡过的武器，仍要说明。
 start(a,0,[5,4,6])
 pick(a,5,true,false)
 pick(a,4,true,true)
 pick(a,4,false,false)
 assert(await a.account.flush())
 a.account.logout()
 const b=await phone('Alice')
 start(b,10,[6,4,5])
 pick(b,5,false,false)
 pick(b,4,true,false)
 assert(await b.account.flush())
 const c=await tablet('Alice')
 start(c,10,[4,5,6])
 pick(c,5,true,false)
 pick(c,4,false,false)
 pick(c,6,false,true)
 assert(await c.account.flush())
 // 平板新认识的枪合入手机正在进行的航程，不能被旧设备的上报覆盖。
 assert(await b.account.flush(true))
 pick(b,6,true,false)
 b.account.logout()
 const other=await phone('Bob')
 start(other,10,[4,5,6])
 pick(other,5,true,true)
 pick(other,5,false,false)
 assert(await other.account.flush())
 console.log('PASS 武器说明按账号和枪型只弹一次，覆盖掉枪、武器箱、补备弹、重开、换槽、换章、重登、换设备和换号')
}
check().catch(e=>{console.error(e);process.exitCode=1})
