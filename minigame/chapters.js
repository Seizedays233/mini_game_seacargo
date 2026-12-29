'use strict'
// 全局索引是档案的稳定键。每章内序号、升级额度和接驳位置单独计算。
const ends=[4,9,17]
const labels=['第一章','第二章','第三章']
const chapterOf=level=>ends.findIndex(last=>level<=last)
const startOf=chapter=>chapter?ends[chapter-1]+1:0
const localIndex=level=>level-startOf(chapterOf(level))
const isLast=level=>ends.includes(level)
const hasTransit=level=>level<10||level===13||level===15
const stageCount=ends[ends.length-1]+1
module.exports={ends,labels,chapterOf,startOf,localIndex,isLast,hasTransit,stageCount}
