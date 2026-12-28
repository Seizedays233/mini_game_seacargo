'use strict'
// index = 原武器编号；一枚三星印记投入某一列，该列沿自己的路径进化。
// 同一把枪最多进阶三次，专精单线或混搭均可。
// 选卡的两行分别说明本次变化和触发方式。创作台继续读取合并后的 desc。
const {weapons}=require('./studio-stats')
const pellets=weapons[4].pellets
const choices=[
 [
  ['齐射',
   ['多钉多福','每枪 1 → 3 枚铆钉','两侧各加 1 枚，伤害各 45%'],
   ['五金批发','每枪 3 → 5 枚铆钉','4 枚侧钉各造成 45% 伤害'],
   ['漫天飞钉','每枪 5 → 7 枚铆钉','侧钉伤害从 45% 提至 55%']],
  ['爆破',
   ['拆迁许可','主钉打中敌人就爆炸','爆心追加 45% 伤害'],
   ['连环事故','爆心伤害 45% → 70%','炸死敌人可再炸 1 次'],
   ['全港施工','爆心伤害 70% → 95%','炸死敌人最多再炸 3 次']],
  ['穿透',
   ['一穿到底','一枚钉最多打中 3 个敌人','射程增加 20%'],
   ['越挫越勇','每钉最多击中 3 → 5 人','每穿过 1 人，伤害再加 25%'],
   ['施工绕行','每钉最多击中 5 → 7 人','主钉撞墙还能反弹 1 次']]
 ],[
  ['齐射',
   ['左右开工','每枪 1 → 2 发','左右交替加射 1 发，伤害 50%'],
   ['三班倒','每枪 2 → 3 发','两侧各射 1 发，伤害各 50%'],
   ['包夹派送','每枪 3 → 5 发','两侧各射 2 发，伤害各 50%']],
  ['爆破',
   ['火药邮票','每 4 枪打出 1 发爆弹','爆心追加 75% 伤害'],
   ['连环邮票','4 枪 1 爆 → 3 枪 1 爆','爆心追加伤害 75% → 95%'],
   ['隔日必达','3 枪 1 爆 → 2 枪 1 爆','爆心追加伤害 95% → 115%']],
  ['加速',
   ['越打越快','按住开火，越打越快','连射 8 发后射速提高 30%'],
   ['热机提速','射速上限 +30% → +55%','连射到第 8 发起可穿透 1 人'],
   ['全速运转','射速上限 +55% → +80%','连射到第 8 发起可穿透 3 人']]
 ],[
  ['分裂',
   ['开箱有礼','首个目标背后飞出 2 枚碎片','每枚造成 36% 伤害'],
   ['礼上加礼','首次命中分裂 2 → 4 枚碎片','向前散开，每枚伤害 36%'],
   ['整箱签收','首次命中分裂 4 → 6 枚碎片','每枚碎片还能穿透 1 人']],
  ['连锁电',
   ['重点关照','每次命中再电 1 名附近敌人','电击造成 35% 伤害'],
   ['顺藤摸瓜','每次命中串联 1 → 2 名敌人','首次电击造成 35% 伤害'],
   ['全员点名','每次命中串联 2 → 3 名敌人','首次电击伤害 35% → 50%']],
  ['反弹',
   ['墙面施工','撞墙后反弹 1 次','反弹后能再打中同一敌人'],
   ['二次返工','撞墙反弹 1 → 2 次','每次反弹后伤害再加 10%'],
   ['三次验收','撞墙反弹 2 → 3 次','每次反弹后伤害再加 15%']]
 ],[
  ['齐射',
   ['邻里纠纷','每枪 1 → 3 枚声波弹','两侧小弹各造成 52% 伤害'],
   ['左右邻居','两侧小弹射程 70% → 92%','爆炸半径 66% → 80%'],
   ['街坊大会','每枪 3 → 5 枚声波弹','4 枚小弹各造成 52% 伤害']],
  ['余震',
   ['余震','主弹爆炸后原地再震 1 次','余震最高造成 48% 伤害'],
   ['声声不息','主弹余震 1 → 2 次','每次余震最高造成 48% 伤害'],
   ['深海合唱','主弹余震 2 → 3 次','余震半径超过主爆炸范围']],
  ['范围',
   ['巨浪来信','主弹爆炸半径增加 30%','边缘也能打出 25% 伤害'],
   ['低频轰鸣','爆炸半径 +30% → +55%','边缘最低伤害 25% → 35%'],
   ['全港广播','爆炸半径 +55% → +80%','边缘最低伤害 35% → 50%']]
 ],[
  ['弹丸',
   ['热情接待','每枪 '+pellets+' → '+(pellets+4)+' 颗弹丸','散射角度不变，更容易打中'],
   ['加量不加价','每枪 '+(pellets+4)+' → '+(pellets+8)+' 颗弹丸','散射角度不变，弹丸更密'],
   ['满载而归','每枪 '+(pellets+8)+' → '+(pellets+12)+' 颗弹丸','散射角度不变，弹丸更密']],
  ['近战',
   ['贴脸签收','近距离伤害增加 50%','近处同一敌人中 3 颗就爆炸'],
   ['拆封有惊喜','近战增伤 +50% → +75%','近处命中 3 颗，爆炸范围更大'],
   ['贵宾签收','近战增伤 +75% → +100%','近处命中 3 颗，爆炸更强']],
  ['追射',
   ['双管齐下','每 3 枪免费再喷 1 枪','追加射击造成 70% 伤害'],
   ['隔单加急','每 2 枪免费再喷 1 枪','追加射击造成 70% 伤害'],
   ['买一送一','每枪免费再喷 1 枪','追加射击造成 70% 伤害']]
 ],[
  ['分流',
   ['双极分流','蓄力达到 50% 时多射 2 束','每束造成 45% 伤害'],
   ['四极分流','蓄力过半多射 2 → 4 束','每束造成 45% 伤害'],
   ['全向放电','侧向电流从 4 束增加到 6 束','蓄力门槛 50% → 25%']],
  ['连锁电',
   ['电量共享','命中再电 1 名附近敌人','电击造成 58% 伤害'],
   ['串联供电','每次命中串联 1 → 3 名敌人','首次电击造成 58% 伤害'],
   ['潮汐电网','每次命中串联 3 → 5 名敌人','电弧能跳到更远的敌人身上']],
  ['蓄力',
   ['备用电池','每枪至少有 20% 蓄力','按住连射也能触发'],
   ['应急电源','最低蓄力 20% → 40%','蓄满后可穿透 4 名敌人'],
   ['移动电站','最低蓄力 40% → 60%','满蓄命中再炸出 35% 伤害']]
 ],[
  ['齐射',
   ['双向包邮','每枪 1 → 2 枚环刃','侧刃也会飞回，伤害为 50%'],
   ['一箭三送','每枪 2 → 3 枚环刃','两侧各加 1 枚，伤害各 50%'],
   ['四面来风','每枪 3 → 5 枚环刃','4 枚侧刃各造成 50% 伤害']],
  ['往返',
   ['再跑一趟','主刃往返 1 → 2 趟','回手后沿原方向再飞一次'],
   ['转投他处','主刃往返 2 → 3 趟','回手后自动瞄准附近敌人'],
   ['循环投递','主刃往返 3 → 4 趟','每次回手都重新瞄准敌人']],
  ['拾取',
   ['顺路捎带','环刃飞回来时捎回氧气泡','不用游过去捡'],
   ['一并打包','回程还能捎回敌人掉的弹药','能吸到更远的补给'],
   ['回收总站','带回补给时震伤身边敌人','吸取补给的范围再次扩大']]
 ]
]
// 3 保留集章。4、5 只为已经选过的旧存档保留编号、效果和说明，不再投放。
const joint=[
 ['集章',
  ['集章有礼','本枪打中同一敌人 3 次就炸','爆心追加第 3 击的 90% 伤害'],
  ['加盖快戳','同一敌人每中 3 次就炸','爆心追加伤害 90% → 135%'],
  ['整本兑付','同一敌人每中 2 次就炸','爆心追加伤害 135% → 160%']],
 ['换枪',
  ['交接班','本枪命中盖章，换枪命中引爆','爆心追加盖章那一击的伤害'],
  ['双人派送','盖章后换枪打中同一敌人','爆心追加伤害 100% → 160%'],
  ['连夜转投','盖章后换枪打中同一敌人','爆心追加伤害 160% → 220%']],
 ['首尾弹',
  ['头尾照应','每匣首发和末发再电 2 人','没有其他敌人时补 40% 伤害'],
  ['沿线通电','每匣首尾弹再电 2 → 3 人','单体追加伤害 40% → 65%'],
  ['头等舱','每匣首尾弹再电 3 → 4 人','单体追加伤害 65% → 90%']]
]
// 6 是旧存档中的远投进阶，8 是现在的远投升星。两种编号属于不同列表。
const far=6,farPerk=8,linkStart=7,gated=linkStart+weapons.length,branches=gated+1
const isLink=b=>Number.isInteger(b)&&b>=linkStart&&b<gated
const linkLevel=2,mainStars=6,partnerStars=3
// 普通星和烫金星都只占一颗星。计数而非列表顺序决定实战数值。
const perks=[
 ['火力提升','伤害',15],['快节奏','射速',12],['加长弹匣','弹匣',0],['快手换弹','换弹速度',30],
 ['开门红','满匣首发伤害',60],['压轴快件','末段三分之一伤害',36],
 ['接力投递','换枪首发伤害',70],['冲刺加急','冲刺后首发伤害',90],['远投','去程长度',25]
]
const perksFor=id=>perks.map((_,i)=>i).filter(i=>i!==farPerk||id===6)
const discRange=rank=>Math.round(weapons[6].range*(1+perks[farPerk][2]*rank/100))
function farLayers(g){
 let n=0
 for(const p of g.perks||[])if(p===farPerk)n++
 for(const b of g.evos||[])if(b===far)n++
 return n
}
const discRank=g=>Math.min(3,farLayers(g))
const distanceRoute=['远投',...['跨区投递','再远一站','送到天边'].map((name,i)=>
 [name,'去程 '+discRange(i)+' → '+discRange(i+1)+' 像素','每趟折返点都延后，回程仍追随你'])]
// 每对搭档双向登记，分支编号仍为 7 + 搭档编号，避免旧存档串位。
const short=['铆钉','步枪','穿甲','声爆','霰弹','蓄能','环刃']
const pairs=weapons.map(()=>[])
function pair(a,b,name,left,right){
 for(const [id,partner,[period,action,detail]] of [[a,b,left],[b,a,right]]){
   const tag=short[id]+' × '+short[partner]
   const lead=(period>1?'每 '+period+' 枪，':'')+action
   pairs[id].push({name,tag,rank:1,branch:linkStart+partner,partner,partnerName:short[partner],period,lead,detail,desc:lead+'，'+detail})
 }
}
pair(1,4,'开花弹',
 [4,'主弹命中炸开','爆心追加 200%，向四周射出 12 颗霰弹'],
 [2,'标记击中的敌人','最多锁定 3 个目标，各补射 3 发步枪弹'])
pair(1,2,'双轨快线',
 [5,'两侧加射穿甲弹','双轨贯穿整排，每轨伤害 150%'],
 [2,'双轨跟进扫射','左右各追射 3 发贯穿弹，每发伤害 18%'])
pair(0,3,'定音钉',
 [3,'命中钉下声呐','原地连续震击 3 次，每次伤害 60%'],
 [2,'在爆心钉下声呐','连续震击 3 次，每次伤害为中心的 35%'])
pair(0,6,'回旋炮台',
 [4,'掷出一枚环刃','折返处架起炮台，瞄准近敌连射 3 钉'],
 [2,'在折返点架炮','自动瞄准附近敌人，连射 5 钉'])
pair(5,6,'环形电路',
 [1,'蓄力过半加射电环','去程和回程各放电一次，最多各电 3 人'],
 [1,'主刃往返带电','去程和回程各放电一次，最多各电 3 人'])
const links=id=>pairs[id]
const paired=(id,p)=>!!pairs[id]?.some(o=>o.partner===p)
// 14 与前三条专属路线一样，由持枪编号解释。每把枪只能领一次，前置必须在本枪之前的星位拿到。
// 重复的分支号表示需要该路线的对应阶数。步枪只有从加速Ⅱ起才带穿透。
const followUps=[
 [[1],'碎钉','开箱当心','主钉爆炸时崩出 6 枚碎钉','每枚伤害 40%，不重复打爆心目标'],
 [[2,2],'穿爆','热得烫手','连射第 8 发起，穿透时爆炸','首个命中点追加 80% 范围伤害'],
 [[2],'校准','地址纠错','反弹时改瞄最近的敌人','剩余射程内可再打中同一目标'],
 [[1],'追震','回声点名','追震 160 像素内近敌，优先换人','锁定位置后爆发，爆心伤害 60%'],
 [[0],'侧射','左右开弓','每 2 枪向两侧各补 3 颗','每颗伤害 55%，不消耗额外弹药'],
 [[2],'回充','押金退还','满蓄主弹命中，蓄力补至 65%','每发限一次，长按连射也能用'],
 [[],'追投','顺路再送','接回主刃时追击 150 像素内近敌','小刃往返各造成 55% 伤害']
]
function available(id,evos,perks){
 if(evos.includes(gated))return false
 if(id===6)return perks.includes(farPerk)||evos.includes(far)
 const [requires]=followUps[id]
 return evos.filter(b=>b===requires[0]).length>=requires.length
}
function followUp(id,evos,perks){
 const [requires,tag,name,lead,detail]=followUps[id]
 const branch=requires[0],rank=requires.length
 const row=choices[id][branch]
 const condition=id===6?'升星「远投」至少 1 层':row[0]+['','Ⅰ','Ⅱ','Ⅲ'][rank]+' · '+row[rank][0]
 return {branch:gated,rank:1,requires:requires.slice(),...(id===6?{requirePerk:farPerk}:{}),condition,eligible:available(id,evos,perks),
   tag,name,lead,detail,desc:lead+'，'+detail}
}
function standard(id,evos=[],perks=[]){
 const pool=[0,1,2,3]
 if(available(id,evos,perks))pool.push(gated)
 return pool
}
function allStandard(id){return [...standard(id),gated]}
function unlocked(levels,id,p){
 return paired(id,p)&&levels?.[id]>=linkLevel&&levels?.[p]>=linkLevel
}
function ready(id,p,{slots,levels,stars}){
 return unlocked(levels,id,p)&&slots.includes(id)&&slots.includes(p)&&stars[id]>=mainStars&&stars[p]>=partnerStars
}
function validRoutes(id,evos,slots,stars,perks=[]){
 return evos.every((b,i)=>{
   if(!Number.isInteger(b)||b<0||b>=branches)return false
   if(b===gated){
     // 烫金星最多有两项属性。给后面的每星至少留一项，不能用末段才获得的远投倒推前置。
     const n=(i+1)*3,limit=Math.min(n*2,perks.length-Math.max(0,(stars?.[id]||0)-n))
     return available(id,evos.slice(0,i),perks.slice(0,Math.max(0,limit)))
   }
   if(b<linkStart)return b!==far||id===6
   const p=b-linkStart
   return (i+1)*3>=mainStars&&p!==id&&slots.includes(p)&&stars[p]>=partnerStars&&evos.indexOf(b)===i
 })
}
function ranks(evos=[]){
 const result=Array(branches).fill(0)
 for(const branch of evos)if(Number.isInteger(branch)&&branch>=0&&branch<branches)result[branch]++
 return result
}
function evolutions(id,evos=[],perks=[]){
 const levels=ranks(evos)
 const rows=choices[id].concat(joint,id===6?[distanceRoute]:[]).map((group,i)=>{
   const rank=Math.min(3,1+levels[i]),[name,lead,detail]=group[rank]
   return {name,desc:lead+'，'+detail,lead,detail,tag:group[0],rank,branch:i}
 })
 for(const o of links(id))rows[o.branch]=o
 rows[gated]=followUp(id,evos,perks)
 return rows
}
function counts(g){
 const out=Array(perks.length).fill(0)
 if(g.perks)for(const p of g.perks)out[p]++
 else for(let j=0;j<g.stars;j++)out[j%3]++
 return out
}
function validPerks(g,id){
 return g.perks===undefined||(Array.isArray(g.perks)&&g.perks.length>=g.stars&&g.perks.length<=g.stars*2&&
   g.perks.every(p=>Number.isInteger(p)&&p>=0&&p<perks.length&&(p!==farPerk||id===6))&&
   counts(g).every(n=>n<=3)&&(id!==6||farLayers(g)<=3))
}
module.exports={evolutions,ranks,branches,perks,perksFor,counts,validPerks,standard,allStandard,gated,isLink,links,paired,linkStart,far,farPerk,discRange,discRank,unlocked,ready,validRoutes,mainStars,partnerStars,linkLevel}
