'use strict'
// 炉火、壶盖和茶沫。水浪按移动的浪头判定，壶盖本身只负责提示下一次落点。
const {sin,cos,PI,hypot}=Math
const clamp=(v,lo=0,hi=1)=>Math.min(Math.max(v,lo),hi)
const menu=[['kiln','炉火串门',3.56],['blend','鸳鸯茶',3.68],['skip','壶盖打水漂',3.49],['whisk','茶筅打沫',3.23]]
const release={kiln:1.12,blend:1.25,skip:1.17,whisk:1.32}
const sounds={kiln:['teaCoals','teaFlare'],blend:['teaPair','teaBlend','teaTurn'],skip:['teaFracture','teaGold'],whisk:['teaWhisk','teaFroth']}
const spans={kiln:[2.86,3.56,3.96],blend:[2.35,3.68,4.68]}
const column=60,row=400/6,blendBurn=.50
const tile=(v,size)=>clamp(Math.floor(v/size+3),0,5)
const kilnPath=[[0,0],[1,0],[1,1],[0,1],[0,2],[1,2],[2,2]]
const kilnGap=[.41,.38,.32],kilnBurn=.51
// 从壶口朝起手时的玩家位置只瞄一次，第四跳沿原有射线继续。起手、拍水、回收共用一份时间表。
const skipPaths=new WeakMap()
const liftAt=.23,skipWave=.60,lipWidth=5
function skips(gap,steps){
 const beats=steps.map((_,i)=>release.skip+i*gap)
 return {gap,steps,beats,returnAt:beats[beats.length-1]+.82}
}
const normal=skips(.61,[0,96,174]),angry=skips(.54,[0,96,174,236])
const rhythm=b=>b.phase===3?angry:normal
spans.skip=[null,3.49,3.89]
function lidAway(b){
 const a=b.cast
 return a?.move==='skip'&&a.age>=liftAt&&a.age<rhythm(b).returnAt
}
function skipPath(b){
 const a=b.cast
 if(skipPaths.has(a))return skipPaths.get(a)
 // 壶盖底沿比绘制中心低 7，落点、水花和影子都以底沿为准。
 const origin={x:b.x-1,y:b.y-41}
 const dx=a.x-origin.x,dy=a.y-origin.y,d=hypot(dx,dy)
 const u=d?dx/d:0,v=d?dy/d:-1
 const wall=(offset,dir,half)=>dir?(half*Math.sign(dir)-offset)/dir:Infinity
 const room=Math.min(wall(origin.x-b.cx,u,160),wall(origin.y-b.cy,v,180))
 // 贴墙时提前拍水，后续落点等比收紧。短距离抛投也不能在碰水后突然加速。
 const {steps,gap:interval}=rhythm(b),run=steps[steps.length-1]
 const first=clamp(d,Math.min(76,room*.5),Math.max(room*.5,room-(b.phase===3?105:80)))
 const scale=Math.min(1,(room-first)/run,first/160*interval/normal.gap)
 const spots=steps.map(gap=>{
   const t=first+scale*gap
   return {x:origin.x+u*t,y:origin.y+v*t}
 })
 if(first===d)spots[0]={x:a.x,y:a.y}
 const route={origin,spots}
 skipPaths.set(a,route)
 return route
}
function skipWaves(b,emit){
 const {spots}=skipPath(b),{beats}=rhythm(b)
 for(let id=0;id<spots.length;id++){
   const at=beats[id],q=clamp((b.cast.age-at)/skipWave)
   const reach=(b.phase===3?73:66)-7*id
   // 浪头由快转慢，圈内已过的地方可以马上穿回去。
   const r=reach*q*(1.34-.34*q)
   emit({kind:'skip',id,...spots[id],r,reach,at},at,skipWave,id?.75:at,.27)
 }
}
function field(b,emit){
 const {move,x,y}=b.cast
 const start=release[move],sx=x>b.cx?-1:1,sy=y>b.cy?-1:1
 if(move==='kiln'){
   // 先点三座，转段后顺着同一条管道各延长两座。末端的炉膛没有出口。
   const n=1+2*b.phase,gap=kilnGap[b.phase-1]
   const ax=clamp(x,b.cx-154,b.cx+154),ay=clamp(y,b.cy-174,b.cy+174)
   for(let i=0;i<n;i++){
     const [u,v]=kilnPath[i],[j,k]=kilnPath[Math.min(i+1,n-1)]
     emit({kind:move,x:ax+sx*u*55,y:ay+sy*v*55,r:24,id:i,dx:(j-u)*sx,dy:(k-v)*sy,gap},start+i*gap,kilnBurn,start+i*.27,.40)
   }
 }else if(move==='blend'){
   // 只在上一色熄火后预热下一色，同一拍只出现一套炉子。
   const first=(tile(x-b.cx,column)+tile(y-b.cy,row))%2
   const gap=b.phase===3?1.30:1.53
   for(let i=0;i<b.phase;i++){
     const at=start+i*gap,last=i===b.phase-1
     emit({kind:move,x:b.cx,y:b.cy,r:column/2-2,id:i,parity:first^(i%2)},at,blendBurn,i?gap-blendBurn:start,last ? .33 : 0)
   }
 }else if(move==='skip')skipWaves(b,emit)
 else if(move==='whisk'){
   // 茶筅划出三股起伏的沫。中间一股先破，剩下的两股才开始烫人。
   const centerX=x+sx*39
   for(const d of [-1,1]){
     const points=[]
     for(let i=-4;i<=4;i++){
       const py=y+i*29
       if(Math.abs(py-b.cy)>194)continue
       const px=centerX+9*sin(i*.9)
       points.push({x:px+d*39,y:py,mid:px,i})
     }
     emit({kind:move,x:centerX+d*39,y,r:19,id:d===1?1:0,points},start,1.41,start,.35)
   }
 }
}
function touches(e,p,r){
 const x=p.x-e.x,y=p.y-e.y
 if(e.kind==='kiln')return hypot(Math.max(0,Math.abs(x)-19),Math.max(0,Math.abs(y)-19))<r+5
 if(e.kind==='blend'){
   // 只用脚点所在的格判色，不因身体同时搭在邻格而两边都挨烫。
   const i=tile(x,column),j=tile(y,row)
   return (i+j)%2===e.parity
 }
 if(e.kind==='skip')return Math.abs(hypot(x,y)-e.r)<r+lipWidth
 if(e.kind==='whisk')return e.points.some(o=>hypot(p.x-o.x,p.y-o.y)<r+e.r)
 return false
}
function create(c,pens){
 const {cream,white,paint,path,line,dot,oval,arc,grad,glow,leaf,box,lid,bubble}=pens
 const ink='#041e36',rust='#bb4637',umber='#652f38',copper='#ffc162',warning='#ff7052'
 const tau=PI*2
 // 鸳鸯茶每轮同时有 18 格。炉腹、炉条、单块炭只画一次，仍按原位置和角度组合，
 // 所有火焰、预警、实际命中时刻与炭火亮度都继续使用这一帧的数据。
 function body({path,line,oval},on){
   path([[-18,-6],[-18,10,-17,14,-9,15],[-4,17,9,17,14,12],[18,9,18,6,18,-6]],rust,ink,2)
   path([[8,14],[15,11,14,2,14,0],[17,-2],[17,7,16,13,8,14]],umber,null)
   path([[-7,14],[-8,4,7,4,7,14]],ink,'#f18742',1.5)
   line(-4,12,4,12,on?cream:warning,1.8)
   line(-14,3,-12,9,'#ff9853',2)
   oval(0,-6,19,11,rust,ink,1.8)
   path([[-17,-8],[-15,-14,-7,-15,-3,-15]],null,'#ffac61',2.1)
 }
 function bars({line},hot){
   for(const d of [-1,1]){
     line(d*10,-9,d*6,10,ink,3.4)
     line(d*10-1,-9,d*6-1,10,hot?copper:'#c47447',1.4)
   }
 }
 function coal({path,line},lit,heat){
   path([[-6,0],[-2,-6],[4,-5],[6,0],[3,5],[-4,5]],lit?rust:'#403444',ink,1.3)
   path([[-5,0],[-2,-5],[4,-4],[1,0]],lit?copper:'#92665a',null)
   line(-3,-4,2,-5,heat>.8?cream:warning,1.7)
 }
 const cells=[[22,22,44],[66,22,44],[16,60,32],[48,60,32],[9,85,18],[27,85,18],[45,85,18]]
 let sheet,enabled=!!pens.layer&&!!c.drawImage
 function stamp(id){
   if(!enabled)return false
   try{
     if(!sheet){
       sheet=pens.layer(176,188)
       if(!sheet||sheet===c.canvas)throw Error('需要独立画布')
       if(sheet.width!==176)sheet.width=176
       if(sheet.height!==188)sheet.height=188
       const a=sheet.getContext('2d'),pen=pens.makePen(a)
       a.lineCap=a.lineJoin='round'
       for(const [i,[x,y]] of cells.entries()){
         a.setTransform(2,0,0,2,2*x,2*y)
         if(i<2)body(pen,i===1)
         else if(i<4)bars(pen,i===3)
         else coal(pen,i>4,i===6?1:0)
       }
     }
     const [x,y,w]=cells[id]
     c.drawImage(sheet,2*x-w,2*y-w,2*w,2*w,-w/2,-w/2,w,w)
     return true
   }catch(_){sheet=null;enabled=false;return false}
 }
 // 一块块木炭的切面从灰黑转为通红，炉眼烧白时才吐火。
 function coals(heat,seed,ctx=c,pen=pens){
   const lit=heat>.63
   pen.oval(0,0,17,10,lit?'#ff652c':'#472436',ink,1.8)
   for(let i=-1;i<=1;i++){
     const d=sin(seed+4*i)
     ctx.save();ctx.translate(i*8,i?d:2);ctx.rotate(.37*d)
     if(ctx!==c||!stamp(heat>.8?6:lit?5:4))coal(pen,lit,heat)
     ctx.restore()
   }
   if(ctx===c||heat===1)ember(heat,pen)
 }
 function ember(heat,pen){
   if(heat>.33)pen.oval(0,2,15,7,'rgba(255,77,22,'+(.58*heat)+')',null)
 }
 // 同一格的三块炭位置不变，预热、红炭、白炭和点燃各换一次底图。
 // 所有格子共享一张 528 像素的画布。预热的炭光、火舌及警示边线仍逐帧绘制。
 let stoves,brush,reuse=enabled
 const stages=[0,0]
 function prepareStoves(parity,u,on){
   if(!reuse)return false
   const key=on?4:u>.8?3:u>.63?2:1
   if(stages[parity]===key)return true
   try{
     if(!stoves){
       stoves=pens.layer(528,528)
       if(!stoves||stoves===c.canvas||stoves===sheet)throw Error('需要独立画布')
       if(stoves.width!==528)stoves.width=528
       if(stoves.height!==528)stoves.height=528
       brush=pens.makePen(stoves.getContext('2d'))
     }
     // 同一批炉子先合绘再取样，避免边读边改造成画布重复拷贝。
     const a=stoves.getContext('2d')
     a.lineCap=a.lineJoin='round'
     for(let j=0;j<6;j++)for(let i=(parity+j)%2;i<6;i+=2){
       a.setTransform(2,0,0,2,i*88+44,j*88+44);a.clearRect(-22,-22,44,44)
       body(brush,on);a.translate(0,-6);a.scale(.81,.77)
       coals(on?1:u,i*3.85+j*6.91,a,brush)
       if(on)bars(brush,true)
     }
     stages[parity]=key
     return true
   }catch(_){reuse=false;stoves=brush=null;return false}
 }
 function flame(t,q,seed,size){
   const w=sin(19*t+seed),lean=cos(seed*3),s=sin(PI*q),h=sin(30*t+seed)
   const f=.6+.4*s+.1*w
   c.save();c.scale(size*(lean>0?1:-1),size*f)
   if(q<.32)glow(0,-7,37,'#ff8c39',.64*(1-q/.32))
   // 外焰从炉膛斜卷出去，短焰先收，火舌越向上越薄。
   path([[-15,0],[-20,-9,-9,-15,-17,-24],[-8,-21,-9,-17,-7,-16],
    [1,-24,-9,-32,8+w*8,-44-5*h],[-1+w*3,-30,18,-27,11,-14],
    [15,-15,17,-21,18,-23],[22,-10,16,4,3,5],[-6,6,-12,5,-15,0]],
    '#f24b2c','#781f32',2)
   path([[-12,0],[-15,-8,-9,-9,-11,-15],[-7,-14,-6,-10,-5,-8],
    [6,-17,-4,-19,4+4*w,-32],[3,-20,14,-18,8,-6],[10,-6,13,-8,15,-12],[14,7,-9,8,-12,0]],'#ffac3b',null)
   path([[-7,1],[-9,-4,-2,-6,-4,-12],[0,-11,0,-6,1,-6],[3,-10,4,-11,3,-17-3*h],[12,-4,5,5,0,5]],white,null)
   for(let j=0;j<4;j++){
     const u=(q*1.82+j*.31+.12*seed)%1
     oval((j%2?1:-1)*(10+4*u+3*sin(4*u+j)),-6-u*(24+4*j),1.6-u,4-2*u,j%2?white:copper,null,1,.52*w)
   }
   c.restore()
 }
 // 铜管贴着地面连接，火沿阀门依次引到下一座炉膛。
 function kiln(e,t){
   const {x,y,k,q,id,dx,dy,hot:on}=e,heat=on?1:k<1?k*k:0
   const up=clamp(k*5),kick=on?sin(PI*clamp(q*3)):0
   c.save();c.translate(x,y);c.globalAlpha*=up
   if(dx||dy){
     c.save();c.rotate(Math.atan2(dy,dx))
     line(12,0,39,0,ink,11);line(12,0,39,0,'#955045',7)
     line(16,-2,38,-2,'#f2955b',1.5)
     for(const z of [22,33])box(z-2,-6,4,12,1,copper,ink,1.45)
     if(on)line(15,0,15+24*clamp(q*kilnBurn/e.gap),0,cream,2.6)
     c.restore()
   }
   const hotEdge=on?cream:warning
   if(on||k<1)box(-24,-24,48,48,6,on?'#ff5c3aab':'#ff504228',hotEdge,on?2:1.4)
   oval(1,15,23,9,'#07172bb3',null)
   c.translate(0,11*(1-up)-3*kick)
   c.scale(1+.05*kick,.65+.35*up)
   for(const d of [-1,1]){
     box(d*12-4,13,8,8,2,umber,ink,2)
     oval(d*20,-1,6,8,copper,ink,2.3,d*.56)
     oval(d*21,-1,2.8,4.8,ink,null,1,d*.56)
   }
   path([[-20,-6],[-22,4,-17,15,-13,17],[-8,20,7,20,13,17],[18,14,22,3,20,-6]],rust,ink,2.5)
   path([[-19,1],[-11,9,12,5,20,0],[18,10,13,18,8,17],[14,15,14,9,14,7],[-9,10,-17,6,-19,1]],umber,null)
   path([[-16,5],[-16,11,-10,15,-7,15]],null,'#ff9853',2.6)
   path([[-7,15],[-8,6,8,6,7,15]],ink,'#f48c48',1.3)
   for(let j=-1;j<=1;j++)line(j*3,11+(j?1:0),j*3,14,heat>.65?cream:warning,1.4)
   oval(0,-5,22,11.5,'#8f3430',ink,2.35)
   oval(0,-8,22,11.3,'#e7753f',ink,2.25)
   c.translate(0,-8);coals(heat,id)
   path([[-20,-1],[-18,-8,-11,-9,-6,-10]],null,cream,2)
   if(on){
     flame(t,q,id,1.12)
     if(q<.31)oval(0,0,19+35*q,9+22*q,null,cream,2.4-7*q)
   }else if(k<1){
     for(let j=0;j<3;j++){
       const u=(t*1.7+.35*j+.16*id)%1
       oval((j-1)*9+sin(7*u+id)*3,-u*(12+16*heat),.6+heat,1+1.6*heat,copper,null)
     }
     c.save();c.scale(1,.51);arc(0,0,21,-PI/2,tau*k-PI/2,heat>.66?white:copper,2.6);c.restore()
   }else{
     for(let j=0;j<3;j++){
       const u=1-e.fade
       oval((j-1)*8+sin(7*u+j)*5,-u*(27+6*j),3+u*5,4+u*6,'#bce4e573',null)
     }
   }
   c.restore()
 }
 // 热格嵌陶炉，四角沿地砖边缘合拢。冷格只留水色和少量被水带走的茶叶。
 function blend(e,t){
   const {k:u,q,hot:on}=e
   c.save();c.translate(e.x,e.y);c.globalAlpha*=Math.min(1,u*9)
   c.fillStyle='#38c9bf22';c.fillRect(-180,-200,360,400)
   const baked=q<1&&prepareStoves(e.parity,u,on)
   if(q<1){
     // 同色十八格共用一次描边，外沿始终对齐原判定格。
     const side=6+22*u
     c.fillStyle=on?'#f74f36a8':'#ef473f46';c.beginPath()
     for(let j=0;j<6;j++)for(let i=(e.parity+j)%2;i<6;i+=2){
       const x=(i-2.5)*column,y=(j-2.5)*row
       c.fillRect(x-30,y-row*.5,column,row)
       for(let dx=-1;dx<=1;dx+=2)for(let dy=-1;dy<=1;dy+=2){
         c.moveTo(x+dx*(29-side),y+dy*32)
         c.lineTo(x+dx*29,y+dy*32);c.lineTo(x+dx*29,y+dy*(29-side))
       }
     }
     c.strokeStyle=on?cream:warning;c.lineWidth=1.9;c.stroke()
   }
   for(let j=0;j<6;j++)for(let i=0;i<6;i++){
     const x=(i-2.5)*column,y=(j-2.5)*row,seed=i*3.85+j*6.91
     if((i+j)%2!==e.parity||q===1){
       if((j*6+i)%7===2){
         const a=t*1.7+seed
         leaf(x+6*sin(a),y+4*cos(a),.52*sin(a)+j,1.4)
         leaf(x-7+6*sin(a),y+5+4*cos(a),.43*cos(a)-j,.76)
       }
       continue
     }
     // 炉口错开一拍浮上来，火焰的实际起止仍同步。
     const up=clamp(6*u-.94-.88*cos(seed))
     c.save();c.translate(x,y+3)
     oval(0,1,21,16,'#07192fc7','#942c32',1.5)
     if(up>0){
       c.scale(.68+.32*up,.3+.7*up)
       if(baked)c.drawImage(stoves,i*88,j*88,88,88,-22,-22,44,44)
       else if(!stamp(on?1:0))body(pens,on)
       c.translate(0,-6);c.scale(.81,.77)
       if(!baked)coals(on?1:u,seed)
       else if(!on)ember(u,pens)
       if((!baked||!on)&&!stamp(u>.72?3:2))bars(pens,u>.72)
       if(on)flame(t,q,seed,.84+.12*sin(seed))
     }
     c.restore()
   }
   c.restore()
 }
 // 浅红水面是即将拍开的范围。圈内的水纹收拢到中心时壶盖触水。
 function skip(e,t){
   const {id,x,y,k,q,r,reach,hot}=e
   c.save();c.translate(x,y)
   if(k<1){
     c.globalAlpha*=clamp(k*6)
     dot(0,0,reach,'#ff405231','#461f35',3.6)
     dot(0,0,reach,null,warning,1.9)
     const pulse=reach*(1-k)
     arc(0,0,pulse,-2.81,-.47,'#ffe4a7',1.6)
     arc(0,0,pulse,.33,2.67,'#ffe4a7',1.6)
     oval(0,1,13,5,null,'#91eff1',1.5)
     dot(0,0,2.7,cream)
     c.restore();return
   }
   // 露出已通过的水面，只有带橙色外沿的白浪仍然伤人。
   const age=q*skipWave,phase=id*2.35+t*1.8
   if(hot){
     if(q<.32)glow(0,0,45,'#ffbc57',.74*(1-q/.32))
     const radius=Math.max(1,r)
     dot(0,0,radius,null,'#491f36',lipWidth*2+3)
     dot(0,0,radius,null,'#fb5841',lipWidth*2)
     dot(0,0,radius,null,'#ffaf40',6)
     dot(0,0,radius,null,white,2.4)
     // 浪脊上断开的白沫，沿圈的法线甩出几粒水滴。
     for(let j=0;j<7;j++){
       const a=j*2.4+id,th=a+.21*q,sz=1.25+sin(phase+j*7)*.4
       arc(0,0,radius+1,th,th+.17*sz,white,5.6)
       if(q<.18)continue
       const d=r+5+sin(PI*q)*(5+3*cos(j*8))
       oval(cos(th)*d,sin(th)*d,1.3*sz,2.5*sz,white,null,1,th)
     }
     if(r>15)dot(0,0,r-10,null,'#89e9fb92',1.5)
   }else{
     const end=1-e.fade
     for(const u of [.54,3.69])arc(0,0,r+end*8,u+.24*id,u+2.18+.24*id,'#a3eff7',1.5)
   }
   // 短促的冠状水花与瓷沿相接，后两跳的水花逐次压低。
   if(age<.36){
     const f=age/.36,pop=sin(PI*Math.sqrt(f)),z=1-.12*id
     c.globalAlpha*=1-f*f
     for(const d of [-1,1]){
       c.save();c.scale(d,1);c.translate(7+22*f,3)
       c.scale(z*(.82+.38*pop),z*(.15+pop))
       path([[-6,0],[4,-1,5,-26,17,-34],[12,-24,21,-24,15,-13],[20,-24,30,-16,34,-25],
         [32,-9,18,-13,17,-4],[31,-13,34,-2,40,-7],[35,3,12,8,-6,0]],grad(-28,6,white,'#80eafa','#2487b9'),ink,1.8)
       path([[1,1],[8,-3,7,-22,14,-28],[10,-17,18,-13,1,1]],white,null)
       path([[9,2],[22,-12,22,-14,30,-17],[22,-14,28,-5,9,2]],'#e7ffff',null)
       c.restore()
       for(let j=0;j<4;j++){
         const u=11+f*(34+10*sin(j*5+d)),v=-(12+11*j)*pop+6*f
         bubble(d*u,v,1.7+j*.52)
       }
     }
   }
   c.restore()
 }
 // 飞行中的壶盖在水浪和首领上方单独绘制一次，离壶和归位都对准壶口。
 function airborne(b,t){
   if(!lidAway(b))return
   const {age}=b.cast,{origin,spots}=skipPath(b)
   const {beats,returnAt}=rhythm(b)
   let hop=0
   while(hop<beats.length&&age>=beats[hop])hop++
   const returning=hop===beats.length
   const a=hop?spots[hop-1]:origin,z=returning?origin:spots[hop]
   const start=hop?beats[hop-1]:liftAt
   const duration=(returning?returnAt:beats[hop])-start
   const u=clamp((age-start)/duration),f=4*u*(1-u)
   const dx=z.x-a.x,dy=z.y-a.y,way=dx>0?1:-1
   // 俯视下纵向抛高过多会看起来倒飞。压低纵向弧线，触水前后让画面轨迹都与水漂方向相切。
   // 每一跳提前留出房顶的空间，途中压低壶盖会让它在画面上短暂倒退。
   const headroom=Math.min(a.y,z.y)-b.cy+181+Math.abs(dy)*.25
   const height=returning?77:Math.min([78,45,32,22][hop],hypot(.52*dx,.14*dy),headroom)
   const pathAt=v=>{
     const s=4*v*(1-v),floor=a.y+dy*v
     if(returning){
       // 最后一次水花溅起后再收回壶盖，回程走单独的高弧。
       const k=v*v*(3-2*v),y=a.y+dy*k
       return [a.x+dx*k+way*47*s*s,y-7-Math.min(height,y-b.cy+181)*s]
     }
     return [a.x+dx*v,floor-7-height*s*s]
   }
   const [x,y]=pathAt(u),floor=a.y+dy*u
   const tilt=way*(.22*sin(t*21)+.16*(2*u-1)),spin=sin(31*age)
   const slap=hop?1-clamp((age-start)/.095):0
   c.save()
   c.beginPath();c.rect(b.cx-190,b.cy-223,380,440);c.clip()
   if(!returning&&floor<b.y-58)oval(x,floor+4,20-7*f,6-2*f,'#071c3299',null)
   if(f>.08){
     // 一道沿抛物线收尖的水尾。回收时只带几颗气泡，不再出现危险色。
     for(const d of [-1,1]){
       const tail=[]
       for(let i=0;i<7;i++){
         const [px,py]=pathAt(Math.max(0,u-.027*i))
         tail.push([px,py+4+d*(4-i*.56)])
       }
       if(!returning)path(tail,null,'#a0f3ffaf',1.8)
       bubble(tail[5][0],tail[5][1]+d*4,1.5+f)
     }
   }
   c.translate(x,y);c.rotate(tilt*f)
   const size=.92+.25*f
   c.scale(size*(1+.13*slap),size*(1-.22*slap+.09*spin*f))
   lid(0,0,0,1)
   // 陶瓷高光沿弧面掠过，仍能看见盖婶那道起伏的金边和圆钮。
   oval(13*spin,-3,3.8,1.4,white,null,1,.32*spin)
   c.restore()
 }
 function whiskTool(x,y,t){
   c.save();c.translate(x,y);c.rotate(.55+.25*sin(t*19))
   // 先束后散的细竹丝，束腰缠着红绳。
   box(-7,-56,14,33,4,grad(-56,-24,'#f6d977','#b37433'),ink,2.4)
   line(-3,-51,-3,-31,'#fff6a9',1.6)
   oval(0,-53,7,3.3,'#a6602a',ink,1.7)
   oval(0,-53,4.6,1.5,'#57372f',null)
   path([[-7,-28],[-9,-16,-25,-10,-18,1],[-10,7,10,7,18,1],[25,-10,9,-16,7,-28]],'#ae5926',ink,2.3)
   for(let i=-3;i<=3;i++){
     const v=i/3
     path([[v*5,-25],[v*11,-14,v*21,-9,v*15,1]],null,'#ffdc86',2)
   }
   box(-9,-30,18,7,2,'#c72927',ink,1.6);line(-7,-27,7,-27,'#fe9560',1.2)
   arc(0,-1,23,.25,2.85,white,2)
   for(let j=0;j<7;j++){
     const a=t*13+j*2.4,d=20+j%3*4
     dot(d*cos(a),d*sin(a)*.42,1+j%3,'#85fce8',white,1)
   }
   c.restore()
 }
 // 借茶筅搅出的回流把茶沫推到两边；先只露细薄两道水痕，再卷成有厚度的浪头。
 function whisk(e,t){
   const {points,k,q,hot:on,id}=e,side=id?1:-1
   const cells=points.length-1,top=points[0].y,height=29*cells
   const xAt=v=>{
     const f=clamp(v/height)*cells,i=Math.min(cells-1,Math.floor(f))
     return points[i].x+(points[i+1].x-points[i].x)*(f-i)
   }
   const sweep=clamp(k*1.26)
   if(q<1){
     c.save();c.globalAlpha*=clamp(k*7)
     c.beginPath()
     for(const [i,o] of points.entries())if(i)c.lineTo(o.x,o.y);else c.moveTo(o.x,o.y)
     // 中间保留和判定相同的水路。热浪只沿白沫外侧走，最亮的线落在实际边界上。
     if(on){
       paint(null,'#ff492a7b',38)
       paint(null,'#ff733355',32)
     }else{
       paint(null,'#ff485236',38)
       paint(null,'#ff46511e',29)
       for(const d of [-1,1]){
         c.beginPath()
         points.forEach((p,i)=>{
           if(i)c.lineTo(p.x+d*19,p.y)
           else c.moveTo(p.x+d*19,p.y)
         })
         paint(null,'#381e30',3.2);paint(null,warning,1.65)
       }
       arc(points[0].x,top,19,PI,tau,warning,1.8)
       arc(points[cells].x,top+height,19,0,PI,warning,1.8)
     }
     c.restore()
   }
   // 沫线按水流连续采样，上下两层错向运动。大泡在浪脊里翻出，小泡从外沿脱开。
   const limit=height*sweep,span=t*60+id*39
   if(limit>.01&&q<1){
     const w=on?1:.36+.23*k
     const wave=v=>sin((v+span)*.078)+.56*sin((v-span)*.159)
     // 茶沫成团涌起，团与团之间留出能看到地面的间隙。只有水底的警戒色贯通两端。
     c.save();c.globalAlpha*=clamp(k*5)
     if(on){
       for(const d of [-1,1]){
         c.beginPath()
         for(let j=0;j<=cells;j++){
           const x=points[j].x+d*18,y=points[j].y
           if(!j)c.moveTo(x,y)
           else c.quadraticCurveTo(x+d*(3+2*sin(8*t+j)),y-11,x,y)
         }
         paint(null,'#ff7957',1.9)
       }
       arc(points[0].x,top,18,PI,tau,warning,1.8)
       arc(points[cells].x,top+height,18,0,PI,warning,1.8)
     }
     const center=v=>xAt(v)+side*(.5+5.7*wave(v))
     const clusters=Math.ceil((height+57)/30)
     for(let j=0;j<clusters;j++){
       const phase=(j+.15*sin(j*7.45+id)+id*.22)/clusters
       const v=((height+57)*phase+span*.91)%(height+57)-27
       const pop=clamp((limit-v+11)/23)*clamp((v+12)/21)
       if(pop<.03)continue
       const radius=(7+2.3*sin(j*4.34+id)+1.5*cos(t*10+j*7))*pop*w
       const x=center(v),y=top+v
       c.save();c.translate(x,y);c.scale(side,1)
       const d=sin(8*t+j*2.8)
       // 不同深度的茶汤和白沫错开流动，漩涡会在水里拉出一条断开的细尾。
       const width=radius*1.45
       path([[0,2],[-width-6,-3,-width-1,-15,-6*d,-29],[-4,-13,width+9,-6,1,13],
         [-4,16,-2,19,-3,21]],on?'#eb742eae':'#ffb84b55',null)
       path([[2,0],[-7,-7,1,-12,d*6,-23],[-7,-14,-8,-6,2,0]],on?'#ffbd59':'#f5dcc194',null)
       for(let i=0;i<5;i++){
         const a=j*3+i*2.4+t*(.83+.6*cos(i))
         const h=radius*(i===0?1:.49+.20*sin(4*i+j))
         const u=i===0?0:cos(a)*radius*.89,vv=sin(a)*radius*1.22
         dot(u,vv,h+1.4,on?'#f49e46':'#d7914db8')
         dot(u,vv-.8,h,i%2?white:'#ffe7aa')
         if(h>3.4){
           dot(u+.34*h,vv+1,h*.61,i%2?'#ffd385':'#ef9847')
           oval(u-.26*h,vv-.49*h,h*.41,h*.22,white,null,1,-.52)
         }
       }
       if(j%3===0){
         c.rotate(d*.65+j);c.translate(5,-4)
         path([[-4,5],[-4,-2,1,-5,6,-6],[7,0,2,5,-4,5]],'#8dad52','#334930',1.15)
         line(-4,5,3,-3,'#e7dd86',1)
       }
       c.restore()
     }
     c.restore()
   }
   for(let j=0;j<13;j++){
     const v=(j*.618+id*.37)%1*height
     if(v>limit)continue
     const u=q<1?(t*1.34+j*.51)%1:1-e.fade
     const x=xAt(v)+side*((q===1?7:12)+u*(6+9*sin(j*5))),y=top+v-u*17
     const r=(q===1?6:4.8)*(1-.8*u)
     dot(x,y,r,on?'#fd9c5a88':'#fdc87c66',cream,1.2)
     if(r>1.75)dot(x-r*.25,y-r*.4,r*.35,white)
   }
   if(id===1&&k<.84){
     const v=sweep*height,x=xAt(v)-39+8*sin(k*42),y=top+v
     c.save();c.globalAlpha*=clamp((.84-k)*8)
     oval(x,y,29,10,'#5cffff23','#a0f6e6',1.2)
     whiskTool(x,y,t)
     c.restore()
   }
 }
 const draw={kiln,blend,skip,whisk}
 function danger(b,e,t){draw[e.kind](e,t,b)}
 danger.airborne=airborne
 return danger
}
module.exports={menu,spans,release,sounds,field,touches,create,lidAway}
