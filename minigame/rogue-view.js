'use strict'
// 选择与配装总览共用同一张邮局工单。面板缩放后回写屏幕命中框，避免小屏点偏。
const {evolutions,counts,perks,farPerk,discRank,gated,unlocked}=require('./rogue-catalog')
const {chapterLimit}=require('./rogue')
const {capacity}=require('./arsenal')
const ink='#041a33',mint='#79f9da',paper='#fff8e2',gold='#ffd36c',muted='#bce1ec'
const branch=['#ffb365','#ff99d1','#7aeaf7','#ffc955','#94f4ad','#bcabff']
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
module.exports=function createRogueView(c,s,art,ui){
 const {box,ring,line,label,gradient,measure}=ui
 const skin=ui.skin||require('./harbor-ui').skin(c,ui)
 const touch=(x,y,w,h,index)=>s.rogue.buttons.push({x,y,w,h,index})
 function brass(y,h){
   const metal=gradient(y,h,'#fffbd1','#ffce5f')
   metal.addColorStop(.35,'#ffc441');metal.addColorStop(.76,'#ce6924')
   return metal
 }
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
 // 按机制拆成两行，条件和数值不在数字中间换行。烫金卡保留两行完整的前后对照。
 function effectRows(item,y,evo,k){
   if(evo){
     textFit(item.lead,131,y+47,14.7,215,paper)
     textFit(item.detail,131,y+68,13.6,215,'#d9f0f6',false)
     return
   }
   item.rows.forEach(({label:stat,before,after},i)=>{
     const cy=y+47+i*21
     textFit(stat,131,cy,13.6,90,paper)
     textFit(String(before),261,cy,13,39,muted,false,'right')
     chev(272,cy,4,muted)
     textFit(after,344,cy,15.5,63,item.rare?gold:k,true,'right')
   })
   if(item.hint)textFit(item.hint,131,y+68,13.2,215,'#d9f0f6',false)
 }
 function gun(id,x,y,size){
   c.save();c.translate(x,y);c.scale(size,size);art.gun(0,0,id);c.restore()
 }
 // 武器像从舷窗探出来，玻璃反光裁在轮廓内，不盖住枪和弹道。
 function badge(x,y,r,k){
   ring(x,y+2,r+2,'#021528')
   ring(x,y,r+1,gradient(y-r,r*2,'#f2ffff',k),ink,2)
   ring(x,y,r-2,gradient(y-r,2*r,'#072442','#187693'),ink,1.5)
   c.save();c.clip()
   line(x-10,y-r,x-r,y+12,'#b7ffff23',8)
   line(x+3,y-r,x-r,y+r,'#b7ffff23',3)
   ring(x+r*.56,y-r*.38,r*.09,null,'#aefaff88',1)
   ring(x+r*.43,y-r*.58,1.25,'#edffff99')
   c.restore()
   for(const d of [-1,1])ring(x+d*r,y,2.1,gold,ink,1)
 }
 // 升星与进阶共用带邮差双翼的珐琅章。
 function emblem(k,time){
   c.save();c.lineJoin='round'
   for(const sign of [-1,1]){
     for(let i=0;i<3;i++){
       const a=195+sign*18,b=195+sign*(57-i*7),y=3+i*6
       c.beginPath();c.moveTo(a,y+4);c.lineTo(b,y-3)
       c.quadraticCurveTo(b-sign*2,y+4,b-sign*8,y+5)
       c.lineTo(a,y+11);c.closePath()
       c.fillStyle=brass(y-2,10);c.fill();c.strokeStyle=ink;c.lineWidth=1.8;c.stroke()
     }
   }
   ring(195,12,26,brass(-15,52),ink,2.8)
   ring(195,11,21,gradient(-10,42,k===gold?'#fa5933':'#058697',k===gold?'#8d1c33':'#083456'),ink,2)
   ring(195,11,18.5,null,'#ffffdf50',1)
   star(195,12,16,'#ec8937','#4d2523')
   star(195,10,15,gradient(-3,26,'#fffab3','#ffae24'),'#ffda64')
   shine(192,7,4.5,'#fffddc')
   for(const d of [-1,1])shine(195+d*34,-1,4.5+Math.sin(time*3+d),paper)
   c.restore()
 }
 // 升星从潜水员身边泛起水纹，星星落在这次强化的枪位上。全程不拦截操作。
 function reward(fx,px,py,x,y){
   const t=s.clock-fx.at
   if(t<0||t>1.08||s.mode!=='play')return
   const color=s.colors[fx.id],accent=fx.evo?gold:color,burst=fx.evo?12:8
   const k=clamp(t/.58,0,1),out=1-(1-k)**3
   c.save()
   if(k<1){
     c.globalAlpha=.88*(1-k*k)
     const radius=23+(fx.evo?60:40)*out
     for(let i=0;i<4;i++){
       const a=i*Math.PI/2+k*1.4
       c.beginPath();c.arc(px,py,radius,a,a+1.03)
       c.strokeStyle=accent;c.lineWidth=3.5-2.5*k;c.stroke()
       c.beginPath();c.arc(px,py,radius-4,a+.05,a+.74)
       c.strokeStyle=paper;c.lineWidth=1.3;c.stroke()
     }
     for(let i=0;i<burst;i++){
       const a=(i+.2)*Math.PI*2/burst,r=radius+(i%3)*5
       const u=px+Math.cos(a)*r,v=py+Math.sin(a)*r-13*k*k
       if(i%2)shine(u,v,2+4*Math.sin(Math.PI*k),i%3?paper:gold)
       else ring(u,v,1.8+i%3,null,accent,1.3)
     }
   }
   const a=clamp((t-.12)/.57,0,1),v=a*a*(3-2*a)
   const sx=px+(x-px)*v+Math.sin(a*Math.PI)*(x<px?-38:38)
   const sy=py-34+(y-py+34)*v-Math.sin(a*Math.PI)*51
   if(a<1){
     c.globalAlpha=1
     const size=8+5*(1-v)+Math.sin(Math.min(1,t/.25)*Math.PI)*5
     c.save();c.translate(sx,sy);c.rotate(v*2*Math.PI)
     ring(0,0,size+4,'rgba(9,48,67,.85)',accent,1.5)
     star(0,1,size,'#ef8b2b','#63371b');star(0,0,size-1,'#ffce47','#ffed93')
     shine(-size*.2,-size*.25,3,paper);c.restore()
   }
   if(t>.54){
     const u=(t-.54)/.54
     c.globalAlpha=Math.sin(u*Math.PI)
     box(x-35,y-34,70,68,13,null,accent,3)
     for(const dir of [-1,1])shine(x+dir*32,y-29+dir*4,7,paper)
     star(x,y-33,7+3*Math.sin(u*Math.PI),gold,ink)
   }
   if(t<.88){
     const by=py-70-11*out
     c.globalAlpha=clamp(t*12,0,1)*clamp((.88-t)*6,0,1)
     box(px-52,by-14,104,28,13,'#072a40',accent,1.6)
     gun(fx.id,px-28,by,.85)
     label(fx.paired?'联动！':fx.evo?'进阶！':fx.stars+' 星',px+18,by,14,gold,true)
   }
   c.restore()
 }
 // 进阶图标跟随机制，避免连锁电弧、蓄力等技能都被画成穿透。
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
   }else if(idx===3){
     for(let i=0;i<3;i++){
       const r=i===Math.floor(u*3)?10:7
       star(20+i*6,16-i*15,r,k,ink)
       shine(20+i*6,16-i*15,6,paper)
     }
   }else if(idx===4){
     for(let j of [-1,1]){
       const q=21+5*Math.sin(time*3)*j
       line(q-11,j*10,q+11,j*10,k,5)
       line(q+11*j,j*10,q+4*j,j*3,k,4)
       line(q+11*j,j*10,q+4*j,j*17,k,4)
     }
   }else if(idx===5){
     const pts=[[26,-19],[14,-1],[29,-2],[19,18]]
     for(let j=1;j<4;j++)line(...pts[j-1],...pts[j],k,5)
     shine(26,-19,7,paper);shine(19,18,5+3*u,paper)
   }else if(idx===6){
     for(let j=0;j<3;j++)chev(10+j*11+u*4,0,8,j===2?paper:k)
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
 // 左侧是邮票存根，右侧留出整块深底读数区。烫金双效和进阶沿用同一套分栏。
 function ticket(y,h,seam,tone,rare,evo){
   const edge=rare?brass(y,h):tone
   const bg=gradient(y,h,rare?'#754125':evo?'#3b396b':'#194f70',rare?'#392037':evo?'#13294b':'#082844')
   box(30,y+3,330,h+1,16,'#021426')
   box(31,y,328,h,15,bg,ink,3)
   c.save();c.clip()
   box(30,y,seam-30,h,0,rare?'#b861274a':'#63cdec14')
   line(36,y+38,seam-9,y-14,'#ffffff0f',17)
   line(33,y+50,seam-4,y-6,'#ffffff0f',4)
   line(seam,y+3,seam,y+h-3,'#001a3060',2)
   for(let j=10;j<h-8;j+=9)line(seam,y+j,seam,y+j+3,'#c3f2fc73',1.5)
   for(const t of [y,y+h])ring(seam,t,5,ink,edge,1.2)
   c.restore()
   box(32,y+1,326,h-2,14,null,edge,rare?2.1:1.2)
   line(47,y+3,seam-9,y+3,'#fffee467',1.5)
   line(seam+10,y+3,343,y+3,'#fffee434',1.4)
 }
 function card(item,index,y,evo,time,keyboard){
   const id=item.id??s.rogue.cards.id,weapon=s.rogue.guns[id],current=weapon.stars%3
   const linked=item.partner!=null,derived=!!item.requires
   const k=evo?linked?s.colors[item.partner]:derived?gold:branch[item.branch]||mint:s.colors[id],upgrade=!evo&&current===2
   const tone=item.rare||upgrade?gold:k
   ticket(y,108,119,tone,item.rare,evo)
   const center=76
   badge(center,y+44,30,k)
   if(linked){
     gun(id,center-6,y+33,1)
     gun(item.partner,center+6,y+55,1)
     shine(center+17,y+27,4+Math.sin(time*5),gold)
   }else if(evo){
     const shape={'连锁电':5,加速:6,蓄力:5,追射:0,往返:4,拾取:3,反弹:4,范围:1}
     roundArt(id,center,y+44,derived?[0,1,4,1,0,5,4][id]:shape[item.tag]??item.branch,k,time)
   }
   else if(item.perks?.includes(farPerk))roundArt(id,center,y+44,6,k,time)
   else gun(id,center,y+44,1.64)
   if(item.rare){
     shine(102,y+24,6+2*Math.cos(time*5),gold)
     shine(53,y+62,5+2*Math.sin(time*5),paper)
   }
   if(keyboard){
     box(38,y+7,19,19,6,ink,'#9abfca')
     label(String(index+1),47.5,y+17,11,paper,true)
   }
   if(evo){
     box(center-25,y+81,50,18,7,k)
     label(linked?'联动':derived?'衍生':item.branch<3?'专属':'通用',center,y+90,11,ink,true)
   }else stars(center,y+89,7.7,current,true)
   const title=evo?item.tag:item.name
   const tag=item.rare?ink:evo?k:paper
   const w=Math.min(96,measure(title,12.5)+16)
   textFit(evo?item.name:s.weapons[id],131,y+23,18,206-w,tone)
   box(345-w,y+11,w,23,7,item.rare?brass(y+11,29):'#051c34',item.rare?ink:'#a1edff55',1)
   textFit(title,345-w/2,y+23,12.5,w-10,tag,true,'center')
   effectRows(item,y,evo,k)
   if(evo){
     const prev=weapon.evos.lastIndexOf(item.branch)
     const prior=prev>=0?evolutions(id,weapon.evos.slice(0,prev),weapon.perks)[item.branch]:null
     let hint=prior?'强化「'+prior.name+'」至 '+item.rank+' 级':'解锁新分支'
     if(linked)hint='与'+s.weapons[item.partner]+'联动'
     else if(derived)hint='源自'+item.condition
     else if(weapon.stars<9){
       const next=evolutions(id,[...weapon.evos,item.branch],weapon.perks)[gated]
       if(next.eligible&&next.requires.includes(item.branch)&&next.requires.length===item.rank)hint='后续可抽「'+next.name+'」'
     }
     textFit(hint,131,y+90,12.4,196,k)
   }else{
     const next=upgrade?'立即进阶':'还差 '+(2-current)+' 星进阶'
     const step=item.grant?item.grant+' · '+next:next
     textFit(step,131,y+90,12.4,196,upgrade?gold:mint)
   }
   ring(340,y+89,9,ink,'#dbffff3d')
   chev(341,y+89,4.2,tone)
 }
 function summaryLine(slot,y){
   const id=s.guns[slot],r=s.rogue.guns[id],k=s.colors[id],n=r.stars
   const list=r.evos.map((branch,i)=>{
     const o=evolutions(id,r.evos.slice(0,i),r.perks)[branch]
     return o.partner==null?o.name:o.name+(unlocked(s.rogue.weaponLevels,id,o.partner)?'':'（改装不足）')
   })
   ticket(y,87,104,s.weapon===slot?k:'#477d96')
   badge(68,y+34,23,k)
   gun(id,68,y+34,1.37)
   if(n===9)label('已满阶',68,y+71,12,gold,true)
   else stars(68,y+71,6.7,n%3)
   textFit(s.weapons[id]+(r.evos.length?'  ·  '+r.evos.length+' 阶':''),116,y+20,16.5,157,k)
   textFit(s.ammo[slot]+' / ∞',344,y+20,12.5,78,muted,true,'right')
   const names=['伤害','射速','弹匣','换弹','首发','尾段','换枪','冲刺','远投']
   const levels=counts(r)
   if(id===6)levels[farPerk]=discRank(r)
   const stats=levels.map((v,i)=>!v?'':names[i]+'+'+(i===2?s.capacity[slot]-capacity[id]:perks[i][2]*v+'%')).filter(Boolean)
   if(!stats.length)stats.push('尚未升星')
   const rows=stats.length>4?[stats.slice(0,4),stats.slice(4)]:[stats]
   rows.forEach((line,i)=>textFit(line.join(line.length>4?' ':'   '),116,y+(rows.length>1?38+i*15:44),12.5,230,paper))
   textFit(list.length?list.join('  ·  '):'尚未进阶',116,y+71,12.6,230,list.length?gold:muted)
 }
 function video(H,top,bottom,keyboard){
   const demo=!!s.demoDone,done=s.demoTime<=0
   const y=top+(H-top-bottom-234)/2
   s.rogue.buttons=[]
   c.fillStyle='rgba(0,11,26,.88)';c.fillRect(0,0,390,H)
   skin.frame(26,y,338,234,20)
   emblemAt(195,y)
   label(demo?'激励视频 · 试玩模拟':'正在播放激励视频',195,y+48,20,paper,true)
   label('看完换三张新卡，本级限一次',195,y+79,14,muted,true)
   if(!demo)return
   if(!done){
     box(73,y+116,244,10,5,'#061c30','#427a92')
     box(74,y+117,Math.max(2,242*(1-s.demoTime/3)),8,4,gradient(y+117,8,'#ccffed','#21cead'))
     label('剩余 '+Math.ceil(s.demoTime)+' 秒',195,y+146,13,gold,true)
   }else label('可以刷新了',195,y+126,19,gold,true)
   skin.key(60,y+169,270,45,done?'mint':'blue',13)
   label((done?'换一批':'保留原卡')+(keyboard?'   ↵':''),195,y+192,16,done?ink:paper,true)
   touch(60,y+169,270,45,-4)
 }
 function emblemAt(x,y){
   c.save();c.translate(x-195,y-11);emblem(gold,s.clock);c.restore()
 }
 function refreshButton(p,free,keyboard,y,hit){
   const x=free?166:62,w=free?187:266
   const ready=!p.refreshed&&s.rewardType!=='none'
   const text=p.refreshed?'本级已刷新':s.rewardType==='none'?'视频暂不可用':'看视频换一批'+(keyboard?'  R':'')
   skin.key(x,y,w,42,ready?'gold':'off',13)
   if(ready){
     // 预留金色海浪的两侧端头，键盘提示与播放图标作为整体居中。
     const room=w-66-23,cx=x+(w-23-Math.min(room,measure(text,15)))/2+8.5
     box(cx-8.5,y+14,17,14,4,ink)
     c.fillStyle=paper;c.beginPath();c.moveTo(cx-3,y+16.5);c.lineTo(cx+4,y+21);c.lineTo(cx-3,y+25.5);c.fill()
     hit(x,y,w,42,-3)
     textFit(text,x+w/2+11.5,y+21.5,15,room,ink,true,'center')
   }else{
     textFit(text,x+w/2,y+21.5,15,w-32,muted,true,'center')
   }
 }
 function modal(H,top,bottom,keyboard){
   if(s.adBusy)return video(H,top,bottom,keyboard)
   const r=s.rogue,p=r.cards,evo=p.kind==='evo',summary=p.kind==='summary',free=p.free??r.free??0
   const count=summary?4:p.options.length,dh=summary?96:120
   const content=116+count*dh
   const h=content+94
   const z=Math.min(1,(H-top-bottom-12)/(h+24))
   const centerY=top+(H-top-bottom-h*z)/2+7*z
   function hit(x,y,w,height,index){touch(195+(x-195)*z,centerY+y*z,w*z,height*z,index)}
   c.save()
   c.fillStyle='rgba(1,15,31,.79)';c.fillRect(0,0,390,H)
   c.translate(195,centerY);c.scale(z,z);c.translate(-195,0)
   const k=evo?gold:mint
   const clock=s.clock
   skin.frame(14,0,362,h,23)
   label(require('./chapters').labels[require('./chapters').chapterOf(s.level)],45,25,13,k,true,'left')
   label('Lv.'+(p.kind==='star'?r.level+1:r.level)+' / '+chapterLimit(s.level),345,25,13,k,true,'right')
   emblem(k,clock)
    const fx=r.upgradeFx
    if(fx&&!summary&&clock>=fx.cardAt&&clock-fx.cardAt<.5){
      const v=(clock-fx.cardAt)*2
      c.save();c.globalAlpha=1-v
      for(const d of [-1,1])for(let i=0;i<3;i++){
        const x=195+d*(25+v*(42+i*13)),y=11+(i-1)*(8+v*10)
        if(i===1)star(x,y,8-v*3,gold,ink)
        else shine(x,y,6-v*2,paper)
      }
      c.restore()
    }
   const title=summary?'本章配装':evo?s.weapons[p.id??p.options[0].id]+'进阶':free?'出发前整备':'武器升星'
   const space=Math.min(284,measure(title,24))/2+14
   for(const d of [-1,1]){
     const x=195+d*space
     line(x,62,195+d*151,62,'#71c8d26b',1.2)
     shine(x,62,4,k)
   }
   textFit(title,195,64,24,284,ink,true,'center')
   textFit(title,195,62,24,284,evo?gold:paper,true,'center')
   const hint=summary?'本关上限 Lv.'+r.cap
      :evo?'选择一项新能力'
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
   const y=content+34
   if(summary){
     textFit('备弹无限，打空自动换弹。切枪后仍会继续装填。',195,content+11,12.5,322,muted,true,'center')
     skin.key(43,y,304,41,'mint',14)
     label('返回',195,y+21,15,ink,true)
     hit(43,y-1,304,44,-1)
   }else{
     let tip=p.error||(p.refreshed?'本级刷新已用完':s.rewardType==='none'?'选择一项强化':evo?'刷新优先出现其他分支':'每级可刷新一次，升星与进阶共用')
     if(keyboard)tip='1–3 选择   ·   '+tip
     textFit(tip,195,content+11,12.5,314,p.error?gold:muted,true,'center')
     if(free){
       skin.key(37,y,119,42,'blue',13)
       label('自动分配'+(keyboard?'  F':''),96,y+21,14,paper,true)
       hit(37,y,119,42,-2)
     }
     refreshButton(p,free,keyboard,y,hit)
   }
   c.restore()
 }
 function hud(row,keyboard){
   const r=s.rogue,g=r.guns[s.guns[s.weapon]],y=row-35,mid=y+14
   const full=r.level>=r.cap,xp=full?1:clamp(r.xp,0,1)
   box(10,y,370,28,12,'rgba(3,28,51,.95)',ink,2)
   box(11,y+1,368,26,11,null,'#528da3')
   label('Lv.'+r.level,20,mid,13,gold,true,'left')
   box(59,y+8,146,12,6,'#0a243c','#34607a')
   if(xp>0){
     box(60,y+9,144*xp,10,5,full?gold:'#24d3b2')
     if(144*xp>5)box(62,y+10.5,144*xp-4,3,1.5,full?paper:'#a4ffea')
   }
   for(let i=1;i<4;i++)line(60+144*i/4,y+10,60+144*i/4,y+18,'#092c44',1.2)
   if(g.stars===9)label('满阶',249,mid,12,gold,true)
   else if(g.evos.length){
     label(g.evos.length+'阶',226,mid,10.5,gold,true)
     stars(259,mid,5,g.stars%3)
   }else stars(249,mid,6.4,g.stars%3)
   box(294,y+3,82,22,9,'#105263','#36848a')
   line(304,y+4,366,y+4,'#8cffde66',1.2)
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
   skin.key(53,y+277,169,36,'blue',11)
   star(69,y+295,8,gold)
   label('本章配装',83,y+295,13,mint,true,'left')
   label('Lv.'+r.level+' / '+chapterLimit(s.level),201,y+295,12,gold,true,'right')
   chev(211,y+295,3,mint)
   touch(53,y+276,169,38,-1)
 }
 // 用邮戳显示当前枪已集中的次数。信封颜色沿用盖章枪的配色，换枪后亮起。
 function marks(e){
   if(e.hp<=0||(!e.parcel&&!e.stampsByGun))return
   const id=s.guns[s.weapon],n=e.stampsByGun?.[id]||0
   if(!n&&!e.parcel)return
   const x=e.x,y=e.y-e.r-12,w=(e.parcel?20:0)+n*11
   box(x-w/2-3,y-8,w+6,16,7,'rgba(1,17,35,.93)','#4e8997',.9)
   if(e.parcel){
     const a=x-w/2+2,k=s.colors[e.parcel.id]
     box(a,y-5,15,10,2,k)
     line(a,y-4,a+7.5,y+1,ink,1.4);line(a+7.5,y+1,a+15,y-4,ink,1.4)
     if(e.parcel.id!==id)shine(a+14,y-5,4+Math.sin(s.clock*7),paper)
   }
   for(let j=0;j<n;j++)star(x+w/2-5.5-11*j,y,5,gold)
 }
 return {modal,hud,slotBadge,pause,marks,reward}
}
