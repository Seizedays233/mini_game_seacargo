'use strict'
// 选择与配装总览共用同一张邮局工单。面板缩放后回写屏幕命中框，避免小屏点偏。
const {evolutions}=require('./rogue-catalog')
const {capacity}=require('./arsenal')
const ink='#041e31',mint='#74f5d5',paper='#f4feff',gold='#ffd173',muted='#b0d3dd'
const branch=['#ffb365','#ff99d1','#7aeaf7']
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
module.exports=function createRogueView(c,s,art,{box,ring,line,label,gradient,measure}){
 const touch=(x,y,w,h,index)=>s.rogue.buttons.push({x,y,w,h,index})
 function star(x,y,r,k,edge=false){
   c.beginPath()
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.51:r
     const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d
     if(!i)c.moveTo(u,v);else c.lineTo(u,v)
   }
   c.closePath()
   if(edge){c.strokeStyle=edge;c.lineWidth=r*.21;c.stroke()}
   c.fillStyle=k;c.fill()
 }
 function shine(x,y,r,k){
   c.beginPath()
   c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r*.75,y)
   c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r*.75,y)
   c.quadraticCurveTo(x,y,x,y-r);c.fillStyle=k;c.fill()
 }
 function stars(x,y,r,n,next=false){
   for(let i=0;i<3;i++){
     const add=next&&i===n,a=x+(i-1)*r*2.6
     if(add)ring(a,y,r+3,'rgba(255,195,55,.16)')
     star(a,y,r+(add?1:0),i<n?gold:add?'#fff9ca':'#276078',add?'#ffae34':ink)
   }
 }
 function chev(x,y,size,k){
   line(x-size*.6,y-size,x+size*.45,y,k,2.1)
   line(x-size*.6,y+size,x+size*.45,y,k,2.1)
 }
 function textFit(str,x,y,size,max,color=paper,bold=true,align='left'){
   const w=measure(str,size)
   label(str,x,y,w>max?size*max/w:size,color,bold,align)
 }
 function detail(str,x,y,max){
   const parts=str.split('\n')
   if(parts.length===1&&measure(str,13.25)>max){
     const pause=str.search(/[，、。]/)+1
     let i=pause>str.length*.24&&pause<str.length*.76?pause:Math.ceil(str.length/2)
     while(i<str.length&&(/[。，、！%？！]/.test(str[i])||/[0-9]/.test(str[i-1])&&/[0-9]/.test(str[i])))i++
     parts.splice(0,1,str.slice(0,i),str.slice(i))
   }
   parts.slice(0,2).forEach((t,i)=>textFit(t,x,y+(parts.length>1?i*18-9:0),13.25,max,'#d9f0f6',false))
 }
 function gun(id,x,y,size){
   c.save();c.translate(x,y);c.scale(size,size);art.gun(0,0,id);c.restore()
 }
 function badge(x,y,r,k){
   ring(x,y,r+2,'#031e31','#082039',1)
   ring(x,y,r,gradient(y-r,r*2,'#295d72','#0e344f'),k,1.5)
   ring(x,y,r-4,null,'rgba(231,255,255,.14)',1)
   for(const dir of [-1,1])ring(x+dir*(r+1),y,1.7,'#e8ffff')
 }
 function emblem(k,time){
   for(const sign of [-1,1]){
     for(let i=0;i<3;i++){
       const a=195+sign*18,b=195+sign*(54-i*8),y=7+i*5.8
       line(a,y+4,b,y-2,ink,7)
       line(a,y+4,b,y-2,i?'#ef9041':'#ffe3a5',4)
     }
   }
   badge(195,11,25,k)
   star(195,12,17,'#ec8937','#673c35')
   star(195,10.5,16,gradient(-3,26,'#fff58d','#ffad35'),'#ffda64')
   shine(192,7,5,'#fffddc')
   for(let d of [-1,1])shine(195+d*33,1,4.7+Math.sin(time*3+d),paper)
 }
 // 进阶卡的迷你弹道分别表示多发、爆破和穿透类效果。
 function roundArt(id,x,y,idx,k,time){
   c.save()
   c.translate(x,y);c.rotate(-.23)
   const u=(time*.8)%1
   if(idx===0){
     for(let i=-1;i<=1;i++){
       const ax=25+3*u,ay=16*i
       line(0,1,ax,ay,'#ab603e',3.5)
       line(8,ay*.31,ax,ay,'#ffdc6c',2.4)
       ring(ax,ay,3.8,k,'#824834',1);ring(ax,ay,2,'#fffae7')
     }
   }else if(idx===1){
     const r=18+Math.sin(time*4)*1.2
     ring(17,1,r,'#b13678',k,1.5)
     star(17,1,r-1,'#ffd178');shine(17,1,14,'#fffbe8')
     ring(34,-14,2.2,k);ring(31,19,1.9,k)
   }else{
     for(let i=-1;i<=1;i++){
       const q=16+i*11
       line(q-3,-14,q-3,14,k,3.2);line(q,-12,q,12,'#4d94b7',2.2)
     }
     line(0,0,35,0,k,6);line(0,0,35,0,paper,2.2)
     shine(32,0,8,paper)
   }
   c.restore()
   gun(id,x-11,y+5,1.27)
 }
 function card(item,index,y,evo,time,keyboard){
   const id=item.id??s.rogue.cards.id,weapon=s.rogue.guns[id],current=weapon.stars%3
   const k=evo?branch[index]:s.colors[id],upgrade=!evo&&current===2
   const tone=upgrade?gold:k
   box(31,y+4,328,108,16,'#031a2d')
   box(31,y,328,108,16,gradient(y,108,evo?'#343552':'#184961',evo?'#182344':'#0a3149'),tone,1.6)
   box(35,y+4,320,100,13,null,'rgba(214,255,250,.095)')
   box(32,y+15,3,78,2,tone)
   const center=79
   badge(center,y+44,30,k)
   if(evo)roundArt(id,center,y+44,index,k,time)
   else gun(id,center,y+44,1.64)
   if(keyboard){
     box(38,y+7,19,19,6,ink,'#64969d')
     label(String(index+1),47.5,y+17,11,paper,true)
   }
   if(evo){
     box(54,y+81,50,18,7,k)
     label('第 '+(weapon.evos.length+1)+' 阶',center,y+90,11,ink,true)
   }else stars(center,y+89,7.7,current,true)
   for(let i=0;i<8;i++)line(119,y+14+11*i,119,y+18+11*i,'#487188',1)
   textFit(evo?item.name:s.weapons[id],132,y+25,19,129,tone)
   if(evo){
     const prev=weapon.evos.lastIndexOf(index)
     const prior=prev>=0?evolutions(id,weapon.evos.slice(0,prev))[index]:null
     textFit('分支 Lv.'+(item.rank||1),344,y+25,12.2,78,muted,true,'right')
     detail(item.desc,132,y+59,212)
     label(prior?'强化「'+prior.name+'」':'解锁新分支',132,y+89,12,k,true,'left')
   }else{
     textFit(item.name,344,y+25,12.2,78,muted,true,'right')
     detail(item.desc,132,y+56,212)
     const step=upgrade?'三星集齐，立即进阶':(weapon.evos.length?'已进阶 '+weapon.evos.length+' 次   ·   ':'')+'还差 '+(2-current)+' 星进阶'
     textFit(step,132,y+87,12.4,190,upgrade?gold:mint)
   }
   chev(340,y+89,4.2,tone)
 }
 function summaryLine(slot,y){
   const id=s.guns[slot],r=s.rogue.guns[id],k=s.colors[id],n=r.stars
   const list=r.evos.map((branch,i)=>evolutions(id,r.evos.slice(0,i))[branch].name)
   box(31,y,328,87,15,gradient(y,87,'#15415b','#0a2c43'),s.weapon===slot?k:'#356780',1.3)
   badge(73,y+34,23,k)
   gun(id,73,y+34,1.37)
   if(n===9)label('已满阶',73,y+71,12,gold,true)
   else stars(73,y+71,6.7,n%3)
   textFit(s.weapons[id]+(r.evos.length?'  ·  '+r.evos.length+' 阶':''),116,y+20,16.5,157,k)
   const equipped=!!s.owned[slot]
   label(equipped?(slot?s.ammo[slot]+' / '+s.capacity[slot]:s.ammo[0]+' / ∞'):'待拾取',344,y+20,12.5,muted,true,'right')
   const stats=['伤害 +'+Math.ceil(n/3)*15+'%','射速 +'+Math.floor((n+1)/3)*12+'%','容量 +'+(s.capacity[slot]-capacity[id])]
   textFit(stats.join('    '),116,y+44,12.5,230,paper)
   textFit(list.length?list.join('  ·  '):'尚未进阶',116,y+67,12.6,230,list.length?gold:muted)
 }
 function modal(H,top,bottom,keyboard){
   const r=s.rogue,p=r.cards,evo=p.kind==='evo',summary=p.kind==='summary',free=p.free??r.free??0
   const count=summary?4:p.options.length,dh=summary?96:120
   const content=116+count*dh,hasButton=summary||free>0
   const h=content+(summary?94:hasButton?66:43)
   const z=Math.min(1,(H-top-bottom-12)/(h+24))
   const centerY=top+(H-top-bottom-h*z)/2+7*z
   function hit(x,y,w,height,index){touch(195+(x-195)*z,centerY+y*z,w*z,height*z,index)}
   c.save()
   c.fillStyle='rgba(1,15,31,.79)';c.fillRect(0,0,390,H)
   c.translate(195,centerY);c.scale(z,z);c.translate(-195,0)
   const k=evo?gold:mint
   const clock=s.clock
   box(14,6,362,h,23,'rgba(0,9,23,.7)')
   box(14,0,362,h,23,gradient(0,h,evo?'#2d3055':'#0b3e54','#061d32'),k,1.7)
   box(20,6,350,h-12,19,null,'rgba(204,247,255,.14)')
   for(let x of [31,359])for(let y of [18,h-18]){
     ring(x,y,3,'#407589',ink);ring(x-.6,y-1,1.05,paper)
   }
   label('第'+(s.level<5?'一':'二')+'章',45,25,13,k,true,'left')
   label('Lv.'+(p.kind==='star'?r.level+1:r.level)+' / 21',345,25,13,k,true,'right')
   emblem(k,clock)
   const title=summary?'本章配装':evo?s.weapons[p.id??p.options[0].id]+'进阶':free?'出发前整备':'武器升星'
   textFit(title,195,62,24,292,paper,true,'center')
   const hint=summary?'本关上限 Lv.'+r.cap+'      铆钉回收 '+r.recovery+' / 12'
      :evo?'选择一项新能力，立即补满该武器弹药'
      :free?'补选前几关的强化，还剩 '+free+' 次':'同一把武器集齐 3 颗星即可进阶'
   textFit(hint,195,94,13.2,313,muted,true,'center')
   for(let i=0;i<count;i++){
     const y=116+i*dh
     if(summary)summaryLine(i,y)
     else{
       card(p.options[i],i,y,evo,clock,keyboard)
       hit(31,y,328,108,i)
     }
   }
   if(hasButton){
     const txt=summary?'返回':('自动分配'+(keyboard?'   F':''))
     const y=content+(summary?35:7)
     if(summary)label('铆钉枪每命中 12 次，为副武器补弹，最多补到一半',195,content+11,12,muted,true)
     box(43,y,304,41,14,summary?mint:'#183d54',summary?'#b5ffff':'#648b9e',1)
     label(txt,195,y+21,15,summary?ink:paper,true)
     hit(43,y-1,304,44,summary?-1:-2)
   }else{
     const tip=keyboard?'数字键 1–'+count+' 选择':'点选一项强化'
     label('已暂停   ·   '+tip,195,content+13,12,muted,true)
   }
   c.restore()
 }
 function hud(row,keyboard){
   const r=s.rogue,g=r.guns[s.guns[s.weapon]],y=row-35,mid=y+14
   const full=r.level>=r.cap,xp=full?1:clamp(r.xp,0,1)
   box(10,y,370,28,10,'rgba(3,30,47,.94)','#4c8d9d')
   label('Lv.'+r.level,20,mid,13,gold,true,'left')
   box(60,y+10,81,8,4,'#25536b')
   if(xp>0)box(60,y+10,81*xp,8,4,full?gold:mint)
   for(let i=1;i<4;i++)line(60+81*i/4,y+11,60+81*i/4,y+17,'#092c44',1.2)
   if(g.stars===9)label('满阶',174,mid,12,gold,true)
   else if(g.evos.length){
     label(g.evos.length+'阶',155,mid,10.5,gold,true)
     stars(184,mid,5,g.stars%3)
   }else stars(174,mid,6.4,g.stars%3)
   line(204,y+7,204,y+21,'#397488',1)
   label('回收 '+r.recovery+'/12',249,mid,12,muted,true)
   box(294,y+3,82,22,8,'#124a5d')
   label(keyboard?'配装  B':'本章配装',331,mid,12,mint,true)
   chev(365,mid,3.8,mint)
   touch(10,y-3,370,33,-1)
 }
 function slotBadge(id,x,y){
   const g=s.rogue.guns[id]
   if(!g?.stars)return
   const tier=g.evos.length
   box(x+47,y-2,20,14,5,tier?'#ffcb66':'#245969',tier?'#ffeaad':'#6bb4c6')
   star(x+53,y+5,4.4,tier?ink:gold)
   label(g.stars,x+62,y+5.3,10,tier?ink:paper,true)
 }
 function pause(y){
   const r=s.rogue
   box(53,y+277,284,36,11,'#114354','#4cadad')
   star(72,y+295,8,gold)
   label('本章配装',91,y+295,14,mint,true,'left')
   if(r.seed>0)textFit('航线 #'+r.seed,194,y+295,11.5,80,muted,false,'center')
   label('Lv.'+r.level+' / 21',303,y+295,13,gold,true,'right')
   chev(320,y+295,4,mint)
   touch(53,y+276,284,38,-1)
 }
 return {modal,hud,slotBadge,pause}
}
