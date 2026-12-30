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
 ui.ring(0,0,35,ui.gradient(-35,70,'#0c3657','#246788'),'#508ca0',1.2)
 c.scale(k,k)
 art.boss({x:0,y:0,big,tea:level,silhouette:true,phase:1,active:true,state:'fight',dealtCasts:n},t)
 c.restore()
 const armorGlass=ui.gradient(132,13,'#c8ffef','#1cc79f')
 for(let j=0;j<4;j++){
   const x=-20+j*31
   ui.box(x-1,132,27,13,6,'#081932','#37627f',1)
   if(j>=n){
     ui.box(x,133,25,11,5,armorGlass)
     ui.line(x+5,135,x+15,135,'#efffff',1.4)
   }
 }
 ui.label(n?'剩余 '+(4-n)+' 段':'护甲完整',39,161,14,n===4?'#ffd064':'#fff7df',true)
}
// 两封通知都以邮局徽记压住上沿，图案与文字保持独立。
function stamp({box,ring,line,gradient}){
 const ink='#041a33'
 ring(0,3,21,gradient(-18,42,'#fff4bc','#e48119'),ink,2.3)
 ring(0,3,17.5,gradient(-15,35,'#ff674c','#b51d34'),ink,1.6)
 box(-12,-5,24,16,3,'#fff4cf',ink,1.3)
 line(-11,10,0,1,'#de9e59',1.2);line(11,10,0,1,'#de9e59',1.2)
 line(-11,-3,0,5,ink,1.3);line(11,-3,0,5,ink,1.3)
 ring(0,5,2.8,'#ee402f',ink,1.1)
}
function draw(c,ui,item,centerY,t,level){
 const {box,ring,line,label,gradient,register}=ui
 const skin=ui.skin||require('./harbor-ui').skin(c,ui)
 const night='#062337',cream='#fff7df',gold='#ffd064',mint='#70f5d4'
 const lines=item.lines||[],detailHeight=item.detail?33:0
 const buttonY=206+detailHeight+22*lines.length,height=buttonY+77
 const rise=Math.max(0,1-t/.28),y=centerY-height/2+24*rise*rise
 c.save()
 c.translate(195,y)
 skin.frame(-169,0,338,height,24)
 stamp(ui)
 for(const d of [-1,1]){
   const x=d*(item.scope?55:83)
   line(x,43,d*123,43,'#62b9c8',1.1)
   ring(x,43,2.4,mint)
 }
 label(item.scope||labels[item.chapter-1]+'  ·  普通航程',0,43,15,mint,true)
 label(item.title,0,77,27,cream,true)
 box(-140,109,280,79,15,'#4f89a2')
 box(-139,108,278,78,15,gradient(108,78,'#041a33','#0e3651'),'#02162e',2)
 if(item.illustrate)item.illustrate(c,ui,t,level)
 else if(item.highlight)label(item.highlight,0,146,22,gold,true)
 else{
   label(item.from+' '+item.unit,-83,146,22,'#b8dce7',true)
   for(let i=0;i<3;i++){
     const x=-14+i*10,k=['#289994','#51d8bb',mint][i]
     line(x,137,x+8,146,k,3);line(x+8,146,x,155,k,3)
   }
   label(item.to+' '+item.unit,79,145,34,gradient(125,36,'#fff4bf','#ffbb3c'),true)
 }
 if(item.unit)for(let i=0;i<3;i++){
   const x=(i-1)*22,a=.75+.18*Math.sin(t*4-i)
   c.save();c.translate(x,109);c.scale(a,a)
   c.beginPath()
   for(let j=0;j<10;j++){
     const theta=j*Math.PI/5-Math.PI/2,r=j%2?4.8:10.7
     c.lineTo(r*Math.cos(theta),r*Math.sin(theta))
   }
   c.closePath();c.lineWidth=3;c.lineJoin='round';c.strokeStyle=night;c.stroke()
   c.fillStyle=gradient(-10,20,'#fffcc3','#ffac24');c.fill();c.restore()
 }
 if(item.detail)label(item.detail,0,212,17,gold,true)
 lines.forEach((row,i)=>label(row,0,209+detailHeight+22*i,Math.min(14.5,302/row.length),cream,i===2))
 skin.key(-132,buttonY,264,52,'mint',15)
 label('知道了',0,buttonY+26,19,night,true)
 c.restore()
 register('featureOK',63,y+buttonY,264,52)
}
module.exports={pending,acknowledge,draw,changes}
