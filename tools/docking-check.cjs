'use strict'
// node tools/docking-check.cjs。固定步长检查停靠顺序、操作时机及面板落定后的命中区。
const assert=require('node:assert/strict')
const createDive=require('../minigame/core')
const createPort=require('../minigame/port')
const tick=(g,n)=>{while(n-->0)g.tick(1/60)}
const partial=x=>assert(x>0&&x<1)
const env=(level,tones=[])=>{
 const save={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 return {desktop:true,read:k=>save[k],write:(k,v)=>save[k]=v,sound:k=>tones.push(k)}
}
function pause(g){
 const mode=g.mode
 g.pause()
 const snap=()=>({...g.dock,x:g.p.x,y:g.p.y,elapsed:g.elapsed,air:g.air})
 const state=snap()
 tick(g,75);assert.deepEqual(snap(),state)
 g.resume();assert.equal(g.mode,mode)
}
function waitForLaunch(g){
 for(let i=0;i<180&&g.dock.aboard;i++){
   assert.equal(g.air,100);assert.equal(g.elapsed,0);assert.equal(g.fired,0)
   tick(g,1)
 }
 assert(!g.dock.aboard);assert.equal(g.dock.open,1);assert.equal(g.dock.diver,1)
 assert(g.p.x<=g.home.x-85)
}
// 普通舱从关门状态启动，暂停期间不滑动。模拟战后进入终点，锁舌落下后才出结算。
for(let i=0;i<5;i++){
 const tones=[],g=createDive(env(i,tones))
 if(i===3){g.begin();waitForLaunch(g)}
 else{
   assert.equal(g.dock.open,0);tick(g,12);partial(g.dock.open);pause(g)
   tick(g,25);assert.equal(g.dock.open,1);assert.equal(g.elapsed,0)
 }
 if(i===2)continue
 if(g.boss)g.boss.state='dead'
 g.begin()
 const a=g.goal
 g.p.x=a.x+110*a.ux;g.p.y=a.y+110*a.uy
 g.move(-a.ux,-a.uy);tick(g,14);assert.equal(g.mode,'win')
 const time=g.elapsed
 assert.equal(g.dock.close,0);tick(g,30);partial(g.dock.close)
 tick(g,30);assert.equal(g.dock.close,1);assert(g.clock-g.screenStart<g.resultDelay)
 assert.equal(g.elapsed,time);assert.equal(g.air,100)
 if(i===4){
   assert.equal(g.dock.call.key,'tower')
   tick(g,Math.ceil((g.resultDelay+1)*60))
   assert(!g.dock.call&&g.clock-g.screenStart>=g.resultDelay)
   assert.deepEqual(tones.filter(k=>['horn','chainDrop'].includes(k)),['horn','chainDrop'])
   assert.equal(g.elapsed,time)
 }
}
// 非零时钟起点也只触发一次关门和铁链音效，不受浮点边界影响。
for(const delay of [28,428]){
 const tones=[],g=createDive(env(0,tones))
 tick(g,delay);g.begin();g.p.y=g.goal.y;tick(g,120)
 assert.deepEqual(tones.filter(x=>['gateLock','chainDrop'].includes(x)),['gateLock','chainDrop'])
}
// 游到艇内、关闭舱门、驶离、结算、航行、靠岸、等待操作。跳过航行不跳过靠岸。
for(const skip of [false,true]){
 const tones=[],g=createDive({...env(2,tones),dockPreview:true})
 g.move(0,-1)
 for(let i=0;i<90&&g.mode==='play';i++)tick(g,1)
 assert.equal(g.mode,'win')
 const time=g.elapsed
 tick(g,32);partial(g.dock.diver);assert.equal(g.dock.close,0)
 tick(g,26);assert.equal(g.dock.diver,0);partial(g.dock.close);assert.equal(g.dock.depart,0)
 tick(g,20);assert.equal(g.dock.close,1);assert.equal(g.dock.depart,0)
 tick(g,43);partial(g.dock.depart);assert(!tones.includes('chainDrop'))
 tick(g,88);assert.equal(g.dock.depart,1);assert.equal(g.elapsed,time)
 assert.deepEqual(tones.filter(x=>['gateLock','subEngine','chainDrop'].includes(x)),['gateLock','subEngine','chainDrop'])
 g.next();assert.equal(g.mode,'transit');tick(g,21)
 if(skip)g.skipTransit()
 else tick(g,126)
 assert.equal(g.level,3);assert.equal(g.mode,'ready');assert.equal(g.dock.arrival,0)
 tick(g,39);partial(g.dock.arrival);pause(g)
 tick(g,180);assert.equal(g.dock.arrival,1);assert.equal(g.dock.open,0);assert.equal(g.dock.diver,0)
 assert.equal(g.p.x,g.home.x);assert.equal(g.elapsed,0);assert.equal(g.air,100)
 g.move(-1,0);tick(g,13);partial(g.dock.open);pause(g)
 g.move(-1,0);tick(g,20);partial(g.dock.diver)
 waitForLaunch(g);assert.equal(g.mx,-1)
 const x=g.p.x;tick(g,30);assert(g.p.x<x-40&&g.air<100)
 // 直接重试时重放进港，撤销先前排队的操作，首次输入可以提前按住。
 g.reset();tick(g,31);g.move(-1,0);g.dash();g.aim(-1,0,40)
 assert(g.dock.queuedDash&&g.dock.queuedShot)
 g.reset();assert.equal(g.dock.arrival,0);assert(!g.dock.queuedDash&&!g.dock.queuedShot)
 g.move(-1,0);tick(g,65);partial(g.dock.arrival);assert.equal(g.dock.open,0)
 waitForLaunch(g);assert.equal(g.p.dash,0);assert.equal(g.fired,0)
}
// 通过真实 port 输入和绘图调用记录定位双侧吊耳。下落途中按钮不可触发，落定后可操作。
for(const win of [true,false]){
 const anchors=[],labels=new Map(),noop=()=>{},gradient=()=>({addColorStop:noop})
 // 跟踪画布变换的横坐标分量，用艇首探照灯和舱门的屏幕位置验证航向。
 const stack=[]
 let a=1,b=0,x0=0,lamp,hatch
 const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
   setTransform(u,_,v,w,x){a=u;b=v;x0=x},
   save(){stack.push([a,b,x0])},restore(){[a,b,x0]=stack.pop()},
   translate(x,y){x0+=a*x+b*y},scale(x,y){a*=x;b*=y},
   rotate(t){const c=Math.cos(t),s=Math.sin(t);[a,b]=[a*c+b*s,b*c-a*s]},
   measureText:s=>({width:s.length*13}),fillText:(s,x,y)=>labels.set(s,[x,y]),
   arc(x,y,r){
     if(r===7&&(x===89||x===301))anchors.push([x,y])
     if(x===105&&y===0&&r===57)lamp=x0+a*x+b*y
     if(x===0&&y===1&&r===25.5)hatch=x0+a*x+b*y
   }
 },{get:(o,k)=>k in o?o[k]:noop})
 const port=createPort({getContext:()=>ctx},{...env(2),dockPreview:true})
 port.resize(390,720,1)
 let t=1
 function draw(n){
   while(n>0){
     const f=Math.min(8,n);n-=f
     anchors.length=0;labels.clear();lamp=hatch=NaN
     port.frame(t+=f*1000/60)
   }
 }
 function rightward(stage,n){
   assert(lamp>hatch,stage+'起始时艇首应朝右')
   const from=hatch
   draw(n)
   assert(lamp>hatch&&hatch>from,stage+'艇首应朝右且艇身向右移动')
 }
 port.frame(t);port.key(win?'KeyW':'KeyD',true)
 for(let i=0;i<500&&port.inspect().mode==='play';i++)draw(8)
 assert.equal(port.inspect().mode,win?'win':'lost')
 if(win){rightward('离港',120);draw(50)}
 const label=win?'驶向沉船船坞':'从补给站重试'
 const click=()=>{const [x,y]=labels.get(label);port.down(7,x,y);port.up(7,x,y)}
 if(!win){
   // 失氧后等打捞艇离场再验证吊牌。上面的 draw(8) 可能跨过失败帧。
   draw(118);assert(!labels.has(label));assert.equal(anchors.length,0)
   for(let j=0;j<16&&!labels.has(label);j++)draw(1)
   assert(labels.has(label),'失氧镜头结束后显示重试面板')
 }
 draw(9);const first=labels.get(label)[1]
 draw(7);assert(labels.get(label)[1]>first)
 click();assert.equal(port.inspect().mode,win?'win':'lost')
 draw(25);assert.deepEqual(anchors.map(a=>a[0]),[89,301])
 assert.equal(anchors[0][1],anchors[1][1]);click()
 assert.equal(port.inspect().mode,win?'transit':'ready')
 if(win){
   draw(34);rightward('穿越海沟',85)
   draw(65);rightward('入坞',70)
   assert.equal(port.inspect().mode,'ready')
   const start=port.inspect().x
   port.key('KeyA',true);draw(30);port.key('KeyA',false)
   assert.equal(port.inspect().mode,'play');assert.equal(port.inspect().x,start)
   assert(labels.has('邮局调度员 · 阿波'),'靠泊后可边听电台边开门')
   port.key('KeyA',true);draw(80)
   assert(port.inspect().x<start,'潜水员仍应沿船坞水道向左出舱')
 }
}
console.log('PASS station doors, boarding, departure, docking, no idle drain, pause, retry and both suspended panels')
