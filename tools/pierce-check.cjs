'use strict'
// 通过正式触摸入口走到第二关武器箱。只替换绘图和音效输出，不改动战斗状态。
const assert=require('node:assert/strict')
const createPort=require('../minigame/port')
const state={'harbor-v1-open':1,'harbor-v1-last':1,'harbor-v1-guide':'off'}
const sounds=[],labels=[]
const noop=()=>{},gradient=()=>({addColorStop:noop})
const context=new Proxy({
  createLinearGradient:gradient,createRadialGradient:gradient,
  measureText:s=>({width:String(s).length*12}),fillText:s=>labels.push(s)
},{get:(o,k)=>k in o?o[k]:noop})
const port=createPort({getContext:()=>context},{
  read:k=>state[k],write:(k,v)=>state[k]=v,sound:k=>sounds.push(k)
})
let frame=0
function tick(n=1){
  while(n-->0){
    labels.length=0
    port.frame(10+(++frame)*1000/60+.001)
  }
}
function shots(n){
  assert.equal(sounds.filter(k=>k==='spear').length,n)
  assert(!sounds.includes('nail'))
}
port.resize(390,844,1)
port.frame(10)
for(let i=0;i<2;i++){
  port.down(9,195,120);port.up(9,195,120);tick()
}
shots(0)
port.down(1,79,765)
port.motion(1,79,720)
for(let i=0;i<180&&!sounds.includes('pickup');i++)tick()
port.up(1,79,720)
assert(labels.includes('首次拾取')&&labels.includes('穿甲枪'))
assert(labels.some(t=>t.includes('松手再滑')))
port.down(2,195,525)
port.up(2,195,525)
tick()
assert(!labels.includes('首次拾取'))
const press=id=>port.down(id,311,765)
const push=id=>port.motion(id,311,720)
const release=(id,cancel=false)=>port.up(id,311,720,cancel)

press(3)
port.motion(3,311,750)
shots(0)
push(3)
shots(1)
tick(45)
assert(!labels.some(t=>t.includes('松手再滑')))
port.motion(3,337,719)
shots(1) // 按住超过两轮冷却并改变瞄准方向，仍只打一发。
release(3)
press(4);push(4)
shots(2)
release(4)

// 0.36 秒冷却期间重新滑动并保持，直到第 22 帧才出下一发。
press(5);push(5)
tick(21);shots(2)
tick();shots(3)
release(5,true)
press(6);push(6)
tick(6);release(6,true)
push(6) // 已取消的手指即使再收到移动事件也不应触发射击。
tick(30);shots(3)
press(7);push(7)
shots(4)
// 同一手指不离开屏幕，回中再推到外圈也能打出下一发。
tick(30);shots(4)
port.motion(7,311,765);tick();shots(4)
push(7);shots(5)
tick(30);shots(5)
assert(!labels.some(t=>t.includes('松手再滑')))
release(7)
tick(30);shots(5)
console.log('PASS pierce pickup, aim, hold, release and swipe, recenter without releasing, cooldown, touch cancellation')
