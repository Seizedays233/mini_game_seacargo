'use strict'
const {ranks,counts,perks,discRank,discRange,gated}=require('./rogue-catalog')
const linked=require('./rogue-links')
const {weapons:wp}=require('./studio-stats')
// 只有玩家子弹进入这里。每次扣弹只创建一个共享签收记录，主弹、穿透和副弹共用。
const {recycleHits,topUp}=require('./arsenal')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const gold='#ffd263',fire='#ff8455',ice='#7afff4'
function create(s,{damage,hitBoss,effect,sound,visible,bulletWall,canFight,hidden}){
 // 60 Hz 模拟中，每次清零冷却会把 4.03 帧和 4.46 帧都算作 5 帧。
 // 基础射速也可能跨半帧，例如每秒 8 发应交替等待 7/8 帧。只补偿上次多等的不足一帧。
 function pace(k){
   const run=s.rogue||s
   const next=run.nextShot||(run.nextShot=[])
   const late=s.clock-next[k]
   if(late>0&&late<1/60+1e-8)s.cd[k]=Math.max(0,s.cd[k]-late)
   next[k]=s.clock+s.cd[k]
 }
 function add(b,a,scale,changes={}){
   s.shots.push({...b,hit:[],a,scale:b.scale*scale,extra:true,...changes})
 }
 const pairs=linked.create(s,{canReach,validHit,targets,nearest,effect,sound,canFight})
 function launch(b,k){
   const run=s.rogue,id=b.k
   if(!run||s.challenge){s.shots.push(b);return}
   const gun=run.guns[id],mods=ranks(gun?.evos)
   const [fan,burst,tech]=mods
   const levels=counts(gun),first=s.ammo[k]===s.capacity[k]-1,last=s.ammo[k]===0
   // 子弹已在发射前扣除。一次扣弹只消耗一次换枪/冲刺增益，副弹继承，连点空槽不触发。
   const switched=run.lastFired!=null&&run.lastFired!==id
   const boosted=!!run.dashReady
   const bonus=i=>perks[i][2]*levels[i]
   const situational=(first?bonus(4):0)+(s.ammo[k]<Math.floor(s.capacity[k]/3)?bonus(5):0)+
     (switched?bonus(6):0)+(boosted?bonus(7):0)
   run.lastFired=id;run.dashReady=false
   b.mods=mods;b.scale=1+(bonus(0)+situational)/100
   b.edgeRound=first||last;b.serial=s.fired
   if(situational){
     b.tint=gold
     effect('strike',b.x,b.y,gold,.13,12,{a:b.a,crit:true})
   }
   if(!id)b.receipt={recovered:false,chains:0}
   s.shots.push(b)
   const index=s.shotCounts[k],sign=index%2===0?1:-1
   if(id===5&&tech)b.charge=Math.max(b.charge,tech*.2*wp[5].chargeTime)
   if(id===6)b.outbound=b.len=discRange(discRank(gun))
   if(!fan&&!burst&&!tech)return pairs.launch(b,index,gun,run)
   b.tint=burst?'#ff9674':tech?ice:gold
   b.pierce=0
   switch(id){
    case 0:
     b.pierce=tech*2;b.len*=1+.2*tech;b.banks=tech===3?1:0
     for(let i=1;i<=fan;i++)for(const dir of [-1,1])add(b,b.a+dir*i*.145,fan===3?.55:.45,{r:3,banks:0})
     break
    case 1:
     if(tech){
       const consecutive=run.rifleAt!=null&&s.clock>=run.rifleAt&&s.clock-run.rifleAt<=.18
       run.rifleStreak=consecutive?Math.min(8,run.rifleStreak+1):1
       run.rifleAt=s.clock
       s.cd[k]/=1+run.rifleStreak/8*(.05+.25*tech)
       if(run.rifleStreak>=8){
         b.pierce=[0,0,1,3][tech];b.hot=true;b.tint=gold
       }
     }
     if(burst&&index%(5-burst)===0)b.tracer=true
     if(fan){
       const angles=fan===1?[sign*.13]:fan===2?[-.13,.13]:[-.2,-.08,.08,.2]
       for(const angle of angles)add(b,b.a+angle,.5,{tracer:false,r:3})
     }
     break
    case 2:
     b.banks=tech
     break
    case 3:
     for(let i=1;i<=(fan===3?2:fan>0?1:0);i++)for(const dir of [-1,1])
       add(b,b.a+dir*i*.28,.52,{r:5,len:b.len*(fan===1?.7:.92),radius:fan===1?.66:.8})
     b.radius=1+[0,.3,.55,.8][tech]
     break
    case 4:
     b.pellets=wp[4].pellets+4*fan
     if(mods[gated]&&index%2===0){
       // 仍由 scatter 逐颗校验遮挡。两束侧弹和本枪弹幕相邻，角度随试验场参数一起变。
       const angle=Math.min(65,wp[4].spread*(wp[4].pellets-1))*Math.PI/180
       for(const sign of [-1,1])add(b,b.a+sign*angle,.55,{pellets:3,mods:[],tint:gold})
       effect('wave',b.x,b.y,gold,.14,21)
     }
     if(tech&&index%(4-tech)===0)
       add(b,b.a,.7,{delay:.115})
     break
    case 5:
     if(tech>=2&&b.charge>=wp[5].chargeTime)b.pierce=4
     if(b.charge>=wp[5].chargeTime*(fan===3?.25:.5)){
       for(let i=1;i<=fan;i++)for(const dir of [-1,1])
         add(b,b.a+dir*i*.145,.45,{r:4,pierce:0})
     }
     break
    case 6:
     b.homeAngle=b.a;b.trips=burst
     if(fan)for(const angle of (fan===1?[sign*.29]:fan===2?[-.29,.29]:[-.54,-.25,.25,.54]))
       add(b,b.a+angle,.5,{trips:0})
     break
   }
   // 齐射等专属副弹已复制完成，只给本次扣弹的主弹授权。
   pairs.launch(b,index,gun,run)
 }
 // 武器进阶不能靠朝墙射击、打合壳蚌、重复命中或爆炸连锁多次计数。
 function recycle(b){
   const run=s.rogue
   if(!run||!b.receipt||b.receipt.recovered)return
   b.receipt.recovered=true
   run.recovery=(run.recovery||0)+1
   if(run.recovery<recycleHits)return
   run.recovery=0
   let restored=false
   for(let k=1;k<s.guns.length;k++){
     if(topUp(s,k))restored=true
   }
   if(restored){
     effect('reclaimed',s.p.x,s.p.y,ice,.58,30)
     sound('pickup')
   }
 }
 function canReach(a,b){
   const steps=Math.ceil(distance(a,b)/5)
   for(let i=1;i<steps;i++)
     if(bulletWall({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps,r:1}))return false
   return true
 }
 function targets(){
   const group=s.enemies.filter(e=>e.hp>0&&visible(e))
   if(s.boss?.active&&s.boss.hp>0&&!hidden(s.boss))group.push(s.boss)
   return group
 }
 function nearest(from,reach,avoid){
   let best=null,fallback=null
   for(const e of targets()){
     const d=distance(from,e)
     if(d>reach||!canReach(from,e))continue
     if(avoid!=null&&avoid===(e===s.boss?'boss':e.id)){fallback=e;continue}
     best=e;reach=d
   }
   return best||fallback
 }
 function validHit(b,e,n,zone,primary=false){
   if(n<=0||e.hp<=0||!canFight())return false
   const before=e.hp
   if(e===s.boss)hitBoss(n,b,zone,primary)
   else damage(e,n,b)
   if(e.hp>=before)return false
   recycle(b)
   return true
 }
 function area(b,source,radius,power,chainLimit=0){
   if(!canFight())return
   effect('rogueBlast',source.x,source.y,b.k===5?ice:fire,.30,radius)
   const victims=targets()
   for(const e of victims){
     if(!canFight())break
     const dist=Math.max(0,distance(e,source)-e.r)
     if(dist>radius||e.hp<=0||!canReach(source,e))continue
     const shock={...b,x:e.x,y:e.y,a:Math.atan2(e.y-source.y,e.x-source.x)}
     const hit=validHit(shock,e,power*(1-.55*dist/radius),'body')
     if(hit&&e.hp<=0&&chainLimit&&b.receipt.chains<chainLimit){
       b.receipt.chains++
       area(b,e,radius,power*.8,chainLimit)
     }
   }
 }
 function arc(b,source,jumps,n,reach){
   const others=targets().filter(e=>e!==source)
   let linked=0
   for(let j=0;j<jumps&&others.length&&canFight();j++){
     others.sort((a,c)=>distance(a,source)-distance(c,source))
     const idx=others.findIndex(t=>distance(source,t)<=reach&&canReach(source,t))
     if(idx<0)break
     const [e]=others.splice(idx,1)
     const a=Math.atan2(e.y-source.y,e.x-source.x)
     effect('rogueArc',source.x,source.y,ice,.24,distance(e,source),{a})
     validHit({...b,x:e.x,y:e.y,a},e,n,'body')
     source=e;n*=.84;linked++
   }
   return linked
 }
 // 所有联动只由有效直击触发。多段回旋和霰弹的一次扣弹对同一目标只计一次。
 function postmark(b,e,force,zone){
   const [,,,stamp,relay,edge]=b.mods
   if(!stamp&&!relay&&!edge&&!e.parcel)return
   const serial=b.serial
   if(e.deliveryId===serial)return
   e.deliveryId=serial
   if(e.parcel&&e.parcel.id!==b.k){
     const mark=e.parcel;e.parcel=null
     area(b,e,44+mark.rank*14,mark.power)
   }
   if(!canFight())return
   if(stamp){
     const log=e.stampsByGun||(e.stampsByGun={})
     const n=log[b.k]=(log[b.k]||0)+1
     if(n>=(stamp===3?2:3)){
       log[b.k]=0;area(b,e,38+stamp*12,force*[0,.9,1.35,1.6][stamp])
     }else effect('wave',e.x,e.y,gold,.16,8+5*n)
   }
   if(relay&&e.hp>0){
     e.parcel={id:b.k,rank:relay,power:force*[0,1,1.6,2.2][relay]}
     effect('wave',e.x,e.y,ice,.3,25)
   }
   if(edge&&b.edgeRound&&canFight()){
     const power=force*[0,.4,.65,.9][edge]
     if(!arc(b,e,1+edge,power,155)&&e.hp>0){
       effect('rogueArc',b.x,b.y-22,ice,.22,30,{a:Math.PI/2})
       validHit(b,e,power,zone)
     }
   }
 }
 // 原始枪、枪口侧发、贯通、回程单独处理；范围伤害不会再递归触发子弹特性。
 function direct(b,e,n,zone,nearPellets=0){
   if(!b.mods)return e===s.boss?hitBoss(n,b,zone):damage(e,n,b)
   const [fan,burst,tech]=b.mods
   const force=n*b.scale
   const boost=b.k===0&&tech>=2?1+Math.min(4,b.hit.length-1)*.25:1
   if(!validHit(b,e,force*(boost+(b.bloom?2:0)),zone,!b.extra)||!canFight()||b.extra)return
   pairs.direct(b,e,force)
   postmark(b,e,force,zone)
   if(!canFight())return
   if(b.k===0&&burst){
     const r=18+18*burst,limit=[0,0,1,3][burst]
     area(b,e,r,force*(.2+.25*burst),limit)
     if(b.mods[gated]&&canFight()){
       for(let i=0;i<6;i++)add(b,b.a+i*Math.PI/3,.4,{x:e.x,y:e.y,r:2,len:105,
         hit:[e===s.boss?'boss':e.id],distance:0,banks:0,pierce:0,mods:[],tint:gold})
     }
   }
   if(b.k===1&&b.mods[gated]&&b.hot&&b.pierce>0&&!b.popped){
     b.popped=true
     area(b,e,50,force*.8)
   }
   if(b.k===1&&b.tracer)area(b,e,30+burst*9,force*(.55+.2*burst))
   if(b.k===2){
     if(fan&&!b.split){
       b.split=true
       for(let i=1;i<=fan;i++)for(const dir of [-1,1])
         add(b,b.a+dir*i*.24,.36,{hit:[e===s.boss?'boss':e.id],r:3,distance:0,len:175,banks:0,pierce:fan===3?1:0})
     }
     if(burst)arc(b,e,burst,force*(burst===3?.5:.35),130)
   }
   if(b.k===4&&burst&&nearPellets>=3)
     area(b,e,32+burst*13,force*(.16+.05*burst))
   if(b.k===5){
     if(b.mods[gated]&&b.charge>=wp[5].chargeTime&&!b.refunded){
       b.refunded=true
       s.charge=Math.max(s.charge,wp[5].chargeTime*.65)
       effect('rogueArc',b.x,b.y,ice,.21,distance(b,s.p),{a:Math.atan2(s.p.y-b.y,s.p.x-b.x)})
       effect('wave',s.p.x,s.p.y,ice,.24,24)
     }
     if(burst)arc(b,e,2*burst-1,force*.58,burst===3?175:126)
     if(tech===3&&b.charge>=wp[5].chargeTime)area(b,e,65,force*.35)
   }
 }
 function bounce(b,x,y){
   if(!b.banks||b.distance>=b.len)return false
   const horizontal=bulletWall({x:b.x,y,r:b.r})
   const vertical=bulletWall({x,y:b.y,r:b.r})
   b.a=horizontal===vertical?b.a+Math.PI:horizontal?Math.PI-b.a:-b.a
   b.x=x;b.y=y;b.hit=[];b.banks--
   if(b.k===2&&b.mods[gated]){
     const e=nearest(b,b.len-b.distance)
     if(e){
       b.a=Math.atan2(e.y-y,e.x-x)
       b.tint=gold
       effect('wave',x,y,gold,.18,16)
     }
   }
   if(b.k===2&&b.mods[2]>1)b.scale*=b.mods[2]===2?1.1:1.15
   effect('strike',x,y,ice,.2,15,{a:b.a,crit:true})
   return true
 }
 function carry(b){
   const tech=b.mods?.[2]
   if(!tech)return
   for(const item of s.items){
     if(item.gone||item.hidden||item.kind!=='bubble'&&!(tech>=2&&item.dropped&&item.kind==='gun'))continue
     const d=distance(item,b)
     if(d>tech*17+15||!canReach(b,item))continue
     // 不提前将掉落物标记为已拾取。若途中撞墙，补给留在最后能到达的位置。
     item.x=b.x;item.y=b.y
     b.carrying=true
   }
 }
 function caught(b){
   if(b.carrying&&b.mods[2]===3)area(b,s.p,72,wp[6].back*b.scale)
   if(!b.extra&&b.mods?.[gated]&&canFight()){
     const p=s.p,target=nearest(p,150)
     if(target){
       add(b,Math.atan2(target.y-p.y,target.x-p.x),.55,{x:p.x,y:p.y,r:5,back:false,
         distance:0,len:150,trips:0,carrying:false,mods:[],tint:ice})
       effect('wave',p.x,p.y,ice,.21,22)
     }
   }
   if(!b.trips||!canFight()){b.done=true;return}
   const p=s.p,e=b.mods[1]>=2&&nearest(p,330)
   b.a=e?Math.atan2(e.y-p.y,e.x-p.x):b.homeAngle
   if(b.volts)b.discharged=false
   Object.assign(b,{x:p.x,y:p.y,back:false,hit:[],distance:0,len:b.outbound||wp[6].range,trips:b.trips-1,carrying:false})
   effect('wave',p.x,p.y,gold,.23,26)
 }
 function echoes(b){
   if(!b.mods||b.extra||b.echo)return
   const count=b.mods[1]
   if(!count)return
   for(let j=1;j<=count;j++)
     add(b,b.a,.48,{echo:true,delay:.24*j,radius:b.radius*(count===3?1.12:.87),done:false,zone:'body'})
   if(b.mods[gated]){
     // 主弹命中时优先把追震引到另一名敌人；单挑时仍会追击同一目标。
     const e=nearest(b,160,b.hit[0])
     if(e){
       add(b,b.a,.6,{x:e.x,y:e.y,echo:true,delay:.38,radius:.85,done:false,zone:'body',mods:[]})
       effect('wave',e.x,e.y,ice,.36,26)
     }
   }
 }
 return {launch,pace,direct,bounce,carry,caught,echoes,canReach,pairs}
}
// 短时特效使用战斗帧的寿命，选卡和暂停时冻结。无随机数，不遮盖敌弹。
function trail(c,b){
 if(linked.trail(c,b))return true
 if(!b.tint)return
 const r=b.extra?1.65:b.tracer||b.hot?4:3
 c.save();c.translate(b.x,b.y);c.rotate(b.a)
 const len=b.k===2?43:b.k===6?24:20
 c.lineCap='round'
 c.lineWidth=r*2.8;c.strokeStyle=b.tint;c.globalAlpha=.32
 c.beginPath();c.moveTo(-len,0);c.lineTo(1,0);c.stroke()
 c.globalAlpha=.88;c.lineWidth=1.3
 for(const sign of [-1,1]){
   c.beginPath();c.moveTo(-len*1.25,sign*r*1.5)
   c.quadraticCurveTo(-len*.38,sign*r*.65,-4,sign*r*1.7);c.stroke()
 }
 if(b.k===6&&b.carrying){
   c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.strokeStyle=ice;c.stroke()
 }
 c.restore()
}
function drawEffect(c,f,q){
 if(linked.draw(c,f,q))return true
 if(f.type!=='rogueArc'&&f.type!=='rogueBlast'&&f.type!=='reclaimed')return false
 const tau=Math.PI*2,t=1-(1-q)**3
 c.save();c.translate(f.x,f.y);c.lineCap='round';c.lineJoin='round'
 function circle(r,color,width,a=0,b=tau){
   c.beginPath();c.arc(0,0,Math.max(.01,r),a,b)
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 if(f.type==='rogueArc'){
   c.rotate(f.a)
   const n=Math.max(3,Math.ceil(f.size/12))
   c.beginPath();c.moveTo(0,0)
   for(let i=1;i<n;i++)c.lineTo(i*f.size/n,Math.sin(i*8+Math.floor(q*4))*6)
   c.lineTo(f.size,0)
   for(const [color,width] of [['rgba(65,157,255,.52)',7],[ice,3],['#fff',1.25]]){
     c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
 }else if(f.type==='reclaimed'){
   circle(17+14*t,ice,2.2)
   for(let i=0;i<3;i++){
     c.rotate(tau/3)
     c.save();c.translate(0,-28-14*t)
     c.fillStyle='#063958';c.fillRect(-5,-5,10,10)
     c.fillStyle=ice;c.fillRect(-1.5,-5,3,10);c.fillRect(-5,-1.5,10,3)
     c.restore()
   }
 }else{
   const radius=f.size*(.25+.75*t)
   const glow=c.createRadialGradient(0,0,0,0,0,radius)
   glow.addColorStop(0,'rgba(255,255,215,.65)');glow.addColorStop(1,f.color+'00')
   c.fillStyle=glow;c.beginPath();c.arc(0,0,radius,0,tau);c.fill()
   circle(radius*.74,f.color,4*(1-q)+1);circle(radius*.67,'#ffface',1.7)
   c.rotate(f.x*.09)
   for(let i=0;i<8;i++){
     c.rotate(tau/8)
     circle(radius,f.color,2,.08,.39)
     c.beginPath();c.moveTo(radius*.6,0);c.lineTo(radius*(i%2?.88:1.06),0)
     c.strokeStyle='#fff7c7';c.lineWidth=2;c.stroke()
   }
 }
 c.restore()
 return true
}
module.exports={create,trail,drawEffect}
