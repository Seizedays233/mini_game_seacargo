'use strict'
// 逐局记录与通用存档分开。此文件也打进云函数，旧规则有未上传记录时须保留校验分支。
const {gearSteps,bosses}=require('./studio-stats')
const legacyRules='chapter1-140-v1',sharedWeaponRules='chapter1-140-v2',oldRules='chapter1-140-v3',rules='photo-v4'
const completionRules='completion-v5'
const goals=[45,54,126,120,140,72,90,150,110,158,66,72,81,132,82,88,92,158],totals=[1,2,4,3,3,1,1,2,2,3,1,1,1,2,1,1,1,2]
// 每关新添动态收藏后更新本关的结算规则，旧版离线局保留原来的收藏总数。
const extraRules={8:'trench-trophy-v4',9:'star-scale-v4',10:'trench-trophy-v4'}
// v2 伤害与敌人血量同时扩大十倍，逐局冻结出发时的装备。旧局保留原数值和单位。
const sharedLimits={damage:[1,1.15],tank:[1,1.1],drain:[.95,1],critical:[1,1.2],combo:[1,1.3],reload:[.8,1],magnet:[1,1.3],bubble:[1,1.1]}
const original={...sharedLimits,rifle:[1,1.15],pierce:[1,1.15],sonic:[1,1.15],speed:[1,1.1],armor:[.9,1]}
const limits={...original,scatter:[1,1.15],charged:[1,1.15],disc:[1,1.15]}
// 保留旧记录合法区间。新配装如有提高，只放到本版五级装备能达到的数值。
for(const [key,step] of Object.entries(gearSteps)){
 const [lo,hi]=limits[key],end=(100+5*step)/100
 limits[key]=[Math.min(lo,end),Math.max(hi,end)]
}
const originalAttributes=Object.keys(original)
const sharedAttributes=Object.keys(sharedLimits),currentAttributes=Object.keys(limits)
function validGear(gear,standard,shared=false,photo=gear?.scatter!==undefined){
 const attributes=shared?sharedAttributes:photo?currentAttributes:originalAttributes
 if(!gear||typeof gear!=='object'||Array.isArray(gear)||Object.keys(gear).length!==attributes.length+1)return false
 const {mods}=gear
 if(!Array.isArray(mods)||mods.length>(standard?0:2)||new Set(mods).size!==mods.length||
    !mods.every(id=>['reserve','current','last'].includes(id)))return false
 return attributes.every(k=>{
   const n=gear[k],[min,max]=(shared?sharedLimits:photo?limits:original)[k]
   return standard?n===1:Number.isFinite(n)&&n>=min-1e-9&&n<=max+1e-9
 })
}
const ms=t=>Math.max(0,Math.ceil((t-1e-8)*1000))
const count=n=>{let value=0;while(n){n&=n-1;value++}return value}
// 旧局的原始分数参与去重校验。当前完成度只取送达、累计收藏、无伤三项。
const oldScore=(stamps,items,total)=>50+10*count(stamps&6)+30*items/total
const collectionScore=(items,total)=>total?Math.round(40*items/total):0
const score=(stamps,items,total)=>(stamps&1?50:0)+collectionScore(items,total)+(stamps&4?10:0)
const int=(v,max=10000000)=>Number.isSafeInteger(v)&&v>=0&&v<=max
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{12,80}$/.test(id)
function makeRun(s,id,finishedAt){
 const stage=s.level+1,album=s.album[s.level],stamps=s.stamps[s.level],total=totals[s.level]
 // 拾信当场入柜，复活快照只保留尚未入柜的藏品。用击败后实际拾取的标志还原。
 const picked=s.cacheMask|(stage===3&&s.crabMail&&s.boss?.letterUnlocked?8:0)
 const newCount=count(picked),collected=count(album),medals=1|(s.medals[1]?2:0)|(s.medals[2]?4:0)
 const gear={...s.gear,mods:s.gear?.mods.slice()}
 const modern=gear.scatter!==undefined
 const grade=modern?score:oldScore
 return {v:modern?5:3,rules:modern?completionRules:oldRules,gameVersion:s.gameVersion,id,finishedAt,chapter:stage>10?3:stage>5?2:1,stage,
   ...(modern?{guns:s.guns.slice()}:{}),
   mode:s.challenge?'challenge':'normal',gear,preview:!!(s.previewRun||s.previewBoss||s.gatePreview||s.dockPreview||s.replay),
   elapsedMs:ms(s.elapsed),towerMs:ms(s.approachTime||0),bossMs:ms(s.boss?.time||0),parMs:s.route.par*1000,
   medals,stamps,noHit:!!s.medals[2],onTime:!!s.medals[1],
   total,picked,newCount,album,collected,score:grade(stamps,collected,total),runScore:grade(medals,newCount,total),
   mapPercent:s.exploration?s.exploration.percent():null,arrivalAir:Math.round(s.arrivalAir*100)/100,
   hits:s.hits,kills:s.kills,revives:s.revives,towerRevives:s.approachRevives,retries:s.retries,dashes:s.dashes,
   nets:s.nets,bubbles:s.bubbles,tanks:s.tanks,salvaged:s.salvaged,fired:s.fired,shots:s.shotCounts.slice(),
   untrackedShots:s.fired-s.shotCounts.reduce((a,b)=>a+b,0),
   criticals:s.criticals,damage:s.damageDealt,bossDamage:s.bossDamage}
}
const counters=['hits','kills','revives','towerRevives','retries','dashes','nets','bubbles','tanks','salvaged','fired','untrackedShots','criticals','damage','bossDamage']
const fields=['v','rules','gameVersion','id','finishedAt','chapter','stage','elapsedMs','towerMs','bossMs','parMs',
 'medals','stamps','noHit','onTime','total','picked','newCount','album','collected','score','runScore','mapPercent','arrivalAir','shots',...counters]
const gearFields=[...fields,'mode','gear','preview']
// v2 按旧版八项校验离线待传局。v3 严格要求十三项，不能省略部分倍率冒充标准挑战。
const gearRules=r=>r.v===2&&r.rules===sharedWeaponRules||r.v===3&&r.rules===oldRules||
 r.v===4&&(r.rules===rules||r.rules===(extraRules[r.stage]||rules))||r.v===5&&r.rules===completionRules
// 校验档案内部一致性，不据此授予公开榜资格。合法输入也可能来自脚本。
function validRun(r){
 if(!r||typeof r!=='object'||Array.isArray(r))return false
 const legacy=r.v===1&&r.rules===legacyRules,armed=r.v===4||r.v===5,keys=legacy?fields:armed?[...gearFields,"guns"]:gearFields
 if(!legacy&&(!gearRules(r)||!['normal','challenge'].includes(r.mode)||
    typeof r.preview!=='boolean'||!validGear(r.gear,r.mode==='challenge',r.v===2,armed)))return false
 if(armed&&(!Array.isArray(r.guns)||r.guns.length!==4||r.guns[0]!==0||new Set(r.guns).size!==4||
    !r.guns.every(g=>int(g,r.chapter===1&&r.mode==='challenge'?3:6))))return false
 if(Object.keys(r).length!==keys.length||!keys.every(k=>Object.prototype.hasOwnProperty.call(r,k))||r.chapter!==(r.stage>10?3:r.stage>5?2:1)||
    !validId(r.id)||!int(r.finishedAt,Number.MAX_SAFE_INTEGER)||!r.finishedAt||
    typeof r.gameVersion!=='string'||!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(r.gameVersion)||
    !int(r.stage,armed?goals.length:5)||!r.stage||r.parMs!==goals[r.stage-1]*1000)return false
 const tower=r.stage===5,boss=tower||[3,8,10,14,18].includes(r.stage)
 const total=totals[r.stage-1]-Number(r.rules===rules&&!!extraRules[r.stage]),mask=(1<<total)-1
 if(!int(r.elapsedMs,86400000)||!r.elapsedMs||!int(r.towerMs,r.elapsedMs)||!!r.towerMs!==tower||
    !int(r.bossMs,86400000)||!!r.bossMs!==boss||!counters.every(k=>int(r[k]))||
    r.revives>2||r.towerRevives>r.revives||(!tower&&r.towerRevives)||(!boss&&(r.retries||r.bossDamage))||
    r.damage<r.bossDamage||!Array.isArray(r.shots)||r.shots.length!==4||![0,1,2,3].every(i=>int(r.shots[i]))||
    r.shots.reduce((a,b)=>a+b,r.untrackedShots)!==r.fired||!Number.isFinite(r.arrivalAir)||r.arrivalAir<0||r.arrivalAir>100||
    !(r.mapPercent===null||int(r.mapPercent,100)))return false
 const clean=!r.hits&&!r.revives&&!r.retries
 const timed=(tower?r.towerMs:r.elapsedMs)<=r.parMs&&!(tower?r.towerRevives:r.revives)
 if(r.noHit!==clean||r.onTime!==timed||r.medals!==(1|(timed?2:0)|(clean?4:0))||
    !int(r.stamps,7)||(r.stamps&r.medals)!==r.medals||r.total!==total||!int(r.picked,mask)||
    !int(r.album,mask)||(r.picked&r.album)!==r.picked||r.newCount!==count(r.picked)||r.collected!==count(r.album))return false
 const grade=r.v===5?score:oldScore
 return r.score===grade(r.stamps,r.collected,total)&&r.runScore===grade(r.medals,r.newCount,total)
}
// 只认整关成绩。即使进塔后的复活不影响限时邮戳，仍不得刷新挑战纪录。
function challengeEligible(r){
 return gearRules(r)&&r.mode==='challenge'&&r.preview===false&&validGear(r.gear,true,r.v===2)&&
   r.revives===0&&r.retries===0&&r.untrackedShots===0&&
   r.bossDamage===(bosses[r.stage-1]?.hp||0)
}
const best=(old,time)=>old&&time?Math.min(old,time):old||time||0
function currentStats(stats){
 if(!stats)return stats
 // 不重写旧局数据。用本版收藏总数重新计算所有历史关卡，包含未重玩的关卡。
 const stages=totals.map((total,i)=>{
   const row=stats.stages?.[i]
   if(!row)return null
   return {...row,score:score(row.stamps|1,count(row.album||0),total)}
 })
 const perfectStages=stages.filter(row=>row?.score===100).length
 return {...stats,stages,perfectStages,score:Math.round(stages.reduce((sum,row)=>sum+(row?.score||0),0)/stages.length)}
}
function addRun(stats,r){
 const stages=goals.map((_,i)=>stats?.stages?.[i]||null),i=r.stage-1,a=stages[i]||{}
 const album=(a.album||0)|r.album,stamps=(a.stamps||0)|r.stamps,collected=count(album)
 const full=r.newCount===r.total,assisted=!!(r.revives||r.retries)
 const challenge=challengeEligible(r),normal=r.v===1||r.mode==='normal'&&!r.preview
 stages[i]={clears:(a.clears||0)+1,album,stamps,collected,
   bestNormalMs:best(a.bestNormalMs??a.bestMs,normal?r.elapsedMs:0),
   bestChallengeMs:best(a.bestChallengeMs,challenge?r.elapsedMs:0),
   challengeClears:(a.challengeClears||0)+Number(challenge),
   bestRunScore:Math.max(a.bestRunScore||0,score(r.medals,r.newCount,totals[i])),lastAt:Math.max(a.lastAt||0,r.finishedAt),
   bestMs:best(a.bestMs,r.elapsedMs),bestTowerMs:best(a.bestTowerMs,r.towerMs),bestBossMs:best(a.bestBossMs,r.bossMs),
   bestNoHitMs:best(a.bestNoHitMs,r.noHit?r.elapsedMs:0),bestUnassistedMs:best(a.bestUnassistedMs,assisted?0:r.elapsedMs),
   bestFullMs:best(a.bestFullMs,full?r.elapsedMs:0),noHitClears:(a.noHitClears||0)+Number(r.noHit),
   onTimeClears:(a.onTimeClears||0)+Number(r.onTime),fullClears:(a.fullClears||0)+Number(full),
   assistedClears:(a.assistedClears||0)+Number(assisted),kills:(a.kills||0)+r.kills}
 const sum=k=>stages.reduce((n,row)=>n+(row?.[k]||0),0)
 return currentStats({clears:sum('clears'),stagesCleared:stages.filter(Boolean).length,
   collected:sum('collected'),noHitClears:sum('noHitClears'),onTimeClears:sum('onTimeClears'),
   kills:sum('kills'),challengeClears:sum('challengeClears'),stages})
}
module.exports={makeRun,validId,validRun,addRun,challengeEligible,validGear,currentStats,score,collectionScore}
