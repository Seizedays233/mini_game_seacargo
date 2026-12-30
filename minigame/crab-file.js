'use strict'
const crab=require('./crab')
const queen=require('./queen')
const createArt=require('./boss-art')
const {bosses}=require('./deep-battle')
const deepArt=require('./deep-art')
const teaArt=require('./tea-art')
const tea=require('./tea-bosses')
const ink='#103446',mint='#70f5dc',paper='#fff5db',gold='#ffcd71',rust='#a43e29'
const {bossLevels}=require('./archive')
const {bossDrops}=require('./collection')
// 各章共用同一张档案卡。新增首领只填小传、后记、档案与掉落资料，不增加页签。
const files={
 ...tea.files,
 [crab.level]:{
   role:'潜艇码头门卫',tags:['固执','敬业','脾气差'],item:'未送达的信',
   story:[
     '蟹不让去应聘门卫的时候，考官问他有什么特长。',
     '“横着走。”',
     '“可是所有螃蟹都会横着走啊？”',
     '“我还能横着不走。”',
     '他当场就被录用了。',
     '自从蟹不让上岗以来，码头已经连续',
     '三年没有丢过一件包裹了。',
     '当然，也没有收到过一件。'
   ],
   emphasis:[3,7],
   note:['港务局早在两年前就决定辞退蟹不让了。','但是辞退通知书一直没有送进去。'],
   facts:[
     ['最喜欢的食物','钳夹面包'],
     ['最讨厌的东西','通行证'],
     ['最大的梦想','买下一扇属于自己的大门'],
     ['个人爱好','在下班时间检查其他门卫的工作'],
     ['口头禅','“规定就是规定！”']
   ]
 },
 [queen.level]:{...queen.file,emphasis:[3,7],item:'熄灭的夜灯'},
 7:{
   role:'盘缆鳗',tags:['勤快','仔细','怕疼'],
   story:[
     '小徒弟头一天上工，就碰上个死结。',
     '“师傅，这根缆绳的另一头在哪儿？”',
     '卷师傅正忙着记账，头也没抬。',
     '“轻轻拽一下，看哪儿动了。”',
     '小徒弟拽了一下。卷师傅点了点头。',
     '他又拽了一下。卷师傅又点了点头。',
     '“师傅，您看我这么拽，对吗？”',
     '“你先松手，让我摇个头。”'
   ],
   emphasis:[7],
   note:['井里从此多了一条安全守则。','收缆前，先请卷师傅把胡子扎好。'],
   facts:[
     ['工龄','打第一口井时就在了'],
     ['随身工具','两只线盘，一把小梳子'],
     ['拿手活儿','单手给缆绳打个活结'],
     ['上班头五分钟','梳胡子'],
     ['口头禅','“别拽，我自己游。”']
   ]
 },
 9:{
   role:'深海鮟鱇',tags:['耳尖','狡猾','嘴馋'],
   story:[
     '银鱼夜校正在上一堂安全课。',
     '老师问大家，海沟里亮起一盏灯，该怎么办？',
     '“快跑！是鮟鱇！”',
     '“那要是亮起三盏灯呢？”',
     '“是夜宵船！”',
     '“那三盏灯，是横着排，还是竖着排呀？”',
     '“横着排！”全班齐声回答。',
     '老师慢慢地放下了粉笔。',
     '“刚才后面那两个问题是谁问的？”'
   ],
   emphasis:[8],
   note:['第二天晚上，万籁井底果然亮起了三盏灯。','横着排的。','可惜，一条小银鱼也没上当。','第三天，老师在课堂上问大家。','“谁能说说，昨晚那艘夜宵船，','到底是哪里露了馅儿？”','窗外，一盏小灯悄悄往窗边挪了挪。','“老师，这段您讲慢点儿，我记一下。”'],
   facts:[
     ['住址','万籁井底，离井口一声远'],
     ['特长','只听一遍就能学会别人的声音'],
     ['目前正在学习','照相机的快门声'],
     ['最喜欢的运动','钓鱼'],
     ['最讨厌的东西','鱼钩'],
     ['受教育经历','旁听过七届银鱼夜校'],
     ['口头禅','“再往前来一点儿。”']
   ]
 }
}
const notice={title:'辞退通知书',to:'蟹不让先生：',from:'青屿港港务局',lines:[
 '因你拒绝一切人员及包裹入港，','本局决定解除你的门卫职务。','请于收到本通知后，立即放行','前来接替你的新门卫。'
]}
require('./studio-copy').bosses(files,notice,queen.file)
// 遇见解锁小传和档案，击败解锁小传末尾的后记，拾取才解锁第三栏。
function canRead(s){return !!s.crabMail}
function createFile(c,s,ui){
 const {box,line,ring,label,gradient,register,measure,lamp,collection}=ui
 const skin=ui.skin||require('./harbor-ui').skin(c,ui)
 const drawBoss=createArt(c),trench=deepArt(c),porcelain=teaArt(c)
 const portrait={x:0,y:0,state:'fight',phase:1,progress:1,flash:0,strike:0,big:false}
 const name=i=>tea.bosses[i]?.name||bosses[i]?.name||(i===queen.level?queen.name:crab.fullName)
 const known=i=>s.bossMet[i]
 const owns=i=>i===crab.level?canRead(s):i===queen.level?s.queenDrop:!!(s.album[i]&bossDrops[i].bit)
 // 只在已拿到藏品且真正打开第三栏时记录已读。暂停、结算和图鉴入口均走这里。
 const read=new Map()
 function unread(index,viewing){
   const key='bossSeen-'+(s.account.user||'guest')+'-'+index
   if(!read.has(key))read.set(key,!!Number(s.account.get(key)))
   if(viewing&&!read.get(key)){
     read.set(key,true);s.account.put(key,'1')
   }
   return !read.get(key)
 }
 function silhouette(big){
   const k='#031928'
   // 只勾出钳子或伞盖的轮廓，不露出面部和战斗特效。
   if(big){
     for(const side of [-1,1]){
       c.save();c.scale(side,1)
       for(let j=0;j<3;j++){
         c.beginPath();c.moveTo(4+6*j,3)
         c.bezierCurveTo(8+6*j,10,6*j-2,17,4+8*j,22-2*j)
         c.strokeStyle=k;c.lineWidth=4-j*.45;c.stroke()
       }
       c.beginPath();c.moveTo(0,-16);c.lineTo(8,-23);c.lineTo(7,-15)
       c.quadraticCurveTo(20,-12,23,2);c.quadraticCurveTo(16,11,-1,9);c.lineTo(-1,-16);c.fillStyle=k;c.fill()
       c.restore()
     }
   }else{
     ring(0,1,13,k);box(-13,-8,26,17,7,k)
     for(const d of [-1,1]){
       for(let j=0;j<3;j++){
         line(d*6,j*4,d*(17-j*2),j*5+1,k,4)
         line(d*(17-j*2),j*5+1,d*(20-j*3),j*6+6,k,3)
       }
       line(d*10,0,d*19,-6,k,8)
       c.beginPath();c.moveTo(d*18,-7)
       c.arc(d*19,-9,8,-1.52,-2.32);c.closePath();c.fillStyle=k;c.fill()
       line(0,-5,d*8,-15,k,4)
     }
   }
 }
 function porthole(i,x,v){
   const big=i===4||i===9||i===17,seen=known(i)
   ring(x,v,38,'#062c40','#5397a2',1.5)
   ring(x,v,34,seen?gradient(v-34,68,...(big?['#575498','#172953']:['#158d98','#07455b'])):gradient(v-34,68,'#678b9d','#33576d'),'#83cdd1')
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     ring(x+36*Math.cos(a),v+36*Math.sin(a),1.3,'#b5d3c7')
   }
   c.save();c.translate(x,v+2);c.lineCap='round';c.lineJoin='round'
   if(tea.bosses[i]){
     const k=big?.47:.60
     c.scale(k,k)
     porcelain.boss({...portrait,big,tea:i,silhouette:!seen},s.clock)
   }else if(bosses[i]){
     const k=big?.37:.47
     c.scale(k,k)
     if(seen)trench.boss({...portrait,big},s.clock)
     else{
       ring(0,0,big?60:36,'#031928')
       for(const d of [-1,1])ring((big?54:39)*d,6,19,'#031928')
       if(big){line(17,-38,0,-70,'#031928',9);ring(0,-70,12,'#031928')}
     }
   }else if(seen){
     const k=big?.315:.68
     portrait.big=big;c.scale(k,k);drawBoss(portrait,s.clock)
   }else silhouette(big)
   c.restore()
 }
 function list(y,chapter=0){
   reset()
   bossLevels.filter(i=>s.routes[i].chapter.id===chapter+1).forEach((i,j)=>{
     const a=y+144+j*166,seen=known(i)
     box(38,a,314,158,15,gradient(a,158,seen?'#185581':'#113756','#062143'),seen?'#55a3c2':'#305673')
     porthole(i,90,a+74)
     label((chapter+1)+'-'+s.routes[i].number+'  '+s.routes[i].name,143,a+48,14,seen?mint:'#b4d1da',true,'left')
     label(seen?name(i):'？？？',143,a+80,19,seen?gold:'#89a9bb',true,'left')
     line(54,a+117,336,a+117,'#2a596a')
     label(seen?'查看档案':'遇见后解锁小传',55,a+141,13,seen?gold:'#b4d1da',false,'left')
     if(seen){
       line(330,a+134,336,a+141,gold,2.5);line(336,a+141,330,a+148,gold,2.5)
       register('bossOpen'+i,38,a,314,158)
     }else{
       ring(329,a+135,5,null,'#83a6b7',2.4);box(321,a+135,16,13,3,'#9dbac7')
       ring(329,a+140,2,'#14394b');line(329,a+140,329,a+144,'#14394b',2)
     }
   })
 }
 function identity(y,i){
   const {role,tags}=files[i]
   box(38,y,314,90,14,gradient(y,90,'#19516a','#0a394e'),'#3d7b8e')
   porthole(i,94,y+45)
   label(name(i),150,y+22,19,gold,true,'left')
   label(s.routes[i].name+'  ·  '+role,150,y+46,13,'#d5f3fb',true,'left')
   tags.forEach((text,j)=>{
     const u=150+53*j,w=j===2?62:46
     box(u,y+59,w,22,7,'#072d42')
     label(text,u+w/2,y+70,12,j===2?'#ffa079':mint,true)
   })
 }
 function paperSheet(y){
   box(38,y+3,314,206,12,'#947455')
   box(38,y,314,206,12,gradient(y,206,paper,'#ffe9bc'),'#fff6dc')
   for(const v of [y+6,y+200])for(let i=0;i<26;i++){
     const u=53+i*11.2
     line(u,v+1,u+4,v-1,i%2?'#4e919c':'#cc654a',2.3)
   }
 }
 // 纸边固定，只有正文和后记参与滚动。触摸正文、拖动滑块和滚轮共用一个偏移。
 const scroll={index:-1,offset:0,max:0}
 function reset(){scroll.index=-1;scroll.offset=scroll.max=0}
 function scrollBy(dy){
   if(!scroll.max||!Number.isFinite(dy))return false
   scroll.offset=Math.max(0,Math.min(scroll.max,scroll.offset+dy))
   return true
 }
 function beginScroll(x,y){
   const bar=x>=327
   if(bar&&(y<scroll.thumbY||y>scroll.thumbY+scroll.thumb))
     scrollBy((y-scroll.thumbY-scroll.thumb/2)*scroll.max/scroll.track)
   return {y,offset:scroll.offset,ratio:bar?scroll.max/scroll.track:-1,index:scroll.index}
 }
 function drag(start,y){
   if(start.index===scroll.index)scrollBy(start.offset+(y-start.y)*start.ratio-scroll.offset)
 }
 function story(y,index,defeated){
   const file=files[index],note=defeated?file.note:[],rows=file.story
   if(scroll.index!==index){reset();scroll.index=index}
   const height=184,top=y+11
   // 九行小传也要完整露出后记印章和两行引子。更长的故事保留字号，手动滚动。
   const step=note.length?(rows.length===9?16:17.7):Math.min(21.5,Math.max(18,180/rows.length))
   const rule=rows.length*step+3,bodyEnd=rule+(note.length?note.length*18+1:0)
   scroll.max=Math.max(0,bodyEnd-height)
   scrollBy(0)
   const end=scroll.max?333:338
   c.save();c.beginPath();c.rect(43,top,299,height);c.clip()
   const base=top-scroll.offset
   function row(text,x,v,size,strong){
     if(v<top-9||v>top+height+9)return
     const font=Math.min(size,size*(end-x)/measure(text,size))
     label(text,x,v,font,strong?rust:ink,strong,'left')
   }
   rows.forEach((text,i)=>{
     const strong=file.emphasis.includes(i)
     row(text,52,base+(i+.5)*step,strong?15:14,strong)
   })
   if(note.length){
     const v=base+rule
     line(53,v,end,v,'#d5b483')
     box(52,v+8,38,23,5,null,rust,1.2)
     label('后记',71,v+20,13,rust,true)
     note.forEach((text,i)=>row(text,99,v+11+i*18,i===note.length-1?14:13,i===note.length-1))
   }
   c.restore()
   if(!scroll.max)return
   scroll.thumb=Math.max(28,height*height/bodyEnd)
   scroll.track=height-scroll.thumb
   scroll.thumbY=top+scroll.track*scroll.offset/scroll.max
   box(339,top,5,height,2.5,'#dcc393')
   box(339,scroll.thumbY,5,scroll.thumb,2.5,'#30777d')
   register('bossScroll',38,y,314,206)
 }
 function profile(y,facts){
   const pitch=180/facts.length
   facts.forEach(([key,value],i)=>{
     const v=y+13+(i+.5)*pitch
     if(i)line(54,v-pitch/2,335,v-pitch/2,'#d5bc91')
     label(key,53,v,13,'#79604c',true,'left')
     label(value,337,v,Math.min(14,14*194/measure(value,14)),i===facts.length-1?rust:ink,true,'right')
   })
 }
 function seal(x,y){
   const red='#be3421'
   c.save();c.translate(x,y);c.rotate(-.16);c.globalAlpha*=.9
   ring(0,0,25,null,red,1.7);ring(0,0,22.4,null,red,.8)
   // 港务局的圆章采用弧形署名，中央为船锚。
   ;[...'青屿港港务局'].forEach((ch,i)=>{
     c.save();c.rotate((i-2.5)*.56);label(ch,0,-17,8,red,true);c.restore()
   })
   ring(0,-6,2.3,null,red,1.5)
   line(0,-4,0,7,red,1.8);line(-5,-2,5,-2,red,1.8)
   for(const d of [-1,1]){
     line(0,7,d*7,4,red,1.6);line(d*7,4,d*8,1,red,1.6)
     line(d*8,1,d*5,2,red,1.6)
   }
   label('公章',0,14,8,red,true)
   c.restore()
 }
 function letter(y,opened,defeated){
   if(!opened){
     // 未击破只画封套，不能从正文或邮戳预先猜到笑点。
     box(80,y+27,230,115,8,'#dfbf88','#a98859',1.5)
     box(81,y+27,228,111,8,'#fff6d9')
     for(const x of [85,305]){
       line(x,y+135,195,y+64,'#d6bc87',1.5)
       line(x,y+31,195,y+99,'#b89963',1.5)
     }
     ring(195,y+94,18,'#bc412c','#873122',1.3)
     ring(195,y+93,14,null,'#ed8a56',1)
     ring(195,y+90,4.8,null,paper,2);box(188,y+91,14,10,2,paper)
     line(195,y+94,195,y+97,rust,2)
     const hint=s.boss?.mailDrop?'信还在现场，靠近拾取':
       defeated?'回到珊瑚窄峡，击败蟹不让并拾取信件':'击败蟹不让后，靠近拾取信件'
     label(hint,195,y+169,15,ink,true)
     return
   }
   label(notice.title,195,y+25,19,rust,true)
   line(54,y+40,336,y+40,rust,1.4)
   label(notice.to,55,y+56,14,ink,true,'left')
   label(notice.lines[0],83,y+78,14,ink,false,'left')
   label(notice.lines[1],55,y+98,14,ink,false,'left')
   label(notice.lines[2],83,y+120,14,ink,false,'left')
   label(notice.lines[3],55,y+140,14,ink,false,'left')
   label(notice.from,277,y+174,14,ink,true,'right')
   seal(309,y+166)
 }
 function nightlight(y,opened,defeated){
   if(!opened){
     ring(195,y+84,49,'#dfcfad','#b39265',2)
     ring(195,y+78,15,null,'#92724d',6)
     box(171,y+78,48,33,7,'#92724d')
     ring(195,y+92,5,paper);line(195,y+92,195,y+101,paper,4)
     label(s.boss?.lampDrop?'夜灯还在现场，靠近拾取':defeated?'回到三号航标塔，击败灯母并拾取夜灯':'击败灯母后，靠近拾取夜灯',195,y+166,14,ink,true)
     return
   }
   const f=queen.file.repair,sep='#c7ad7b',muted='#755d41'
   label(f.office,53,y+25,13,muted,true,'left')
   label(f.title,336,y+24,18,ink,true,'right')
   line(52,y+39,338,y+39,rust,1.6)
   const field=(key,value,x,dy,dx=67)=>{
     label(key,x,y+dy,13,muted,false,'left')
     label(value,x+dx,y+dy,13.5,ink,true,'left')
   }
   field('报修设施',f.facility,54,53)
   field('故障描述',f.fault,54,75)
   field('持续时间',f.duration,54,97)
   field('是否影响照明',f.lighting,205,97,104)
   field('申请人',f.applicant,54,119)
   for(const dy of [64,86,108,130])line(53,y+dy,dy===64?224:337,y+dy,sep,.65)
   c.save();c.translate(286,y+62.5);c.rotate(-.1)
   box(-43,-15,86,30,4,null,rust,2)
   box(-40,-12,80,24,3,null,rust,.8)
   label(f.priority,0,1,16,rust,true)
   c.restore()
   label('港务局批复',54,y+144,12,rust,true,'left')
   label(f.question,54,y+161,13.5,ink,true,'left')
   box(51,y+174,287,21,5,'#f6d69d')
   label('申请人补充说明',58,y+185,12,muted,true,'left')
   label(f.reply,323,y+185,17,rust,true,'right')
 }
 function lampHeading(y){
   box(38,y,314,90,14,gradient(y,90,'#14516a','#0a394e'),'#3d7b8e')
   ring(79,y+36,27,'#08263c','#88bebf',1.4)
   lamp(79,y+37,.9,-.1)
   label('熄灭的夜灯',121,y+20,17,gold,true,'left')
   box(216,y+10,42,20,6,'#0e3655','#72cefe')
   label('稀有',237,y+20,12,'#89d7ff',true)
   label('深渊灯母',337,y+20,12,'#a9cbde',true,'right')
   queen.file.lamp.forEach((text,i)=>{
     const x=i===2?51:121
     label(text,x,y+40+i*18,Math.min(13,13*(339-x)/measure(text,13)),'#edfaff',false,'left')
   })
 }
 function keepsake(y,index,item,opened,defeated){
   if(!opened){
     const here=s.level===index&&s.items.some(o=>o.key===item.key&&!o.gone)
     ring(195,y+84,49,'#dfcfad','#b39265',2)
     ring(195,y+78,15,null,'#92724d',6)
     box(171,y+78,48,33,7,'#92724d')
     ring(195,y+92,5,paper);line(195,y+92,195,y+101,paper,4)
     const hint=here?'藏品还在现场，游近拾取':defeated?'回到'+s.routes[index].name+'，击败首领并拾取藏品':'击败首领后，游近拾取藏品'
     label(hint,195,y+166,14,ink,true)
     return
   }
   ring(99,y+100,42,'#d1b27a','#b28d54',1.5)
   ring(99,y+100,39,gradient(y+62,76,'#20617a','#0d3047'))
   collection.badge(99,y+100,item.icon,2.05)
   label(item.name,155,y+38,19,rust,true,'left')
   box(288,y+26,45,23,6,'#d7edeb','#518392')
   label(item.rarity,310,y+38,12,'#19596a',true)
   line(155,y+58,335,y+58,'#c5a677')
   // 图鉴的唱片插图占左栏，长句在窄栏内换行。藏品柜与分享卡仍按原行展示。
   let extra=8-item.rows.length
   const rows=item.rows.flatMap(text=>{
     const split=text.indexOf('，')+1
     if(extra>0&&split>0&&split<text.length&&measure(text,14)>203){
       extra--
       return [text.slice(0,split),text.slice(split)]
     }
     return [text]
   })
   const step=Math.min(27,108/(rows.length-1))
   rows.forEach((text,j)=>{
     const last=j===rows.length-1,size=last?15:14
     label(text,155,y+(step<27?74:82)+j*step,Math.min(size,180*size/measure(text,size)),last?rust:ink,last,'left')
   })
 }
 function detail(y,index,page){
   if(!known(index))return
   const file=files[index],item=bossDrops[index],opened=owns(index),defeated=s.bossRecords[index]?.kills>0
   const tabs=['小传','档案',file.item||item.name]
   if(page>=tabs.length)page=0
   if(page!==0)reset()
   if(index===queen.level&&opened&&page===2)lampHeading(y+102)
   else identity(y+102,index)
   const widths=[92,92,118]
   let x=38
   tabs.forEach((text,i)=>{
     const w=widths[i],active=i===page
     skin.key(x,y+201,w,40,active?'gold':'blue')
     label(text,x+w/2,y+222,14,active?ink:i===2&&opened?gold:'#deeff3',true)
     if(i===2&&opened&&unread(index,active))ring(x+w-10,y+211,3.3,gold)
     register('bossPage'+i,x,y+201,w,40)
     x+=w+6
   })
   const sheet=y+251
   paperSheet(sheet)
   if(page===0)story(sheet,index,defeated)
   else if(page===1)profile(sheet,file.facts)
   else if(index===queen.level)nightlight(sheet,opened,defeated)
   else if(index===crab.level)letter(sheet,opened,defeated)
   else keepsake(sheet,index,item,opened,defeated)
 }
 return {list,detail,reset,beginScroll,drag,scrollBy}
}
module.exports={createFile,canRead,files,notice}
