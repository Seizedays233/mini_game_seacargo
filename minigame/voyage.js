'use strict'
const {charts,measure,chart,cabin,inside,base,pos}=require('./channels')
const stations=['旧港邮局','中途补给舱','分拣中继站','潜艇补给舱','船坞升降站','三号航标塔']
const chapters=[{id:1,name:'青屿港邮路',stations}]
const routes=[
 ['旧港邮局',2220,45,1.7,'青屿港沉没六年了。今晚有船要回家。','带上灯芯，游到前面的中途补给舱。','收到！我从旧邮路出发。','氧气已补满，沿旧管道去分拣桥。'],
 ['水下分拣桥',0,54,2,'补给舱后闸已关，前面是分拣桥。','桥下有重甲蟹，用穿甲枪打穿它。','我会把它们引到一条线上。','一号航标亮了，右侧水道通往珊瑚窄峡。'],
 ['珊瑚窄峡',0,126,2.18,'前方有逆流，瞄准橙色阀门开火。','礁甲钳王堵住了潜艇的出航口。','我去清出航道，叫潜艇等我！','出航口已清空，搭潜艇穿过深沟吧。'],
 ['沉船船坞',0,164,2.32,'潜艇靠岸了，二号航标在船坞底部。','从左舷进去，再向右下潜入船腹。','明白，先清快的，再打重甲。','二号航标亮了，乘升降舱去最后一座塔。'],
 ['三号航标塔',0,318,2.44,'升降舱到顶了。灯母缠住了塔基！','避开弹幕，击退守卫就有氧气泡。','等灯亮起，大家就能回家了。','三盏灯全亮了。听，渡船回港了！']
].map(([name,length,par,drain,a,b,reply,ending],i)=>({name,chapter:chapters[0],number:i+1,from:stations[i],to:stations[i+1],length:i?measure(charts[i].path):length,par,drain,call:[a,b],reply,ending}))
const units=[
 ['机械蟹',4,14,'抬钳后沿红线冲撞，往两侧游开。'],
 ['重甲蟹',12,18,'厚甲能扛住 12 发铆钉，一发穿甲弹就够。'],
 ['棘刺水母',5,14,'远距离发射毒刺，利用转角躲避。'],
 ['闪电鳐',3,13,'游速快，预警很短。提前侧移或连射。'],
 ['连珠乌贼',7,16,'侧移躲开三连发，趁橙灯熄灭反击。']
]
const posts=[[],[],[[5200,8,true]],[[4085,-9,true],[6800,12],[10430,-10,true]],
  [[3524,-14],[6390,12,true],[10025,-9,true],[15840,15],[18735,-15,true]]]
// 每组至多一名持枪手。步枪与声爆炮只放在能侧移的宽水道。
const patrolGuns=[[],[0,1],[1,0,2,3],[0,1,2,3,1,0,2,3,1],
  [1,3,2,1,0,2,3,1,2,1,3,0,2,1]]
function layout(s){
 const {startY,level}=s
 const add=(d,x,w,h=68,k='cargo')=>s.walls.push({x,y:startY-d,w,h,k})
 const net=d=>add(d,20,350,14,'net')
 const lane=(d,from,to,h=65,k='cargo')=>{add(d,20,from-20,h,k);add(d,to,370-to,h,k)}
 function spawn(d,x,type=0,group=-1,training=false){
   const y=startY-d,hp=training?2:units[type][1]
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
         e.gun=(gun===1||gun===3)&&sea.locate(e).edge.r<96?0:gun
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
       e.gun=wide?(index%2?3:1):level>=3&&index%2?2:0
       e.angle=edge.angle+Math.PI;armed=true
     }
   }
 }
 for(const [index,b] of sea.branches.entries()){
   const last=b.parts[b.via.length-1],roomDistance=last.offset+last.len
   const bottle=level===4&&index===1?825:level===3&&index===0?695:roomDistance-88
   place(...atPoint(b.at(bottle)))
   // 深处的侧舱接通回程补给，折返时只可取一次。
   if(!b.loop&&roomDistance>=1200||b.loop&&level===4){
     const p=b.at(b.loop?b.len-450:level>=3?105:265)
     b.reserve={kind:'tank',x:p.x,y:p.y,hidden:true,group:-1}
     s.items.push(b.reserve)
   }
   place(...atPoint(b.at(188)),[level===4?2:1,3,2][index])
   patrol(b,index)
 }
 for(const [i,cut] of sea.cuts.entries()){
   patrol(cut,i)
   if(level===1||level===4&&i===0)continue
   const p=cut.at(cut.len*(level===4?.4:level===3&&i===0?.63:.58))
   const axis=sea.locate(p).edge
   s.items.push({kind:'tank',x:p.x,y:p.y,axis,group:-1})
 }

}
module.exports={chapters,routes,layout,units,inside,base}