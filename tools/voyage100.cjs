'use strict'
// node tools/voyage100.cjs <结果.json> [轮数] [起始编号] [并行数]
// 每轮从空档出发，十关共用同一内核，普通模式，不直接赋予枪、星、氧、弹药或通关。模拟视频完成回调。
const fs=require('node:fs'),assert=require('node:assert/strict')
const {Worker,workerData,parentPort}=require('node:worker_threads')
// 回放仅依赖本地内核。主线程和工作线程都在加载项目代码前关掉网络接口。
const offline=()=>{throw Error('航程测试禁止联网')}
globalThis.fetch=globalThis.WebSocket=offline
require('node:net').Socket.prototype.connect=offline
require('node:dgram').createSocket=offline
const {play,stick}=require('./rogue-play50.cjs'),{seeded}=require('./balance.cjs')
const create=require('../minigame/core'),shop=require('../minigame/workshop')
const cat=require('../minigame/rogue-catalog')
const {chargeTime}=require('../minigame/arsenal')
// 可选对照只修改正式开战后的操作。蓄能枪等满蓄，环刃靠近至折返点以内再横移。
const technique=process.argv.includes('--technique')
const combos=[]
for(let a=1;a<=4;a++)for(let b=a+1;b<=5;b++)for(let c=b+1;c<=6;c++)combos.push([a,b,c])
const round=n=>Math.round(n*10)/10
function profile(n,ch){
 const cycle=Math.floor(n/20)%5,idx=n%20,style=(cycle+idx)%5
 const picks=ch?combos[idx]:[1,2,3]
 const slots=[0,...picks]
 const pairs=slots.flatMap(id=>cat.links(id).filter(o=>slots.includes(o.partner)).map(o=>[id,o.partner]))
 const combo=pairs.length&&cycle<2?pairs[(idx+cycle)%pairs.length]:null
 const primary=combo?combo[0]:cycle===4&&idx%4===0?0:picks[(idx+cycle+ch)%3]
 const partner=combo?combo[1]:picks.find(k=>k!==primary)
 const rank=[primary,partner,...slots.filter(id=>id!==primary&&id!==partner)]
 const order=rank.map(id=>slots.indexOf(id))
 return {slots,rank,order,primary,partner,style,cycle,combo,refresh:cycle===1||cycle===3}
}
// 规划只影响选择倾向，不能预设发牌。前两组优先配对，另有衍生、火力和随手选牌。
function pilot(s,n,c,attempt){
 const {primary,partner,rank,order,combo,cycle,refresh}=c
 const r=s.rogue,b=s.boss,gun=r.guns[primary],rng=seeded(1217*n+s.level*31+attempt)
 const pref=[1,2,2,1,0,2,1],pickOrder=[[0,1,5,2,3,4,6,7],[1,0,3,2,4,7,5,6],[4,0,5,3,2,6,1,7]][(n+s.level)%3]
 const shots=s.shotCounts.slice()
 let time=0,lastCast=null
 const reaction=attempt?.34:[.43,.36,.51,.69,.32][c.style]
 return {order,reaction,
   init(l){
     if(l.profile==='铆钉主路')l.profile='主路推进'
     Object.assign(l,{n,attempt,cycle,primary,combo,slots:s.guns.slice(),mods:r.weaponLevels,refreshes:0,downs:[],low:0,lowBoss:0,
       min:100,minBoss:100,routeHits:0,bossHits:0,bossSeconds:0,casts:[],held:0,emptyMain:0,falls:[],beforeGate:null,routeShots:[],gateTime:null})
   },
   frame(l,hits,hp){
     const active=b?.active&&b.state!=='ambush'&&hp>0
     if(active){
       if(l.gateTime==null){
         l.gateTime=round(s.elapsed);l.beforeGate=round(s.air)
         l.routeShots=s.shotCounts.map((v,i)=>v-shots[i])
       }
       if(b.state==='fight'||b.state==='shift'){
         time++;l.bossSeconds=round(time/60)
         if(b.cast&&b.cast!==lastCast){lastCast=b.cast;l.casts.push([b.phase,b.cast.move])}
       }
     }
     if(s.mode!=='play'||b?.state==='dead')return
     if(hits<s.hits){
       if(active)l.bossHits++
       else l.routeHits++
       if(s.air<30)l.falls.push([round(s.nav().d/s.route.length),round(s.air),active?b.cast?.move||'boss':'route'])
     }
     if(s.air<25){if(active)l.lowBoss++;else l.low++}
     if(active)l.minBoss=Math.min(l.minBoss,Math.ceil(s.air))
     else l.min=Math.min(l.min,Math.ceil(s.air))
     const k=order[0]
     if(k&&s.owned[k]){
       l.held++
       if(!s.ammo[k]&&!s.reserveAmmo[k])l.emptyMain++
     }
   },
   choose(card,l){
     const opts=card.options,id=card.id,evo=card.kind==='evo'
     const needPair=combo&&r.guns[partner].stars<3&&gun.stars>=4
     const score=o=>{
       if(cycle===4)return rng()*10+(o.rare?4:0)
       if(evo){
         if(o.partner!=null)return combo&&o.partner===partner?99:65
         if(o.branch===cat.gated)return 81
         if(cycle===2&&o.branch===pref[id])return 49
         return (o.branch===((n+id)%3)?18:o.branch<3?10:3)+rng()*8
       }
       const g=r.guns[o.id]
       const best=Math.max(...o.perks.map(k=>k===8?10:8-pickOrder.indexOf(k)))
       return (3-rank.indexOf(o.id))*9+(needPair&&o.id===partner?19:0)+(g.stars%3===2?3:0)+best+(o.rare?8:0)+rng()*2
     }
     const scores=opts.map(score),i=scores.indexOf(Math.max(...scores))
     if(refresh&&!card.refreshed&&(evo?scores[i]<40:
       !opts.some(o=>o.id===(needPair?partner:primary)||o.rare)&&gun.stars<9&&gun.stars%3!==2)){
       l.refreshes++;return -3
     }
     return i
   },
   cruise(step,d){
     if(!step.dash&&!s.p.boost&&!s.p.dash&&s.air>9&&c.style!==3&&s.barrels.some(o=>!o.gone&&o.fuse>0&&d(o)<109))step.dash=true
     return step
   },
   fight(step,d){
     const blade=technique&&primary===6
     if((primary===4||primary===6)&&(blade||c.style!==3)&&d(b)>(blade?100:137)&&b.state==='fight'){
       const x=b.x-s.p.x,y=b.y-s.p.y
       step.move=stick(x+step.move[0]*65,y+step.move[1]*65,24)
     }
     return step
   },
   charge(distance){
     if(technique&&b?.active)return s.charge<chargeTime
     return cycle!==4&&distance>65&&s.charge<(cycle===2?chargeTime:.94)
   },
   selectGun(e,d,ready,k){
     // 重试会尝试另一种枪，避免同一操作重复六遍。弹药耗尽才切回原配。
     if(attempt){
       const preferred=[2,4,1,3,6,5].map(id=>s.guns.indexOf(id)).filter(slot=>slot>0&&ready(slot))
       if(preferred.length)return preferred[(Math.floor((attempt-1)/2))%preferred.length]
     }
     if(!k&&s.air<34&&primary===0)return order.find(slot=>slot&&ready(slot))||0
     if(cycle===4&&s.weapon&&ready(s.weapon))return s.weapon
     if(s.guns[k]===6&&d>239&&!b?.active)return order.find(slot=>ready(slot)&&s.guns[slot]!==6)??k
     return k
   },
   revive(l){
     l.downs.push({at:round(s.elapsed),pos:round(s.nav().d/s.route.length),boss:b?.active?b.cast?.move||b.state:null,
       hp:b?.active?Math.round(b.hp):null,ambush:s.lure?.stage==='caught',hits:s.hits})
     if(s.revives>=2)return false
     s.revive()
     return s.mode==='play'
   }}
}
function fit(s,p,level=5){
 assert.equal(shop.select(s,level,false,p.slots.slice(1)),'')
 if(p.cycle===4)return
 for(let i=0;i<2;i++)for(const k of p.rank.slice(0,2))assert.equal(shop.change(s,'up',shop.groups[0].slots[k]),'')
 for(const m of [0,2])if(shop.unlocked(s,m))assert.equal(shop.change(s,'mod',m),'')
 if(p.cycle===3)for(let i=0;i<3;i++)for(const k of [shop.groups[0].slots[p.primary],3,5])shop.change(s,'up',k)
 if(p.cycle===2)for(let i=0;i<3;i++)for(const k of [1,7,12])shop.change(s,'up',k)
}
function run(n){
 const store={},result=[],rng=seeded(41971+19087*n)
 const seed=ch=>100000+(197731*n+13137+ch*72653)%900000
 const start={mode:'fresh',level:0,seed:seed(0)}
 const env={rogueStart:start,random:rng,read:k=>store[k],write:(k,v)=>{store[k]=v;return true},reward:{type:'mock',play:done=>done(true)}}
 // 非战斗的对白和粒子也固定种子，便于回放同一轮。
 Math.random=seeded(59813+n)
 const s=create(env)
 for(let l=0;l<10;l++){
   const ch=l>=5?1:0,c=profile(n,ch)
   if(l===5){fit(s,c);start.seed=seed(ch)}
   if(l)s.next()
   assert.equal(s.level,l)
   assert.deepEqual(s.guns,c.slots)
   if(ch&&c.combo)assert(c.combo.every(id=>s.rogue.weaponLevels[id]>=2))
   for(let attempt=0;attempt<6;attempt++){
     assert.equal(s.rogue.seed,seed(ch))
     const style=attempt?[4,1,0][(attempt-1)%3]:c.style
     const row=play(s,style,37513+712*n+97*l+131*attempt,attempt?'retry':l?'next':'fresh',pilot(s,n,c,attempt))
     row.build=s.guns.map(i=>s.rogue.guns[i].evos)
     row.timed=!!s.medals?.[1]
     result.push(row)
     if(s.mode==='win')break
     if(attempt===5)return result
     if(s.canRetryBoss())s.retryBoss()
     else s.reset(l,false,false,'ready','retry')
   }
 }
 return result
}
async function batch(){
 const [file,count='100',base='0',threads='8']=process.argv.slice(2)
 assert([count,base,threads].every(v=>Number.isSafeInteger(+v)&&+v>=0)&&+count>0&&+threads>0)
 const which=Array.from({length:+count},(_,i)=>i+(+base)),results=[]
 const t=Date.now()
 if(+threads===1){
   for(const n of which)results.push(run(n))
 }else await Promise.all(Array.from({length:Math.min(+threads,which.length)},()=>new Promise((resolve,reject)=>{
   const worker=new Worker(__filename,{workerData:true,argv:technique?['--technique']:[]})
   const dispatch=()=>{if(which.length)worker.postMessage(which.shift());else worker.postMessage(null)}
   worker.on('error',reject)
   worker.on('exit',code=>code?reject(Error('worker '+code)):resolve())
   worker.on('message',rows=>{
     results.push(rows)
     if(results.length%10===0||rows.at(-1).stage!=='2-5')console.log(results.length,'rounds',round((Date.now()-t)/1000),'sec',rows[0].n,rows.at(-1).outcome)
     dispatch()
   })
   dispatch()
 })))
 const rows=results.flat().sort((a,b)=>a.n-b.n||a.stage.localeCompare(b.stage)||a.attempt-b.attempt)
 if(file)fs.writeFileSync(file,JSON.stringify(rows))
 console.log('rounds',results.length,'runs',rows.length,'wins',rows.filter(r=>r.outcome==='win').length,'timeout',rows.filter(r=>r.stuck).length,'seconds',round((Date.now()-t)/1000))
 assert.equal(results.length,+count)
 assert.equal(rows.filter(r=>r.outcome==='win').length,10*count,'有未完成航程，检查输出中的失败记录')
 assert.equal(new Set(rows.filter(r=>r.stage==='2-1').map(r=>r.slots.join())).size,Math.min(20,+count))
}
if(require.main!==module)module.exports={profile,pilot,fit}
else if(workerData)parentPort.on('message',n=>{if(n===null)parentPort.close();else parentPort.postMessage(run(n))})
else batch().catch(e=>{console.error(e);process.exit(1)})
