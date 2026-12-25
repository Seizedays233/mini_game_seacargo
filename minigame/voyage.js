'use strict'
const {guardGun}=require('./arsenal')
const {charts,measure,chart,cabin,inside,base,pos}=require('./channels')
const courier={name:'阿驰'}
const stations=['旧港邮局','中途补给舱','分拣中继站','潜艇补给舱','船坞升降站','三号航标塔']
const chapters=[{id:1,name:'青屿港邮路',stations}]
// 三段收尾分别发生在灯母让路、点亮塔灯、码头接船。沿途物品独立拾取。
const homecoming={
  gate:[
    ['阿波','阿驰？塔底下那道光在晃。','你那边怎么样了？'],
    [courier.name,'她给我让路了。阿波，','你帮我盯着塔灯，一亮就喊我。']
  ],
  tower:[
    ['阿波','亮了！阿驰，三号塔亮了！'],
    [courier.name,'……这回您能放心歇着了。'],
    ['阿波','咱俩什么时候这么客气了？','还用上“您”了。'],
    [courier.name,'没跟你说。哎，刚才还闹哄哄的，','窗边那帮人呢？'],
    ['阿波','一看见灯亮，全跑码头去了！','末班船快靠岸了，','阿驰，替我去接接他们吧。']
  ],
  pier:[
    [courier.name,'阿波，你不来吗？'],
    ['阿波','我走了，谁守着电台呀？'],
    [courier.name,'那你不要挂断，我带你一起去听船笛。']
  ],
  // 船头与掌心的暗号，对应「蓝光珍珠」与「聚光镜」。
  caption:'今晚，青屿港的末班船按时靠岸了。',
  pierSpan:2.35,
  get signalAt(){return this.pier.length*this.pierSpan},
  get duration(){return this.signalAt+7.65}
}
// 各关入场通话共用单个对讲框，按顺序显示阿波和阿驰的发言。
const routes=[
 ['旧港邮局',2220,45,1.7,
  [courier.name+'，新灯芯到了。能赶在天黑前','送到三号航标塔，把灯点上吗？'],
  ['收到！阿波，记得早点去窗边','占个好位置，等着看我点灯啊！'],
  '氧气已补满，沿旧管道去分拣桥。'],
 ['水下分拣桥',0,54,2,
  ['过分拣桥的时候，帮我把一号灯打开。','要是还不亮，照着左边拍两下，准管用。'],
  ['上回是挺管用的。','你拍了两下，我焊了半宿。'],
  '一号航标亮了，右侧水道通往珊瑚窄峡。'],
 ['珊瑚窄峡',0,126,2.18,
  ['峡口的逆流又起来了，你别急着赶路。','我跟潜艇船长打过招呼了，他等你。'],
  ['那就好。上回我开枪打那个橙色阀门，','他以为是发船的信号。'],
  '潜艇已驶离窄峡，正穿过海沟。'],
 ['沉船船坞',0,120,2.32,
  [courier.name+'！可算接通了！','你一进海沟就没了动静，','我差点把呼叫键按坏了。'],
  ['平安到船坞了，','正准备去开二号灯呢。'],
  '二号航标亮了，乘升降舱去最后一座塔。'],
 ['三号航标塔',0,140,2.44,
  [courier.name+'，瞧见三号塔了吗？','幸亏你提醒我早点占位置，','半个邮局的人都跑来等着看你点灯了！'],
  ['瞧见了。阿波，','你让个子矮的往前站站。'],
  '三号航标塔重新亮了。',
  homecoming]
].map(([name,length,par,drain,call,reply,ending,finale],i)=>({name,finale,chapter:chapters[0],number:i+1,parAtBoss:i===4,from:stations[i],to:stations[i+1],length:i?measure(charts[i].path):length,par,drain,call,reply,ending}))
const trench=require('./trench')
const {story}=require('./photo-story')
chapters.push(trench.chapter)
trench.charts.forEach(({name,par,drain,path,depth},i)=>{
 const chapter=trench.chapter
 routes.push({name,par,drain,depth,chapter,number:i+1,from:chapter.stations[i],to:chapter.stations[i+1],
   parAtBoss:false,length:measure(path),...story(i)})
})
// 主路长度参与出发位置、剩余里程与续航快照。布点仍以原始里程生成，再统一投影。
const studioMap=require('./studio-map')
routes.forEach((route,i)=>{
 const data=studioMap.geometry(i,charts[i])
 if(data&&data!==charts[i])route.length=measure(data.path)
})
const {enemies:foes,weapons}=require('./studio-stats')
const clamHit=Math.round(weapons[0].damage*foes[6].weak)
const hints=[
 '冲撞时会伸出双钳，往两侧游开。',
 weapons[2].damage>=foes[1].hp?'连射能打出暴击，穿甲枪一发就够。':'注意躲开冲撞，朝同一目标连射能打出暴击。',
 '远距离发射毒刺，利用转角躲避。',
 '它会突然加速冲撞，保持侧移或连射。',
 '它会朝你连甩六发，持续横移或找掩体。',
 '鱼群靠拢时，一发霰弹可以打中好几条。',
 Math.ceil(foes[6].hp/clamHit)===2?'合壳时越打越不肯开口。躲过五发散弹，趁它张嘴补两发铆钉。':'合壳时越打越不肯开口。躲过五发散弹，趁它张嘴还击。',
 '避开绷紧的缆绳，击败看守它的蠕虫。',
 '绕到背后开火，或用飞回来的环刃。',
 '提防迎面而来的回声，开火后记得侧游。'
]
const units=foes.map(({name,hp,r},i)=>[name,hp,r,hints[i]])
require('./studio-copy').scenes(routes,homecoming)
const posts=[[],[],[[5200,8,true]],[[3810,-9,true],[6460,12],[9030,10,true]],
  [[1160,-14],[2310,12,true],[3335,9,true],[6520,15],[8680,-15,true]]]
// 每组至多一名持枪手。步枪与声爆炮只放在能侧移的宽水道。
const patrolGuns=[[],[0,1],[1,0,2,3],[0,1,2,3,1,0,2],
  [1,3,2,1,0,2,3,1]]
function layout(s){
 const {startY,level}=s
 const add=(d,x,w,h=68,k='cargo')=>s.walls.push({x,y:startY-d,w,h,k})
 const net=d=>add(d,20,350,14,'net')
 const lane=(d,from,to,h=65,k='cargo')=>{add(d,20,from-20,h,k);add(d,to,370-to,h,k)}
 function spawn(d,x,type=0,group=-1,training=false){
   const y=startY-d,hp=training?20:units[type][1]
   s.enemies.push({x,y,type,group,elite:type===1,training,ox:x,oy:y,r:units[type][2],hp,max:hp,angle:Math.PI/2,
     state:'patrol',phase:0,wait:0,freeze:0,flash:0,id:s.enemies.length})
   return s.enemies[s.enemies.length-1]
 }
 const place=(d,x,gun=0,group=-1)=>s.items.push({x,y:startY-d,kind:gun?'gun':'tank',gun,group,hidden:group>=0})
 const turbine=(d,x)=>s.pumps.push({x,y:startY-d,r:22,rest:0,phase:0})
 if(level===0){
   s.sea=null;s.home=cabin(195,startY,-Math.PI/2);s.goal=cabin(195,s.endY,Math.PI/2)
   lane(176,121,269,66,'pipe');spawn(407,195,0,-1,true)
   lane(484,97,293,68);net(738)
   lane(1048,142,248,80);place(1008,195,1)
   for(const [d,x] of [[1190,195],[1318,128],[1318,262],[1434,195],[1570,125],[1580,265],[1620,195]])spawn(d,x)
   add(1490,20,53,66,'pipe');add(1490,317,53,66,'pipe')
   // 唯一固定教学瓶，安排在密集战斗之后。
   place(1900,195);lane(2070,117,273,60)
   return
 }
 const sea=s.sea=chart(s),{data,at,main,section}=sea
 s.home=cabin(sea.start.x,sea.start.y,main[0].angle)
 s.goal=cabin(sea.end.x,sea.end.y,main[main.length-1].angle+Math.PI)
 s.p.angle=s.p.face=s.home.angle
 if(level>=5)return trench.layout(s,spawn,place,pos)
 // 按本局实际枪种限制狭道火力，避免自选换槽后在窄道刷出步枪或声爆炮。
 function patrolGun(e,slot){
   const id=guardGun(s,slot)
   return (id===1||id===3)&&sea.locate(e).edge.r<96?0:id
 }
 const pnt=(d,offset)=>{const p=at(d,offset);return [startY-p.y,p.x]}
 // 每个补给点对应连续两波，前锋与后卫之间没有弹药补给。
 data.waves.forEach(([d,k],i)=>{
   place(...pnt(d,0),k)
   function mob(delta,offset,type){
     // 塔前最后一队只守入口，闸内的追兵由首领战负责。
     if(level===4&&sea.length-d-delta<600)return
     const e=spawn(...pnt(d+delta,offset),type,i)
     if(delta===(level===1&&!i?308:594)){
       const gun=patrolGuns[level][i]
       if(gun!=null){
         e.gun=patrolGun(e,gun)
         e.angle=section(d+delta).angle+Math.PI
       }
     }
   }
   const quiet=i%3===1,quick=level>=3&&!quiet?3:0,guard=k===2?1:0
   if(level===1&&i===0){
     for(const [u,h,t] of [[240,0,1],[308,0,0],[387,0,1],[380,-68,0],[412,66,0],[555,-54,1],[638,41,0]])mob(u,h,t)
   }else{
     mob(240,0,guard);mob(286,-39,level>=2?2:0)
     mob(330,0,guard||quick);mob(384,40,quick)
     if(level>=3&&!quiet)mob(432,-28,0)
     if(level>=4&&i%3===2)mob(474,32,2)
     mob(594,-33,guard);mob(652,31,level>=2?2:0);mob(711,0,quick)
     if(level>=3&&!quiet)mob(773,-31,1)
     if(level>=4&&i%3===0)mob(806,35,3)
   }
   if(data.tanks.includes(i))place(...pnt(d+(level===1?793:892),0),0,i)
 })
 // 长航段的固定补给不依赖清场。第一次在直道学关阀，再练窄路和混战。
 for(const d of data.bottles)place(...pnt(d,0))
 for(const d of data.pumps){
   turbine(...pnt(d,0))
   const m=s.pumps[s.pumps.length-1]
   m.axis=section(d);m.force=[0,0,33,41,47][level]
 }
 const atPoint=p=>[startY-p.y,p.x]
 // 乌贼驻守宽水道。部分直道的侧面放置货箱，中心线保持通畅。
 function sentry(edge,u,side,cover=false){
   const e=spawn(...atPoint(pos(edge,u,side)),4)
   e.angle=edge.angle+Math.PI
   if(cover){
     const a=pos(edge,u-92,side<0?-56:56)
     s.walls.push({k:'cargo',x:a.x-25,y:a.y-25,w:50,h:50})
   }
   return e
 }
 for(const [d,side,cover] of posts[level]){
   const edge=section(d)
   sentry(edge,d-edge.a.d,side,cover)
 }
 function patrol(route,index){
   let armed=false
   for(const [d,type,side,cover] of route.guards){
     const edge=route.parts.find(e=>d>=e.offset&&d<e.offset+e.len)
     const u=d-edge.offset
     const e=type===4?sentry(edge,u,side,cover):spawn(...atPoint(pos(edge,u,side)),type)
     e.inCut=route.kind==='cut'
     if(!armed&&type!==4&&type!==3){
       const wide=edge.r>=96
       e.gun=patrolGun(e,wide?(index%2?3:1):level>=3&&index%2?2:0)
       e.angle=edge.angle+Math.PI;armed=true
     }
   }
 }
 for(const [index,b] of sea.branches.entries()){
   const last=b.parts[b.via.length-1],roomDistance=last.offset+last.len
   // 三号塔的支路较长，把补给分散到交火段和出口，避免在藏品旁边连续放瓶。
   const bottle=level===4?[1325,865,1400][index]:level===3&&index===0?720:roomDistance-88
   place(...atPoint(b.at(bottle)))
   // 深处的侧舱接通回程补给，折返时只可取一次。
   if(!b.loop&&roomDistance>=1200||b.loop&&level===4){
     const p=b.at(b.loop?b.len-(index===1?150:450):level>=3?105:265)
     b.reserve={kind:'tank',x:p.x,y:p.y,hidden:true,group:-1}
     s.items.push(b.reserve)
   }
   place(...atPoint(b.at(188)),[level===4?2:1,3,2][index])
   patrol(b,index)
 }
 for(const [i,cut] of sea.cuts.entries()){
   patrol(cut,i)
   if(level===1)continue
   const p=cut.at(cut.len*(level===4?(i===0?.72:.4):level===3&&i===0?.63:.58))
   const axis=sea.locate(p).edge
   s.items.push({kind:'tank',x:p.x,y:p.y,axis,group:-1})
 }
 // 独立守卫不绑定武器箱或清场奖励，追加到末尾以保持其余敌人的巡逻相位。
 for(const [d,type,side,gun] of data.guards||[]){
   const e=spawn(...pnt(d,side),type)
   e.angle=section(d).angle+Math.PI
   if(gun!=null)e.gun=patrolGun(e,gun)
 }
}
module.exports={courier,chapters,routes,layout,units,inside,base}
