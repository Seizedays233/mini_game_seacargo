'use strict'
// node tools/arsenal-check.cjs。只使用内存存档，经过真实航道、拾取、扳机、升级与复活路径。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const shop=require('../minigame/workshop')
const arsenal=require('../minigame/arsenal')
const rescue=require('../minigame/rescue-snapshot')
const lobby=require('../minigame/lobby')
const routeCanvas=require('@napi-rs/canvas').createCanvas(390,720).getContext('2d')
function device(extra={},options={}){
 const state={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':127,...extra}
 const sounds=[]
 const env={read:k=>state[k],write:(k,v)=>{state[k]=v},sound:k=>sounds.push(k),...options}
 return {s:create(env),restart:()=>create(env),sounds}
}
const tick=(s,n=1)=>{while(n-->0)s.tick(1/60)}
const armed={'harbor-v1-arsenalBits':7,'harbor-v1-workshop':JSON.stringify({picks:[[4,5,6],[5,6,4]]})}
{
 // 通关第一章立即开放配装。老档中提前调过的枪序不得覆盖第二章的首次发枪。
 const old={levels:[1],mods:['reserve'],picks:[[3,1,2],[3,2,1]]}
 const data={'harbor-v1-open':5,'harbor-v1-stamps4':1,'harbor-v1-pluginBits':1,'harbor-v1-workshop':JSON.stringify(old)}
 const {s,restart}=device(data)
 assert(s.arsenalNotice)
 assert.equal(s.account.load('arsenalBits'),7)
 assert.deepEqual(shop.read(s).picks,[null,null])
 assert.equal(shop.read(s).levels[0],1)
 assert.deepEqual(shop.read(s).mods,['reserve'])
 assert(!arsenal.claim(s))
 s.account.user='test'
 const buttons=[],words=[],noop=()=>{},register=id=>buttons.push(id)
 const page=lobby(routeCanvas,s,{atlas:require('../minigame/atlas').create(),board:(y,i,title,sub)=>typeof sub==='function'&&sub(),plateButton:register,register,equipment:noop,box:noop,line:noop,ring:noop,
   gradient:()=>({addColorStop:noop}),label:t=>words.push(t)}, {})
 const draw=()=>{buttons.length=0;words.length=0;if(page.boardPage())page.drawBoard(0);else page.draw(720,0,0)}
 for(const standard of [false,true]){
   s.reset(4,false,standard)
   assert.deepEqual(s.guns,[0,1,2,3])
   assert(arsenal.canSelect(s))
   page.open('routes',true)
   draw();assert(buttons.includes('loadGuns'))
   page.act('loadGuns');draw()
   assert(buttons.includes('setSlot-1')&&buttons.includes('setGun-4'))
   assert.equal(words.includes('本章挑战禁用'),standard)
 }
 assert(s.arsenalNotice)
 s.arsenalNotice=false
 s.reset(5)
 assert.deepEqual(s.guns,[0,4,5,6])
 assert(s.owned.every(Boolean));assert.deepEqual(s.ammo,s.capacity)
 assert(!s.arsenalNotice)
 page.open('routes');draw();assert(buttons.includes('loadGuns'))
 assert.deepEqual(restart().guns,[0,4,5,6])
 // 旧记录能证明进过第二章时，即使仍偏好第一章的三把枪也保留原选择。
 for(const proof of [{'harbor-v1-arsenalBits':1},{'harbor-v1-arsenalBits':7},{'harbor-v1-open':6},{'harbor-v1-stamps5':1}]){
   const existing=device({...data,...proof}).s
   assert(!existing.arsenalNotice)
   existing.reset(5)
   assert.deepEqual(existing.guns,[0,...old.picks[0]])
   assert.deepEqual(shop.read(existing).picks,old.picks)
 }
}
{
 // 先完成实际的到站结算，再在首次启程到 2-1 以前自选。不能重复清掉玩家刚换的枪。
 const clear=s=>{
   s.begin()
   s.boss.state='dead'
   Object.assign(s.p,{x:s.goal.x,y:s.goal.y})
   tick(s)
   assert.equal(s.mode,'win')
 }
 const data={'harbor-v1-open':4,'harbor-v1-last':4}
 const {s,restart}=device(data)
 assert(!s.arsenalNotice&&!arsenal.canSelect(s))
 assert.equal(shop.change(s,'up',13),'通关 1-5 解锁')
 assert.equal(shop.select(s,4,false,[1,4,5]),'通关 1-5 后可自选武器')
 clear(s)
 assert(s.arsenalNotice)
 assert.equal(s.unlocked,5)
 assert.equal(s.account.load('arsenalBits'),7)
 assert([4,5,6].every(k=>arsenal.unlocked(s,k)))
 assert.equal(shop.select(s,5,false,[1,4,5]),'')
 s.arsenalNotice=false
 s.next()
 assert.equal(s.level,5)
 assert.deepEqual(s.guns,[0,1,4,5])
 assert(!s.arsenalNotice)
 const cold=restart()
 assert.deepEqual(cold.guns,[0,1,4,5])
 for(const challenge of [true,false]){
   cold.reset(4,false,challenge)
   clear(cold)
   assert(!cold.arsenalNotice)
 }
 const preview=device(data,{previewRun:true}).s
 clear(preview)
 assert(!preview.arsenalNotice&&!arsenal.canSelect(preview))
 assert.equal(preview.account.load('arsenalBits'),0)
}
{
 // 1-2 的箱子随种子与跨章配装变化，教学提示应引导开箱。
 for(let i=0;i<12;i++){
   const {s}=device(armed,{rogueStart:{mode:'stage',level:1,seed:123456+37*i}})
   s.begin()
   Object.assign(s.p,s.sea.at(210))
   const box=s.items.find(o=>o.kind==='gun')
   assert(arsenal.isChest(s,box));assert.match(s.getHint()?.text,/宝箱/)
   box.gone=true
   assert(!s.getHint())
 }
}
function travel(s,level,standard=false){
 assert.equal(s.reset(level,false,standard),true)
 s.begin()
 assert(s.owned.every(Boolean))
 assert.deepEqual(s.ammo,s.capacity)
}
{
 assert.equal(device({'harbor-v1-open':4}).s.unlocked,4)
 for(const key of ['stamps4','bestBoss4']){
   const {s}=device({'harbor-v1-open':4,['harbor-v1-'+key]:1})
   assert.equal(s.unlocked,5)
   assert(s.arsenalNotice&&arsenal.canSelect(s))
   assert.equal(s.reset(5),true)
 }
 // 只有开放上限、没有通关凭据时，实际进入 2-1 仍能按旧版兜底解锁。
 const {s,restart}=device({'harbor-v1-open':5,'harbor-v1-intros':14,'harbor-v1-stamps0':1})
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
   assert.equal(s.mode,'play');assert(arsenal.isChest(s,item))
   assert.equal(s.weapon,0);s.choose(id-3)
   assert.equal(s.guns[s.weapon],id)
   assert.equal(s.ammo[s.weapon],arsenal.capacity[id])
   s.choose(0)
   assert.equal(shop.change(s,'up',id+9),'')
 }
 travel(s,5)
 Object.assign(s.p,s.sea.at(184));tick(s)
 assert.equal(s.mode,'play','再次出发不弹武器提示')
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
 assert.equal(cold.ammo[1],12)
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
     // 2-4 第二个宝箱在诱灯之后，直接传到箱子上会先触发扑咬。
     if(level===8&&id===5){
       Object.assign(s.p,{x:s.lure.x,y:s.lure.y-80});tick(s)
       assert.equal(s.lure.stage,'strike')
       s.dash()
       for(let n=0;n<100&&s.lure.stage!=='report';n++)tick(s)
       assert.equal(s.lure.stage,'report')
     }
     Object.assign(s.p,{x:item.x,y:item.y});tick(s)
     assert.equal(s.weapon,0);assert(arsenal.isChest(s,item))
     assert.equal(s.guns[id-3],id)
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
 let detail
 const gunInfo=(y,id,challenge)=>{detail={id,challenge};register('closeGunInfo')}
 const page=lobby(routeCanvas,s,{atlas:require('../minigame/atlas').create(),gunInfo,board,plateButton:register,register,equipment:noop,box:noop,line:noop,ring:noop,
   measure:(t,n)=>String(t).length*n,gradient:()=>({addColorStop:noop}),label:x=>words.push(x)}, {})
 const draw=()=>{buttons.clear();words.length=0;if(page.boardPage())page.drawBoard(0);else page.draw(720,0,0)}
 const click=id=>{assert(buttons.has(id),id);page.act(id);draw()}
 page.open('routes');draw();click('loadGuns')
 // 说明页可查看没带的枪，翻页和返回都不会改变当前选择。
 click('setSlot-2');click('gunInfo')
 assert.deepEqual(detail,{id:5,challenge:false})
 assert(!buttons.has('setSlot-3'))
 for(let id=1;id<=6;id++){
   click('gunInfo-'+id);assert.deepEqual(detail,{id,challenge:false})
 }
 page.act('nextGunInfo');draw();assert.equal(detail.id,1)
 page.act('prevGunInfo');draw();assert.equal(detail.id,6)
 assert.deepEqual(shop.read(s).picks,[[4,5,6],[5,6,4]])
 click('closeGunInfo');click('setSlot-3')
 assert.deepEqual(shop.read(s).picks,[[4,6,5],[5,6,4]])
 assert(words.some(w=>String(w).includes('回潮环刃搭档 · 铆钉、蓄能')))
 click('harborBack');click('standard')
 click('chapterSwitch');click('chapter-0')
 assert(buttons.has('route-0'),'应在第一章检查挑战武器限制')
 click('loadGuns')
 assert(words.includes('本章挑战禁用'))
 assert(!words.some(w=>String(w).includes('搭档 · ')))
 click('gunInfo');click('gunInfo-5');assert.deepEqual(detail,{id:5,challenge:true})
 click('closeGunInfo')
 click('setGun-5');assert.deepEqual(shop.read(s).picks[1],[5,6,4])
 assert(!buttons.has('cancelGuns'),'禁用的武器不能发起换装')
 click('resetGuns');assert.deepEqual(shop.read(s).picks,[[4,6,5],null])
}
{
 // 改装室的分母、入口和说明都只认当前主枪的搭档。单搭档可以预览反向联动。
 const {links}=require('../minigame/rogue-catalog')
 const {s}=device(armed)
 s.account.user='test';s.stamps.fill(1)
 const slots=shop.groups[0].slots,buttons=new Map(),words=[],noop=()=>{}
 const register=(id,x,y,w,h)=>{if(id)buttons.set(id,{x,y,w,h})}
 const page=lobby(routeCanvas,s,{register,equipment:noop,box:noop,line:noop,ring:noop,
   board:(y,i,title,sub)=>words.push(sub),label:t=>words.push(t),measure:(t,n)=>t.length*n,
   plateButton:(id,x,y,w,h,text)=>{register(id,x,y,w,h);words.push(text)}}, {})
 const draw=()=>{buttons.clear();words.length=0;page.drawBoard(0)}
 const click=id=>{assert(buttons.has(id),id);page.act(id);draw()}
 page.open('garage');draw()
 for(let id=0;id<slots.length;id++){
   const rows=links(id)
   assert(rows.length===1||rows.length===2)
   click('part-'+slots[id])
   assert(words.includes('武器联动   0 / '+rows.length+'   ›'))
   click('weaponLinks')
   assert(words.includes('改装解锁  0 / '+rows.length))
   assert.equal(buttons.has('linkSwap'),rows.length===1)
   for(const {name,lead,detail,partner} of rows){
     assert(words.includes(name)&&words.includes(lead)&&words.includes(detail))
     const b=buttons.get('linkGun-'+partner)
     assert(b.h>=42&&b.y+b.h<buttons.get('harborBack').y)
   }
   assert.equal([...buttons.keys()].filter(k=>k.startsWith('linkGun-')).length,rows.length+1)
   if(rows.length===1){
     const p=rows[0].partner
     assert(words.includes(links(p).find(o=>o.partner===id).lead))
     click('linkSwap')
     assert(words.includes('主枪  ·  '+s.weapons[p]))
   }
   click('harborBack')
 }
 click('part-'+slots[1]);click('up');click('up')
 const partner=links(1)[0].partner
 click('weaponLinks');click('linkGun-'+partner);click('up');click('up')
 assert.equal(shop.read(s).levels[slots[partner]],2)
 click('part-'+slots[1])
 assert(words.includes('武器联动   1 / '+links(1).length+'   ›'))
 click('weaponLinks');assert(words.includes('已解锁  ›'))
}
// 第一章武器跨章、换槽仍按武器本身的射速连射。每次只扣一发，打空后自动换弹并继续射击。
for(const level of [0,5])for(const [id,frames] of [[0,20],[1,7.5],[2,40],[3,40]]){
 const {s}=device()
 if(level===5)assert.equal(shop.select(s,level,false,[3,1,2]),'')
 travel(s,level)
 const slot=s.guns.indexOf(id)
 assert(slot>=0)
 s.owned[slot]=true;s.ammo[slot]=3;s.choose(slot)
 s.aim(0,-1,40);assert.equal(s.fired,1)
 for(let n=1;n<=2;n++){
   const gap=Math.ceil(n*frames)-Math.ceil((n-1)*frames)
   tick(s,gap-1);assert.equal(s.fired,n)
   tick(s);assert.equal(s.fired,n+1)
 }
 assert.equal(s.ammo[slot],0)
 assert.equal(s.weapon,slot);assert(s.reload>0&&s.shooting&&!s.aimLock)
 const wait=Math.ceil(s.reloadDuration()*60-1e-8)
 tick(s,wait-1);assert.equal(s.fired,3)
 tick(s);assert.equal(s.fired,4);assert.equal(s.ammo[slot],s.capacity[slot]-1)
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
// 7 颗弹丸覆盖 21°，不同距离分别命中 7、5、3、1 颗。
for(const [d,damage] of [[26,105],[78,75],[156,45],[270,15]]){
 const {s,e,sounds}=range(1,d)
 s.aim(0,-1,40);s.off();tick(s)
 assert.equal(e.max-e.hp,damage);assert.equal(e.chain,1)
 assert.equal(s.fired,1);assert.equal(s.ammo[1],19);assert.equal(s.shotCounts[1],1)
 const pellets=s.effects.filter(f=>f.type==='pellet')
 assert.equal(pellets.length,7)
 assert(Math.abs(pellets[6].a-pellets[0].a-21*Math.PI/180)<1e-6)
 assert(sounds.includes('scatter'))
}
{
 const {s,e}=range(1,26)
 s.aim(0,-1,40);tick(s,75);s.off()
 assert.equal(s.fired,3);assert.equal(s.criticals,1)
 assert.equal(e.max-e.hp,105*2+158)
}
{
 const {s,e,sounds}=range(2)
 s.aim(0,-1,20);tick(s,45);s.off()
 assert(Math.abs(s.charge-.75)<1e-8)
 s.choose(1);const frozen=s.charge;tick(s,25)
 assert.equal(s.charge,frozen)
 s.choose(2);s.pause();tick(s,30);s.resume()
 assert.equal(s.charge,frozen)
 s.aim(0,-1,40);tick(s,44)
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
 s.aim(0,-1,40);s.off();tick(s,27)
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
async function notices(){
 const {merge}=require('../minigame/archive')
 const old={open:5,stages:[{},{},{},{},{stamps:1}],workshop:{at:5,picks:[[3,2,1],null]}}
 const remote={A:old,B:{},C:{}}
 let uid='A'
 const cloud=async({action,data})=>{
   if(action==='sync')remote[uid]=merge(remote[uid],data)
   return {ok:true,user:uid,data:merge(remote[uid])}
 }
 const {s,restart}=device({'harbor-v1-open':0,'harbor-account-auto':'A','harbor-account-A-last':5},{lobby:true,cloud})
 assert(await s.account.start()&&await s.account.flush())
 assert.equal(s.level,5)
 assert(s.arsenalNotice)
 assert.equal(+s.account.get('newArsenal-A'),1)
 assert.equal(remote.A.arsenalBits,7)
 assert.deepEqual(shop.read(s).picks,[null,null])
 assert.equal(shop.select(s,5,false,[6,4,1]),'')
 assert(await s.account.flush())
 const cold=restart()
 assert(await cold.account.start()&&await cold.account.flush())
 assert(cold.arsenalNotice,'重启后恢复尚未读过的解锁提示')
 assert.deepEqual(cold.guns,[0,6,4,1])
 cold.account.logout();uid='B'
 assert(!cold.arsenalNotice)
 assert(await cold.account.login()&&await cold.account.flush())
 assert(!cold.arsenalNotice&&!arsenal.canSelect(cold),'未读不能串号')
 cold.account.logout();uid='A'
 assert(await cold.account.login()&&await cold.account.flush())
 assert(cold.arsenalNotice)
 cold.arsenalNotice=false;cold.account.put('newArsenal-A',0)
 cold.account.logout()
 assert(await cold.account.login()&&await cold.account.flush())
 assert(!cold.arsenalNotice)
 assert.deepEqual(shop.read(cold).picks[0],[6,4,1])
 // 登录后才从另一端合入旧版首通记录，本轮同步完成后还需要上传补发的武器资格。
 cold.account.logout();uid='C'
 assert(await cold.account.login()&&await cold.account.flush())
 assert(!cold.arsenalNotice)
 remote.C=old
 await cold.account.flush(true)
 await new Promise(resolve=>setImmediate(resolve))
 assert(cold.arsenalNotice)
 assert.equal(remote.C.arsenalBits,7)
 console.log('PASS 首通解锁、旧档补发、配装说明与挑战、自动登录、未读跨重启、跨账号与审关隔离、云同步')
}
notices().catch(e=>{console.error(e);process.exitCode=1})
