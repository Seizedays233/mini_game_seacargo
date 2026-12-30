'use strict'
// 两章各五关，5种不同的操作习惯。用航路作熟路记忆，敌人只看近处可见目标。
// 不改位置、弹药、氧气、经验或敌人，只发游戏控制命令；固定 60 Hz 推进，含点选、暂停和反应时间。
// 可用 node tools/rogue-play50.cjs 输出.json，统计只用于同条件复测，不等同于玩家通关率。
const fs=require('node:fs'),assert=require('node:assert/strict')
const {Worker,workerData,parentPort}=require('node:worker_threads')
const create=require('../minigame/core'),{path,seeded}=require('./balance.cjs')
const {chapterOf,localIndex}=require('../minigame/chapters')
const {isChest}=require('../minigame/arsenal')
const styles=['铆钉主路','捷径速递','支线搜集','随拾随用','稳扎稳打']
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const round=x=>Math.round(100*x)/100
function stick(x,y,n){
 if(!x&&!y)return [0,0]
 const a=Math.round(Math.atan2(y,x)*n/(2*Math.PI))*2*Math.PI/n
 return [Math.cos(a),Math.sin(a)]
}
function play(s,j,seed,from,policy){
 const rng=seeded(413+seed),p=s.p,l=s.level,b=s.boss,r=s.rogue
 const route=s.atBossGate?[s.goal]:path(s,j===1||j===3&&l%2===1,j===2)
 const d=o=>dist(p,o),first=list=>list.sort((a,b)=>d(a)-d(b))[0]
 const log={map:r.seed,stage:(chapterOf(l)+1)+'-'+(localIndex(l)+1),profile:styles[j],seed,from,events:[],lateHits:0,pauses:0,reloads:0,swaps:0,empty:0,shiftDamage:0,totalDamage:0,switchedByPickup:0,firstBoss:null,finishBoss:null,shots:[],missed:0}
 const focus=policy?.order||[[0,1,3,2],[1,0,3,2],[2,1,0,3],[3,2,0,1],[0,3,2,1]][j]
 policy?.init(log)
 let still=0,longest=0,ref={x:p.x,y:p.y}
 let t=0,next=0,k=0,side=1,choice=0,lastDash=-20,lastCard=-10,latest=-1,ready=0,patience=0
 const reloading=s.guns.map(()=>false)
 const tick=(n=1)=>{for(let a=0;a<n;a++){
   const hits=s.hits,shifting=b?.state==='shift',hp=b?.hp,gun=s.weapon
   s.tick(1/60);t++
   policy?.frame(log,hits,hp)
   if(s.weapon!==gun)log.switchedByPickup++
   if(b&&hp>b.hp){
     log.totalDamage+=hp-b.hp
     if(shifting)log.shiftDamage+=hp-b.hp
   }
   if(hits<s.hits&&s.elapsed-lastCard<.45)log.lateHits++
   for(let i=0;i<reloading.length;i++){
     const busy=!!(i===s.weapon?s.reload:s.stowedReload[i])
     if(!reloading[i]&&busy)log.reloads++
     reloading[i]=busy
   }
   if(!Number.isFinite(p.x+p.y+s.air+s.elapsed+r.level+r.xp))throw Error('invalid state '+seed)
 }}
 function select(){
   const card=r.cards,free=!!r.free,els=card.options
   const at=JSON.stringify([s.elapsed,s.air,p.x,p.y,s.fired])
   tick(policy?.readCard?.(card,rng)??(32+Math.floor(rng()*78)))
   assert.equal(JSON.stringify([s.elapsed,s.air,p.x,p.y,s.fired]),at)
   const kind=card.kind
   let pick=0
   if(policy){
     pick=policy.choose(card,log)
     if(pick===-3){assert(s.rogueInput(-3));return}
   }else if(free&&j===3)pick=-2
   else if(kind==='evo')pick=j===4?choice++%3:[0,1,2,0][j]
   else if(j===3)pick=Math.floor(rng()*els.length)
   else{
     const score=o=>{
       const stars=r.guns[o.id].stars,rank=focus.indexOf(s.guns.indexOf(o.id))
       return (stars%3?10:0)-rank+(j===4&&stars>=3?-8:0)
     }
     els.forEach((e,i)=>{if(score(e)>score(els[pick]))pick=i})
   }
   if(!free)log.events.push([kind,round(s.elapsed),round(s.nav().d/s.route.length),els[pick].id,els[pick].name,els.length,s.air.toFixed(0)])
   assert(s.rogueInput(pick))
   lastCard=s.elapsed;next=t+8
 }
 function cruise(){
   if(b?.state==='dead')return {move:stick(s.goal.x-p.x,s.goal.y-p.y,24)}
   if(b?.state==='ambush')return {move:stick(s.lure.x-p.x,s.lure.y-p.y,24)}
   let pt=route[k]||s.goal
   const room=j===2&&s.relics.some(o=>!o.gone&&dist(pt,o)<7)
   if(k<route.length&&d(pt)<(room?23:32)){k++;pt=route[k]||s.goal;patience=0}
   const dx=pt.x-p.x,dy=pt.y-p.y,len=Math.hypot(dx,dy),net=s.nearNet()
   const prev=route[k-1]||s.home,off=Math.max(0,len-110)/Math.max(1,dist(prev,pt))
   const tank=s.air<76&&first(s.items.filter(o=>!o.gone&&!o.hidden&&o.kind==='tank'&&d(o)<140&&s.visible(o)&&
     (o.x-p.x)*dx+(o.y-p.y)*dy>len*d(o)*.63))
   let move=stick(dx+(prev.x-pt.x)*off,dy+(prev.y-pt.y)*off,24)
   if(tank&&!net&&len>85&&d(tank)>30)move=stick(tank.x-p.x,tank.y-p.y,20)
   if(latest>=0&&Math.abs(latest-s.nav().d)<1)patience++
   else patience=0
   latest=s.nav().d
   if(patience>7&&!net)move=stick(dx,dy,32)
   let e=first(s.enemies.concat(s.pumps.filter(o=>!o.rest)).filter(o=>d(o)<[227,205,240,204,249][j]&&s.visible(o)&&
     (o.x-p.x)*move[0]+(o.y-p.y)*move[1]>-42&&(o.type!==6||o.state==='spit'||o.state==='inhale')))
   // 搜集与随拾随用两种风格会顺手打沿路的宝箱，遇敌优先自保。
   if((!policy||policy.openChests)&&!e&&(j===2||j===3)){
     e=first(s.items.filter(o=>isChest(s,o)&&d(o)<178&&s.visible(o)&&
       (o.x-p.x)*move[0]+(o.y-p.y)*move[1]>0))
   }
   const danger=s.darts.some(o=>d(o)<57&&(p.x-o.x)*Math.cos(o.a)+(p.y-o.y)*Math.sin(o.a)>0)
   const dash=!s.dock.aboard&&!p.boost&&s.air>8&&(net||len>133&&
      (j===1&&s.elapsed-lastDash>3.9||j===4&&danger||patience>10))
   if(!net&&danger&&!dash&&j!==1&&len>90&&j!==3){
     const side=rng()>.5?1:-1
     move=stick(move[0]+move[1]*side,move[1]-move[0]*side,16)
   }
   return policy?policy.cruise({move,dash,e},d):{move,dash,e}
 }
 function fight(){
   const {cx,cy,dir,halfX}=b
   if(Math.abs(p.x-cx)>halfX-68)side=Math.sign(cx-p.x)
   let x=cx+side*(halfX-38),y=cy-dir*(j===1?61:92)
   const air=s.air<60&&first(s.items.filter(o=>o.kind==='bubble'&&!o.gone&&d(o)<195))
   if(air&&d(air)>75){x=air.x;y=air.y}
   for(const h of [...b.clawTargets,...b.laneTargets,...b.hazards]){
     if(h.kind==='lane'&&Math.abs(p.x-h.x)<h.w/2+24||h.kind==='blast'&&d(h)<h.r+20){
       side=Math.abs(p.x-cx)>85?Math.sign(cx-p.x):Math.sign(p.x-h.x)||side;x=p.x+100*side;y=p.y
     }
   }
   const move=stick(x-p.x,y-p.y,16),mob=first(s.enemies.filter(e=>e.reinforcement&&e.hp>0))
   const e=mob&&(d(mob)<100||s.air<55)?mob:b
   const dash=!s.immunity()&&!p.boost&&s.air>12&&Math.abs(p.x-cx+move[0]*100)<halfX-12&&
     (b.bolts.some(o=>d(o)<57)||d(b)<88&&j!==3)
   return policy?policy.fight({move,dash,e},d):{move,dash,e}
 }
 function control({move,dash,e}){
   s.move(...move)
   if(dash){s.dash();lastDash=s.elapsed;return}
   if(!e){
     s.off()
     if(s.ammo[s.weapon]<s.capacity[s.weapon]*.4&&!p.dash&&j!==1&&s.canReload())s.reloadGun()
     return
   }
   const ready=k=>s.owned[k]
   let gun=focus.find(ready)??0
   if(policy)gun=policy.selectGun(e,d(e),ready,gun)
   else{
     if(j===3&&ready(s.weapon)&&s.weapon)gun=s.weapon
     if(j===4&&ready(1)&&d(e)<135)gun=1
     if(j===0&&ready(2)&&e===b&&s.guns[2]===2)gun=2
   }
   if(gun!==s.weapon){s.off();s.choose(gun);log.swaps++;return}
   if(s.aimLock)s.off()
   if(s.guns[gun]===5&&(policy?policy.charge(d(e)):j===2&&s.charge<.53&&d(e)>90))return s.off()
   const a=Math.atan2(e.y-p.y,e.x-p.x)+(rng()-.5)*[.16,.19,.12,.29,.09][j]
   s.aim(...stick(Math.cos(a),Math.sin(a),64),42)
 }
 while(t<60*(policy?430:310)&&s.mode!=='win'){
   if(s.mode==='lost'){
     if(!policy||!policy.revive(log))break
     continue
   }
   if(s.mode==='rogue'){select();continue}
   if(s.mode==='transit'){tick(40);s.skipTransit();continue}
   if(s.awaitingRadio()){
     if(t>=ready){
       s.advanceRadio(j!==2);ready=t+(policy?.readRadio?.()??31)
     }
     tick();continue
   }
   if(s.mode==='ready'){s.begin();continue}
   if(s.mode!=='play')throw Error(s.mode)
   if(dist(p,ref)>28||b?.active||s.dock.aboard){still=0;ref={x:p.x,y:p.y}}
   else longest=Math.max(longest,++still)
   if(!log.pauses&&s.elapsed>9&&j===2&&!s.dock.call){
     s.pause();assert.equal(s.mode,'pause');tick(30);assert(s.rogueInput(-1));tick(75)
     assert(s.rogueInput(-1));s.resume();log.pauses++;continue
   }
   if(s.lure?.stage==='strike'&&s.lure.dodgeAt==null&&s.lure.age>(policy?.reaction??(j===3?.97:.38)))s.dash()
   if(b?.active&&log.firstBoss===null)log.firstBoss=round(s.elapsed)
   if(b?.state==='dead'&&log.finishBoss===null)log.finishBoss=round(s.elapsed)
   if(t>=next&&!p.dash&&!s.dock.call&&!['strike','caught','leave'].includes(s.lure?.stage)){
     if(!b?.active||b?.state==='ambush')control(cruise())
     else if(s.canFight())control(fight())
     next=t+[10,9,12,14,8][j]+Math.floor(rng()*5)
   }
   if(!s.ammo[s.weapon])log.empty++
   tick()
 }
 return Object.assign(log,{outcome:s.mode,frames:t,seconds:round(s.elapsed),encounter:round(b?.time||0),level:r.level,cap:r.cap,combat:round(r.combat),travel:round(r.travel),kills:s.kills,hits:s.hits,
 stars:s.guns.map(id=>r.guns[id].stars),left:round(s.nav().remain),longestStop:round(longest/60),air:round(s.mode==='win'?s.arrivalAir:s.air),oxygen:s.tanks,empty:round(log.empty/60),shots:s.shotCounts.slice(),stuck:s.mode==='play'?[k,Math.round(p.x),Math.round(p.y),b?.state,s.lure?.stage]:null,
 boss:b?.state,phase:b?.phase,bossHp:b?Math.round(b.hp):null,dash:s.dashes,lure:s.lure?.stage,found:s.progress().found})
}
function chapter(j,ch){
 let s,random,store={},rows=[]
 for(let i=0;i<5;i++){
   const l=ch*5+i,seed=37513+712*j+97*l
   random=seeded(seed)
   const continued=i>0&&s.mode==='win'
   if(continued)s.next()
   else s=create({read:k=>store[k],write:(k,v)=>{store[k]=v},random:()=>random(),rogueStart:{mode:i?'stage':'fresh',level:l,seed:process.env.CLASSIC?0:100000+(211247*j+ch*82651+Number(process.env.SEED_OFFSET||0))%900000}})
   assert.equal(s.level,l)
   rows.push(play(s,j,seed,continued?'next':i?'stage':'fresh'))
 }
 return rows
}
if(require.main!==module)module.exports={play,stick}
else if(parentPort)parentPort.postMessage(chapter(...workerData))
else Promise.all(styles.flatMap((_,j)=>[0,1].map(ch=>new Promise((resolve,reject)=>{
 const worker=new Worker(__filename,{workerData:[j,ch]})
 worker.on('message',rows=>{console.log(rows.map(r=>r.stage+' '+r.outcome+' '+r.level+'/'+r.cap+' '+r.kills+'K '+r.hits+'H '+r.seconds+'s '+(r.boss||'')).join(' | '));resolve(rows)})
 worker.on('error',reject)
})))).then(blocks=>{
 const rows=blocks.flat();assert.equal(rows.length,50)
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(rows,null,2))
 console.log('runs',rows.length,'won',rows.filter(x=>x.outcome==='win').length,'cap',rows.filter(x=>x.level===x.cap).length,'maxWait',rows.filter(r=>r.stuck).length,'afterCardHits',rows.reduce((n,r)=>n+r.lateHits,0))
}).catch(e=>{console.error(e);process.exitCode=1})
