'use strict'
// 通过正式触摸和键鼠入口切换开局配装。只替换绘图和音效输出，不改动战斗状态。
const assert=require('node:assert/strict')
const createPort=require('../minigame/port')
const state={'harbor-v1-open':1,'harbor-v1-last':1,'harbor-v1-guide':'off'}
const sounds=[],labels=[]
const noop=()=>{},gradient=()=>({addColorStop:noop})
const context=new Proxy({
  createLinearGradient:gradient,createRadialGradient:gradient,
  measureText:s=>({width:String(s).length*12}),fillText:s=>labels.push(s)
},{get:(o,k)=>k in o?o[k]:noop})
function start(desktop){
  return createPort({getContext:()=>context},{
    desktop,read:k=>state[k],write:(k,v)=>state[k]=v,sound:k=>sounds.push(k)
  })
}
let port=start(false)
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
const gun2=require('../minigame/controls').geometry(844,0,0,57).base.gun2
port.down(1,gun2.x,gun2.y);port.up(1,gun2.x,gun2.y);tick()
assert(!labels.includes('首次拾取'))
const press=id=>port.down(id,311,765)
const push=id=>port.motion(id,311,720)
const release=(id,cancel=false)=>port.up(id,311,720,cancel)

press(3)
port.motion(3,311,750)
shots(0)
push(3)
shots(1)
tick(39);shots(1)
port.motion(3,337,719)
shots(1) // 改变瞄准方向不能提前开火。
tick();shots(2)
tick(40);shots(3) // 保持摇杆，不需要新的移动事件。
assert(!labels.some(t=>t.includes('推到外圈持续连射')))
release(3)
press(4);push(4)
shots(3)
release(4)

// 每秒 1.5 发，冷却期间重新滑动并保持，直到第 40 帧才出下一发。
press(5);push(5)
tick(39);shots(3)
tick();shots(4)
release(5,true)
press(6);push(6)
tick(6);release(6,true)
push(6) // 已取消的手指即使再收到移动事件也不应触发射击。
tick(40);shots(4)
press(7);push(7)
shots(5)
// 同一手指不离开屏幕，回中再推到外圈也能打出下一发。
tick(10);port.motion(7,311,765);tick(30);shots(5)
push(7);shots(6)
tick(40);shots(7)
assert(!labels.some(t=>t.includes('推到外圈持续连射')))
release(7)
tick(30);shots(7)
// 桌面端把声爆炮换到同一个槽位，验证按住鼠标、频繁点击、切枪与松开。
state['harbor-v1-arsenalBits']=7 // 进入第二章后才允许第一章自选配装。
state['harbor-v1-workshop']=JSON.stringify({picks:[[1,3,2],null]})
port=start(true)
frame=0;port.resize(390,844,1);port.frame(10)
for(let i=0;i<2;i++){port.down(9,195,120);port.up(9,195,120);tick()}
port.key('Digit3',true);port.key('Digit3',false);tick()
assert.equal(port.inspect().weapon,2)
assert.equal(port.inspect().mode,'play')
assert(!labels.includes('首次拾取'))
const mouse=op=>port.point(op,1,100,120,0)
mouse('move');tick();assert.equal(port.inspect().fired,0)
mouse('down');tick(39);assert.equal(port.inspect().fired,1)
tick();assert.equal(port.inspect().fired,2)
for(let i=0;i<39;i++){mouse('up');mouse('down');tick()}
assert.equal(port.inspect().fired,2)
tick();assert.equal(port.inspect().fired,3)
mouse('up');tick(60);assert.equal(port.inspect().fired,3)
mouse('down');port.key('Digit1',true);port.key('Digit1',false);tick(60)
assert.equal(port.inspect().weapon,0)
assert.equal(port.inspect().fired,4)
assert.equal(sounds.filter(k=>k==='wave').length,4)
console.log('PASS 穿甲枪、声爆炮开局切换，触摸和鼠标连射、点射冷却、回中、取消、松开和切枪')
