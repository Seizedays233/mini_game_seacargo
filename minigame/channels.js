'use strict'
// 坐标相对于起点。第三列是进入该点的水道半宽。主路、捷径和侧舱共享同一套几何数据。
const charts=[null,{
  path:[[0,0],[0,-820,126],[430,-820,113],[830,-820,99],[1270,-820,114],[1270,-1460,104],[830,-1460,102],[830,-1900,100]],
  cuts:[[3,6,55,[830,-1100],[703,-1250]]],
  branches:[[2,[[430,-440],[730,-230],[1080,-230]]]],
  halls:[[1,146],[3,146],[4,132],[6,125]],
  waves:[[217,2],[1430,3]],
  tanks:[1],
  bottles:[],
  pumps:[]
},{
  path:[[0,0],[780,0,124],[1300,-520,102],[1300,-1170,100],[2140,-1170,95],[2430,-1460,110],[2430,-2120,102],[1000,-2120,100],[470,-2120,91],[-180,-2770,109],[-180,-3360,110]],
  cuts:[[3,7,56,[1300,-1520],[1000,-1770]]],
  branches:[[1,[[780,390],[470,690],[470,1080]]]],
  halls:[[1,146],[2,130],[3,136],[5,157],[7,140],[9,145]],
  waves:[[208,1],[2310,3],[4230,2],[5740,1]],
  // 弯道两组守卫，中间留出满氧瓶。每项为主路里程、兵种、横向偏移、可选武器。
  guards:[[3360,0,-36],[3500,0,38],
          [3910,0,-33],[4010,0,42,1],[4140,2,18]],
  tanks:[],
  bottles:[3690],
  pumps:[2010]
},{
  path:[[0,0],[-740,0,125],[-1275,-535,92],[-2095,-535,110],[-2245,-685,96],[-2245,-1575,106],[-1010,-1575,112],[-1010,-2240,96],[-545,-2705,115],[350,-2705,100],[350,-3145,100],[660,-3455,104],[1400,-3455,105],[1400,-2775,110],[1400,-2205,110]],
  cuts:[[2,6,57,[-1275,-870],[-1010,-1205]],[9,13,54,[760,-2705],[1060,-2775]]],
  branches:[[3,[[-2095,-160],[-2510,255],[-3265,255]]],[7,[[-615,-2240],[-175,-1800],[350,-1800]],9]],
  halls:[[1,141],[2,151],[4,135],[6,138],[7,142],[9,149],[11,140],[13,137]],
  waves:[[210,2],[1515,1],[2750,3],[4040,2],[5260,1],[6860,3],[8190,2]],
  tanks:[],
  bottles:[2575,5020,7840],
  pumps:[1300,4510,8070]
},{
  // 三个折返弯之间各有一条破网近路。末段留给进塔与首领战。
  // 侧舱的远端接回下一个岔口。熟悉地形后可拿到聚光镜，出舱就转进第一条捷径。
  path:[[0,0],[0,-310,122],[0,-660,122],[0,-1260,105],[345,-1600,105],[1010,-1600,112],[1010,-490,107],[1390,-110,110],[1390,470,101],[2350,470,110],[2605,215,105],[2605,-490,104],[2940,-825,109],[2940,-1485,110],[3280,-1830,104],[3940,-1830,112],[3940,-975,105],[3940,-200,110]],
  cuts:[[2,6,57,[325,-660],[680,-490]],[7,11,56,[1740,-110],[2245,-490]],[12,16,53,[3265,-825],[3625,-975]]],
  branches:[[8,[[1390,1085],[1770,1465],[2350,1465]],9],[1,[[-710,-310],[-1030,-630],[-570,-1090]],2],[14,[[3280,-2320],[3795,-2840],[4430,-2840],[4430,-2190]],15]],
  halls:[[1,134],[2,149],[4,144],[6,147],[7,144],[8,148],[10,145],[11,145],[12,145],[14,145],[15,138],[16,147]],
  waves:[[210,3],[1380,2],[2470,1],[3730,3],[4890,1],[5970,2],[7330,1],[8780,3]],
  tanks:[],
  // 第一条捷径和主路会合后再补氧，给下一座侧舱留出回旋空间。
  bottles:[1250,4240,6080,8310],
  pumps:[1030,2790,5280,7510,9360]
}]
// 每一组按水道里程排布。[离入口距离，兵种，横向偏移，是否有货箱]
const spurs=[null,
  [[[372,0,-12],[632,0,18],[888,1,-8]]],
  [[[352,0,5],[679,4,-8],[916,0,20],[1030,1,-14]]],
  [[[356,0,8],[525,3,-19],[833,4,10],[1260,1,12],[1480,0,-14]],
   [[406,3,-9],[654,0,17],[813,2,-21],[1130,1,0],[1345,3,9],[2050,4,-8,true],[2240,0,14]]],
  [[[372,3,12],[557,0,-16],[886,4,-14],[1165,1,13],[1380,2,-17],[1950,3,7],[2370,1,-12]],
   [[370,0,9],[525,3,-15],[1000,4,12],[1280,1,-12],[1500,2,16],[2050,0,-10]],
   [[380,0,10],[598,3,-14],[957,4,-9],[1296,1,14],[1450,0,-14],[1630,2,13],[1940,3,7],[2260,4,12,true],[2830,1,-10],[2950,0,15]]]]
const shortcuts=[null,
  [[[342,0,4],[454,0,-13]]],
  [[[365,0,-12],[514,0,11],[817,2,0]]],
  [[[360,0,-10],[710,4,10],[902,3,4]],
   [[326,3,7],[547,0,-12],[790,1,9],[853,2,-10]]],
  [[[310,0,13],[552,4,-10],[803,3,4]],
   [[320,3,-9],[430,0,12],[744,4,-12],[970,1,7],[1108,2,-9]],
   [[305,0,12],[584,4,12],[712,2,-10],[804,1,2]]]]
for(const data of [...require('./trench').charts,...require('./kiln').charts]){
 charts.push(data);spurs.push(data.spurs);shortcuts.push(data.shortcuts)
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function edge(a,b,r,kind){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
 return {a,b,len,r,kind,ux:dx/len,uy:dy/len,angle:Math.atan2(dy,dx)}
}
function project(e,x,y){return clamp((x-e.a.x)*e.ux+(y-e.a.y)*e.uy,0,e.len)}
function pos(e,u,off=0){return {x:e.a.x+u*e.ux-off*e.uy,y:e.a.y+u*e.uy+off*e.ux}}
function measure(path){let d=0;for(let i=1;i<path.length;i++)d+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);return d}
function chart(s,data=charts[s.level]){
 const nodes=[],edges=[],halls=[],main=[]
 const point=(x,y,d)=>({x:195+x,y:s.startY+y,d})
 for(const [x,y,r] of data.path){
   const a=nodes[nodes.length-1],b=point(x,y,0)
   if(a){const e=edge(a,b,r,'main');b.d=a.d+e.len;main.push(e);edges.push(e)}
   nodes.push(b)
 }
 // 每条捷径有独立的入口、转折和出口。侧舱既有折返型，也有能绕回主路的第二出口。
 function connect(i,points,j,kind,width,guards){
   const a=nodes[i],b=j==null?null:nodes[j],parts=[],via=points.map(([x,y])=>point(x,y,a.d))
   const chain=[a,...via]
   if(b)chain.push(b)
   const route={a,b:b||chain[chain.length-1],kind,parts,guards,len:0,via,loop:!!b}
   for(let n=1;n<chain.length;n++){
     const e=edge(chain[n-1],chain[n],width,kind)
     e.offset=route.len;route.len+=e.len
     // 乌贼所在段加宽，两端拦网与相邻水道保持原宽。
     if(guards.some(([d,type])=>type===4&&d>=e.offset&&d<route.len))e.r=108
     if(points[n-1]?.[2]!=null)e.r=points[n-1][2]
     e[kind==='cut'?'cut':'branch']=route
     parts.push(e);edges.push(e)
   }
   for(const e of parts)if(e.b!==b)e.b.d=a.d+(route.b.d-a.d)*(e.offset+e.len)/route.len
   route.at=u=>{
     const e=parts.find(t=>t.offset+t.len>=u)||parts[parts.length-1]
     return pos(e,clamp(u-e.offset,0,e.len))
   }
   return route
 }
 const cuts=data.cuts.map(([i,j,r,...via],n)=>connect(i,via,j,'cut',r,shortcuts[s.level][n]))
 const branches=data.branches.map(([i,via,j],n)=>connect(i,via,j,'spur',69,spurs[s.level][n]))
 const room=branches[0]?.b
 for(const [i,r] of data.halls)halls.push({...nodes[i],r,kind:'hall'})
 for(const branch of branches){
   const last=branch.via.length-1
   branch.room=branch.via[last]
   halls.push({...branch.room,r:112,kind:'room',angle:branch.parts[last].angle})
   halls.push({...branch.via[0],r:92,kind:'hall'})
 }
 const start=nodes[0],end=nodes[nodes.length-1],length=end.d
 function section(d){return main.find(e=>d<=e.b.d)||main[main.length-1]}
 function at(d,off=0){const e=section(d);return pos(e,d-e.a.d,off)}
 function locate(p){
   let best=Infinity,on,u
   for(const e of edges){
     const v=project(e,p.x,p.y),dx=p.x-e.a.x-e.ux*v,dy=p.y-e.a.y-e.uy*v
     const d=dx*dx+dy*dy
     if(d<best){best=d;on=e;u=v}
   }
   const d=on.a.d+(on.b.d-on.a.d)*u/on.len
   const route=on.cut||on.branch
   const along=route?on.offset+u:u
   const remain=!route?length-d:route.loop?length-route.b.d+route.len-along:length-route.a.d+along
   return {edge:on,u,d,remain,along}
 }
 function water(x,y,r){
   for(const e of edges){
     // 过窄的水道容不下整个碰撞体，不能把负余量平方后当作可用间隙。
     if(e.r<r)continue
     const u=project(e,x,y),dx=x-e.a.x-u*e.ux,dy=y-e.a.y-u*e.uy
     if(dx*dx+dy*dy<=(e.r-r)*(e.r-r))return true
   }
   for(const h of halls)if(h.r>=r&&(x-h.x)**2+(y-h.y)**2<=(h.r-r)**2)return true
   return false
 }
 // 将下一步投影到各段水道或大厅的可行边缘。拐角重叠处选最贴近手指方向的一段。
 // 半径与 water 保持一致，不缩小人物碰撞体，也不允许借贴墙移动跨过隔壁水道。
 function glide(p,dx,dy){
   const x=p.x+dx,y=p.y+dy,r=p.r,step2=dx*dx+dy*dy
   if(!step2||water(x,y,r))return null
   let best=step2,answer=null
   function projectTo(cx,cy,width){
     const vx=x-cx,vy=y-cy,d2=vx*vx+vy*vy,limit=width-r-.001
     if(limit<=0||d2>limit*limit+2*limit*Math.sqrt(step2)+step2)return
     const d=Math.sqrt(d2),cost=(d-limit)**2
     if(cost>=best||d===0)return
     const a=cx+vx*limit/d,b=cy+vy*limit/d
     if((a-p.x)**2+(b-p.y)**2>step2+.0001)return
     best=cost;answer={x:a,y:b}
   }
   for(const e of edges){
     const u=project(e,x,y)
     projectTo(e.a.x+e.ux*u,e.a.y+e.uy*u,e.r)
   }
   for(const h of halls)projectTo(h.x,h.y,h.r)
   return answer
 }
 function barrier(e,u){
   const b=pos(e,u)
   s.walls.push({...b,k:'net',axis:e,half:e.r+5,thick:7})
 }
 for(const cut of cuts){
   const e=cut.parts[0]
   let u=150
   if(s.level>=10){
     // 宽货场、水巷与捷径在入口汇合。只有两端都已越过宽水域时才能挂网，
     // 不能让拦网伸到主道上，也不能让玩家从拦网边上直接游进近路。
     const open=side=>[9,21,31].some(gap=>{
       const p=pos(e,u,side*(e.r+gap))
       return water(p.x,p.y,7)
     })
     while(u+6<e.len-18&&(open(1)||open(-1)))u+=6
     cut.netDistance=u
   }
   barrier(e,u)
 }
 return {data,start,end,length,main,edges,halls,cuts,branches,nodes,room,water,glide,at,section,locate}
}
// 舱门仅在正面开放，局部 x 为横向，y 为从屋内向门外的距离。
function cabin(x,y,angle){
 return {x,y,angle,ux:Math.round(Math.cos(angle)),uy:Math.round(Math.sin(angle))}
}
function local(a,x,y){return {x:Math.abs((x-a.x)*a.uy-(y-a.y)*a.ux),y:(x-a.x)*a.ux+(y-a.y)*a.uy}}
function inside(a,x,y){const v=local(a,x,y);return v.y<92&&v.y>=-70&&v.x<=(v.y>62?54:67)}
function base(s,x,y,r,actor){
 if(s.secret?.inside)return s.sea.water(x,y,r)
 const b=s.boss
 // 闸门开启时也要从两根液压柱之间通过，不能从水道的弯角穿过门框。
 if(b&&!b.active){
   const dx=Math.abs(x-b.cx),dy=Math.abs(y-b.cy)
   if(dy>b.halfY-r&&dy<=197+16+r&&dx>103-r&&dx<=194+r)return false
 }
 if(b&&(b.active||b.state==='dead')){
   const inRoom=Math.abs(x-b.cx)<=b.halfX-r&&Math.abs(y-b.cy)<=b.halfY-r
   if(inRoom||b.active)return inRoom
 }
 for(const a of [s.home,s.goal]){
   if(Math.abs(a.x-x)>190||Math.abs(a.y-y)>190)continue
   const v=local(a,x,y)
   if(v.y<94+r){
     if(actor==='enemy')return false
     return v.y>=-76+r&&v.x<=(v.y>61?54:72)-r
   }
 }
 return s.sea?s.sea.water(x,y,r):x>=20+r&&x<=370-r
}
// 按水道的弧长截取视野。隔着岩壁贴近捷径中段，不等于已经游进了捷径。
function cutView(s,cut,loc){
 if(loc.edge.cut===cut){
   const u=loc.edge.offset+loc.u
   const reach=Math.min(186+Math.min(u,cut.len-u)*.15,236,cut.len*.38)
   return [[Math.max(0,u-reach),Math.min(cut.len,u+reach)]]
 }
 const mouth=a=>Math.min(186,cut.len*.38,438-Math.hypot(s.p.x-a.x,s.p.y-a.y)),out=[]
 const start=mouth(cut.a),end=mouth(cut.b)
 if(start>0)out.push([0,start])
 if(end>0)out.push([cut.len-end,cut.len])
 return out
}
module.exports={cutView,charts,measure,chart,cabin,inside,base,pos}
