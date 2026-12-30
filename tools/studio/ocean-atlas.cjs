'use strict'
// 海面分区与各地局部坐标分开存。扩展总图时，只需重定位海域边界和海名。
// zone 的单位是整幅海面图的百分比。相邻海域反向复用同一条界线，避免点击盲区。
const north=[[0,11],[15,14],[29,19],[42,24],[48,30]]
const east=[[48,30],[45,43],[38,53],[34,70],[31,82],[24,88]]
const west=[[24,88],[19,77],[22,62],[15,53],[7,49],[0,48],[0,11]]
const iceEdge=[[48,30],[61,20],[76,13],[89,16],[100,14]]
const reefEdge=[[38,53],[54,56],[68,48],[79,49],[89,42],[100,41]]
const south=[[24,88],[25,94],[32,100]]
const reverse=points=>points.slice().reverse()
const outline=(first,...lines)=>first.concat(...lines.map(a=>a.slice(1)))
// mark 与 label 是本海域剖面内的地标中心、文字锚点。测深值仅用于世界设定。
const site=(id,mark,label)=>({id,mark,label})
const seas=[
 {id:'qingyu',name:'青屿海',nameAt:[26,39],maxDepth:7280,
  zone:outline(north,east,west).slice(0,-1),
  note:'邮船从西岸的青屿港出发。沿岛链往南，浅滩突然收窄，海底一直陷到双裂海渊。',
  sites:[
    site('harbor',[14.3,12.1],[16,5.5]),site('trench',[17.6,45],[25.5,40]),
    site('kiln',[77.5,31.8],[69,27]),site('shoals',[78,11.7],[71,5.5]),
    site('whalefall',[48.5,67.8],[48.5,60]),site('hadal',[83.8,85.7],[74,80])
  ]},
 {id:'frost',name:'北冕冰海',nameAt:[49,12],maxDepth:2870,
  zone:[[0,0],[100,0],...outline(reverse(iceEdge),reverse(north))],
  note:'北风把浮冰推向冰架。冰下有一股终年往西的暖流，漂流瓶都在尽头的洞里靠岸。',
  sites:[site('bottle',[16,72],[27,63])]},
 {id:'chime',name:'风铃海',nameAt:[78,29],maxDepth:940,
  zone:[...outline(iceEdge,[[100,14],[100,41]],reverse(reefEdge)),east[1]],
  note:'群岛围出一片宽阔的浅滩。潮水一天两次穿过林间，整片树屋会从东到西依次响起来。',
  sites:[site('bells',[18,38],[30,32])]},
 {id:'mist',name:'雾礁海',nameAt:[11,68],maxDepth:4560,
  zone:[[0,48],...reverse(west).slice(2),...south.slice(1),[0,100]],
  note:'雾里的礁石把老船队留在了这里。海面上已经找不到航标，水下却还有亮着灯的舷窗。',
  sites:[site('bazaar',[82,45],[70,38])]},
 {id:'ember',name:'赤脊海',nameAt:[73,75],maxDepth:9360,
  zone:[...reefEdge,[100,100],...outline(reverse(south),reverse(east.slice(2))).slice(0,-1)],
  note:'两列海山之间，热泉沿裂缝冒上来。邮差用工坊的锤声辨方向，越过山脊就听不到了。',
  sites:[site('forge',[64,49],[55,40])]}
]
// 候选邮路只串联勘探记录，不参与关卡编号、布防与章节解锁。
const trails=[
 ['两声铃响','听完盐湖边的回声，搭深潜邮艇顺着南流去鲸落原。渡船等着把逆流漂来的那只瓶子送回鲸骨驿。',['听雪台','回声岬','脊骨渡','兜瓶湾','鲸骨驿']],
 ['缺口茶碗','碗沿的梅花在试漏时还好好的。跟着回程缆车去磨坊，看看这些花是在哪一站消失的。',['过水瓷架','空车尾站','碎瓷磨坊']],
 ['铃声送错了门','给调铃铺送一篮新铃。穿过小鳐排队的礁口，赶在换潮前搭上去风铃海的渡船。',['洗鳐礁','绳结渡口','藤篮升降台','调铃铺']],
 ['沉船的邮戳','带着冰窟里的旧戳乘邮艇南下，对照船长的日志，找到最后一袋信的收件人。',['旧戳冰窟','归瓶灯阶','船长室舷窗','补帆铺','夜舱']],
 ['两只铜环','从新泉眼旁的工坊装船，沿山脊把小灯圈送到西谷。大密封环得绕回谷口，由东边的耐压钟接走。',['移炉轨道','铜锤台','淬铜池','补灯铺','耐压钟泊位']]
].map(([name,brief,stops])=>({name,brief,stops}))
function world(project,data){
 const base=require('./world-data.cjs').world(project,data)
 return {...base,seas,trails}
}
module.exports={world}
