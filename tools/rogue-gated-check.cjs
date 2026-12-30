'use strict'
// node tools/rogue-gated-check.cjs。用内存补给站和空水域走真实发牌、碰撞和选枪。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {weapons}=require('../minigame/studio-stats')
const {valid,evolve}=require('../minigame/rogue')
const {gated,isLink,standard,allStandard,evolutions,far,farPerk}=require('../minigame/rogue-catalog')
const prerequisites=[[1],[2,2],[2],[1],[0],[2],[]]
function checkpoint(id,evos){
 const slots=id<4?[0,1,2,3]:[0,4,5,6]
 return {v:1,level:9,seed:0,slots,owned:slots.map(()=>true),recovery:0,xp:0,
   guns:weapons.map((w,i)=>i===id?{stars:3*evos.length,evos,...(id===6&&evos.includes(gated)&&!evos.includes(far)?
     {perks:Array.from({length:3*evos.length},(_,k)=>k?k%8:farPerk)}:{})}:{stars:0,evos:[]})}
}
assert(!isLink(gated))
for(let id=0;id<weapons.length;id++){
 const req=prerequisites[id],row=evolutions(id)[gated]
 assert.deepEqual(row.requires,req)
 if(id===6){
   assert.equal(row.requirePerk,farPerk)
   assert(!standard(id).includes(far)&&!standard(id).includes(gated))
   const shot={stars:3,evos:[],perks:[0,2,farPerk]}
   assert(evolve(id,shot,()=>.999).some(o=>o.branch===gated))
   assert(!evolve(id,{...shot,perks:[0,2,1]},()=>.999).some(o=>o.branch===gated))
   assert(valid(checkpoint(id,[gated]),9))
   assert(valid(checkpoint(id,[far,gated]),9))
   assert(!valid(checkpoint(id,[gated,far]),9))
   assert(!valid(checkpoint(id,[gated,gated]),9))
   const late=checkpoint(id,[gated,0])
   late.guns[id].perks=[0,1,2,farPerk,3,4]
   assert(!valid(late,9))
   continue
 }
 assert(row.condition.includes(evolutions(id,req.slice(0,-1))[req[0]].name))
 assert(allStandard(id).includes(gated)&&!row.eligible)
 const draw=(evos,r,exclude=[])=>evolve(id,{evos,stars:3*(evos.length+1)},()=>r,exclude).map(o=>o.branch)
 for(const evos of [[],req.slice(0,-1),[3],[4,5],[gated,...req]]){
   assert(!standard(id,evos).includes(gated))
   assert(!draw(evos,.999).includes(gated))
 }
 assert(evolutions(id,req)[gated].eligible)
 assert(standard(id,req).includes(gated))
 const first=draw(req,0)
 assert(!first.includes(gated)) // 达标后仍是随机牌，不保送
 assert(draw(req,.999).includes(gated))
 assert(draw(req,.999,first.map(branch=>({branch}))).includes(gated))
 assert(valid(checkpoint(id,[...req,gated]),9))
 assert(!valid(checkpoint(id,[gated,...req]),9))
 assert(!valid(checkpoint(id,[req[0],gated,gated]),9))
 assert(valid(checkpoint(id,[4,5,3]),9))
}
assert(!valid(checkpoint(1,[2,gated,2]),9))
function step(s,n=1){while(n-->0)s.tick(1/60)}
function arena(id,evos=[...prerequisites[id],gated]){
 const entry=checkpoint(id,evos)
 const s=create({read:()=>null,write:()=>{},random:()=>.97,rogueStart:{mode:'stage',level:9,seed:0,entry}})
 Object.assign(s,{mode:'ready',boss:null,lure:null,exploration:null,lesson:'',catchup:false,
   items:[],enemies:[],barrels:[],walls:[],pumps:[],shots:[],effects:[],
   home:{x:165,y:2000,ux:0,uy:-1},goal:{x:165,y:-2000,ux:0,uy:1},
   sea:{water:(x,y,r)=>x>=r&&x<=720-r&&y>=r&&y<=432-r,locate:()=>({d:0,remain:2000})}})
 Object.assign(s.dock,{open:1,photoIntro:-1,aboard:false,call:null})
 Object.assign(s.p,{x:165,y:216,face:0,angle:0})
 s.begin()
 s.choose(s.guns.indexOf(id))
 assert.equal(s.guns[s.weapon],id)
 assert.deepEqual(s.rogue.guns[id].evos,evos)
 return s
}
function target(s,dx,dy=0){
 const e={id:s.enemies.length,x:s.p.x+dx,y:s.p.y+dy,r:14,type:0,group:-1,training:true,
   hp:5000,max:5000,phase:0,angle:0,wait:0,state:'patrol',freeze:0,flash:0}
 s.enemies.push(e)
 return e
}
function tap(s){s.aim(1,0,40);s.off()}
// 铆钉六向碎片不能重复命中爆心，也不能多扣子弹。
{
 const s=arena(0),e=target(s,70),other=target(s,145),ammo=s.ammo.slice()
 tap(s);step(s,6)
 assert.equal(s.shots.filter(b=>b.extra&&b.hit.includes(e.id)).length,6)
 const hp=e.hp
 step(s,24)
 assert.equal(e.hp,hp)
 assert(other.hp<other.max)
 assert.deepEqual(s.ammo,ammo.map((n,k)=>n-(k===s.weapon?1:0)))
 assert.equal(s.shots.length,0)
}
// 步枪前七发不炸。第八发穿过第一人，旁人受伤，第二个直击点不能再炸。
{
 const s=arena(1),first=target(s,60),side=target(s,60,41),last=target(s,165)
 s.aim(1,0,40)
 while(s.fired<8&&s.clock<2)step(s)
 s.off()
 assert.equal(s.fired,8)
 assert.equal(side.hp,side.max)
 assert.equal(last.hp,last.max)
 step(s,18)
 assert(side.hp<side.max&&last.hp<last.max)
 assert.equal(s.effects.filter(f=>f.type==='rogueBlast'&&f.x===first.x).length,1)
 assert(!s.effects.some(f=>f.type==='rogueBlast'&&f.x===last.x))
}
// 穿甲撞墙后偏转到侧面目标，不会锁定墙后更近的敌人。
{
 const s=arena(2),open=target(s,60,-75),hidden=target(s,151)
 s.walls=[{x:s.p.x+120,y:20,w:14,h:380,k:'pipe'}]
 tap(s);step(s,28)
 assert(open.hp<open.max&&hidden.hp===hidden.max)
}
// 主目标仍然存活时，普通余震留在原地，追加的余震优先锁向另一名敌人。
{
 const s=arena(3),e=target(s,70),next=target(s,195)
 tap(s);step(s,12)
 assert(e.hp>0&&e.hp<e.max)
 assert.equal(s.shots.filter(b=>b.echo).length,2)
 assert.equal(next.hp,next.max)
 step(s,33)
 assert(next.hp<next.max)
 assert.equal(s.shots.length,0)
}
// 霰弹每两枪才追加六颗，两束侧弹共用本枪一次扣弹。
{
 const s=arena(4),ammo=s.ammo[s.weapon],side=target(s,190,73)
 tap(s);step(s,45)
 assert.equal(side.hp,side.max)
 tap(s);step(s)
 assert(side.hp<side.max)
 assert.equal(s.ammo[s.weapon],ammo-2)
 assert.equal(s.effects.filter(f=>f.type==='pellet').length,weapons[4].pellets+4+6)
}
// 满蓄返还一次。按住扳机不自然蓄力，穿透后的目标不再重复返还。
{
 const s=arena(5,[2,2,gated]),t=weapons[5].chargeTime
 s.charge=t
 target(s,75);target(s,185)
 s.aim(1,0,40);step(s,8)
 assert.equal(s.charge,t*.65)
 s.charge=0;step(s,12);s.off()
 assert.equal(s.charge,0)
 const miss=arena(5)
 miss.charge=t;miss.aim(1,0,40);step(miss,20);miss.off()
 assert.equal(miss.charge,0)
}
// 环刃接回后寻找近敌。追投有真实往返，回收时不再生成第二枚。
{
 const s=arena(6),e=target(s,0,-76)
 tap(s);step(s,75)
 assert.equal(s.shots.length,1)
 assert(s.shots[0].extra&&s.shots[0].len===150)
 step(s,15)
 const hp=e.hp
 assert(hp<e.max)
 step(s,90)
 assert(e.hp<hp)
 assert.equal(s.shots.length,0)
 assert.equal(s.fired,1)
}
console.log('通过七种前置进阶的随机投放、刷新、存档顺序及实弹验证。')
