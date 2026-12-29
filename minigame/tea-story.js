'use strict'
// 岔道小物只在送达后入柜。两件首领奖励仍在战后原地拾取。
const souvenirs=[
 ['双鱼瓷片',['两条鱼，一条向左，一条向右。','画师说，画的是他和徒弟。','他刚上班，徒弟刚下班。']],
 ['绳结样本',['装箱师傅打的如意结。','别人拉一下就能解开。','他解了半天，原来拿反了。']],
 ['迷你砝码',['过磅亭用它称茶叶。','自打来了一只爱坐秤盘的虾，','每包茶都少了半只虾那么重。']],
 ['缆舱票',['甲有余每次都买两张票。','一张给自己，一张给行李。','行李是个空箱子，','以防回来的时候有东西要装。']],
 ['茶会请帖',['“今晚来喝茶，千万别带东西。”','落款下面挤了一行小字。','“带块点心也行。”']],
 ['试火小碟',['师傅在碟心画了条小鱼，送进窑里试火。','这一回，连刚来的学徒都看出火大了。','鱼尾巴烤焦了。']],
 ['朝南门牌',['门牌上原本写着「壶嘴一间，朝南」。','盖婶背着房子出门买了趟菜。','等她回来，小虾已经改好了门牌。','「壶嘴一间，偶尔朝南」。']],
 ['缺口茶杯',['杯沿的豁口磨得光溜溜的。','有根小吸管搁在上头，','盖婶走得再快，它也不往下滚。']]
]
const albumRows=souvenirs.map(([name,rows],i)=>[['tea'+i,name,'tea'+i,rows,null,0]])
const intro=[
 ['阿波','阿驰，展馆那边还没收到茶具。','你到白瓷货站了吗？'],
 ['阿驰','车到了，捆箱子的绳子断了。','装茶具的小木箱……不见了！'],
 ['阿波','一壶四杯，全窑只烧成这一套。','我调出磅单了。你看这枚章。']
]
const ending=[
 ['小虾','婶儿，茶具是我从货车上偷的。','我骗了您，说是我买的。'],
 ['小虾','您天天用那只豁了口的杯子，','我想送您一套好的……'],
 ['盖婶','那豁口是我特意磨的，好搁你的吸管。','走，先把茶具送回去，跟人家道歉。'],
 ['阿波','展馆签收了，一壶四杯都好好的。','阿驰，今晚的茶会还开吗？'],
 ['阿驰','开呀，街坊们都自己带了杯子。','小虾带了两根吸管。']
]
const span=3.4
// 只登记台词正文，镜头编号和说话人仍由演出控制。
for(const [key,title,level,script] of [['intro','青花失窃',10,intro],['ending','街坊茶会',17,ending]]){
 const edit=require('./studio-copy').editor('台词','第三章 · '+title,'scene',level,'talk.tea.'+key,level)
 script.forEach((turn,i)=>{
   const [speaker,...lines]=turn
   turn.splice(1,lines.length,...edit(i,'镜头 '+(i+1)+' · '+speaker,lines,18,
     {minLines:2,maxLines:2,index:i,speaker,section:key==='intro'?'片头':'片尾'}))
 })
}
const voice=require('./voice')
const stampAt=1.36
const shots=intro.map(([who,...lines],i)=>({who,lines,seconds:span,cues:i===2?[[stampAt,'anchorSet']]:[]}))
const phrase=turn=>voice.score(turn,turn[0]==='阿波'?'Bo':turn[0]==='阿驰'?'Chi':turn[0]==='小虾'?'Crab':'Jiao',16,1,.12,span-.45)
function playEnding(t,dt,sound){
 const i=Math.floor(t/span),age=t-i*span
 if(ending[i])phrase(ending[i]).play(age,dt,sound)
 if(i===3&&age>=stampAt&&age-dt<stampAt)sound('anchorSet')
}
module.exports={albumRows,intro,ending,shots,phrase,span,stampAt,playEnding}
