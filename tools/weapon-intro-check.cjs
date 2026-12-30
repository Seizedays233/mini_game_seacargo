'use strict'
// 两份本机存储和一个内存云档。开局就能切换整套配装，接近任何宝箱均不弹武器介绍。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const shop=require('../minigame/workshop')
const {isChest}=require('../minigame/arsenal')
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
 assert(s.owned.every(Boolean));assert.deepEqual(s.ammo,s.capacity)
 for(const slot of [1,2,3,0]){s.choose(slot);assert.equal(s.weapon,slot)}
}
function visit(s,id,dropped){
 const gun=s.guns.indexOf(id)
 assert(gun>0)
 const item={kind:'gun',gun,x:s.p.x,y:s.p.y,dropped,age:1,amount:6}
 const ammo=--s.ammo[gun],selected=s.weapon
 s.items=[item]
 s.tick(1/60)
 const desc=s.weapons[id]+' / '+(dropped?'敌人掉落':'地图宝箱')
 assert(isChest(s,item)&&!item.gone,desc+' 不应自动拾取')
 assert.equal(s.mode,'play',desc+' 不应弹出初见说明')
 assert.equal(s.ammo[gun],ammo,desc+' 不应补入弹匣')
 assert.equal(s.weapon,selected,desc+' 不应切换当前枪')
}
async function check(){
 const phone=device(),tablet=device()
 const a=await phone('Alice')
 start(a,5,[4,5,6])
 visit(a,5,false)
 visit(a,5,true)
 visit(a,5,false)
 // 重开第一章并换槽，所有已配装武器都能使用。
 start(a,0,[5,4,6])
 visit(a,5,true)
 visit(a,4,true)
 visit(a,4,false)
 assert(await a.account.flush())
 a.account.logout()
 const b=await phone('Alice')
 start(b,10,[6,4,5])
 visit(b,5,false)
 visit(b,4,true)
 assert(await b.account.flush())
 const c=await tablet('Alice')
 start(c,10,[4,5,6])
 visit(c,5,true)
 visit(c,4,false)
 visit(c,6,false)
 assert(await c.account.flush())
 // 平板同步后，手机正在进行的航程同样不能被弹框打断。
 assert(await b.account.flush(true))
 visit(b,6,true)
 b.account.logout()
 const other=await phone('Bob')
 start(other,10,[4,5,6])
 visit(other,5,true)
 visit(other,5,false)
 assert(await other.account.flush())
 console.log('PASS 全配装开局可用，地图与敌人宝箱在重开、换槽、换章、重登、换设备和换号后均不弹武器介绍')
}
check().catch(e=>{console.error(e);process.exitCode=1})
