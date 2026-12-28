'use strict'
// 用黑烟花园的直道隔离一只滤壳蚌，保留真实弹道、地形、换弹和存档结构。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const arsenal=require('../minigame/arsenal')
const rescue=require('../minigame/rescue-snapshot')
function stage(){
 const data={'harbor-v1-open':9,'harbor-v1-guide':'off','harbor-v1-intros':127,'harbor-v1-arsenalBits':7}
 const s=create({read:k=>data[k],write:(k,v)=>data[k]=v})
 s.reset(6);s.begin()
 const e=s.enemies.find(e=>e.type===6)
 s.enemies=[e]
 s.sea.zones=[]
 const spot=s.sea.at(680)
 Object.assign(e,spot,{ox:spot.x,oy:spot.y,angle:-Math.PI/2,state:'rest',wait:.55})
 Object.assign(s.p,s.sea.at(540))
 return {s,e}
}
function tick(s,n=1,hz=60){for(let j=0;j<n;j++)s.tick(1/hz)}
function until(s,test,hz=60){
 for(let n=0;n<4*hz&&!test();n++)s.tick(1/hz)
 assert(test(),JSON.stringify([s.mode,s.enemies[0]?.state,s.elapsed]))
}
function shot(s,x=0,y=1){s.aim(x,y,40);s.off()}
function blocked(s,e){
 assert.equal(e.hp,e.max);assert(!e.chain&&!e.comboLeft&&!s.criticals)
 assert.equal(s.damageDealt,0);assert.equal(s.hitNumbers.length,0)
 assert.equal(s.darts.length,0);assert(!s.kills)
}
function snapshot(s,e){
 const a=rescue.capture({...s,mode:'lost'}),cold=stage().s
 assert(rescue.restore(cold,a),'救援未还原 '+e.state)
 assert.equal(cold.enemies[0].state,e.state)
 assert.equal(cold.enemies[0].wait,e.wait)
 assert.deepEqual(cold.darts,s.darts)
}
// 打完三个弹匣，每一发都能继续推，换弹不会中断压制。
for(const hz of [30,60,120]){
 const {s,e}=stage(),y=e.y
 s.aim(0,1,40)
 for(let n=0;n<15*hz&&(s.fired<36||s.shots.length);n++){
   tick(s,1,hz)
   assert(['rest','patrol'].includes(e.state),'连续命中间突然张嘴')
   assert.equal(e.y-y,5*(s.fired-s.shots.length),'每发命中应继续推动合壳的蚌')
 }
 s.off()
 assert.equal(s.fired,36);assert.equal(e.y-y,180)
 blocked(s,e);snapshot(s,e)
 // 已推到索敌范围外，跟上去以后再测停火开口与反击。
 s.p.y=e.y-160
 until(s,()=>e.state==='inhale',hz)
 const opened=s.elapsed
 assert.equal(s.darts.length,0);snapshot(s,e)
 until(s,()=>e.state==='spit',hz)
 assert(Math.abs(s.elapsed-opened-.2)<1e-6,'开壳后应在 0.2 秒时出弹')
 const fired=s.elapsed
 assert.equal(s.darts.length,5);snapshot(s,e)
 const darts=s.darts.slice().sort((u,v)=>u.a-v.a)
 const span=()=>Math.hypot(darts[0].x-darts[4].x,darts[0].y-darts[4].y)
 const start=span()
 assert(Math.abs(darts[2].a-e.angle)<.001)
 assert(darts.every((b,i)=>b.heat&&b.v>0&&b.v<178&&(!i||b.a>darts[i-1].a)))
 tick(s,hz/2,hz)
 assert(span()>start+20);assert.equal(s.hits,0);assert.equal(e.state,'spit')
 assert.equal(s.darts.length,5)
 until(s,()=>e.state==='rest',hz)
 assert(Math.abs(s.elapsed-fired-1.35)<=1/hz,'吐弹后应保持开口 1.35 秒')
 assert.equal(s.hits,1)
}
{
 // 开壳即命中的普通铆钉不能用硬直把出弹拖后。
 const {s,e}=stage()
 s.p.y=e.y-60
 until(s,()=>e.state==='inhale')
 shot(s);tick(s,11)
 assert.equal(e.hp,45);assert.equal(s.darts.length,0)
 tick(s);assert.equal(s.darts.length,5)
}
{
 // 开壳即被近身霰弹击败的蚌不会再补发一轮。
 const {s,e}=stage()
 s.p.y=e.y-60
 s.owned[1]=true;s.ammo[1]=s.capacity[1];s.choose(1)
 until(s,()=>e.state==='inhale')
 shot(s)
 until(s,()=>s.kills===1)
 tick(s,20);assert.equal(s.fired,1);assert.equal(s.darts.length,0)
}
{
 // 看见弹后横移，躲出整个扇面，不依赖冲刺无敌。
 const {s,e}=stage()
 s.p.y=e.y-160
 until(s,()=>e.state==='spit')
 tick(s,10);s.move(1,0)
 until(s,()=>!s.darts.length)
 assert.equal(s.hits,0);assert.equal(s.dashes,0)
}
{
 // 远处的弹隙足够玩家向右游半秒以内就能穿过。
 const {s,e}=stage()
 s.p.y=e.y-190
 until(s,()=>e.state==='spit')
 tick(s,24);s.move(1,0);tick(s,14);s.move(0,0)
 until(s,()=>!s.darts.length)
 assert.equal(s.hits,0)
}
{
 const {s,e}=stage()
 e.wait=0
 until(s,()=>e.state==='spit')
 s.aim(0,1,40)
 until(s,()=>s.fired===2);s.off()
 until(s,()=>e.hp<e.max)
 assert.equal(e.hp,45);assert.equal(e.state,'spit')
 until(s,()=>s.kills===1)
 assert.equal(s.fired,2);assert.equal(s.damageDealt,90)
 assert.equal(s.enemies.length,0)
}
{
 const {s,e}=stage()
 s.walls.push({x:e.x-45,y:e.y+e.r+1,w:90,h:15})
 shot(s);tick(s,28);blocked(s,e)
 assert(e.y+e.r<=s.walls.at(-1).y)
 Object.assign(s.p,{x:e.x,y:e.y-10})
 tick(s,6);assert.equal(s.hits,0)
}
// 从背面命中也不能绕过合壳防御。包括声爆范围伤害、七颗霰弹和环刃的回程。
for(let id=1;id<=6;id++){
 const {s,e}=stage()
 if(id<4)arsenal.assign(s,[0,1,2,3])
 s.owned.fill(true);s.ammo=s.capacity.slice();s.choose(s.guns.indexOf(id))
 s.p.y=e.y+95
 shot(s,0,-1);tick(s,17)
 assert.equal(s.fired,1);assert(e.wait>0&&e.y<e.oy,'攻击未压制 '+id)
 if(id===6){tick(s,26);assert(e.y>e.oy-1,'环刃回程应反向推动')}
 blocked(s,e)
}
{
 const {s,e}=stage()
 const b=s.barrels[0]
 Object.assign(b,{x:e.x,y:e.y-45})
 e.wait=.85
 shot(s);tick(s,36)
 assert(b.gone);assert(e.wait>.35)
 blocked(s,e)
}
console.log('PASS 滤壳蚌连续 36 发击退、地形阻挡、全武器与爆炸免伤、0.2 秒五发慢弹、1.35 秒窗口两钉击败、救援快照')
