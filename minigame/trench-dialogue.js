'use strict'
// 每句有独立键。战斗快照只留键和游戏时钟，文案统一从这里读取。
const lines={
 7:[
   ['……九百九十七。','哎？您找谁？'],
   ['坏了，数岔了！','拆了！重卷！'],
   ['九百九十八！','……我想起来了。']
 ],
 9:[
   ['送上门的……','哎哟，算你跑的快！'],
   ['还敢开枪？！','你再给我响一声试试！'],
   ['给我站住！！','我就没吃过这么累的饭！'],
   ['刚才那声咔嚓……','可不是我学的。']
 ]
}
const banter={
 7:{
   rivet:['铆钉？来得正好！','左边还缺俩。'],
   enough:['够了够了！','左边就俩眼儿！'],
   anchor:['等会儿！','这头怎么拴着我？'],
   crash:['闸门没凹吧？','……我这儿凹了。'],
   slam:['坏了，楼下那位','还在睡午觉呢。'],
   knot:['我就说是活结吧。','活的都跑了。'],
   gap:['这么大个包，','你怎么钻过去的？'],
   cargo:['收着了！','这是谁家的货？'],
   near:['站那儿别动。','我拿你做个记号。'],
   dash:['慢点儿！','别把自己打个结！'],
   beard:['别碰那根！','那根是胡子！'],
   stars:['一、二、三……','眼前怎么还有星星？'],
   swing:['先别接我！','我还得回去！'],
   rebound:['借个墙使使！'],
   twin:['这叫蝴蝶结。','我闺女教的。'],
   replace:['刚才那张有个洞。','换一张！'],
   hole:['……怎么还有个洞？'],
   leave:['早知道今天','就请假了。']
 },
 9:{
   near:['再近一点儿。','我有点儿近视。'],
   far:['您坐那么远，','怎么吃得着呢？'],
   bag:['麻烦把包摘一下。','拉链硌牙。'],
   breath:['别紧张。','我就漱个口。'],
   rock:['真巧。','上一位也挑的那根。'],
   empty:['嗯？','刚才明明有馅儿。'],
   sonar:['喂——','喂——'],
   bubble:['奇怪。','刚才还听见咽口水呢。'],
   yesterday:['放心，我吃过了。','……昨天。'],
   hunt:['咱们玩捉迷藏吧。','我不睁眼。'],
   heard:['哎，在呢。'],
   quiet:['喂？','听得见我说话吗？'],
   answer:['……怎么不答应呢？'],
   miss:['咦？','声音在，人呢？'],
   tough:['您这脾气，','倒是挺有嚼劲。'],
   fork:['两边都有座。','您随便挑。'],
   jet:['我就知道','您还在那儿。'],
   dash:['您这趟送的，','是急件吧？'],
   trio:['里边请！','里边还有位置！'],
   decoy:['那位是伙计。','您找我就行。'],
   found:['您怎么认出来的？'],
   sign:['哎！我的招牌！'],
   closed:['……今儿提前打烊。'],
   echo:['刚才那口是我。','这口是回声。'],
   table:['您这桌……','怎么还会走呢？'],
   cold:['菜都凉了。','……还没抓着菜。'],
   business:['买卖不好做啊。']
 }
}
for(const id of [7,9]){
 const [enter,phase2,third]=lines[id],defeat=lines[id][lines[id].length-1]
 const fixed=id===7?{enter,phase2,defeat}:{enter,phase2,phase3:third,defeat}
 require('./studio-copy').combat(id,fixed,banter[id])
 lines[id]=Object.values(fixed)
}
const fixedSpan=3.4,span=2.55
const phaseStart=b=>b.phaseAt||b.rageAt||0
function reset(b){
 const previous=b.talk
 // 转段、复活都清掉半句和未结算的包袱，保留整场的已说记录。
 b.talk={seen:previous?.seen||[],id:'',at:0,next:Math.max(previous?.next||0,phaseStart(b)+fixedSpan+.7),
   shots:0,hits:0,misses:0,lastShot:phaseStart(b),lastHit:0}
}
function active(b){
 if(!b.active||b.state!=='fight')return null
 if(!b.talk)reset(b)
 return b.talk
}
function shot(b){
 const t=active(b)
 if(!t)return
 t.shots=b.time-t.lastShot<.7?t.shots+1:1;t.lastShot=b.time
}
function hit(b,bullet){
 const t=active(b)
 if(!t)return
 t.hits=b.time-t.lastHit<.7?t.hits+1:1;t.lastHit=b.time
 if(b.deep===7&&bullet?.k===0)t.rivet=true
}
// 分身只记录子弹穿过的时刻，不阻挡弹道、不计算伤害。
function decoy(b){
 const t=active(b)
 if(t)t.decoy=b.time
}
function reel(b,t,a,p,add,near,delay){
 const m=a?.move,u=a?.age
 if(t.rivet)add('rivet')
 if(m==='rush'){
   if(b.phase===1&&u<1.32)add('anchor')
   if(a.rebound&&!b.exposed)add('rebound')
   if(b.exposed)add('crash')
 }
 if(m==='slam'&&u>=a.land)add('slam')
 if(m==='swing'&&u>=1.75&&u<2.7)add('swing')
 if(m==='snare'){
   if(a.other&&u<a.tight)add('twin')
   if(u>=a.tight&&!t.contact)add('knot')
 }
 if(m==='haul'){
   if(t.caught)add('cargo')
   else if(!t.contact&&t.passed){
     if(a.second&&u>=a.launch+delay&&!t.passedBoth)add('replace')
     else if(!a.second)add('gap')
   }
 }
 if(t.seen.includes('rivet')&&t.hits>=3&&b.time-t.lastHit<.45)add('enough')
 if(near&&b.time-t.lastHit<.38)add('beard')
 if(b.hp<b.max*.14)add('leave')
 if(p.dash)add('dash')
 if(b.exposed)add('stars')
 if(near)add('near')
}
function echo(b,t,a,p,add,dist){
 const m=a?.move,u=a?.age
 if(b.phase===1){
   if(m==='breath'&&u<2.45)add(b.cover?'rock':'breath')
   if(m==='snap'&&b.exposed&&!t.contact)add('empty')
   if(m==='sonar'&&u>=a.launch&&u<a.end)add('sonar')
   if(m==='hush'&&a.cover&&u<a.hit)add('bubble')
   if(t.shots>=3&&b.time-t.lastShot<.45)add('bag')
   if(dist<110)add('near')
   if(dist>245)add('far')
   if(b.time-t.next>1)add('yesterday')
 }else if(b.phase===2){
   if(m==='hunt'){
     if(u>=.55&&u<3.3)add(a.mark?'heard':'hunt')
     if(u>=4.75&&a.mark&&!t.contact)add('miss')
   }
   if(m==='snap'&&a.fork&&a.spots.length===4&&!b.exposed)add('fork')
   if(m==='breath'&&u>=a.backwash?.at&&t.jet)add('jet')
   if(t.hits>=3&&b.time-t.lastHit<.45)add('tough')
   if(p.dash)add('dash')
   if(b.time-t.lastShot>4)add('quiet')
 }else{
   if(m==='trio'){
     if(a.broken!=null)add('sign')
     else if(u>=1.2&&u<4.37){
       if(b.time-t.lastHit<.35)add('found')
       if(b.time-t.decoy<.35)add('decoy')
       if(u<2.7)add('trio')
     }
   }
   if(m==='hunt'&&a.echo&&u<a.echo.at)add('echo')
   if(m==='hush'&&a.cover&&u>=a.drift.begin+.6&&u<=a.drift.end)add('table')
   if(t.misses>=2)add('cold')
   if(b.hp<b.max*.12)add('business')
 }
}
function step(b,s,a,dt,{delay,landed=false,contact=landed,random=Math.random}={}){
 const t=active(b)
 if(!t)return
 if(a){
   if(a.age<=dt)t.contact=t.caught=t.passed=t.passedBoth=t.jet=false
   if(contact)t.contact=true
   if(landed){
     t.caught=true
     if(a.backwash&&a.age>=a.backwash.at)t.jet=true
   }
   if(a.move==='haul'){
     const passed=net=>(net.netY-s.p.y)*Math.sign(a.toY-a.fromY)>11
     if(a.age>=a.launch&&passed(a)&&!a.struck)t.passed=true
     if(a.second&&a.age>=a.launch+delay&&passed(a.second)&&!a.second.struck)t.passedBoth=true
   }
   if(a.age>=a.span)t.misses=t.contact?0:t.misses+1
 }
 function say(id){
   t.id=id;t.at=b.time;t.seen.push(id)
   // 同一段对白的下半句只在原事件成立时说，不留到下一张网或下一次围猎。
   if(id==='replace')t.round=b.round
 }
 if(b.time-t.at>=span){
   if(t.id==='quiet'&&t.lastShot<t.at)return say('answer')
   if(t.id==='sign')return say('closed')
   if(t.id==='replace'&&t.round===b.round&&t.passedBoth&&!t.contact)return say('hole')
 }
 if(b.time<t.next)return
 // 使用独立于出招的抽签，不消耗战斗随机源。无匹配事件时等待，绝不补播过期台词。
 const dist=Math.hypot(s.p.x-b.x,s.p.y-b.y)
 let pick,count=0
 function add(id){
   if(t.seen.includes(id))return
   count++
   if(random()*count<1)pick=id
 }
 if(b.deep===7)reel(b,t,a,s.p,add,dist<100,delay)
 else echo(b,t,a,s.p,add,dist)
 if(!pick)return
 say(pick);t.next=b.time+7+3*random()
}
function cue(b,shutterAt){
 if(!b.active||!['fight','shift','dying'].includes(b.state))return null
 const rows=lines[b.deep],dying=b.state==='dying'
 // 让井底真正的快门先响，气泡与说话音在同一拍接上。
 const delay=dying&&b.deep===9?shutterAt+.35:0
 if(dying)return b.progress*b.span<delay?null:{words:rows[rows.length-1],age:b.progress*b.span-delay,span:b.span-delay}
 const age=b.time-phaseStart(b)
 if(age<fixedSpan)return {words:rows[b.phase-1],age,span:fixedSpan}
 const t=b.talk
 if(t?.id&&b.time-t.at<span)return {words:banter[b.deep][t.id],age:b.time-t.at,span}
 return null
}
function valid(b){
 const t=b.talk
 if(t==null)return true // 旧档没有海沟闲聊。
 const ids=Object.keys(banter[b.deep])
 return Array.isArray(t.seen)&&t.seen.length<=ids.length&&new Set(t.seen).size===t.seen.length&&
   t.seen.every(id=>ids.includes(id))&&(t.id===''||t.seen.includes(t.id))&&
   [t.at,t.lastShot,t.lastHit,t.decoy??0].every(v=>Number.isFinite(v)&&v>=0&&v<=b.time)&&
   Number.isFinite(t.next)&&t.next>=0&&t.next<=b.time+10&&
   [t.shots,t.hits,t.misses,t.round??0].every(v=>Number.isSafeInteger(v)&&v>=0)&&
   [t.passed,t.passedBoth,t.rivet,t.contact,t.caught,t.jet].every(v=>v==null||typeof v==='boolean')
}
module.exports={lines,banter,reset,step,hit,shot,decoy,cue,valid}
