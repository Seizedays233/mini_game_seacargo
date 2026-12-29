'use strict'
const teaArt=require('./tea-art')
const {labels,startOf}=require('./chapters')
const {chapterLimit}=require('./rogue')
const teaStart=startOf(2),from=chapterLimit(teaStart-1),to=chapterLimit(teaStart)
// featureBits 的 4 留给第一章开场的已读记录（core.js）。
// 每一项只对应一个新规则。bit 在所有版本中保持唯一，新增提示依次排队。
// 弹框先说生效范围和变化结果。数值变化用前后对比，省去计算过程和原有规则。
const changes=[
 {bit:1,chapter:3,scope:'从第三章起',title:'等级上限提升',from,to,unit:'级'},
 {bit:2,chapter:3,levels:[13,17],title:'首领护甲',illustrate:armor,
   detail:'护甲全碎，伤害翻倍',lines:['每出一招碎一段，转阶段时恢复。','青色护罩合拢时，挡住所有攻击。']}
]
function pending(s){
 if(!s.rogue||s.challenge||s.replay||s.previewBoss||s.mode!=='ready')return null
 const bits=Number(s.account.load('featureBits'))||0
 return changes.find(item=>item.chapter===s.route.chapter.id&&(!item.levels||item.levels.includes(s.level))&&!(bits&item.bit))||null
}
function acknowledge(s,item){
 if(!item||pending(s)!==item)return
 s.account.save('featureBits',(+s.account.load('featureBits')||0)|item.bit)
 s.account.flush()
}
// 直接使用战斗中的护甲弧线。剪影保留正式出场的悬念。
function armor(c,ui,t,level){
 const big=level===17,art=teaArt(c),k=big?.37:.5
 const n=Math.min(4,Math.floor(t%4.8/.8))
 c.save()
 c.translate(-82,148)
 ui.ring(0,0,35,'#29516a','#497e8e',1)
 c.scale(k,k)
 art.boss({x:0,y:0,big,tea:level,silhouette:true,phase:1,active:true,state:'fight',dealtCasts:n},t)
 c.restore()
 for(let j=0;j<4;j++){
   const x=-20+j*31
   ui.box(x,133,25,10,5,j<n?'#173549':'#83ffdc','#487889',1)
 }
 ui.label(n?'剩余 '+(4-n)+' 段':'护甲完整',39,161,14,n===4?'#ffd064':'#fff7df',true)
}
function draw(c,ui,item,centerY,t,level){
 const {box,ring,line,label,gradient,register}=ui
 const night='#062337',cream='#fff7df',gold='#ffd064',mint='#70f5d4'
 const lines=item.lines||[],detailHeight=item.detail?33:0
 const buttonY=206+detailHeight+22*lines.length,height=buttonY+77
 const rise=Math.max(0,1-t/.28),y=centerY-height/2+24*rise*rise
 c.save()
 c.translate(195,y)
 box(-169,0,338,height,24,gradient(0,height,'#15556c','#031c32'),gold,2.5)
 box(-162,7,324,height-14,20,null,'#438698',1)
 for(const d of [-1,1]){
   for(const j of [21,height-21]){
     ring(147*d,j,4.5,'#ed9826',night,1.5);line(147*d-2,j+1,147*d+2,j-1,cream,1.3)
   }
   line(d*(item.scope?55:83),43,d*123,43,'#51b9bc',1.5)
 }
 label(item.scope||labels[item.chapter-1]+'  ·  普通航程',0,43,15,mint,true)
 label(item.title,0,80,27,cream,true)
 box(-139,108,278,78,15,'#051d34','#508392',1.5)
 if(item.illustrate)item.illustrate(c,ui,t,level)
 else if(item.highlight)label(item.highlight,0,146,22,gold,true)
 else{
   label(item.from+' '+item.unit,-83,146,22,'#a9c9d6',true)
   for(const x of [-14,-4,6]){
     line(x,137,x+8,146,mint,3);line(x+8,146,x,155,mint,3)
   }
   label(item.to+' '+item.unit,79,145,34,gold,true)
 }
 if(item.unit)for(let i=0;i<3;i++){
   const x=(i-1)*22,a=.75+.18*Math.sin(t*4-i)
   c.save();c.translate(x,109);c.scale(a,a)
   c.beginPath()
   for(let j=0;j<10;j++){
     const theta=j*Math.PI/5-Math.PI/2,r=j%2?4.8:10.7
     c.lineTo(r*Math.cos(theta),r*Math.sin(theta))
   }
   c.closePath();c.fillStyle=gold;c.fill();c.restore()
 }
 if(item.detail)label(item.detail,0,212,17,gold,true)
 lines.forEach((row,i)=>label(row,0,209+detailHeight+22*i,Math.min(14.5,302/row.length),cream,i===2))
 box(-132,buttonY,264,52,15,gradient(buttonY,52,'#97ffe8','#39dcb8'),'#afffe5',1.5)
 label('知道了',0,buttonY+26,19,night,true)
 c.restore()
 register('featureOK',63,y+buttonY,264,52)
}
module.exports={pending,acknowledge,draw,changes}
