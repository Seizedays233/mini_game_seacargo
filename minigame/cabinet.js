'use strict'
const {albums}=require('./collection')
const catalogOrder=require('./catalog-order')
// 藏品柜和图鉴共用格位、选中物、页码与排序。物品归属关卡只用来读存档和显示来源。
const slots=albums.flatMap((list,level)=>list.map(item=>({level,item,rarity:item.rarity})))
const white='#f2fffe',pale='#b6d8e2',mint='#68f2d4',gold='#ffce6a'
module.exports=function createCabinet(c,s,ui){
 const {box,ring,line,label,gradient,register,collection,shareRelic,board}=ui
 const state=({level,item})=>collection.status(level,item)
 const time=({level,item})=>s.relicUnlockedAt?.[level]?.[item.id]||0
 const catalog=catalogOrder(slots,12,'cab',i=>state(slots[i]).known?time(slots[i]):-1)
 let selected=-1
 const reading=()=>selected>=0
 const progress=()=>reading()?'藏品  '+catalog.position(selected)+' / '+slots.length:
   '已收集  '+slots.filter(row=>state(row).owned).length+' / '+slots.length
 function open(){selected=-1}
 function back(){
   if(!reading())return true
   catalog.show(selected);selected=-1;return false
 }
 function act(id,book=false){
   if(id==='cabBack')return back()
   if(!reading()){
     if(catalog.act(id))return false
     const key=book?'relicSlot':'cabItem'
     if(id.startsWith(key)){
       const i=Number(id.slice(key.length))
       if(catalog.current().includes(i))selected=i
     }
     return false
   }
   if(id==='cabPrev'||id==='cabNext'){
     selected=catalog.step(selected,id==='cabNext'?1:-1)
     catalog.show(selected)
     return false
   }
   const {level,item}=slots[selected]
   if(!book&&id==='cabShare'+item.key&&collection.status(level,item).owned)shareRelic(level,item.id)
   return false
 }
 function grid(y,book){
   catalog.controls(ui,y,book?113:70)
   const pitch=book?92:106,h=pitch-6
   catalog.current().forEach((id,j)=>{
     const row=slots[id],{item}=row,{known,pending}=state(row)
     const x=72+82*(j%4),top=y+(book?152:110)+Math.floor(j/4)*pitch
     const rare=known&&item.rarity==='稀有',date=known&&catalog.date(time(row))
     const cy=top+h/2-(known?(date?15:9):0),size=book?54:65
     const rim=rare?'#72d6ff':known?'#367586':'#254b60'
     box(x-38,top+2,76,h,11,'#041d2d')
     box(x-38,top,76,h,11,gradient(top,h,rare?'#1e6586':known?'#164e61':'#13374a',rare?'#103755':known?'#0b3045':'#0b273a'),rim,rare?1.5:1)
     ring(x,cy,size*.46,known?'#09283c':'#1f4356',known?'#356579':'#294e60',1)
     if(known){
       collection.badge(x,cy,item.icon,size/40)
       if(rare){
         box(x-35,top+3,20,16,5,'#95ecff')
         label('稀',x-25,top+11,10.5,'#0a4164',true)
       }
       if(pending)ring(x+29,top+9,4,mint,'#06253a',1.2)
       const font=Math.min(12.5,12.5*69/ui.measure(item.name,12.5))
       label(item.name,x,top+h-(date?26:14),font,rare?'#a5efff':white,true)
       if(date)label(date,x,top+h-10,10.5,pale)
     }else collection.silhouette(x,cy,item,size)
     register((book?'relicSlot':'cabItem')+id,x-39,top,78,h+2)
   })
 }
 function detail(y,book){
   const {level,item}=slots[selected],r=s.routes[level]
   const {owned,pending}=collection.status(level,item)
   const cy=y+(book?126:92)
   label(r.chapter.id+'-'+r.number+'  '+r.name,195,cy,16,white,true)
   for(const d of [-1,1]){
     const x=195+d*137
     for(const j of [-1,1])line(x-d*3,cy+j*7,x+d*4,cy,mint,2.6)
     register(d<0?'cabPrev':'cabNext',x-23,cy-19,46,38)
   }
   collection.postcard(level,item,y+(book?146:125),true)
   const share=!book&&owned
   ui.plateButton('cabBack',32,y+481,share||pending?145:326,45,book?'返回收集品':'返回藏品柜')
   if(share)ui.plateButton('cabShare'+item.key,186,y+481,172,45,'分享给好友',true)
   else if(pending)label('已拾取 · 待入柜',272,y+503,14,mint,true)
 }
 function draw(y,book=false){
   if(!book)board(y,1,'藏品柜',progress())
   if(reading())detail(y,book)
   else{
     grid(y,book)
     if(!book)ui.plateButton('cabBack',32,y+481,326,45,'返回')
   }
 }
 return {open,draw,act,back,reading,progress}
}
