'use strict'
// 分页只重排索引。图鉴解锁、分享、击败数和藏品位始终按原始编号读取。
const ranks={普通:0,稀有:1,史诗:2,传说:3}
const modes=['出现顺序','解锁时间','稀有度']
function catalogOrder(rows,size,prefix,unlockTime){
 const appearance=rows.map((_,i)=>i).sort((a,b)=>rows[a].level-rows[b].level||a-b)
 const pages=Math.max(1,Math.ceil(rows.length/size))
 let page=0,mode=0,direction=1,order=appearance,times=null
 function ordered(){
   if(mode!==1)return order
   // -1 尚未解锁，0 已解锁但旧存档没有时间。两类都排在有记录的条目之后。
   if(!times||appearance.some(i=>times[i]!==unlockTime(i))){
     times=rows.map((_,i)=>unlockTime(i))
     order=appearance.slice().sort((a,b)=>{
       const x=times[a],y=times[b]
       if(x<=0||y<=0)return Math.sign(y)-Math.sign(x)
       return direction*(x-y)
     })
   }
   return order
 }
 function sort(next){
   if(!Number.isInteger(next)||next<0||next>=modes.length)return
   direction=mode===next?-direction:next===0?1:-1
   mode=next;page=0;times=null
   order=appearance.slice()
   if(!mode&&direction<0)order.reverse()
   if(mode===2)order.sort((a,b)=>direction*((ranks[rows[a].rarity]??0)-(ranks[rows[b].rarity]??0)))
 }
 function act(id){
   if(id.startsWith(prefix+'Sort'))sort(Number(id.slice(prefix.length+4)))
   else if(id===prefix+'Less')page=Math.max(0,page-1)
   else if(id===prefix+'More')page=Math.min(pages-1,page+1)
   else return false
   return true
 }
 function show(i){
   const at=ordered().indexOf(i)
   if(at>=0)page=Math.floor(at/size)
 }
 function step(i,d,accept=()=>true){
   const all=ordered(),at=all.indexOf(i),n=all.length
   for(let k=1;k<=n;k++){
     const other=all[(at+d*k+n)%n]
     if(accept(other))return other
   }
   return -1
 }
 function controls(ui,y,top=113){
   const {plateButton,line,label}=ui
   modes.forEach((name,i)=>{
     const x=32+i*110,t=y+top
     plateButton(prefix+'Sort'+i,x,t,106,32,name,mode===i,13)
     if(mode===i){
       const cx=x+91,v=t+16
       line(cx,v-5,cx,v+5,'#0a4651',1.8)
       for(const d of [-1,1])line(cx+d*4,v,cx,v-5*direction,'#0a4651',1.8)
     }
   })
   plateButton(page>0?prefix+'Less':null,32,y+434,109,37,'‹  上一页',false,14)
   label((page+1)+' / '+pages,195,y+453,15,'#d5f8fb',true)
   plateButton(page+1<pages?prefix+'More':null,249,y+434,109,37,'下一页  ›',false,14)
 }
 function date(time){
   if(mode!==1||!time)return ''
   const d=new Date(time)
   return (d.getMonth()+1)+'月'+d.getDate()+'日'
 }
 return {act,controls,step,show,ordered,date,current:()=>ordered().slice(page*size,(page+1)*size),
   position:i=>ordered().indexOf(i)+1}
}
module.exports=catalogOrder
