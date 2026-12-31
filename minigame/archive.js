'use strict'
// 客户端、离线试玩和云函数共用同一份档案合并逻辑。只拷贝约定字段，不保留传入对象的引用。
const slots=['left','right','gun0','gun1','gun2','gun3','dash','reload']
// 只有沿途藏品可按位合并。第 1-3 关第 4 位单独由有效的拾信记录生成。
const masks=[1,3,7,7,7,1,1,1,3,3,1,1,1,1,1,1,1,1],crabMailBit=8
const trophies={7:2,9:4,13:2,17:2}
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{}
const integer=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:0
const seconds=v=>Number.isFinite(v)&&v>0&&v<=86400?v:0
const fastest=(a,b)=>a&&b?Math.min(a,b):a||b

function controls(v){
 if(!v||v.v!==1||!v.points)return null
 const points={}
 for(const name of slots){
   const p=v.points[name]
   if(!Array.isArray(p)||p.length!==2||!p.every(n=>Number.isFinite(n)&&n>=0&&n<=1))return null
   points[name]=[p[0],p[1]]
 }
 return {v:1,points}
}
function settings(source){
 const layout=controls(source.layout)
 // 只有显式保存 null 才表示恢复默认。坏数据或旧版无布局数据不能覆盖有效布局。
 const layoutAt=layout||source.layout===null?integer(source.layoutAt,Number.MAX_SAFE_INTEGER):0
 return {layout,layoutAt}
}
// 等级与插件是同一份可重配的方案，跨设备整份取最新，避免逐项取高导致重复花费。
const modIds=['reserve','current','last']
function workshop(raw){
 const levels=Array.from({length:16},(_,i)=>integer(raw?.levels?.[i],5))
 // 原八项方案的首项强化全部武器。改成按枪强化后，清零首项即可按实际花费全额退回。
 if(raw?.levels?.length===8)levels[0]=0
 const mods=Array.isArray(raw?.mods)?[...new Set(raw.mods.filter(k=>modIds.includes(k)))].slice(0,2):[]
 const picks=[0,1].map(i=>{
   const p=raw?.picks?.[i]
   return Array.isArray(p)&&p.length===3&&new Set(p).size===3&&p.every(v=>integer(v,6)>0)?p.slice():null
 })
 const credit=integer(raw?.legacyCredit,2400)
 return {at:integer(raw?.at,Number.MAX_SAFE_INTEGER),levels,mods,picks,...(credit?{legacyCredit:credit}:{})}
}
function survey(raw){
 if(typeof raw!=='string'||!raw||raw.length>16384)return ''
 const at=raw.indexOf('|'),bits=raw.slice(at+1)
 if(at<1||!/^[01]+$/.test(bits))return ''
 let total=0
 for(const edge of raw.slice(0,at).split(';')){
   const m=/^[mcs](?:,-?\d{1,7}){4},([1-9]\d{0,4})$/.exec(edge)
   if(!m)return ''
   total+=Number(m[1])
 }
 return total===bits.length?raw:''
}
function mapUnion(a,b){
 if(!b||a===b)return a
 const at=b.indexOf('|')+1
 if(!a||!a.startsWith(b.slice(0,at)))return b
 let result=b.slice(0,at)
 for(let i=at;i<b.length;i++)result+=a[i]==='1'?'1':b[i]
 return result
}
// 每台设备只递增自己的计数，重试同一笔保存不会重复累计击破。
function counters(a,b){
 const out={}
 for(const source of [record(a),record(b)])for(const key of Object.keys(source)){
   if(!/^[A-Za-z0-9_-]{1,80}$/.test(key)||key in Object.prototype||key==='prototype')continue
   const n=source[key]
   if(n===0||integer(n,100000000))out[key]=Math.max(out[key]||0,n)
 }
 return out
}
// 与 voyage.units 的顺序一致。旧档的总击退数包含首领，无法据此分摊到小怪。
const enemyThresholds=[5,3,5,5,2,5,3,3,3,2,2,2]
function enemyLogs(a,b){
 const left=Array.isArray(a)?a:[],right=Array.isArray(b)?b:[]
 return enemyThresholds.map((_,i)=>counters(left[i],right[i]))
}
const totalDefeats=counts=>Object.values(counts).reduce((n,v)=>n+v,0)
const bossLevels=[2,4,7,9,13,17],bossMask=bossLevels.reduce((n,i)=>n|(1<<i),0)
const defeated=counts=>Object.values(counters(counts)).some(n=>n>0)
function bossVisits(bits){
 return integer(bits,(1<<masks.length)-1)&bossMask
}
function queenDropOwned(counts,flag){
 return (flag===1||flag==='1')&&defeated(counts)
}
function stage(source,i){return Array.isArray(source.stages)?record(source.stages[i]):{}}
function albumAt(row,i){
 const bit=trophies[i]
 // 首领藏品要与同一份存档的击破记录匹配。单独的照片和另一端的击破不能兑换物品。
 return integer(row.album,0x7fffffff)&(masks[i]|(bit&&defeated(row.counts)?bit:0))
}
// 老版本击破即解锁。先按各自的击破数还原权限，再合并，避免空档案把未捡的信解锁。
function crabMailOwned(counts,flag){
 const legacy=flag==null||flag===''
 return (legacy||flag===1||flag==='1')&&defeated(counts)
}
// 时间只影响图鉴排序，不能单凭时间解锁任何内容。无时间的旧档原样保留。
const timestamp=v=>integer(v,8640000000000000)
function guideTimes(a,b,result,at){
 const enemy={},relic={}
 if(result.enemyCounts)result.enemyCounts.forEach((row,i)=>{
   const need=enemyThresholds[i]
   if(totalDefeats(row)<need)return
   const l=totalDefeats(counters(a.enemyCounts?.[i]))>=need,r=totalDefeats(counters(b.enemyCounts?.[i]))>=need
   // 两台设备各自未达标，首次合档才跨过门槛，解锁发生在这次同步。
   const t=!l&&!r?timestamp(at):fastest(l?timestamp(a.enemyUnlockedAt?.[i]):0,r?timestamp(b.enemyUnlockedAt?.[i]):0)
   if(t)enemy[i]=t
 })
 if(a.relicUnlockedAt||b.relicUnlockedAt)result.stages.forEach(({album},i)=>{
   if(!album)return
   const owned=source=>{
     const row=stage(source,i)
     return albumAt(row,i)|(i===2&&crabMailOwned(row.counts,source.crabMail)?crabMailBit:0)
   }
   const left=owned(a),right=owned(b)
   for(let j=0;album>>j;j++){
     const bit=1<<j
     const t=fastest(left&bit?timestamp(a.relicUnlockedAt?.[i]?.[j]):0,right&bit?timestamp(b.relicUnlockedAt?.[i]?.[j]):0)
     if(t)(relic[i]??={})[j]=t
   }
 })
 if(Object.keys(enemy).length)result.enemyUnlockedAt=enemy
 if(Object.keys(relic).length)result.relicUnlockedAt=relic
}
function merge(saved,incoming,at=0){
 const a=record(saved),b=record(incoming)
 const left=settings(a),right=settings(b)
 const layout=right.layoutAt>left.layoutAt||(!left.layoutAt&&!left.layout&&right.layout)?right:left
 const stages=masks.map((_,i)=>{
   const x=stage(a,i),y=stage(b,i),boss=bossLevels.includes(i)
   return {
     best:fastest(seconds(x.best),seconds(y.best)),
     album:albumAt(x,i)|albumAt(y,i),
     stamps:integer(x.stamps,7)|integer(y.stamps,7),
     bossBest:boss?fastest(seconds(x.bossBest),seconds(y.bossBest)):0,
     counts:boss?counters(x.counts,y.counts):{},
     survey:i?mapUnion(survey(x.survey),survey(y.survey)):''
   }
 })
 const result={open:Math.max(integer(a.open,masks.length-1),integer(b.open,masks.length-1),stages[9].best||stages[9].stamps&1?10:0,stages[4].best||stages[4].stamps&1?5:0),stages,...layout}
 if(a.workshop!==undefined||b.workshop!==undefined){
   const l=workshop(a.workshop),r=workshop(b.workshop)
   result.workshop=a.workshop===undefined||r.at>l.at?r:l
 }
 // 解锁属于永久进度，与可替换的改装方案单独合并。
 if(a.started===1||b.started===1)result.started=1
 const seen=integer(a.featureBits,0x7fffffff)|integer(b.featureBits,0x7fffffff)
 if(seen)result.featureBits=seen
 // 残图单独按位合并。顺序对应第二至第五章，不计入关卡的常规藏品。
 const fragments=integer(a.fragmentBits,15)|integer(b.fragmentBits,15)
 if(fragments)result.fragmentBits=fragments
 // 首次拾取属于账号，重开航程、换弹槽或同步另一台设备都不会清掉已看过的说明。
 const intros=integer(a.intros,0x7fffffff)|integer(b.intros,0x7fffffff)
 if(intros)result.intros=intros
 if(a.arsenalBits!==undefined||b.arsenalBits!==undefined)result.arsenalBits=integer(a.arsenalBits,7)|integer(b.arsenalBits,7)
 if(a.pluginBits!==undefined||b.pluginBits!==undefined)result.pluginBits=integer(a.pluginBits,7)|integer(b.pluginBits,7)
 const mail=crabMailOwned(stage(a,2).counts,a.crabMail)||crabMailOwned(stage(b,2).counts,b.crabMail)
 if(mail)stages[2].album|=crabMailBit
 // 两份旧档合并仍保留隐式解锁。出现手动拾取标记后，显式保留已拾取或漏拾。
 if(a.crabMail!==undefined||b.crabMail!==undefined){
   result.crabMail=Number(mail)
 }
 // 两份旧档都没有这些字段时维持原格式，兼容云函数对旧版 sync 的严格校验。
 if(a.enemyCounts!==undefined||b.enemyCounts!==undefined)result.enemyCounts=enemyLogs(a.enemyCounts,b.enemyCounts)
 if(a.bossMet!==undefined||b.bossMet!==undefined){
   result.bossMet=bossVisits(a.bossMet)|bossVisits(b.bossMet)
   for(const i of bossLevels)if(defeated(stages[i].counts))result.bossMet|=1<<i
 }
 // 灯母没有历史自动解锁规则。标记和击破记录必须来自同一份档案。
 if(a.queenDrop!==undefined||b.queenDrop!==undefined){
   result.queenDrop=Number(queenDropOwned(stage(a,4).counts,a.queenDrop)||queenDropOwned(stage(b,4).counts,b.queenDrop))
 }
 guideTimes(a,b,result,at)
 return result
}
module.exports={merge,workshop,modIds,crabMailOwned,crabMailBit,enemyLogs,enemyThresholds,totalDefeats,bossLevels,bossVisits,defeated,queenDropOwned}
