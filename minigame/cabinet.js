'use strict'
const {albums}=require('./collection')
// 柜子按关卡陈列。平铺索引只用于翻页，分享和存档沿用原关卡及物品 id。
const slots=albums.flatMap((list,level)=>list.map(item=>({level,item})))
const ink='#052337',white='#f2fffe',pale='#b6d8e2',mint='#68f2d4',gold='#ffce6a'
module.exports=function createCabinet(c,s,ui){
 const {box,ring,line,label,gradient,register,collection,shareRelic,board}=ui
 function footer(id,y,text,main,x,w){
   ui.plateButton(id,x,y+481,w,45,text,main)
 }
 let selected=-1,chapter=0
 function open(){selected=-1;chapter=Math.floor((s.mode==='pause'||s.mode==='win'?s.level:s.unlocked)/5)}
 function back(){
   if(selected<0)return true
   chapter=Math.floor(slots[selected].level/5);selected=-1;return false
 }
 function act(id){
   if(id==='cabChapter'){chapter=1-chapter;return false}
   if(id==='cabBack')return back()
   if(selected<0){
     if(id.startsWith('cabLevel')){
       const level=+id.slice(8),list=albums[level]
       if(!list)return false
       const a=list.find(item=>collection.status(level,item).pending)||
         list.find(item=>collection.status(level,item).owned)||list[0]
       selected=slots.findIndex(v=>v.item===a)
     }else if(id.startsWith('cabItem')){
       const n=+id.slice(7)
       if(slots[n])selected=n
     }
     return false
   }
   if(id==='cabPrev'||id==='cabNext'){
     selected=(selected+slots.length+(id==='cabNext'?1:-1))%slots.length
     return false
   }
   // 翻页或同步后重新核实当前藏品，旧分享按钮不能解锁未入柜的物品。
   const {level,item}=slots[selected]
   if(id==='cabShare'+item.key&&collection.status(level,item).owned)shareRelic(level,item.id)
   return false
 }
 function overview(y){
   const items=slots.filter(({level})=>Math.floor(level/5)===chapter)
   const total=items.filter(({level,item})=>collection.status(level,item).owned).length
   const color=total===items.length?gold:mint
   board(y,1,'藏品柜',(chapter?'第二章':'第一章')+'  ·  '+s.routes[chapter*5].chapter.name)
   label('本章收集',38,y+79,13.5,pale,true,'left')
   label(total+' / '+items.length,351,y+79,16,color,true,'right')
   box(38,y+94,314,6,3,ink)
   if(total)box(38,y+94,314*total/items.length,6,3,color)
   let index=0
   albums.forEach((list,i)=>{
     if(Math.floor(i/5)!==chapter){index+=list.length;return}
     const r=s.routes[i],q=s.progress(i,false),center=y+149+70*(i%5),locked=i>s.unlocked
     const done=q.found===q.total
     const firstX=327-(list.length-1)*51
     box(31,center-31,328,62,12,gradient(center-31,62,locked?'#0c2b41':'#164357','#092739'),locked?'#234455':'#346376')
     label(r.name,43,center-9,15,locked?'#7797a8':white,true,'left')
     label(r.chapter.id+'-'+r.number,43,center+13,12.5,locked?'#648397':pale,true,'left')
     line(76,center+8,76,center+17,'#426a7a',1)
     label(q.found+' / '+q.total,87,center+13,12.5,done?gold:locked?'#68899b':mint,true,'left')
     // 右端同列，短行以虚线衔接，避免画出并不存在的空位。
     for(let x=137;x<firstX-36;x+=7)ring(x,center,1.05,'#396379')
     register('cabLevel'+i,31,center-31,firstX-57,62)
     list.forEach((item,j)=>{
       const x=firstX+j*51
       collection.cell(i,item,x,center,44)
       register('cabItem'+index++,x-25,center-29,50,58)
     })
   })
   footer('cabBack',y,'返回',false,32,155)
   footer('cabChapter',y,chapter?'‹  第一章':'第二章  ›',true,201,157)
 }
 function detail(y){
   const {level,item}=slots[selected],r=s.routes[level]
   const {owned,pending}=collection.status(level,item)
   board(y,1,'藏品柜','藏品  '+(selected+1)+' / '+slots.length)
   const n=r.chapter.id+'-'+r.number
   const start=195-(ui.measure(r.name,17)+ui.measure(n,15)+10)/2
   label(n,start,y+92,15,mint,true,'left')
   label(r.name,start+ui.measure(n,15)+10,y+92,17,white,true,'left')
   for(const d of [-1,1]){
     const x=195+d*137
     for(const j of [-1,1])line(x-d*3,y+92+j*7,x+d*4,y+92,mint,2.6)
     register(d<0?'cabPrev':'cabNext',x-23,y+68,46,48)
   }
   collection.postcard(level,item,y+125,true)
   footer('cabBack',y,'返回藏品柜',false,32,owned||pending?145:326)
   if(owned)footer('cabShare'+item.key,y,'分享给好友',true,186,172)
   else if(pending)label('已拾取 · 待入柜',272,y+503,14,mint,true)
 }
 function draw(y){
   if(selected<0)overview(y)
   else detail(y)
 }
 return {open,draw,act,back}
}
