'use strict'
// 只使用内存存档。固定地图、重复航线、藏品替换及主路和侧舱同时入镜的情况。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {base,pos}=require('../minigame/channels')
const {crateGap}=require('../minigame/arsenal')
const {albums}=require('../minigame/collection')
const {radius}=require('../minigame/explosives')
const powder=require('../minigame/powder')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function spawn(level,seed,full=false){
 const state={'harbor-v1-open':17,'harbor-v1-guide':'off','harbor-v1-intros':127,'harbor-v1-hints':65535}
 if(full)state['harbor-v1-album'+level]=(1<<albums[level].length)-1
 return create({read:k=>state[k],write:(k,v)=>state[k]=v,rogueStart:{mode:'stage',level,seed}})
}
function boxes(s){return s.items.filter(o=>o.kind==='gun'&&!o.dropped)}
const guardList=(s,i)=>s.enemies.filter(e=>e.barrelGuard===i)
function layout(s){
 return [boxes(s).map(o=>[o.x,o.y,o.gun]),s.enemies.filter(e=>e.barrelGuard!=null).map(e=>[e.id,e.x,e.y,e.barrelGuard])]
}
{
 const s=spawn(10,147514)
 const list=boxes(s)
 assert(distance(list[1],list[7])<210)
 assert.notEqual(list[1].gun,list[7].gun)
 const items=[{kind:'gun',x:120,y:200,gun:3},{kind:'gun',x:155,y:205,gun:3,fixedGun:true},
   {kind:'gun',x:140,y:190,gun:3,dropped:true}]
 powder.finish({items,relics:[]})
 assert.notEqual(items[0].gun,3)
 assert.equal(items[1].gun,3);assert.equal(items[2].gun,3)
}
// 侧舱入口过短、转角处有补给，以及随机偏移把箱子推到主路的情况。
for(const [level,seed] of [[10,954234],[12,484532],[12,667489],[13,752408]])for(const full of [false,true]){
 const s=spawn(level,seed,full),list=boxes(s),tag='关卡 '+level+' 种子 '+seed
 const box=list.find(o=>s.sea.locate(o).edge.branch===s.sea.branches[0])
 assert(box&&base(s,box.x,box.y,16,'enemy'),tag+' 侧舱箱应在原支路内')
 assert(s.items.every(o=>o===box||distance(o,box)>=66),tag+' 侧舱箱挤占其他补给')
 assert(list.every(o=>o===box||o.gun!==box.gun||distance(o,box)>=crateGap),tag+' 侧舱箱与邻近箱同款')
 assert.deepEqual(layout(s),layout(spawn(level,seed,full)),tag+' 同种子应还原相同布局')
}
{
 // 只在测试进程内模拟创作台固定箱位。即使附近没有空闲枪位也不应移动。
 const data=require('../minigame/studio-data'),original=data.maps
 try{
   data.maps={13:{objects:{i12:{spread:0,gun:3,fixedGun:true}}}}
   const locked=spawn(13,752408).items[12]
   assert.equal(locked.gun,3)
   data.maps={13:{objects:{i12:{spread:0}}}}
   const placed=spawn(13,752408).items[12]
   assert.deepEqual([placed.x,placed.y],[locked.x,locked.y])
 }finally{
   if(original===undefined)delete data.maps
   else data.maps=original
 }
}
let count=0,guarded=0,pairs=0
for(let l=0;l<albums.length;l++)for(let j=0;j<80;j++){
 const seed=j===0?0:100000+7919*j,s=spawn(l,seed,true),list=boxes(s)
 const tag='关卡 '+l+' 种子 '+seed
 for(const [i,o] of list.entries()){
   assert(o.gun>0&&s.guns.slice(1).includes(s.guns[o.gun]))
   for(const other of list.slice(0,i))if(distance(o,other)<390){
     pairs++;assert.notEqual(o.gun,other.gun,tag+' 邻近武器箱重复')
   }
 }
 if(l>=10)assert.equal(new Set(list.slice(0,3).map(o=>o.gun)).size,3,tag+' 开场应提供三把副武器')
 assert.equal(new Set(s.enemies.map(e=>e.id)).size,s.enemies.length)
 for(const [i,b] of s.barrels.entries()){
   const guards=guardList(s,i)
   if(l>=10){
     assert(guards.length>=2,tag+' 第 '+i+' 只桶旁未形成小队')
     guarded++
   }
   assert(guards.filter(e=>e.powderBubble).length<=1)
   for(const e of guards){
     assert(distance(e,b)<radius)
     if(!e.powderMate)continue
     assert(e.gun==null&&e.group===-1)
     assert(base(s,e.x,e.y,e.r,'enemy')&&distance(e,b)>e.r+b.r)
     assert(s.enemies.every(t=>t===e||distance(t,e)>=e.r+t.r))
     assert(!s.boss||s.sea.locate(e).remain>590)
   }
 }
 if(j===2){
   const before=layout(s)
   assert(s.reset(l,false,false,'ready','retry'))
   assert.deepEqual(layout(s),before,tag+' 重试不应更换武器或守卫')
 }
 count++
}
console.log('PASS',count,'张地图，邻近武器箱',pairs,'对，第三章守桶小队',guarded,'组')
// 开局后将玩家放在同一条水道的合法射击点，保留附近的敌人、碰撞、弹道和引信。
let shots=0
for(let l=10;l<albums.length;l++)for(let i=0;i<spawn(l,123462).barrels.length;i++){
 const s=spawn(l,123462),b=s.barrels[i],{edge,u}=s.sea.locate(b),guests=guardList(s,i)
 const off=(b.y-edge.a.y)*edge.ux-(b.x-edge.a.x)*edge.uy
 const frame=()=>s.mode==='rogue'?s.rogueInput(0):s.mode==='weapon'?s.understood():s.tick(1/60)
 s.begin()
 for(let j=0;j<240&&(s.dock.aboard||s.dock.call||s.mode==='rogue');j++)frame()
 Object.assign(s.p,pos(edge,u-205,off))
 assert(base(s,s.p.x,s.p.y,s.p.r,'player')&&distance(s.p,b)>radius)
 s.aim(b.x-s.p.x,b.y-s.p.y,40);s.off()
 for(let j=0;j<80&&!b.gone;j++)frame()
 assert.equal(s.fired,1)
 assert(b.gone&&b.owner==='player'&&guests.length>=2&&guests.every(e=>e.hp<=0),'关卡 '+l+' 桶 '+i+' 远射未清场')
 shots++
}
console.log('PASS 第三章',shots,'处实际单发铆钉远射，守卫均在引爆范围内被清除')
