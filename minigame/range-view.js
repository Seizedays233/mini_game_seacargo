'use strict'
const catalog=require('./rogue-catalog')
const shop=require('./workshop')
const presets=require('./range-saves')
const {chargeTime}=require('./arsenal')

const mint='#73f6d8',gold='#ffce6a',ice='#efffff',soft='#a5d0e0',deep='#062536'
const modes=['单体靶','密集鱼群','无限刷怪','首领陪练']
const rates=[1,.5,.25],perPage=4
const total=data=>data.guns.reduce((n,g)=>n+g.stars,0)
const number=n=>n>=1e6?(n/1e4).toFixed(1)+'万':String(Math.round(n||0))
function createRangeView(c,s,art,ui,session){
 const {box,label,line,ring,measure,register,gradient,clear,battle}=ui
 const {bank,loadout,original}=session,room=s.chamber
 let panel='',selected=null,rows=[],page=0,busy=false,stopped=false,auto=false,photo=false,rate=0
 let message='',until=0
 const current=()=>({...loadout,weapon:s.weapon})
 const blocked=()=>!!(panel||busy||stopped)
 function toast(str){message=str;until=Date.now()+2200}
 function tick(manual){
   if(!auto||manual)return
   const e=room.target()
   if(!e){s.off();return}
   const charging=s.guns[s.weapon]===5&&s.charge<chargeTime
   s.aim(e.x-s.p.x,e.y-s.p.y,charging?12:42)
 }
 function pause(){if(!panel&&!busy){stopped=true;photo=false;clear()}}
 function open(view){panel=view;clear()}
 function list(){
   rows=bank.list()
   page=Math.max(0,Math.min(page,Math.ceil(rows.length/perPage)-1))
   open('list')
 }
 function detail(entry){selected=entry;open('detail')}
 function back(){
   if(photo)photo=false
   else if(panel==='remove'||panel==='code')open('detail')
   else if(panel==='detail')list()
   else if(panel)open('')
   else{stopped=!stopped;clear()}
 }
 async function write(id){
   busy=true;clear()
   try{
     if(id==='Code'){
       const code=presets.encode(selected.snapshot)
       if(!code)return toast('配装数据不完整')
       if(await session.copyText?.(code))toast('分享码已复制，好友可在靶场导入')
       else open('code')
       return
     }
     if(id==='Import'){
       if(!session.input)return toast('当前环境不支持输入分享码')
       const code=await session.input('粘贴配装分享码','')
       if(code==null)return
       const data=presets.decode(code.trim())
       if(!data)return toast('分享码无效，请检查是否复制完整')
       detail({name:'分享的配装',snapshot:data})
       return
     }
     const rename=id==='Rename',data=rename||id==='Keep'?selected.snapshot:current()
     const initial=rename?selected.name:presets.suggest(data)
     const name=session.input?await session.input((rename?'重命名':'收藏配装')+'（最多 '+presets.maxName+' 字）',initial):initial
     if(name==null)return
     const res=rename?bank.rename(selected.id,name):bank.save(data,name)
     if(!res.ok)return toast(res.error)
     if(panel){
       const found=bank.list().find(v=>v.id===res.id)
       if(found)detail(found)
     }
     toast(res.duplicate?'这套配装已收藏':(rename?'已改名为「':'已收藏「')+res.name+'」')
   }catch(_){toast('操作未完成，请重试')}
   finally{busy=false}
 }
 function act(id){
   if(busy)return
   const k=id.slice(5)
   if(k==='Exit'){session.leave();return}
   if(k==='Restore'){photo=false;return}
   if(k==='Back'){back();return}
   if(k==='KeepNow')return write('Save')
   if(k==='List'){page=0;list();return}
   if(k==='Close'){open('');return}
   if(k==='Prev'||k==='Next'){page+=k==='Prev'?-1:1;list();return}
   if(k==='Current'){detail({name:'正在试射',snapshot:current()});return}
   if(k==='Original'){detail({name:session.home?'入场配装':'本局配装',snapshot:original});return}
   if(k.startsWith('Item')){
     const entry=rows[+k.slice(4)]
     if(entry)detail(entry)
     return
   }
   if(['Save','Keep','Rename','Import','Code'].includes(k))return write(k)
   if(k==='Try'){session.load(selected.snapshot,room.mode);return}
   if(k==='Delete'){open('remove');return}
   if(k==='Confirm'){
     const res=bank.remove(selected.id)
     if(res.ok){list();toast('已移出收藏')}
     else toast(res.error)
     return
   }
   if(k==='Rate'){rate=(rate+1)%rates.length;return}
   if(k==='Stop'){back();return}
   if(k==='Auto'){
     auto=!auto;s.off()
     if(auto)toast('自动瞄准最近目标，切枪后继续开火')
     return
   }
   if(k==='Photo'){
     clear();photo=true
     message='轻点画面恢复操作';until=Date.now()+900
     return
   }
   if(k==='Low'){room.setLow(!room.low);toast(room.low?'模拟低氧 · 最后一单生效':'已恢复常氧');return}
   if(k==='Reset'||k.startsWith('Mode')){
     clear();room.reset(k==='Reset'?room.mode:Number(k.slice(-1)))
     stopped=false;until=0
   }
 }
 function key(code,on){
   if(busy)return true
   if(code==='Escape'||photo){
     if(on&&(code==='Escape'||code==='Space'))back()
     return true
   }
   if(code==='KeyB'){if(on)panel?back():list();return true}
   if(blocked())return true
   return !/^(Key[WASDR]|Arrow(Left|Right|Down|Up)|Digit[1234]|Space|Shift(Left|Right))$/.test(code)
 }
 function fit(text,x,y,w,size,color=ice,align='center'){
   const width=measure(text,size)
   label(text,x,y,width>w?size*w/width:size,color,true,align)
 }
 function btn(k,x,y,w,h,str,type='',size=14){
   const focus=type==='on',warm=type==='gold',warn=type==='warn'
   const fill=focus?gradient(y,h,'#9effdf','#4be1c7'):warm?gradient(y,h,'#ffe39b','#ffb640'):
     warn?'#572a37':gradient(y,h,'#17495f','#0b3046')
   box(x,y+2,w,h,11,'#041b2c')
   box(x,y,w,h,11,fill,focus?'#c1ffed':warm?'#fff3b3':warn?'#de8173':'#42788b',1.2)
   fit(str,x+w/2,y+h/2+.5,w-9,size,focus||warm?deep:warn?'#ffb39c':ice)
   register('range'+k,x,y,w,h)
 }
 function floor(left,y,w,h){
   c.fillStyle=gradient(y,h,'#0c5469','#03192b');c.fillRect(left,y,w,h)
   // 靶场悬在两条导轨之间。净屏时露出上下舱壁，中央留给弹道。
   const {cx,cy}=room
   c.save();c.translate(cx,cy)
   for(const side of [-1,1]){
     c.save();c.scale(1,side)
     const length=h/2+25
     box(-103,180,206,length,12,'#062338','#184358',3)
     box(-77,183,154,length,6,'#0a3144','#17485c',2)
     for(let i=0;i<length/43;i++){
       const u=231+i*43
       line(-72,u,72,u,'#061d30',3);line(-72,u+2,72,u+2,'#16445a',1)
       for(const a of [-1,1]){
         const x=a*89
         box(x-5,u-36,10,40,3,'#173f54','#031828',2)
         box(x-2,u-18,4,12,2,'#4aa4a4')
         line(a*18,u-12,0,u-20,'#185063',3)
       }
     }
     for(const a of [-1,1]){
       const x=155*a
       line(x,180,x,length,'#042136',10)
       line(x,180,x,length,'#285168',3)
       for(let j=0;j<5;j++)box(x-7,231+52*j,14,8,2,'#1b485d','#052234',2)
     }
     c.restore()
   }
   c.restore()
   for(let i=0;i<7;i++){
     const x=left+w*i/6+Math.sin(s.clock*.4+i)*14
     c.beginPath();c.moveTo(x,y);c.lineTo(x+24,y);c.lineTo(x-48,y+h);c.lineTo(x-125,y+h)
     c.fillStyle=gradient(y,h,'rgba(104,225,247,.06)','rgba(46,204,228,0)');c.fill()
   }
   battle.floor(room.room,s.clock)
 }
 function toolbar(t,row){
   box(0,t-4,390,140,0,gradient(t,140,'#082b40','#061e30'))
   btn('Exit',9,t+9,53,38,'‹ 退出','',13)
   label('深海靶场',141,t+18,20,ice,true)
   label('无限供氧  ·  无限备弹',141,t+40,12,mint,true)
   btn('Save',221,t+9,73,38,'★ 收藏','gold')
   btn('List',300,t+9,81,38,'配装库 ›')
   modes.forEach((name,i)=>btn('Mode'+i,9+i*94,t+56,90,37,name,i===room.mode?'on':''))
   const caption=room.mode===2?'波次':room.mode===3?'轮次':'击退'
   ;[['秒伤',room.dps],['累计',s.damageDealt],[caption,room.mode>=2?room.wave:s.kills]].forEach(([title,n],i)=>{
     const x=[14,125,240][i]
     label(title,x,t+115,12,soft,true,'left')
     fit(number(n),x+30,t+115,i===2?43:72,16,i===0?gold:ice,'left')
   })
   btn('Reset',319,t+100,61,29,'重置','',13)
   line(0,t+135,390,t+135,'#3e798c')
   if(s.boss){
     const hp=Math.min(1,Math.max(0,s.boss.hp/s.boss.max))
     box(0,t+132,390,5,0,'#321829');box(0,t+132,390*hp,5,0,'#ff8a5e')
   }
   if(loadout.mods.includes('last'))btn('Low',9,t+144,76,30,room.low?'低氧开启':'模拟低氧',room.low?'gold':'',12)
   const y=row-46
   box(0,y-4,390,50,0,'rgba(4,26,42,.85)')
   btn('Auto',10,y,112,37,auto?'自动开火中':'自动开火',auto?'on':'')
   btn('Stop',129,y,74,37,stopped?'继续':'定格',stopped?'gold':'')
   btn('Rate',210,y,65,37,rates[rate]+'×',rate?'on':'')
   btn('Photo',282,y,98,37,'净屏拍摄')
 }
 function album(y,h){
   label('配装收藏',37,y+33,23,ice,true,'left')
   label(rows.length+' / '+presets.limit+'  ·  本机',350,y+34,13,soft,true,'right')
   btn('Current',35,y+62,101,39,'正在试射')
   btn('Original',144,y+62,101,39,session.home?'入场配装':'本局配装')
   btn('Import',253,y+62,102,39,'导入分享码','',13)
   const stride=(h-223)/perPage
   if(!rows.length){
     const m=y+105+stride*2
     ring(195,m-59,38,'#11405a','#397894',2)
     label('★',195,m-60,45,gold,true)
     label('把喜欢的组合留在这里',195,m+5,19,ice,true)
     label('保存升星、进阶、改装和插件，随时回来试射',195,m+37,13,soft)
     btn('KeepNow',93,m+68,204,42,'收藏当前配装','gold')
   }
   rows.slice(page*perPage,(page+1)*perPage).forEach((entry,i)=>{
     const pos=page*perPage+i,d=entry.snapshot,j=y+114+i*stride,ht=stride-8
     box(35,j,320,ht,12,gradient(j,ht,'#124055','#0a2a40'),'#346277')
     fit(entry.name,49,j+ht*.26,211,16,ice,'left')
     label(total(d)+' 星',317,j+ht*.26,13,gold,true,'right')
     label('›',337,j+ht*.52,28,mint,true)
     d.slots.forEach((id,index)=>{
       const x=66+index*68,u=j+ht*.69
       art.gun(x,u,id);label(d.guns[id].stars+'★',x+20,u,11,gold,true,'left')
     })
     register('rangeItem'+pos,35,j,320,ht)
   })
   const pages=Math.ceil(rows.length/perPage)
   if(page>0)btn('Prev',35,y+h-103,90,34,'‹ 上一页','',13)
   if(pages)label((page+1)+'  /  '+pages,195,y+h-85,14,soft,true)
   if(page+1<pages)btn('Next',265,y+h-103,90,34,'下一页 ›','',13)
   btn('Close',35,y+h-58,320,43,'返回靶场','on',16)
 }
 function details(y,h){
   const d=selected.snapshot
   fit(selected.name,38,y+32,236,21,ice,'left')
   label(total(d)+' 星',349,y+32,17,gold,true,'right')
   const step=(h-232)/4
   d.slots.forEach((id,index)=>{
     const g=d.guns[id],j=y+58+step*index,ht=step-6
     box(35,j,320,ht,11,'#08283c',d.weapon===index?'#c89449':'#275267')
     art.gun(63,j+ht*.24,id)
     label(s.weapons[id],89,j+ht*.24,15,s.colors[id],true,'left')
     label('改装 Lv.'+d.levels[shop.groups[0].slots[id]]+'    '+g.stars+' 星',341,j+ht*.24,13,gold,true,'right')
     const evo=g.evos.map((b,i)=>catalog.evolutions(id,g.evos.slice(0,i),g.perks)[b]?.name).filter(Boolean)
     fit(evo.join('  ·  ')||'尚未进阶',49,j+ht*.54,292,13,evo.length?mint:soft,'left')
     const perks=catalog.counts(g).map((n,k)=>n?catalog.perks[k][1]+(n>1?'×'+n:''):'').filter(Boolean)
     fit(perks.join('  ')||'基础参数',49,j+ht*.81,292,12,soft,'left')
   })
   const mods=d.mods.map(id=>shop.plugins.find(p=>p.id===id)?.name)
   fit('插件   '+(mods.join('  ·  ')||'未装配'),195,y+h-158,306,13,soft)
   if(selected.id){
     btn('Rename',35,y+h-135,94,36,'重命名')
     btn('Delete',136,y+h-135,75,36,'删除','warn')
   }else btn('Keep',35,y+h-135,176,36,'★ 收藏配装','gold')
   btn('Code',219,y+h-135,136,36,'复制分享码')
   btn('Back',35,y+h-86,103,44,'‹ 收藏列表')
   btn('Try',146,y+h-86,209,44,'装配试射','on',17)
   label('仅在靶场生效，不改变航程和仓库',195,y+h-21,12,soft)
 }
 function overlay(H,t,b){
   c.fillStyle='rgba(1,13,24,.79)';c.fillRect(0,0,390,H)
   const small=panel==='remove'||panel==='code'
   const h=small?244:Math.min(670,H-b-t-20),y=t+(H-t-b-h)/2
   box(16,y,358,h,22,gradient(y,h,'#144860','#072638'),'#649cac',2)
   box(21,y+5,348,h-10,18,null,'#286276')
   if(panel==='list')album(y,h)
   else if(panel==='detail')details(y,h)
   else if(panel==='remove'){
     label('删除这套配装？',195,y+47,23,ice,true)
     fit(selected.name,195,y+96,310,18,gold)
     label('删除后无法恢复，当前试射不受影响',195,y+137,14,soft)
     btn('Back',37,y+176,150,44,'取消')
     btn('Confirm',203,y+176,150,44,'确认删除','warn')
   }else{
     label('配装分享码',195,y+40,20,ice,true)
     const code=presets.encode(selected.snapshot)
     ;(code.match(/.{1,28}/g)||[]).forEach((part,i)=>fit(part,195,y+80+i*23,313,15,gold))
     label('复制失败，可截图保存分享码',195,y+153,13,soft)
     btn('Back',37,y+177,316,43,'返回')
   }
 }
 function draw(H,t,b,row){
   if(photo)register('rangeRestore',0,0,390,H)
   else if(panel)overlay(H,t,b)
   else toolbar(t,row)
   if(Date.now()<until){
     const y=panel?t+9:photo?H-b-76:row-91
     const w=Math.min(364,measure(message,14)+38)
     box(195-w/2,y,w,34,16,'rgba(3,21,36,.96)','#508b96')
     fit(message,195,y+17,w-19,14,gold)
   }
 }
 return {draw,floor,blocked,tick,pause,key,act,clean:()=>photo,automatic:()=>auto,
   status:()=>({name:modes[room.mode],stopped,photo,auto,dps:room.dps}),
   speed:()=>blocked()?0:rates[rate],
   zoom:(t,pb)=>Math.min(1,Math.max(.35,(pb-t-(photo?0:139))/426)),
   center:(t,pb)=>(t+pb+(photo?0:137))/2}
}
module.exports=createRangeView
