'use strict'
// node tools/tea-100.cjs <输出.json> [轮数] [编号起点] [并行数] [--clean] [--refresh]
// 默认不看视频刷新。--clean 使用熟练走位和已有津贴，--refresh 增测刷新分支，不估算广告时长。
// 每个编号对应一个地图种子和操作种子。只注入前两章已通关的本地档，第三章全程按键，不跳关或补星。
const fs=require('node:fs'),assert=require('node:assert/strict')
const {Worker,workerData,parentPort}=require('node:worker_threads')
const {profile,pilot,fit}=require('./voyage100.cjs')
const {play,stick}=require('./rogue-play50.cjs'),{seeded,swim:pace}=require('./balance.cjs')
const {base}=require('../minigame/channels')
const create=require('../minigame/core'),shop=require('../minigame/workshop'),dodge=require('./tea-dodge.cjs')
const {span}=require('../minigame/tea-story')
const {chargeTime}=require('../minigame/arsenal')
const precise=process.argv.includes('--clean')
const refresh=process.argv.includes('--refresh')
const round=x=>Math.round(100*x)/100
const styles=['主路','捷径','探索','随手','熟练']
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// 方向取整，按散射、枪口方向和来弹估计横移。只避画面中看得见的威胁，不能预读敌人出手。
function steer(s,step,d,j){
 const p=s.p,care=j===4
 if(s.boss?.active||s.dock.aboard||s.nearNet()||j===3)return step
 const visible=o=>Math.abs(o.x-p.x)<191&&d(o)<249&&s.visible(o)
 const barrels=s.barrels.filter(o=>!o.gone&&visible(o))
 const box=barrels.find(o=>!o.fuse&&d(o)>148&&s.enemies.some(e=>distance(e,o)<90))
 if(box&&(!step.e||d(step.e)>103))step.e=box
 if(!care&&j===1||s.immunity()>.28)return step
 const shots=s.darts.filter(o=>d(o)<(care?152:103)&&visible(o))
 const near=s.enemies.filter(e=>visible(e)&&d(e)<(care?179:122))
 // 无伤专项：看到滤壳蚌弹幕先等前排靠近，再迎着弹幕冲过去。
 if(precise&&!p.boost&&s.air>6){
   const fan=shots.find(o=>o.heat&&d(o)<78&&
     (p.x-o.x)*Math.cos(o.a)+(p.y-o.y)*Math.sin(o.a)>0)
   if(fan)return {move:stick(fan.x-p.x,fan.y-p.y,16),dash:true,e:step.e}
 }
 const [mx,my]=step.move,dir=Math.atan2(my,mx),swim=pace(s)
 // 喷口发亮且下一步会进入喷流时，等它喷完。处在危险带里时优先冲出。
 for(const z of s.sea.zones||[]){
   if(z.kind!=='vents'||d(z)>160||z.phase(s.elapsed)<2)continue
   const {ux,uy,r}=z.axis,along=(p.x-z.x)*ux+(p.y-z.y)*uy,across=((p.y-z.y)*ux-(p.x-z.x)*uy)*z.side
   const dot=mx*ux+my*uy
   if(across<-.4*r||across>r||Math.abs(along)>68||Math.abs(dot)<.55||along*dot>=0)continue
   if(!p.boost&&s.air>12)return {...step,dash:true}
   if(Math.abs(along)>35)return {...step,move:[0,0],dash:false}
 }
 if(!near.length&&!shots.length&&!barrels.length)return step
 if(care&&near.some(o=>o.type===6&&o.state==='inhale')){
   const clam=near.find(o=>o.type===6&&o.state==='inhale')
   if(!precise&&d(clam)<140&&!p.boost&&s.air>12)return {e:clam,move:step.move,dash:true}
   step.e=clam
 }
 let best=Infinity,choice=step
 for(const dash of [false,true]){
   if(dash&&(p.boost||s.air<9||best<105||s.immunity()))break
   for(const turn of [0,1,-1,2,-2,3,-3,4,-4]){
     const a=dir+turn*Math.PI/8,x=Math.cos(a),y=Math.sin(a)
     let risk=65
     const inv=dash?s.dashRules.duration+s.dashRules.grace:s.immunity()
     for(const t of [.12,.24,.36,care?.49:.4]){
       const r=dash?Math.min(t,s.dashRules.duration)*s.dashRules.speed+Math.max(0,t-s.dashRules.duration)*swim:t*swim
       const X=p.x+x*r,Y=p.y+y*r
       if(t<inv)continue
       for(const e of shots){
         const dst=e.cinder?0:t*(e.speed??e.v??(e.burst?200:178))
         risk=Math.min(risk,Math.hypot(X-e.x-dst*Math.cos(e.a),Y-e.y-dst*Math.sin(e.a))-e.r-10)
       }
       for(const e of near){
         if(e.type===6)continue
         const r=e.state==='rush'?t*(e.type===3?410:235):0
         risk=Math.min(risk,Math.hypot(X-e.x-r*Math.cos(e.angle),Y-e.y-r*Math.sin(e.angle))-e.r-15)
       }
       for(const o of barrels)if(o.fuse>0&&Math.abs(o.fuse-t)<.09)risk=Math.min(risk,Math.hypot(X-o.x,Y-o.y)-98)
     }
     let cost=Math.abs(turn)*11+(dash?51:0)+Math.max(0,(care?10:3)-risk)*5+Math.max(0,-risk)*28
     if(cost<best&&!base(s,p.x+36*x,p.y+36*y,p.r,'player'))cost+=62
     if(cost<best){best=cost;choice={move:stick(x,y,24),dash,e:step.e}}
     if(!turn&&!cost)return step
   }
 }
 return choice
}
function run(n){
 const seed=100000+(23462+197731*n)%900000,c=profile(n,2)
 if(!refresh)c.refresh=false
 if(precise)c.style=4
 const j=c.style
 Math.random=seeded(59813+n)
 const store={'harbor-v1-open':10,'harbor-v1-last':10,'harbor-v1-pluginBits':7}
 for(let i=0;i<10;i++)store['harbor-v1-stamps'+i]=1
 const rows=[],sources=[]
 const s=create({rogueStart:{mode:'fresh',level:10,seed},random:seeded(41971+19087*n),
   read:k=>store[k],write:(k,v)=>{store[k]=v;return true},reward:{type:'mock',play:done=>done(true)},
   onHit:(name,loss)=>sources.push([round(s.elapsed),name,round(loss),s.boss?.active?s.boss.cast?.move||'boss':null])})
 fit(s,c,10)
 if(precise){
   // 只花前两章通关津贴，沿用本轮原有武器，优先升级主副枪和游速。
   for(const k of [shop.groups[0].slots[c.primary],shop.groups[0].slots[c.partner],11,3,5]){
     for(let i=shop.read(s).levels[k];i<5;i++)if(shop.change(s,'up',k))break
   }
 }
 const budget=shop.cost(shop.read(s).levels)
 assert(budget<=shop.total(s))
 s.reset(10,false,false,'ready','fresh')
 let prev=0
 for(let l=10;l<18;l++){
   let begin=s.clock
   if(l>10)s.next()
   assert.equal(s.level,l)
   assert.deepEqual(s.guns,c.slots)
   assert.equal(s.rogue.level,prev)
   for(let attempt=0;attempt<5;attempt++){
     assert.equal(s.rogue.seed,seed)
     assert.equal(s.rogue.free,0)
     if(attempt)begin=s.clock
     sources.length=0
     // 计入自然播完的转场和开场。捷径、随手型主动跳过。
     const skip=j===1||j===3
     for(let t=0;!skip&&t<600&&s.mode==='transit';t++)s.tick(1/60)
     for(let t=0;!skip&&s.dock.photoIntro>=0&&t<60*span*4;t++)s.tick(1/60)
     if(!skip)assert(s.dock.photoIntro<0)
     let outside=s.clock-begin
     const style=attempt?4:j
     const policy=pilot(s,n,c,attempt)
     if(precise)policy.charge=distance=>distance>80&&s.charge<chargeTime
     policy.fight=(step,d)=>dodge(s,step,d,style,c.primary)
     const cruise=policy.cruise
     policy.cruise=(step,d)=>steer(s,cruise(step,d),d,style)
     policy.readRadio=()=>skip?31:96
     policy.readCard=(card,rng)=>Math.round(60*((skip?.6:1.2)+rng()*(card.kind==='evo'?2.6:1.65)))
     const revive=policy.revive
     policy.revive=log=>{
       for(let t=0;t<60*(s.resultDelay+1.25);t++){s.tick(1/60);outside+=1/60}
       return revive(log)
     }
     const r=play(s,style,37513+712*n+97*l+131*attempt,attempt?'retry':l===10?'fresh':'next',policy)
     r.style=styles[j];r.budget=budget;r.sources=sources.slice()
     r.build=s.guns.map(id=>s.rogue.guns[id].evos.slice())
     r.revives=s.revives;r.clean=s.mode==='win'&&s.cleanRun()&&!attempt
     if(!attempt)assert.equal(r.hits,r.sources.length)
     if(!refresh)assert.equal(r.refreshes,0)
     assert.equal(r.stage,'3-'+(l-9))
     const settle=s.clock
     if(s.mode==='win'){
       if(s.boss)assert.equal(s.boss.state,'dead')
       assert.equal(s.medals[2],s.cleanRun())
       assert.equal(s.unlocked,Math.min(17,l+1))
       for(let t=0;t<60*60&&s.clock-s.screenStart<s.resultDelay+(l===17?0:1.5);t++)s.tick(1/60)
       assert(s.clock-s.screenStart>=s.resultDelay)
     }
     // 选牌关闭会回拨战斗时钟，真人用时按实际推进帧数加上开场、复活、结算。
     r.duration=round(outside+r.frames/60+s.clock-settle)
     rows.push(r)
     if(s.mode==='win'){prev=r.level;break}
     if(attempt===4)return rows
     if(s.canRetryBoss())s.retryBoss()
     else s.reset(l,false,false,'ready','retry')
   }
 }
 return rows
}
async function main(){
 const [file,count='100',base='0',jobs='4']=process.argv.slice(2)
 assert(file&&[count,base,jobs].every(n=>Number.isInteger(+n)&&+n>=0)&&+jobs>0&&+count>0)
 const start=Date.now(),list=Array.from({length:+count},(_,i)=>+base+i),out=[]
 await Promise.all(Array.from({length:Math.min(+jobs,list.length)},()=>new Promise((resolve,reject)=>{
   const w=new Worker(__filename,{workerData:true,argv:process.argv.slice(2).filter(v=>v.startsWith('--'))})
   const dispatch=()=>w.postMessage(list.shift()??null)
   w.on('error',reject)
   w.on('exit',code=>code?reject(Error('worker '+code)):resolve())
   w.on('message',rows=>{
     out.push(rows)
     if(out.length%10===0||rows.at(-1).outcome!=='win')console.log(out.length,'rounds',round((Date.now()-start)/1000),'sec',rows[0].n,rows.at(-1).stage,rows.at(-1).outcome)
     dispatch()
   })
   dispatch()
 })))
 const rows=out.flat().sort((a,b)=>a.n-b.n||a.stage.localeCompare(b.stage)||a.attempt-b.attempt)
 fs.writeFileSync(file,JSON.stringify(rows))
 console.log('rounds',out.length,'wins',rows.filter(r=>r.outcome==='win').length,'revives',rows.reduce((n,r)=>n+r.downs.length,0),'stalls',rows.filter(r=>r.stuck).length,'clean',out.filter(a=>a.length===8&&a.every(r=>r.clean)).length)
 for(const [group,runs] of Object.entries({全部:out,...Object.groupBy(out,g=>g[0].style)})){
   const median=key=>{
     const a=runs.map(g=>g.reduce((v,o)=>v+o[key],0)).sort((a,b)=>a-b)
     return round((a[(a.length-1)>>1]+a[a.length>>1])/2)
   }
   console.log(group,runs.length,'轮，耗时中位数',median('duration'),'秒，关内计时',median('seconds'),'秒，受击',median('hits'),'次')
 }
 for(const g of out)if(g.length===8&&g.every(r=>r.clean))console.log('无伤',g[0].n,g[0].map,g[0].slots.join('/'))
 assert.equal(rows.filter(r=>r.outcome==='win').length,8*count)
 assert.equal(new Set(out.map(a=>a[0].map)).size,+count)
 assert.equal(new Set(out.map(a=>a[0].slots.join())).size,Math.min(20,+count))
}
if(workerData)parentPort.on('message',n=>{if(n==null)parentPort.close();else parentPort.postMessage(run(n))})
else if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)})
else module.exports={run,steer}
