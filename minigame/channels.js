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
  tanks:[],
  bottles:[3690],
  pumps:[2010]
},{
  path:[[0,0],[-740,0,125],[-1275,-535,92],[-2095,-535,110],[-2465,-905,85],[-2465,-1735,99],[-1010,-1735,112],[-1010,-2340,91],[-405,-2950,115],[350,-2950,96],[350,-3830,86],[1010,-4490,104],[1665,-4490,84],[1665,-3275,110],[2430,-3275,110],[2965,-2735,87],[2965,-1935,108]],
  cuts:[[2,6,57,[-1275,-960],[-1010,-1345]],[9,13,54,[750,-2950],[1260,-3275]]],
  branches:[[3,[[-2095,-160],[-2510,255],[-2965,255]]],[7,[[-615,-2340],[-175,-1900],[350,-1900]],9]],
  halls:[[1,141],[2,151],[4,150],[6,138],[7,142],[9,149],[11,151],[13,137],[15,139]],
  waves:[[210,2],[1515,1],[2995,3],[4160,2],[5360,1],[7460,3],[8960,2],[11085,3],[12250,1]],
  tanks:[],
  bottles:[2930,5030,7950,10510],
  pumps:[1300,4870,10760]
},{
  path:[[0,0],[0,-810,122],[565,-1375,98],[1205,-1375,106],[1205,-2155,90],[1705,-2660,107],[2480,-2660,100],[2480,-1080,97],[3170,-1080,110],[3695,-1610,92],[3695,-2330,88],[4480,-2330,105],[5015,-2870,92],[5015,-3575,110],[4030,-4560,99],[3395,-4560,95],[2745,-4560,80],[2245,-4055,103],[1495,-4055,94],[1495,-4990,103],[810,-5675,106],[20,-5675,100],[-750,-4910,88],[-750,-4355,112],[-1320,-4355,101],[-1970,-3705,99],[-1970,-2955,104]],
  cuts:[[3,7,57,[1610,-1375],[2085,-1080]],[10,15,56,[3695,-3060],[3395,-3635]],[18,23,53,[715,-4055],[105,-4355]]],
  branches:[[8,[[3170,-660],[3625,-200],[4170,-200],[4480,105]]],[1,[[-545,-810],[-975,-1240],[-975,-1690]]],[15,[[3395,-5050],[2880,-5570],[2245,-5570]],17]],
  halls:[[1,149],[3,144],[5,147],[7,152],[8,135],[10,142],[12,160],[14,148],[15,145],[17,144],[18,143],[20,144],[22,138],[23,140],[25,155]],
  waves:[[210,3],[1330,2],[2510,1],[3980,3],[5050,1],[6760,2],[8390,1],[9940,3],[11520,2],[13230,1],[14810,3],[15920,2],[17500,1],[19210,3],[20210,2]],
  tanks:[],
  bottles:[1770,4840,6460,8130,10910,13010,14880,16520,19380],
  pumps:[1140,2860,5720,8060,11000,14320,16850,19980]
}]
// 每一组按水道里程排布。[离入口距离，兵种，横向偏移，是否有货箱]
const spurs=[null,
  [[[372,0,-12],[632,0,18],[888,1,-8]]],
  [[[352,0,5],[679,4,-8],[916,0,20],[1030,1,-14]]],
  [[[356,0,8],[525,3,-19],[833,4,10],[1110,1,12],[1220,0,-14]],
   [[406,3,-9],[654,0,17],[813,2,-21],[1130,1,0],[1345,3,9],[2050,4,-8,true],[2240,0,14]]],
  [[[372,3,12],[557,0,-16],[870,4,-14],[1165,1,13],[1282,2,-17],[1570,3,7],[1825,1,-12]],
   [[370,0,9],[525,3,-15],[903,4,12],[1190,1,-12],[1301,2,16],[1412,0,-10]],
   [[380,0,10],[598,3,-14],[957,4,-9],[1296,1,14],[1450,0,-14],[1630,2,13],[2080,3,7],[2520,4,12,true],[2830,1,-10],[3010,0,15]]]]
const shortcuts=[null,
  [[[342,0,4],[454,0,-13]]],
  [[[365,0,-12],[514,0,11],[817,2,0]]],
  [[[360,0,-10],[710,4,10],[963,3,4]],
   [[326,3,7],[547,0,-12],[970,1,9],[1105,2,-10]]],
  [[[343,0,13],[530,3,-8],[785,4,-10],[1055,0,4]],
   [[365,3,-9],[585,0,12],[831,1,7],[1155,4,-12],[1568,0,-10],[1735,2,13],[1955,3,0]],
   [[363,0,12],[515,1,-14],[708,2,0],[1164,4,12],[1510,3,-8],[1660,0,10],[1935,1,0]]]]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function edge(a,b,r,kind){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
 return {a,b,len,r,kind,ux:dx/len,uy:dy/len,angle:Math.atan2(dy,dx)}
}
function project(e,x,y){return clamp((x-e.a.x)*e.ux+(y-e.a.y)*e.uy,0,e.len)}
function pos(e,u,off=0){return {x:e.a.x+u*e.ux-off*e.uy,y:e.a.y+u*e.uy+off*e.ux}}
function measure(path){let d=0;for(let i=1;i<path.length;i++)d+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);return d}
function chart(s){
 const data=charts[s.level],nodes=[],edges=[],halls=[],main=[]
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
 const room=branches[0].b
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
     const u=project(e,x,y),dx=x-e.a.x-u*e.ux,dy=y-e.a.y-u*e.uy
     if(dx*dx+dy*dy<=(e.r-r)*(e.r-r))return true
   }
   for(const h of halls)if((x-h.x)**2+(y-h.y)**2<=(h.r-r)**2)return true
   return false
 }
 function barrier(e,u){
   const b=pos(e,u)
   s.walls.push({...b,k:'net',axis:e,half:e.r+5,thick:7})
 }
 for(const cut of cuts)barrier(cut.parts[0],150)
 return {data,start,end,length,main,edges,halls,cuts,branches,nodes,room,water,at,section,locate}
}
// 舱门仅在正面开放，局部 x 为横向，y 为从屋内向门外的距离。
function cabin(x,y,angle){
 return {x,y,angle,ux:Math.round(Math.cos(angle)),uy:Math.round(Math.sin(angle))}
}
function local(a,x,y){return {x:Math.abs((x-a.x)*a.uy-(y-a.y)*a.ux),y:(x-a.x)*a.ux+(y-a.y)*a.uy}}
function inside(a,x,y){const v=local(a,x,y);return v.y<92&&v.y>=-70&&v.x<=(v.y>62?54:67)}
function base(s,x,y,r,actor){
 const b=s.boss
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