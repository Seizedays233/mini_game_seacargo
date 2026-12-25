'use strict'
// 她把修塔听成了嫌她暗。直到交班，心里惦记的仍是礁外那艘船。
const lines={
  enter:['修灯？','谁说我不亮了？'],
  laser:['让一让！','我得照到礁外！'],
  miss:['躲得倒挺快。','……没晃着吧？'],
  phase2:['刚才那一下……','我就眨了个眼！'],
  rage:['船还在礁外呢！','我这儿不能暗！'],
  defeat:['你去点吧。','等它亮了，我再歇。']
}
const spans={enter:2.8,laser:1.55,miss:2.5,phase2:2.75,rage:2.65,banter:2.55}

// 前两阶段还会争辩亮不亮，最后一段只顾着船和眼前的邮差。
const boasting=[
  ['哪儿暗了？','你指给我瞧瞧。'],
  ['瞧瞧你那影子，','多清楚！'],
  ['隔壁晒海带的，','还嫌我太亮呢！']
]
const volleys=[...boasting,
  ['往回游！','我给你照着路。'],
  ['我都照了六年了，','还差这一晚？'],
  ['别扑腾了！','灯影都让你搅碎了。']
]
const lightning=[
  ['脚底下！','光看着我干吗？'],
  ['别往亮处游！','……就这回。'],
  ['快躲开呀！','我怎么还得操这份心。']
]
const banter=[...volleys,...lightning,
  ['你怎么也爱','往我身后钻啊？'],
  ['慢点儿，别磕着！','……谁让你过去了？'],
  ['哎哟！','……没暗吧？']
]
require('./studio-copy').combat(4,lines,banter)
function matches(id,b,s){
 if(b.phase===3&&id<boasting.length)return false
 if(id<volleys.length)return b.strike===1&&!b.flight
 if(id<volleys.length+lightning.length)return b.flight===1&&b.hazards[0]?.kind==='blast'
 if(id===banter.length-3)return s.p.y>b.y+36
 if(id===banter.length-2)return s.p.dash>0
 return b.flash>0
}

// 遇到灯母可读小传和档案。击败后小传末尾可读后记，拾取夜灯才解锁底座中的申请单。
const file={
  role:'塔下住户',tags:['好胜','护短','嘴硬'],
  story:[
    '灯母从小就教孩子们如何辨认回家的路。',
    '“要是走散了，就往海里最亮的地方游。”',
    '“那要是有别的东西比妈妈还亮呢？”',
    '“那妈妈就再亮一点。”',
    '后来，港务局收到了一份',
    '三号航标塔的维修申请。',
    '故障描述　塔灯熄灭。',
    '补充说明　不影响照明。'
  ],
  facts:[
    ['住址','三号航标塔下，最亮的那家'],
    ['邻居的评价','晚上晾的海带，早上就干了'],
    ['最讨厌的话','“怎么比昨天暗了点？”'],
    ['兼职','给夜航的船指路'],
    ['这班岗站了多久','从塔灯熄灭的那天起']
  ],
  lamp:['一盏做成灯塔模样的小夜灯，','底座上粘着几颗大小不一的贝壳。','轻轻拧开灯座，掉出来一张折了几折的纸。'],
  repair:{
    office:'青屿港港务局',title:'设施维修申请单',facility:'三号航标塔',
    fault:'塔灯熄灭',duration:'六年',lighting:'否',priority:'特别紧急',applicant:'三号塔的小住户们',
    question:'既然不影响照明，为什么要申请加急维修？',reply:'影响我妈睡觉。'
  },
  note:[
    '半夜，最小的那只往灯母怀里钻了钻。',
    '“妈，晃眼睛……”',
    '灯母下意识地想把自己调暗一些，',
    '却忽然发觉，',
    '原来那束光是从她身后照过来的。',
    '她往旁边挪了挪身子。',
    '等那束光再次扫过海床时，',
    '小家伙已经睡在了她的影子里。'
  ]
}
module.exports={name:'深渊灯母',level:4,lines,banter,spans,matches,file}
