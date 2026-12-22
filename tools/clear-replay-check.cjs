'use strict'
// 回归已有的三段无伤演示，只读项目内固定的操作带。不会接入微信、上传输入或给成绩授信。
// 这三段的开局均为全新藏品柜、跳过教学、固定种子 42，不能拿它代替真实玩家的开局档案。
const assert=require('node:assert/strict')
const {isDeepStrictEqual}=require('node:util')
const create=require('../minigame/core'),{seeded}=require('./balance.cjs')
const {validRun}=require('../minigame/clear-record')
function replay(stage,tape){
 assert(Array.isArray(tape)&&tape.length<=60*300)
 const local={'harbor-v1-open':4,'harbor-v1-last':stage-1,'harbor-v1-guide':'off','harbor-v1-intros':14,'harbor-v1-hints':65535}
 const g=create({read:k=>local[k],write:(k,v)=>local[k]=v,random:seeded(42)})
 const actions=new Map([['begin',0],['move',2],['aim',3],['choose',1],['dash',0],['off',0],['reloadGun',0],['understood',0]])
 let prev=-1,last='',intervals=0,periodic=0
 for(const [tick,frame] of tape.entries()){
   assert(Array.isArray(frame)&&frame.length<=12)
   for(const [key,...args] of frame){
     assert(actions.get(key)===args.length&&args.every(Number.isFinite))
     if(key==='move'){
       const direction=args.map(n=>n.toFixed(3)).join(',')
       if(direction!==last){
         if(prev>=0&&tick>prev){
           intervals++
           if((tick-prev)%12===0)periodic++
         }
         prev=tick;last=direction
       }
     }
     g[key](...args)
   }
   g.tick(1/60)
 }
 assert.equal(g.mode,'win')
 const {stats,rows}=JSON.parse(local['harbor-account-clears-guest-head'])
 assert.equal(stats.clears,1)
 assert(validRun(rows[0]))
 return {row:rows[0],intervals,periodic}
}
function differences(recomputed,submitted){
 return Object.keys(recomputed).filter(k=>k!=='finishedAt'&&k!=='id'&&!isDeepStrictEqual(recomputed[k],submitted[k]))
}
for(const [stage,dir] of [[3,'无伤3'],[4,'无伤4'],[5,'无伤全收集']]){
 const {tape}=require('../测试/'+dir+'/tape.json')
 const {row,intervals,periodic}=replay(stage,tape)
 const check=replay(stage,tape)
 assert.deepEqual(differences(check.row,row),[])
 assert.equal(row.stage,stage);assert.equal(row.noHit,true);assert.equal(row.runScore,100)
 assert.equal(row.newCount,stage===3?4:3)
 // 仅更改计时而各字段仍自洽的成绩，通过格式检查后仍应被输入复算识别。
 const field=stage===5?'towerMs':'elapsedMs'
 const fast={...row,[field]:row[field]-10000}
 assert(validRun(fast));assert.deepEqual(differences(check.row,fast),[field])
 console.log('PASS 1-'+stage,field,row[field],'ms','减去 10 秒的报告未通过复算','200ms 整数倍的转向间隔',periodic+'/'+intervals)
}
