'use strict'
// node tools/arsenal-check.cjs。只使用内存存档，经过真实航道、拾取、扳机、升级与复活路径。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const shop=require('../minigame/workshop')
const arsenal=require('../minigame/arsenal')
const rescue=require('../minigame/rescue-snapshot')
const lobby=require('../minigame/lobby')
function device(extra={},options={}){
 const state={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':127,...extra}
 const sounds=[]
 const env={read:k=>state[k],write:(k,v)=>{state[k]=v},sound:k=>sounds.push(k),...options}
 return {s:create(env),restart:()=>create(env),sounds}
}
const tick=(s,n=1)=>{while(n-->0)s.tick(1/60)}
const armed={'harbor-v1-arsenalBits':7,'harbor-v1-workshop':JSON.stringify({picks:[[4,5,6],[5,6,4]]})}
{
 // 通关第一章只开放 2-1 入口。老档中提前调过的枪序不得覆盖第二章的首次发枪。
 const old={levels:[1],mods:['reserve'],picks:[[3,1,2],[3,2,1]]}
 const data={'harbor-v1-open':5,'harbor-v1-stamps4':1,'harbor-v1-pluginBits':1,'harbor-v1-workshop':JSON.stringify(old)}
 const {s,restart}=device(data)
 s.account.user='test'
 const buttons=[],words=[],noop=()=>{},register=id=>buttons.push(id)
 const page=lobby({},s,{board:(y,i,title,sub)=>sub?.(),plateButton:register,register,equipment:noop,box:noop,line:noop,ring:noop,label:t=>words.push(t)}, {})
 const draw=()=>{buttons.length=0;words.length=0;page.drawBoard(0)}
 for(const standard of [false,true]){
   s.reset(4,false,standard)
   assert.deepEqual(s.guns,[0,1,2,3])
   assert(!arsenal.canSelect(s))
   assert(shop.select(s,4,standard,[3,2,1]))
   page.open('routes',true)
   for(const id of [standard?'standard':'ordinary','chapterSwitch','loadGuns']){
     page.act(id);draw()
     assert(!buttons.includes('loadGuns')&&!buttons.includes('setGun-1'))
     assert(words.includes('进入 2-1 后可自选武器'))
   }
 }
 s.reset(5)
 assert.deepEqual(s.guns,[0,4,5,6])
 assert.deepEqual(s.owned,[true,false,false,false])
 assert.deepEqual(shop.read(s).picks,[null,null])
 assert.equal(shop.read(s).levels[0],1)
 assert.deepEqual(shop.read(s).mods,['reserve'])
 page.open('routes');draw();assert(buttons.includes('loadGuns'))
 assert.deepEqual(restart().guns,[0,4,5,6])
 // 旧记录能证明进过第二章时，即使仍偏好第一章的三把枪也保留原选择。
 for(const proof of [{'harbor-v1-arsenalBits':1},{'harbor-v1-arsenalBits':7},{'harbor-v1-open':6},{'harbor-v1-stamps5':1}]){
   const existing=device({...data,...proof}).s
   existing.reset(5)
   assert.deepEqual(existing.guns,[0,...old.picks[0]])
   assert.deepEqual(shop.read(existing).picks,old.picks)
 }
}
{
 // 1-2 的箱子随种子与跨章配装变化，教学提示跟随当前实际武器。
 for(let i=0;i<12;i++){
   const {s}=device(armed,{rogueStart:{mode:'stage',level:1,seed:123456+37*i}})
   s.begin()
   Object.assign(s.p,s.sea.at(210))
   const box=s.items.find(o=>o.kind==='gun')
   assert(s.getHint()?.text.endsWith(s.weapons[s.guns[box.gun]]))
   box.gone=true
   assert(!s.getHint())
 }
}
function travel(s,level,standard=false){
 assert.equal(s.reset(level,false,standard),true)
 s.begin()
 assert.deepEqual(s.owned,[true,false,false,false])
 assert.deepEqual(s.ammo,[12,0,0,0])
}
{
 assert.equal(device({'harbor-v1-open':4}).s.unlocked,4)
 for(const key of ['stamps4','bestBoss4']){
   const {s}=device({'harbor-v1-open':4,['harbor-v1-'+key]:1})
   assert.equal(s.unlocked,5)
   assert.equal(s.reset(5),true)
 }
 const {s,restart}=device({'harbor-v1-open':5,'harbor-v1-intros':14,'harbor-v1-stamps4':1})
 for(const id of [4,5,6]){
   assert(!arsenal.unlocked(s,id))
   assert(shop.change(s,'up',id+9))
   assert(shop.select(s,5,false,[id,1,2]))
 }
 travel(s,4)
 assert.deepEqual(s.guns,[0,1,2,3])
 assert.equal(s.account.load('arsenalBits'),0)
 travel(s,5)
 assert.deepEqual(s.guns,[0,4,5,6])
 assert.equal(restart().account.load('arsenalBits'),7)
 for(const id of [4,5,6]){
   assert(arsenal.unlocked(s,id))
   const item=s.items.find(i=>i.gun===id-3)
   assert(item)
   Object.assign(s.p,{x:item.x,y:item.y});tick(s)
   assert.equal(s.mode,'weapon')
   assert.equal(s.guns[s.weapon],id)
   assert.equal(s.ammo[s.weapon],arsenal.capacity[id])
   s.understood()
   assert.equal(shop.change(s,'up',id+9),'')
 }
 travel(s,5)
 Object.assign(s.p,s.sea.at(184));tick(s)
 assert.equal(s.mode,'play','再次拾取不重复挡屏')
 for(const bits of [1,3,5]){
   const old=device({'harbor-v1-open':5,'harbor-v1-arsenalBits':bits}).s
   assert([4,5,6].every(id=>arsenal.unlocked(old,id)))
   travel(old,5)
   assert.equal(old.account.load('arsenalBits'),7)
   assert.deepEqual(old.guns,[0,4,5,6])
 }
 assert.deepEqual(arsenal.loadout(s,4,false,null),[0,1,2,3])
 assert.deepEqual(arsenal.loadout(s,5,false,null),[0,4,5,6])
 assert.equal(shop.select(s,0,false,[4,5,6]),'')
 assert.equal(shop.select(s,5,true,[5,6,4]),'')
 assert(shop.select(s,0,true,[5,6,4]))
 assert(shop.select(s,0,false,[1,1,2]))
 const cold=restart()
 cold.unlocked=9;cold.stamps.fill(1)
 for(let i=0;i<10;i++){
   travel(cold,i)
   assert.deepEqual(cold.guns,[0,4,5,6])
   assert.equal(cold.gear.scatter,1.03);assert.equal(cold.gear.charged,1.03);assert.equal(cold.gear.disc,1.03)
   travel(cold,i,true)
   assert.deepEqual(cold.guns,i<5?[0,1,2,3]:[0,5,6,4])
   assert.deepEqual(cold.gear,shop.gear())
 }
 assert.equal(shop.select(cold,9,true,[3,1,2]),'')
 travel(cold,5,true);assert.deepEqual(cold.guns,[0,3,1,2])
 Object.assign(cold.p,cold.sea.at(184));tick(cold)
 assert.equal(cold.ammo[1],8)
 assert.deepEqual(shop.read(cold).picks,[[4,5,6],[3,1,2]])
}
{
 const {s}=device({}, {previewRun:true})
 for(let level=5;level<10;level++){
   travel(s,level)
   assert.deepEqual(s.guns,[0,4,5,6])
   for(const id of [4,5,6]){
     assert(arsenal.unlocked(s,id),'试玩图鉴可查 '+id)
     const item=s.items.find(i=>i.gun===id-3)
     // 2-4 第二个武器箱在诱灯之后，直接传到箱子上会先触发扑咬。
     if(level===8&&id===5){
       Object.assign(s.p,{x:s.lure.x,y:s.lure.y-80});tick(s)
       assert.equal(s.lure.stage,'strike')
       s.dash()
       for(let n=0;n<100&&s.lure.stage!=='report';n++)tick(s)
       assert.equal(s.lure.stage,'report')
     }
     Object.assign(s.p,{x:item.x,y:item.y});tick(s)
     assert.equal(s.guns[s.weapon],id)
     assert.equal(s.ammo[id-3],arsenal.capacity[id])
     assert.equal(s.account.load('arsenalBits'),0)
   }
 }
 travel(s,0)
 assert(!arsenal.unlocked(s,4),'第一章节审关隔离')
}
{
 // 邮路按钮、换位、推荐、不同模式及第一章挑战灰锁。
 const {s}=device(armed)
 s.account.user='test'
 const buttons=new Set(),words=[]
 const noop=()=>{},register=id=>buttons.add(id)
 const board=(y,i,title,sub)=>{if(typeof sub==='function')sub()}
 const page=lobby({},s,{board,plateButton:register,register,equipment:noop,box:noop,line:noop,ring:noop,label:x=>words.push(x)}, {})
 const draw=()=>{buttons.clear();words.length=0;page.drawBoard(0)}
 const click=id=>{assert(buttons.has(id),id);page.act(id);draw()}
 page.open('routes');draw();click('loadGuns')
 click('setSlot-2');click('setGun-6')
 assert.deepEqual(shop.read(s).picks,[[4,6,5],[5,6,4]])
 click('harborBack');click('standard');click('chapterSwitch');click('loadGuns')
 assert(words.includes('本章挑战禁用'))
 click('setGun-5');assert.deepEqual(shop.read(s).picks[1],[5,6,4])
 click('resetGuns');assert.deepEqual(shop.read(s).picks,[[4,6,5],null])
}
// 第一章武器跨章、换槽仍按武器本身的射速连射。每次只扣一发，耗尽不能误射铆钉。
for(const level of [0,5])for(const [id,frames] of [[0,12],[1,5],[2,22],[3,53]]){
 const {s}=device()
 if(level===5)assert.equal(shop.select(s,level,false,[3,1,2]),'')
 travel(s,level)
 const slot=s.guns.indexOf(id)
 assert(slot>=0)
 s.owned[slot]=true;s.ammo[slot]=3;s.choose(slot)
 s.aim(0,-1,40);assert.equal(s.fired,1)
 for(let n=1;n<=2;n++){
   tick(s,frames-1);assert.equal(s.fired,n)
   tick(s);assert.equal(s.fired,n+1)
 }
 assert.equal(s.ammo[slot],0)
 if(id){
   assert.equal(s.weapon,0)
   s.aim(1,0,40);tick(s,60);assert.equal(s.fired,3)
   s.off();s.aim(1,0,40);assert.equal(s.fired,4)
 }else{
   tick(s,71);assert.equal(s.fired,3)
   tick(s);assert.equal(s.fired,4)
 }
 s.pause();s.resume();tick(s,60);assert.equal(s.fired,4)
}
function range(slot,d=78){
 const {s,sounds}=device(armed)
 travel(s,0)
 s.p.y=s.startY-270
 s.items=[];s.barrels=[];s.walls=[]
 const e={id:100,x:s.p.x,y:s.p.y-d,ox:s.p.x,oy:s.p.y-d,hp:500,max:500,elite:true,type:1,
   r:13,phase:0,angle:0,flash:0,wait:10,state:'rest',group:-1}
 s.enemies=[e]
 s.ammo=s.capacity.slice();s.owned.fill(true);s.choose(slot)
 return {s,e,sounds}
}
// 9 颗弹丸覆盖 32°，近、中、远距离分别命中 9、5、3 颗。
for(const [d,damage] of [[26,63],[78,35],[156,21]]){
 const {s,e,sounds}=range(1,d)
 s.aim(0,-1,40);s.off();tick(s)
 assert.equal(e.max-e.hp,damage);assert.equal(e.chain,1)
 assert.equal(s.fired,1);assert.equal(s.ammo[1],17);assert.equal(s.shotCounts[1],1)
 const pellets=s.effects.filter(f=>f.type==='pellet')
 assert.equal(pellets.length,9)
 assert(Math.abs(pellets[8].a-pellets[0].a-32*Math.PI/180)<1e-6)
 assert(sounds.includes('scatter'))
}
{
 const {s,e}=range(1,26)
 s.aim(0,-1,40);tick(s,69);s.off()
 assert.equal(s.fired,3);assert.equal(s.criticals,1)
 assert.equal(e.max-e.hp,63*2+95)
}
{
 const {s,e,sounds}=range(2)
 s.aim(0,-1,20);tick(s,45);s.off()
 assert(Math.abs(s.charge-.75)<1e-8)
 s.choose(1);const frozen=s.charge;tick(s,25)
 assert.equal(s.charge,frozen)
 s.choose(2);s.pause();tick(s,30);s.resume()
 assert.equal(s.charge,frozen)
 s.aim(0,-1,40);tick(s,24)
 assert.equal(s.fired,2);assert.equal(e.max-e.hp,56+14)
 assert.equal(s.charge,0);assert(sounds.includes('charged'))
}
{
 const {s,e}=range(2)
 tick(s,130);assert.equal(s.charge,1.5)
 s.aim(0,-1,40);s.off();s.choose(1);tick(s,10)
 assert.equal(e.max-e.hp,98)
}
{
 const {s,e,sounds}=range(3)
 s.aim(0,-1,40);s.off();tick(s,23)
 assert.equal(e.max-e.hp,24);assert(!s.shots[0].back)
 tick(s);assert(s.shots[0].back)
 tick(s,30);assert.equal(e.max-e.hp,60);assert.equal(e.chain,2)
 assert.equal(s.ammo[3],15);assert.equal(s.shots.length,0);assert(sounds.includes('disc'))
}
{
 const {s,e}=range(3)
 s.walls.push({x:s.p.x-100,y:s.p.y-70,w:200,h:12})
 s.aim(0,-1,40);s.off();tick(s,9)
 assert(s.shots[0].back)
 tick(s,15);assert.equal(e.hp,e.max);assert.equal(s.shots.length,0)
}
{
 const {s,restart}=device(armed)
 for(const level of [0,5,6,7,8,9]){
   travel(s,level)
   Object.assign(s.p,s.sea?s.sea.at(310):{y:s.startY-270})
   s.owned.fill(true);s.ammo=s.capacity.slice();s.choose(2);s.charge=.9
   s.aim(0,-1,40);s.off();tick(s)
   s.choose(3);s.aim(0,-1,40);s.off()
   s.mode='lost'
   const snap=rescue.capture(s),cold=restart()
   assert(rescue.restore(cold,snap),'恢复航程 '+level)
   assert.deepEqual(cold.guns,s.guns);assert.deepEqual(cold.ammo,s.ammo)
   assert.deepEqual(cold.cadence,s.cadence);assert.deepEqual(cold.shots,s.shots)
   assert.equal(cold.charge,s.charge)
   assert(!rescue.valid(cold,{...snap,charge:1.51}))
   assert(!rescue.valid(cold,{...snap,guns:[0,2,2,1]}))
   assert(!rescue.valid(device({'harbor-v1-open':5}).s,snap))
 }
}
console.log('PASS 三枪解锁、配装与挑战、升级、散射连击、蓄力冻结、环刃折返、预览隔离与重进恢复')
