'use strict'
const oxygen=require('./oxygen')
const {enemies:foes,weapons}=require('./studio-stats')
const createSprites=require('./sprites')
const thresholds=[5,3,5,5,2,5,3,3,3,2]

// 顺序对应 voyage.units。初遇只显示战斗情报，不提前解锁图鉴小传。
const entries=[
 {
   tip:['靠近后直线冲撞',foes[0].cool===1.22?'扑空后停顿约 1 秒':'扑空后停顿'+foes[0].cool+'秒'],
   subtitle:'旧港 · 偷袭高手',style:'近战 · 机械钳',traits:['手劲大','容易得意'],
   story:[
     '机械蟹每次偷袭，都坏在那一声咔哒上。',
     '于是，它给每条腿的关节都上了润滑油。',
     '这一次，它悄悄摸到了鱼群身后，',
     '竟然没有一条鱼发现它。',
     '机械蟹高兴极了。',
     '忍不住用两只大钳子给自己鼓了鼓掌。'
   ],
   facts:[['随身物品','一小瓶润滑油'],['拿手绝活','踮着八只脚走路'],['最近在找','一双消音手套']],
   colors:['#199795','#06536a'],scale:1.32
 },{
   tip:['甲壳厚，游得慢',weapons[2].damage>=foes[1].hp?'穿甲枪一发击破':'避开冲撞再连射'],
   subtitle:'分拣桥下 · 轻装上阵',style:'重甲 · 缓慢',traits:['慢性子','讲礼貌'],
   story:[
     '每次赛跑垫底，重甲蟹都怪盔甲太沉。',
     '这回，它把盔甲脱了。',
     '等它绕着桥墩跑完一圈，',
     '盔甲里已经住进了三只寄居蟹。',
     '重甲蟹抬起钳子，犹豫了一下，',
     '还是先敲了敲门。'
   ],
   facts:[['盔甲内衬','一层厚厚的软海绵'],['每月租金','三粒沙，包水费'],['房客唯一的要求','翻身前打声招呼']],
   colors:['#498fa2','#113b60'],scale:1.2
 },{
   tip:['远距离发射毒刺','毒刺只走直线'],
   subtitle:'珊瑚窄峡 · 颁奖那天',style:'远程 · 毒刺',traits:['眼神好','爱整齐'],
   story:[
     '珊瑚窄峡办了场飞镖比赛。',
     '棘刺水母隔着半条水道，',
     '一连三镖，正中靶心。',
     '裁判刚把奖状递过去，',
     '它就顺手把奖状钉在了墙上。',
     '连同裁判的一只袖子。'
   ],
   facts:[['得意之作','钉住过一片浪花'],['最看不惯','翘起的海报角'],['颁奖新规','裁判须穿短袖出席']],
   colors:['#4771a1','#242e62'],scale:1.67
 },{
   tip:['突然加速扑来','冲刺时不能转弯'],
   subtitle:'沉船船坞 · 顺路捎封回信',style:'高速 · 突袭',traits:['急性子','刹不住'],
   story:[
     '闪电鳐送信有个习惯。',
     '经过收件人家门口时，先把信投进去。',
     '等它刹住车，再慢慢游回来，',
     '正好能捎走人家写好的回信。',
     '有一回，收件人写了整整八页，',
     '还来得及画一幅自画像。'
   ],
   facts:[['最快纪录','一秒经过三户人家'],['最怕的地址','出门左拐第一家'],['常驻地点','收件人家往前两条街']],
   colors:['#317b9a','#073758'],scale:1.3
 },{
   tip:['瞄准你连射六发','掩体能打断连射'],
   subtitle:'珊瑚窄峡 · 六封家书',style:'远程 · 六连发',traits:['恋家','有信必回'],
   story:[
     '连珠乌贼第一次离家，寄了六封家书。',
     '妈妈也是连珠乌贼。',
     '每收到一封，她就会回上六封。',
     '它也一封不落地回了过去。',
     '等到第四轮，邮局做了个决定。',
     '给它们家单开一条航线。'
   ],
   facts:[['随身物品','六支灌满墨的笔'],['最大的心愿','妈妈搬到隔壁'],['第四轮邮量','一千二百九十六封']],
   colors:['#288da1','#10315c'],scale:1.62
 },{
   tip:['翻白后两翼合围','迎着空隙前游'],
   subtitle:'海雪里 · 集体照',style:'结队 · 包夹',traits:['合群','爱抢镜'],
   story:[
     '给雪鳞鱼拍集体照最难的是点数。',
     '一条游到左边，另一条就游到右边。',
     '摄影师想了个办法。',
     '“谁眨眼，就得重拍！”',
     '这回，大家都睁大了眼睛。',
     '相片上却只有五片雪白的肚皮。'
   ],
   facts:[['最爱的位置','镜头正中间'],['拿手绝活','同时翻个身'],['重拍次数','从涨潮拍到落潮']],
   colors:['#547eaf','#134974'],scale:1.55
 },{
   tip:['合壳挨打会后退','躲过散弹打内珠'],
   subtitle:'热泉旁 · 一杯热茶',style:'合壳 · 散射',traits:['好客','急着续杯'],
   story:[
     '每次热泉冒泡，滤壳蚌都请大家喝茶。',
     '它把水烧开，倒进小杯子里。',
     '客人嫌烫，它就帮着吹一吹。',
     '一吹，整桌人都看不见了。',
     '雾里传来一声小心翼翼的问话。',
     '“这次能不能给我上一杯凉的？”'
   ],
   facts:[['家当','岩缝里的整套茶具'],['拿手好茶','玄武岩焙海带'],['今日歇业原因','找不到桌子了']],
   colors:['#985c67','#402c57'],scale:1.29
 },{
   tip:['三结亮起就拉紧','从背后打尾结'],
   subtitle:'绞索深井 · 打个结',style:'拉索 · 横断',traits:['手巧','健忘'],
   story:[
     '剪线蠕虫怕忘事，',
     '每有一件事，就在尾巴上打个结。',
     '到了晚上，它对着尾巴数了又数。',
     '两件办妥，还剩一件。',
     '直到天亮，它才想起来。',
     '最后那个结，是提醒自己早点睡。'
   ],
   facts:[['工作地点','两枚铆钉之间'],['最拿手的结','闭着眼打的活结'],['睡前习惯','解开最后一个结']],
   colors:['#388685','#12334c'],scale:1.38
 },{
   tip:[foes[8].armor===1?'转身慢，冲撞快':'正面镜甲减伤','绕背或用回刃'],
   subtitle:'倒影盐湖 · 领舞',style:'镜甲 · 冲锋',traits:['慢半拍','爱漂亮'],
   story:[
     '镜甲鱼报名参加了双人舞。',
     '它和舞伴配合得天衣无缝。',
     '左转，右转，摆尾，谢幕。',
     '评委请舞伴也上台领个奖。',
     '镜甲鱼慢慢转过身去。',
     '盐湖里的那条鱼也转了身。'
   ],
   facts:[['保养秘诀','每天用软藻擦三遍'],['镜面朝向','总对着看客'],['第二份奖品','留在了湖边']],
   colors:['#7766b0','#293054'],scale:1.17
 },{
   tip:['沿来向放出回声','开火后向旁游'],
   subtitle:'万籁井底 · 请留言',style:'记录 · 回波',traits:['好耳朵','只记一句'],
   story:[
     '听音站请拟声海绵帮忙接电话。',
     '第一位客人说，',
     '“喂？能听见吗？”',
     '它把这句话一字不差地记了下来。',
     '接下来整整一天，',
     '谁拿起听筒，都得先回答这个问题。'
   ],
   facts:[['值班地点','听音站一号分机'],['记忆容量','刚好一句话'],['最常听见的回答','听见啦！']],
   colors:['#5867a8','#222855'],scale:1.39
 }
]
require('./studio-copy').enemies(entries,require('./voyage').units)
const ink='#103446',rust='#a43e29',mint='#70f5dc',gold='#ffcd71'
function createEnemyFile(c,s,art,{box,line,ring,label,gradient,measure,register,layer}){
 const count=i=>s.enemyCounts?.[i]||0
 const unlocked=i=>Number.isInteger(i)&&i>=0&&i<entries.length&&count(i)>=thresholds[i]
 function step(i,dir){
   const n=entries.length
   for(let k=1;k<=n;k++){
     const next=(i+dir*k+n)%n
     if(unlocked(next))return next
   }
   return -1
 }
 const model=i=>({x:0,y:0,type:i,hp:1,max:1,angle:i>=5?-.19:i===4?Math.PI/2:-Math.PI/2})
 function portrait(i,x,y,scale){
   c.save();c.translate(x,y);c.scale(scale,scale)
   art.enemy(model(i),s.clock)
   c.restore()
 }
 // 同屏小怪按入镜顺序排队。剧情打断时丢弃旧卡和队列，结束后重新按当前视野收集。
 let seen=Number(s.account?.load('enemyTips'))||0,diver=null,card=null,coveredAt=-1,visible=0
 const waiting=[]
 function canObserve(){
   const stage=s.lure?.stage,b=s.boss
   // 诱灯出现到电台收尾期间仍是 play，不能只看操作是否被锁住。
   const scene=stage&&stage!=='idle'&&stage!=='done'
   const blocked=scene||s.replay||s.dock?.aboard||s.dock?.call||
     b?.active||b?.state==='ambush'||b?.release>0||
     (s.mode!=='play'&&s.mode!=='pause'&&s.mode!=='weapon'&&s.mode!=='fan')
   if(diver!==s.p||blocked){
     diver=s.p;card=null;waiting.length=0;coveredAt=-1;visible=0
   }
   return !blocked&&s.mode==='play'
 }
 function beginFrame(){
   visible=0
   return canObserve()
 }
 function observe(e,x,y,top,bottom){
   if(!canObserve()||e===s.boss)return
   if(card&&x<174+e.r&&y>top+83-e.r&&y<top+171+e.r)coveredAt=s.clock
   if(e.training||e.reinforcement||e.hp<=0||!entries[e.type]||seen&(1<<e.type))return
   // 场景绘制有预加载边距，等小怪真正游出顶部状态栏、右侧小地图和底部操作栏。
   const above=x>246&&s.exploration&&s.elapsed>=1.8?156:78
   if(x<e.r||x>390-e.r||y<top+above+e.r||y>bottom-e.r)return
   visible|=1<<e.type
   if(card?.type!==e.type&&!waiting.some(item=>item.type===e.type))waiting.push({type:e.type,gun:e.gun})
 }
 function firstSight(top){
   if(!canObserve())return
   // 拾取信息优先占用同一片空间，暂停和弹窗期间不消耗阅读时间。
   if(s.noticeTime>0||s.findLeft>0)return
   if(!card){
     // 提示让位给拾取信息后，只展示本帧仍能看到的小怪。
     while(waiting.length&&!(visible&(1<<waiting[0].type)))waiting.shift()
     if(!waiting.length)return
     card={...waiting.shift(),age:0,last:s.clock}
   }
   card.age+=Math.min(.15,s.clock-card.last);card.last=s.clock
   const {type,gun,age}=card,duration=5
   if(age>=duration){card=null;return}
   if(age>=.23&&!(seen&(1<<type))){
     seen|=1<<type
     s.account.save('enemyTips',seen)
   }
   const entry=entries[type],arrive=Math.min(1,(age+.016)/.23),fade=Math.min(1,(duration-age)/.4)
   const [trait,weakness]=gun==null?entry.tip:['携带'+s.weapons[gun],'趁射击间隙反击']
   c.save()
   c.translate(12-174*(1-arrive)**3,top+83)
   c.globalAlpha=arrive*fade
   box(0,0,162,88,13,coveredAt===s.clock?'rgba(3,29,44,.56)':'rgba(3,29,44,.82)','rgba(116,237,222,.7)',1.2)
   ring(24,22,16,'rgba(6,29,47,.82)','#598e9d',1)
   portrait(type,24,22,entry.scale*.45)
   label(s.units[type][0],45,22,16,'#f2ffff',true,'left')
   box(116,11,36,21,7,'rgba(59,226,199,.16)')
   label('初遇',134,21,12,mint,true)
   line(11,43,151,43,'rgba(155,219,229,.24)')
   label('特点',11,55,12,mint,true,'left')
   fitted(trait,43,55,13.5,110,'#f1fbff',false,'left')
   label('弱点',11,75,12,gold,true,'left')
   fitted(weakness,43,75,13.5,110,'#ffdf9b',true,'left')
   c.restore()
 }
 // 首次遇到锁定行时合绘所有剪影，着色只在离屏画布上操作。
 const tile=96,shade='#031929'
 let silhouettes
 function makeSilhouettes(){
   if(!layer||!c.drawImage)return null
   try{
     const w=tile*entries.length,canvas=layer(w,tile)
     if(!canvas||canvas===c.canvas)return null
     canvas.width=w;canvas.height=tile
     const ctx=canvas.getContext('2d'),sprites=createSprites(ctx)
     entries.forEach((entry,i)=>{
       const scale=entry.scale*.47*3
       ctx.save();ctx.translate((i+.5)*tile,tile/2);ctx.scale(scale,scale)
       sprites.enemy(model(i),0);ctx.restore()
     })
     ctx.globalCompositeOperation='source-in'
     if(ctx.globalCompositeOperation!=='source-in')return null
     ctx.fillStyle=shade;ctx.fillRect(0,0,w,tile)
     return canvas
   }catch(_){return null}
 }
 function silhouette(i,x,y){
   if(silhouettes===undefined)silhouettes=makeSilhouettes()
   if(silhouettes){
     try{c.drawImage(silhouettes,i*tile,0,tile,tile,x-16,y-16,32,32);return}
     catch(_){silhouettes=null}
   }
   // 不支持离屏绘制的设备也只展示外形，不露出原色或眼睛。
   if(i>=5){
     ring(x,y,i===7?7:11,shade)
     for(const d of [-1,1]){
       if(i===7||i===9)ring(x+8*d,y+2*d,5,shade)
       else if(i===6)line(x-8,y+3*d,x+8,y+8*d,shade,6)
       else line(x-12,y+d*8,x,y,shade,5)
     }
   }else if(i<2){
     ring(x,y,i?9:8,shade)
     if(i)box(x-6,y-10,12,7,2,shade)
     for(const d of [-1,1]){
       ring(x+d*10,y-7,4,shade)
       for(let n=-1;n<=1;n++)line(x+d*5,y+n*4,x+d*11,y+n*4+2,shade,2.4)
     }
   }else if(i===2){
     ring(x,y-2,11,shade)
     for(let n=-2;n<=2;n++)line(x+n*4,y+2,x+n*4-1,y+13-Math.abs(n),shade,2)
   }else{
     const pts=i===3?[[0,-10],[14,5],[4,4],[0,10],[-4,4],[-14,5]]:
       [[0,-14],[12,-3],[8,0],[6,7],[-6,7],[-8,0],[-12,-3]]
     c.beginPath();c.moveTo(x,y+pts[0][1])
     for(let n=1;n<pts.length;n++)c.lineTo(x+pts[n][0],y+pts[n][1])
     c.closePath();c.fillStyle=shade;c.fill()
     if(i===3)line(x,y,x+1,y+14,shade,2)
     else for(let n=-1;n<=1;n++)line(x+n*4,y+5,x+n*9,y+10,shade,3.5)
   }
 }
 function lockedRow(i,a,v){
   const need=thresholds[i],got=count(i)
   box(38,a,314,62,13,'#0c3043','#244c60')
   ring(65,v,21,gradient(v-17,34,'#648798','#385d72'),'#7597a3')
   silhouette(i,65,v)
   label('档案 '+String(i+1).padStart(2,'0'),94,v-10,13,'#c1d6df',true,'left')
   label('累计击败同类',153,v-10,12,'#93b6c7',false,'left')
   label(got+' / '+need,308,v-10,13,got?mint:'#b0c9d4',true,'right')
   const gap=4,w=(214-gap*(need-1))/need
   for(let j=0;j<need;j++)box(94+(w+gap)*j,v+9,w,5,2.5,j<got?mint:'#33596d')
   ring(331,v-4,5,null,'#83a6b7',2.4)
   box(323,v-4,16,13,3,'#9dbac7')
   ring(331,v+1,2,'#14394b');line(331,v+1,331,v+5,'#14394b',2)
 }
 function fitted(text,x,y,size,width,color,bold,align='left'){
   const pixels=measure?measure(text,size):text.length*size
   label(text,x,y,Math.min(size,size*width/pixels),color,bold,align)
 }
 function list(y,chapter=0){
   entries.forEach((e,i)=>{
     if(Math.floor(i/5)!==chapter)return
     const a=y+144+66*(i%5),v=a+31
     if(!unlocked(i))return lockedRow(i,a,v)
     box(38,a,314,62,13,'#103b50','#285668')
     ring(65,v,21,'#072b40','#3c7582')
     portrait(i,65,v,e.scale*.58)
     label(s.units[i][0],94,v-11,14.5,mint,true,'left')
     label(e.style,160,v-11,12,'#c3e4eb',true,'left')
     label('O₂ +'+oxygen.base[i]+'%',319,v-11,12,'#a4ffec',true,'right')
     fitted(s.units[i][3],94,v+12,12.5,228,'#f3fdff',false)
     line(333,v-5,338,v,gold,2);line(338,v,333,v+5,gold,2)
     register('enemyOpen'+i,38,a,314,62)
   })
 }
 function identity(y,i,e){
   box(38,y,314,93,14,gradient(y,93,'#185269','#0b394f'),'#3d7b8e')
   const x=90,v=y+46
   ring(x,v,39,'#062a3c','#699da8',1.4)
   ring(x,v,34,gradient(v-34,68,...e.colors),'#9bd8dc')
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     ring(x+36.5*Math.cos(a),v+36.5*Math.sin(a),1.3,'#b2d5cf')
   }
   portrait(i,x,v+1.7*Math.sin(s.clock*2.5),e.scale)
   label(s.units[i][0],144,y+22,20,gold,true,'left')
   label(String(i+1).padStart(2,'0')+' / '+entries.length,335,y+22,12,'#9bced6',true,'right')
   label(e.subtitle,144,y+46,13,'#e3f7fc',true,'left')
   let u=144
   e.traits.forEach((text,j)=>{
     const w=measure(text,12)+20
     box(u,y+60,w,23,7,'#062c40')
     label(text,u+w/2,y+72,12,j?'#ffbb8c':mint,true)
     u+=w+7
   })
 }
 function sheet(y,i,e,page){
   box(38,y+3,314,206,12,'#957450')
   box(38,y,314,206,12,gradient(y,206,'#fff6de','#ffe8bc'),'#fff5de')
   for(let j=0;j<26;j++){
     const x=53+j*11.2
     line(x,y+8,x+4,y+6,j%2?'#4e919c':'#cc654a',2.3)
   }
   if(page===0){
     e.story.forEach((text,n)=>{
       const end=n===e.story.length-1
       fitted(text,54,y+[28,50,77,99,126,149][n],end?16:14.5,282,end?rust:ink,end)
     })
   }else{
     const facts=[['常规生命',s.units[i][1]+' 点'],['基础补氧','+'+oxygen.base[i]+'%'],...e.facts]
     facts.forEach(([name,value],j)=>{
       const v=y+28+j*29
       if(j)line(54,v-14,336,v-14,'#e6cca0')
       label(name,54,v,13,'#785d44',true,'left')
       fitted(value,336,v,14,188,j===4?rust:ink,true,'right')
     })
   }
   for(let x=53;x<335;x+=9)line(x,y+168,x+4,y+168,'#caac80',1.3)
   box(52,y+177,38,21,5,null,'#357673',1.2)
   label('应对',71,y+188,12,'#195e60',true)
   fitted(s.units[i][3],98,y+188,12.5,239,ink,true)
 }
 function detail(y,i,page,button){
   if(!unlocked(i))return
   const e=entries[i]
   identity(y+102,i,e)
   for(const [j,name] of ['小传','档案'].entries()){
     const x=38+j*161,active=j===page
     box(x,y+202,153,40,11,active?gold:'#0b2539',active?'#ffe4a2':'#416b7b')
     label(name,x+76.5,y+223,15,active?ink:'#deeff3',true)
     register('enemyPage'+j,x,y+202,153,40)
   }
   sheet(y+251,i,e,page)
   if(step(i,1)===i){
     button('enemyList',481,'返回敌人列表',false,38,314,46)
     return
   }
   button('enemyPrev',481,'上一只',false,38,91,46)
   button('enemyList',481,'敌人列表',false,136,118,46)
   button('enemyNext',481,'下一只',false,261,91,46)
 }
 return {list,detail,unlocked,step,beginFrame,observe,firstSight}
}
module.exports={createEnemyFile,entries,thresholds}
