'use strict'
// 每个阶段从可用招式中不重复地抽取。碰撞与特效读取同一个动作时钟。
const {bosses}=require('./tea-bosses')
const {sin,cos,PI,hypot,atan2}=Math,tau=2*PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a,b,k)=>a+(b-a)*k
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const service=require('./tea-service'),stove=require('./tea-stove'),fury=require('./tea-fury')
// 美术和碰撞按招式分组，实战和预览只取当阶段开放的招式。暂时停用的招式保留在原模块。
const groups=[service,stove,fury]
const sets=new Map()
for(const group of groups)for(const [id] of group.menu)sets.set(id,group)
const skills=['toad','kiln','blend','ink','skip','gaiwan']
const rounds=['toad','skip','gaiwan'].map((opener,i)=>({
 opener,
 menu:skills.slice(0,4+i).map(id=>{
   const group=sets.get(id),[,name,span]=group.menu.find(row=>row[0]===id)
   return [id,name,group.spans?.[id]?.[i]??span]
 })
}))
const moves={13:[['belt','托运快线',2.52],['seal','逐件盖戳',2.57],['carousel','行李转盘',2.8],['rack','寄存排柜',2.52]]}
function menu(b){return b.tea===17?rounds[b.phase-1]?.menu:moves[b.tea]}
// 盖婶起手时以玩家的实际站位锁定，不能把贴墙目标往内推，否则角落中得走过整片落点。
const aimBounds=b=>b.teaSet?[167,187]:[151,164]
// 和攻击判定共用出手时刻，避免护罩还亮着却已经开始扣血。
const release={belt:.75,seal:.82,carousel:.86,rack:.86,...service.release,...stove.release,...fury.release}
const rackSpan=.61
const sounds={belt:['teaBeltOn','teaBelt'],seal:['teaSealUp','teaStamp'],
 carousel:['teaSpindle','teaSpin'],rack:['teaUnlock','teaRack'],
 ...service.sounds,...stove.sounds,...fury.sounds}
function reset(b){
 // 原地复活时，中断的那一招重新放回本轮。转段则重新洗牌。
 if(b.cast&&b.roundPhase===b.phase&&(b.tea===17||b.dealtCasts<4)){
   const id=menu(b).findIndex(m=>m[0]===b.cast.move)
   if(id>=0&&!b.deck.includes(id))b.deck.push(id)
   b.lastMove=''
 }
 b.cast=null;b.skill=b.move='';b.prep=0;b.strike=0;b.guardFlash=0;b.shatter=0
 if(b.roundPhase!==b.phase){
   b.roundPhase=b.phase;b.dealtCasts=0;b.deck=[];b.banterAt=-10
   if(b.tea===17){b.teaSet=4;b.lastMove='';b.previewMove=''}
   b.banterDeck??=[]
 }
}
// 出手前、转段及招式间隙为完整护盾。每次出手释放本段 1/5 的可扣血量，
// 未打完的额度延续到下次开盾。护盾仍然只有四片，新增招式不会拉长强制限伤时间。
const cuts={13:[1,.5,0],17:[1,.65,.30,0]}
// 冰块碰到的那一帧，壶熄火，护盾提前打开。判伤和开盾动画共用这个时刻。
const opensAt=b=>fury.cooledAt(b)??release[b.cast.move]
function exposed(s){
 const b=s.boss
 return !!(s.rogue&&b?.tea&&b.state==='fight'&&b.dealtCasts>=4)
}
function room(b){
 if(!b.tea||b.dealtCasts>=4)return Infinity
 if(b.state!=='fight'||!b.cast||b.cast.age<opensAt(b))return 0
 const levels=cuts[b.tea]
 const floor=Math.round(b.max*levels[b.phase]),ceiling=Math.round(b.max*levels[b.phase-1])
 return Math.max(0,b.hp-floor-Math.ceil((ceiling-floor)*(4-b.dealtCasts)/5))
}
function hit(b,n,shot){
 if(b.tea===13)n=Math.round(n*1.3)
 const allowed=room(b)
 if(n>allowed){
   b.guardFlash=.16
   b.guardAngle=Number.isFinite(shot?.x)&&Number.isFinite(shot?.y)?atan2(shot.y-b.y,shot.x-b.x):-PI*.5
 }
 return Math.min(n,allowed)
}
function take(b,s,random){
 const pool=menu(b)
 if(!b.deck.length)b.deck=pool.map((_,i)=>i)
 const choices=b.deck.filter(id=>pool[id][0]!==b.lastMove)
 // 第二、三阶段优先展示新招。上一轮最后一招不与下一轮首招重复。
 const wanted=b.tea===17&&(s.previewPhase&&b.previewMove||rounds[b.phase-1].opener)
 const first=pool.findIndex(([id])=>id===wanted)
 const opener=!b.dealtCasts&&choices.includes(first)
 const pick=opener?first:choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]
 b.deck.splice(b.deck.indexOf(pick),1)
 const [move,name,span]=pool[pick],p=s.p
 b.lastMove=b.move=move;b.skill=name
 const [w,h]=aimBounds(b),x=clamp(p.x,b.cx-w,b.cx+w),y=clamp(p.y,b.cy-h,b.cy+h)
 const side=x>b.cx?1:-1
 b.cast={move,span,age:0,x,y,side,angle:atan2(y-b.y,x-b.x),marks:[]}
 b.strike=1
 if(b.dealtCasts%3===1){
   const lines=bosses[b.tea].banter
   if(!b.banterDeck.length)b.banterDeck=lines.map((_,i)=>i)
   b.banterId=b.banterDeck.splice(Math.min(b.banterDeck.length-1,Math.floor(random()*b.banterDeck.length)),1)[0]
   b.banterAt=b.time
 }
}
function cue(b){
 const entry=bosses[b.tea],dying=b.state==='dying'
 const fixedAge=b.time-(b.phaseAt??b.rageAt??0)
 let age=dying?b.progress*b.span:fixedAge,span=dying?b.span:2.25
 let words=entry.lines[dying?'defeat':b.phase===1?'enter':b.phase===2?'phase2':'rage']
 if(!dying&&age>=span){
   words=entry.banter[b.banterId];age=b.time-b.banterAt;span=1.92
   if(!words||age<0||age>=span)return null
 }
 const warm=b.big&&b.phase<3
 return {words,age,span,edge:dying?'#58e7bd':warm?'#efab43':'#8dd9ff',paper:dying?'#ceffef':warm?'#ffe2b0':'#c2eaff',accent:dying?'#13525d':warm?'#833421':'#23356a'}
}
// 扣中才追加金蟾重砸。冲刺冷却 3 秒，刚用过冲刺也能赶在金蟾前破盏。
const cups=new WeakMap()
const holdTime=3.25,smashTell=2.65,smashFlight=smashTell*.45
function currentCup(b){return cups.get(b.cast)}
const castSpan=b=>currentCup(b)?.caught===false?2.68:b.cast.span
function trapped(b){
 const cup=b?.cast&&currentCup(b)
 return !!cup?.caught&&cup.broken==null
}
function breakCup(b,sound){
 if(!trapped(b))return
 currentCup(b).broken=b.cast.age
 sound('teaShatter')
}
// 一次扣弹只打一次内壁，按开火间隔折算。换枪、散射和联动不能在一帧内灌满裂纹。
function shootCup(b,angle,interval,sound,pierced=false){
 if(!trapped(b))return false
 const cup=currentCup(b),age=b.cast.age
 cup.shotAt=age;cup.angle=angle;cup.pierced=pierced
 if(pierced){
   cup.holes??=[]
   if(cup.holes.length<5&&!cup.holes.some(a=>cos(a-angle)>.98))cup.holes.push(angle)
 }
 // 目标是连射约 1.8 秒，按最接近的整发数计，慢枪也至少要三发。
 const shots=1+Math.max(2,Math.round(1.8/interval))
 cup.damage=Math.min(1,.34+(age-cup.at)/2,cup.damage+1/shots)
 if(cup.damage>=1-1e-6){cup.damage=1;breakCup(b,sound)}
 return true
}
function confine(b,p){
 if(!trapped(b))return
 const cup=currentCup(b)
 const x=p.x-cup.x,y=p.y-cup.y,d=hypot(x,y)
 if(d>10){p.x=cup.x+x*10/d;p.y=cup.y+y*10/d}
}
// 坐标为世界坐标。e.k∈[0,1) 是起手，hot 才进入真实伤害时段。
function field(b,send){
 const a=b.cast
 if(!a)return
 const {x,y,age:t,side:d,span}=a,{cx,cy,phase:h}=b
 const emit=(e,start,duration,tell=.82,tail=.20)=>{
   const v=t-start
   // 花印在采样当帧就要出现，避免先减再比较的舍入误差吞掉第一帧。
   if(t+tell<start||v>=duration+tail)return
   send({...e,k:clamp(1+v/tell),q:clamp(v/duration),hot:v>=0&&v<duration,fade:1-clamp((v-duration)/tail)})
 }
 switch(a.move){
 case 'belt':{
   // 左右交错的滑槽，第二阶段中途反转，危险区只有滑动的皮箱。
   for(let i=0;i<2*h+1;i++){
     const j=i-h,py=clamp(y,cy-163+h*72,cy+163-h*72)+72*j
     const dir=j%2?d:-d,start=release.belt+.105*(i%2),duration=1.42
     const u=clamp((t-start)/duration),q=h===1?u:u<.6?u/.6:1-(u-.6)*1.95
     emit({kind:'belt',x:cx+dir*mix(-194,194,q),y:py,dir:h===2&&u>.6?-dir:dir,r:19,id:i},start,duration,.73)
   }
   break
 }
 case 'seal':{
   // 一枚枚印章循足迹落下。第二段倒回头加盖一枚，最后一次不追踪。
   const cells=h===1?[0,1,2]:[0,1,2,1,0]
   const dir=y>=cy?-1:1
   for(let i=0;i<cells.length;i++){
     const j=cells[i],px=x-d*j*76,py=y+dir*(j%2)*55
     emit({kind:'seal',x:px,y:py,r:h===1?36:40,id:i},release.seal+i*(h===1?.48:.34),.23,.76)
   }
   break
 }
 case 'carousel':{
   // 一圈橙箱围着落锁点转，躲进轮心或游出去都安全。
   const px=clamp(x,cx-92,cx+92),py=clamp(y,cy-106,cy+106)
   const q=clamp((t-release.carousel)/1.72),n=h===1?4:5
   const radius=87-44*sin(PI*q)
   for(let i=0;i<n;i++){
     const angle=tau*i/n+d*(q*(h===1?2.85:4.2))
     emit({kind:'carousel',x:px+cos(angle)*radius,y:py+sin(angle)*radius,px,py,radius,r:16,id:i,angle,dir:d},release.carousel,1.72)
   }
   break
 }
 case 'rack':{
   // 两列推拉式寄存柜挤向中间，停在不同深度；两次压缩的中心逐渐错开。
   const n=h===1?1:2
   for(let i=0;i<n;i++){
     const py=clamp(y,cy-129,cy+129)+(i===0?0:y>=cy?-87:87)
     const gap=cx+(i===0?-d:d)*60,start=release.rack+i*.92
     const q=clamp((t-start)/rackSpan),reach=Math.min(ease(q*2),ease((1-q)*3))
     for(const dir of [-1,1]){
       const gx=gap+dir*(h===1?55:43),wall=cx+dir*180
       emit({kind:'rack',x:mix(wall,gx,reach),y:py,dir,wall,gx,gap,r:38,id:i},start,rackSpan)
     }
   }
   break
 }
 default:sets.get(a.move)?.field(b,emit)
 }
 if(a.move==='gaiwan'){
   const cup=currentCup(b)
   // 破盏后金蟾仍然砸原位置。先打碎再游开，或直接冲刺穿过这片区域。
   if(cup?.caught)emit({kind:'toad',smash:true,id:0,last:true,x:cup.x,y:cup.y,r:52,
     from:{x:b.x-69,y:b.y-12},at:cup.hitAt},cup.hitAt,.16,smashTell,.24)
 }
}
function touches(e,p,r){
 const group=sets.get(e.kind)
 if(group)return group.touches(e,p,r)
 if(e.kind==='rack')return Math.abs(p.y-e.y)<e.r+r&&Math.min(e.x,e.wall)-r<p.x&&p.x<Math.max(e.x,e.wall)+r
 return hypot(p.x-e.x,p.y-e.y)<r+e.r
}
// 先跟着柜沿走，柜子停下后靠惯性滑进这一排的缺口。收柜时不把人往回带。
function pushRack(b,p,e){
 const a=b.cast,u=a.shove
 if(!u||u.id!==e.id||u.dir!==e.dir)return
 if(p.dash||p.shield){a.shove=null;return}
 const k=clamp((a.age-u.at)/u.span)
 const distance=(u.from-e.gap)*e.dir
 // 补偿低帧率下首次碰撞时柜沿已经压进身体的那段距离，避免瞬移。
 const lead=clamp((u.from-u.edge)*e.dir+p.r+2,0,24)
 const travel=Math.max((u.edge-e.x)*e.dir+lead*ease(k*3),distance*ease(k))
 const x=u.from-e.dir*travel
 if((p.x-x)*e.dir>0){
   p.x=x
   // 首领也可能停在缺口里。沿身体外沿滑开，避免接触判定反复把人挤回柜内。
   const r=b.r+p.r+1,dx=p.x-b.x,dy=p.y-b.y
   if(dx*dx+dy*dy<r*r){
     const offset=Math.sqrt(r*r-dx*dx)*(dy>=0?1:-1)
     p.y=b.y+(Math.abs(b.y+offset-b.cy)<=b.halfY-p.r?offset:-offset)
   }
 }
 u.x=p.x;u.y=p.y
 if(k>=1)a.shove=null
}
function smashCup(b,s,e,strike,sound){
 const cup=currentCup(b)
 if(!cup.launched){cup.launched=true;sound(sounds.toad[0])}
 if(!e.hot||cup.landed)return
 // 重砸和碎盏同帧，先按真实落点结算伤害，不能等玩家脱困后再判。
 cup.landed=true;b.strike=1;sound(sounds.toad[1])
 if(touches(e,s.p,s.bulletRadius||9))strike(b,14,e)
 breakCup(b,sound)
}
function step(b,s,dt,{random,sound,strike}){
 if(b.guardFlash===.16&&room(b)===0&&b.time-(b.plateSoundAt??-1)>.22){
   b.plateSoundAt=b.time;sound('lurePing')
 }
 b.guardFlash=Math.max(0,b.guardFlash-dt)
 b.shatter=Math.max(0,b.shatter-dt)
 if(!b.cast){
   b.motion=(b.motion||0)+dt
   b.x+=clamp(b.cx+sin(b.motion*1.6)*(b.big?77:106)-b.x,-80*dt,80*dt)
   b.y+=clamp(b.cy+90+sin(b.motion*2.4)*27-b.y,-55*dt,55*dt)
   if((b.cooldown-=dt)>0)return
   b.cooldown=0
   take(b,s,random);sound(sounds[b.move][0])
 }
 const a=b.cast
 a.age+=dt
 if(b.tea===17)sets.get(a.move).advance?.(b,s.p,sound)
 let impact=false
 field(b,e=>{
   if(e.smash){smashCup(b,s,e,strike,sound);return}
   if(e.hot&&!fury.cooled(b)){
     const first=!a.marks.includes(e.id)
     if(first){a.marks.push(e.id);impact=true}
     if(e.kind==='gaiwan'){
       if(!first)return
       const caught=!!(touches(e,s.p,s.bulletRadius||9)&&strike(b,8,e)&&s.air>0)
       // 沿盏边被碰到也不瞬移邮差，碗停在实际拦住他的位置。
       const {x,y}=caught?s.p:e
       cups.set(a,{x,y,caught,at:a.age,hitAt:a.age+holdTime,damage:0})
     }else if((e.kind!=='ice'||first)&&touches(e,s.p,s.bulletRadius||9)){
       const rack=e.kind==='rack'
       const hit=strike(b,(b.big?8:7)+b.phase*2,rack?(e.dir>0?0:PI):e)
       if(rack&&hit&&s.air>0){
         const span=clamp((.5-e.q)*rackSpan+.065,.16,.34)
         const at=a.age-dt
         a.shove={id:e.id,dir:e.dir,from:s.p.x,edge:e.x,at,span:Math.min(span,a.span-at)}
       }
     }
   }
   if(e.kind==='rack')pushRack(b,s.p,e)
 })
 const cup=a.move==='gaiwan'&&currentCup(b)
 if(cup&&!cup.caught&&cup.broken==null&&a.age-cup.at>=.28){
   cup.broken=a.age;sound('teaShatter')
 }
 if(impact){
   b.strike=1
   // 同一帧落下的双面柜、双列茶沫只发一声。鸳鸯茶第二轮用反向滑音提示换格。
   const tones=sounds[a.move]
   sound(tones[2]&&a.marks.length>1?tones[2]:tones[1])
 }
 if(a.age>=castSpan(b)){
   if(b.dealtCasts<4){b.shatter=.32;sound('cableSnap')}
   b.cast=null;b.dealtCasts++;b.cooldown=.58-b.phase*.08;b.skill=b.move=''
 }
}
module.exports={reset,step,cue,hit,field,touches,moves,menu,aimBounds,room,exposed,opensAt,release,cuts,currentCup,confine,trapped,holdTime,smashFlight,castSpan,breakCup,shootCup,rounds,groups}
