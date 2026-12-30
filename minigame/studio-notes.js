'use strict'
const {editor}=require('./studio-copy')
const {weapons}=require('./arsenal')
const {weapons:stats}=require('./studio-stats')
// 数据面板独立生成伤害、容量等数字。正文中的占位词按本次试玩/同步的参数展开。
const keyboard=[
 '按住左键连射，按 R 换弹，打空自动换弹。',
 '按住左键连射，连续命中同一目标，第三发暴击。',
 '按住左键连射，可贯穿多个敌人。',
 '按住左键连射，越靠近爆心伤害越高。'
]
const touch=[
 '推满右摇杆连射，点「换弹」或打空自动换弹。',
 '推满右摇杆连射，连续命中同一目标，第三发暴击。',
 '推满右摇杆连射，可贯穿多个敌人。',
 '推满右摇杆连射，越靠近爆心伤害越高。'
]
const both=['每发{弹数}颗弹丸，越近命中越多。','停火 {蓄满} 秒蓄满，连射按最低伤害。','碰墙折返，横移可引导回程。']
weapons.forEach((name,i)=>{
 const edit=editor('图鉴',name,'weapon',i,'book.weapon.'+i,[0,0,1,1,5,5,5][i],{section:'武器说明'})
 if(i<4){
   keyboard[i]=edit('desktop','键鼠操作',keyboard[i],26)
   touch[i]=edit('mobile','触屏操作',touch[i],26)
 }else{
   const hint=i===4?'用 {弹数} 自动显示每发弹丸数。':i===5?'用 {蓄满} 自动显示蓄力秒数。':''
   const text=edit('description','图鉴说明',both[i-4],26,{hint})
   keyboard[i]=touch[i]=text.replace(/\{弹数\}/g,stats[4].pellets===9?'九':stats[4].pellets).replace(/\{蓄满\}/g,stats[5].chargeTime)
 }
})
const items=[
 ['氧气瓶','沿途、清场后和侧舱内都可能找到。'],
 ['氧气气泡','气泡越大补氧越多，持枪敌人额外 +1%。'],
 ['小兵气泡','首领战中击败小兵掉落，15 秒内拾取。'],
 ['爆炸桶','受到攻击后引爆，对范围内的单位造成爆炸伤害。']
].map(([name,desc],i)=>editor('图鉴',name,'item',i,'book.item.'+i,[0,0,2,2][i])('description','图鉴说明',desc,26,{section:'道具说明'}))
const call=editor('台词','2-4 倒影盐湖','scene',8,'talk.lure',8,{section:'诱灯伏击'})
const telegram={
 keyboard:call('desktop','阿波 · 键鼠急报','快闪开！按空格冲刺！',13),
 touch:call('mobile','阿波 · 触屏急报','快闪开！点冲刺！',13),
 safe:call('safe','投递员 · 躲开','呼……好险！',6),
 report:call('report','阿波 · 事后提醒','那盏灯是陷阱！下次记得闪开！',17)
}
module.exports={keyboard,touch,items,telegram}
