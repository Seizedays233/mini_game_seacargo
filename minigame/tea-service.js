'use strict'
// 盖婶的茶宠、钥匙、冰糖和瓷盏。落点与扫过的金属轮廓同时用于实战和预览。
const {PI,cos,sin,abs,hypot}=Math
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const ease=v=>{v=clamp(v);return v*v*(3-2*v)}
const menu=[['toad','茶宠金蟾',3.15],['latch','房东查房',3.3],['sugar','冰糖消融',3.12],['waiter','虾客跑堂',3.28]]
const release={toad:.94,latch:1.14,sugar:1.3,waiter:1.27}
const sounds={toad:['teaCup','teaPour'],latch:['teaBud','teaLeaf'],sugar:['teaSugar','teaMelt'],waiter:['teaStack','teaShard']}
// 每转一次阶段再追跳一次。落地后短蹲，下一跳才重新锁定邮差。
const spans={toad:[2.38,3.15,3.72]}
const hops=new WeakMap(),hopGap=[.98,.90,.78],crouch=.11
function spots(a){
 if(!hops.has(a))hops.set(a,[{x:a.x,y:a.y}])
 return hops.get(a)
}
// 只在蹬地那一刻重新瞄准。邮差看见印记后游开，空中的金蟾不会跟着拐弯。
function advance(b,p){
 const a=b.cast
 if(a.move!=='toad')return
 const targets=spots(a)
 while(targets.length<=b.phase&&a.age>=release.toad+hopGap[b.phase-1]*(targets.length-1)+crouch){
   targets.push({x:clamp(p.x,b.cx-167,b.cx+167),y:clamp(p.y,b.cy-187,b.cy+187)})
 }
}
const locks=new WeakMap(),reach=132,turn=2.34
// 先挑一个能从当前站位直游进去的锁心。靠墙或贴着盖婶时优先选择空旷的一侧。
function lock(b){
 const a=b.cast
 if(locks.has(a))return locks.get(a)
 let best
 const clearance=Math.min(b.r+13,hypot(a.x-b.x,a.y-b.y))-.001
 // 角落只够侧身通过时，缩短到锁心的距离。整个线段必须绕开首领。
 for(const length of [78,62,48]){
   for(let i=0;i<32;i++){
     const axis=i*PI/16,u=cos(axis),v=sin(axis),x=a.x-u*length,y=a.y-v*length
     const margin=Math.min(180-abs(x-b.cx),200-abs(y-b.cy))
     if(margin<13-.001)continue
     const d=clamp((b.x-x)*u+(b.y-y)*v,0,length)
     if(hypot(x+u*d-b.x,y+v*d-b.y)<clearance)continue
     const score=Math.min(0,margin-36)*10+margin+.1*hypot(b.x-x,b.y-y)
     if(!best||score>best.score)best={x,y,axis,score}
   }
   if(best&&best.score>=36)break
 }
 // 复活或受击挤在墙边时仍给一个朝房间内侧的落点。
 if(!best){
   const axis=Math.atan2(a.y-b.cy,a.x-b.cx)
   best={x:a.x-cos(axis)*48,y:a.y-sin(axis)*48,axis}
 }
 locks.set(a,best)
 return best
}
const keyBody=[[35,-8],[43,-11],[49,-8],[reach-6,-8],[reach,-3],[reach,6],[126,9],[126,26],
 [114,26],[114,16],[105,16],[105,24],[94,24],[94,8],[50,8],[44,11],[35,8]]
const cupGap=.234,cupFlight=.61
const shard=[[-22,1],[-12,-7],[-7,-19],[5,-14],[14,-19],[16,-5],[25,4],[14,9],[8,19],[-4,13],[-18,17],[-14,6]]
function field(b,emit){
 const {x,y,age,side,move}=b.cast,start=release[move],ageHot=age-start
 switch(move){
 case 'toad':{
   const targets=spots(b.cast),gap=hopGap[b.phase-1]
   for(let i=0;i<targets.length;i++){
     const at=release.toad+i*gap,from=i?targets[i-1]:{x:b.x-35,y:b.y-37}
     emit({kind:move,...targets[i],r:28+b.phase*2+5*i,id:i,from,at,last:i===b.phase},at,.16,i?gap-crouch:start,.24)
   }
   break
 }
 case 'latch':{
   const {x:px,y:py,axis}=lock(b)
   const amount=clamp(ageHot/1.65)
   const angle=axis+side*turn*(.15*amount+.85*ease(amount)-.5)
   emit({kind:move,x:px,y:py,r:reach+2,angle,axis,side,body:keyBody,id:0},start,1.65,start,.33)
   break
 }
 case 'sugar':{
   // 四角先融，再向中心缩小。切口是真实的安全区，贴角比横穿糖心更快。
   const q=clamp(ageHot/1.54),melt=ease(q)
   const w=55-33*melt,h=w*(.73-.68*ease(q*2))
   const body=[[-h,-w],[h,-w],[w,-h],[w,h],[h,w],[-h,w],[-w,h],[-w,-h]]
   emit({kind:move,x:clamp(x,b.cx-153,b.cx+153),y:clamp(y,b.cy-174,b.cy+174),id:0,
     r:78,angle:side*.18,body,w,h,melt},start,1.54,start,.25)
   break
 }
 case 'waiter':{
   // 托盘越歪，越高的碗越晚落下，摔得也越远。每一片碎瓷滩有独立的冷却时刻。
   // 靠墙时整列向内挪，不能把几只落在边缘的杯子叠成一只。
   const mid=clamp(x,b.cx-90,b.cx+90),ax=mid-side*82,ay=clamp(y+6,b.cy-102,b.cy+165)
   for(let i=0;i<5;i++){
     const px=mid+side*(i-2)*36
     const py=clamp(y+[24,-11,0,-18,9][i],b.cy-185,b.cy+185)
     const land=start+i*cupGap
     emit({kind:move,x:px,y:py,angle:i*.6,r:26,id:i,body:shard,land,ax,ay,side},land,.66,land,.22)
   }
   break
 }
 }
}
// 钥匙柄、钥匙齿和糖块斜角都按实际轮廓碰撞。
function touches(e,p,r){
 const dx=p.x-e.x,dy=p.y-e.y,poly=e.body
 if(e.kind==='toad')return hypot(dx,dy)<r+e.r
 if(!poly||abs(dx)>e.r+r||abs(dy)>e.r+r)return false
 const u=cos(e.angle),v=sin(e.angle),x=u*dx+v*dy,y=(u*dy-v*dx)*(e.kind==='latch'?e.side:1)
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const ax=poly[j][0],ay=poly[j][1],bx=poly[i][0],by=poly[i][1],a=bx-ax,b=by-ay
   const xx=x-ax,yy=y-ay
   if((ay>y)!==(by>y)&&xx<a*yy/b)inside=!inside
   const t=clamp((xx*a+yy*b)/(a*a+b*b||1))
   if((xx-a*t)**2+(yy-b*t)**2<r*r)return true
 }
 return inside
}
function create(c,pens){
 const {path,grad,oval,dot,line,arc,box,brass,glow,white,ink,cream,target,bubble}=pens
 const gold='#ffba56',blue='#255285'
 function bead(x,y,r,a){
   c.save();c.translate(x,y);c.rotate(a);c.scale(r/4,r/4)
   path([[-7,0],[2,-7,6,-2,5,1],[4,5,0,5,-7,0]],gold,'#a73c19',1.1)
   oval(1,-1,2.5,1.25,white,null);c.restore()
 }
 // 蓝釉描金小盏。杯脚、碗腹、口沿分开画，水面独立于碗身。
 function cup(x,y,scale,tilt,fill){
   c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale)
   oval(0,8.5,6.3,2.3,blue,ink,1.7)
   line(-4.5,9,4.5,9,gold,1.1)
   path([[-15,-4],[-13,13,13,13,15,-4]],grad(-2,9,'#fbfdff','#d8f6ff','#6da1da','#0a3b87'),ink,2)
   path([[-13,-1],[-8,4,8,4,13,-1]],null,blue,1.4)
   path([[-9,4],[0,9,9,4]],null,blue,1)
   for(const d of [-1,1])dot(d*6,3.8,.95,blue)
   dot(0,4,1.2,blue)
   oval(-10,1,1.3,2.5,white,null,1,-.64)
   oval(0,-4.7,15,5,gold,ink,1.8)
   oval(0,-4.8,13,4,blue,cream,1.1)
   oval(0,-4.5,11.9,3,'#8fd4ff',null)
   if(fill>0){
     const w=8.6+fill*4,y=-2.7-fill*1.8
     oval(0,y,w,1+fill*2.4,grad(-6,-1,'#b73b19','#ff8e16','#ffd84b'),null)
     oval(-4,y-.8,3.3,.8,cream,null)
   }
   oval(-8,-8.1,3.2,.7,white,null,1,-.2)
   c.restore()
 }
 function coin(x,y,r,turn=0){
   c.save();c.translate(x,y);c.rotate(turn);c.scale(r/10,r/10)
   dot(0,1.4,10,'#bf4b17',ink,2)
   dot(0,0,10,brass(-9,11),ink,1.55)
   dot(0,0,7.2,'#e37814',cream,1.2)
   for(let i=0;i<4;i++){
     c.rotate(PI/2)
     line(-1.6,-5.7,1.6,-5.7,cream,1.05)
   }
   box(-3,-3,6,6,.5,'#622336','#fff275',1.4)
   arc(0,0,9,-2.6,-1.43,white,1.4)
   c.restore()
 }
 // 金蟾有一对压低的铜眉，鼓起的腮和一条拴钱的褪红绳。后腿向后蹬，前爪先着地。
 function pet(t,fly,land,dir){
   c.save();c.scale(dir,1);c.rotate(-.13*fly)
   const clay='#865034',dark='#4d3035',enamel='#236d67',light='#ffcf63'
   const brassBody=grad(-21,16,'#ffe490','#e59a3b','#a65729')
   const s=.19*land-.08*fly
   c.translate(0,4*land);c.scale(1+s,1-s)
   // 侧卧的后腿在蹬开时露出一截青绿釉。
   path([[-18,-3],[-33,-12,-37,6,-27,12],[-17,19,-9,12,-7,3]],clay,ink,2.4)
   c.save();c.translate(-20,8);c.rotate(-1.64*fly)
   path([[1,-4],[8,-3,14,9,9,13],[6,13],[5,17,1,16,0,13],[-7,14,-5,9,-2,9],[-8,6,-5,3,1,-4]],enamel,ink,2.2)
   path([[-2,6],[1,5,6,8,8,11]],null,'#88e2bd',1.55);c.restore()
   path([[-25,4],[-27,-8,-17,-19,4,-16],[29,-14,29,14,14,17],[-3,23,-23,19,-25,4]],brassBody,ink,2.7)
   path([[-24,3],[-17,16,1,9,18,10],[11,21,-20,22,-24,3]],enamel,null)
   path([[-26,2],[-29,-10,-19,-13,-13,-9],[-4,-3,-12,9,-20,10],[-25,11,-27,7,-26,2]],brassBody,ink,2)
   path([[-23,-3],[-20,-8,-12,-5,-16,1],[-17,4,-22,4,-20,0]],null,dark,1.8)
   path([[-25,-4],[-22,-9,-18,-9,-16,-8]],null,cream,1.6)
   for(const [x,y,r] of [[-16,-12,2.7],[-21,-9,1.9],[-11,-14,2.1]])dot(x,y,r,light,ink,1.35)
   const paw=(x,y,angle)=>{
     c.save();c.translate(x,y);c.rotate(angle)
     path([[-3,-5],[-5,1,-3,3,-4,6],[-9,10,-4,12,-2,10],[-1,14,3,13,3,10],[7,12,10,8,5,6],[3,4,6,2,5,-4]],clay,ink,2.1)
     path([[-1,-3],[-2,2,1,4,-2,7],[3,7,5,0,3,-3]],light,null)
     c.restore()
   }
   paw(14,8,-.4+fly*.8)
   path([[-11,7],[-10,14,4,19,16,14]],null,ink,5)
   path([[-11,7],[-10,14,4,19,16,14]],null,'#e14232',2.7)
   // 方口、略偏向前的眼窝，腮帮随落地压扁。
   path([[-11,-2],[-15,-16,-6,-26,6,-18],[12,-15],[18,-24,27,-19,26,-9],[33,-5,32,4,24,7],[8,15,-11,13,-11,-2]],brassBody,ink,2.6)
   path([[-9,1],[-3,9,17,9,28,3],[22,12,0,16,-9,1]],'#f9ce77',null)
   for(const [u,v,scale] of [[19,-11,.74],[0,-11,1]]){
     c.save();c.translate(u,v);c.scale(scale,scale)
     oval(0,0,8.2,8.3,dark,ink,2)
     oval(.4,0,6.6,6.6-4.7*land,'#7fe4b3',ink,1.6)
     oval(2,.8,5.2,2.25,ink,null,1,-.08);dot(-1,-1.6,1.48,white)
     path([[-10,0],[-12,-12,-4,-16,4,-11],[10,-8,10,-4,9,-3],[3,-6,-3,-1,-10,0]],light,ink,1.9)
     path([[-8,-6],[-6,-10,-2,-11,1,-10]],null,white,1.5)
     c.restore()
   }
   path([[-7,0],[2,6,21,6,29,1]],null,ink,2.3)
   dot(12,-2.5,1.38,dark);dot(18,-3,1.15,dark)
   paw(-7,9,.25+.72*fly-.44*land)
   coin(11,11+1.3*fly,8.7,.19*sin(t*9))
   c.restore()
 }
 function toad(b,e,t){
   const {x,y,id,r,at,from,k,hot}=e,age=b.cast.age,dt=age-at
   const travel=e.smash?ease((k-.55)/.45):ease((k-.11)/.89),leap=sin(PI*travel)
   const dir=x>from.x?1:-1
   // 贴着北墙起跳时，弧线向房间内侧弯。残留的气泡沿同一条曲线运动。
   const bend=clamp((b.cy-82-Math.min(from.y,y))/70)*(x>b.cx?-51:51)
   function flight(u){
     const v=sin(PI*u),py=from.y+(y-from.y)*u
     return [from.x+(x-from.x)*u+bend*v,py-Math.min(84,Math.max(0,py-b.cy+157))*v]
   }
   const [px,py]=flight(travel),foot=from.y+(y-from.y)*travel
   if(k<1){
     if(!e.smash){
       target(x,y,r,k)
       oval(px,foot+3,22-11*leap,9-5*leap,'#03122678',null)
     }
     for(let j=0;j<6&&travel>.06;j++){
       const f=travel-.037*(j+1)
       if(f<0)break
       const [u,v]=flight(f),[a,h]=flight(Math.max(0,f-.024))
       const d=j%2?10:-8
       if(j<3)line(a+d,h,u+d,v,'#98eeedbc',2.6-j*.6)
       bubble(u+d+j*dir,v-j*.9,2.7-j*.3)
     }
   }else{
     const spread=clamp(dt/.39),out=1-(1-spread)**3
     if(hot){
       dot(x,y,r,'#ff453d91','#ff7358',2)
       dot(x,y,r*(.35+.65*out),null,'#fff5ca',2.7)
     }
     oval(x,y+8,17+32*out,6+16*out,null,'#a6fcf5',2*(1-spread)+.1)
     for(let j=0;j<7;j++){
       const a=j*2.4+id*.47,d=18+(r*.47+13+8*sin(j*12))*out
       const u=x+cos(a)*d,v=y+sin(a)*d*.7-(9+15*(j%3))*sin(PI*spread)
       if(j===1||j===3||j===4)coin(u,v,5.5-2*spread,a+spread*4)
       else bubble(u,v,3.5-1.8*spread)
     }
   }
   if(!e.last&&dt>=crouch)return
   const landing=dt<0?0:sin(PI*clamp(dt/.13))
   const size=(id===0?ease(k/.2):1)*(1+.19*leap)*(e.last?1-ease((dt-.14)/.24):1)*(e.smash?1.24:1)
   if(size<.02)return
   c.save();c.translate(px,py-8);c.scale(size,size)
   if(e.smash&&k<1)glow(0,0,49,'#ffb238',.26+.17*sin(19*t))
   if(hot)glow(0,1,53,'#ffa02d',.65*(1-e.q))
   pet(t,leap,landing,dir);c.restore()
 }
 // 钥匙从盖婶手里甩出来，圆柄先扣住锁心，转动时红绳滞后甩出。
 function latch(b,e,t){
   const {x,y,side,angle,axis,q,k,hot}=e
   const from=axis-turn*.5*side,stop=turn+.22
   const sweep=(angle-from)*side,drop=ease((k-.11)/.46)*(1-ease((b.cast.age-2.8)/.31))
   c.save();c.translate(x,y);c.rotate(from);c.scale(1,side)
   if(q<1){
     const begin=sweep-.13
     c.beginPath();c.arc(0,0,reach,begin,stop);c.arc(0,0,35,stop,begin,true);c.closePath()
     c.fillStyle='#ff543335';c.fill();c.strokeStyle='#ff805b';c.lineWidth=1.8;c.stroke()
     for(let j=0;j<5;j++){
       const a=.35+.46*j+.13*((t*1.6)%1)
       if(a<sweep+.24)continue
       c.save();c.rotate(a)
       path([[74,-4],[81,4],[88,-4]],null,'#ffd594',2.2);c.restore()
     }
   }
   if(hot){
     const gap=.03+.61*sin(q*PI)
     c.save();c.rotate(sweep)
     c.beginPath();c.arc(0,0,129,-gap,0);c.arc(0,0,47,0,-gap,true);c.closePath()
     c.fillStyle='#ff754c43';c.fill()
     for(const [d,r] of [[.6,67],[.8,112],[1,126]]){
       arc(0,0,r,-d*gap,0,'#ff9751',5)
       arc(0,0,r,-d*gap,0,cream,1.6)
     }
     for(let i=0;i<5;i++){
       const v=(q*4+i*.27)%1
       bubble(119+11*sin(i*7),-v*34,3.2-2*v)
     }
     c.restore()
   }
   c.restore()
   // 圆柄的空心部分是安全区。绳结挂在柄尾，与扫动的钥匙齿分开。
   dot(x,y,25,'#27dea73d','#67ebd7',1.9)
   c.save()
   const u=1-drop,arrive=sin(PI*drop)
   c.translate(x+(b.x+50-x)*u,y+(b.y+20-y)*u-57*arrive)
   c.globalAlpha*=ease(k/.18)
   c.rotate(angle+side*(u*1.31+.15*sin(PI*k*2)*u))
   c.scale(.16+.84*drop,side*(.16+.84*drop))
   const metal=grad(-11,11,'#fff2aa','#ffc262','#b85b29','#84412e')
   c.save();c.translate(-30,0);c.rotate(-.19+.19*sin(t*6)+sin(PI*q)*.86)
   path([[0,0],[-9,-11,-22,-6,-13,2],[-8,8,-1,3,1,-2]],null,ink,5)
   path([[0,0],[-9,-11,-22,-6,-13,2],[-8,8,-1,3,1,-2]],null,'#e65040',2.5)
   path([[-16,0],[-25,-2,-28,4,-41,-4],[-41,1,-37,6,-32,7],[-36,8],[-26,13,-18,8,-15,5]],'#b52e37',ink,2)
   path([[-16,3],[-23,4,-32,5,-38,0],[-31,8,-22,7,-16,3]],'#ff8452',null)
   dot(-16,2,4,'#56caaf',ink,2);c.restore()
   path(keyBody,metal,ink,2.7)
   path([[35,-5],[125,-5],[129,-2]],null,white,2)
   path([[48,4],[122,4],[122,21],[118,21],[118,7],[48,7]],'#864026',null)
   path([[97,4],[97,19],[100,19]],null,cream,2)
   for(const px of [44,89]){
     box(px-4,-11,8,22,3,metal,ink,2.1)
     line(px-1,-8,px-1,-2,white,1.7)
   }
   path([[54,0],[64,-3],[82,0],[63,2]],'#753326',null)
   dot(0,0,30,null,ink,13);dot(0,0,30,null,'#bc6e32',8.5)
   arc(0,0,31.5,-3,-.32,'#ffd477',5.2)
   arc(0,0,28.5,.22,2.9,'#ffbf53',4)
   arc(0,0,33,-2.57,-1.57,white,2.3)
   if(hot){
     path([[92,24],[105,24],[105,16],[114,16],[114,26],[126,26],[126,9]],null,'#ff713b',3)
     line(115,25,125,25,cream,1.8)
     glow(116,16,27,'#ff7124',.61)
   }
   c.restore()
 }
 // 晶体的受光面固定在左上。融化时棱线随判定一起内缩，留在外面的只有冷却的水珠。
 function sugar(b,e,t){
   const {w,h,melt,k,body,q,hot}=e
   const drop=clamp((k-.53)/.47)**2.68,hang=sin(PI*drop)
   const x=e.x,y=e.y,tilt=e.angle
   const a=clamp(y-b.cy+166,12,58)
   const toss=ease((k-.06)/.55),px=b.x-47+(x-b.x+47)*toss
   const py=b.y+(y-b.y)*toss-(1-drop)*a-42*sin(PI*toss)
   const rim=[...body,body[0]]
   c.save();c.translate(x,y);c.rotate(tilt)
   if(k<1){
     path(body,'#f638503d','#42162c',4)
     path(rim,null,'#ff7959',1.9)
     c.save();c.scale(.25+.75*k,.25+.75*k)
     path(rim,null,'#ffdc9a',1.6);c.restore()
     oval(1,3,w*(.42+.45*drop),w*(.21+.5*drop),'#05162b71',null)
   }else{
     path(body,grad(-w,w,'#fb9b469e','#d84e3dda','#852637b5'),ink,4)
     path(rim,null,'#ff7752',2.5)
     c.save();c.clip()
     for(let i=0;i<9;i++){
       const a=i*2.4,f=(q*2+i*.59)%1,d=(.72+.31*f)*w
       const cx=cos(a)*d,cy=sin(a)*d
       oval(cx,cy,1+5*f,1+3*f,null,'#ffd896bd',1.3)
       dot(cx-2,cy-2,1.1,white)
     }
     c.restore()
     if(q<.23)glow(0,4,79,'#ff7036',.7*(1-q/.23))
     for(let i=0;i<11;i++){
       const angle=2.4*i,v=(q*1.8+.61*i)%1,d=w*(.6+.29*sin(i+1))
       bubble(d*cos(angle),d*sin(angle)-v*22,1+sin(v*PI)*(1.8+(i%3)))
     }
   }
   c.restore()
   const size=(.4+.53*drop+.08*hang)*(1-melt*.33-.18*ease(q*3.8))
   c.save();c.translate(px,py-4*sin(PI*clamp(q/.12)))
   c.globalAlpha*=ease(k/.18);c.rotate(tilt+.31*(1-drop))
   c.scale(size,size)
   // 乳白冰糖内部的糖丝、气孔与不等大的断面。落地后由下方逐渐染上茶色。
   const base=hot?'#d89044':'#68a9b8',pale=hot?'#ffffea':'#edffef'
   const ring=body.map(([u,v],j)=>[u*(.63+.1*sin(31*j))-.04*w,v*(.54+.08*cos(7*j))-.21*w])
   path(body,base,ink,3.3)
   const colors=hot?['#f9de90','#ffda8e','#efac4f','#b25635','#d27a30','#efaa42','#fff1aa','#ffeeab']:
      ['#e9fffb','#b4e5e2','#80becf','#4f89aa','#73a8bc','#90c6c9','#c5ebe4','#f7fff1']
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     path([body[i],body[j],ring[j],ring[i]],colors[i],null)
   }
   path(ring,grad(-w,w,pale,hot?'#ffe4a6':'#a0d5df',base),null)
   path(rim,null,hot?'#933930':ink,2.4)
   path([body[6],body[7],body[0],body[1]],null,white,3.4)
   path([ring[6],ring[7],ring[0],ring[1]],null,white,1.6)
   c.scale(w/55,w/55)
   path([[-31,2],[-21,-30],[-10,-33],[-14,-20],[-5,-24],[-19,-7],[-18,-14]],'#fffef3aa',null)
   path([[29,-13],[21,-3],[24,2],[14,9],[22,-1],[16,-4]],'#fffef3b0',null)
   path([[-22,11],[-7,16,6,13,14,14]],null,'#fffdedaf',2)
   oval(9,-15,3.7,2.6,base,white,1.2,-.3)
   dot(15,-13,1.5,white);dot(-10,24,2.1,pale);dot(-16,26,1.15,white)
   if(hot)path([[-11,54],[-6,37],[-13,31],[-3,21],[0,-4],[2,21],[-6,31],[-1,34]],'#a95432ab',null)
   c.restore()
   if(!hot)return
   // 冲击时底边先泛白，碎屑向四周冲开，露出让玩家穿过的空隙。
   if(q<.28){
     const f=q/.28,v=1-(1-f)**3
     c.save();c.translate(x,y);c.globalAlpha*=1-f
     oval(0,1,48+31*v,37+29*v,null,cream,3.5-3*f)
     for(let j=0;j<8;j++){
       const u=j*2.4,d=38+v*(23+18*sin(j*7))
       c.save();c.translate(d*cos(u),d*sin(u)-18*sin(f*PI))
       c.rotate(u+3*f)
       path([[-4,-6],[4,-3],[6,4],[-3,4]],pale,ink,1.4)
       path([[-4,-6],[0,2],[6,4],[-3,4]],'#e49237',null);c.restore()
     }
     c.restore()
   }
 }
 function shrimp(x,y,t,side,lean){
   // 跑堂虾的头巾向后飘，脚蹼交替划水，双钳随着盘底的斜度移动。
   c.save();c.translate(x,y);c.scale(side,1)
   const redShell=grad(-9,16,'#ffc64a','#ff6b2a','#e92721','#a3142b')
   c.save();c.translate(-9,6);c.rotate(-.11+.24*sin(16*t))
   path([[8,-7],[-10,-12,-13,2,-27,-4],[-22,11,-9,11,2,7]],redShell,ink,2.1)
   path([[-23,0],[-28,-9,-37,-8,-38,-4],[-34,-3,-34,1,-36,4],[-30,8,-25,7,-23,0]],'#f94b1f',ink,2)
   line(-33,-3,-26,1,cream,1.2)
   for(let i=0;i<3;i++)path([[-19+5*i,1],[-23+5*i,5,-19+5*i,7]],null,cream,1.7)
   c.restore()
   for(const d of [-1,1]){
     const a=d*5+4*sin(t*22+d)
     oval(a,16,5.6,3.3,'#ff9857',ink,1.8,d*.54)
     path([[d*4,-8],[-12,-19-4*d,-27,-22*d,-34,-14*d]],null,ink,2.5)
     dot(-34,-14*d,2.2,'#ff813b',ink,1.2)
   }
   path([[-9,-10],[-20,-21,-18,-11,-28,-15],[-23,-6,-16,-5,-9,-6]],'#2c80cb',ink,2)
   oval(0,2,15.4,14.7,redShell,ink,2.2)
   path([[-15,-3],[-10,-11,3,-16,12,-9],[14,-4],[-2,-8,-6,-3,-15,1]],'#59d2eb',ink,1.8)
   line(-11,-4,-5,-7,white,1.6)
   for(const d of [-1,1]){
     const u=d*6+3
     oval(u,-3,6.1,7.7,white,ink,1.8,.1)
     dot(u+1,-5.5,3.5,ink);dot(u+2,-7.2,1.4,white)
     oval(4+8*d,6,2.8,1.5,'#ffbc67',null)
   }
   oval(4,9,2.5,3.2,'#802337',ink,1.4)
   line(3,10,5,10,'#ffb377',1.4)
   const sweat=-12+sin(t*12)*2
   oval(-18,sweat,3.3,5.1,'#71e7ff',ink,1.4,-.57)
   dot(-19,sweat-1,1.2,white)
   for(const d of [-1,1]){
     const px=10+19*d,py=-25+d*16*lean
     const arm=[[d*12,7],[d*21,8,px,py]]
     path(arm,null,ink,6.5);path(arm,null,'#fa6621',3.4)
     c.save();c.translate(px,py);c.rotate(lean)
     path([[-6,-4],[0,-2],[6,-5],[8,6,-5,9,-6,-4]],redShell,ink,1.8)
     line(-3,0,0,2,cream,1.6)
     c.restore()
   }
   c.restore()
 }
 function waiter(b,e,t){
   const {side,ax,ay,land,x,y,id,q,k}=e,age=b.cast.age
   const fly=clamp((age-land+cupFlight)/cupFlight),tip=ease((age-.23)/1.14)
   const lean=.44*tip+.075*sin(12*age),recoil=ease((age-1.02)/.73)
   // 跑堂虾从壶边冲出，手里的托盘和碗共用支点。碗滑走，托盘向另一侧弹回。
   const swim=ease(age/.56),height=i=>11.7+11.2*(4-i)
   const ty=(b.y-24)*(1-swim)+(ay+(ay>b.cy-28?-86:34)+6*recoil+2*sin(12*age))*swim
   const tx=(b.x-side*28)*(1-swim)+clamp(ax-side*(57+10*recoil),b.cx-135,b.cx+135)*swim
   if(id===0){
     c.save();c.globalAlpha*=ease(age/.19)*(1-ease((age-1.63)/.28))
     for(let i=0;i<4;i++)bubble(tx-42*side-6*side*i,ty+25+7*sin(i*8+t*9),3.2-i*.48)
     shrimp(tx-10*side,ty+30,t,side,lean)
     c.translate(tx,ty);c.rotate(lean*side)
     oval(0,2,30,8,'#803132',ink,2.6)
     oval(0,-2,30,6.3,'#762638','#ffbd70',1.9)
     path([[-24,3],[-11,8,12,8,24,3]],null,cream,1.2)
     // 盘中的碗从下往上叠画，快要飞离的顶碗最后画。
     for(let j=4;j>=0&&age<=land+j*cupGap-cupFlight;j--)cup(0,-height(j),1.05,0,1)
     c.restore()
   }
   c.save();c.translate(x,y);c.rotate(e.angle)
   if(k<1){
     // 碗还在托盘上时只显出淡影，临近落地时再强调碎瓷范围。
     c.globalAlpha*=.32+.68*ease((age-land+.94)/.44)
     dot(0,0,22,'#ff404338','#ff775e',1.8)
     if(fly>0){
       const r=.24+.76*fly
       dot(0,0,22*r,null,cream,1.4)
     }
   }else{
     const pop=1-(1-clamp(q*2.75))**3
     path(shard,'#d6443198','#ff805c',2)
     if(q<.35)glow(0,0,36,'#ff6938',.9*(1-q/.35))
     for(let j=0;j<4;j++){
       c.save();c.rotate(j*1.58+.44*id)
       const d=3+9*pop+(8+4*(j%3))*sin(pop*PI)
       c.translate(d,0);c.rotate(pop*(j%2?2.7:-3.1)+j)
       if(j%2){
         path([[-9,-5],[0,-9,8,-4],[4,2],[-2,6],[-5,1]],'#c2ecec',ink,1.8)
         path([[-6,-2],[-1,-6,5,-2]],null,blue,2.3)
       }else path([[-4,-4],[6,1],[-2,5]],white,ink,1.6)
       c.restore()
       const a=j*1.59+id
       if(q<.55)bead((16+15*pop)*cos(a),19*sin(a)-14*sin(PI*pop),3.3-5*q,a)
     }
     if(q<.32)dot(0,0,4+20*pop,null,cream,2.5-6*q)
   }
   c.restore()
   if(k>=1||age<=land-cupFlight)return
   const h=height(id)
   const px=tx+side*h*sin(lean),py=ty-h*cos(lean)
   const headroom=clamp(py-b.cy+172,4,39+id*3)
   const at=v=>[px+(x-px)*v,py+(y-py)*v-headroom*4*v*(1-v)]
   const [u,v]=at(fly)
   if(fly>.02){
     const tail=[]
     for(let j=0;j<=6;j++)tail.push(at(Math.max(0,fly-.042*(6-j))))
     path(tail,null,'#d37736a6',5);path(tail,null,'#ffe7a0',1.6)
     for(let j=1;j<=3;j++){
       const [sx,sy]=tail[6-j*2]
       bead(sx+side*j*2,sy-j*2.8,3.4-j*.71,side*.42)
     }
   }
   c.save();c.translate(u,v);c.rotate(side*(lean+fly*3.65))
   c.globalAlpha*=ease(age/.19)
   cup(0,0,1.05+.26*sin(PI*fly),0,1-ease(fly*1.55))
   c.restore()
 }
 const draws={toad,latch,sugar,waiter}
 return (b,e,t)=>draws[e.kind](b,e,t)
}
module.exports={menu,spans,release,sounds,field,touches,advance,create}
