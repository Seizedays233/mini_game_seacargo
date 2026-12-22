'use strict'
const assert=require('node:assert/strict')
const createDive=require('../minigame/core')
const createPort=require('../minigame/port')
const createControls=require('../minigame/controls')
const mem={'harbor-v1-open':4,'harbor-v1-last':2,'harbor-v1-guide':'off','harbor-v1-intros':14}
const env={desktop:true,bossPreview:3,read:k=>mem[k],write:(k,v)=>mem[k]=v}
const noop=()=>{},gradient=()=>({addColorStop:noop}),labels=new Map()
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
 measureText:s=>({width:s.length*13}),fillText:(s,x,y)=>labels.set(s,[x,y])
},{get:(o,k)=>k in o?o[k]:noop})
const s=createDive(env)
const editor=createControls(ctx,s,{gun:noop,diver:noop},{box:noop,ring:noop,line:noop,label:noop,gradient,clear:noop})
const args=[844,84,34,54.45],geo=createControls.geometry(...args),base=geo.base
editor.resize(...args)
const drag=(a,b,cancelled=false)=>{
 editor.down(1,a.x,a.y);editor.motion(1,b.x,b.y);editor.up(1,b.x,b.y,cancelled)
}
const tap=(x,y)=>drag({x,y},{x,y})
const swap=()=>tap(110,200),save=()=>tap(335,110),reset=()=>tap(280,200),cancel=()=>tap(40,110)
function checkPlacement(g,points){
 const keys=Object.keys(g.base)
 for(const [i,k] of keys.entries()){
   const p=points[k],q=g.fit(k,p.x,p.y)
   assert(Math.hypot(p.x-q.x,p.y-q.y)<1e-5,k+' outside safe area')
   for(const j of keys.slice(0,i))assert(!g.overlaps(k,p,j,points[j]),k+' overlaps '+j)
 }
}

// 8 个按钮分别调整。松手越界时贴边，重叠、取消手势、取消编辑和误触保存均不覆盖存档。
assert.equal(editor.layout(),null)
editor.open();swap();cancel();assert.equal(s.readLayout(),null)
editor.open();drag(base.dash,base.left);drag(base.dash,{x:195,y:510},true);save()
assert.equal(editor.layout(),null)
for(const k of Object.keys(base)){
 editor.open();editor.draw();drag(base[k],{x:-10,y:400});save()
 const points=editor.layout().points
 assert.equal(points[k].x,geo.size[k].w+4)
 checkPlacement(geo,points)
 editor.open();reset();save();assert.equal(editor.layout(),null)
}
editor.open();drag(base.left,base.right);save()
assert.equal(editor.layout().points.left.x,base.right.x)
editor.open();reset();save()

// 交换、移动、持久化、旋转屏幕和异形屏适配。
editor.open();swap();drag(base.gun0,base.gun3)
drag(base.dash,{x:200,y:507});drag(base.reload,{x:325,y:522})
editor.down(1,42,636)
editor.down(2,335,110);editor.up(2,335,110)
assert(editor.active());assert.equal(s.readLayout(),null)
editor.up(1,42,636,true)
save();assert(!editor.active())
const data=s.readLayout(),p=editor.layout().points
assert.deepEqual(createDive(env).readLayout(),data)
assert.equal(p.left.x,311);assert.equal(p.gun0.x,42.5);assert.equal(p.reload.y,522)
assert.equal(geo.decode({v:1,points:{...data.points,gun0:[1,-1]}}),null)
for(const [H,top,bottom] of [[580,84,34],[650,55,25],[736,0,20],[816,66,33],[920,84,34]]){
 const R=Math.max(47,Math.min(57,(H-top-bottom)*.075)),g=createControls.geometry(H,top,bottom,R)
 checkPlacement(g,g.base)
 editor.resize(H,top,bottom,R)
 const points=editor.layout().points
 checkPlacement(g,points)
 assert(points.left.x>points.right.x)
}
editor.resize(...args)
editor.open();reset();cancel();assert.deepEqual(s.readLayout(),data)

// 触屏实战验证每个键的新热区，双摇杆同时移动和射击，换弹及冲刺。
const port=createPort({getContext:()=>ctx},env)
port.setPhone(true);port.resize(390,844,1,84,34);port.frame(1)
const click=({x,y})=>{port.down(1,x,y);port.up(1,x,y)}
for(let i=0;i<4;i++){click(p['gun'+i]);assert.equal(port.inspect().weapon,i)}
click(p.gun0)
const before=port.inspect()
port.down(10,p.left.x,p.left.y);port.motion(10,p.left.x+35,p.left.y)
port.down(11,p.right.x,p.right.y);port.motion(11,p.right.x,p.right.y-41)
port.frame(110)
port.up(10,p.left.x,p.left.y);port.up(11,p.right.x,p.right.y)
assert(port.inspect().x>before.x);assert.equal(port.inspect().ammo[0],11)
click(p.reload)
for(let i=1;i<=14;i++)port.frame(110+i*100)
assert.equal(port.inspect().ammo[0],12)
click(base.dash);assert.equal(port.inspect().dash,0)
click(p.dash);assert(port.inspect().dash>0)

// 手机布局不影响键鼠模式的快捷键与武器顺序。
port.setPhone(false);port.jump(2,true);port.frame(1)
click({x:42,y:730});assert.equal(port.inspect().weapon,0)
port.key('Digit3',true);assert.equal(port.inspect().weapon,2)

// 通过暂停菜单在电脑版用鼠标编辑手机版，验证 Esc 取消和非 390 宽屏的拖动命中。
const scale=.8
port.resize(390*scale,844*scale,2,84*scale,34*scale)
let t=50
function redraw(){labels.clear();port.frame(t+=50)}
function action(name){
 assert(labels.has(name),name)
 const [x,y]=labels.get(name)
 assert.equal(port.point('down',22,x*scale,y*scale,0),false)
 click({x:x*scale,y:y*scale});redraw()
}
port.pause();redraw()
action('个人设置');action('按键布局');action('互换摇杆')
port.key('Escape',true);redraw()
assert.deepEqual(createDive(env).readLayout(),data)
action('按键布局')
port.down(5,200*scale,507*scale);port.motion(5,73*scale,511*scale)
port.up(5,73*scale,511*scale);redraw();action('保存')
const moved=geo.decode(createDive(env).readLayout())
assert(Math.abs(moved.dash.x-73)<.01)
action('按键布局');action('恢复默认');action('保存')
assert.equal(createDive(env).readLayout(),null)
action('返回暂停菜单');action('继续投递')
port.setPhone(true);redraw()
click({x:base.gun2.x*scale,y:base.gun2.y*scale});assert.equal(port.inspect().weapon,2)
port.down(5,16*scale,766*scale);port.motion(5,51*scale,766*scale)
redraw();assert(port.inspect().x>before.x)

console.log('PASS mobile control editing, safe areas, persistence, gestures, gun order, dash, reload, keyboard isolation')
