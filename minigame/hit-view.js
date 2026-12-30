'use strict'
const {pin}=require('./achi-rescue')
const {rescueTiming}=require('./docking')
// 所有动画由游戏帧驱动，暂停时冻结。不移动准星、碰撞体或镜头。
module.exports=function createHitView(c,s,{line,ring,box,gradient,label}){
 const mint='#74ffdf',cream='#fff8dc',gold='#ffd062',navy='#041d31',tau=2*Math.PI
 function facet(points,fill,edge,w=1){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.closePath();c.fillStyle=fill;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function seal(x,y,example){
   const intact=example??s.cleanRun(),breaking=example===undefined&&s.breakTime>0,q=1-s.breakTime/.6
   c.save();c.translate(x,y)
   box(-17,-18,34,36,10,'rgba(3,26,43,.84)',intact?'#458f8d':'#39546b')
   if(intact){
     // 金边搪瓷盾，下半部留出信封尖角。
     facet([-12,-9,0,-13,12,-9,11,3,7,9,0,14,-7,9,-11,3],gradient(-12,26,'#37d7b1','#0b5874'),gold,1.6)
     facet([-9,-7,0,-10,9,-7,8,2,5,7,0,10,-5,7,-8,2],'#074563','#87fae3',.9)
     box(-6.4,-4,12.8,9,1.4,cream)
     for(const sign of [-1,1])line(sign*6,-3.3,0,1,'#bb6528',1.2)
     line(-10,-8,-3,-10.5,'#fffbe3',1.5)
   }else{
     facet([-12,-8,-1,-12,-4,-1,0,0,-4,10,-10,4],'#35536a','#829cac',1.2)
     facet([3,-11,12,-8,11,3,6,9,-1,13,4,-1,0,-2],'#28425b','#7893a6',1.2)
     const seam=breaking?'#ffbc78':'#a6bdca'
     line(1,-11,-2,-1,seam,1.5);line(-2,-1,2,0,seam,1.5);line(2,0,-3,11,seam,1.5)
   }
   if(breaking){
     c.globalAlpha=Math.min(1,(1-q)*1.8)
     ring(0,0,10+21*q,q<.12?'#ffedc7':null,'#ffd584',2.6*(1-q))
     for(let i=0;i<9;i++){
       const a=tau*i/9-.35,d=9+(i%2?21:29)*(1-(1-q)**3)
       c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d+31*q*q)
       c.rotate(a+q*4)
       facet([-2,-3,3,0,-1,4,-3,1],i%2?gold:mint,cream,.8)
       c.restore()
     }
   }
   c.restore()
 }
 function spark(f,q){
   c.save();c.translate(f.x,f.y);c.rotate(f.a)
   const r=f.size,t=Math.sqrt(q)
   for(let j=0;j<(f.crit?7:4);j++){
     const angle=j*2.4+.57,u=Math.cos(angle),v=Math.sin(angle)
     const d=r*(.7+t*(j%2?.94:.57))
     line(u*d*t,v*d*t,u*d,v*d,f.color,2.5*(1-q)+.4)
     line(u*d*.76,v*d*.76,u*d,v*d,cream,1)
   }
   c.scale(r*(1-q),r*(1-q))
   facet([-1.3,0,-.23,-.22,0,-.95,.22,-.2,1.2,0,.22,.18,0,.95,-.24,.22],cream,f.color,.13)
   c.restore()
 }
 function number(text,x,y,size,color,edge){
   c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.lineWidth=3;c.strokeStyle=edge;c.strokeText(text,x,y)
   c.fillStyle=color;c.fillText(text,x,y)
 }
 function numbers(left,width,ceiling){
   c.save()
   for(const n of s.hitNumbers){
     const q=1-n.life/n.max,w=n.value>=100?28:23
     const x=Math.max(left+w,Math.min(left+width-w,n.x))
     const y=Math.max(ceiling+14,n.y-25*Math.sqrt(q)-(n.older?9:0))
     if(n.older&&y<=ceiling+14)continue
     const mag=1+.24*Math.sin(Math.min(1,q*4)*Math.PI)
     c.globalAlpha=Math.min(1,n.life*6)
     number(n.value+(n.crit?'!':''),x,y,(n.crit?19:14)*mag,n.crit?'#ffdd59':'#f4ffff',n.crit?'#853319':navy)
   }
   c.restore()
 }
 const unit=q=>Math.min(1,Math.max(0,q))
 let cleared
 // 只追踪有效受击。满氧、入港或击破首领后，不因下一帧自然耗氧再亮一次。
 function recent(){
   if(!s.p.inv&&!s.knock)return
   for(let i=s.effects.length-1;i>=0;i--){
     const f=s.effects[i]
     if(f.type!=='leak')continue
     if(s.air>=99.95||s.protected||s.boss?.state==='dying')cleared=f
     if(f!==cleared&&s.mode==='play'&&f.life>0&&f.amount>0)return f
     return
   }
 }
 function leak(f){
   const age=f.max-f.life,q=unit(age/.39),fade=1-q*q
   const directed=Number.isFinite(f.angle),a=directed?f.angle:-tau/4
   // 裂口跟着投递员移动。碎屑、漏气泡留在实际命中位置，指向受击侧。
   c.save()
   if(q<1){
     c.globalAlpha*=fade
     c.save();c.translate(s.p.x,s.p.y);c.rotate(a)
     const r=24+6*(1-(1-q)**3),half=.88-.53*q
     for(let i=0;i<(directed?1:4);i++){
       const h=directed?half:half*.62
       c.beginPath();c.arc(0,0,r,-h,h)
       c.strokeStyle='#751c33';c.lineWidth=7-3*q;c.stroke()
       c.strokeStyle='#ff5935';c.lineWidth=5-3*q;c.stroke()
       c.beginPath();c.arc(0,0,r-1,-h*.72,h*.72)
       c.strokeStyle='#ffe69d';c.lineWidth=2.2-q;c.stroke()
       c.rotate(tau/4)
     }
     c.restore()
     for(let i=-3;i<=3;i++){
       const a0=a+i*(directed?.34:tau/7),d=23+(i%2?24:36)*(1-(1-q)**2)
       c.save();c.translate(f.x+d*Math.cos(a0),f.y+d*Math.sin(a0));c.rotate(a0+i*q*.53)
       c.scale(1-q*.63,1-q*.63)
       facet([-4,-1,3,-2,7,0,-1,2],i%2?'#ff7251':'#ffce70','#912938',1.15)
       line(-1,-1,3,-1,cream,1.2);c.restore()
     }
   }
   const t=unit(age/.69)
   c.globalAlpha=1-t*t
   for(let j=0;j<6;j++){
     const b=a+(j-2.5)*.43,d=19+(15+j%3*8)*(1-(1-t)**3)
     const x=f.x+d*Math.cos(b)+3*Math.sin(8*t+j),y=f.y+d*Math.sin(b)-(34+5*j)*t*t
     const r=1.7+j%3
     ring(x,y,r,'rgba(236,89,50,.4)','#ffe7bc',1.15)
     ring(x-r*.3,y-r*.33,.72,'#ffffff')
   }
   c.restore()
 }
 // 从投递员沿受击方向投射到可玩区边缘。光晕朝内扩散一次，不盖住上下操作栏。
 function edge(f,w,top,bottom,px,py){
   const age=f.max-f.life,t=unit(age/.58),height=bottom-top
   if(t>=1||height<54)return
   const fade=unit((age+.03)/.07)*(1-t*t)**2
   const reach=42+unit(f.amount/22)*23+16*Math.sin(t*Math.PI)
   function rim(x,y,a,size,alpha){
     c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=fade*alpha
     c.save();c.scale(reach,size)
     const glow=c.createRadialGradient(0,0,0,0,0,1)
     glow.addColorStop(0,'rgba(255,76,38,.78)');glow.addColorStop(.36,'rgba(246,47,36,.4)');glow.addColorStop(1,'rgba(195,26,43,0)')
     c.fillStyle=glow;c.fillRect(-1,-1,1,2);c.restore()
     const l=size*.69
     c.beginPath();c.moveTo(0,-l);c.quadraticCurveTo(-14,0,0,l);c.closePath()
     c.fillStyle='#ff5440';c.fill()
     c.beginPath();c.moveTo(-3,-l*.59);c.quadraticCurveTo(-12,0,-3,l*.59)
     c.strokeStyle='#ffcf81';c.lineWidth=2.5;c.stroke()
     c.restore()
   }
   c.save();c.beginPath();c.rect(0,top,w,height);c.clip()
   const size=Math.min(height*.46,w*.38)
   if(Number.isFinite(f.angle)){
     const u=Math.cos(f.angle),v=Math.sin(f.angle)
     const dx=u?(u>0?w-px:px)/Math.abs(u):Infinity,dy=v?(v>0?bottom-py:py-top)/Math.abs(v):Infinity
     // 贴近角落时收窄光弧，保留两端的尖角。
     const gap=size*.43
     if(dx<dy){
       const y=Math.min(bottom-gap,Math.max(top+gap,py+v*dx))
       rim(u>0?w:0,y,u>0?0:Math.PI,Math.min(size,(bottom-y)*1.32,(y-top)*1.32),1)
     }else{
       const x=Math.min(w-gap,Math.max(gap,px+u*dy))
       rim(x,v>0?bottom:top,v>0?tau/4:-tau/4,Math.min(size,(w-x)*1.32,x*1.32),1)
     }
   }else{
     const y=(top+bottom)/2
     rim(0,y,Math.PI,size,.65);rim(w,y,0,size,.65)
   }
   c.restore()
 }
 function oxygenHUD(y,f,shade,low){
   const age=f?f.max-f.life:0,loss=f?unit(f.life/.115):0
   const pulse=f?unit(1-age/.46):0
   const air=unit(s.air/100),bar=124*air
   // 氧气舱的金属折边与内层玻璃。血色损失段在同一根管内缩回。
   box(117,y-2,156,55,17,'#04182f','#03132a',2)
   box(118,y-2,154,53,16,gradient(y-2,53,'#a9eeef','#236080'))
   box(120,y,150,49,14,gradient(y,49,'#104866','#031b35'),'#052339',1.5)
   line(133,y-1,165,y-1,'#ebffff',1.5)
   for(const x of [119,271]){
     box(x-2.6,y+14,5.2,20,2,'#e89c3c','#052139',1.4)
     line(x-.5,y+16,x-.5,y+24,'#fff2a3',1.7)
   }
   if(f){
     c.save();c.globalAlpha*=loss
     box(118,y-2,154,53,17,'rgba(127,24,45,'+(.28+.45*pulse)+')','#ff7652',1.6+1.2*pulse)
     const text='−'+f.amount+'%',wide=text.length>5
     c.globalAlpha*=unit((f.life-.115)/.085)
     box(204,y+6,61,25,8,'#a32735','#ff9a66',1.2)
     label(text,234.5,y+19,wide?14:16,cream,true)
     c.restore()
   }
   label('O₂',147-11*loss,y+19,17-3*loss,shade,true)
   label(Math.ceil(s.air)+'%',207-33*loss,y+19,25-4*loss,low?shade:'#f4ffff',true)
   box(131,y+34,128,10,5,'#193e5b','#021628',1.3)
   // 先停留 0.18 秒，再平滑收回损失段。拾到气泡后只显示仍然缺少的部分。
   if(f&&f.before>s.air){
     const t=unit((age-.18)/.58),tail=124*Math.min(1,f.before/100)
     const ghost=bar+(tail-bar)*(1-t*t*(3-2*t))
     if(ghost>bar+.5){
       box(133,y+36,ghost,6,3,s.air<=10?'#ffda86':'#ff6946')
       line(132+ghost,y+36,132+ghost,y+42,'#ffecab',1.75)
     }
   }
   if(bar>0)box(133,y+35,bar,8,4,shade)
   if(bar>7)line(136,y+37,130+bar,y+37,'rgba(255,255,230,.68)',1.6)
   for(let i=1;i<4;i++)line(133+31*i,y+35,133+31*i,y+38,'#0a4766',1.2)
 }
 function guard(p){
   if(!p.inv||p.shield)return
   c.save();c.translate(p.x,p.y)
   const a=Math.min(1,p.inv/1.2)*tau,k=s.knock/.27
   c.globalAlpha*=Math.min(1,p.inv*7)
   ring(0,0,23,'rgba(118,218,255,.15)','#144668',1.3)
   c.beginPath();c.arc(0,0,24,-tau/4,a-tau/4)
   c.strokeStyle=k>.36?'#ffce99':'#a0f1ff';c.lineWidth=2.35;c.stroke()
   ring(24*Math.sin(a),-24*Math.cos(a),2.25,cream)
   if(k>0){
     c.globalAlpha*=k
     for(let j=0;j<7;j++){
       const b=j*tau/7,r=24+13*(1-k),u=Math.cos(b),v=Math.sin(b)
       line(u*r,v*r,u*(r+7*k),v*(r+7*k),j%2?cream:'#ff8972',2)
     }
   }
   c.restore()
 }
 // 两夹垫以包盖的左右侧边为落点，共用包体的形变量。
 function grab(open,locked,press){
   const brass='#ffbc24',steel='#8ac1d3'
   box(-16,-54,32,17,7,steel,navy,2.8)
   for(const sign of [-1,1]){
     c.save();c.scale(sign,1)
     const x=pin(press).x+4+13*open,y=-20*open,dx=x-10,dy=y+45
     const d=Math.hypot(dx,dy),q=Math.sqrt(Math.max(0,29*29-.25*d*d))/d
     const u=10+dx*.5+dy*q,v=-45+dy*.5-dx*q
     for(const [a,b,g,h,color] of [[10,-45,u,v,brass],[u,v,x,y,steel]]){
       line(a,b,g,h,navy,11);line(a,b,g,h,color,6.3)
       line(a-.6,b-1,g-.6,h-1,cream,1.35)
     }
     for(const [a,b] of [[10,-45],[u,v],[x,y]]){
       ring(a,b,6.2,brass,navy,2.2);ring(a,b,3,'#335673',cream,1)
     }
     c.translate(x,y);c.rotate(-open*.54)
     box(-6.5,-8,11.4,17,2.9,'#ef7114',navy,2.2)
     box(-8,-7,5.7,15,2,'#143348',navy,1.35)
     for(const a of [-4,0,4])line(-6.2,a,-3.9,a,'#ffdb7d',1.1)
     c.restore()
   }
   ring(0,-46,6.8,navy);ring(0,-46,3.7,locked?mint:gold)
   ring(-1,-47,1.5,'#ffffd5')
 }
 function defeat(art,x,y,w,h,zoom,remainder=0){
   const t=Math.min(s.resultDelay,Math.max(0,s.clock-s.screenStart+remainder))
   const sat=v=>Math.min(1,Math.max(0,v))
   const ease=(a,b,v=t)=>{const k=sat((v-a)/(b-a));return k*k*(3-2*k)}
   if(s.lure?.stage==='caught'){
     c.fillStyle='rgba(1,10,26,'+.66*ease(0,s.resultDelay)+')';c.fillRect(0,0,w,h)
     return
   }
   const hit=!!s.fatalHit,a=s.fatalHit?.angle??s.p.angle
   const face=s.p.angle,side=Math.cos(face)>0?-1:1
   const f=Math.min(1.18,w/332,h/600),cx=w/2,cy=h*.59
   const rotation=-Math.atan2(Math.sin(face),Math.abs(Math.cos(face)))
   const {arrive,reel,catchAt,dash,end}=rescueTiming
   // 镜头跟进的同时翻身，艇还在刹车时放索。扣住瞬间就让背包先受力。
   function pose(at){
     const home=ease(.045,.73,at),roll=ease(.027,.56,at),spot=ease(.21,.7,at)
     const push=hit?(1-Math.exp(-18*at))*(1-home):0
     const dock=ease(arrive,.61,at),bounce=ease(.38,.58,at)-ease(.58,.79,at)
     const dt=at-catchAt
     const grip=ease(-.055,0,dt)-ease(0,.10,dt)
     const tug=ease(-.055,.038,dt)-ease(.038,.215,dt)
     const lift=ease(-.012,.42,dt),rise=sat((at-dash)/(end-dash-.045))
     const exit=rise*rise*(.76+.24*rise)
     const bend=ease(.016,.298,dt)+.12*(ease(.14,.29,dt)-ease(.29,.48,dt))
     const pendulum=Math.sin((dt+.036)*10.8)*lift
     const kick=ease(.03,.19,dt)*(1-ease(.67,1.02,dt))*Math.sin((dt-.055)*21)
     const swing=pendulum*.58+.48*tug-.2*exit
     const sx=cx+side*f*(78*(1-dock)-9*Math.sin(Math.PI*dock)+7*Math.sin(6*at)+48*exit)
     const sy=-98*f+(cy-124*f)*dock+f*(12*bounce+6*tug-20*ease(.1,.82,dt))-(cy+139*f)*exit
     const pad=f*(19*ease(0,.11,at)+90*ease(.11,.5,at))
     const settle=.69-.105*sat(1-y/(cy*.65))
     const px=Math.min(w-pad,Math.max(pad,x+(cx-x)*home-(9*zoom*Math.cos(face)*(1-home)+23*Math.cos(a)*push)))
     const py=Math.min(h-pad,Math.max(pad,y+(cy-y)*ease(.04,settle,at)-(9*zoom*Math.sin(face)*(1-home)+18*Math.sin(a)*push)))
     const drift=side*f*(12*Math.sin(5.4*at)*roll+5*Math.sin(7*at)*spot)
     const bx=px+(sx-px)*lift+drift*(1-lift)-side*f*(pendulum*8+exit*22)
     const sink=f*(29*ease(.42,.98,at)-19*roll-3*Math.sin(at*6)*roll+(hit?0:6*Math.sin(at*8)*(1-home)))
     const by=(py+sink)*(1-lift)+(sy+163*f)*lift+f*2.2*tug
     const twist=rotation*(1-ease(.012,.61,at))+(hit?.34:.16)*Math.sin(7.8*at)*ease(.012,.17,at)*(1-ease(.18,.8,at))+.11*roll*Math.sin(6.2*at)+.18*swing
     const scale=zoom/2.37+(f-zoom/2.37)*ease(.004,.575,at)
     return {sx,sy,bx,by,twist,scale,roll,grip,tug,bend,kick,swing,exit,dock,light:spot,
       release:ease(0,.26,at),drift:Math.sin(at*9.8-.6)*(1-lift),settle:ease(.32,.99,at),
       nod:.79*Math.sin(6.5*at)+.65*tug-.6*kick,
       glint:.85*roll+.6*Math.sin(at*7)*roll+.25*kick}
   }
   const p=pose(t),{sx,sy,bx,by,twist,roll,grip,tug,scale,dock,exit}=p
   const locked=t>=catchAt
   const angle=side*((1-dock)*.24-.045*Math.sin(8*t)*dock+.08*tug+.105*exit)
   const thrust=.13+.85*(1-dock)+.48*tug+.87*ease(dash-.08,dash+.22)
   const ca=Math.cos(angle),sa=Math.sin(angle)
   const anchorX=sx-54*f*sa,anchorY=sy+54*f*ca
   const turn=twist*side
   // 包盖从两侧收紧，夹垫跟着包的角度和上缘移动。
   const yPin=pin(grip).y*scale
   const packX=bx-yPin*Math.sin(turn),packY=by+yPin*Math.cos(turn)
   const deploy=ease(reel-.12,reel+.13),lower=ease(reel,catchAt-.095),close=ease(catchAt-.145,catchAt)
   const jawX=anchorX+(packX-anchorX)*lower
   const jawY=anchorY+46*f*deploy+(packY-anchorY-46*f*deploy)*lower
   const slant=turn*lower
   const endX=jawX+Math.sin(slant)*46*f*deploy,endY=jawY-Math.cos(slant)*46*f*deploy
   c.save()
   function glow(u,v,r,color){
     const k=c.createRadialGradient(u,v,0,u,v,r)
     k.addColorStop(0,color);k.addColorStop(1,'rgba(6,76,98,0)')
     c.fillStyle=k;c.fillRect(u-r,v-r,2*r,2*r)
   }
   function foam(u,v,r,alpha){
     if(alpha<=0||r<.3)return
     c.globalAlpha=sat(alpha)
     ring(u,v,r,'rgba(52,193,224,.22)','#85e4f9',Math.max(.6,r*.105))
     if(r>3){
       c.beginPath();c.arc(u,v,r*.79,.38,1.72);c.lineWidth=r*.15;c.strokeStyle='#449edf';c.stroke()
       ring(u+r*.06,v-r*.64,r*.09,'#fff')
     }
     ring(u-r*.38,v-r*.44,r*.21,'#e9ffff')
   }
   const dim=ease(0,.38)
   c.globalAlpha=dim
   const field=c.createRadialGradient(cx,cy-90*f,0,cx,cy-65*f,Math.max(w*.86,h*.55))
   field.addColorStop(0,'rgba(0,52,76,.88)');field.addColorStop(.55,'rgba(0,31,54,.91)')
   field.addColorStop(1,'rgba(1,9,29,.97)')
   c.fillStyle=field;c.fillRect(0,0,w,h)
   // 远处的水光比前景慢，落牌时留出暗底。
   for(let i=-2;i<=2;i++){
     const u=cx+i*91+13*Math.sin(t*1.8+i)
     const rays=gradient(0,h*.85,'rgba(81,224,252,.1)','rgba(106,231,252,0)')
     facet([u,0,u+28+i*5,0,u-87,h*.85,u-192,h*.85],rays)
   }
   for(let j=0;j<34;j++){
     const u=(51*j+19)%w+7*Math.sin(2*t+j)
     const v=(h+97*j-t*(20+7*(j%4)))%h
     foam(u,v,1+j%5,.35*dim)
   }
   if(hit&&t<.34){
     const k=t/.34
     c.save();c.translate(x,y);c.rotate(a)
     c.globalAlpha=(1-k)**2
     ring(0,0,17+72*(1-(1-k)**2),null,'#ffbc69',3*(1-k)+.4)
     for(let j=-4;j<=4;j++){
       const len=24+k*(44+9*(j%2)),u=Math.cos(j*.39),v=Math.sin(j*.39)
       line(u*len,v*len,u*(len+20*(1-k)),v*(len+20*(1-k)),j%2?cream:'#ff7846',3.9*(1-k))
     }
     c.restore()
   }
   c.globalAlpha=1
   // 探照灯先在水中扫过，再聚在同一只邮包上，软边光晕和两只灯座一起转动。
   if(t>.22&&sy>-112*f){
     const bright=ease(.22,.52)*(1-ease(1.63,2))
     c.save();c.globalAlpha=bright
     const search=Math.sin(t*10.8)*(1-ease(.38,.74))*89*f
     const tx=bx+search,ty=by+10*f
     glow(tx,ty,136*f,'rgba(120,242,226,.31)')
     for(const i of [-1,1]){
       const ox=sx+f*(i*36*ca-32*sa),oy=sy+f*(i*36*sa+32*ca)
       const theta=Math.atan2(tx-ox,Math.max(42,ty-oy)),d=Math.hypot(tx-ox,ty-oy)+87*f
       c.save();c.translate(ox,oy);c.rotate(-theta)
       for(let j=0;j<6;j++){
         const r=(46+j*14)*f
         const beam=gradient(0,d,'rgba(255,238,140,.121)','rgba(202,247,219,0)')
         facet([-6,0,6,0,r,d,-r,d],beam)
       }
       glow(0,9,32*f,'rgba(255,227,112,.65)')
       c.restore()
     }
     c.restore()
   }
   // 由松到紧。末端保持固定，卷扬时绳纹随绞盘走，夹起时留下极短的回弹。
   if(lower>0){
     const length=Math.hypot(endX-anchorX,endY-anchorY)
     c.save();c.translate(anchorX,anchorY);c.rotate(-Math.atan2(endX-anchorX,endY-anchorY))
     const slack=(1-ease(catchAt-.075,catchAt+.025))*lower*3.5
     const cord=v=>slack*Math.sin(v/length*Math.PI)
     for(const [color,width] of [[navy,8],['#77b8cd',4.4]]){
       c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(slack*2,length*.5,0,length)
       c.strokeStyle=color;c.lineWidth=f*width;c.stroke()
     }
     for(let j=5*f;j<length-3;j+=9*f){
       const v=length-j
       line(cord(v)-2*f,v-2*f,cord(v)+2*f,v+2*f,'#1c4e69',1.8*f)
     }
     c.restore()
   }
   // 失速擦过镜头的细泡，和抬升后滞留在水里的尾流。冒泡位置来自对应时刻的关节。
   function local(r,u,v){
     return [r.bx+side*r.scale*(u*Math.cos(r.twist)-v*Math.sin(r.twist)),
       r.by+r.scale*(u*Math.sin(r.twist)+v*Math.cos(r.twist))]
   }
   if(t>catchAt){
     for(let j=0;j<40;j++){
       const birth=catchAt+.04+j*.025,age=t-birth
       if(age<=0||age>.61)continue
       const q=pose(birth)
       const [u,v]=local(q,j%3===0?-5:38+q.kick*7,38+16*q.bend)
       foam(u+side*(j%2?1:-1)*age*(20+j%7*12)+5*Math.sin(j*1.7+age*9),
         v+age*(94+(j%6)*12)-134*age*age,1.6+j%5,.78*ease(0,.04,age)*(1-ease(.09,.56,age)))
     }
   }
   c.globalAlpha=1
   if(by>-100*f){
     c.save();c.translate(bx,by);c.scale(side,1);c.rotate(twist)
     c.scale(scale,scale)
     art.suspendedDiver(p,side,s.guns[s.weapon],s.screenStart+t)
     c.restore()
   }
   if(deploy>0&&jawY>-10*f){
     c.save();c.translate(jawX,jawY);c.rotate(slant);c.scale(f*deploy,f*deploy)
     grab(deploy*(1-close),locked,grip)
     c.restore()
   }
   if(t>arrive&&sy>-95*f){
     c.save();c.translate(sx,sy);c.rotate(angle);c.scale(f,f)
     art.recoverySub(t,thrust,locked,Math.sin(t*10)*(1-ease(.37,.75)))
     c.restore()
   }
   // 出气口最后一串气泡先长大再脱离；受击则先从撞击处溅开。
   if(t<1.22)for(let j=0;j<(hit?20:14);j++){
     const birth=j*(hit?.013:.041),age=t-birth
     if(age<0||age>.67)continue
     const q=pose(birth)
     const [ox,oy]=local(q,-38-34*q.roll,q.roll*16)
     const ang=hit?a+Math.sin(j*4)*1.32:-Math.PI/2+.76*Math.sin(j*8)
     const d=(1-Math.exp(-age*8))*(hit?52+j%8*6:34)
     const radius=(hit?2+j%5:j===13?11:8-j*.38)*ease(0,.058,age)
     foam(ox+Math.cos(ang)*d+Math.sin(age*8+j)*6,oy+Math.sin(ang)*d-age*(69+j*3)-55*age*age,
       radius,.86*(1-ease(.27,.67,age)))
   }
   if(hit&&t>.065&&t<.73){
     const [u,v]=local(p,-34-22*roll,3)
     c.globalAlpha=ease(.065,.16)*(1-ease(.41,.73))
     for(let j=0;j<3;j++){
       const a=t*8+j*tau/3
       c.save();c.translate(u+46*scale*Math.cos(a),v-53*scale+11*scale*Math.sin(a));c.rotate(a*.5)
       facet([0,-9,2,-2,8,0,2,2,0,9,-2,2,-8,0,-2,-2],cream,gold,1.7)
       c.restore()
     }
   }
   if(t>catchAt-.024&&t<catchAt+.21){
     const u=(t-catchAt+.024)/.234
     c.save();c.translate(packX,packY);c.rotate(slant);c.scale(f,f)
     c.globalAlpha=(1-u)**1.5
     for(const i of [-1,1]){
       glow(i*29,0,19,'rgba(255,233,140,.95)')
       for(let j=-1;j<=1;j++){
         const d=8+16*u
         line(i*(29+d),d*j*.78,i*(29+d+10),j*(d+10)*.78,cream,2.7)
       }
     }
     c.restore()
   }
   c.restore()
 }
 return {seal,spark,numbers,leak,guard,recent,edge,oxygenHUD,defeat}
}
