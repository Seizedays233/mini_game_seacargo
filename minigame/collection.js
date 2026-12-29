'use strict'
// key 用于分享和跨版本识别。id 和 bit 沿用旧存档下标，各关新藏品只在末尾追加。
// 位置用主路里程、左/右偏移定义。第七列是稀有度，未填的藏品均为普通。
// 第四列是图鉴、藏品柜和明信片共用的故事。每篇三至六行，每行不超过二十字。
// 第八列为战斗掉落提示，这类藏品不在地图预摆。其他藏品 d 为空时 side 为支路下标。
const scaleDrop=['star-scale','星灯鳞片','starScale',[
 '万响擦着盐湖掠过，落下一颗星。',
 '捞起来一看，是片蓝紫色的鱼鳞。',
 '关掉头灯，四道金光还在眨眼。'
],null,null,'稀有','躲开万响的扑击，游近拾取鳞片。']
const trophies={
 ...require('./tea-bosses').trophies,
 7:['reel-comb','缺齿小梳','reelComb',[
   '梳背上贴着一张工具领用单。',
   '领用人　卷师傅',
   '用途　把本人的胡子',
   '和公家的缆绳分开。'
 ],null,null,'稀有','击败卷师傅后，游近拾取小梳。'],
 9:['echo-record','晚安唱片','echoRecord',[
   '银鱼夜校的听力考试用唱片。',
   '正反两面各录着一声“晚安”。',
   '请辨别哪一面是老师，哪一面是万响。',
   '翻到背面的参考答案。',
   '两面都是万响。',
   '老师那天请假了。'
 ],null,null,'稀有','击败万响后，游近拾取唱片。']
}
const albums=[
 [
   ['port-gull-stamp','海鸥邮票','stamp',[
     '邮票上的青屿港还在海面上。',
     '卖早点的老陈一眼就认出了那只海鸥。',
     '“它还欠我半根油条。”'
   ],1750,-15]
 ],[
   ['bridge-letter','末班来信','letter',[
     '每年一封，信里翻来覆去就问那么一句。',
     '“今年能回家了吗？”',
     '六年前还在落款处摁手印的孩子，',
     '今年已经能替全船人写信了。'
   ]],
   ['bridge-brass-seal','黄铜邮戳','seal',[
     '六年前撤离青屿港的那天，',
     '老局长把邮戳交给了学徒。',
     '“等咱们回来，邮局重新开张，',
     '头一封信你来盖。”',
     '此后，学徒每年都会备上一盒新印泥。',
     '今年，他备了两盒。'
   ],2450,-54]
 ],[
   ['reef-tide-journal','潮汐手记','book',[
     '船长记了整整六年的潮汐变化，',
     '终于在今天这页写下了这么一句。',
     '“今晚潮水够高了，渡船能开回青屿港了！”',
     '旁边又补了一句。',
     '“先别告诉大伙儿。”',
     '底下有十七种笔迹写的“好”。'
   ]],
   ['reef-red-coral','红珊瑚枝','coral',[
     '枝杈间卡着一张小朋友画的地图。',
     '没标东南西北，',
     '倒是把回家的路画得清清楚楚。',
     '“闻见炸油条的味儿，就往左拐。”'
   ],2840,-49],
   ['reef-blue-pearl','蓝光珍珠','pearl',[
     '青屿港的孩子打小就会用它打暗号。',
     '闪两下，意思是“我在这儿”。',
     '闪三下，意思是“我看见你啦”。'
   ],6840,64],
   ['crab-mail','未送达的信','crabMail',[
     '两年里，信封上盖了二十七个',
     '“收件人不在”。',
     '第二十八次，邮差请门卫签个字作证。',
     '门卫刚写了个“蟹”，突然说笔没水了。'
   ],null,null,'稀有','击败蟹不让后，游近拾取信件。']
 ],[
   ['dock-compass','船长罗盘','compass',[
     '罗盘盖里夹着半张六年前的返程船票。',
     '船长用铅笔划掉了“当日有效”的头两个字。',
     '改成了“回家那天”。'
   ]],
   ['dock-key','舱门钥匙','key',[
     '舱门早就换锁了，',
     '船长却舍不得扔掉这串钥匙。',
     '每天傍晚，他都会站在伙房门口晃上两下。',
     '船上只养了一只猫。',
     '来吃饭的有七只。'
   ],null,1],
   ['dock-bell','黄铜船钟','bell',[
     '钟沿新刻了一圈小字“青屿港重建纪念”。',
     '试钟那天，船长才敲了一下，',
     '远处的脚手架上就有人喊了声“等我！”',
     '船长顺口应了一句。',
     '“慢点跑，等你呢！”'
   ],8600,63]
 ],[
   ['tower-keeper-badge','守灯人徽章','star',[
     '正面刻着“三十年全勤”，至今还闪着金光。',
     '背面那行小字，',
     '倒是让人用拇指磨得快看不清了。',
     '“三灯齐，渡船归。”'
   ]],
   ['tower-lens','聚光镜','lens',[
     '透过镜片，能看见礁石外停着一艘渡船。',
     '船头有颗小蓝点，闪了两下。',
     '等了好一会儿，又闪了两下。'
   ],null,1],
   ['tower-gear','发条齿轮','gear',[
     '修灯师傅收到了一枚裹在棉花里的齿轮。',
     '随包裹寄来的纸条上，',
     '歪歪扭扭地写着一行字。',
     '“叔叔，能让它踮着脚走吗？”'
   ],null,2]
 ],
 ...require('./photo-story').albumRows.map((list,i)=>i===3?[...list,scaleDrop]:list),
 ...require('./tea-story').albumRows
].map((list,i)=>trophies[i]?[...list,trophies[i]]:list)
 .map(list=>list.map(([key,name,icon,rows,d,side,rarity='普通',dropHint],id)=>({id,key,name,icon,rows,story:rows.join(''),d,side,rarity,dropHint,bit:1<<id})))
require('./studio-copy').relics(albums)
const bossDrops={}
for(const i of Object.keys(trophies))bossDrops[i]=albums[i].find(a=>a.key===trophies[i][0])
function spawnBossDrop(s,point){
 const item=bossDrops[s.level]
 if(!item||s.boss?.state!=='dead'||(s.album[s.level]&item.bit))return null
 s.items.push({...item,kind:'relic',x:point.x,y:point.y,gone:false})
 return item
}
const crabMailBit=albums[2].find(a=>a.key==='crab-mail').bit
const starScale=albums[8].find(a=>a.key==='star-scale')
const mapRelics=albums.map(list=>list.filter(a=>!a.dropHint))
// 地图只预摆静态物件。动态掉落也用藏品位保存，信件另有旧版阅读标记。
const savedMasks=albums.map(list=>list.reduce((mask,a)=>a.key==='crab-mail'?mask:mask|a.bit,0))
// 按关卡和原藏品 id 定点补给，0 为满氧瓶，1/2/3 为步枪、穿甲枪、声爆炮。
// 教学瓶、清场瓶和侧舱回程瓶附近只补武器，同局复活时补给种类不变。
const replaySupplies=[[1],[2,1],[3,0,2],[0,2,0],[3,0,1],[0],[0],[0],[0],[0],[0],[0],[0],[0],[0],[0],[0],[0]]
function count(bits){let n=0;while(bits){bits&=bits-1;n++}return n}
function loadAlbum(load){
 const old=Number(load('letters'))||0
 // 旧存档的信件由账号的拾取记录恢复，不能通过普通藏品存档单独解锁。
 return savedMasks.map((mask,i)=>((Number(load('album'+i))||0)|(i>0&&old&(1<<i)?1:0))&mask)
}
function placeRelics(s){
 s.cacheMask=0
 s.relics=mapRelics[s.level].map(k=>{
   const pt=k.d==null?s.sea.branches[k.side||0].room:s.sea?s.sea.at(k.d,k.side):{x:s.home.x+k.side,y:s.startY-k.d}
   return {...k,x:pt.x,y:pt.y,kind:'relic',gone:false}
 })
 s.items.push(...s.relics)
 refreshSupplies(s,s.items)
}
// 初始布置和异步登录共用。保留原槽位顺序，已拾取或已替换的物品不重复生成。
function refreshSupplies(s,items){
 for(const a of s.relics){
   if(a.gone||(!s.challenge&&!(s.album[s.level]&a.bit)))continue
   const slot=items.indexOf(a)
   if(slot<0)continue
   const gun=replaySupplies[s.level][a.id]
   a.gone=true
   items[slot]={kind:gun?'gun':'tank',gun,x:a.x,y:a.y,group:-1}
   // 异步登录时只调整新出现的替代箱，不改动玩家已经看见的箱子。
   if(gun)items[slot].gun=require('./arsenal').variedSlot(items[slot],items)
   if(s.challenge)items[slot].extra=a
 }
}
function progress(s,i,includeRun=false,owned=s.album[i]){
 const list=albums[i],stamps=s.stamps[i]|(s.bests?.[i]>0?1:0),extra=includeRun&&i===s.level?s.cacheMask:0
 const mask=owned|extra,found=count(mask),total=list.length
 const {score,collectionScore}=require('./clear-record')
 return {list,mask,found,total,score:score(stamps,found,total),collectionScore:collectionScore(found,total),added:count(extra)}
}
// 藏品线索也遵守首领图鉴的相遇条件。
function dropHint(s,level,item){
 if(!item.dropHint)return ''
 if(item.key!=='crab-mail'&&bossDrops[level]?.key!==item.key)return item.dropHint
 return s.bossMet[level]?item.dropHint:'击败本关首领后，游近拾取掉落物。'
}
module.exports={albums,dropHint,crabMailBit,starScale,bossDrops,spawnBossDrop,loadAlbum,placeRelics,refreshSupplies,progress}
