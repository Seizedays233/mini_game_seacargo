'use strict'
const {albums}=require('./collection')
const catalogOrder=require('./catalog-order')
const {drawAlbum}=require('./fragment-album')
// 藏品柜和图鉴共用格位、选中物、页码与排序。物品归属关卡只用来读存档和显示来源。
const slots=albums.flatMap((list,level)=>list.map(item=>({level,item,rarity:item.rarity})))
const white='#fff6dc',pale='#c1dcef',mint='#68f2d4',ink='#041a33'
module.exports=function createCabinet(c,s,ui){
 const {box,ring,line,label,gradient,register,collection,shareRelic,board}=ui
 const state=({level,item})=>collection.status(level,item)
 const time=({level,item})=>s.relicUnlockedAt?.[level]?.[item.id]||0
 const catalog=catalogOrder(slots,12,'cab',i=>state(slots[i]).known?time(slots[i]):-1)
 const fragments=()=>(s.account?.fragmentBits?.()||0)&3
 let selected=-1,mapOpen=false
 const reading=()=>mapOpen||selected>=0
 const progress=()=>mapOpen?'残图  '+(fragments()===3?2:1)+' / 4':
   reading()?'藏品  '+catalog.position(selected)+' / '+slots.length:
   '已收集  '+slots.filter(row=>state(row).owned).length+' / '+slots.length
 function open(){selected=-1;mapOpen=false}
 function back(){
   if(mapOpen){mapOpen=false;return false}
   if(!reading())return true
   catalog.show(selected);selected=-1;return false
 }
 function act(id,book=false){
   if(id==='cabBack')return back()
   if(mapOpen)return false
   if(!reading()){
     if(!book&&id==='cabFragments'&&fragments()){mapOpen=true;return false}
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
 // 玻璃陈列格。普通件用暖黄铜衬圈，稀有件用发光蓝釉，未知件仅透出剪影。
 function display(x,top,h,cy,size,known,rare,date){
   const rim=rare?'#77eaff':known?'#4e91ac':'#2a5874'
   const enamel=gradient(top,h,rare?'#1785a9':known?'#185a7a':'#103452',rare?'#11395d':'#071e39')
   enamel.addColorStop(.68,rare?'#115c8b':known?'#0a3553':'#0d2d49')
   box(x-38,top+2,76,h,11,ink,ink,1.6)
   box(x-38,top,76,h,11,enamel,rim,known?1.3:1)
   const r=size*.46
   ring(x,cy+1,r+1.6,ink)
   const bezel=gradient(cy-r,2*r,rare?'#ddffff':known?'#ffe69e':'#194363',rare?'#4adbff':known?'#eea248':'#356580')
   bezel.addColorStop(.62,rare?'#3485b1':known?'#9a602f':'#1b4763')
   ring(x,cy,r,gradient(cy-r,2*r,'#031b36',rare?'#139bb7':known?'#1d6684':'#295775'),bezel,known?2:1)
   if(known){
     // 舷窗顶部的反光不覆盖藏品。背光和底部铭牌留在玻璃后面。
     c.beginPath();c.arc(x,cy,r-3,3.62,4.47)
     c.strokeStyle='#a8edff91';c.lineWidth=1.5;c.stroke()
     box(x-35,top+h-(date?34:21),70,date?31:18,6,rare?'#072e4b':'#061f38')
   }
 }
 function grid(y,book){
   catalog.controls(ui,y,book?113:70)
   const pitch=book?92:106,h=pitch-6
   catalog.current().forEach((id,j)=>{
     const row=slots[id],{item}=row,{known,pending}=state(row)
     const x=72+82*(j%4),top=y+(book?152:110)+Math.floor(j/4)*pitch
     const rare=known&&item.rarity==='稀有',date=known&&catalog.date(time(row))
     const cy=top+h/2-(known?(date?17:11):0),size=(book?54:65)-(date?6:0)
     display(x,top,h,cy,size,known,rare,date)
     if(known){
       collection.badge(x,cy,item.icon,size/40)
       if(rare){
         box(x-36,top+2,19,18,6,gradient(top,18,'#e4ffff','#5deaef'),ink,1.4)
         label('稀',x-26.5,top+11,11,'#073655',true)
       }
       if(pending)ring(x+29,top+9,4,mint,'#06253a',1.2)
       const font=Math.min(12.5,12.5*67/ui.measure(item.name,12.5))
       label(item.name,x,top+h-(date?26:12),font,rare?'#a5efff':white,true)
       if(date)label(date,x,top+h-11,10.5,pale)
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
     ui.skin?.key(x-21,cy-16,42,32,'blue',11)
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
   if(mapOpen&&(book||!fragments()))mapOpen=false
   if(!book)board(y,1,'藏品柜',progress())
   if(mapOpen)drawAlbum(c,ui,y,fragments())
   else if(reading())detail(y,book)
   else{
     grid(y,book)
     if(!book){
       const bits=fragments()
       ui.plateButton('cabBack',32,y+481,bits?122:326,45,'返回')
       if(bits)ui.plateButton('cabFragments',163,y+481,195,45,'神秘地图  '+(bits===3?2:1)+' / 4',true)
     }
   }
 }
 return {open,draw,act,back,reading,progress}
}
