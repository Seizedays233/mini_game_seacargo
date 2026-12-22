'use strict'

// 只绘制首领本体与随身特效。动作只使用战斗时钟和状态进度，暂停时保持原姿势。
module.exports=function createBossArt(c){
 const tau=2*Math.PI,ink='#041e36',white='#fffde4',sides=[-1,1]
 const {sin,cos}=Math
 const ramp=(p,a,b)=>Math.min(1,Math.max(0,(p-a)/(b-a)))
 function ease(p,a,b){const q=ramp(p,a,b);return q*q*(3-2*q)}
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
   c.save();c.globalAlpha*=intensity;dot(x,y,r,g);c.restore()
 }
 function sparkle(x,y,r,k){
   plate([x,y-r,x+r*.2,y-r*.19,x+r*.72,y,x+r*.2,y+r*.19,x,y+r,x-r*.2,y+r*.19,x-r*.72,y,x-r*.2,y-r*.19],k)
 }
 function gem(x,y,r,k,d){
   plate([x,y-r,x+r*.73,y,x,y+r,x-r*.73,y],d,ink,2)
   plate([x,y-r*.85,x+r*.58,y,x,y+r*.52,x-r*.58,y],k)
   plate([x,y-r*.85,x,y,x-r*.58,y],white)
 }
 function leg(i,t,s,red,drop){
   const a=sin(8*t+i*2+s),x=24-5*i,y=8+6*i
   c.save();c.translate(x+drop*(15+i*8),y+drop*(drop*65-18-i*12))
   c.rotate(i*.27-.06+a*.09+drop*(3+i))
   plate([-8,1,7,-4,20,-1,18,6,5,8],red,ink,2)
   plate([3,-2,14,-2,17,0,6,2],'#ffb460')
   c.translate(17,2);c.rotate(-a*.19)
   path(-4,1,[[0,-6,5,-1],[13,9,10,16],[5,10,-3,7]],'#a82c29',ink,2)
   plate([5,1,9,9,9,12,3,5],'#ffbc66')
   dot(0,1,3.5,'#fa632e',ink,1.4);dot(-1,0,1.3,'#ffe797')
   c.restore()
 }
 // 外钳与内钳共用一个根关节。口缘切面在张开时显露。
 function claw(t,s,hot,wind,show,drop,hit,pose){
   const f=sin(t*4.7+s),open=.09+.07*cos(t*5+s)+wind*(.43+.05*sin(t*21))
   c.save()
   c.translate(43+44*drop+4*show,-3+f*2-wind*7-show*7+drop*(148*drop-108))
   if(pose){c.translate(pose.x,pose.y);c.rotate(pose.turn);c.scale(pose.size,pose.size)}
   c.rotate(.13+f*.11+.22*wind+drop*5.6)
   dot(-1,4,10,'#883037',ink,2)
   c.save();c.translate(0,-2);c.rotate(-open)
   path(-9,3,[[-20,-9,-14,-26],[-11,-31,-7,-32],[-9,-24,-4,-22],[-7,-17,-2,-16],[-6,-11,5,-5]],hit?white:'#ef4934',ink,2.2)
   path(-13,-11,[[-16,-21,-10,-28],[-12,-21,-8,-19],[-10,-13]],'#ffd77b')
   c.restore()
   path(-13,0,[[-17,-8,-10,-13],[-8,-15,-4,-15],[-7,-19],[-2,-20],[-4,-25],[0,-25],[0,-32,-7,-37],
     [6,-35,11,-25],[13,-20],[16,-21],[15,-13],[18,-14],[17,3,9,8],[0,15,-13,8]],
     hit?'#fff3bd':gradient(-34,45,hot?'#ff9a37':'#ffb844',hot?'#f42642':'#ff5524','#a21b33'),ink,2.4)
   path(-6,-36,[[9,-31,9,-12],[6,-17,0,-16],[-2,-18],[2,-21],[1,-26],[3,-27]],wind?white:'#ffdc79')
   path(-12,-4,[[0,7,14,-7],[13,6,5,7],[-6,10,-12,4]],'#af2631')
   path(-9,-9,[[-3,-14,3,-12]],null,'#fff29f',2.4)
   plate([-9,0,-2,3,10,-1,4,6,-4,6],'#ffab36')
   dot(6,-10,1.25,white);dot(10,-6,1.6,'#ffea85')
   if(wind){glow(-6,-22,23,'#ff9a34',.8*wind);sparkle(-4,-19,(6+2*f)*wind,white)}
   c.restore()
 }
 function antler(t,hot){
   const coral=gradient(-40,22,hot?'#fff480':'#ffcd72','#ff6643','#b52637')
   path(10,-19,[[17,-27,15,-34],[13,-39,18,-40],[22,-40,21,-33],[21,-30,24,-31],
     [27,-31,26,-35],[25,-38,29,-38],[33,-37,31,-30],[30,-27,24,-26],[20,-26,21,-23],
     [26,-22,30,-25],[36,-28,35,-22],[33,-18,24,-18],[21,-14]],coral,ink,1.9)
   path(16,-26,[[19,-30,18,-36]],null,'#fff6b3',1.5)
   if(hot)sparkle(18,-38,4+sin(t*9),white)
 }
 // 左右两片背甲分开脱落，保留完整的珊瑚枝与肩刺。
 function carapace(t,hot,split,hit){
   c.save();c.translate(45*split,split*(164*split-113));c.rotate(split*3.7)
   c.save();c.translate(-4,0);c.scale(.95,1.17);antler(t,hot);c.restore()
   const shell=gradient(-27,54,'#ffb742',hot?'#e32645':'#f34f26','#8c1931')
   path(-.6,-28,[[18,-29,26,-19],[35,-22],[32,-13],[39,-12],[33,-6],[35,5],[30,13,22,21],[10,26,-.6,27]],
     hit?'#ffedb7':shell,ink,2.4)
   plate([15,-17,32,-20,26,-12,34,-11,28,-6,30,4,21,15,18,9,21,-4],hot?'#a41e42':'#be3724')
   plate([24,-17,32,-20,27,-15],'#ffe183')
   path(1,-25,[[14,-26,21,-20]],null,'#ffe08c',2)
   plate([20,14,31,5,26,14,19,20,9,22],'#ff8735')
   for(let i=0;i<3;i++)dot(21+i*3,9-i*2,1.5-i*.25,'#ffe278')
   if(hot||split>0)path(24,-17,[[20,-12],[23,-9],[18,-6],[23,-6]],null,'#fff097',1.5)
   c.restore()
 }
 // 抬腕量与挥击量只驱动关节，不改变实际碰撞位置。
 function armPose(move,s,p,k,rage){
   let x=0,y=0,turn=0,size=1,light=p+k
   if(move==='claw'){
     if(s<0){
       x=6*p+8*k;y=-19*p+19*k;turn=-.38*p+1.75*k;size+=.3*p+.14*k
     }else{
       y=13*p;x=-6*p;turn=.36*p;light*=.22
     }
   }else if(move==='double'){
     x=8*p-8*k;y=-15*p+23*k;turn=.15*p+2.4*k;size+=.22*p+.16*k
   }else if(move==='fan'){
     x=14*p+6*k;y=20*p+12*k;turn=1.04*p+1.72*k
   }else if(move==='ring'){
     x=-17*p+10*k;y=24*p;turn=-.31*p+.96*k;size-=.18*p
   }
   return {x,y,turn,size,light:Math.min(1,light+.6*rage)}
 }
 function surge(t,show,rage){
   const heat='#ff3d47'
   glow(0,0,86,heat,.55+.17*sin(8*t)+show*.22)
   for(let i=0;i<10;i++){
     const k=(i*.61+t*.79)%1
     const x=(i%2?1:-1)*(22+27*sin(i*6.7)+9*k),y=-16-51*k+5*sin(i)
     sparkle(x,y,(3+i%4)*sin(k*Math.PI),i%3?'#ff8749':white)
   }
   if(!rage)return
   c.save();c.globalAlpha*=show
   const r=44+rage*78
   for(const s of sides){
     c.save();c.scale(s,1)
     path(26,-12,[[r*.72,-r*.45],[r*.71,-r*.28],[r*.95,-r*.48]],null,'#ff4541',6)
     c.strokeStyle=white;c.lineWidth=1.5;c.stroke()
     c.restore()
   }
   dot(0,0,r,null,'#ff8749',5*show)
   c.restore()
 }
 function crab(b,t,d,show){
   const hot=b.phase>1,p=b.prep>0&&b.prepare?ease(1-b.prep/b.prepare,0,.9):0
   const k=ease(b.strike||0,0,1),wind=Math.max(p,k),hit=b.flash>.043&&!d
   const shift=b.state==='shift'?b.progress:0,move=b.move
   const release=k*ease(k,.64,1)
   const left=armPose(move,-1,p+release,k-release,show),right=armPose(move,1,p+release,k-release,show)
   const split=ramp(d,.27,.93),drop=ramp(d,.13,.79),sink=ramp(d,.35,.92)
   const shake=sin(d*116)*sin(Math.PI*ramp(d,0,.4))
   const red=hit?'#ffbd73':hot?'#ff3352':'#f35e2e',lift=sin(t*4)*1.2
   c.save()
   c.translate(shake*2+show*sin(61*t)*2,lift-3*show);c.rotate(.04*shake)
   c.globalAlpha*=1-ease(d,.58,.94)
   if(hot)surge(t,show,shift)
   if(move==='claw')c.rotate(.16*p-.19*k)
   if(move==='double')c.translate(0,-6*p+7*k)
   if(move==='fan')c.scale(1+.12*p-.08*k,1-.13*p+.09*k)
   if(move==='ring'&&wind){
     // 旋身时收钳，出手时释放刺环。旋转整周后朝向复原。
     c.rotate(-.34*p-.34*k+tau*(1-k))
     c.scale(1-.1*p,1-.1*p)
     for(let i=0;i<11;i++){
       const a=t*1.45+tau*i/11,r=48+16*k
       c.save();c.rotate(a);c.translate(r,0);c.scale(wind,wind)
       plate([-7,0,0,-4,9,0,0,4],hot?'#ff2852':'#ff8c23','#ffe994',1.3)
       dot(0,0,2,white);c.restore()
     }
   }
   oval(2,21,49,13,'rgba(0,18,40,.4)')
   for(const s of sides){
     c.save();c.scale(s,1)
     for(let i=2;i>=0;i--)leg(i,t,s,red,sink)
     if(drop<.75){
       const arm=s<0?left:right
       path(17,8,[[33+arm.x*.55,24+arm.y*.25,45+arm.x,1+arm.y-7*arm.light]],null,ink,13)
       c.strokeStyle=red;c.lineWidth=9;c.stroke()
     }
     c.restore()
   }
   if(sink<.97){
     c.save();c.translate(0,80*sink*sink);c.scale(1-sink*.5,1-sink*.75)
     dot(0,3,23,'#123b50',ink,2.5)
     for(let i=0;i<3;i++)path(-16,9+i*5,[[0,17+i*5,16,9+i*5]],null,'#68a6ad',2)
     c.restore()
   }
   for(const s of sides){
     c.save();c.scale(s,1);carapace(t,hot,split,hit);c.restore()
   }
   c.save();c.globalAlpha*=1-ease(d,.28,.43)
   // 前额的冠脊连接眼罩，中央熔珠在出手时闪亮。
   plate([-17,-19,-10,-29,-5,-25,0,-36,5,-25,10,-29,17,-19,0,-13],'#f49324',ink,2)
   plate([-16,-19,-9,-26,-6,-21,0,-32,5,-21,10,-26,15,-19,0,-16],'#ffdf72')
   gem(0,-23,5.7,wind?white:'#4dfcdf','#1689ac')
   path(-24,-13,[[-19,-21,-10,-16],[0,-10,10,-16],[19,-21,24,-13],[27,3,17,6],[0,11,-17,6],[-27,3,-24,-13]],'#08273d',ink,2.3)
   for(const s of sides){
     c.save();c.scale(s,1)
     path(2,-7,[[11,-10,21,-14],[24,0,13,2],[7,3,2,-7]],wind?white:'#ffbe3b','#b54723',1.5)
     path(6,-7,[[13,-9,19,-12],[18,-5,11,-4]],white)
     oval(11,-5,2.25,4,hot?'#df202b':ink)
     plate([0,-12,12,-20,25,-18,20,-12,3,-6,0,-7],hit?white:'#ef462b',ink,1.7)
     plate([1,-12,14,-19,24,-18,12,-15,5,-10],'#ffba56')
     plate([3,10,14,6,21,9,12,18,4,16],'#a32923',ink,1.6)
     plate([9,10,16,8,13,15,8,19,10,14],'#fff1b1')
     c.restore()
   }
   plate([-5,3,0,1,5,3,0,7],red,ink,1.5)
   c.restore()
   for(const s of sides){
     c.save();c.scale(s,1)
     const arm=s<0?left:right
     claw(t,s,hot,arm.light,show,drop,hit,arm)
     if(move==='fan'&&wind){
       c.save();c.globalAlpha*=wind
       const x=58+12*p,y=6+13*p
       glow(x,y,23,'#ff7452',.95)
       for(let i=-1;i<=1;i++){
         c.save();c.translate(x,y);c.rotate(i*.5+.25)
         plate([-3,0,0,4,16+4*k,0,0,-4],'#ff6741','#ffe28e',1.4)
         c.restore()
       }
       sparkle(x,y,8,white);c.restore()
     }
     c.restore()
   }
   c.restore()
   const core=1-ease(d,.48,.64)
   if(core>0){
     c.save();c.translate(0,(1-ease(d,.24,.47))*(18+lift-3*show))
     const size=(1+1.1*ease(d,.22,.48))*core
     c.scale(size,size)
     gem(0,0,hot?11:9,wind?'#ffdf72':hot?'#ff5b35':'#43ffef',hot?'#ca1f47':'#1c789d')
     glow(0,0,18,wind||hot?'#ff9e3d':'#36fcff',.38+.18*sin(6*t)+.38*split)
     c.restore()
   }
   if(d>0)shatter(d)
 }
 function shatter(d){
   const p=ramp(d,.27,.98),burst=ramp(d,.46,.87)
   if(!p)return
   c.save();c.globalAlpha*=1-ease(p,.62,1)
   for(let i=0;i<19;i++){
     const a=i*2.4,r=11+(39+(i*37)%44)*p
     c.save();c.translate(cos(a)*r,sin(a)*r+84*p*p-31*p);c.rotate(a+7*p)
     const size=(.45+i%4*.19)*(1-p*.6)
     c.scale(size,size)
     plate([-4,-3,1,-6,6,-1,3,5,-3,4],i%3?'#fa602d':'#ffca55',ink,1.5)
     plate([-4,-3,1,-6,5,-1,0,-2],'#fff0ab')
     c.restore()
   }
   c.restore()
   if(burst>0&&burst<1){
     c.save();c.globalAlpha*=1-burst
     dot(0,0,67*Math.sqrt(burst),null,'#ffcb67',7*(1-burst))
     glow(0,0,85,'#ffab38',1)
     sparkle(0,0,40*sin(Math.PI*Math.sqrt(burst)),white)
     c.restore()
   }
 }

 // 伞盖、腕足、光脉和灯芯分色。转阶段后连同冠鳍的数量和舒展幅度一起变化。
 const colors=[
   {rim:'#a6fbff',bell:'#599afb',body:'#5943c9',shade:'#302481',arm:'#806bed',vein:'#54faff',heart:'#ffc386'},
   {rim:'#f9cdff',bell:'#d974ff',body:'#913eda',shade:'#462481',arm:'#b261fa',vein:'#ff80ea',heart:'#7afaff'},
   {rim:'#fff2b6',bell:'#ff7c78',body:'#e13284',shade:'#7d1b67',arm:'#ed478d',vein:'#ffb84e',heart:'#ffe477'}
 ]
 // 预备动作只改变灯母本体。触腕抬起、张开、偏转的幅度与对应的蓄力特效共用一组参数。
 const poses={
   '扇形弹幕':['fan',14,15,0], '交错弹幕':['fan',8,27,12], '暴雨':['fan',4,28,0],
   '落雷':['arc',-28,30,0], '连环落雷':['arc',-23,34,15],
   '雷幕':['arc',0,32,0], '雷狱':['arc',-10,38,0],
   '星环':['orbit',0,-17,0], '双重星环':['orbit',6,-23,0], '螺旋弹幕':['orbit',4,-15,22],
   '触须横扫':['sweep',8,-2,46], '追猎':['hunt',-29,28,0]
 }
 // 蓄力只在头冠和触须之间导电，不向玩家位置画预瞄。
 function current(x,y,u,v,t,k,col){
   const dx=u-x,dy=v-y,z=1/Math.max(1,Math.hypot(dx,dy))
   c.beginPath();c.moveTo(x,y)
   for(let j=1;j<8;j++){
     const a=j/8,w=(sin(j*37+t*20)*4+cos(j*12-t*32)*3)*sin(Math.PI*a)
     c.lineTo(x+dx*a-w*dy*z,y+dy*a+w*dx*z)
   }
   c.lineTo(u,v)
   paint(null,col,2.4+2*k);paint(null,white,1.45)
 }
 // 腕足从伞缘连续伸出。两段曲线的交界处共切线，保证随波摆动时没有折角。
 function tendril(i,t,s,p,phase,wind,show,curl,pose,k){
   const wave=t*(2.5+phase*.24)+i*1.76+s*.7
   const a=sin(wave),f=sin(wave-1.5),v=sin(wave-2.8)
   const spread=show*9+wind*6+phase*1.4
   const reach=pose?k*(pose[1]-s*pose[3]*.35):0
   const lift=pose?k*(pose[2]+s*pose[3]):0
   const x=[73,98,95][i]+spread+v*(i===2?8:6)+reach
   const y=[-78,-52,6][i]+f*8-7*wind-show*10-lift
   const mx=[71,88,72][i]+spread*.4+f*6+reach*.55,my=[-22,-7,38][i]+a*6-.43*lift
   const tx=i===2?19:9*a,ty=i===2?f*9:-22
   const w=i===1?6:3
   c.save()
   c.translate(34,24);c.scale(1-.98*curl,1-.98*curl);c.translate(-34,-24)
   path(31,23,[
     [63,29+a*12,mx-tx,my-ty,mx,my],
     [mx+tx,my+ty,i===2?x+19:x-17*a,y+(i===2?8:17),x,y]
   ],null,ink,w+4)
   c.strokeStyle=i===1?p.arm:p.shade;c.lineWidth=w+1;c.stroke()
   c.strokeStyle=i===1?p.rim:p.vein;c.lineWidth=i===1?1.9:1.25;c.stroke()
   if(i===1){
     dot(mx,my,5.3,p.body,ink,1.6);dot(mx,my,2.7,p.vein)
     dot(x,y,7,p.shade,ink,1.7)
     dot(x,y,5,wind?white:p.heart,p.rim,1)
     dot(x-1.2,y-2,1.7,white)
     glow(x,y,wind?22:15,wind?'#ffaa48':p.heart,.5)
     if(k>0&&pose[0]==='arc'){
       c.save();c.globalAlpha*=k
       current(x,y,0,-75-6*phase,t+s,k,p.vein)
       sparkle(x,y,7+4*k,white)
       c.restore()
     }else if(k>0&&pose[0]==='sweep'){
       c.save();c.globalAlpha*=k
       path(x,y,[[x+29,y+26,x+12,y+55]],null,p.vein,3)
       path(x+5,y-3,[[x+36,y+16,x+20,y+51]],null,white,1.6)
       c.restore()
     }
   }else{
     dot(x,y,3.1,p.vein,ink,1.1)
     dot(x-.6,y-.6,1.4,white)
   }
   c.restore()
 }
 function ribbon(i,t,s,p,curl){
   const a=sin(t*3.2+i+s),f=cos(t*3.2+i+s)
   const y=66-i*6+a*6,x=9+i*20+f*10
   c.save();c.translate(0,19);c.scale(1,1-curl*.98);c.translate(0,-19)
   c.translate(i*13+7,0)
   const m=x-13*i-7
   path(-8,15,[[5,39,-17+f*9,48,m,y],[m-6,y-11,m+11+a*8,y-16,10,33],[9,16]],
     gradient(21,45,p.shade,p.arm,p.rim),ink,2.1)
   path(2,32,[[8+a*6,43,m-6,y-10,m,y-2]],null,p.vein,1.8)
   c.restore()
 }
 // 背鳍在阶段变化时向外舒张。主灯和眼睛始终留在可命中的伞盖内。
 function fin(t,p,phase,wind,show){
   c.save()
   c.translate(33,-30);c.rotate(show*.2+wind*.09+.04*sin(t*3))
   if(phase===3){
     path(7,22,[[32,12,45,-18],[45,8,32,15],[42,12],[36,23,21,27]],p.arm,ink,2.3)
     path(19,20,[[37,8,43,-11]],null,p.rim,1.7)
     path(22,22,[[35,9,43,-6],[40,5,30,13],[37,15]],p.vein)
   }
   if(phase>1){
     path(-4,1,[[16,-12,22,-39],[31,-22,23,-6],[33,-13],[27,3,12,8]],p.shade,ink,2.2)
     path(0,3,[[18,-9,22,-33],[25,-17,17,-4],[28,-8],[20,2,12,5]],p.vein)
     dot(22,-39,3.2,p.rim,ink,1.3)
   }
   c.restore()
 }
 function tiara(t,p,phase,wind,show){
   const h=6*(phase-1)+show*8+wind*4
   c.save();c.translate(0,-8)
   const brass=gradient(-75,28,'#fff3ae','#ffbe49','#dc6d32')
   for(const s of sides){
     c.save();c.scale(s,1)
     path(2,-45,[[15,-52,24+h*.4,-66-h*.4],[25,-53,18,-45],[31,-51],[30,-40,18,-37]],
       brass,ink,2.4)
     path(8,-44,[[17,-49,22+h*.4,-61-h*.4],[21,-53,16,-45]],p.shade)
     dot(24+h*.4,-66-h*.4,3.4,p.heart,ink,1.4);dot(23+h*.4,-67-h*.4,1.2,white)
     c.restore()
   }
   const top=-73-h
   plate([-15,-45,-6,-62,0,top,6,-62,15,-45,0,-39],brass,ink,2.4)
   gem(0,(top-46)/2,(-46-top)*.41,p.heart,p.body)
   sparkle(0,top+1,4+sin(5*t),white)
   c.restore()
 }
 function bell(t,p,wind,hit,show,blink){
   const dome=c.createRadialGradient(-17,-42,0,0,-6,73)
   dome.addColorStop(0,hit?white:p.rim);dome.addColorStop(.37,hit?p.rim:p.bell)
   dome.addColorStop(.79,hit?p.bell:p.body);dome.addColorStop(1,p.shade)
   path(0,-56,[[42,-56,64,-26,68,3],[70,16,57,23],[35,34,-35,34,-57,23],
     [-70,16,-68,3],[-64,-26,-42,-56,0,-56]],dome,hit?white:ink,3)
   // 透亮的胶质伞盖、放射水管和两边的翘角。
   for(const s of sides){
     c.save();c.scale(s,1)
     path(8,-51,[[29,-37,41,-17,48,8],[55,15],[53,-9,41,-43,8,-51]],'rgba(255,252,255,.17)')
     path(19,-49,[[37,-39,54,-12,53,9]],null,p.rim,1.5)
     path(2,-53,[[36,-52,60,-29,65,2]],null,p.rim,2.3)
     path(1,-51,[[9,-45,13,-38,17,-21]],null,'rgba(255,255,255,.42)',1.4)
     for(let i=0;i<3;i++){
       const x=29+i*8,y=-27+i*7
       dot(x,y,3.7-i*.7,p.body);dot(x-.4,y-.35,2.7-i*.65,p.rim)
     }
     // 外侧伞瓣在收缩时向上翘，内缘压住短腕的根部。
     path(29,0,[[49,7,64,-3,66,-10],[70,4,77,5],[75,21,59,23],[53,36,37,29],[23,30,17,17]],
       gradient(0,32,p.body,p.arm,p.shade),ink,2.4)
     path(39,19,[[52,26,58,13],[65,15,73,7]],null,p.vein,3)
     path(52,7,[[61,6,64,1]],null,p.rim,2.5)
     dot(47,16,2,white)
     c.restore()
   }
   path(-42,-27,[[-36,-39,-21,-42]],null,'rgba(255,255,255,.86)',4.1)
   dot(-47,-21,2.3,white)
   // 暗色面罩是小水母的特征。中央灯芯和双眼分开蓄光。
   path(0,-11,[[29,-29,50,-13,44,13],[41,32,17,37],[0,46,-17,37],
     [-41,32,-44,13],[-50,-13,-29,-29,0,-11]],
     gradient(-15,58,'#0b1642','#131439',p.shade),ink,3)
   for(const s of sides){
     c.save();c.scale(s,1)
     path(0,-12,[[18,-24,35,-22,47,-10],[34,-14,28,-9,22,-7],[9,0,0,-6]],p.shade,ink,2)
     path(0,-14,[[20,-27,34,-22,46,-12],[30,-20,21,-11,9,-9]],p.vein)
     path(6,-15,[[22,-25,33,-20]],null,p.rim,1.8)
     const lamp=wind?'#ff964c':p.heart
     glow(19,6,wind?24:17,lamp,wind ? .78 : .38)
     c.save();c.translate(19,6);c.scale(1,blink)
     path(-12,0,[[-2,-3,9,-6,16,-12],[13,-9,12,-6],[17,-8],[13,-5,11,-2],[7,10,-6,10,-12,0]],lamp)
     path(-9,1,[[0,-1,9,-5],[4,4,-4,5]],white)
     oval(-.5,1,1.9,5,wind?'#dd2638':p.shade)
     c.restore()
     path(12,25,[[33,22,42,10],[36,28,19,32]],p.body)
     path(12,30,[[32,26,38,18]],null,p.vein,2.6)
     for(let i=0;i<3;i++)dot(28+4*i,15-2.2*i,1.55-i*.22,p.rim)
     c.restore()
   }
   const y=-22-show*2
   plate([0,y-15,11,y,0,y+19,-11,y],gradient(y-14,31,white,'#ffcb61','#d67435'),ink,2.5)
   gem(0,y,10.5,wind?white:p.heart,p.shade)
   glow(0,y,wind?24:13,wind?'#ffbc56':p.heart,.4)
   // 垂在下缘的灯芯，长度随伞盖呼吸变化。
   const pulse=sin(t*(wind?16:4.6))
   path(-13,23,[[0,15,13,23],[11,38,0,48],[-11,38,-13,23]],p.body,ink,2.3)
   gem(0,32,11+pulse,wind?white:p.vein,p.shade)
   glow(0,31,wind?23:15,wind?'#ffbc56':p.vein,.43+.16*pulse)
 }
 // 头冠展开扇叶、灯芯吸引星环、双眼聚光，让不同攻击在发射前有不同的轮廓。
 function charge(kind,skill,t,p,k,phase){
   c.save();c.globalAlpha*=Math.min(1,k*2)
   if(kind==='fan'){
     const n=skill==='暴雨'?9:7
     for(let i=0;i<n;i++){
       const j=i-(n-1)/2
       c.save();c.translate(0,-44)
       c.rotate(j*k*.35)
       const h=(50+25*k)*(skill==='交错弹幕'&&i%2?.73:1)
       path(0,-12,[[-6,-h*.72,0,-h],[6,-h*.72,0,-12]],p.vein,p.shade)
       path(0,-28,[[0,-h]],null,p.rim,1.8)
       sparkle(0,-h,4+k*3,white)
       c.restore()
     }
   }else if(kind==='orbit'){
     const spiral=skill==='螺旋弹幕',n=phase===1?1:2
     for(let j=0;j<n;j++){
       for(let i=0;i<6;i++){
         const a=tau*i/6+(1-2*j)*(k*2.8+t*.8)+j*.38,r=75+j*15+(1-k)*26
         c.beginPath();c.arc(0,-12,r,a-.61,a-.05)
         paint(null,j?p.heart:p.vein,2.4)
         sparkle(cos(a)*r,sin(a)*r-12,4+3*k,white)
         if(spiral)path(cos(a)*r,sin(a)*r-12,[[cos(a+.38)*r,sin(a+.38)*r-12,0,-12]],null,p.vein,1.6)
       }
     }
   }else if(kind==='arc'){
     const y=-76-6*phase
     glow(0,y,50*k,p.heart,.86)
     sparkle(0,y,6+16*k,white)
     if(skill==='雷狱'||skill==='雷幕'){
       for(const s of sides)current(0,y,74*s,-40,t+s,k,p.vein)
     }
   }else if(kind==='hunt'){
     for(const s of sides){
       c.save();c.scale(s,1);c.translate(19,5)
       path(-8,0,[[18,-3,69,-22],[26,-1,16,1]],p.vein)
       sparkle(0,0,10+4*k,white);c.restore()
     }
   }
   c.restore()
 }
 function blend(from,to,q){
   const p={}
   for(const key of Object.keys(from)){
     const a=parseInt(from[key].slice(1),16),b=parseInt(to[key].slice(1),16)
     let rgb=0
     for(let bits=0;bits<24;bits+=8)rgb|=Math.round(((a>>bits)&255)*(1-q)+((b>>bits)&255)*q)<<bits
     p[key]='#'+(0x1000000+rgb).toString(16).slice(1)
   }
   return p
 }
 // 二阶段收拢触腕，在冠鳍间放电。暴怒时从伞缘向上炸开一圈金色光棘。
 function awakening(q,p,phase,t){
   c.save();c.translate(0,-14)
   const surge=ease(q,.27,.65),fade=1-ease(q,.64,1)
   c.globalAlpha*=fade*ease(q,0,.18)
   const radius=116-66*ease(q,0,.32)+78*surge
   for(let i=0;i<12;i++){
     const a=i*tau/12+.55*q,dx=cos(a),dy=sin(a)
     if(phase===2){
       const z=a+tau/12
       if(i%2===0)current(radius*dx,radius*dy,radius*cos(z),radius*sin(z),t+i,surge,p.vein)
       sparkle(radius*dx,radius*dy,5+5*surge,white)
     }else{
       c.save();c.rotate(a)
       const r=radius+(i%2?10:0)
       plate([26,-5,r,0,26,5],p.vein)
       plate([45,-2,r-5,0,45,2],white)
       c.restore()
     }
   }
   if(surge>0){
     const r=42+102*surge
     for(let i=0;i<6;i++){
       const a=i*tau/6+q*1.6
       c.beginPath();c.arc(0,0,r,a,a+.79)
       paint(null,p.rim,4-2*surge)
     }
   }
   c.restore()
 }
 function queen(b,t,d,show){
   const phase=b.phase||1,shift=b.state==='shift',q=shift?b.progress:0
   const bloom=shift?ease(q,.21,.55):1
   const p=shift?blend(colors[phase-2],colors[phase-1],bloom):colors[phase-1]
   const prep=b.prep>0?ease(1-b.prep/b.prepare,0,.92):0
   const pose=poses[b.skill],kind=pose&&pose[0],strike=ease(b.strike,0,1)
   const k=pose?Math.max(prep,ease(strike,.42,1)):0
   const wind=Math.max(strike,prep),hit=b.flash>.043&&!d
   const curl=ease(d,.04,.45),collapse=ease(d,.34,.67)
   const pulse=sin(t*(3.15+phase*.32)),squeeze=shift?sin(Math.PI*ease(q,0,.54)):0
   const recoil=wind*(1-strike)*strike*4
   if(shift)awakening(q,p,phase,t)
   if(!d&&k&&kind!=='hunt')charge(kind,b.skill,t,p,k,phase)
   if(collapse<1){
     c.save()
     c.globalAlpha*=1-collapse
     c.translate(0,2*pulse-6*show+7*squeeze+7*recoil+22*collapse)
     if(kind==='sweep')c.rotate(-.2*k+.16*recoil)
     if(kind==='orbit')c.rotate(.18*k-.12*recoil)
     c.scale(1-.19*squeeze+.10*show,1+.14*squeeze)
     glow(0,0,119,wind?'#ff6959':p.vein,.33+show*.29)
     oval(3,39,64,16,'rgba(0,13,56,.3)')
     for(const s of sides){
       c.save();c.scale(s,1)
       if(curl<1){
         for(let i=0;i<3;i++)tendril(i,t,s,p,phase,wind,show,curl+.25*squeeze,pose,k)
         for(let i=2;i>=0;i--)ribbon(i,t,s,p,curl)
       }
       if(shift){c.translate(33,-30);c.scale(.7+.3*bloom,.34+.66*bloom);c.translate(-33,30)}
       fin(t,p,phase,wind,show)
       c.restore()
     }
     const flex=(kind==='fan'?.14:kind==='orbit'?.09:-.09)*k
     c.scale(1+.034*pulse+.04*show+flex,1-.046*pulse+.05*wind-flex)
     c.save()
     const drop=ease(d,.16,.7)
     c.translate(53*drop,-28*sin(drop*Math.PI)+74*drop*drop)
     c.rotate(drop*2.8)
     tiara(t,p,phase,wind,show)
     c.restore()
     const blink=(wind?1:1-.94*Math.pow(Math.max(0,cos(t*1.52-2)),116))*(1-.98*ease(d,.06,.29))
     if(!collapse){
       bell(t,p,wind,hit,show,blink)
       if(kind==='hunt'&&k)charge(kind,b.skill,t,p,k,phase)
     }else{
       // 破开的伞盖分两瓣翻落，露出独立的灯芯。
       for(const s of sides){
         c.save();c.translate(s*64*collapse,20*collapse)
         c.rotate(s*collapse*.84)
         c.beginPath();c.rect(s>0?0:-82,-63,82,119);c.clip()
         bell(t,p,0,false,0,.02);c.restore()
       }
     }
     if(d>0&&d<.34){
       const crack=ease(d,.02,.33)
       c.save();c.globalAlpha*=crack
       for(const s of sides){
         c.save();c.scale(s,1)
         path(0,-22,[[10,-32],[17,-30],[20,-45],[32,-48]],null,ink,3.5)
         paint(null,white,1.6)
         path(0,-22,[[4,-7],[1,3],[6,13],[0,33]],null,white,2.2)
         c.restore()
       }
       c.restore()
     }
     c.restore()
   }
   if(d>0)dissolve(d,t,p)
 }

 // 灯芯脱离、熄灭；残余的脉光化作小灯母与水泡向上浮起。
 function dissolve(d,t,p){
   const burst=ramp(d,.46,.99),light=ease(d,.08,.42)*(1-ease(d,.47,.65))
   const y=-22+22*ease(d,.25,.46)
   if(light>0){
     c.save();c.globalAlpha*=light
     glow(0,y,64,p.heart,1)
     gem(0,y,12+9*light,white,p.vein)
     if(d>.28){
       const reach=130*ease(d,.28,.49)
       plate([-reach,y,-8,y-3,0,y-56,8,y-3,reach,y,8,y+3,0,y+56,-8,y+3],white)
     }
     c.restore()
   }
   if(!burst||burst===1)return
   const expand=1-Math.pow(1-burst,3)
   c.save();c.globalAlpha*=1-ease(burst,.22,.82)
   if(burst<.82){
     dot(0,0,139*expand,null,p.vein,6*(1-burst))
     dot(0,0,124*expand,null,white,1.8*(1-burst))
   }
   for(let i=0;i<12;i++){
     const a=i*2.4,r=expand*(62+(i*23)%74)
     c.save();c.translate(r*cos(a),r*sin(a)+burst*burst*75)
     c.rotate(a+burst*5)
     plate([-6,0,1,-8,4,-4,3,8],i%2?p.bell:p.vein,ink,1)
     plate([-6,0,1,-8,-1,1],p.rim)
     c.restore()
   }
   c.restore()
   c.save();c.globalAlpha*=ease(burst,.03,.16)*(1-ease(burst,.68,1))
   for(let i=0;i<26;i++){
     const a=i*2.4,r=expand*(46+(i*23)%81),color=i%2?p.vein:p.rim
     const x=cos(a)*r+8*sin(t*3+i),v=sin(a)*r-burst*burst*(75+i%6*9)
     if(i%7===0){
       c.save();c.translate(x,v)
       const jiggle=sin(10*t+i)
       c.scale(1+.15*jiggle,1-.14*jiggle)
       for(let n=-1;n<=1;n++)path(4*n,0,[[4*n+jiggle*3,6,4*n-jiggle*2,10]],null,'#a6fbff',1.5)
       path(-9,1,[[-9,-13,9,-13,9,1],[1,5,-9,1]],'#806bed','#a6fbff',1.5)
       dot(-3,-1,1.4,white);dot(3,-1,1.4,white)
       c.restore()
     }else if(i%3){
       sparkle(x,v,(4+i%7)*(1-burst*.68),i%2?white:color)
     }else{
       const size=(6+i%5)*(1-burst*.65)
       dot(x,v,size,'rgba(103,243,255,.13)',color,1.5)
       dot(x-.3*size,v-.44*size,size*.24,white)
     }
   }
   c.restore()
 }

 // 外圈固定标出伤害范围，内圈随落地倒计时收缩。虚线只画飞钳尚未经过的弧段。
 function clawWarning(b,h,x,y,k,hot){
   const windup=b.follow&&b.after>0?b.after:b.prep
   const left=(b.flight>0?b.flight*b.travel:windup+b.travel)/(b.prepare+b.travel)
   const r=h.r,edge=hot?'#ff5266':'#ff8446',light=hot?'#ffdcc4':'#ffe287'
   const n=Math.ceil(Math.hypot(h.x-h.fromX,h.y-h.fromY)/15)+3
   c.save();c.lineCap='round'
   c.beginPath()
   // 分段连线兼容不支持 setLineDash 的微信画布。
   for(let i=Math.floor(k*n);i<n;i++){
     const a=Math.max(k,i/n),z=(i+.51)/n
     if(z<=a)continue
     c.moveTo(x(a),y(a));c.lineTo(x(z),y(z))
   }
   paint(null,'rgba(58,12,28,.72)',4.5)
   paint(null,light,2)
   c.translate(h.x,h.y)
   dot(0,0,r,hot?'rgba(252,38,79,.22)':'rgba(255,85,30,.19)','rgba(50,8,25,.72)',4.5)
   dot(0,0,r,null,edge,2.2)
   for(let j=0;j<4;j++){
     const a=j*tau/4
     c.beginPath();c.arc(0,0,r,a-.15,a+.15);paint(null,light,3.3)
   }
   dot(0,0,4+(r-8)*left,null,light,1.5)
   dot(0,0,2.6,white,edge,1.4)
   c.restore()
 }
 // 起手预警、飞行轨迹和弧形空泡共用同一条曲线，落点不随玩家移动。
 function flyingClaw(b,h,t,index){
   const k=b.flight>0?1-b.flight:0,hot=b.phase===2,s=h.side||((index%2)?1:-1)
   const dx=h.x-h.fromX,dy=h.y-h.fromY
   const swing=s*(b.move==='double'?40:23),lift=38
   const x=u=>h.fromX+u*dx+swing*sin(u*Math.PI)
   const y=u=>h.fromY+u*dy-lift*sin(u*Math.PI)
   clawWarning(b,h,x,y,k,hot)
   if(!b.flight)return
   const tint=hot?'#ff435d':'#ff9841'
   for(const side of sides){
     c.beginPath()
     for(let i=0;i<=8;i++){
       const u=Math.max(0,k-i*.027)
       const tx=x(u)+side*(10-i)*.95,ty=y(u)+side*3*sin(19*u)
       if(i)c.lineTo(tx,ty);else c.moveTo(tx,ty)
     }
     c.strokeStyle=hot?'rgba(255,70,90,.4)':'rgba(255,150,45,.42)';c.lineWidth=6;c.stroke()
     c.strokeStyle='#ffed96';c.lineWidth=1.45;c.stroke()
   }
   for(let i=1;i<6;i++){
     const u=k-.047*i
     if(u>0)dot(x(u)+11*sin(15*i),y(u),1+i%3,null,'#a4fafa',.9)
   }
   c.save();c.translate(x(k),y(k))
   const a=Math.PI*cos(k*Math.PI)
   c.rotate(Math.atan2(dy-lift*a,dx+swing*a)+Math.PI/2)
   const z=.57+.41*k+.17*sin(k*Math.PI)
   c.scale(s*z,z)
   glow(0,0,41,tint,.85)
   c.translate(-43,19)
   claw(t,1,hot,1-k,0,0,false)
   c.restore()
 }
 function smash(h,k,hot){
   const r=h.r,tint=hot?'#ff395a':'#ff782d'
   c.save();c.translate(h.x,h.y)
   c.globalAlpha*=1-ease(k,.35,1)
   const wave=1-Math.pow(1-k,3)
   dot(0,0,r,hot?'rgba(232,43,65,.33)':'rgba(255,151,66,.3)',tint,2)
   glow(0,0,r*1.2,tint,.95)
   dot(0,0,r*wave,null,'#ffe37a',6-5*wave)
   dot(0,0,r*.85*wave,null,white,1.5)
   for(let j=0;j<10;j++){
     const a=j*2.4
     c.save();c.rotate(a)
     const reach=wave*(r-3-j%4*4)+4
     // 裂纹从中心延伸，碎礁与水珠向外飞散。
     path(2,0,[[reach*.4,3],[reach*.52,-3],[reach,-1]],null,j%2?'#fff2a6':'#75263e',1.5)
     c.translate(reach+4,0)
     dot(1,-6,1+j%3,null,'#99f7ff')
     c.rotate(a+4*k)
     plate([-3,-4,3,-3,5,2,-2,5,-4,0],tint,ink,1.3)
     plate([-3,-4,3,-3,5,2,-1,0],white)
     c.restore()
   }
   sparkle(0,0,28*(1-k),white)
   c.restore()
 }
 function shard(b,u,t){
   const ring=u.move==='ring',hot=b.phase===2,n=u.wave||0
   const edge=hot?(n===1?'#ff7390':n===2?'#ffe88c':'#ffa245'):'#ffb855'
   const r=u.r||5
   c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(u.vy,u.vx))
   const length=ring?12:18
   plate([-length-5,0,-4,-4,0,0,-4,4],hot?'rgba(255,51,88,.62)':'rgba(255,133,56,.61)')
   plate([-length,0,-4,-1,-4,1],'#ffeea9')
   if(u.move==='double'){
     for(let i=0;i<2;i++){
       c.beginPath();c.arc(-i*6,0,r+3+i+sin(t*13),-.98,.98)
       c.strokeStyle=i?'#ff8858':'#fff39d';c.lineWidth=1.5;c.stroke()
     }
     dot(0,0,r+1,'#fe4359',edge,1.5)
     dot(0,0,r*.68,white)
   }else if(ring){
     // 刺环是旋转的珊瑚晶体，扇射用箭形碎片，便于分辨交错弹道。
     c.rotate(t*4+n)
     plate([0,-r-2,r+1,0,0,r+2,-r-1,0],'#f73c42',edge,1.5)
     plate([0,-r+.5,r-1.5,0,0,r-.5,-r+1.5,0],white)
   }else{
     plate([r+3,0,-r,-r-1,-r+1,0,-r,r+1],hot?'#fa2e5b':'#ff5627',edge,1.5)
     plate([r,0,-r+2,-2,-r+2,2],white)
   }
   c.restore()
 }
 return function draw(b,t){
   if(b.state==='dead')return
   const d=b.state==='dying'?b.progress:0
   const show=b.state==='intro'||b.state==='shift'?sin(Math.PI*b.progress):0
   c.save();c.translate(b.x,b.y)
   if(b.flash>0&&!d){
     // 只让甲壳或伞盖受力，不位移攻击判定、飞钳和弹幕。
     const k=sin(Math.PI*b.flash/.075)*(b.heavyHit?1:.54)
     const a=b.impactAngle||0
     c.translate(2.3*k*cos(a),2.3*k*sin(a))
     c.scale(1+.035*k,1-.048*k)
   }
   c.lineCap='round';c.lineJoin='round'
   if(b.big)queen(b,t,d,show)
   else crab(b,t,d,show)
   c.restore()
   if(!b.big){
     if(b.after>0)for(const h of b.hazards)smash(h,1-ramp(b.after,0,.32),b.phase===2)
     const claws=b.flight>0?b.hazards:b.clawTargets
     if(claws)for(let i=0;i<claws.length;i++)flyingClaw(b,claws[i],t,i)
     if(b.bolts)for(const u of b.bolts)shard(b,u,t)
   }
 }
}
