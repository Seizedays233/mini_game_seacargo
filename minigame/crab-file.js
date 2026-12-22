'use strict'
const crab=require('./crab')
const queen=require('./queen')
const createArt=require('./boss-art')
const ink='#103446',mint='#70f5dc',paper='#fff5db',gold='#ffcd71',rust='#a43e29'
const leaders=[crab.level,queen.level]
const facts=[
 ['最喜欢的食物','钳夹面包'],
 ['最讨厌的东西','通行证'],
 ['最大的梦想','买下一扇属于自己的大门'],
 ['个人爱好','在下班时间检查其他门卫的工作'],
 ['口头禅','“规定就是规定！”']
]
// 遭遇决定身份和基本小传；击破后拾取专属物品，才显示后记及物品正文。
function canRead(s){return !!s.crabMail}
function createFile(c,s,{box,line,ring,label,gradient,register,measure,lamp}){
 const drawBoss=createArt(c)
 const portrait={x:0,y:0,state:'fight',phase:1,progress:1,flash:0,strike:0,big:false}
 const name=i=>i===queen.level?queen.name:crab.fullName
 const known=i=>s.bossMet[i]
 const owns=i=>i===4?s.queenDrop:canRead(s)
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
   const big=i===4,seen=known(i)
   ring(x,v,38,'#062c40','#5397a2',1.5)
   ring(x,v,34,seen?gradient(v-34,68,...(big?['#575498','#172953']:['#158d98','#07455b'])):gradient(v-34,68,'#678b9d','#33576d'),'#83cdd1')
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     ring(x+36*Math.cos(a),v+36*Math.sin(a),1.3,'#b5d3c7')
   }
   c.save();c.translate(x,v+2);c.lineCap='round';c.lineJoin='round'
   if(seen){
     const k=big?.315:.68
     portrait.big=big;c.scale(k,k);drawBoss(portrait,s.clock)
   }else silhouette(big)
   c.restore()
 }
 function list(y){
   leaders.forEach((i,j)=>{
     const a=y+119+j*179,seen=known(i),won=s.bossRecords[i].kills>0
     box(38,a,314,166,15,gradient(a,166,seen?'#19516a':'#113b51','#08293d'),seen?'#528a99':'#2c5469')
     porthole(i,90,a+74)
     label('1-'+(i+1)+'  '+s.routes[i].name,143,a+48,14,seen?mint:'#b4d1da',true,'left')
     label(seen?name(i):'？？？',143,a+80,19,seen?gold:'#89a9bb',true,'left')
     const here=i===s.level&&(s.boss?.lampDrop||s.boss?.mailDrop)
     const status=!seen?'遇见后解锁小传':owns(i)?'小传 · 档案 · 后记':here?'游近掉落物，解锁后记':won?'重新击破并拾取掉落物':'击破并拾取掉落物解锁后记'
     line(54,a+117,336,a+117,'#2a596a')
     label(status,55,a+141,13,owns(i)?gold:'#b4d1da',false,'left')
     if(seen){
       line(330,a+134,336,a+141,gold,2.5);line(336,a+141,330,a+148,gold,2.5)
       register('bossOpen'+i,38,a,314,166)
     }else{
       ring(329,a+135,5,null,'#83a6b7',2.4);box(321,a+135,16,13,3,'#9dbac7')
       ring(329,a+140,2,'#14394b');line(329,a+140,329,a+144,'#14394b',2)
     }
   })
 }
 function identity(y,i){
   const big=i===4
   box(38,y,314,90,14,gradient(y,90,'#19516a','#0a394e'),'#3d7b8e')
   porthole(i,94,y+45)
   label(name(i),150,y+22,19,gold,true,'left')
   label(s.routes[i].name+'  ·  '+(big?queen.file.role:'潜艇码头门卫'),150,y+46,13,'#d5f3fb',true,'left')
   const tags=big?queen.file.tags:['固执','敬业','脾气差']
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
 function story(y,opened,big){
   const rows=big?queen.file.story:[
     '蟹不让去应聘门卫的时候，考官问他有什么特长。',
     '“横着走。”',
     '“可是所有螃蟹都会横着走啊？”',
     '“我还能横着不走。”',
     '他当场就被录用了。',
     '自从蟹不让上岗以来，码头已经连续',
     '三年没有丢过一件包裹了。',
     '当然，也没有收到过一件。'
   ]
   const offsets=opened&&!big?[19,37,54,71,90,109,126,144]:[24,49,70,91,115,140,160,183]
   rows.forEach((text,i)=>{
     const punch=i===3||i===7,size=punch?15:14
     const font=Math.min(size,size*286/measure(text,size))
     label(text,52,y+offsets[i],font,punch?rust:ink,punch,'left')
   })
   if(!opened||big)return
   line(53,y+156,337,y+156,'#d5b483')
   box(52,y+165,38,23,5,null,rust,1.2)
   label('后记',71,y+177,13,rust,true)
   const note=['港务局早在两年前就决定辞退蟹不让了。','但是辞退通知书一直没有送进去。']
   label(note[0],99,y+168,13,ink,false,'left')
   label(note[1],99,y+186,14,rust,true,'left')
 }
 function profile(y,facts){
   facts.forEach(([key,value],i)=>{
     const v=y+31+i*36
     if(i)line(54,v-18,335,v-18,'#d5bc91')
     label(key,53,v,13,'#79604c',true,'left')
     label(value,337,v,Math.min(14,14*194/measure(value,14)),i===4?rust:ink,true,'right')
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
   label('辞退通知书',195,y+25,19,rust,true)
   line(54,y+40,336,y+40,rust,1.4)
   label('蟹不让先生：',55,y+56,14,ink,true,'left')
   label('因你拒绝一切人员及包裹入港，',83,y+78,14,ink,false,'left')
   label('本局决定解除你的门卫职务。',55,y+98,14,ink,false,'left')
   label('请于收到本通知后，立即放行',83,y+120,14,ink,false,'left')
   label('前来接替你的新门卫。',55,y+140,14,ink,false,'left')
   label('青屿港港务局',277,y+174,14,ink,true,'right')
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
   queen.file.lamp.forEach((text,i)=>label(text,i===2?51:121,y+40+i*18,13,'#edfaff',false,'left'))
 }
 function afterword(y){
   const offsets=[24,49,76,96,116,141,167,187]
   queen.file.note.forEach((text,i)=>{
     label(text,52,y+offsets[i],i===7?15:14,i===7?rust:ink,i===7,'left')
   })
 }
 function detail(y,index,page){
   if(!known(index))return
   const big=index===4,opened=owns(index),defeated=s.bossRecords[index].kills>0
   const tabs=['小传','档案',big?'熄灭的夜灯':'未送达的信']
   if(big&&opened)tabs.push('后记')
   if(page>=tabs.length)page=0
   if(big&&opened&&page===2)lampHeading(y+102)
   else identity(y+102,index)
   const widths=tabs.length===4?[64,64,104,64]:[92,92,118]
   let x=38
   tabs.forEach((text,i)=>{
     const w=widths[i],active=i===page
     box(x,y+201,w,40,11,active?gold:'#0b2539',active?'#ffe4a2':'#416b7b')
     label(text,x+w/2,y+222,14,active?ink:i>=2&&opened?gold:'#deeff3',true)
     if(i===2&&opened&&!active)ring(x+w-10,y+211,3.3,gold)
     register('bossPage'+i,x,y+201,w,40)
     x+=w+6
   })
   const sheet=y+251
   paperSheet(sheet)
   if(page===0)story(sheet,opened,big)
   else if(page===1)profile(sheet,big?queen.file.facts:facts)
   else if(page===3&&big&&opened)afterword(sheet)
   else if(big)nightlight(sheet,opened,defeated)
   else letter(sheet,opened,defeated)
 }
 return {list,detail}
}
module.exports={createFile,canRead}
