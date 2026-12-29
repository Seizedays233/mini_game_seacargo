'use strict'
// 茶席失控。茶汤沿斜面流，茶渍记录这次走位，冰块可以主动给盖婶的沸壶降温。
const {hypot,sin,cos,PI}=Math,tau=2*PI
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const menu=[['tip','掀翻茶海',3.36],['ink','步步留香',3.84],['ice','冰镇续杯',3.48],['gaiwan','扣盏留客',4.98]]
const release={tip:1.24,ink:.91,ice:2.25,gaiwan:1.1}
const sounds={tip:['teaTray','teaSurge'],ink:['teaBrush','teaScald'],ice:['teaKettle','teaBoil'],gaiwan:['teaDrop','teaCloche']}
// 只活到本张牌结束；复活会将整张牌放回，不把脚印、浮冰写进存档。
const details=new WeakMap()
function distance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 const k=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1))
 return hypot(p.x-a.x-k*dx,p.y-a.y-k*dy)
}
function iceSpots(b,a){
 // 先试足够远的冰块，墙角受挤时再缩短。检查整段游路，不能让首领堵在冰块前面。
 const clearance=Math.min(70,hypot(a.x-b.x,a.y-b.y))-.001
 const cost=p=>hypot(p.x-b.cx,p.y-b.cy)+Math.max(0,90-hypot(p.x-b.x,p.y-b.y))*3
 for(const radius of [80,64,48]){
   const candidates=[]
   for(let i=0;i<16;i++){
     const angle=i*PI/8
     // 靠墙时冰心稍向内收，沿墙游到冰块边缘即可，不强求从中心穿过。
     const dx=cos(angle),dy=sin(angle)
     const pos={x:clamp(a.x+radius*dx,b.cx-159,b.cx+159),y:clamp(a.y+radius*dy,b.cy-179,b.cy+179)}
     const end={x:clamp(a.x+(radius-16)*dx,b.cx-167,b.cx+167),y:clamp(a.y+(radius-16)*dy,b.cy-187,b.cy+187)}
     if(hypot(pos.x-a.x,pos.y-a.y)<radius-8||hypot(pos.x-end.x,pos.y-end.y)>23||
        distance(b,a,end)<clearance||hypot(pos.x-b.x,pos.y-b.y)<60)continue
     candidates.push(pos)
   }
   if(!candidates.length)continue
   candidates.sort((l,r)=>cost(l)-cost(r))
   const first=candidates[0],second=candidates.find(p=>hypot(p.x-first.x,p.y-first.y)>86)
   return second?[first,second]:[first]
 }
 // 开招瞬间若刚好被挤进首领碰撞体，沿远离首领的方向留一块冰。
 const dir=Math.atan2(a.y-b.y,a.x-b.x)
 return [{x:clamp(a.x+80*cos(dir),b.cx-159,b.cx+159),y:clamp(a.y+80*sin(dir),b.cy-179,b.cy+179)}]
}
function state(b){
 const a=b.cast
 if(!details.has(a)){
   const start={x:a.x,y:a.y,at:0}
   if(a.move==='ice')details.set(a,{spots:iceSpots(b,a),player:start})
   else details.set(a,{trail:[start],blooms:[start],next:.055})
 }
 return details.get(a)
}
const spans={ink:[2.82,3.33,3.84]}
const inkGap=.51
function advance(b,p,sound){
 const a=b.cast
 if(a.move==='ink'){
   const d=state(b),count=b.phase+2,recordUntil=(count-1)*inkGap
   const lock=d.blooms.length<count&&a.age>=inkGap*d.blooms.length
   if(lock||(a.age>=d.next&&a.age<recordUntil)){
     const prev=d.trail[d.trail.length-1]
     const point={x:clamp(p.x,b.cx-167,b.cx+167),y:clamp(p.y,b.cy-187,b.cy+187),at:a.age}
     if(hypot(prev.x-point.x,prev.y-point.y)>3)d.trail.push(point)
     if(lock)d.blooms.push(point)
     d.next=a.age+.055
   }
 }else if(a.move==='ice'){
   const d=state(b)
   d.player=p
   if(a.age<release.ice&&d.cooled==null){
     const cube=d.spots.find(pt=>hypot(pt.x-p.x,pt.y-p.y)<26)
     if(cube){d.cooled=a.age;d.cube=cube;sound('teaChill')}
   }
 }
}
const cooledAt=b=>b.cast?.move==='ice'?details.get(b.cast)?.cooled:undefined
const cooled=b=>cooledAt(b)!=null
function field(b,emit){
 const a=b.cast,{cx,cy}=b,t=a.age
 if(a.move==='gaiwan'){
   emit({kind:a.move,x:a.x,y:a.y,r:38,id:0},release.gaiwan,.09,release.gaiwan,.23)
 }else if(a.move==='tip'){
   // 液面位置用同一法向量投影计算。最低角先淹没，高侧一直能走。
   const dx=.8*a.side,dy=a.y>cy?.6:-.6
   const summit=dx*(a.x-cx)+dy*(a.y-cy)-35
   const q=clamp((t-release.tip)/1.85)
   const fill=Math.min(ease(q/.46),ease((1-q)/.34))
   const level=264-(264-summit)*fill
   emit({kind:'tip',x:cx,y:cy,r:0,dx,dy,summit,level,id:0},release.tip,1.85,release.tip,.17)
 }else if(a.move==='ink'){
   const {trail,blooms}=state(b)
   // 每一印独立倒数，后一朵还在预警时，前一朵可能已炸开。离开墨迹也要防新落点。
   for(let i=0;i<blooms.length;i++){
     const spot=blooms[i]
     emit({kind:'ink',x:spot.x,y:spot.y,id:i,r:26+2*b.phase+i*4,trail,writing:i===blooms.length-1},
       spot.at+release.ink,i===b.phase+1 ? .55 : .88,release.ink,.20)
   }
 }else if(a.move==='ice'){
   const ice=state(b)
   // 捡冰后立刻停止判伤，已消火的只播碎冰动画。
   emit({kind:'ice',x:cx,y:cy,r:0,id:0,ice},release.ice,.18,release.ice,.74)
 }
}
function touches(e,p,r){
 if(e.kind==='tip')return (p.x-e.x)*e.dx+(p.y-e.y)*e.dy+r>e.level
 if(e.kind==='ice')return e.ice.cooled==null
 return hypot(p.x-e.x,p.y-e.y)<r+e.r
}
function create(c,p){
 const {path,grad,oval,line,dot,arc,white,spark,leaf,glow}=p
 const ink='#041e36',danger='#ff7052',copper='#ffc162',frost='#9efefb'
 // 弯出水面的茶珠，先在水膜上拉长，脱离后收圆。
 function splash(x,y,a,r,k){
   if(r<.45)return
   c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
   path([[-1,0],[-1,-.7,0,-1.9,0,-2.9],[.1,-1.6,1,-.9,1,0],[1,1.41,-1,1.33,-1,0]],k,null)
   oval(-.36,-.23,.22,.45,white,null,1,.25)
   c.restore()
 }
 // 近沿压低，远沿露出阴面，茶汤在翻盘前先滑向近沿。局部 -X 指向低处。
 function tray(k,q,t,reach){
   const tilt=.19*ease(k/.5)+.81*ease((k-.59+q)/.52)
   const fold=1-.7*tilt,lip=-32*fold,back=32*fold,depth=8+22*tilt
   const x=back+depth
   oval(7,6,39+4*tilt,78,'#091d3366',null)
   path([[lip,-71],[x-11,-64],[x,-63,x+1,-52],[x,50],[x,65,x-12,65],[lip,71]],'#652f38',ink,3)
   path([[back,-62],[x-5,-58],[x-5,26],[x-9,43,back,58]],'#ae3c30',null)
   c.save();c.translate(back,0);c.scale(depth/28,1)
   path([[2,-32],[4,-20,24,-28,22,-14],[21,-4,6,-6,9,2],[12,9,18,1,15,-1]],null,'#e37b48',2.4)
   path([[26,15],[11,13,1,23,18,31],[11,26,19,21,26,20]],'#792936',null)
   c.restore()
   for(const d of [-1,1]){
     c.save();c.scale(1,d)
     path([[back-6,39],[x,36],[x,52],[back-8,56]],'#c77936',ink,2)
     line(x-14,42,x-5,41,copper,2);dot(x-5,47,2,copper,ink,1)
     c.restore()
   }
   c.save();c.scale(fold,1)
   for(const d of [-1,1]){
     c.save();c.scale(1,d)
     const h=[[-15,68],[-17,85,2,81,11,79],[18,78,17,72,16,64]]
     path(h,null,ink,9);path(h,null,'#cf8542',5)
     path([[-14,74],[-14,81,-6,79,-1,79]],null,white,1.6)
     c.restore()
   }
   path([[-35,-63],[-35,-76,-19,-74],[23,-69],[35,-68,35,-52],[35,53],[36,68,21,69],[-21,74],[-35,75,-35,63]],'#bb4637',ink,3.2)
   path([[-31,-53],[-31,-66,-21,-66],[24,-62],[29,-60,29,-51],[29,52],[29,62,18,62],[-19,66],[-30,67,-30,59]],'#4a2732','#e49545',2.1)
   c.clip()
   const end=20-33*tilt+4*sin(t*10)
   path([[-36,-63],[end,-60],[end+9,-37,end-11,-11,end+1,9],[end+8,27,end+3,53,end-4,61],[-36,66]],'#cc582a','#ffa844',2)
   path([[-31,-51],[-7,-29,-30,17,-15,51],[-34,64]],'#ff9e36',null)
   path([[-24,-55],[-29,-31,-21,9,-25,29]],null,'#ffdf94',3.3)
   path([[-22,-13],[-11,-3,-9,-15,-5,-19],[-10,-13,-13,-10,-22,-13]],'#ef8a43',null)
   path([[-19,22],[-15,16,-3,11,-9,7],[-9,13,-20,11,-19,22]],'#ec843d',null)
   leaf(-6-16*tilt,-32+13*sin(3*t),1.33+.3*sin(t*7),1.4)
   leaf(-11-14*tilt,31+8*sin(4*t),1.81,1)
   c.restore()
   for(const d of [-1,1]){
     c.save();c.scale(1,d)
     path([[lip-4,48],[lip+3,48],[lip+7,67],[lip+21,67],[lip+21,74],[lip+3,75],[lip-4,74,lip-4,65]],'#d68c3c',ink,1.6)
     dot(lip+2,64,2,white);c.restore()
   }
   const rise=ease((k-.63)/.35)*(1-ease((q-.21)/.17))
   if(!rise)return
   c.save();c.translate(lip,0)
   const w=8+rise*clamp(reach+lip,0,72)
   c.scale(rise,rise)
   path([[4,-32],[-3,-24,-7,-45,-w-9,-47],[-w-5,-29,-w-17,-10,-w-3,12],[-w,19,-w-9,41,-w-2,46],[-1,33,-7,43,6,38],[0,21,9,-8,4,-32]],'#ed742e','#fbb65c',2)
   path([[2,34],[-7,18,-w*.5,33,-w,22],[-w,-12],[-w*.5,-4,-9,-17,2,-13]],'#ab3928',null)
   for(const v of [-31,-12,14,30]){
     const s=sin(v+t*9)
     path([[3,v],[-6,v-6,-w*.3,v+5*s,-w,v*1.27]],null,v<0?'#fff7c2':'#ffc474',2.1)
   }
   c.restore()
 }
 // 浪锋只在判定线左右几像素起伏，后方的深色回流和表面碎沫移动速度不同。
 function tide(e,t){
   const {q,level}=e
   c.save();c.translate(level,0)
   const wave=y=>2.9*sin(y*.057+7*t)+1.6*sin(y*.119-t*9)
   const g=c.createLinearGradient(0,0,145,0)
   g.addColorStop(0,'#ffb14a');g.addColorStop(.19,'#eb642e');g.addColorStop(.53,'#ab3b2cde');g.addColorStop(1,'#632334ab')
   const edge=[],foam=[]
   for(let j=0;j<=56;j++){
     const y=j*10-280,x=wave(y)
     edge.push([x,y]);foam.unshift([x+9+6*sin(j*.7+5*t)+2*sin(j*1.46-t*5),y])
   }
   path([...edge,[305,280],[305,-280]],g,ink,5)
   path([...edge,...foam],'#ffedbc',null)
   path(edge,null,'#fffbe1',2.3)
   for(let j=0;j<24;j++){
     const y=j*23-267+8*cos(j*3+t*5),u=(j*.618+q*1.14)%1
     const x=36+u*211
     const h=10+8*sin(j*4),w=20+25*(1+cos(j*8))
     path([[x,y],[x+7,y+h,x+w*.48,y+h,x+w,y-3],[x+w*.41,y+h*.62,x+14,y+h*.27,x,y]],j%3?'#ffb74d77':'#6d273889',null)
     if(j%5===1)leaf(x-13,y,.62+j+t*2,1.4)
   }
   for(let j=0;j<20;j++){
     const y=-266+j*28+6*sin(j*7+t*3)+8*cos(j*4.59),x=wave(y)
     const u=(t*1.49+j*.687)%1,v=sin(PI*u)
     const h=14+9*cos(j*1.25),w=13+13*sin(t*4+j)+j%3*8
     c.save();c.translate(x,y);c.scale(1,j%3===2?-1:1)
     if(j%5===1||j%7===3){
       path([[1,-h],[2,-3,w,-14,12,7],[7,11,10,h,1,h],[5,h*.4,-3,-1,1,-h]],'#ffebac',null)
       oval(14,0,3,5,white,null,1,.69)
     }else if(j%4===0){
       path([[1,-h],[15,-9,14,-6,w+11,-24],[w+15,-12,19,6,12,4],[8,4,6,11,1,h]],'#ffe6a7',null)
       path([[2,-8],[7,0,16,1,31,-10],[13,10,11,-3,2,11]],white,null)
       splash(w+13,-26,2.2,5*v,white)
     }else{
       path([[1,-h],[10,-h,5,4,w,-h*.84],[w+13,-h,w+14,6,w,4],[w+6,-1,w,-6,w*.49,1],[7,9,11,h,2,h],[6,0,0,-3,1,-h]],'#ffde96',null)
       path([[3,-h],[5,0,10,1,w*.87,-h*.7],[w*.5,-h*.5,9,18,3,4]],white,null)
     }
     if(j%3!==2)splash(3-v*h,-h*u,1.55-.92*u,4*v,white)
     if(j%4)dot(13+17*u,8-11*u,2*v+1,white)
     if(j%3===1)leaf(32+17*sin(j+t*5),14+5*cos(j+t*3),j-2*t,1.8)
     c.restore()
   }
   c.restore()
 }
 function tip(e,t){
   const {x,y,dx,dy,hot,k,q,summit,level}=e
   c.translate(x,y);c.rotate(Math.atan2(dy,dx))
   if(!hot&&k>=1)return
   if(k<1||level>summit+2){
     c.save();c.translate(summit,0)
     c.fillStyle='#ff3f4e38';c.fillRect(0,-276,284-summit,552)
     const edge=[]
     for(let j=-18;j<=18;j++)edge.push([1.4*sin(t*6+j*1.2),j*16])
     path(edge,null,'#43112f',4);path(edge,null,danger,2)
     for(let j=-9;j<=9;j++){
       const y=31*j,v=(j*.681+t*1.2+10)%1,u=2+131*(1-v)**2
       line(1,y-3,5,y+4,copper,2)
       c.save();c.globalAlpha*=sin(v*PI)
       path([[u+5,y-14],[u-4,y-8,u,y+7,u+5,y+14]],null,'#ffde98',2)
       if(j%3===0)leaf(u+14,y-6,j-t*2.6,1.45)
       c.restore()
     }
     c.restore()
   }
   if(hot)tide(e,t)
   if(q<.47){
     const anchor=clamp(summit+34,145,220)
     const offset=.197*anchor*Math.sign(dx*dy),size=Math.min(1,(261-anchor)/113)
     c.save();c.translate(anchor+16*(1-ease(k/.39))-q*27,offset);c.scale(size,size)
     c.globalAlpha*=ease(k/.15)*(1-ease((q-.24)/.23))
     tray(k,q,t,(anchor-q*27-Math.max(level,summit))/size)
     c.restore()
   }
 }
 // 花苞从茶渍中浮起，花瓣先蜷再翻。边上只留一圈实际危险范围。
 function petal(size,tone,light){
   c.save();c.scale(size,size)
   path([[0,4],[-6,0,-15,-13,-8,-19],[-5,-22,-1,-21,1,-18],[6,-24,12,-18,11,-12],[10,-6,4,2,0,4]],tone,'#642036',1.6)
   path([[-7,-9],[-10,-17,-6,-22,1,-17],[-4,-19,-6,-15,-7,-9]],light,null)
   path([[0,1],[-3,-3,-4,-11,-2,-13],[-2,-4,3,-2,0,1]],'#9c233388',null)
   c.restore()
 }
 function blossom(k,q,t,r,id){
   const open=ease((k-.6)/.54),rebound=sin(PI*clamp(q*4)),size=(.24+.36*k+.32*open+.32*rebound)*r/34
   c.save();c.rotate(id*1.9+.19*sin(t*4+id))
   c.scale(size,size)
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     path([[1,4],[14,0,17,9,25,5],[19,17,8,19,1,4]],'#248474',ink,2.2)
     path([[5,7],[10,10,15,10,19,9]],null,'#a4e589',1.6)
     c.restore()
   }
   if(k<1){
     c.save();c.globalAlpha*=1-ease((k-.81)/.19)
     path([[-1,10],[-15,9,-18,-12,-4,-19],[0,-23,9,-15,11,-8],[19,7,4,12,-1,10]],'#d6294a',ink,2.8)
     path([[-10,-9],[-8,-16,-3,-19,4,-13],[-2,-13,-4,-5,-10,-9]],'#ffa390',null)
     path([[-11,1],[1,4,0,-14,9,-13],[18,0,6,12,-5,9]],'#f44948','#7b2437',1.8)
     c.restore()
   }
   if(open>.02){
     for(let i=0;i<5;i++){
       c.save();c.rotate(i*tau/5+.11*sin(i*11+q*2))
       c.translate(0,-8*open)
       petal((.87+.12*cos(i*4.8))*open,i%2?'#e83448':'#fc5849','#ffaf85')
       c.restore()
     }
     dot(0,0,6*open,'#932139')
     for(let i=0;i<6;i++){
       const a=i*tau/6+t*.54,d=(7+2*cos(i*4))*open
       line(0,0,d*cos(a),d*sin(a),copper,1.2)
       dot(d*cos(a),d*sin(a),1.8*open,white)
     }
     dot(0,0,3*open,copper)
   }
   c.restore()
 }
 function stain(b,e,t){
   const {x,y,r,k,q,hot,writing,trail,id}=e
   const age=b.cast.age
   if(writing){
     for(const point of trail){
       const v=(age-point.at)/.4
       if(v>=1)continue
       oval(point.x,point.y,4+6*v,3,'#cc354535',null,1,sin(t+point.y))
     }
   }
   c.translate(x,y)
   const flash=hot?1-clamp(q*4):0
   // 薄墨晕染层只占印内，边缘有收束的倒计时线。后续印记保持透明以便看见前一朵。
   const pool=[]
   for(let i=0;i<=44;i++){
     const a=i*tau/44,d=r*(.39+.49*k+.06*cos(3*a+t*3+id)+.04*sin(8*a-t*5))
     pool.push([d*cos(a),d*sin(a)])
   }
   path(pool,hot?'#ad1c44bb':'#971e384b',null)
   if(hot||k<1){
     dot(0,0,r,hot?'#fb415543':'#ff415021','#551931',3.5)
     dot(0,0,r,null,hot?'#ff9954':danger,2)
   }
   if(k<1){
     const radius=r*(1-.91*k)
     dot(0,0,radius,null,'#ffda8aca',1.75)
     for(let i=0;i<4;i++){
       const a=PI*.5*i+id+.3
       line((r-3)*cos(a),(r-3)*sin(a),r*cos(a),r*sin(a),copper,2.2)
     }
   }
   if(flash)glow(0,0,r*1.52,'#ff7732',flash)
   if(hot){
     const v=1-(1-clamp(q*3.9))**3
     if(v>0)dot(0,0,r*v,null,'#ffecae',4*(1-v)+.25)
     for(let i=0;i<8;i++){
       const a=i*2.4+id+q*.21,u=clamp(q*(1.1+.3*sin(i*7))),d=(r+7+7*cos(i*4))*(1-(1-u)**4)
       c.save();c.translate(d*cos(a),d*sin(a)-8*u);c.rotate(a+u*4)
       if(u<1){
         petal((1-u)*.52,'#fb5d51','#ffbc89')
         dot(2,9,2*(1-u),white)
       }
       c.restore()
     }
   }
   blossom(k,q,t,r,id)
   if(flash)spark(0,0,flash*r*.75)
 }
 // 冰块有独立的裂面、气泡和水线，外围一圈冷光随沸腾时间耗尽。
 function iceCube(spot,t,k,index){
   const beat=sin(5*t+index*3)
   c.save();c.translate(spot.x,spot.y)
   glow(0,0,44,'#45e9ea',.48+.1*beat)
   dot(0,0,26,'#062a4159',ink,1.7)
   arc(0,0,26,-PI*.5,-PI*.5+tau*(1-k),k>.76?'#ffad65':frost,2.6)
   oval(0,14,18,5,'#07274788','#75dadc',1.3)
   c.translate(0,2*beat-2);c.rotate(.1*beat)
   if(index){c.rotate(.36);c.scale(-.87,1.05)}
   const block=[[-20,-6],[-12,-16],[4,-19],[15,-14],[20,1],[13,15],[-4,20],[-17,14]]
   path(block,grad(-13,17,'#c4fff9','#47cef3','#1165b6'),ink,2.8)
   path([[-19,-6],[-11,-15],[4,-18],[14,-14],[2,-7],[-6,-4]],'#aff8fd',white,1.6)
   path([[-18,-5],[-5,-3],[-7,12],[-17,11]],'#71e5fa',null)
   path([[3,-6],[14,-13],[19,1],[12,14],[-4,18],[1,9]],'#2363aa',null)
   path([[-2,3],[14,-11],[17,-5],[-2,13]],'#65cafa',null)
   path([[-5,-4],[0,6],[2,12],[6,16]],null,frost,1.5)
   path([[-16,13],[-5,16],[7,13],[-3,18]],'#4ce3ef',null)
   path([[-16,-6],[-10,-14],[1,-15],[-8,-12],[-13,-6]],white,null)
   line(-16,-3,-15,4,white,2.2)
   if(index){
     dot(-8,4,2.5,'#3296cb',white,1.1);dot(-11,8,1,white)
   }else{
     path([[-9,-11],[-5,-9],[-10,-4],[-7,1],[-9,9]],null,white,1.3)
     path([[-10,-4],[-18,-5]],null,white,1.1)
   }
   if(index)dot(10,6,1.5,frost)
   spark(-12,-14,4+beat*2,white)
   c.restore()
 }
 function shard(a,d,size){
   c.save();c.rotate(a);c.translate(d,0);c.scale(size,size)
   path([[-6,-3],[3,-5],[8,1],[-2,5],[-6,2]],'#5adffa',ink,1.5)
   path([[-5,-2],[3,-4],[7,1],[1,0]],white,null)
   path([[-2,4],[0,0],[7,1]],'#2361ad',null)
   c.restore()
 }
 function chill(b,h){
   const u=clamp((b.cast.age-h.cooled)/.74)
   if(u>=1)return
   const {x,y}=h.cube,dx=b.x-x,dy=b.y-y-44
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx))
   const len=hypot(dx,dy),lead=ease(u/.56)*len,tail=ease((u-.21)/.64)*len
   if(lead>tail){
     const mid=(lead+tail)/2,w=13*sin(u*PI)
     path([[tail,0],[mid,-2*w,lead,0],[mid,2*w,tail,0]],'#219acece',frost,1.6)
     path([[tail,0],[mid,-w,lead,0],[mid,.8*w,tail,0]],white,null)
     for(let i=0;i<6;i++)dot(tail+(lead-tail)*i/6,w*sin(i*8+u*20),1+i%3,frost)
   }
   for(let i=0;i<7;i++){
     const v=clamp(u*1.8)
     if(v<1)shard(i*2.4+.42*u,11+(1-(1-v)**3)*(29+11*sin(i*4)),1-v)
   }
   if(u>.46){
     c.translate(len,0)
     const v=(u-.46)/.54
     glow(0,0,92,frost,1-v)
     for(let i=0;i<11;i++)shard(i*2.4+.62*v,27+(1-(1-v)**3)*(40+21*sin(i*4)),1-v)
   }
   c.restore()
 }
 function ice(b,e,t){
   const {ice:h,k,hot}=e,{x,y}=h.player
   if(h.cooled!=null)return chill(b,h)
   const v=clamp((b.cast.age-release.ice)/.52)
   const flash=hot?1-e.q:0
   c.save();c.translate(b.cx,b.cy)
   // 水温由外向内推，泡沫先在深处成形，再浮起破裂。中央保持透明。
   const front=184*(1-k)
   const g=c.createRadialGradient(0,0,front,0,0,front+182)
   g.addColorStop(0,hot?'#ff66385b':'#ff572408')
   g.addColorStop(.42,'#f54a3538');g.addColorStop(1,'#ba2b36bf')
   c.fillStyle=g;c.fillRect(-180,-200,360,400)
   for(let j=0;j<68;j++){
     const u=(t*(.83+.29*sin(5*j))+j*.619)%1
     const px=((j*131+j*j*29)%357)-178+5*sin(t*3+j),py=((j*73+j*j*89)%399)-176-57*u
     const heat=clamp((hypot(px,py)-front+10)/65)
     const r=(2+4*(1+sin(j*11)))*(1+flash)*heat*ease(u*2)
     if(r<.6)continue
     const a=clamp((u-.74)/.26)
     if(a){
       oval(px,py,r*(1+.54*a),r*(1-.81*a),null,'#ffa470b3',1.6*(1-a))
       if(r>6)dot(px+r*.3,py-r-a*7,2*(1-a),white)
     }else{
       dot(px,py,r,'#ff634829',j%4?'#ff9970c2':'#ffe497',1.25)
       if(r>3)oval(px-r*.26,py-r*.46,r*.36,r*.17,white,null,1,-.66)
     }
   }
   c.restore()
   if(k<1){
     for(const [i,spot] of h.spots.entries()){
       const dx=spot.x-x,dy=spot.y-y,r=hypot(dx,dy)
       if(r>52){
         c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx))
         for(let j=0;j<3;j++){
           const u=(j/3+t*1.23)%1
           oval(20+(r-47)*u,-5*sin(u*PI),2+2*u,1.6,frost,null)
         }
         c.restore()
       }
       iceCube(spot,t,k,i)
     }
   }else if(v<1){
     c.translate(x,y);c.globalAlpha*=1-v
     glow(0,0,107,'#fc6b42',.9)
     const wave=1-(1-v)**3
     for(let j=0;j<12;j++){
       const a=j*2.4,d=(28+24*(1+sin(j*5)))*wave
       splash(d*cos(a),d*sin(a)-14*v,a-PI*.5,3+4*sin(j*7)**2,j%2?copper:danger)
     }
     dot(0,0,15+46*wave,null,'#ffd581',4*(1-v))
     spark(0,0,36*(1-v),white)
   }
 }
 return function draw(b,e,t){
   if(e.kind==='tip')tip(e,t)
   else if(e.kind==='ink')stain(b,e,t)
   else if(e.kind==='ice')ice(b,e,t)
 }
}
module.exports={menu,spans,release,sounds,field,touches,create,advance,cooled,cooledAt}
