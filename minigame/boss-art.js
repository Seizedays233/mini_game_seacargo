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
 function charge(b){
   if(!(b.wind>0))return 0
   return b.telegraph ? ease(b.telegraph-b.wind,0,.21) : 1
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
 function claw(t,s,hot,wind,show,drop,hit){
   const f=sin(t*4.7+s),open=.09+.07*cos(t*5+s)+wind*(.43+.05*sin(t*21))
   c.save()
   c.translate(43+44*drop+4*show,-3+f*2-wind*7-show*7+drop*(148*drop-108))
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
 function crab(b,t,d,show){
   const hot=b.phase>1||b.hp<=b.max*.5,wind=charge(b),hit=b.flash>.043&&!d
   const split=ramp(d,.27,.93),drop=ramp(d,.13,.79),sink=ramp(d,.35,.92)
   const shake=sin(d*116)*sin(Math.PI*ramp(d,0,.4))
   const red=hit?'#ffbd73':hot?'#ff3352':'#f35e2e',lift=sin(t*4)*1.2
   c.save()
   c.translate(shake*2,lift-3*show);c.rotate(.04*shake)
   c.globalAlpha*=1-ease(d,.58,.94)
   oval(2,21,49,13,'rgba(0,18,40,.4)')
   for(const s of sides){
     c.save();c.scale(s,1)
     for(let i=2;i>=0;i--)leg(i,t,s,red,sink)
     if(drop<.75){
       path(17,8,[[33,24,45,1]],null,ink,13)
       path(17,8,[[33,24,45,1]],null,red,9)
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
   // 前额的冠脊连接眼罩，中央熔珠随蓄力变亮。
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
     claw(t,s,hot,wind,show,drop,hit)
     c.restore()
   }
   c.restore()
   const core=1-ease(d,.48,.64)
   if(core>0){
     c.save();c.translate(0,(1-ease(d,.24,.47))*(18+lift-3*show))
     const size=(1+1.1*ease(d,.22,.48))*core
     c.scale(size,size)
     gem(0,0,9,wind?'#ffdf72':'#43ffef','#1c789d')
     glow(0,0,18,wind?'#ff9e3d':'#36fcff',.38+.18*sin(6*t)+.38*split)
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
 // 腕足从伞缘连续伸出。两段曲线的交界处共切线，保证随波摆动时没有折角。
 function tendril(i,t,s,p,phase,wind,show,curl){
   const wave=t*(2.5+phase*.24)+i*1.76+s*.7
   const a=sin(wave),f=sin(wave-1.5),v=sin(wave-2.8)
   const spread=show*9+wind*6+phase*1.4
   const x=[73,98,95][i]+spread+v*(i===2?8:6)
   const y=[-78,-52,6][i]+f*8-7*wind-show*10
   const mx=[71,88,72][i]+spread*.4+f*6,my=[-22,-7,38][i]+a*6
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
 function queen(b,t,d,show){
   const phase=b.phase||1,p=colors[phase-1],wind=charge(b),hit=b.flash>.043&&!d
   const curl=ease(d,.08,.44),collapse=ease(d,.31,.5)
   const pulse=sin(t*(3.15+phase*.32)),opening=sin(d*80)*sin(Math.PI*curl)
   if(collapse<1){
     c.save()
     c.translate(2*opening,2*pulse-4*show)
     const size=(1-collapse)*(1+curl*.13)
     c.scale(size,size)
     glow(0,0,119,wind?'#ff6959':p.vein,.33+show*.29)
     oval(3,39,64,16,'rgba(0,13,56,.3)')
     for(const s of sides){
       c.save();c.scale(s,1)
       if(curl<1){
         for(let i=0;i<3;i++)tendril(i,t,s,p,phase,wind,show,curl)
         for(let i=2;i>=0;i--)ribbon(i,t,s,p,curl)
       }
       fin(t,p,phase,wind,show)
       c.restore()
     }
     c.scale(1+.034*pulse+.04*show,1-.046*pulse+.05*wind)
     tiara(t,p,phase,wind,show)
     const blink=wind?1:1-.94*Math.pow(Math.max(0,cos(t*1.52-2)),116)
     bell(t,p,wind,hit,show,blink)
     c.restore()
   }
   if(d>0)dissolve(d,t,p)
 }

 // 灯母先收拢腕足，聚成一枚亮芯，然后光环散开，水母灯孢随水流上浮。
 function dissolve(d,t,p){
   const gather=ramp(d,0,.46),burst=ramp(d,.46,.99)
   if(!burst){
     c.save();c.globalAlpha*=gather
     for(let i=0;i<14;i++){
       const a=i*2.4+gather*.9,r=(1-gather)*(80+(i*39)%52)
       const x=r*cos(a),y=r*sin(a)
       path(x,y,[[x*.68,y*.68]],null,p.rim,1.5)
       sparkle(x,y,3+i%5,white)
     }
     c.restore()
   }
   const power=ease(d,.15,.45)*(1-ease(d,.51,.77))
   if(power>0){
     glow(0,0,116,p.rim,power)
     glow(0,0,69,white,power)
     c.save();c.scale(power,power)
     plate([-151,0,-12,-4,0,-81,12,-4,151,0,12,4,0,81,-12,4],white)
     dot(0,0,16+13*power,white)
     c.restore()
   }
   if(!burst||burst===1)return
   const expand=1-Math.pow(1-burst,3)
   c.save();c.globalAlpha*=1-ease(burst,.22,.82)
   if(burst<.82){
     dot(0,0,139*expand,null,p.vein,6*(1-burst))
     dot(0,0,124*expand,null,white,1.8*(1-burst))
   }
   c.restore()
   c.save();c.globalAlpha*=ease(burst,.04,.17)*(1-ease(burst,.59,1))
   for(let i=0;i<32;i++){
     const a=i*2.4,r=expand*(58+(i*23)%84),color=i%2?p.vein:p.rim
     const x=cos(a)*r+8*sin(t*3+i),y=sin(a)*r-burst*burst*(44+i%6*8)
     if(i%3){
       sparkle(x,y,(4+i%7)*(1-burst*.68),i%2?white:color)
     }else{
       const size=(6+i%5)*(1-burst*.65)
       dot(x,y,size,'rgba(103,243,255,.13)',color,1.5)
       dot(x-.3*size,y-.44*size,size*.24,white)
     }
   }
   c.restore()
 }

 return function draw(b,t){
   if(b.state==='dead')return
   const d=b.state==='dying'?b.progress:0
   const show=b.state==='intro'||b.state==='shift'?sin(Math.PI*b.progress):0
   c.save();c.translate(b.x,b.y)
   c.lineCap='round';c.lineJoin='round'
   if(b.big)queen(b,t,d,show)
   else crab(b,t,d,show)
   c.restore()
 }
}
