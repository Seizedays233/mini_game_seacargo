'use strict'
const {ends,startOf,chapterOf}=require('./chapters')
const {albums}=require('./collection')
const {bossLevels,enemyThresholds}=require('./archive')
const {enemies:foes}=require('./studio-stats')
const shop=require('./workshop')

// 使用已入档的进度，不计本趟尚未送达的藏品。大厅可传入同一批次的挑战记录。
function progress(s,chapter,logs=shop.stats(s)){
 const stages=[]
 let delivered=0,found=0,relics=0,standard=0,enemies=0,enemyTotal=0,bosses=0,bossTotal=0
 if(Number.isInteger(chapter)&&chapter>=0&&chapter<ends.length){
   for(let level=startOf(chapter);level<=ends[chapter];level++){
     const items=albums[level],mask=s.album[level]
     const row={level,delivered:shop.cleared(s,level),
       found:items.reduce((n,item)=>n+Number(!!(mask&item.bit)),0),relics:items.length,
       standard:logs[level]?.bestChallengeMs>0,locked:level>s.unlocked}
     stages.push(row)
     if(row.delivered)delivered++
     if(row.standard)standard++
     found+=row.found
     relics+=row.relics
   }
   // 同种小怪仅计入图鉴首次出现的章节。初见提示和首领见面记录都不算完成。
   foes.forEach(({level},i)=>{
     if(chapterOf(level)!==chapter)return
     enemyTotal++
     if(s.enemyCounts?.[i]>=enemyThresholds[i])enemies++
   })
   for(const level of bossLevels){
     if(chapterOf(level)!==chapter)continue
     bossTotal++
     if(s.bossRecords?.[level]?.kills>0)bosses++
   }
 }
 const total=stages.length,arrived=total>0&&!stages[0].locked
 const cleared=arrived&&delivered===total,allRelics=arrived&&relics>0&&found===relics
 const complete=cleared&&allRelics&&enemies===enemyTotal&&bosses===bossTotal&&standard===total
 return {arrived,cleared,allRelics,complete,delivered,total,found,relics,enemies,enemyTotal,bosses,bossTotal,standard,stages}
}
module.exports={progress}
