'use strict'
// 沿用第一章 boss-art 的路径、笔宽、渐变、菱形灯芯和星芒。坐标单位为战斗画布像素。
function bossPen(c){
 const tau=2*Math.PI,ink='#041e36',white='#fffde4',sides=[-1,1]

 function paint(fill,edge,w){
   if(fill){c.fillStyle=fill;c.fill()}
   if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function dot(x,y,r,f,k,w=1){
   c.beginPath();c.arc(x,y,r,0,tau);paint(f,k,w)
 }
 function oval(x,y,rx,ry,f){
   c.save();c.translate(x,y);c.scale(rx,ry);dot(0,0,1,f);c.restore()
 }
 function plate(p,f,k,w=1){
   c.beginPath();c.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
   c.closePath();paint(f,k,w)
 }
 // 每段分别由终点、单控制点加终点、双控制点加终点表示。微信上无需 Path2D。
 function path(x,y,segments,f,k,w=1){
   c.beginPath();c.moveTo(x,y)
   for(const p of segments){
     if(p.length===2)c.lineTo(p[0],p[1])
     else if(p.length===4)c.quadraticCurveTo(p[0],p[1],p[2],p[3])
     else c.bezierCurveTo(p[0],p[1],p[2],p[3],p[4],p[5])
   }
   if(f)c.closePath()
   paint(f,k,w)
 }
 function gradient(y,h,a,b,d){
   const g=c.createLinearGradient(0,y,0,y+h)
   g.addColorStop(0,a)
   if(d)g.addColorStop(.54,b)
   g.addColorStop(1,d||b)
   return g
 }
 function glow(x,y,r,tint,intensity){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   const rgb=parseInt(tint.slice(1),16)
   g.addColorStop(0,tint);g.addColorStop(1,'rgba('+(rgb>>16)+','+((rgb>>8)&255)+','+(rgb&255)+',0)')
   c.save();c.globalAlpha*=Math.min(1,intensity);dot(x,y,r,g);c.restore()
 }
 function sparkle(x,y,r,k){
   plate([x,y-r,x+r*.2,y-r*.19,x+r*.72,y,x+r*.2,y+r*.19,x,y+r,x-r*.2,y+r*.19,x-r*.72,y,x-r*.2,y-r*.19],k)
 }
 function gem(x,y,r,k,d){
   plate([x,y-r,x+r*.73,y,x,y+r,x-r*.73,y],d,ink,2)
   plate([x,y-r*.85,x+r*.58,y,x,y+r*.52,x-r*.58,y],k)
   plate([x,y-r*.85,x,y,x-r*.58,y],white)
 }

 function pair(draw){for(const s of sides){c.save();c.scale(s,1);draw(s);c.restore()}}
 function layer(x,y,turn,draw){c.save();c.translate(x,y);c.rotate(turn);draw();c.restore()}
 function arc(x,y,r,a,b,k,w){c.beginPath();c.arc(x,y,r,a,b);paint(null,k,w)}
 return {ink,white,tau,path,plate,dot,oval,gem,sparkle,glow,gradient,pair,layer,arc}
}

// 盘缆鳗。实战中心在两只绞盘之间，头、胡须、尾鳍可单独摆动。
function drawReel(c,o){
 const {ink,white,tau,path,plate,dot,oval,gem,sparkle,glow,gradient,pair,layer,arc}=bossPen(c)
 const {sin,cos}=Math,t=o.t,hot=o.phase===2,wind=o.charge||0,pull=o.snap||0,loose=o.open||0,hit=o.hurt>.42
 const d=o.turn||1,breath=sin(t*3.6),sway=sin(t*2.3+.28)
 const rim=hot?'#ffb356':'#89f8cb',body=hot?'#00928f':'#12b8a1',shadow='#105273',light=hot?'#fff37d':'#50fff1'
 const hat=hot?'#ff8026':'#ffb733',chest=hot?'#f14334':'#ed7229',tip='#ffdd76',crown=hot?'#ce2c32':'#b54a29'
 c.save();c.lineCap=c.lineJoin='round'
 const lift=1.2*breath+wind*3-pull*4
 // 卷尾从左肩后绕回身前，末梢和胸口采用不同节拍。
 function tail(){
   const w=sin(4.8*t-.8),ty=5*w-8*wind+7*loose,tx=3*sway
   path(-12,11,[[-50,9,-56,33,-33,42],[-15,45,-10,36,-13,28],[-29,36,-33,24,-10,26]],shadow,ink,2.6)
   path(-42,25,[[-37,16,-30,15,-25,16]],null,body,2)
   layer(44+tx,27+ty,-.33+.2*w-.3*pull,()=>{
     path(-7,6,[[0,-11,13,-12],[10,-7,10,-3],[18,-6,21,-14],[21,-2,13,4],[7,10,-7,6]],body,ink,2.4)
     path(0,5,[[7,1,10,-6],[6,-3,1,-2]],rim)
     path(5,5,[[16,-3,19,-9],[16,1,10,4]],rim)
   })
   path(-44,24,[[-37,39,-5,38,18,34],[35,31,41+tx,25+ty,47+tx,26+ty],[51+tx,42+ty,18,53,-18,49],[-37,47,-47,36,-44,24]],gradient(29,21,rim,body,shadow),ink,2.5)
   path(-38,37,[[-18,51,28,46,40+tx,35+ty*.4],[23,48,-21,56,-38,37]],'#076779')
   path(-34,36,[[-25,40,-13,40]],null,rim,2)
   for(let j=0;j<3;j++){const x=4+j*10;plate([x,37-j,x+5,36-j*1.5,x+2,43-j*1.35],rim)}
 }
 function drum(s){
   const h=sin(4*t+s),n=wind*(s===d?1:.68),speed=t*1.48+n*5+pull*2-loose*3
   layer(44+2*pull,-2+h*2-4*n+3*loose,.18+h*.06,()=>{
     path(-19,-9,[[-15,-19,-3,-20],[0,-20],[0,19],[-10,17,-20,9]],chest,ink,2.4)
     for(let j=0;j<3;j++)path(-14+j*4,-13-j,[[j*4-10,0,-14+j*4,12+j]],null,tip,1.9)
     dot(3,-1,17.3,hit?white:gradient(-18,34,tip,hat,crown),ink,2.6)
     dot(3,-1,11.6,'#813f36',ink,2)
     layer(3,-1,speed,()=>{
       for(let i=0;i<3;i++){
         c.rotate(tau/3)
         plate([-2,-3,-4,-11,4,-11,2,-3],wind>.8?white:hat)
         arc(0,0,14.4,-2.03,-1.53,tip,2)
       }
       dot(0,0,5.6,ink);dot(0,0,3.2,n>.68?white:light)
     })
     arc(3,-1,14.5,-2.34,-1.78,white,1.75)
     dot(6,-15,1.18,white)
     if(n>.25){glow(3,-1,23,'#ff9938',.6*n);sparkle(3,-1,n*7,white)}
   })
 }
 function belt(){
   path(-24,12,[[-12,18,12,18,24,12],[21,26,0,32],[-21,26,-24,12]],'#e89746',ink,2)
   for(let j=0;j<2;j++)path(-12,21+j*5,[[0,25+j*5,12,21+j*5]],null,tip,2.2)
   if(loose>0){glow(0,22,25,'#ff7c26',.82*loose);gem(0,22,12,white,'#ff6133')}
   pair(s=>layer(13*loose,6*loose,.28*loose,()=>{
     path(0,13,[[15,13,26,8],[26,19,22,22],[12,26,0,26]],'#873d34',ink,2.3)
     path(3,16,[[16,16,24,12]],null,hat,2)
     dot(17,19,2.4,tip,ink,1.2)
     plate([0,9,11,19,0,30],hat,ink,1.8)
   }))
   if(loose<1){
     c.save();c.globalAlpha*=1-loose
     gem(0,20.5,8.1,wind>.65?white:hot?'#ff7645':light,hot?'#e12737':'#12749a')
     glow(0,19,13,light,.23+.53*wind);c.restore()
   }
 }
 function helmet(){
   path(-29,-23,[[-27,-39,-13,-45,1,-44],[16,-44,28,-37,29,-22]],hit?white:gradient(-44,23,'#ffdc72',hat,chest),ink,2.6)
   path(-23,-32,[[-18,-39,-9,-40]],null,'#fff3ae',2.5)
   dot(-24,-29,1.2,white)
   path(-7,-24,[[-10,-47,-4,-47],[2,-48,7,-46],[10,-41,7,-26]],hat,ink,2)
   plate([-4,-45,4,-45,5,-40,-4,-39],tip)
   for(let x of [14,20])plate([x,-33,x+3,-32,x+6,-26,x+3,-26],crown)
   path(-33,-24,[[-23,-29,-7,-26],[12,-23,31,-30,33,-22],[28,-18,3,-17],[-11,-16,-31,-20]],hat,ink,2.5)
   path(-27,-23,[[-18,-25,4,-21,19,-24]],null,tip,1.6)
   dot(-2,-28,9,ink)
   dot(-2,-28,6.3,wind>.72?white:light,'#13708a',1.5)
   dot(-4,-30,2.1,white)
   if(wind||hot){glow(-2,-28,19,'#ffdb75',.35+wind*.4);sparkle(-2,-28,7*wind,white)}
 }
 function whisker(s){
   const f=sin(t*4.3+s),y=7+4*f-7*wind+loose*5,x=34+2*f+pull*3
   const seg=[[18,2,22,y+5,x,y],[x+11,y-4,x+7,y-14,x+1,y-10],[x+11,y-11,x+7,y+4,x-1,y+5],[23,y+9,16,5,9,6]]
   path(9,6,seg,'#ffde81',ink,1.85)
   path(12,5,[[21,5,25,y+6,x,y+2]],null,white,1.45)
 }
 function head(){
   const blink=1-.92*Math.pow(Math.max(0,cos(1.7*t-1.83)),121)
   pair(s=>{
     layer(23,-9,-.1-.06*sin(t*4+s)+.28*wind,()=>{
       path(0,-8,[[10,-6,14,-11],[14,-2,8,0],[12,2],[7,8,0,8]],body,ink,2)
       path(2,0,[[7,1,11,-6]],null,rim,1.6)
     })
   })
   path(0,-29,[[24,-30,29,-22,31,-8],[38,3,22,14,10,15],[3,17,-4,17,-11,15],[-32,11,-36,1,-31,-10],[-27,-26,-19,-30,0,-29]],hit?white:gradient(-21,39,rim,body,'#087884'),ink,2.65)
   path(-26,-17,[[-19,-23,0,-15],[17,-21,26,-17],[26,-5,20,1,13,0],[5,-1,3,-4,0,-3],[-14,6,-25,0,-26,-17]],'#08273d',ink,2)
   pair(s=>{
     if(loose>.38){
       const x=13,y=-9
       path(x+8,y,[[x+8,y+10,x-7,y+9,x-7,y],[x-7,y-8,x+4,y-8,x+4,y],[x+4,y+4,x-2,y+4,x-2,y]],null,tip,2.25)
     }else layer(13,-9,.05*s,()=>{
       c.scale(1,blink)
       path(-10,-2,[[2,-4,10,-8],[9,7,0,7],[-7,7,-10,-2]],wind>.6?white:'#ffc34d')
       path(-9,-2,[[1,-4,9,-7],[2,1,-4,1]],white)
       oval(-1-d*s*1.05,.5,2.05,4.2,hot?'#c72c39':ink)
     })
     path(0,-13,[[14,-17,25,-20],[20,-13,4,-8],[0,-9]],shadow,ink,1.7)
     path(3,-12,[[15,-16,22,-17]],null,rim,1.7)
     for(let i=0;i<2;i++)dot(25+i*3,-1-i*3,1.45-i*.32,rim)
   })
   const m=loose*7+wind*2
   path(-13,5,[[1,8,14,3],[10,11+m,-7,12+m,-13,5]],'#07364a',ink,1.45)
   plate([-10,6,-5,7,-8,11+wind],white,ink,1.25)
   plate([6,6,11,5,9,10+loose],white,ink,1.25)
   pair(whisker)
   layer(-.5,0,-.053+.03*sway+.08*loose,helmet)
 }
 if(hot)glow(0,1,75,'#ff6938',.24+.06*breath)
 oval(2,38,49,10,'rgba(0,18,40,.4)')
 path(-22,1,[[-36,25,-9,43,13,36],[29,32,32,15,21,2]],body,ink,2.5)
 tail()
 pair(drum)
 layer(0,.46*lift,.024*sway,()=>{belt()})
 layer(1.1*sway+d*pull*3,lift,.035*sway+.14*loose-d*.08*pull,head)
 c.restore()
}

// 远处的诱灯和万响额前的星灯共享轮廓及灯芯。
function drawLamp(c,t,wind=0,beat=Math.sin(t*3.5),pen=bossPen(c)){
 const {glow,plate,sparkle,ink,white}=pen
 const bright=1+.08*beat+.18*wind
 c.save();c.scale(bright,bright)
 glow(0,0,24+wind*14,'#ff962c',.48+.14*beat+wind*.28)
 plate([0,-14,5,-5,15,0,5,5,0,15,-5,5,-15,0,-5,-5],'#ff9024',ink,2.2)
 plate([0,-11,4,-3,11,0,3,3,0,11,-3,3,-11,0,-4,-3],'#ffdf68')
 sparkle(0,0,7+wind*2,white)
 c.restore()
}
// 万响。背鳍、腮囊和下颌由吸水进度驱动；星灯与圆珠共用吊杆。
function drawEcho(c,o){
 const pen=bossPen(c)
 const {ink,white,tau,path,plate,dot,oval,gem,sparkle,glow,gradient,pair,layer,arc}=pen
 const {sin,cos}=Math,t=o.t,phase=o.phase,wind=o.charge||0,draw=o.inhale||0,spit=o.spit||0,pulse=o.pulse||0
 const hit=o.hurt>.39,hot=phase===3,beat=sin(t*(3.3+.2*phase)),wave=cos(3.72*t+.4)
 const colors=[
   ['#9affea','#399fcf','#364eac','#232367','#516de0','#5dfde3','#ffc261'],
   ['#f9cdff','#d974ff','#913eda','#462481','#b261fa','#ff80ea','#ffe179'],
   ['#fff2b6','#ffad56','#bc3656','#632154','#ef5052','#ffcb58','#fff483']
 ][o.stealth?0:phase-1]
 const [rim,skin,body,shade,fin,vein,eye]=colors
 const open=draw*(1-spit),lift=1.6*beat-2*draw+spit*3
 c.save();c.lineCap=c.lineJoin='round'
 // 尾鳍向外舒展，鳍尖的节拍稍晚，吸水时向前兜起。
 function flipper(s){
   const k=sin(t*3.6+s*.62),v=cos(t*3.6+s*.62)
   layer(43,4,-.07+.10*k-.21*open+.11*spit,()=>{
     const a=-34+v*5-open*9,b=26+k*4+open*7
     if(phase>1){
       path(0,-14,[[20,-20,27,a-12],[34,a+6,26,-12],[26,4,12,14]],shade,ink,2.5)
       path(9,-14,[[22,-21,27,a-9],[29,-22,20,-13]],vein)
       dot(27,a-12,3,rim,ink,1.55)
     }
     path(-3,-3,[[19,-13,31,-12,48,a],[53,a+17,46,-9],[56,-13+v*5],[56,4,43,11],
       [50,b-3],[35,b+7,23,b-1],[24,b+7+v*3],[6,b+3,1,16]],
       gradient(a,73,rim,fin,shade),ink,2.65)
     path(1,7,[[21,7,36,-8,47,a+4],[45,-12,33,1,26,3],[37,-1,47,-4,52,-9],[41,6,26,9,8,12]],body)
     path(4,2,[[33,-6,43,a+10]],null,rim,2.5)
     path(5,5,[[33,0,39,-10,46,a+1]],null,vein,1.6)
     path(13,11,[[36,5,45,7,53,-7+v*3]],null,rim,2.5)
     path(16,16,[[36,12,46,b-5],[31,15,18,21]],vein)
     dot(35,13,1.9,rim)
     if(hot){
       path(5,17,[[22,25,45,45+k*5],[23,42,9,34]],fin,ink,2.3)
       path(12,25,[[25,32,39,41+k*4]],null,vein,2)
     }
   })
   layer(24,37,.11*wave+.04*s,()=>{
     path(2,-2,[[15,10,39,15+7*k],[36,28,19,23],[23,30],[4,27,-3,10]],shade,ink,2.5)
     path(4,5,[[20,16,35,16+6*k],[19,20,6,13]],fin)
     path(8,8,[[17,15,28,16+4*k]],null,vein,1.8)
   })
 }
 function spine(s){
   const u=3*sin(t*4.18+s)+wind*5
   layer(14,-33,.07*wave,()=>{
     path(3,3,[[11,-15,28,-21-u],[27,-12,23,-8],[37,-12-u*.6],[34,-3,30,0],[43,-3],[39,13,23,17]],fin,ink,2.4)
     path(11,2,[[14,-10,25,-17-u],[23,-7,18,0]],vein)
     plate([24,1,34,-9-u*.5,29,1],rim)
   })
 }
 function shell(s){
   const r=1+draw*.17+spit*.19+sin(t*14+s)*.016+pulse*.1
   layer(51+3*draw,12+sin(t*3+s)*1.55,.09*wave+.10*s-.17*draw,()=>{
     c.scale(r,r)
     path(-12,-9,[[5,-21,18,-12,20,-3],[22,10,10,19,-7,17],[-20,14,-25,1,-12,-9]],shade,ink,2.55)
     path(-14,-3,[[-9,-16,7,-18,15,-9],[28,5,5,22,-11,12],[-5,12,-1,11,6,9],[-2,13,-18,10,-14,-3]],body)
     path(-15,2,[[-17,-10,1,-18,13,-10],[19,-6,19,0,17,4]],null,fin,4)
     path(14,6,[[10,15,-9,15,-12,6],[-17,-7,-1,-13,9,-6],[16,0,9,9,0,7],[-9,5,-5,-3,0,-3],[5,-3,6,3,1,3]],null,spit>.1?white:vein,2.5)
     path(-11,-8,[[-5,-15,5,-15]],null,rim,2.3)
     dot(-14,-3,1.6,rim)
     if(pulse+spit>0){glow(0,0,27,eye,.8*(pulse+spit));sparkle(0,0,(pulse+spit)*10,white)}
   })
 }
 function lantern(){
   // 围猎由判定层给出灯心，抵消眼眉和下颌动作，不让灯的准星跟随头部偏移。
   const a=o.lamp?o.lamp.x:4.7*sin(t*2.2+.3)-wind*2
   const b=o.lamp?o.lamp.y-lift:-65+sin(t*3.4)*2.6-2*wind+spit*3
   const fold=o.fold||0
   const bend=39+5*sin(t*2.4)+(a>0?32:-14)*fold
   const top=-91+fold*38,apex=fold?a+15:15
   const stem=[[bend,-66+fold*16,bend-4,top-2,apex,top],[a+5,top,a-1,top+5,a,b-10]]
   path(18,-39,stem,null,ink,8)
   if(!o.shadow){
     path(18,-39,stem,null,fin,3.8)
     path(17,-40,stem,null,rim,1.45)
     dot(a,b-11,3.4,eye,ink,1.65)
   }
   layer(a,b,.10*wave,()=>{
     if(o.out){gem(0,-4,6.8,'#625675','#302257');return}
     if(o.decoy){
       dot(0,0,10,'#7e58c9',ink,2.25)
       dot(-1,-1,7,'#d6adff')
       dot(-3,-4,2.2,white)
       return
     }
     drawLamp(c,t,wind,beat,pen)
   })
 }
 function brow(s){
   if(o.asleep){
     path(9,-14,[[19,-4,30,-10,34,-16]],null,'#96e2ec',2.9)
     return
   }
   const blink=1-.94*Math.pow(Math.max(0,cos(t*1.55-1.7)),134),squint=o.out?.3:o.ambush?1:blink
   const lift=wind*3+.45*beat+(s===1?1.8:-.8)
   glow(20,-13-3*open,wind>0?23:16,eye,.28+.26*wind)
   layer(20,-13-3*open,-.055*wind-.068*s,()=>{
     c.scale(1,squint)
     path(-13,-1,[[1,-5,12,-7,18,-12],[16,-5,16,-3],[12,9,-3,13,-13,-1]],wind>.5?white:eye)
     path(-11,-1,[[4,-4,13,-8],[11,0,0,3,-11,-1]],white)
     oval(-.5+s*.85,0,2.3,5.75,wind>.4?'#df3146':shade)
   })
   if(o.shadow){
     path(1,-20-3*open,[[22,-39-lift,39,-34-lift,46,-25-lift],[32,-28-lift,24,-20-lift,13,-17-3*open],[5,-14-3*open,1,-16-3*open]],'#061127',ink,1.4)
     return
   }
   path(1,-20-3*open,[[22,-39-lift,39,-34-lift,46,-25-lift],[32,-28-lift,24,-20-lift,13,-17-3*open],[5,-14-3*open,1,-16-3*open]],shade,ink,2.3)
   path(2,-21-3*open,[[23,-40-lift,37,-33-lift,43,-27-lift],[30,-32-lift,21,-23-lift,10,-20-3*open]],vein)
   path(9,-25-3*open,[[22,-34-lift,29,-33-lift]],null,rim,1.5)
   for(let j=0;j<3;j++)dot(34+j*4,-6-j*2.6,1.6-j*.19,rim)
 }
 // 潜行仍用同一个眼形、瞳孔、眉鳍和斑点，只隐藏面罩以外的轮廓。
 function face(){
   const back=o.stealth?gradient(-25,38,'#0b1642','#141638','rgba(14,21,57,0)'):gradient(-23,33,'#0b1642','#141638',shade)
   path(0,-20,[[23,-36,49,-32,48,-9],[46,2,35,7,27,9],[7,18,-12,16,-31,9],[-43,6,-51,-7,-44,-21],[-37,-31,-18,-31,0,-20]],back,o.stealth?null:ink,2.6)
   if(!o.stealth)pair(s=>{
     for(let j=0;j<2;j++)dot(9+j*9,-32-j*2,2.45-j*.78,rim)
   })
   pair(brow)
 }
 function jaw(){
   if(o.asleep){
     path(-25,13,[[-9,19,10,19,25,13]],null,ink,3)
     pair(()=>plate([13,16,21,14,17,22],white,ink,1.6))
     return
   }
   const upper=o.ambush?14-28*open:10-20*open+spit*3+1.4*beat
   const lower=o.ambush?23+33*open:32+17*open+3*spit+beat
   const corner=o.ambush?11+3*open:4+5*open,span=o.ambush?35+5*open:36+open*2
   if(!o.shadow){
   path(-span,corner,[[-17,upper+(upper-corner)*.38,17,upper+(upper-corner)*.38,span,corner],[38,lower-10,18,lower+3,1,lower],[-17,lower+1,-34,lower-9,-span,corner]],shade,ink,2.75)
   c.save()
   path(-span+3,corner+2,[[-16,upper+(upper-corner)*.38+2,16,upper+(upper-corner)*.38+2,span-2,corner],[32,lower-12,16,lower-3,0,lower-3],[-16,lower-3,-34,lower-12,-span+3,corner+2]],'#0a1535')
   c.clip()
   if(open>.05){
     const y=14+open*4
     oval(0,y,24,7+14*open,'#2c235c')
     oval(0,y,15,6+9*open,'#111534')
     for(let j=0;j<3;j++)layer(0,y,t*3+j*tau/3,()=>path(-1,-13,[[12,-10,12,4,4,5],[9,1,6,-9,-1,-13]],fin))
   }
   path(-18,lower-4,[[0,lower-14,16,lower-3],[1,lower+1]],'#9c4073')
   c.restore()
   }else if(o.ambush){
     const mouth=[[-17,upper+(upper-corner)*.38,17,upper+(upper-corner)*.38,span,corner],[38,lower-10,18,lower+3,1,lower],[-17,lower+1,-34,lower-9,-span,corner]]
     path(-span,corner,mouth,'#010419','#232654',4.4)
     path(-span,corner,mouth,null,'#6686b7',1.1)
     c.save()
     path(-span,corner,mouth,'#010419')
     c.clip()
     if(open>.08){
       oval(0,20,29,28*open,'#171640')
       oval(0,19,23,21*open,'#02071d')
       for(let j=0;j<3;j++)layer(0,20,t*4+j*tau/3,()=>{
         c.scale(open,open)
         path(-4,-21,[[19,-23,28,-4,16,10],[19,-7,13,-18,-4,-21]],'#343061')
       })
     }
     path(-20,lower-2,[[0,lower-12,21,lower-2],[0,lower+6]],'#522356')
     c.restore()
   }else{
     if(!open)return
     c.globalAlpha*=Math.min(1,open*2.4)
     path(-span,corner,[[-17,upper+(upper-corner)*.38,17,upper+(upper-corner)*.38,span,corner],[38,lower-10,18,lower+3,1,lower],[-17,lower+1,-34,lower-9,-span,corner]],'#01051a')
   }
   pair(s=>{
     for(let i=0;i<3;i++){
       let x=7+i*10,uy=upper+1+(corner-upper)*(x/35)**2,ly=lower-1-(lower-corner)*.63*(x/34)**2
       let fang=i===2?11:i===1?6:8
       if(o.ambush)fang*=.58+.61*open
       path(x-4.7,uy,[[x,uy+.5,x+4,uy-1.4],[x+4,uy+4,x-2,uy+fang+open*4],[x-1,uy+5,x-4.7,uy]],white,ink,1.25)
       const bottom=o.ambush?(i?5:3)+open*10:(i?11:7)+open*3
       if(i!==1)path(x-4.8,ly-1,[[x-2,ly-2,x-1,ly-bottom],[x+4,ly-3,x+4,ly-1],[x+1,ly+1,x-4.8,ly-1]],'#ffe4aa',ink,1.4)
     }
     if(!o.shadow)path(6,lower+3,[[20,lower+2,32,lower-11]],null,vein,2.3)
   })
 }
 // 开场底片只保留黑色剪影、星灯、眉眼和獠牙，透明区交给回忆场景绘制。
 if(o.shadow){
   const black=o.pass?'#01091c':o.ambush?gradient(-53,105,'#17284e','#03091e','#02071d'):'#040c20'
   pair(s=>{
     const k=sin(t*3.6+s*.62),v=cos(t*3.6+s*.62)
     layer(43,4,-.07+.10*k-.21*open,()=>{
       const a=-34+v*5-open*9,b=26+k*4+open*7
       path(-3,-3,[[19,-13,31,-12,48,a],[53,a+17,46,-9],[56,-13+v*5],[56,4,43,11],
         [50,b-3],[35,b+7,23,b-1],[24,b+7+v*3],[6,b+3,1,16]],black)
     })
     path(16,-32,[[25,-48,42,-54],[40,-40],[51,-44],[45,-18],[39,-9]],black)
   })
   layer(0,lift,0,()=>{
     const y=59+7*open+beat*2
     path(0,-47,[[45,-47,64,-21,64,9],[64,42,31,y,0,y],[-37,y,-64,38,-64,7],[-64,-25,-37,-47,0,-47]],black)
     if(o.pass){
       path(18,-39,[[39,-66,35,-93,15,-91],[4,-91,0,-86,0,-73]],null,black,7)
       sparkle(0,-65,15,black)
       return
     }
     if(!o.ambush)lantern()
     else if(o.lampFade>0){
       c.save();c.globalAlpha*=o.lampFade;lantern();c.restore()
     }
     if(o.ambush)layer(0,-4*open,0,()=>pair(brow))
     else pair(brow)
     jaw()
   })
   c.restore()
   return
 }
 if(o.stealth){
   layer(0,-52,0,()=>{
     for(let j=0;j<8;j++){const f=j/8;dot(-14*f,32*f,3.1-f*1.7,'#7367cf')}
     glow(0,0,43,'#ffcd52',.75+.15*sin(8*t))
     sparkle(0,0,14,'#ffcd52');sparkle(0,0,6,white)
   })
   layer(0,lift,0,face)
   c.restore()
   return
 }
 oval(3,50,67,14,'rgba(0,13,56,.33)')
 pair(flipper);pair(spine)
 layer(0,lift,0,()=>{
   lantern()
   const y=59+7*open+beat*2
   const skinG=c.createRadialGradient(-19,-42,0,0,-5,81)
   skinG.addColorStop(0,hit?white:rim);skinG.addColorStop(.4,hit?rim:skin)
   skinG.addColorStop(.81,body);skinG.addColorStop(1,shade)
   path(0,-47,[[45,-47,64,-21,64,9],[64,42,31,y,0,y],[-37,y,-64,38,-64,7],[-64,-25,-37,-47,0,-47]],skinG,hit?white:ink,3.1)
   path(-40,-25,[[-31,-39,-15,-41]],null,'rgba(255,255,255,.85)',3.7)
   dot(-45,-19,2.4,white)
   pair(s=>{
     path(1,-44,[[37,-43,54,-22,59,-7]],null,rim,2.05)
     path(12,-41,[[30,-34,37,-24],[39,-29,31,-37,12,-41]],'rgba(255,255,255,.24)')
     path(3,y-4,[[23,y-6,45,33],[36,y-6,3,y-4]],fin)
     for(let j=0;j<3;j++)dot(31+j*5,44-j*4.6+4*open,2.4-j*.4,rim)
     path(0,y-4,[[12,y-9,14,y-13],[8,y-12,0,y-10]],vein)
   })
   face()
   jaw()
   pair(shell)
 })
 c.restore()
}

// 画布原点是万响身体中心。灯心固定，便于第一人称快门对焦。
function drawShadow(c,t,amount){
 drawEcho(c,{t,phase:1,shadow:true,lamp:{x:0,y:-65},inhale:Math.max(0,Math.min(1,amount||0))})
}
module.exports={drawReel,drawEcho,drawShadow,drawLamp}
