'use strict'
// 海沟生物和首领共用游戏时钟。预警与伤害判定读取同一份攻击坐标。
const {chargeTime}=require('./arsenal')
const pi=Math.PI,clamp=(n,l,h)=>Math.min(h,Math.max(l,n))
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function turn(e,aim,dt){
 const d=aim-e.angle
 e.angle+=clamp(Math.atan2(Math.sin(d),Math.cos(d)),-dt,dt)
 if(Math.abs(e.angle)>pi)e.angle-=Math.sign(e.angle)*2*pi
}
function rest(e,time){e.state='rest';e.wait=time}
// 开壳蓄势、吐弹后停留、合壳休息。封口时间覆盖基础枪自动换弹，但不能无限累积。
const clam={wind:.2,exposed:1.35,cool:1.9,hold:1.4,speed:142,life:2.1}
function closedClam(e){return e.type===6&&e.state!=='inhale'&&e.state!=='spit'}
function repel(e,shot,blast,slide){
 const source=blast||(shot?.k===3?shot:null)
 const a=source&&gap(source,e)>.01?Math.atan2(e.y-source.y,e.x-source.x):shot?.a??(e.angle+pi)
 e.impactAngle=a;e.blockGlow=.16
 e.wait=Math.min(clam.cool+.35,Math.max(clam.hold,e.wait+.24))
 // 每个命中都沿来弹方向推开，由水道、拦网和舱门的实际碰撞限制位移。
 slide(e,5*Math.cos(a),5*Math.sin(a))
}
function impact(e,n,shot){
 if(e.type===6)return closedClam(e)?0:shot?Math.round(n*4.5):n
 if(!shot||!Number.isFinite(shot.a))return n
 const d=Math.cos(shot.a-e.angle)
 if(e.type===8&&d<-.44){
   e.blockGlow=.12
   return Math.max(1,Math.round(n*.35))
 }
 if(e.type===7&&e.state==='pull'&&(d>.1||shot.k===3)){
   rest(e,2.3)
   return n+8
 }
 if(e.type===9&&e.state!=='echo'&&e.wait<=0){
   // 一轮仅记录第一个来向，霰弹和回程刃不会重复触发。
   e.angle=shot.a+pi;e.state='echo';e.wait=.85
 }
 return n
}
function enemy(e,s,dt,{blocked,slide,hurt,sound,powder},dx,dy,dist){
 const aim=Math.atan2(dy,dx),p=s.p
 function clear(limit){
   if(dist>limit)return false
   for(let i=12;i<dist;i+=12)if(blocked({x:e.x+dx*i/dist,y:e.y+dy*i/dist,r:4}))return false
   return true
 }
 function drift(a,v){return slide(e,Math.cos(a)*dt*v,Math.sin(a)*dt*v)}
 function warn(){
   if(s.attackDelay<=0){sound('attack');s.attackDelay=.19}
 }
 if(e.blockGlow>0)e.blockGlow-=dt
 if(e.type===5){
   if(e.state==='rush'){
     if(drift(e.angle,274)||powder.strike(e,'enemy')||e.wait<=0)rest(e,1.15)
   }else if(e.state==='flank'){
     if(e.wait<=0){e.state='rush';e.wait=.57;warn()}
   }else if(e.state!=='rest'||e.wait<=0){
     const sight=clear(e.reinforcement?420:226)
     e.angle=aim
     if(sight&&dist<145){
       e.state='flank';e.wait=.39
       e.angle+=e.reinforcement?0:(e.id%2?1:-1)*Math.min(.23,19/Math.max(1,dist))
     }else if(sight)drift(aim+(e.id%2?.29:-.29),76)
     else drift(Math.atan2(e.oy-e.y,e.ox-e.x+Math.cos(e.phase*2.4+e.id)*28),19)
   }
 }else if(e.type===6){
   // 张嘴时锁定方向，五发共用一个发射点，游出扇面或穿过远处弹隙均可躲避。
   if(e.state==='inhale'){
     if(e.wait<=1e-8){
       const x=e.x+Math.cos(e.angle)*13,y=e.y+Math.sin(e.angle)*13
       for(let i=-2;i<=2;i++){
         s.darts.push({x,y,a:e.angle+i*pi/12,r:4.5,v:clam.speed,life:clam.life,heat:true,inCut:e.inCut})
       }
       sound('sting');e.state='spit';e.wait=clam.exposed
     }
   }else if(e.state==='spit'){
     if(e.wait<=1e-8)rest(e,clam.cool)
   }else if(e.wait<=1e-8&&clear(225)){
     e.state='inhale';e.wait=clam.wind;e.angle=aim;warn()
   }
   return // 靠吐弹攻击，没有贴身碰撞伤害。
 }else if(e.type===7){
   // 锚点沿可通行的水道延伸，线不会穿过未破开的网或实体墙。
   if(!e.wire){
     const anchor=sign=>{
       let x=e.x
       while(Math.abs(x-e.ox)<108&&!blocked({x:x+sign*6,y:e.y,r:e.r}))x+=6*sign
       return x
     }
     e.wire=[anchor(-1),anchor(1)]
     e.angle=e.id%2?pi:0
   }
   const [l,r]=e.wire
   if(e.state==='pull'){
     if(e.wait<=0){
       if(Math.abs(p.y-e.y)<p.r+5&&p.x>l-p.r&&p.x<r+p.r)hurt(10)
       sound('clawHit');rest(e,1.68)
     }
   }else{
     if(drift(e.angle,95)||e.x<=l||e.x>=r)e.angle=e.x>(l+r)/2?pi:0
     if(e.wait<=0&&Math.abs(dy)<111&&p.x>l-30&&p.x<r+30){e.state='pull';e.wait=1.23;warn()}
   }
 }else if(e.type===8){
   if(e.state==='rush'){
     if(drift(e.angle,212)||powder.strike(e,'enemy')||e.wait<=0)rest(e,1.03)
   }else if(e.state!=='rest'||e.wait<=0){
     turn(e,aim,dt*1.24)
     if(clear(215)){
       if(dist<114&&Math.cos(e.angle-aim)>.97){e.state='rush';e.wait=.62;warn()}
       else drift(e.angle,44)
     }
   }
 }else if(e.type===9){
   if(e.state==='echo'){
     if(e.wait<=0){
       s.darts.push({x:e.x,y:e.y,a:e.angle,r:7,gun:2,v:340,range:347,muzzleRange:332,damage:11,life:1.2,inCut:e.inCut})
       sound('sting');rest(e,1.29)
     }
   }else turn(e,aim,dt*2.3)
 }
 if(gap(p,e)<p.r+e.r&&hurt(e.type===8?11:7)&&(e.type===5||e.type===8)){
   rest(e,1.4);drift(aim,-430)
 }
}
const dialogue=require('./trench-dialogue')
const bosses={
 7:{name:'收线工·卷师傅',max:2800,r:43,lines:dialogue.lines[7]},
 9:{name:'吞声鮟鱇·万响',max:3900,r:62,shutterAt:.62,lines:dialogue.lines[9]}
}
function cue(b){
 const line=dialogue.cue(b,bosses[9].shutterAt)
 return line&&{...line,
   edge:b.big?'#77caff':'#ffc45a',accent:b.big?'#3a4988':'#973b16',paper:b.big?'#d8eeff':'#fff2bb'}
}
function reset(b){
 b.cast=null;b.exposed=0;b.cover=false;b.skill='';b.round=0;b.recent=[]
 dialogue.reset(b)
}
// 每阶段先演示一次招牌招，抽完本阶段的所有招式再洗牌。跨轮不连出同一招。
const pools={
 7:[['rush','slam','snare','haul'],['swing','rush','slam','haul','snare']],
 9:[['breath','sonar','snap','hush'],['hunt','breath','sonar','snap'],['trio','hunt','hush','sonar']]
}
function drawMove(b,random){
 const moves=pools[b.deep][b.phase-1],history=b.recent
 const previous=history[history.length-1]
 if(history.length>=moves.length)history.length=0
 const choices=moves.map((_,i)=>i).filter(i=>!history.includes(i)&&i!==previous)
 const index=b.round===0?0:choices[Math.floor(random()*choices.length)]
 history.push(index)
 return moves[index]
}
const pos=p=>({x:p.x,y:p.y})
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
function glide(b,from,to,u){
 b.x=from.x+(to.x-from.x)*u;b.y=from.y+(to.y-from.y)*u
}
function spot(b,p){
 return {x:clamp(p.x,b.cx-132,b.cx+132),y:clamp(p.y,b.cy-136,b.cy+136)}
}
// 卷师傅的阶段升级：回弹在触墙时重新锁定，绳网和余震共用判定与绘制参数。
const reelRules={crash:1.73,netDelay:1.78,shockDelay:.86,inner:119,outer:182}
function aimRush(b,p){
 const dir=b.y>=b.cy?-1:1,dy=dir*139+b.cy-b.y
 const dx=(p.x-b.x)*Math.abs(dy)/Math.max(96,(p.y-b.y)*dir)
 const to={x:clamp(b.x+dx,b.cx-109,b.cx+109),y:b.y+dy}
 const anchors=[-1,1].map(d=>({x:b.cx+d*173,y:b.y+dy*.65}))
 return {from:pos(b),to,anchors}
}
function loopCenters(b,p,twin){
 if(!twin)return [spot(b,p),null]
 // 两个绳圈横向并排。上下两侧都要给没有冲刺的投递员留出可站立的水道。
 const x=clamp(p.x,b.cx-87,b.cx+87),y=clamp(p.y,b.cy-94,b.cy+94)
 return [{x:x-57,y},{x:x+57,y}]
}
function start(b,p,sound,random){
 const move=drawMove(b,random),x=b.cx,y=b.cy,i=b.round++,from=pos(b)
 if(!b.big){
   const strong=b.phase===2
   if(move==='rush'){
     b.cast={move,age:0,span:strong?4.78:3.49,...aimRush(b,p)}
     b.skill=strong?'反弹追撞':'双锚弹射'
   }else if(move==='slam'){
     b.cast={move,age:0,span:strong?3.86:3.23,from,target:spot(b,p),lock:1.35,land:2.35}
     b.skill=strong?'裂地重砸':'飞索重砸'
   }else if(move==='snare'){
     const [center,other]=loopCenters(b,p,strong)
     b.cast={move,age:0,span:2.71,from,center,other,radius:strong?84:94,lock:.74,tight:2.04}
     b.skill=strong?'双扣绳套':'收圈绳套'
   }else if(move==='haul'){
     // 两张网同向错峰，第二个缺口在第一张的另一侧。两次触网各自最多判伤一次。
     const fromY=y+(p.y>=y?-190:190),side=random()<.5?-70:70
     b.cast={move,age:0,span:strong?5.5:3.72,from,netY:fromY,fromY,toY:2*y-fromY,
       gapX:x+side,gapR:strong?44:57,launch:1.18,end:3.1}
     if(strong)b.cast.second={gapX:x-side,netY:fromY}
     b.skill=strong?'交错双网':'绞盘拖网'
   }else{
     const side=i%2?1:-1,pivot={x:x+side*173,y},angle=side>0?pi:0
     b.cast={move,age:0,span:4.53,from,pivot,radius:214,start:angle-side*.70,end:angle+side*.70}
     b.skill='单锚回摆 · 靠近锚点躲两次'
   }
   sound('anchorFire')
 }else if(move==='breath'){
   b.cast={move,age:0,span:3.65,from}
   if(b.phase===2){
     b.cast.span=4.92
     b.cast.backwash={show:2.45,at:3.76,half:42,lanes:rocks(b).map(from=>({
       from,to:{x:x+Math.sign(from.x-x)*176,y:y-159}
     }))}
   }
   b.skill='吞潮 · 躲到岩柱后方';sound('echoCharge')
 }else if(move==='sonar'){
   // 缺口尽量朝向场地内部，隔着井壁或贴边时也能顺着弧线游入。
   const dx=p.x-b.x,dy=p.y-b.y,side=dx*(y-b.y)-dy*(x-b.x)>=0?1:-1
   const arc=[0,.48,.40,.33][b.phase]
   b.cast={move,age:0,span:4.15,from,launch:1.12,end:3.32,radius:26,
     angle:Math.atan2(dy,dx)+side*(arc+.29),arc}
   if(b.phase>=2){
     // 两道豁口之间只留 0.10 弧度的间隙，沿第一道边缘横移即可换位。
     const reverse=b.phase===3
     b.cast.reply={show:reverse?2.9:1.67,launch:reverse?4.28:2.78,end:reverse?6.48:4.98,
       angle:b.cast.angle-side*(2*arc+.10),arc,radius:reverse?440:26,reverse}
     b.cast.span=reverse?7.38:5.88
   }
   b.skill='断弧音浪 · 穿过声波缺口';sound('echoCharge')
 }else if(move==='snap'){
   b.cast={move,age:0,span:b.phase===1?4.25:5.35,from,spots:[],biteR:57}
   if(b.phase===2)b.cast.fork=true
   b.skill='诱灯连咬 · 看到亮灯就游开';sound('echoMark')
 }else if(move==='hush'){
   const side=random()<.5?1:-1,offset=b.phase===3?76:58
   b.cast={move,age:0,span:3.7,from,hit:2.32,safeR:b.phase===1?61:49,
     safe:[-1,1].map(d=>({x:x+d*85,y:y+d*side*offset}))}
   if(b.phase===3){
     b.cast.span=6.08
     b.cast.drift={begin:2.32,end:4.88,pulses:[3.6,4.88],
       origin:b.cast.safe.map(pos),dest:b.cast.safe.map(q=>({x:q.x,y:2*y-q.y}))}
   }
   checkShelter(b.cast,p)
   b.skill='静音气泡 · 游进任一气泡';sound('lightOut')
 }else if(move==='hunt'){
   b.cast={move:'hunt',age:0,span:5.83,from,mark:null,markAt:null,target:null,side:i%2?-1:1}
   if(b.phase===3){b.cast.span=7.13;b.cast.echo=null}
   b.skill='听声潜猎 · 开一枪，停火游开';sound('lightOut')
 }else{
   const real=b.lastReal==null?Math.floor(random()*3):(b.lastReal+1+Math.floor(random()*2))%3
   b.lastReal=real
   const fish=[pos(b),pos(b),pos(b)]
   b.cast={move:'trio',age:0,span:5.02,from,fish,real,scale:.229,lamp:{x:b.x,y:b.y-283*.229},
     hits:0,broken:null,targets:null}
   b.skill='三灯围猎 · 打金色星灯三次';sound('echoCharge')
 }
}
// 只在武器真正扣弹时记声。换弹、空枪、飞行中的子弹都不会刷新落点。
function onShot(b,p,sound){
 if(b)dialogue.shot(b)
 const a=b?.cast
 if(a?.move!=='hunt'||a.age>=3.3)return
 if(!a.mark||a.age-a.pingAt>.28){sound('echoMark');a.pingAt=a.age}
 a.mark=pos(p);a.markAt=a.age
}
function hidden(b){
 const a=b.cast
 return a?.move==='slam'&&a.age>=.62&&a.age<a.land||a?.move==='hunt'&&a.age>=.55&&a.age<4.3
}
function liveLamp(a){return a?.move==='trio'&&a.broken==null&&a.age>=1.2&&a.age<4.37}
// 瞄向星灯时，允许来自下方的射线从真身穿到灯，但不能透过墙壁或前排守卫。
function zone(b,shot){
 if(hidden(b))return ''
 const a=b.cast,split=a?.move==='trio'&&a.broken==null
 const body=gap(shot,b)<=shot.r+(split?b.r*a.scale/.229:b.r)
 if(liveLamp(a)){
   const dx=a.lamp.x-shot.x,dy=a.lamp.y-shot.y
   if(Math.hypot(dx,dy)<=18+shot.r)return 'lamp'
   if(body){
     const u=Math.cos(shot.a),v=Math.sin(shot.a),ahead=u*dx+v*dy
     if(ahead>0&&ahead<=shot.len-shot.distance+18&&Math.abs(u*dy-v*dx)<=18+shot.r)return 'lamp'
   }
   if(!body&&a.fish.some((f,i)=>i!==a.real&&gap(shot,f)<=shot.r+b.r*a.scale/.229))dialogue.decoy(b)
 }
 return body?'body':''
}
function hit(b,n,sound,shot,part){
 dialogue.hit(b,shot)
 const a=b.cast
 if(liveLamp(a)&&part==='lamp'){
   a.hits=shot.k===5&&shot.charge>=chargeTime?3:a.hits+1
   if(a.hits===3){
     a.broken=a.age;a.span=a.age+1.6;b.exposed=1.6
     b.skill='星灯熄灭 · 趁眩晕反击';sound('lureBreak')
   }else{
     b.skill='三灯围猎 · 星灯还差 '+(3-a.hits)+' 击';sound('lurePing')
   }
 }
 return b.exposed>0?Math.ceil(1.45*n):n
}
function rocks(b){return [-1,1].map(d=>({x:b.cx+d*87,y:b.cy-30}))}
function cover(b,p){
 const x=p.x-b.x,y=p.y-b.y,d=Math.max(1,Math.hypot(x,y))
 return rocks(b).some(r=>{
   const u=r.x-b.x,v=r.y-b.y,l=(u*x+v*y)/d
   return l>0&&l<=d+9&&Math.abs(u*y-v*x)/d<30
 })
}
// 前后帧间扫过的路径也参与碰撞，绳子、拖尾和碎石不判伤。
function sweep(a,p,x,y,b,pass,hurt){
 if(a.struck===pass)return
 const dx=b.x-x,dy=b.y-y
 const u=clamp(((p.x-x)*dx+(p.y-y)*dy)/Math.max(1e-6,dx*dx+dy*dy),0,1)
 if(Math.hypot(x+dx*u-p.x,y+dy*u-p.y)<=43){
   a.struck=pass;hurt(b.phase===1?10:12)
 }
}
function stagger(b,a,sound,key){
 b.exposed=a.span-a.age;b.skill='线盘卡住 · 集火腹扣';sound(key);sound('cableSnap')
}
function sweepNet(a,net,delay,p,old,hurt,sound){
 const t=a.age-delay,prevTime=old-delay
 if(prevTime<a.launch&&t>=a.launch)sound('reelWind')
 if(t<a.launch||prevTime>=a.end)return
 const prev=net.netY
 net.netY=a.fromY+(a.toY-a.fromY)*clamp((t-a.launch)/(a.end-a.launch),0,1)
 if(!net.struck&&Math.abs(p.x-net.gapX)>a.gapR&&
    p.y>=Math.min(prev,net.netY)-11&&p.y<=Math.max(prev,net.netY)+11){
   net.struck=true;hurt(a.second?13:10)
 }
 if(t>=a.end)sound('anchorSet')
}
function reel(b,a,p,old,hurt,sound){
 const t=a.age,x=b.x,y=b.y,cross=at=>old<at&&t>=at
 if(cross(a.move==='rush'?.33:a.move==='slam'?.24:.30))sound('anchorSet')
 if(a.move==='rush'){
   const crash=reelRules.crash,delay=a.rebound?crash:0,leg=a.rebound||a
   if(delay&&cross(delay+.33))sound('anchorSet')
   if(cross(delay+.33)||cross(delay+.87))sound('reelWind')
   if(cross(delay+1.32))sound('reelRush')
   if(t>=delay+1.32&&old<delay+crash){
     glide(b,leg.from,leg.to,ease((t-delay-1.32)/.41));sweep(a,p,x,y,b,delay?2:1,hurt)
   }
   if(cross(delay+crash)){
     if(b.phase===2&&!a.rebound){
       // 第一次借壁反弹，重新架锚时把第二条冲撞路线完整亮出来。
       a.rebound=aimRush(b,p);sound('gateLock');sound('anchorFire')
     }else stagger(b,a,sound,'gateLock')
   }
 }else if(a.move==='slam'){
   if(old<a.lock)a.target=spot(b,p)
   if(cross(.56))sound('chainDrop')
   if(cross(a.lock))b.skill='落点已锁定 · 游出红圈'
   if(t>=1.14&&old<1.9)glide(b,a.from,a.target,ease((t-1.14)/.76))
   if(cross(1.9))sound('reelRush')
   if(cross(a.land)){
     if(gap(p,a.target)<=75)hurt(13)
     stagger(b,a,sound,'reelSlam')
   }
   if(b.phase===2&&cross(a.land+reelRules.shockDelay)){
     const r=gap(p,a.target)
     if(r>=reelRules.inner&&r<=reelRules.outer)hurt(12)
     sound('reelSlam')
   }
 }else if(a.move==='snare'){
   if(old<a.lock){
     const centers=loopCenters(b,p,b.phase===2)
     a.center=centers[0];a.other=centers[1]
   }
   if(cross(a.lock))sound('reelWind')
   if(cross(a.tight)){
     // 双套相交处只结算一次，收绳没有碰撞、卡盘或易伤。
     if(gap(p,a.center)<=a.radius||a.other&&gap(p,a.other)<=a.radius)hurt(a.other?13:11)
     sound('reelRush')
   }
 }else if(a.move==='haul'){
   sweepNet(a,a,0,p,old,hurt,sound)
   if(a.second)sweepNet(a,a.second,reelRules.netDelay,p,old,hurt,sound)
 }else{
   const arc=ease((t-.85)/.9)-ease((t-2.7)/.78),theta=a.start+(a.end-a.start)*arc
   glide(b,a.from,{x:a.pivot.x+Math.cos(theta)*a.radius,y:a.pivot.y+Math.sin(theta)*a.radius},ease(t/.85))
   if(cross(.85)||cross(2.7))sound('reelSwing')
   if(t>=.85&&old<1.75)sweep(a,p,x,y,b,1,hurt)
   if(cross(1.75))b.skill='别急着回头 · 还有一次回摆'
   if(t>=2.7&&old<3.48)sweep(a,p,x,y,b,2,hurt)
   if(cross(3.48))stagger(b,a,sound,'reelSlam')
 }
}
// 三个落点按合拢前的站位锁定。两侧向同一边包抄，另一侧留出口。
function encircle(b,p){
 // 上方给灯芯和三格命中提示留位置。贴边时把侧翼翻到场地内。
 const x=clamp(p.x,b.cx-65,b.cx+65),y=clamp(p.y,b.cy-102,b.cy+117)
 const dy=y<b.cy-52||y>=b.cy&&y<b.cy+88?48:-48
 return [{x:x-74,y:y+dy},{x,y},{x:x+74,y:y+dy}]
}
function trio(b,a,p,old,hurt,sound){
 const t=a.age
 if(a.broken!=null){
   const u=ease((t-a.broken)/.65)
   a.scale=.146+.05*ease((a.broken-1.95)/2.42)
   a.scale+=(.229-a.scale)*u
   return
 }
 for(const when of [.48,.76,1.04])if(old<when&&t>=when)sound('lurePing')
 const split=ease((t-.38)/1.28),close=ease((t-1.95)/2.42)
 if(t>=1.95&&!a.targets)a.targets=encircle(b,p)
 a.scale=.229-.083*split+.05*close+.033*ease((t-4.37)/.65)
 a.fish.forEach((f,j)=>{
   glide(f,a.from,{x:b.cx+(j-1)*114,y:b.cy-(j===1?112:45)},split)
   if(a.targets)glide(f,f,a.targets[j],close)
 })
 const real=a.fish[a.real]
 b.x=real.x;b.y=real.y;a.lamp.x=b.x;a.lamp.y=b.y-283*a.scale
 if(old<4.37&&t>=4.37){
   if(a.targets.some(m=>gap(p,m)<=53))hurt(14)
   b.skill='围猎结束 · 追击真身';sound('echoBite')
 }
}
// 岩柱背面的回喷只有图示水柱覆盖到的位置才会伤人，端点按圆头计算。
function inJet({from,to},p,r){
 const dx=to.x-from.x,dy=to.y-from.y
 const u=clamp(((p.x-from.x)*dx+(p.y-from.y)*dy)/(dx*dx+dy*dy),0,1)
 return Math.hypot(p.x-from.x-dx*u,p.y-from.y-dy*u)<=r
}
// 向内、向外两种声波共享同一判定。每道声波只结算一次，穿过第一道仍需留意第二道。
function wave(b,w,p,old,t,hurt,sound){
 if(t<w.launch||old>=w.end)return
 if(old<w.launch)sound('gillVent')
 const prev=w.radius,d=gap(b,p),u=clamp((t-w.launch)/(w.end-w.launch),0,1)
 w.radius=w.reverse?440-414*u:26+414*u
 if(!w.struck&&d>=Math.min(prev,w.radius)-10&&d<=Math.max(prev,w.radius)+10&&
    Math.cos(Math.atan2(p.y-b.y,p.x-b.x)-w.angle)<Math.cos(w.arc)){
   w.struck=true;hurt(8+2*b.phase)
 }
}
function checkShelter(a,p){
 a.inside=a.safe.findIndex(q=>gap(q,p)<=a.safeR)
 a.cover=a.inside>=0
}
function echo(b,a,p,old,hurt,sound){
 const t=a.age,cross=at=>old<at&&t>=at
 if(a.move==='breath'){
   // 从潜猎落点平滑回到双柱中轴再吸水，避免卡在掩体上。旧快照首次吞潮没有 from。
   if(a.from&&old<.62)glide(b,a.from,{x:b.cx,y:b.cy+96},ease(t/.62))
   b.cover=t<2.45&&cover(b,p)
   if(cross(.86))sound('whirlpool')
   if(t>=.86&&t<2.45&&!b.cover&&!p.dash){
     const d=Math.max(1,gap(p,b)),v=Math.min(d,92*(t-Math.max(.86,old)))
     p.x+=(b.x-p.x)/d*v;p.y+=(b.y-p.y)/d*v
     if(!a.bitten&&gap(b,p)<41){hurt(11);a.bitten=true}
   }
   if(cross(2.45)){
     if(a.backwash){
       b.skill='逆潮回喷 · 快离开岩柱背后';sound('echoCharge')
     }else{
       b.exposed=a.span-t;b.skill='双鳃泄压 · 抓住机会反击';sound('gillVent')
     }
   }
   const jet=a.backwash
   if(jet&&cross(jet.at)){
     if(jet.lanes.some(l=>inJet(l,p,jet.half)))hurt(12)
     b.exposed=a.span-t;b.skill='回喷结束 · 抓住机会反击';sound('gillVent')
   }
 }else if(a.move==='sonar'){
   wave(b,a,p,old,t,hurt,sound)
   if(a.reply){
     if(cross(a.reply.show)){
       b.skill=a.reply.reverse?'反响收拢 · 留意井壁缺口':'双重音浪 · 第二道要换边'
       sound('echoMark')
     }
     wave(b,a.reply,p,old,t,hurt,sound)
   }
   if(cross((a.reply||a).end)){
     b.exposed=a.span-t;b.skill='音浪消散 · 趁机反击';sound('echoMark')
   }
 }else if(a.move==='snap'){
   // 亮灯瞬间确定一次落点；下一盏才重新取位，前一口不会在最后一帧拐弯。
   const count=b.phase+1,show=.16+1.25*a.spots.length
   if(a.spots.length<count&&cross(show)){
     const y=clamp(p.y,b.cy-158,b.cy+158)
     if(a.fork&&a.spots.length===count-1){
       const x=clamp(p.x,b.cx-126,b.cx+126)
       for(const side of [-1,1])a.spots.push({x:x+side*39,y,show,at:show+1.30})
       b.skill='双灯夹咬 · 往上或往下游'
     }else a.spots.push({x:clamp(p.x,b.cx-146,b.cx+146),y,show,at:show+1.03})
     sound('lurePing')
   }
   // 本次亮灯的所有落点同时合咬，即使两口重叠，也只结算一次。
   const latest=a.spots[a.spots.length-1]
   if(latest&&cross(latest.at)){
     if(a.spots.some(q=>q.at===latest.at&&gap(p,q)<=a.biteR))hurt(10+b.phase)
     sound('echoBite')
     if(a.spots.length>=count){b.exposed=a.span-t;b.skill='诱灯熄灭 · 趁机反击'}
   }
 }else if(a.move==='hush'){
   const drift=a.drift,end=drift?drift.end:a.hit
   if(drift&&t>=drift.begin&&old<end){
     // 移动速度 59.375，低于未改装时的游速。两段都能跟住原气泡，不必穿越中央。
     const u=clamp((t-drift.begin)/(end-drift.begin),0,1)
     a.safe.forEach((q,i)=>glide(q,drift.origin[i],drift.dest[i],u))
   }
   if(old<end){
     checkShelter(a,p)
     b.skill=drift&&t>=a.hit?'气泡漂移 · 跟着气泡游':a.cover?'躲进气泡 · 声爆已隔绝':'静音气泡 · 游进任一气泡'
   }
   if(cross(.6)||cross(1.6))sound('echoMark')
   if(cross(a.hit)||drift&&drift.pulses.some(cross)){
     if(!a.cover)hurt(drift?10:b.phase===1?11:14)
     sound('gillVent')
     if(cross(end)){b.exposed=a.span-t;b.skill='气泡散开 · 趁机反击'}
   }
 }else if(a.move==='hunt'){
   if(old<3.3){
     glide(b,a.from,{x:b.cx+a.side*101,y:b.cy-49},ease(t/3.3))
     if(t>=3.3){
       a.launch=pos(b)
       a.target=a.mark?spot(b,a.mark):{x:b.cx+(p.x>b.cx?-102:102),y:b.cy+84}
       b.skill=a.mark?'锁定最后一声 · 游出牙印':'扑向快门回声 · 远离牙印'
       sound('echoCharge')
     }
   }
   if(cross(4.3))sound('echoLunge')
   if(t>=4.3&&old<4.75)glide(b,a.launch,a.target,ease((t-4.3)/.45))
   if(cross(4.75)){
     if(gap(p,a.target)<=60)hurt(13)
     sound('echoBite')
     if(a.echo===null){
       // 真身扑向最后的枪声。紧接着只记录一次当前脚下的水声，玩家仍有 1.3 秒离开。
       a.echo={...pos(p),show:4.75,at:6.05,r:58}
       b.skill='回声追咬 · 再游出牙印';sound('echoMark')
     }else{b.exposed=a.span-t;b.skill='万响现身 · 反击'}
   }
   if(a.echo&&cross(a.echo.at)){
     if(gap(p,a.echo)<=a.echo.r)hurt(12)
     b.exposed=a.span-t;b.skill='回声消失 · 反击';sound('echoBite')
   }
 }else trio(b,a,p,old,hurt,sound)
}
function step(b,s,dt,{hurt,sound,random=Math.random}){
 const p=s.p,a=b.cast
 if(!a){
   if((b.cooldown-=dt)<=0)start(b,p,sound,random)
   dialogue.step(b,s,null,dt)
   return
 }
 const old=a.age
 // 无敌或护盾免伤不等于站在判定外。落空对白看接触，命中对白看实际受伤。
 let contact=false,landed=false
 function strike(n){
   contact=true
   const hit=hurt(n)
   if(hit)landed=true
   return hit
 }
 a.age+=dt
 if(b.big)echo(b,a,p,old,strike,sound)
 else reel(b,a,p,old,strike,sound)
 dialogue.step(b,s,a,dt,{contact,landed,delay:reelRules.netDelay})
 if(b.exposed>0)b.exposed=Math.max(0,a.span-a.age)
 if(a.age>=a.span){
   b.cast=null;b.cover=false;b.skill='';b.cooldown=b.big?.85:.6
   const side=p.x>b.cx?1:-1
   s.items.push({kind:'bubble',x:b.cx+side*121,y:b.cy+28,age:0,amount:5})
 }
}
module.exports={reelRules,enemy,impact,clam,closedClam,repel,bosses,pools,cue,reset,step,hit,rocks,onShot,zone,hidden}
