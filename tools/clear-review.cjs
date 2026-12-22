'use strict'
// 仅离线读取服务端导出的 JSON 数组。标准挑战与普通航程绝不共用参考样本。
// 同一组只以已复核玩家的各自最佳成绩为参照。异常快的成绩需要人工复核，不能据此判定作弊。
const {challengeEligible,validRun}=require('../minigame/clear-record')
const minPlayers=30,cutoff=-3.5
const usage='node tools/clear-review.cjs clears.json [--challenge] [--full] [--no-hit]'
const positive=n=>Number.isSafeInteger(n)&&n>0
const count=n=>Number.isSafeInteger(n)&&n>=0
const key=v=>typeof v==='string'&&v.trim().length>0
function valid(r){
 return r&&key(r.user)&&key(r.id)&&key(r.rules)&&positive(r.stage)&&r.stage<=5&&
   positive(r.elapsedMs)&&(r.stage!==5||positive(r.towerMs)&&r.towerMs<=r.elapsedMs)&&
   count(r.revives)&&count(r.retries)&&typeof r.noHit==='boolean'&&typeof r.verified==='boolean'&&
   positive(r.total)&&count(r.collected)&&r.collected<=r.total&&count(r.newCount)&&r.newCount<=r.collected
}
function median(values){
 values.sort((a,b)=>a-b)
 const i=values.length>>1
 return values.length%2?values[i]:(values[i-1]+values[i])/2
}
function assess({rules,mode,stage,assisted,metric,rows}){
 const best=new Map()
 for(const r of rows)if(r.verified)best.set(r.user,Math.min(best.get(r.user)??Infinity,r[metric]))
 const g={rules,mode,stage,assisted,metric,runs:rows.length,verifiedPlayers:best.size,candidates:[]}
 if(best.size<minPlayers)return {...g,status:'样本不足'}
 const times=[...best.values()]
 g.medianMs=median(times)
 g.madMs=median(times.map(t=>Math.abs(t-g.medianMs)))
 if(!g.madMs)return {...g,status:'MAD 为零，无法判定'}
 for(const r of rows){
   if(r.verified)continue
   const z=.67448975*(r[metric]-g.medianMs)/g.madMs
   if(z<cutoff)g.candidates.push({user:r.user,id:r.id,timeMs:r[metric],modifiedZ:z})
 }
 g.candidates.sort((a,b)=>a.timeMs-b.timeMs)
 return {...g,status:'已筛查'}
}
// 导出自 harbor_clears 的整份文档才可进入挑战筛查。入选只代表待复核。
function candidate(row){
 const {_id,user,serverAt,verified,rankCandidate,...run}=row
 return rankCandidate===true&&validRun(run)&&challengeEligible(run)
}
function review(rows,{full=false,noHit=false,challenge=false}={}){
 if(!Array.isArray(rows))throw Error('需要服务端导出的 JSON 数组')
 const groups=new Map(),seen=new Set()
 let invalid=0,duplicates=0
 for(const r of rows){
   if(!valid(r)){invalid++;continue}
   const id=JSON.stringify([r.user,r.id])
   if(seen.has(id)){duplicates++;continue}
   seen.add(id)
   // 累计入册不能代替当次拾取。进塔后的复活和门口重试不影响塔前用时。
   if(full&&r.newCount!==r.total||noHit&&!r.noHit||challenge&&!candidate(r))continue
   const {rules,stage}=r
   const mode=r.mode||'legacy'
   for(const metric of stage===5?['elapsedMs','towerMs']:['elapsedMs']){
     const assisted=metric==='towerMs'&&count(r.towerRevives)?!!r.towerRevives:!!(r.revives||r.retries)
     const k=JSON.stringify([rules,mode,stage,assisted,metric])
     if(!groups.has(k))groups.set(k,{rules,mode,stage,assisted,metric,rows:[]})
     groups.get(k).rows.push(r)
   }
 }
 return {full,noHit,challenge,minPlayers,cutoff,invalid,duplicates,groups:Array.from(groups.values(),assess),
   note:groups.size?'仅供人工复核，不能据此认定作弊。':'样本不足，没有匹配的通关记录。'}
}
if(require.main===module){
 const [file,...flags]=process.argv.slice(2)
 try{
   if(!file||file.startsWith('--')||flags.some(k=>!['--challenge','--full','--no-hit'].includes(k)))throw Error(usage)
   const rows=JSON.parse(require('node:fs').readFileSync(file,'utf8').replace(/^\uFEFF/,''))
   console.log(JSON.stringify(review(rows,{challenge:flags.includes('--challenge'),full:flags.includes('--full'),noHit:flags.includes('--no-hit')}),null,2))
 }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={review}
