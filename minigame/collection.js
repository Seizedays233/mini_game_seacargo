'use strict'
// id 按关卡和下标固定，兼容旧版侧舱信件。位置用主路里程、左/右偏移定义。
// d 为空时 side 为所在支路的下标，默认在第一座侧舱。
const albums=[
 [
   ['海鸥邮票','stamp','旧港第一批防水邮票，齿边还很完整。',1750,-15]
 ],[
   ['末班来信','letter','“灯亮了，末班船还在等你。”'],
   ['黄铜邮戳','seal','最后一次盖戳，正是渡船停航那天。',2450,-54]
 ],[
   ['潮汐手记','book','“礁石开花的日子，记得回来。”'],
   ['红珊瑚枝','coral','海流折下的小枝，枝尖仍有点点荧光。',2840,-49],
   ['蓝光珍珠','pearl','夜航的渔民曾用它辨认浅滩。',6840,64]
 ],[
   ['船长罗盘','compass','指针在抖，红尖仍然指向北方。'],
   ['舱门钥匙','key','钥匙柄上刻着老渡船的舷号。',null,1],
   ['黄铜船钟','bell','钟口那道小缺角，来自第一次靠港。',11590,63]
 ],[
   ['守灯人徽章','star','“海面有雾，请再点一盏灯。”'],
   ['聚光镜','lens','隔着镜片，灯芯的微光也格外明亮。',null,1],
   ['发条齿轮','gear','旧灯塔靠这枚齿轮转动了三十年。',null,2]
 ]
].map(list=>list.map(([name,icon,story,d,side],id)=>({id,name,icon,story,d,side,bit:1<<id})))
function count(bits){let n=0;while(bits){bits&=bits-1;n++}return n}
function loadAlbum(load){
 const old=Number(load('letters'))||0
 return albums.map((list,i)=>((Number(load('album'+i))||0)|(i>0&&old&(1<<i)?1:0))&((1<<list.length)-1))
}
function placeRelics(s){
 s.cacheMask=0
 s.relics=albums[s.level].map(k=>{
   const pt=k.d==null?s.sea.branches[k.side||0].room:s.sea?s.sea.at(k.d,k.side):{x:s.home.x+k.side,y:s.startY-k.d}
   return {...k,x:pt.x,y:pt.y,kind:'relic',gone:!!(s.album[s.level]&k.bit)}
 })
 s.items.push(...s.relics)
}
function progress(s,i,includeRun=false){
 const list=albums[i],stamps=s.stamps[i],extra=includeRun&&i===s.level?s.cacheMask:0
 const mask=s.album[i]|extra,found=count(mask),total=list.length
 const score=(stamps&1?50:0)+(stamps&2?10:0)+(stamps&4?10:0)+30*found/total
 return {list,mask,found,total,score,added:count(extra)}
}
module.exports={albums,loadAlbum,placeRelics,progress}