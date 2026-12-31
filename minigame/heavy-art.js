'use strict'
// 货场和暖泉的两位大块头。造型按候选 L17、L07 拆成可活动的甲片、货架、
// 鱼鳍、烟囱和炉门。图鉴、实战、创作台缩略图都走同一画笔。
const {enemies:units}=require('./studio-stats')
const {gap,backTime,stoke,ventTime,blastAt,steamReach,steamAngle,coalTime,rushLength,cargoAngles}=require('./heavy-foes')
const {sin,cos,max,min,PI}=Math,tau=PI*2
const clamp=u=>min(1,max(0,u))
module.exports=function heavyArt(c,pen){
 const {dot,line,arc,contour:path,plate:poly,enamel:shade,shadow}=pen
 const ink='#091d34',hot='#fff9ca',gold='#ffd449',ice='#cffffe',coal='#342537'
 const paints=[['#ffad83','#ff4236','#a42539'],['#ffff89','#ffb919','#c96308'],['#7ee6ff','#2f91ff','#1541a6']]
 function oval(x,y,w,h,f,k,l=1){
   c.save();c.translate(x,y);c.scale(1,h/w);dot(0,0,w,f,k,l);c.restore()
 }
 function band(x,y,X,Y,k,w){line(x,y,X,Y,ink,w+1.6);line(x,y,X,Y,k,w)}
 function light(x,y,r,rgb){
   const g=c.createRadialGradient(x,y,.1,x,y,r)
   g.addColorStop(0,'rgba('+rgb+',.68)');g.addColorStop(1,'rgba('+rgb+',0)')
   dot(x,y,r,g)
 }
 function eye(x,y,r,facing){
   dot(x,y,r,shade(y-r,2*r,hot,'#ffd337','#ff8b14'),ink,1.6)
   const k=x+r*.27*facing
   dot(k,y-.38,r*.7,ink)
   dot(k-r*.15*facing,y-.78,r*.216,'#fff')
   dot(k+r*.22*facing,y+r*.18,.46,'#7cdfff')
   arc(x,y,r*.82,1.49,2.26,hot,.53)
 }
 function box(x,y,i,size,a){
   const [light,base,dark]=paints[i]
   c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
   poly([-8,-6.3,-6,-8,6,-8,8,-6,8,6,6,8,-6,8,-8,6],shade(-8,15,light,base,dark),ink,1.6)
   poly([-5.4,-5.4,5.4,-5.4,5.4,5.4,-5.4,5.4],dark)
   for(const d of [-1,1]){
     line(-5,d*5,5,-d*5,base,2.3)
     line(-5,d*5-.6,5,-d*5-.6,light,.56)
   }
   line(-5.3,-6.6,3,-6.6,hot,.9)
   for(const d of [-1,1])for(const v of [-1,1])dot(d*6.2,v*5.9,.56,hot)
   c.restore()
 }
 // 警示带和蒸汽扇形用世界坐标，角色缩放、抖动时仍贴合真实攻击范围。
 function lane(e){
   const q=clamp(1-e.wait/units[10].wind),w=e.r,stop=rushLength(e.range),reach=stop+w
   c.save();c.translate(e.x,e.y);c.rotate(e.angle)
   const g=c.createLinearGradient(22,0,reach,0)
   g.addColorStop(0,'rgba(255,104,29,.09)');g.addColorStop(1,'rgba(255,94,25,.33)')
   c.globalAlpha*=.64+.36*q
   c.beginPath();c.moveTo(0,-w);c.arc(stop,0,w,-PI/2,PI/2);c.lineTo(0,w);c.fillStyle=g;c.fill()
   arc(stop,0,w,-PI/2,PI/2,'#ff8751',1.6)
   for(const d of [-1,1]){
     line(0,d*w,stop,d*w,'#ff804c',1.8)
     line(0,d*w,stop*q,d*w,hot,2.4)
   }
   for(let i=0;i<3;i++){
     const v=(q+i/3)%1,x=w+v*stop-5
     poly([x-7,-13,x+3,0,x-7,13,x-1,13,x+9,0,x-1,-13],v<q?hot:gold,'#ad441f',1.2)
   }
   c.restore()
 }
 function signals(e){
   if(e.type===10&&e.state==='wind')lane(e)
   if(e.type===10&&(e.state==='rush'||e.state==='unload')){
     c.save();c.translate(e.x,e.y);c.rotate(e.angle)
     if(e.state==='rush')c.translate(max(0,e.wait*units[10].rush),0)
     for(let i=e.state==='rush'?0:3-e.rounds;i<3;i++){
       c.save();c.rotate(cargoAngles[i])
       const k=paints[i][0],x=e.r+16
       line(x-14,0,x+23,0,'#102136aa',6)
       line(x-14,0,x+23,0,k,3)
       poly([x+16,-7,x+29,0,x+16,7],k,ink,1.4)
       c.restore()
     }
     c.restore()
   }
   if(e.type===11&&e.state==='vent'){
     c.save();c.translate(e.x,e.y);c.rotate(e.angle);steam(e);c.restore()
   }
 }
 function hauler(e,t){
   const wind=e.state==='wind'?clamp(1-e.wait/units[10].wind):0
   const rush=e.state==='rush',trot=e.state==='reverse',brake=e.state==='unload'
   const back=trot?sin(PI*clamp(e.wait/backTime)):0
   const pitch=.07*sin(t*3)+wind*.17-(brake?.13:0)
   c.rotate((e.angle??PI/2)-PI/2)
   if(rush||trot)for(const d of [-1,1]){
     for(let z=0;z<4;z++){
       const a=(t*3+z*.25)%1,v=(rush?-1:1)*(15+a*30)
       line(d*(21-z*1.8),v,d*(21-z*1.8),v+(rush?-7:7),ice,1.3*(1-a)+.35)
     }
   }
   // 足爪和三角尾刺先画在壳下。刹车后脚压低，倒退前扬起尾刺。
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     for(let k=0;k<4;k++){
       const x=10+3.1*k,y=17-4*k
       const stride=(rush||trot?2.6:wind*2+.72)*sin(t*(rush?37:wind?27:7)+k*1.6+d)
       band(x-4,y-5,x+1+stride,y+2,'#da6138',3.5)
       poly([x-1+stride,y,x+4+stride,y+1,x+1+stride,y+5],gold,ink,1.25)
     }
     path(11,-16,[[24,-17,29,-10,29,6],[20,1],[9,-9]],shade(-15,18,'#ff8652','#bd472c','#692031'),ink,2)
     c.restore()
   }
   poly([-4,13,0,28+3*back,4,13],shade(13,13,'#e26836','#ffe18b','#fff6cb'),ink,1.9)
   line(0,17,0,23+3*back,hot,.8)
   oval(0,5,24,15,shade(-9,27,'#e76a30','#ae412c','#681e2d'),ink,1.8)
   // 车架与减震弹簧。
   for(const d of [-1,1]){
     band(d*16,-16,d*18,-3,'#6884a7',5)
     for(let j=0;j<4;j++)line(d*14,-15+2.4*j,d*19,-14+2.4*j,ice,1)
   }
   c.save();c.translate(0,-wind*2.3+(brake?1.9:0));c.rotate(pitch*.42)
   const count=brake?e.rounds:trot?0:3
   const rise=e.state==='rest'?clamp(1-e.wait/units[10].cool):1
   for(const [i,x,y] of [[0,0,-19],[2,-11,-11],[1,11,-11]]){
     if(i<3-count)continue
     const size=e.state==='rest'?clamp((rise-.32-.085*i)*5):1
     if(size>0)box(x,y+(1-size)*7-.6*sin(i+t*4),i,size*(i?.99:1.12),-.006*x+wind*.12)
   }
   for(const d of [-1,1]){
     band(d*11,-20,d*16,-5,'#a8c7da',3.8)
     line(d*10,-20,d*15,-5,ice,1.05)
     dot(d*13,-14,1.65,gold,ink,.8)
   }
   c.restore()
   // 上下两层甲片，中间的黄眼留出眉骨遮挡。
   c.save();c.translate(0,wind*2+(brake?-1.6:0))
   for(const d of [-1,1])eye(d*7.65,12.6,5.2,-d)
   const shell=shade(-8,24,hot,'#fa7936','#b32e27')
   path(-26,15,[[-25,-3,-15,-7,0,-9],[16,-8,26,-4,26,15],[17,8,10,5,0,11],[-9,5,-17,8,-26,15]],e.flash>.028?'#fff7e1':shell,ink,2)
   path(-23,11,[[-14,4,-9,3,0,8],[11,3,16,5,23,11]],null,'#ffbd66',1.4)
   path(-22,1,[[-17,-5,-10,-6,-3,-7]],null,hot,1.75)
   poly([-2.4,-7,0,8,2.4,-7],'#ffbe6b')
   for(const d of [-1,1]){
     line(d*2,11,d*12,7.5,ink,1.25)
     for(let j=0;j<2;j++){
       const x=d*(10+j*6)
       dot(x,1,1.85,'#a93221')
       dot(x,.42,1.63,wind>.4||brake?hot:'#ffbb65')
       dot(x-.38,-.14,.59,'#fff')
     }
     if(wind>.4||brake)light(d*13,0,8,'255,198,40')
   }
   c.restore()
   if(brake){
     const a=clamp(1-e.wait/gap)
     for(const d of [-1,1])for(let j=0;j<3;j++){
       const x=d*(17+14*a-j),y=14+7*j+sin(a*5)*3
       dot(x,y,2*(1-a)+.3,'#8adfff',ice,.7)
     }
   }
 }
 function steam(e){
   const elapsed=ventTime-e.wait
   const q=clamp((elapsed-blastAt)/(ventTime-blastAt))
   if(q<=0){
     const n=clamp(elapsed/blastAt)
     c.beginPath();c.moveTo(0,0);c.arc(0,0,steamReach,-steamAngle,steamAngle);c.closePath()
     c.fillStyle='rgba(255,117,52,'+(.13+.14*n)+')';c.fill()
     c.lineWidth=1.8;c.strokeStyle='#ff9661';c.stroke()
     arc(0,0,steamReach,-steamAngle,steamAngle*(2*n-1),hot,2.6)
     arc(0,0,44+(steamReach-44)*n,-steamAngle,steamAngle,'#ffefb699',1.6)
     return
   }
   c.save();c.globalAlpha*=1-q*q
   c.scale(steamReach/100,steamReach/100)
   const g=c.createLinearGradient(22,0,100,0)
   g.addColorStop(0,'#fff7ae');g.addColorStop(.7,'rgba(255,155,61,.28)');g.addColorStop(1,'rgba(255,169,58,0)')
   c.beginPath();c.moveTo(0,0);c.arc(0,0,100,-steamAngle,steamAngle);c.closePath();c.fillStyle=g;c.fill()
   for(let j=-3;j<=3;j++){
     const a=steamAngle*j/3
     c.save();c.rotate(a)
     const sweep=cos(j*2.1+q*6)
     path(22,0,[[44,12*sweep,53,-7*sweep,78,sweep]],null,'#fffad794',4)
     path(22,0,[[42,7*sweep,48,-12*sweep,70,sweep]],null,hot,1.25)
     for(let k=0;k<3;k++){
       const x=66+20*q+5*sin(j*5+k*3)+k*5,y=sweep*5+6*(k-1)
       const r=9+sin(j*3+k*2+q*8)*3
       dot(x,y,r,k?'rgba(255,255,221,.63)':'rgba(255,198,118,.6)')
       arc(x,y,r-.8,-1.2,.25,hot,1.05)
     }
     for(let k=0;k<2;k++)dot(87+17*q+3*k,8*sin(k+j*3+q*5),2.7-k,ice,hot,.5)
     c.restore()
   }
   c.restore()
 }
 function grouper(e,t){
   const wind=e.state==='wind'?clamp(1-e.wait/units[11].wind):0
   const firing=e.state==='kiln',open=e.state==='vent',rest=e.state==='rest'
   const vent=open?1:rest?clamp(e.wait*4):0
   const flash=e.flash>.028,glow=wind||firing||open
   const angle=e.angle??0
   c.rotate(angle);if(cos(angle)<0)c.scale(1,-1)
   const fin=shade(-10,23,'#ffef9b','#ff8a42','#c63630')
   // 尾鳍、腹鳍随游动单独摆动。
   c.save();c.translate(-17,2);c.rotate(sin(t*7)*.2)
   path(0,0,[[-13,-17,-18,-13,-14,1],[-17,17,-13,17,0,4]],fin,ink,1.85)
   for(const y of [-7,0,7])line(-4,2,-12,2+y,'#a93d32',1.32)
   path(-12,-8,[[-14,-4,-13,0,-13,4]],null,hot,1.1)
   c.restore()
   path(-14,9,[[-25,22,-12,21,-5,15]],fin,ink,1.9)
   // 每口烟囱先亮再缩。点火次序和三枚炭球的落点一一对应。
   for(let i=0;i<3;i++){
     const lit=wind>(.04+i*.32)||firing&&i>=3-e.rounds
     const bump=firing&&i===2-e.rounds?sin(clamp(e.wait/stoke)*PI):0
     const x=-12+i*10
     c.save();c.translate(x,-10);c.rotate(-.06*(2-i))
     const h=10+i*1.6+1.4*sin(t*3+i)-bump*4+(lit?1:0)
     const metal=shade(-h,h,'#5d7395','#283a56','#121f35')
     poly([-3.7,-h,3.7,-h,5,3,-5,3],metal,ink,1.5)
     for(let j=0;j<2;j++)line(-3.4,-h+4+j*3,3.4,-h+4+j*3,lit?hot:rest?'#7fd9f1':'#ff952c',2)
     oval(0,-h,4.4,2.5,'#7c86a2',ink,2.8)
     oval(0,-h,3.1,1.36,lit?hot:coal)
     line(-2.1,-h+1.65,1.2,-h+1.65,ice,.7)
     if(lit||rest){
       for(let n=0;n<3;n++){
         const u=(t*2.5+n/3)%1
         dot(2*sin(u*6+i),-h-u*9,1.5*(1-u)+.25,lit?'#ffcc58':'#70cef7',lit?hot:ice,.62)
       }
       if(lit)light(0,-h,10,'255,145,16')
     }
     c.restore()
   }
   const body=shade(-14,31,'#ffbf71','#ee5240','#96243d')
   path(-23,2,[[-16,-16,8,-23,21,-8],[32,10,21,20,3,18],[-12,18,-20,10,-23,2]],flash?hot:body,ink,2)
   path(-17,-4,[[-7,-14,5,-17,13,-13]],null,'#ffab6b',1.3)
   for(const [x,y,r] of [[-11,-5,2.8],[-16,3,2.2],[-10,8,2.2],[-5,2,1.1],[12,-11,1.5]]){
     dot(x,y,r,'#9c2837');arc(x,y,r,.7,1.95,'#ff9371',.8)
   }
   const cheek=shade(-12,31,'#ffa56c','#ff7860','#e44245')
   path(7,-13,[[-8,-7,-5,14,8,17],[26,20,29,1,20,-8],[16,-12,11,-13,7,-13]],flash?hot:cheek,'#962a38',1.2)
   eye(6,-4,5.3,1)
   path(0,-11,[[5,-8,9,-7,12,-6]],null,ink,2.1)
   path(0,-12,[[5,-12,10,-10,12,-7.8]],null,'#d73832',1.9)
   // 散热时侧鳍张开，发亮的鳃盖是反击窗口。
   c.save();c.translate(-5,10);c.rotate(.27*sin(t*6)-vent*.45)
   path(0,0,[[-8,2,-11,15,-5,13],[8,11,9,3,0,0]],fin,ink,1.7)
   line(1,4,-4,9,'#a9372d',1.3);line(-6,8,-5,6,hot,1)
   c.restore()
   for(let j=0;j<3;j++)line(1+j*2,6,3+j*2,10,vent?hot:'#b83630',1.3)
   if(vent)light(5,8,11,'255,217,90')
   c.save();c.translate(20+1.3*wind,6.8);c.scale(.98+vent*.1,.94+.06*sin(11*t)+vent*.12)
   const gate=shade(-9,18,'#d9edfc','#7791aa','#445174')
   poly([-10,-5,-6,-10,5,-10,10,-5,10,5,6,10,-6,10,-10,5],gate,ink,1.8)
   poly([-7,-4,-4,-7,4,-7,7,-4,7,4,4,7,-4,7,-7,4],rest?'#4d202c':shade(-7,12,glow?hot:'#ff7f13',glow?hot:'#ffca32','#ff530d'),coal,1.4)
   for(const d of [-1,1]){
     line(2.5*d+vent*4*d,-6,2.5*d+vent*4*d,6,coal,1.8)
     for(const f of [-1,1])dot(d*4,f*8.5,.9,ink)
   }
   line(-5,-9,2,-9,ice,.9)
   if(glow&&!rest)light(0,0,13,'255,161,16')
   c.restore()
 }
 function enemy(e,time){
   const t=e.freeze>0?0:time
   c.save();c.lineCap=c.lineJoin='round'
   // 原画笔半径固定，图鉴和工具栏无 r 时维持图标大小。
   const s=e.r?e.r/(e.type===10?25:26):1
   shadow(e.x,e.y+9*s,23*s,10*s)
   c.translate(e.x,e.y+sin(t*3+1)*1.1*s)
   c.scale(s,s)
   if(e.type===10)hauler(e,t)
   else grouper(e,t)
   if(e.freeze>0)dot(0,0,28,'rgba(118,247,255,.38)','#c7fff7',1.5)
   if(e.armorFlash>e.phase){
     c.rotate(e.angle)
     arc(0,0,29,-.91,.91,'#1c8bbb',3.2)
     arc(0,0,29,-.86,.86,ice,1.35)
     for(const a of [-.52,0,.52])line(31*cos(a),31*sin(a),35*cos(a),35*sin(a),hot,1.4)
   }
   c.restore()
 }
 function round(b,t){
   c.save();c.lineJoin=c.lineCap='round'
   if(b.cargo){
     const x=cos(b.a),y=sin(b.a)
     shadow(b.x,b.y,b.r+2,b.r*.54)
     for(const d of [-1,1]){
       const u=b.x-6*d*y,v=b.y+6*d*x
       line(u,v,u-19*x,v-19*y,ice,1.15)
       dot(u-24*x,v-24*y,.9,ice)
     }
     box(b.x,b.y,b.index,b.r/8.7,b.a+sin(t*17+b.index)*.19)
   }else{
     const u=clamp(1-b.life/coalTime)
     // 腾空时只绘制轨迹与落点。弹体本身没有碰撞，判定圈与落地半径一致。
     dot(b.x,b.y,b.r,'rgba(255,105,37,.20)','#ff7645',1.4)
     arc(b.x,b.y,b.r,-PI*.5,tau*u-PI*.5,hot,2)
     for(let j=0;j<6;j++){
       const a=t*3+j*2.4,r=b.r*(.96-.60*u),k=(t*3+j*.4)%1
       dot(b.x+r*cos(a),b.y+r*sin(a)-k*6,2.6-k*1.7,coal,'#f9ac50',.83)
     }
     for(let j=4;j>=0;j--){
       const v=max(0,u-j*.023)
       const height=sin(PI*v)
       const x=b.fromX+(b.x-b.fromX)*v+height*(b.index-1)*36,y=b.fromY+(b.y-b.fromY)*v-52*height
       if(j){dot(x,y,7-j,j%2?'#ffc72e':'#ff6c19');continue}
       light(x,y,23,'255,158,48')
       c.translate(x,y);c.rotate(4*t+b.index);c.scale(1.33,1.33)
       poly([-7,2,-5,-5,1,-7,7,-2,5,5,0,7,-5,5],coal,'#ffcd43',1.9)
       line(0,1,-5,-1,'#ff8f29',1.6)
       line(0,1,3,-4,'#ff6c19',1.6)
       line(0,1,3,4,'#ff8f29',1.45)
       dot(0,1,1.2,hot)
     }
   }
   c.restore()
 }
 return {enemy,round,signals}
}
