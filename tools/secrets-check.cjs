'use strict'
// node tools/secrets-check.cjs。清空干扰物后，只用实际移动、瞄准、开火和拾取流程解谜。
const assert=require('node:assert/strict')
const create=require('../minigame/core'),shop=require('../minigame/workshop')
const {seeded}=require('./balance.cjs')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// 虾先在主路出现，玩家在水里跟随，绝不直接以岩壁上的虾为移动目标。
function channel(s,q,u,offset=42){
 return u<0?s.sea.at(q.b.a.d+u,q.side*offset):q.b.at(u)
}
function progress(s,q){
 const loc=s.sea.locate(s.p)
 return loc.edge.branch===q.b?loc.along:loc.d-q.b.a.d
}

function fixture(level,seed=0,save={},classic=false){
 const audio=[]
 const env={read:k=>save[k],write:(k,v)=>{save[k]=v;return true},random:seeded(seed+1),sound:k=>audio.push(k)}
 Object.assign(save,{'harbor-v1-open':17,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-skip':'yes'})
 if(seed)env.rogueStart={level,seed,mode:'stage'}
 const s=create(env)
 if(classic){
   assert.equal(shop.select(s,level,false,[1,2,3]),'')
   assert(s.reset(level))
 }
 assert(!s.previewRun)
 if(seed)assert.equal(s.rogue.seed,seed)
 const q=s.secret
 assert.equal(q?.kind,level===6?'echo':'shrimp')
 if(level===6){
   assert(s.sponges.length>16&&s.sponges.includes(q.at))
   assert(q.ordinary.some(p=>s.sea.locate(p).edge.kind==='main'),'主路岩壁也应有三孔海绵')
   for(const p of [q.at,...q.ordinary]){
     assert(!s.sea.water(p.x,p.y,-24),'海绵要完整长在岩壁外侧')
     assert(s.sea.water(p.lip.x,p.lip.y,1),'岩壁外海绵需要可见水边')
   }
 }else{
   assert(q.start<0&&q.end>0&&s.sea.locate(q.at).edge.kind==='main','起点应在主路岩岸')
   assert(s.sea.water(q.mouth.x,q.mouth.y,s.p.r),'洞口要能游到')
   assert(!s.sea.water(q.cave.x,q.cave.y,-40),'虾洞不能占用航道')
   for(const p of q.points)assert(!s.sea.water(p.x,p.y,-22),'虾的整条搬运路线都应在岩壁上')
 }
 const origin=level===11?channel(s,q,q.u-108):q.b.at(seed?70:q.u-112)
 Object.assign(s.p,origin)
 Object.assign(s.dock,{open:1,aboard:false,diver:1,autoRadio:0})
 s.enemies=[];s.barrels=[];s.items=[];s.pumps=[]
 s.begin()
 assert(s.sea.water(origin.x,origin.y,s.p.r))
 if(level===6)assert(s.sea.water(q.landing.x,q.landing.y,s.p.r))
 if(level===6&&seed){
   for(let u=150;u<q.u-112;u+=80)swim(s,q.b.at(u))
   swim(s,q.b.at(q.u-112))
 }
 return {s,q,save,audio}
}
function tick(s,n=1){
 for(let i=0;i<n;i++){
   s.tick(1/60)
   for(let card=0;s.mode==='rogue'&&card<10;card++)assert(s.rogueInput(0))
   assert.equal(s.mode,'play')
 }
}
function swim(s,pt){
 for(let i=0;i<300&&dist(s.p,pt)>5;i++){
   s.move(pt.x-s.p.x,pt.y-s.p.y);tick(s)
 }
 s.move(0,0)
 assert(dist(s.p,pt)<6,'水道目标不可达 '+JSON.stringify({x:pt.x,y:pt.y,from:[s.p.x,s.p.y]}))
}
function note(s,frames,retract=false){
 const {x,y}=s.secret.at
 s.aim(x-s.p.x,y-s.p.y,46)
 tick(s,frames)
 if(retract)s.aim(0,0,8)
 else s.off()
}

// 从示范的音效辨认第二轮节奏，避免直接读取本局答案。
function listenAgain({s,q,audio}){
 assert.equal(q.phase,'idle','第一轮结束不能提前弹出漂流瓶')
 assert.equal(q.round,1)
 assert.equal(q.notes,0)
 const start=audio.length
 tick(s,240)
 const calls=audio.slice(start).filter(k=>k==='secretLong'||k==='secretShort')
 const phrase=calls.map(k=>k==='secretLong'?'长':'短').join('')
 assert(['长短长','短长短','长长短'].includes(phrase),'第二轮应完整示范三拍，实际为 '+phrase)
 return phrase
}
function answer(s,phrase){
 for(const beat of phrase)note(s,beat==='长'?48:10)
}
function finishEcho(f){
 const {s,q,audio}=f
 const prior=s.account.fragmentBits()
 assert.equal(q.phase,'open')
 const breaks=()=>audio.filter(k=>k==='glassBreak').length
 tick(s,Math.floor((1.3-q.time)*60)-1)
 assert.equal(breaks(),0,'漂流瓶尚在空中')
 tick(s,3)
 assert.equal(breaks(),1,'瓶子落地时破裂')
 tick(s,Math.floor((2.5-q.time)*60)-1)
 assert.equal(q.phase,'open','残图展开前不能拾取')
 tick(s,3)
 assert.equal(q.phase,'drop')
 assert.equal(breaks(),1,'撞击音只在碎瓶时播放一次')
 assert.equal(s.account.fragmentBits(),prior,'碎片落地但未靠近')
 pickup(f,prior)
}

function pickup(f,prior){
 const {s,q,audio,save}=f
 swim(s,q.landing)
 assert.equal(q.phase,'found')
 assert.equal(s.account.fragmentBits(),prior|q.bit)
 tick(s,260)
 assert.equal(s.secret.phase,'found','玩家尚未离开时，保留海绵和虾洞')
 if(q.inside)leave(f)
 assert.equal(audio.filter(k=>k==='chartPiece').length,1)
 assert(s.reset(s.level))
 assert.equal(s.secret,null)
 if(q.bit===1)assert(s.sponges.length>16,'拿到碎片后不能清空沿岸的海绵')
 const reload=create({read:k=>save[k],write:(k,v)=>{save[k]=v;return true}})
 assert.equal(reload.account.fragmentBits(),prior|q.bit)
 assert.equal(reload.level,s.level)
 assert.equal(reload.secret,null)
 assert.equal(reload.account.takeFragment(q.bit),false)
}

function follow({s,q}){
 assert(s.sea.locate(s.p).edge.kind==='main')
 for(let i=0;i<300&&q.phase==='idle';i++){
   const pt=channel(s,q,q.u-109)
   if(dist(s.p,pt)>9)s.move(pt.x-s.p.x,pt.y-s.p.y)
   else s.move(0,0)
   for(let n=0;n<9;n++){
     const prev=q.at
     tick(s)
     assert(!s.sea.water(q.at.x,q.at.y,-20))
     assert(dist(prev,q.at)<1,'转角应沿岩台匀速走过')
   }
 }
 s.move(0,0)
 assert.equal(q.phase,'open','跟随未抵达')
 assert(s.sea.locate(s.p).edge.branch===q.b,'主路应能跟到同一条支路')
 tick(s,155)
 assert.equal(q.phase,'unlocked','虾进门只能解锁洞口，不应直接掉图')
 assert(!q.inside)
 assert(!q.landing,'洞外不能凭空掉图')
}

function enter({s,q}){
 const m=q.mouth
 let aligned=false
 for(let i=0;i<220&&!q.inside;i++){
   if(dist(s.p,m)<=10)aligned=true
   if(aligned)s.move(m.nx,m.ny)
   else s.move(m.x-s.p.x,m.y-s.p.y)
   tick(s)
 }
 s.move(0,0);tick(s,40)
 assert(q.inside,'朝洞口游动应该进入虾洞')
 assert(Math.abs(s.p.x-195)<26&&s.p.y>400,'进洞应从短通道开始')
}
function leave({s,q}){
 swim(s,{x:195,y:305})
 s.move(0,1)
 for(let i=0;i<300&&q.inside;i++)tick(s)
 s.move(0,0);tick(s,40)
 assert(!q.inside,'可以游回原支路')
 assert.equal(s.sea.locate(s.p).edge.branch,q.b)
 assert(dist(s.p,q.mouth)<120)
}
function search(f){
 const {s,q}=f,prior=s.account.fragmentBits(),sea=s.sea,tanks=s.tanks,items=s.items
 enter(f)
 assert.equal(q.crates.length,10)
 assert(q.crates.every(b=>!b.gone))
 swim(s,{x:195,y:295})
 assert.equal(s.tanks,tanks+1,'追虾后可在洞内补氧')
 tick(s,70)
 assert(!q.landing&&q.crates.every(b=>!b.gone),'只游进洞，不能打碎箱子或掉落地图')
 assert.equal(s.account.fragmentBits(),prior)
 // 从离自己最近的箱子开始逐个瞄准，不读取藏图箱的内部编号。
 const fired=s.fired
 for(let i=0;i<q.crates.length&&!q.landing;i++){
   const target=q.crates.filter(b=>!b.gone).sort((a,b)=>dist(s.p,a)-dist(s.p,b))[0]
   assert(target,'打空所有箱子后应有且仅有一张地图')
   s.aim(target.x-s.p.x,target.y-s.p.y,46)
   for(let j=0;j<200&&!target.gone&&!q.landing;j++)tick(s)
   s.off()
   assert(target.gone||q.landing,'弹道命中应击碎瓷器箱')
 }
 assert(s.fired>fired)
 assert(q.crates.some(b=>b.gone))
 assert(q.landing&&q.phase==='spill','地图应由被击碎的箱子掉落')
 assert.equal(s.account.fragmentBits(),prior)
 tick(s,75)
 assert.equal(q.phase,'drop')
 const broken=q.crates.map(b=>!!b.gone),landing={...q.landing}
 leave(f)
 assert.equal(s.sea,sea,'回到原来的随机地图')
 assert.equal(s.items,items,'洞外物品原样保留')
 enter(f)
 assert.deepEqual(q.crates.map(b=>!!b.gone),broken,'重复进洞不能刷新瓷器箱')
 assert.deepEqual(q.landing,landing,'未捡的地图必须留在虾洞')
 assert.equal(s.account.fragmentBits(),prior)
 swim(s,{x:195,y:295})
 assert.equal(s.tanks,tanks+1,'再次进洞不能刷新补给')
 pickup(f,prior)
}

{
 const f=fixture(11),{s,q}=f
 follow(f)
 const m=q.mouth,{nx,ny}=m
 const outside=why=>assert(!q.door&&!q.inside,why)
 swim(s,m);tick(s,30)
 outside('游到门前停下不能被吸进洞')
 s.move(nx,ny);tick(s);s.move(0,0);s.dash();tick(s,25)
 outside('松开移动键后单独冲刺到岸边不能进洞')
 s.aim(nx,ny,20);tick(s,30);s.off()
 outside('贴岸只瞄准洞口不能进洞')
 // 沿岸横穿门口，再偏向岩壁斜擦回来。每一段都要实际走到目标位置。
 const lateral=()=>nx*(s.p.y-m.y)-ny*(s.p.x-m.x)
 function pass(target,inward){
   const dir=Math.sign(target-lateral())
   s.move(-ny*dir+nx*inward,nx*dir+ny*inward)
   for(let i=0;i<100&&dir*(target-lateral())>0;i++){
     tick(s);outside('贴墙横游或斜擦门口不能进洞')
   }
   assert(Math.abs(target-lateral())<5)
 }
 pass(-38,0);pass(38,.5);pass(0,0)
 s.move(0,0);tick(s,30)
 outside('在门口松手等待不能进洞')
 const depth=()=>nx*(s.p.x-m.x)+ny*(s.p.y-m.y)
 s.move(nx,ny)
 for(let i=0;i<60&&depth()<30;i++)tick(s)
 assert(depth()>=30,'主角应能主动游过岸线')
 s.move(0,0)
 const stopped=depth()
 tick(s,35)
 outside('在门槛前松手不能自动完成进洞')
 assert(Math.abs(depth()-stopped)<.1,'松手后应原地停下')
 s.move(-nx,-ny)
 for(let i=0;i<60&&depth()>0;i++)tick(s)
 outside('在门槛前可以退回水道')
 assert(depth()<=0)
 s.move(nx,ny)
 for(let i=0;i<90&&!q.inside;i++)tick(s)
 assert(q.inside,'在门口朝洞内移动才会进洞')
}
console.log('PASS 虾洞门前停步、冲刺、瞄准、贴岸横游、斜擦、中途退回和主动游入')

// 从试玩出生点击中对岸普通海绵，实际碰岸才发光。横扫时无需松开再按。
for(let i=0;i<7;i++){
 const {s,q}=fixture(6,0,{},i<4)
 s.choose(s.guns.indexOf(i))
 const p=q.ordinary[0]
 tick(s,115)
 assert(q.ordinary.every(a=>a.hitAt==null),'普通海绵不会主动演奏')
 s.aim(p.x-s.p.x,p.y-s.p.y,16)
 tick(s,6)
 assert.equal(p.hitAt,undefined,'仅瞄准不应触发')
 s.aim(p.x-s.p.x,p.y-s.p.y,44)
 for(let frame=0;frame<30&&p.hitAt==null;frame++)tick(s)
 assert(p.hitAt>0&&p.lit===0,'各种武器击中普通海绵都应点亮管口 '+i)
 if(i===1){
   const other=q.ordinary.find(a=>a.y<s.p.y&&a.x<s.p.x&&dist(a,s.p)<170)
   s.aim(other.x-s.p.x,other.y-s.p.y,44)
   tick(s,32)
   assert(other.hitAt>p.hitAt,'按住连射转向另一株也能打亮')
 }
 s.off()
 tick(s,125)
 assert(s.clock-p.hitAt>.54)
 assert.equal(q.notes,0)
 assert.equal(q.round,0)
 assert.equal(s.account.fragmentBits(),0)
}
console.log('PASS 7 种武器击中普通海绵、连射转向、无自动示范、不参与解谜')

// 同帧点击、收杆、宽松间隔、错拍和长按。全武器使用同一节奏。
for(let i=0;i<7;i++){
 const f=fixture(6,0,{},i<4),{s,q,audio}=f
 s.choose(s.guns.indexOf(i));assert.equal(s.guns[s.weapon],i)
 tick(s,115)
 assert.deepEqual(audio.filter(k=>k.startsWith('secret')),['secretShort','secretShort','secretLong'])
 s.aim(s.p.x-q.at.x,s.p.y-q.at.y,45);s.off()
 assert.equal(q.notes,0)
 note(s,0);assert.equal(q.notes,1)
 note(s,55);assert.equal(q.notes,0)
 s.aim(q.at.x-s.p.x,q.at.y-s.p.y,46);tick(s,5);s.pause();s.resume()
 assert.equal(q.notes,0);assert.equal(q.pressed,null)
 note(s,9,true);tick(s,152);assert.equal(q.notes,0)
 note(s,0);tick(s,121);note(s,32,true);assert.equal(q.notes,2)
 tick(s,120);note(s,i%2?38:65)
 const phrase=listenAgain(f)
 assert.equal(phrase,'长短长')
 // 长按跨过自动判定点仍然只算一拍。第二拍按错和超时只重试本轮。
 note(s,90);assert.equal(q.notes,1)
 note(s,42);assert.equal(q.notes,0);assert.equal(q.round,1)
 note(s,38);tick(s,152)
 assert.equal(listenAgain(f),phrase,'重试应示范相同节奏')
 answer(s,phrase)
 finishEcho(f)
}
console.log('PASS 7 种武器、两轮回声、同帧点射、收杆、错拍和超时保留已过轮次、碎瓶时序')

function approach({s,q}){
 assert.equal(q.shelter,0)
 tick(s,20)
 assert(q.moving&&q.u>q.start)
 swim(s,channel(s,q,q.u+90,96))
 assert(dist(s.p,q.at)<80,'应能贴着岩岸游到虾身旁')
 const before=q.travel
 tick(s,20)
 assert(dist(s.p,q.at)<90&&q.moving&&q.travel>before,'贴近时继续搬运')
 assert.equal(q.shelter,0,'靠近不能触发藏碗')
}
{
 const save={},f=fixture(11,0,save),{s,q}=f
 approach(f)
 swim(s,channel(s,q,q.u-335))
 assert(dist(s.p,q.at)>290)
 const far=q.u
 tick(s,80)
 assert(q.u>far&&q.moving,'退远后仍应继续走')
 for(let i=0;i<1800&&q.phase!=='missed';i++)tick(s)
 assert.equal(q.phase,'missed','掉队时小虾也要自行走完并进洞')
 assert.equal(q.u,q.end)
 for(let u=progress(s,q);u<q.end;u+=70)swim(s,channel(s,q,u))
 swim(s,q.mouth)
 s.move(q.mouth.nx,q.mouth.ny);tick(s,80);s.move(0,0)
 assert(!q.inside,'跟丢后洞口应无法进入')
 assert.equal(q.phase,'missed','错过后再游到洞前不能补领或重触发')
 assert.equal(s.account.fragmentBits(),0)
 assert(!f.audio.includes('chartPiece'))
 assert(s.reset(s.level))
 assert.equal(s.secret?.phase,'idle','重进本关后可重试')
 const retry=fixture(11,0,save)
 follow(retry);search(retry)
 const g=fixture(6,0,save)
 assert.equal(g.s.account.fragmentBits(),2)
 note(g.s,5);note(g.s,10);note(g.s,72)
 answer(g.s,'长短长') // 已知节奏可直接回应，不强制等示范。
 finishEcho(g)
 assert.equal(g.s.account.fragmentBits(),3)
}
{
 const f=fixture(11),{s,q}=f
 approach(f)
 const before=q.travel
 swim(s,channel(s,q,q.u+150,96))
 assert(progress(s,q)>q.u&&dist(s.p,q.at)<118)
 assert(q.moving&&q.travel>before&&q.shelter===0,'贴岸越过虾也要继续搬运')
 swim(s,channel(s,q,q.u+455))
 assert(dist(s.p,q.at)>290)
 const ahead=q.u
 tick(s,25)
 assert(q.u>ahead,'玩家在前方远离时不能冻结')
}
console.log('PASS 主路跟随、贴近、越过、远退、错过不重现、游进虾洞、开箱拾取、原路返回、逆序收集与读档')

{
 const {s,q}=fixture(11)
 s.aim(q.at.x-s.p.x,q.at.y-s.p.y,16);tick(s,12)
 assert(s.aiming&&!s.fired&&q.moving&&q.shelter===0,'只瞄准不能吓到虾')
 s.aim(s.p.x-q.at.x,s.p.y-q.at.y,46);s.off();tick(s,30)
 assert(s.fired===1&&q.moving&&q.shelter===0,'打向另一岸不能触发藏碗')
 note(s,1)
 assert(s.fired===2&&s.shots.length&&q.moving&&q.shelter===0,'子弹飞行中不能提前藏碗')
 tick(s,28)
 assert.equal(q.shelter,1,'子弹撞岸后才会藏碗')
}
for(let id=0;id<7;id++){
 const f=fixture(11,0,{},id<4),{s,q}=f
 s.choose(s.guns.indexOf(id))
 assert.equal(s.guns[s.weapon],id)
 approach(f)
 // 同一轮霰弹或按住连射都不能重置藏碗计时。其余武器只点射一次。
 const burst=id===1
 s.aim(q.at.x-s.p.x,q.at.y-s.p.y,46)
 if(!burst)s.off()
 tick(s,20)
 assert(s.fired&&q.shelter===1&&!q.moving,'击中后应完全缩入碗中 '+id)
 const stopped=q.travel
 tick(s,25)
 assert.equal(q.shelter,1,'应在碗下躲一会儿')
 assert.equal(q.travel,stopped,'藏碗期间不应滑行')
 tick(s,65)
 assert(dist(s.p,q.at)<118&&q.moving&&q.shelter===0&&q.travel>stopped,'不用游开也能恢复搬运 '+id)
 if(burst){
   assert(s.fired>5,'确实按住连射')
   const resumed=q.travel,fired=s.fired
   for(let i=0;i<20;i++){
     s.aim(q.at.x-s.p.x,q.at.y-s.p.y,46);tick(s)
     assert(q.moving&&q.shelter===0,'刚恢复不能被连射反复打断')
   }
   assert(s.fired>fired&&q.travel>resumed,'继续追射时虾也能向前走')
 }
 s.off()
 assert.equal(s.account.fragmentBits(),0)
}
console.log('PASS 盖碗虾只响应实弹命中、7 种武器、原地藏碗、近身恢复、连射防抖')

// 只把玩家放到对应的水道中线，不调用命中函数。覆盖主路两侧以及高一层的岩架。
for(const seed of [0,852040,108469]){
 const {s,q}=fixture(11,seed)
 const kinds=new Set()
 for(const a of s.fauna){
   if(kinds.has(a.kind))continue
   const {edge:e,u}=s.sea.locate(a)
   Object.assign(s.p,{x:e.a.x+e.ux*u,y:e.a.y+e.uy*u})
   s.aim(a.x-s.p.x,a.y-s.p.y,16);tick(s,4)
   assert.equal(a.hitAt,undefined,'只瞄准不能惊动小动物')
   s.aim(a.x-s.p.x,a.y-s.p.y,44);s.off();tick(s,30)
   if(a.raised){
     // 这两张图此刻恰好有搬碗虾从下层经过。正对岩架只能打中它，游到侧面再点射上层。
     assert(q.shelter===1&&a.hitAt==null,'下层遮挡时只惊动前排')
     Object.assign(s.p,{x:e.a.x+e.ux*(u-116),y:e.a.y+e.uy*(u-116)})
     s.aim(a.x-s.p.x,a.y-s.p.y,44);s.off();tick(s,30)
   }else assert.equal(q.hitAt,undefined,'打中邻居不会惊动搬碗虾')
   assert(a.hitAt!=null,'打中岩架上的动物 '+a.kind)
   kinds.add(a.kind)
   assert.equal(s.fauna.filter(b=>b.hitAt!=null).length,kinds.size,'一次点射只影响命中的那一只')
 }
 assert.equal(kinds.size,6)
 assert.equal(s.kills,0)
 assert.equal(s.account.fragmentBits(),0)
}
console.log('PASS 6 种岩岸动物实弹命中、邻居互不影响、不计击杀或掉落')

{
 const save={'harbor-v1-open':17,'harbor-v1-last':11,'harbor-v1-guide':'off','harbor-v1-skip':'yes'}
 const s=create({read:k=>save[k],write:()=>true,previewRun:true,studioStart(){}})
 assert(s.secretPreview('shrimp'))
 tick(s,60*18)
 assert(!s.secret.noticed&&s.secret.travel===0,'试玩页在第一次操作前不消耗唯一机会')
 s.move(.5,.5);tick(s,8);s.move(0,0)
 tick(s,60*36)
 assert.equal(s.secret.phase,'missed','首次操作后即使站着不动也不等人')
}
console.log('PASS 试玩等待首次操作与单次搬运')

for(let id=0;id<7;id++){
 const f=fixture(11,0,{},id<4),{s}=f
 s.choose(s.guns.indexOf(id))
 assert.equal(s.guns[s.weapon],id)
 follow(f)
 search(f)
}
console.log('PASS 7 种武器均能击碎瓷器箱，离洞重进保留箱子和残图状态')

const random=seeded(2032)
const variants=new Set()
for(const seed of [852040,108469,...Array.from({length:18},()=>100000+Math.floor(random()*900000))]){
 for(const level of [6,11]){
   try{
     const f=fixture(level,seed),{s,q}=f
     tick(s,70)
     if(level===6){
       swim(s,q.b.at(q.u-75))
       note(s,7);note(s,11);note(s,48)
       const phrase=listenAgain(f)
       variants.add(phrase)
       answer(s,phrase)
       finishEcho(f)
     }else{
       follow(f)
       search(f)
     }
   }catch(e){console.error({level,seed});throw e}
 }
}
assert(variants.size>1,'不同随机航道的第二轮回声应有变化')
console.log('PASS 随机航道 20 个种子 × 2 个彩蛋全流程')
