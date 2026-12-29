'use strict'
// 末班寄存处与壶嘴里弄。图鉴、战场、掉落放大图共用分件造型。
// S20 的甲片、前足与橙箱分开运动。S04 的茶壶、壶盖、眼柄、房门钥匙各有轴点。
const {field,room,opensAt,release,castSpan}=require('./tea-battle')
const {sin,cos,PI}=Math,tau=PI*2
const ink='#061830',white='#fffced',cream='#fff0af',peach='#ffb456'
const edge='#35192b',hot='#ff5142',lime='#89ffda'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
function makePen(c,silhouette=()=>false){
 function paint(f,k=ink,w=2){
   const shade=silhouette()
   if(f){c.fillStyle=shade?'#031928':f;c.fill()}
   if(k){c.strokeStyle=shade?'#031928':k;c.lineWidth=w;c.stroke()}
 }
 function path(points,f,k=ink,w=2){
   c.beginPath();c.moveTo(...points[0])
   for(let j=1;j<points.length;j++){
     const v=points[j]
     if(v.length===2)c.lineTo(...v)
     else if(v.length===4)c.quadraticCurveTo(...v)
     else c.bezierCurveTo(...v)
   }
   if(f)c.closePath()
   paint(f,k,w)
 }
 function arc(x,y,r,u,v,k,w){
   c.beginPath();c.arc(x,y,r,u,v,v<u);paint(null,k,w)
 }
 function oval(x,y,r,h,f,k=ink,w=2,a=0){
   c.save();c.translate(x,y);c.rotate(a);c.scale(1,h/r)
   c.beginPath();c.arc(0,0,r,0,tau);c.restore();paint(f,k,w)
 }
 function dot(x,y,r,f,k=null,w=1){oval(x,y,r,r,f,k,w)}
 function line(x,y,u,v,k,w){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,w)}
 function box(x,y,w,h,r,f,k=ink,z=2){
   path([[x+r,y],[x+w-r,y],[x+w,y,x+w,y+r],[x+w,y+h-r],[x+w,y+h,x+w-r,y+h],
     [x+r,y+h],[x,y+h,x,y+h-r],[x,y+r],[x,y,x+r,y]],f,k,z)
 }
 function grad(y,h,...stops){
   const g=c.createLinearGradient(0,y,0,h)
   stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v))
   return g
 }
 return {paint,path,arc,oval,dot,line,box,grad}
}
function create(c,layer){
 let shade=false
 const {paint,path,arc,oval,dot,line,box,grad}=makePen(c,()=>shade)
 const brass=(a,b)=>grad(a,b,'#fff59b','#ffbf2a','#fb8215','#b74a13')
 function spark(x,y,r,f=white){
   path([[x,y-r],[x+r*.23,y-r*.2],[x+r*.78,y],[x+r*.23,y+r*.2],[x,y+r],[x-r*.23,y+r*.2],[x-r*.78,y],[x-r*.23,y-r*.2]],f,null)
 }
 function bag(x,y,k,turn=0,id=0){
   c.save();c.translate(x,y);c.rotate(turn);c.scale(k,k)
   box(-10,-20,20,10,4,brass(-20,-10),ink,2.5);box(-6,-17,12,6,2,ink,null)
   const other=id%2
   box(-24,-13,48,28,5,other?grad(-13,15,'#ffe897','#ee9c27','#be450d'):grad(-13,15,'#ff9c6c','#ff502d','#c3241f'),ink,2.6)
   box(-20,-10,40,20,3,other?'#f9ad40':'#ff623b',null)
   line(-16,-9,15,-9,'#fff2ab',1.4)
   path([[-20,2],[-9,6,20,3],[20,9],[-20,9]],other?'#de671e':'#db3526',null)
   for(const d of [-1,1]){
     line(10*d,-11,10*d,12,'#882633',2.3)
     line(10*d,-9,10*d,7,peach,1.1)
     dot(10*d,9,1.4,cream,ink,.68)
   }
   box(-4,-14,8,29,1,'#813349',ink,1.5);line(-2,-13,-2,13,'#ba5258',1.5)
   box(-6,-5,12,9,2,brass(-6,4),ink,1.7);box(-3,-2,6,3,1,ink,null)
   for(const d of [-1,1])for(const v of [-1,1]){
     c.save();c.scale(d,v);c.translate(0,v)
     path([[16,13],[16,7,23,6],[23,13,16,13]],cream,ink,1.1);c.restore()
   }
   c.restore()
 }
 // 合拢时环抱成一个完整的青色护罩，环扣弹开后，中央的身体可以被击中。
 function carapace(b,t){
   if(b.tea!==13||b.dealtCasts>=4)return
   const closed=room(b)===0,hit=closed&&b.guardFlash>0
   const dt=b.cast?b.cast.age-release[b.cast.move]:0
   const lift=closed?0:clamp(dt/.13),glint=.5+.5*sin(6*t)
   c.save();c.translate(b.x,b.y)
   if(closed){
     dot(0,0,53,grad(-53,53,'#42ffe34a','#50cfff18','#2399bb33','#5affd652'),ink,5)
     dot(0,0,53,null,hit?white:lime,2.8)
     arc(0,0,49,-2.59,-1.9,'#eeffffad',2.3)
     arc(0,0,49,-1.81,-1.74,'#eeffffad',2.3)
     arc(0,0,49,.52,1.47,'#71ffe2ba',1.8)
     spark(-39,-33,2+glint*3)
   }
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     if(!closed){c.translate(3*lift,0);c.globalAlpha*=.75-.32*lift}
     // 甲片沿着背甲的弧度分段开合，边缘用黄铜卡榫固定。
     const a=.86-lift*.49
     arc(0,0,52,-a,a,ink,10)
     arc(0,0,52,-a,a,'#435388',6)
     arc(0,0,53,-a,a,closed?'#7dffdc':'#949bcc',2.5)
     for(const v of [-1,1]){
       c.save();c.rotate(a*v)
       box(46,-4,12,8,2,brass(-4,5),ink,1.7)
       dot(51,0,1.35,ink);c.restore()
     }
     if(closed){
       path([[42,-7],[48,-12],[55,-7],[55,8],[48,13],[42,8]],'#13577c',ink,1.8)
       path([[46,-5],[50,-7],[52,-4],[52,5],[48,7],[46,5]],hit?white:lime,null)
     }
     c.restore()
   }
   if(closed){
     // 正面锁扣放在行李箱下方，既不遮眼睛也不占用头顶四段甲条。
     c.translate(0,48)
     path([[-11,-7],[0,-11],[11,-7],[10,3],[0,12,-10,3]],grad(-10,9,'#f5fff4','#8efedd','#29b6cf'),ink,2.25)
     arc(0,-2,3.5,PI,tau,ink,2.4);box(-5,-2,10,7,1.4,ink,null);dot(0,1,1.3,lime)
   }else if(lift<1){
     c.globalAlpha*=1-lift
     arc(0,0,54+lift*8,-PI*.83,-PI*.17,white,2)
     for(const d of [-1,1])spark(d*(12+lift*24),48-16*lift,6,lime)
   }
   c.restore()
 }
 function isopod(t,pre,kick,rage,die,b){
   const move=b.cast?.move,side=b.cast?.side||1
   const swing=move==='carousel'?sin(b.cast.age*8)*.31:move==='belt'?side*(.24*pre-.3*kick):0
   const brace=move==='rack'?pre+kick*.74:0,press=move==='seal'?kick:0
   const goldEye=rage?grad(-7,8,'#ff7335','#fff2a0','#ff9941'):grad(-7,8,'#ffac22','#ffe580','#ffffcf')
   const shell=(a,b)=>rage?grad(a,b,'#ddaaff','#9968de','#5848a4','#382456'):grad(a,b,'#979fed','#6572bc','#4e529e','#313763')
   const breathe=1.3*sin(t*3)
   oval(0,3,43,32,shell(-34,36),ink,3)
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     for(let j=0;j<3;j++){
       c.save();c.translate(35-6*j,13+j*4);c.rotate(.09*sin(6*t+j*2+d)+.25*pre-.6*die)
       path([[-5,-4],[12,0,10,18],[6,7,-3,6]],shell(-4,14),ink,2.3)
       line(2,1,6,5,'#aeb4fa',1.3);c.restore()
     }
     path([[22,3],[43,-1,50,18],[36,11,27,14]],shell(-4,18))
     path([[22,-10],[47,-6,51,4],[42,5,34,12,17,4]],shell(-13,9))
     c.restore()
   }
   c.save();c.translate(0,breathe+4*pre-2*kick+3*press);c.rotate(.29*swing)
   // 从后往前铆合，弧光只留在左肩和甲顶。
   for(let j=0;j<3;j++){
     const w=36+6*j,y=-48+11.3*j,skirt=j===2?29:22
     path([[-w,y+skirt],[-w*.68,y-8,w*.68,y-8,w,y+skirt],[w*.48,y+17,0,y+skirt+4],[-w*.48,y+17,-w,y+skirt]],shell(y-1,y+skirt+4),ink,2.5)
     path([[-w*.93,y+skirt-2],[-w*.68,y-5,w*.65,y-5,w*.93,y+skirt-2]],null,'#bdc7ff',1.7)
     for(const d of [-1,1]){
       path([[d*w*.52,y+6],[d*w*.68,y+9,d*w*.75,y+skirt-2]],null,'#343467',1.8)
     }
     oval(-11-j*3,y+4.6,4.4,.94,white,null,1,-.35)
   }
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     path([[6,3],[13,-11,32,-13,38,1],[32,11,15,14,6,3]],shell(-8,11),ink,2.4)
     path([[2,1],[22,-7],[20,9,9,10,2,1]],goldEye,ink,2.1)
     if(die<.45)oval(11+(move?side*d*1.9:0),1,1.5,4.2,ink,null)
     else{line(9,0,14,5,ink,1.6);line(9,5,14,0,ink,1.6)}
     path([[-1,-3],[16,-10,28,-22,35,1]],null,ink,5.5)
     path([[-1,-3],[16,-10,28,-22,35,1]],null,'#9fa6ed',2.5)
     c.restore()
   }
   path([[-30,-10],[-21,-26,21,-26,30,-10],[17,-14,6,-2,0,-2],[-6,-2,-17,-14,-30,-10]],shell(-22,-2),ink,2.3)
   path([[-23,-14],[-14,-18,-6,-10,0,-9],[7,-10,14,-18,23,-14]],null,'#d0d9ff',2.1)
   path([[-10,9],[0,3,10,9],[0,16,-10,9]],'#7079ba',ink,1.5)
   c.restore()
   c.save();c.translate(0,14-8*pre+6*kick+5*die+press*5);c.rotate(swing);c.translate(0,-14)
   bag(0,31,.96,.03*sin(3*t))
   for(const d of [-1,1]){
     c.save();c.scale(d,1);c.translate(16+7*brace,15+2*press);c.rotate(.18*sin(3*t+d)-.62*brace-.28*press)
     oval(6,-1,10,6,shell(-9,7),ink,2,-.52)
     path([[6,-2],[0,-9,-11,-4,-8,10],[-2,2,3,14,6,3]],shell(-6,12),ink,2)
     path([[-6,2],[-3,-3,2,-2,5,2]],null,'#cddaff',1.6)
     c.restore()
   }
   c.restore()
 }
 function leaf(x,y,a,s){
   c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
   path([[-6,0],[0,-6,7,0],[0,6,-6,0]],'#54824b',null)
   line(-4,0,2,0,'#add376',.6);c.restore()
 }
 function flower(x,y,k){
   c.save();c.translate(x,y);c.scale(k,k)
   for(let j=0;j<5;j++){c.rotate(tau/5);oval(0,-5,3.5,4.8,'#db3828',null);oval(-1,-6.5,1.6,2,'#f9613c',null)}
   for(let j=0;j<5;j++){c.rotate(tau/5);line(0,0,0,-4,cream,.6);dot(0,-4,.9,cream)}
   dot(0,0,2,'#ffbf10')
   c.restore()
 }
 function lid(x,y,a,s){
   c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
   path([[-24,4],[-20,-13,18,-13,24,4],[14,9,-20,9,-24,4]],grad(-9,7,'#fffef2','#ffedbe','#eead6b'),ink,2.3)
   path([[-23,4],[-16,0,-8,11,0,4],[8,-1,16,9,24,4]],null,ink,6)
   path([[-23,4],[-16,0,-8,11,0,4],[8,-1,16,9,24,4]],null,'#ffb326',3)
   box(-4,-15,8,9,2,brass(-15,-6),ink,1.6)
   oval(0,-15,7,4.7,brass(-20,-9),ink,2)
   oval(-2,-17,2.2,1,white,null)
   c.restore()
 }
 const hermit=require('./tea-landlady')(c,{ink,white,cream,peach,grad,brass,spark,path,arc,oval,dot,line,flower,leaf,lid,glow})
 // 沿杯口描一道金线；翻转时下沿和小圈足也能辨出来。
 function porcelainCup(x,y,k,full){
   c.save();c.translate(x,y);c.scale(k,k)
   oval(0,9,6.5,2.2,brass(7,11),ink,1.6)
   path([[-14,-4],[-12,13,12,13,14,-4]],grad(-4,9,'#fef7db','#c7edff','#5683cf'),ink,2.4)
   path([[-10,0],[-5,6,5,6,10,0]],null,'#183e91',2.1)
   for(const d of [-1,1])oval(5*d,2,2.6,1,'#315ca6',null,1,-.63*d)
   dot(0,3,2,'#ffb433','#974327',.75)
   oval(0,-4,14,4.7,'#ffbd35',ink,1.8)
   oval(0,-4,12.4,3.8,'#fffeec',null)
   oval(0,-3.6,10.9,2.6,full?grad(-6,-1,'#8b2c11','#ed6d0e','#ffc53d'):'#6badcc',null)
   oval(-4,-4.3,3.7,.95,white,null)
   line(-11,-.7,-8,3,white,1.8)
   c.restore()
 }
 // 四项寄存处机关共用橙红危险色。轨道、转盘中轴和柜墙安全空隙均保持冷色。
 function chevron(x,y,size,color){
   path([[x-size*.66,y-size],[x+size*.42,y],[x-size*.66,y+size]],null,color,Math.max(1.5,size*.42))
 }
 function luggage(x,y,k,angle,id,t,on){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
   if(on){
     dot(0,0,22,'#ff5b2f73','#f64c2e',4)
     arc(0,0,23,-1.19,1.19,cream,2.5)
     for(let j=-1;j<=1;j++){
       const u=(t*4.3+.7*j+id*.34)%1,px=-22-u*28,py=j*9+2*sin(9*t+j)
       line(px,py,px+12,py,u>.5?'#ff944a81':'#ffbe53c7',3.2-u*2)
       line(px+7,py,px+13,py,cream,1.2)
       if(j)dot(px-3,py,2-u,'#fff5d5ad')
     }
   }
   bag(0,0,1,on?.085*sin(14*t+id):0,id)
   if(on)spark(17,-10,3+1.7*sin(t*16))
   c.restore()
 }
 function conveyor(b,e,t){
   const {dir,hot:on,k,q,id}=e,reverse=b.phase===2&&q>.42&&q<.6
   c.save();c.translate(b.cx,e.y);c.scale(dir,1)
   const travel=(t*(on?112:30))%27
   // 起手先给送箱口通电，轨道两边的灯带随后追上皮箱。
   c.globalAlpha*=.63+.37*k
   box(-180,-18,360,36,3,'#101c39a9',null)
   for(let j=-7;j<=6;j++){
     const px=j*27+travel
     box(px-9,-15,18,30,3,'#4c5971a1',null)
     line(px-7,-11,px-7,11,'#8ba6bb6b',1.5)
   }
   for(const d of [-1,1]){
     line(-180,19*d,180,19*d,ink,5)
     line(-180,19*d,180,19*d,'#5086a5',2.8)
     for(let j=-4;j<=4;j++){
       const px=j*43
       line(px-12,d*19,px+12,d*19,reverse?'#ff7846':'#ffcc60',2)
     }
   }
   for(let j=-3;j<=3;j++){
     const px=j*46+(t*56)%46-23
     chevron(px,0,5,on?'#ffc16fa6':'#ffda85')
     chevron(px+7,0,5,on?'#fee1aa66':'#ffb23d')
   }
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     const active=d===-1||reverse
     box(-182,-23,17,46,4,grad(-22,22,'#97a5c5','#364763','#153150'),ink,2)
     box(-181,-16,12,32,4,ink,null)
     for(let j=-1;j<=1;j++)chevron(-174,j*9,2.9,active?cream:'#487590')
     line(-164,-14,-164,14,active?'#ff7c34':'#749bb0',3)
     if(active)spark(-164,-15,3+sin(t*18),cream)
     c.restore()
   }
   c.restore()
   if(on||q>0){
     c.save();c.translate(e.x,e.y);c.scale(dir,1)
     luggage(0,0,.86,0,id,t,true)
     c.restore()
   }
 }
 function carousel(b,e,t){
   const {x,y,px,py,radius:r,angle:a,dir:d,id,hot:on,k}=e
   if(id===0){
     c.save();c.translate(px,py)
     const n=b.phase===1?4:5
     // 牵引轮收放缆绳，危险的只是皮箱，轮心留出可躲进去的空间。
     dot(0,0,r,null,'#091a36b3',16)
     for(const side of [-1,1])dot(0,0,r+side*7,null,'#66a7be9e',1.35)
     c.rotate(a)
     for(let i=0;i<n;i++){
       c.rotate(tau/n)
       line(8,0,r-8,0,'#07132da6',4);line(8,0,r-8,0,'#89bcdca6',1.5)
       const u=d<0?-.32:.32
       arc(0,0,r,u,2*u,'#ffa8518a',4)
       arc(0,0,r,u,u*1.6,cream,1.3)
       c.save();c.rotate(2.2*u);c.translate(r,0);c.rotate(PI*.5*d)
       chevron(0,0,4,peach);c.restore()
     }
     dot(0,0,14,brass(-14,14),ink,2.5)
     dot(0,0,10,'#365276',ink,1.4)
     for(let j=0;j<6;j++){c.rotate(PI/3);box(-1.4,-12,2.8,5,1,peach,null)}
     dot(0,0,4,lime,ink,1.5);dot(-1,-1,1,white)
     c.restore()
   }
   if(!on)dot(x,y,e.r,'#ff87353e',peach,1.8)
   luggage(x,y,on?.73:.42+.22*k,a+d*PI*.5,id,t,on)
 }
 function lockers(e,t){
   const {x,y,r,dir:d,wall,gx,k,q}=e
   c.save();c.translate(wall,y);c.scale(-d,1)
   const distance=Math.abs(gx-wall)
   if(!q){
     // 先在柜墙最终落点画一排限位齿，中间的通道从预告到出手保持不变。
     box(0,-r,distance,r*2,5,'#ff842431','#ffa95c',1.35)
     for(const side of [-1,1]){
       const h=(r-6)*side
       line(0,h,distance-4,h,'#342134cc',6)
       for(let j=5;j<distance-6;j+=14)line(j,h+2,j+5,h-2,'#ffca638c',3)
     }
     for(let j=11;j<distance-26;j+=29){
       const px=j+13*((t*2)%1)
       chevron(px-6,0,6,'#e6884d9e');chevron(px,0,6,'#ffc267')
     }
     line(distance,-r+4,distance,r-4,'#ffc353',2.5)
     for(const side of [-1,1])dot(distance,r*side-5*side,3,cream,'#f88635',1)
     spark(distance,0,4+2*sin(17*t),cream)
   }
   const w=Math.abs(x-wall)
   if(w>0||!q){
     const edge=w||5*k
     c.save();c.translate(edge,0)
     if(w>0){
       box(-w-8,-r,w+8,2*r,5,grad(-r,r,'#ffcf6f','#eb603c','#731b37'),ink,2.5)
       const door=grad(6-r,r-6,'#ffc467','#eb6c33','#b93127','#802334')
       const rail=grad(-r,r,'#ffe4a1','#a43723','#f7a533')
       for(let j=10;j<w;j+=37){
         c.save();c.translate(-j-17,0)
         box(-17,-r+5,34,2*r-10,4,door,ink,1.8)
         line(-13,-r+8,13,-r+8,cream,1.2)
         box(-11,13-r,22,11,2,'#933126','#ffd086',1.2)
         box(-9,15-r,18,7,1,'#fff4c1',null)
         line(-6,18-r,3,18-r,'#a54334',1.7);dot(6,18-r,1,'#a54334')
         for(let k=0;k<3;k++){
           line(-10,13+k*4,10,13+k*4,'#ffad48',2.4)
           line(-10,12+k*4,10,12+k*4,ink,2.3)
         }
         box(4,-7,8,13,2,rail,ink,1.5);dot(8,-2,1.8,ink);line(8,-1,8,1,ink,1.5)
         for(const v of [-1,1])box(-18,v*14-4,4,8,1,'#e58d37',ink,1)
         c.restore()
       }
     }
     box(-10,-r,11,2*r,3,grad(-r,r,'#697da6','#1c2b51','#435875'),ink,2)
     for(let j=7-r;j<r-4;j+=11)line(-8,j+4,-2,j-1,peach,3.6)
     line(1,5-r,1,r-5,hot,5)
     line(2,5-r,2,r-5,cream,2.1)
     for(const side of [-1,1]){
       dot(-4,(r-5)*side,3,cream,ink,1)
       if(q>.42&&q<.78){
         const u=(q-.42)/.36
         spark(2,(r-6)*side,9*(1-u),cream)
         for(let j=0;j<3;j++)dot(4+u*10+sin(16*t+j)*3,side*(r-6+u*(7+j*3)),2-u,j%2?white:peach)
       }
     }
     c.restore()
   }
   c.restore()
 }
 function postmark(e,t){
   const {x,y,k,q,r,id,hot:on}=e,d=id%2?1:-1
   c.save();c.translate(x,y)
   dot(0,0,r,on?'#ff552b70':'#ff88282e',on?hot:peach,2)
   if(!q){
     arc(0,0,r-4,-PI/2,tau*k-PI/2,cream,2.5)
     for(let i=0;i<4;i++){
       c.rotate(.5*PI)
       path([[-4,r+1],[0,r-6],[4,r+1]],peach,ink,1)
     }
     oval(0,0,16+k*10,5+k*6,'#24172c80',null)
   }else{
     c.save();c.rotate(-d*.24)
     dot(0,0,r*.76,'#c8322d','#ffedaa',2.6)
     dot(0,0,r*.65,null,'#ffac60',1.5)
     box(-14,-9,28,18,3,'#972732',cream,2)
     path([[-13,-7],[0,2],[13,-7]],null,cream,2)
     dot(0,1,3,peach,cream,1.3)
     for(let j=0;j<8;j++){
       c.rotate(tau/8);dot(0,r*.56,1.7,cream)
       const v=r*(.67+.42*q)
       line(0,v,0,v+7*(1-q),peach,2.6)
       dot(0,v+9*(1-q),2.3-1.3*q,white)
     }
     c.restore()
   }
   // 高举、加速落下、压扁回弹，只盖一次。余辉里只留印记，不再闪出第二只印章。
   if(q<1){
     const down=clamp((k-.62)/.38)
     const h=q?13+q*q*63:13+(1-down*down)*(41+6*sin(k*PI))
     c.save();c.translate(0,-h);c.rotate(d*(.25*(1-down)-.16*q))
     c.globalAlpha*=(1-q*q)*(.44+.56*clamp(k*4))
     c.scale(1+.08*sin(q*PI),1-.16*sin(q*PI))
     if(down>.5&&down<1)for(const side of [-1,1])line(side*18,-10,side*18,-32,cream,1.6)
     box(-22,4,44,9,2,'#a62c36',ink,2)
     box(-25,-4,50,13,4,brass(-5,9),ink,2.1)
     line(-20,5,20,5,'#974221',1.5)
     box(-15,-9,30,7,2,brass(-9,-1),ink,1.7)
     path([[-10,-9],[-4,-17,-7,-21,-12,-25],[-22,-45,22,-45,12,-25],[7,-21,4,-17,10,-9]],grad(-42,-8,'#ffb275','#ff4631','#92243b','#d84620'),ink,2.2)
     box(-10,-20,20,5,2,brass(-20,-15),ink,1.5)
     oval(-5,-35,5,2.5,cream,null,1,-.3)
     dot(0,1,3.5,peach,ink,1.1);dot(0,0,1.7,white)
     c.restore()
   }
   c.restore()
 }
 // 半透明彩色光晕直接在当前画布合成；不依赖 shadowBlur 和额外的离屏纹理。
 function glow(x,y,r,col,alpha=1,aspect=1){
   if(!(r>.1&&alpha>0&&aspect>0))return
   c.save();c.translate(x,y);c.scale(1,aspect)
   c.globalAlpha*=Math.min(alpha,1)
   const g=c.createRadialGradient(0,0,0,0,0,r)
   g.addColorStop(0,col);g.addColorStop(.36,col+'92');g.addColorStop(.72,col+'29');g.addColorStop(1,col+'00')
   c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
   c.restore()
 }
 // 一次撞击有短促的白芯、挤开的水膜、越甩越细的光刺，最后留下几点碎光。
 function burst(x,y,r,q,col,count=9,angle=0,aspect=1){
   if(!(q>=0&&q<1&&r>0))return
   const open=1-(1-q)**3,tail=1-q,flash=Math.max(0,1-3.4*q)
   c.save();c.translate(x,y);c.rotate(angle);c.scale(1,aspect)
   glow(0,0,r*(.9+.42*open),col,.69*tail)
   if(flash){
     glow(0,0,r*.55,white,flash)
     spark(0,0,r*.51*flash,cream)
   }
   c.globalAlpha*=1-q*q
   const reach=r*(.24+.56*open)
   for(let i=0;i<3;i++){
     const start=i*tau/3+.19*q
     arc(0,0,reach,start,start+1.63,col,tail*5)
     arc(0,0,reach,start+.36,start+1.65,white,tail*2.2)
   }
   for(let i=0;i<count;i++){
     c.rotate(tau/count)
     const l=r*(.35+(.48+.17*cos(11*i))*open),base=l*(.28+q*.68),w=r*(.035+.016*sin(i*7))*tail
     path([[base,0],[l*.79,-w],[l,0],[l*.74,w]],col,null)
     line(base,0,l*.95,0,white,tail*1.55)
     if(i%3===1)spark(l*1.1,4*sin(i),r*.084*tail,white)
     else dot(l*1.07,-3,tail*1.8,cream)
   }
   c.restore()
 }
 const {danger:teaDanger,cover,airborne}=require('./tea-effects')(c,{
   ink,cream,white,peach,hot,lime,paint,path,line,dot,oval,arc,grad,spark,glow,burst,
   leaf,flower,lid,porcelainCup,chevron,box,brass,layer,makePen
 })
 function danger(b,e,t){
   c.save();c.globalAlpha*=e.fade
   if(e.kind==='belt')conveyor(b,e,t)
   else if(e.kind==='carousel')carousel(b,e,t)
   else if(e.kind==='rack')lockers(e,t)
   else if(e.kind==='seal')postmark(e,t)
   else teaDanger(b,e,t)
   c.restore()
 }
 // 盖婶扣紧青花瓷甲时亮起完整的锁，开甲和受保护只看同一份伤害判定。
 function porcelainShield(b,t){
   const locked=room(b)===0,hit=locked&&b.guardFlash>0
   c.save();c.translate(b.x,b.y)
   if(locked){
     dot(0,0,72,grad(-72,72,'#95ffff45','#00dfff0a','#61fdfd10','#4bffde40'),ink,5)
     dot(0,0,72,null,hit?white:lime,2.5)
     arc(0,0,68,-2.73,-2.34,'#befff7',2.2)
     arc(0,0,68,-2.29,-2.24,white,2.2)
     arc(0,0,68,.44,1.04,'#6dfffbb5',2)
     for(const d of [-1,1]){
       c.save();c.scale(d,1)
       for(let j=-1;j<=1;j++){
         const a=.43*j
         arc(0,0,72,a-.19,a+.19,ink,10)
         arc(0,0,72,a-.19,a+.19,'#2674aa',6.5)
         arc(0,0,73,a-.19,a+.19,white,2.4)
         dot(72*cos(a),72*sin(a),3.4,lime,ink,1.5)
       }
       c.restore()
     }
     c.translate(0,69)
     path([[-12,-6],[-5,-7,0,-11],[5,-7,12,-6],[12,7,0,13],[-12,7,-12,-6]],'#135577',ink,2)
     arc(0,-1,3.6,PI,tau,white,2.2);box(-5.6,-2,11.2,8,2,hit?white:lime,ink,1)
     dot(0,1.7,1.35,ink)
   }else{
     // 灼金的裂口一直保留至下一次真正挡伤，避免误读残余的盾片。
     const dt=b.cast?b.cast.age-opensAt(b):1
     const open=clamp(dt/.23)
     for(const d of [-1,1]){
       c.save();c.scale(d,1)
       const a=.44+open*.32
       arc(0,0,70,a,a+.48,'#ff862f6b',5+2*sin(t*8))
       arc(0,0,70,a+.04,a+.44,cream,2)
       spark(39,58,3+1.65*sin(t*7),peach)
       if(open<1){
         c.globalAlpha*=1-open
         arc(0,0,72+open*13,-1.43,.83,white,2)
         spark(7+open*29,69+12*open,6)
       }
       c.restore()
     }
   }
   c.restore()
 }
 function boss(b,t){
   c.save();c.lineCap=c.lineJoin='round'
   if(b.cast){
     c.save();c.beginPath();c.rect(b.cx-180,b.cy-200,360,400);c.clip()
     field(b,e=>danger(b,e,t))
     // 柜门撞到人后才溅起一小股逆向水花，轨迹随玩家的实际位置走。
     const u=b.cast.shove
     if(u){
       const k=clamp((b.cast.age-u.at)/u.span),wake=sin(k*PI)
       c.translate(u.x,u.y);c.scale(u.dir,1);c.globalAlpha*=wake
       for(const side of [-1,1]){
         const y=side*(10+6*k),tail=18+(side>0?21:13)*wake
         path([[8,y],[18,y+3*side,tail,y+side]],null,'#b7ffff',2.3)
         line(16,y*.45,tail+6,y*.45,'#fff9cc',1.5)
         dot(tail+6,y+3*side,2.2,'#7be9ff77','#dfffff',1)
       }
     }
     c.restore()
   }
   const die=b.state==='dying'?b.progress:0,shift=b.state==='shift'?sin(b.progress*PI):0
   // 贴着起手的末拍收力，出手后才松开。多段攻击后续的撞击只做短回弹。
   const serving=b.tea===17&&b.cast
   const at=serving?b.cast.age-opensAt(b):0
   const pre=serving?clamp(1+at/.62)**2*(1-clamp((at+.11)/.11)):b.cast?sin(PI*clamp(b.cast.age/.78)):0
   const kick=serving&&at<0?0:b.strike||0
   const h=b.phase,rad=b.big?71:57
   shade=!!b.silhouette
   c.translate(b.x,b.y+2*sin(2.7*t)+die*18)
   if(serving&&!shade){
     const k=clamp(1+at/.53),after=clamp(1-at/.38)
     const force=k*k*after
     if(force>0){
       const col=b.cast.move==='ice'&&opensAt(b)<release.ice?'#56eeff':h===1?'#ffac36':'#ff5322'
       // 让蓄力亮在发力的部件上，避免每一招都从整圈壶身放光。
       const move=b.cast.move
       if(move==='skip')glow(0,-39,42,'#8cfbff',.51*force)
       else if(move==='ice'||move==='whisk')glow(-49,-36,51,col,.77*force)
       else if(move==='latch')glow(47,19,39,col,.65*force)
       else if(h===1)glow(-47,5,39,col,.73*force)
       else for(const d of [-1,1])glow(d*46,14,47,col,.71*force)
     }
   }
   if(die||shift){
     for(let j=0;j<11;j++){
       const a=j*tau/11+2*die,d=rad+shift*28+die*53
       dot(cos(a)*d,sin(a)*d-74*die,2+j%5,'#b3fff456',j%2?cream:lime,1.45)
     }
   }
   c.globalAlpha*=1-clamp((die-.76)/.24)
   c.rotate(.033*sin(3*t)+.055*sin(8*t)*shift+die*(b.big?.41:-.5))
   if(b.cast?.move==='tip')c.rotate(b.cast.side*.32*sin(PI*clamp((b.cast.age-.32)/1.72)))
   const scale=(1-.14*pre+.06*kick+.12*shift)*(1-.55*die**3)
   if(serving){
     const {age,move}=serving
     if(move==='skip')c.rotate(b.cast.side*.15*(sin(PI*clamp(age/.24))-sin(PI*clamp((age-.24)/.41))))
     if(move==='latch')c.rotate(-.21*sin(PI*clamp(age/.41))+.15*sin(PI*clamp((age-.41)/.57)))
     if(move==='whisk'||move==='ice')c.rotate(-.17*pre+.1*kick)
     if(move==='toad'||move==='sugar')c.rotate(.18*sin(PI*clamp(age/.54)))
   }
   const squash=serving ? .065*(pre-kick) : 0
   c.scale(scale*(1+squash),scale*(1-squash))
   if(!shade)oval(0,18,rad*.85,rad*.56,'#01051e69',null)
   if(b.big)hermit(t,pre,kick,h,die,b)
   else isopod(t,pre,kick,h===2,die,b)
   if(b.flash>0&&!shade&&room(b)>0){
     c.globalAlpha*=clamp(b.flash/.075)
     arc(0,0,rad*.9,-2.9,-.32,'#fff6ce',2.5)
     spark(-rad*.66,-rad*.52,8,white)
   }
   c.restore();shade=false
   if(b.tea===13&&b.active&&b.state==='fight'&&room(b)>0){
     // 软甲金光与完整青盾互斥，破甲后持续保留，便于从弹幕中找到输出窗口。
     const p=.5+.5*sin(7*t)
     c.save();c.translate(b.x,b.y)
     for(const d of [-1,1]){
       c.save();c.scale(d,1)
       arc(0,0,46,.35,1.12,'#ffa33b55',5+p*3)
       arc(0,0,46,.44,1.08,peach,1.4+p)
       spark(29,36,3+3*p,cream)
       c.restore()
     }
     c.restore()
   }
   if(b.active&&(b.state==='fight'||b.state==='shift')){
     if(b.tea===17)porcelainShield(b,t)
     else carapace(b,t)
   }
   if(b.active&&b.state==='fight'&&(b.dealtCasts<4||b.shatter)){
     c.save();c.translate(b.x,b.y)
     // 护片随每一轮动作缩短。溢出弹在实际撞击方向反出白光，不把格挡显示成扣血。
     const locked=room(b)===0
     if(locked)for(let j=b.dealtCasts;j<4;j++){
       const a=PI*(1.11+j*.202)
       const q=j===b.dealtCasts&&b.cast?clamp(b.cast.age/castSpan(b)):0
       arc(0,0,rad+5,a,a+.49,'#04172d',6.5)
       arc(0,0,rad+5,a,a+.49,'#325571',3.5)
       arc(0,0,rad+5,a+.49*q,a+.49,b.guardFlash?white:lime,3.5)
       if(q>0)spark((rad+5)*cos(a+.49*q),(rad+5)*sin(a+.49*q),3)
     }
     if(b.guardFlash&&locked){
       c.save();c.rotate(b.guardAngle)
       const q=b.guardFlash/.16,r=rad-5+(1-q)*9
       c.globalAlpha*=q
       arc(0,0,r,-.59,.59,'#71ffe689',8)
       arc(0,0,r,-.43,.43,white,2)
       spark(r,0,8,cream)
       for(let j=-1;j<=1;j++){
         const s=1-q
         line(r+3+3*s,j*6,r+9+s*14,j*(9+s*14),lime,1+q)
         spark(r+10+s*14,j*(9+s*14),3+q,white)
       }
       c.restore()
     }
     if(b.shatter){
       const q=1-b.shatter/.32
       c.rotate(PI*(1.11+(b.dealtCasts-1)*.202));c.globalAlpha*=1-q
       for(let i=0;i<5;i++){
         const a=i*.114+q*(i-2)*.14,r=rad+4+q*(15+5*sin(i))
         spark(r*cos(a),r*sin(a),3+i%2*2,i%2?white:lime)
       }
     }
     c.restore()
   }
   if(serving)airborne(b,t)
 }
 // 认领联从茶会请帖上撕下，印章、折痕与内框一起断在纸边。
 function claimTicket(){
   c.translate(0,1.8);c.rotate(-.22);c.scale(-1,1)
   const paper=[[-20,-9],[-11,-18],[11,-18],[20,-9],[20,26],[15,23],[11,27],[4,23],[1,26],
     [-5,21],[-10,26],[-14,24],[-20,28]]
   // 穿过铜眼的绳子分前后两段，绳圈中央透出背景。
   const loop=[[0,-15],[-16,-30,-1,-39,6,-29],[8,-26,7,-23,4,-20]]
   path(loop,null,ink,6.8);path(loop,null,'#bd1e2a',4.2)
   path([[-3,-21],[-11,-33,2,-35,5,-28]],null,'#ff644a',2.3)
   path([[-5,-26],[-5,-29,-2,-31]],null,'#ffcf8d',1.2)
   path(paper,'#fff2c5',ink,3.4)
   c.save();c.clip()
   path([[-16,-13],[-16,19],[-10,23],[4,21],[9,24],[23,20],[23,32],[-23,32],[-23,-13]],'#ffbe4a',null)
   path([[18.6,20],[18.6,-8],[10,-16.6],[-9,-16.6]],null,white,1.6)
   path([[-16,27],[-16,-7],[-8,-14],[8,-14],[16,-7],[16,27]],null,'#d28833',1.15)
   arc(-13,15,10.6,-2.1,.97,'#c5772e6b',1.7)
   arc(-13,15,9,.58,1.63,'#bd622766',.9)
   dot(-5,3.5,1.1,'#b463246e');dot(-2,4.6,.6,'#b4632485')
   for(const d of [-1,1])line(d*9,-6,d*12,-6,'#b2582a',1.6)
   for(const [x,y,l] of [[-12,0,24],[-8,5,20],[-12,10,7],[-12,15,5]])line(x,y,x+l,y,'#844433',2.1)
   dot(7,19,11.5,'#ffebac','#b62428',1.7)
   dot(7,19,9.2,null,'#e65a30',.85)
   flower(7,19,.82)
   path([[21,26],[15,23],[11,27],[4,23],[1,26],[-5,21],[-10,26],[-14,24],[-21,28]],null,'#fff7d6',4)
   c.restore()
   path([...paper,paper[0]],null,ink,3.2)
   dot(0,-9,6.6,'#ffba16',ink,1.9);dot(0,-9,3.9,ink)
   arc(0,-9,5.1,.4,1.7,'#ef6811',1.2)
   const cord=[[.5,-10],[.5,-16,2,-22,6,-24]]
   path(cord,null,ink,6.2);path(cord,null,'#cb252d',3.8)
   path([[0,-12],[.6,-18,4,-22]],null,'#ff7552',1.5)
   spark(5,-12,3.5)
 }
 // 盖婶的旧门牌。虾须单独刻在朱漆上，缩小后仍能认出金边和弯成一团的房客。
 function shrimpPlate(){
   c.save();c.translate(10,20.5);c.rotate(.15)
   box(-16,-9,32,18,3.5,'#ffba16',ink,2.7)
   box(-13.6,-6.7,27.2,13,2.1,'#e5332b','#a91d30',1)
   line(-12,-7.5,9,-7.5,'#fff88c',.8)
   for(const x of [-14,14])dot(x,0,1.1,cream,'#803623',.6)
   line(-10,-1.7,-5,-1.7,cream,1.7);line(-10,1.9,-6.8,1.9,cream,1.4)
   path([[1,-2],[-.7,-4.8,-3.6,-5,-5.3,-3.7]],null,cream,.75)
   path([[1,-1.5],[-2,-2.5,-4,.4,-3.5,3.6]],null,cream,.75)
   path([[-.5,-2.7],[3.5,-4.6,6.9,-4.2,8.6,-2.1],[11.3,1.5,7.5,5.1,4.2,3.1],
     [8.1,3.1,8.3,.4,6.3,.3],[3.6,1.8,.9,.9,-.5,-2.7]],'#ffe688',null)
   path([[5.5,3.4],[2,5.3,.5,3.6],[1.9,2.9],[.5,1.7],[3.7,1.3,5.5,3.4]],'#ffda61',null)
   dot(2.3,-1.9,.84,ink)
   line(5.1,-3.8,5.9,.2,'#b32922',.72);line(7.9,-2.9,7.2,.1,'#b32922',.72)
   c.restore()
 }
 function teapotLid(){
   c.save();c.rotate(-.16)
   // 白釉穹顶、背光的足圈和波浪形描金口沿。
   oval(0,4,30,6.7,'#a91d30',ink,3)
   path([[-30,3],[-29,0,-26,-1,-24,-5],[-18,-22,18,-22,24,-5],[26,-1,29,0,30,3]],'#fff2c5',ink,3.1)
   path([[9,-14],[18,-11,22,-5,26,-.5],[19,.5,13,1],[18,-4,13,-11,9,-14]],'#ffd379',null)
   const vermilion='#d94525'
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     path([[4,-6],[8,-4,14,-3,15,-6],[16,-9,11,-9,11,-6]],null,vermilion,1.5)
     path([[15,-5],[18,-4,20,-4,22,-5]],null,vermilion,1.5)
     c.restore()
   }
   path([[-3,-7],[0,-10],[3,-7],[0,-4]],vermilion,null)
   dot(0,-7,1,cream)
   const rim=[[-29,3],[-23,-1,-14,7,-7,2.6],[-1,-1.4,1,-1.4,7,2.6],[14,7,23,-1,29,3]]
   for(const [w,k] of [[7.6,ink],[5.2,'#dd3820'],[2.8,'#ffbe1c']])path(rim,null,k,w)
   path([[-26,2.4],[-21,1,-15,5,-10,3.5]],null,cream,1.1)
   oval(-16,-10,5,1.5,white,null,1,-.56)
   oval(0,-14,8,2.6,'#ffba16',ink,1.6)
   box(-4.8,-23,9.6,9,1.6,'#ffba16',ink,1.6)
   line(-2.3,-19,-2.3,-15,cream,1.4)
   oval(0,-25.3,9.2,6.9,'#ef6811',ink,2.7)
   oval(-.6,-26.6,7.7,4.4,'#ffba16',null)
   oval(-3,-28,3.7,1.6,white,null,1,-.26)
   spark(6,-28,4)
   c.restore()
   shrimpPlate()
   dot(11,5.2,3.2,'#ffb513',ink,1.8);dot(11,5.2,1.5,ink)
   dot(11,13.9,2,'#fcc042',ink,1.4)
   oval(11,9.6,2.4,4.8,null,ink,3.4)
   oval(11,9.6,2.4,4.8,null,'#ffca4e',1.4)
   line(8.7,8,8.7,10,white,.8)
 }
 function relic(id,size=32){
   c.save();c.lineCap=c.lineJoin='round';c.scale(size/62,size/62)
   if(id==='claimTicket')claimTicket()
   else teapotLid()
   c.restore()
 }
 return {boss,cover,relic}
}
module.exports=create
module.exports.relic=(c,id,size)=>create(c).relic(id,size)
