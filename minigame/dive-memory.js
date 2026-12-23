'use strict'
const {drawShadow}=require('./trench-actors')
const {dive}=require('./photo-story')
const {cos,sin,PI}=Math,full=2*PI
const ink='#081330',snow='#f7ffff',aqua='#98fff4',gold='#ffce45'
const clip=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,t)=>{const x=clip((t-a)/(b-a));return x*x*(3-2*x)}
const mod=(v,n)=>(v%n+n)%n
const seed=k=>mod(sin(12.93*k+3.371)*862.5,1)
function paint(c,f,k,w=1.5){
 if(f){c.fillStyle=f;c.fill()}
 if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
}
function curve(c,x,y,parts,f,k,w){
 c.beginPath();c.moveTo(x,y)
 for(const a of parts){
   if(a.length===2)c.lineTo(...a)
   else if(a.length===4)c.quadraticCurveTo(...a)
   else c.bezierCurveTo(...a)
 }
 if(f)c.closePath()
 paint(c,f,k,w)
}
function line(c,x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(c,null,k,w)}
function dot(c,x,y,r,f,k,w){c.beginPath();c.arc(x,y,r,0,full);paint(c,f,k,w)}
function box(c,x,y,w,h,r,f,k,l){
 c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
 c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
 c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y)
 c.closePath();paint(c,f,k,l)
}
function grad(c,x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function glow(c,x,y,r,f){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,f);g.addColorStop(1,'rgba(20,110,165,0)');dot(c,x,y,r,g)
}
function bubble(c,x,y,r){
 dot(c,x,y,r,'rgba(93,207,231,.16)','rgba(139,216,253,.73)',Math.min(1,r*.23))
 dot(c,x-.32*r,y-.42*r,.21*r,snow)
}
function shoal(c,t){
 const time=clip(t/3)
 if(t>4.32)return
 for(let j=0;j<14;j++){
   const dir=j%2?-1:1,depth=(j%5)/4
   const alarm=smooth(2.16+j*.055,3.4+j*.055,t)
   const x=dir*(seed(j)*134+alarm*287-22*time)
   const y=-107+seed(j+42)*124+10*sin(3*t+j)-28*alarm
   c.save();c.translate(x,y);c.rotate((j%3-1)*.09+dir*alarm*.6)
   const z=.49+depth*.53
   c.scale(dir*z,z);c.globalAlpha*=.62+.38*depth
   const tail=7+3*sin(t*12+j*7)
   curve(c,-11,0,[[-23,-tail],[-19,0],[-22,tail]],'#ffc85b',ink,1.4)
   curve(c,-8,-4,[[-7,-12],[4,-6]],'#78dbc8',ink,1.5)
   curve(c,-15,0,[[-5,-12,10,-11,16,0],[9,10,-4,9,-15,0]],grad(c,0,-8,0,6,'#5ca8d0','#aefff4','#fff3cd'),ink,1.7)
   curve(c,-10,0,[[0,-3,6,0]],null,'#298bae',1.8)
   curve(c,-6,3,[[0,2],[-4,7]],'#ffcb62')
   dot(c,9,-1,3.1,ink);dot(c,8,-2,.98,snow);c.restore()
 }
}
// 三层断崖速度不同。相机脱落后，视线往下追，崖壁和气泡一起往上掠。
function trench(c,w,h,t,fall,shock){
 const night=smooth(.4,4.1,t),plunge=smooth(.12,3.45,fall),y0=-h/2
 c.fillStyle=grad(c,0,y0,0,h*.56,'#1482ac','#064771','#081739','#040b23')
 c.fillRect(-w/2,y0,w,h)
 c.save();c.globalAlpha=night
 c.fillStyle=grad(c,0,y0,0,h*.49,'#073965','#03112d','#010719')
 c.fillRect(-w/2,y0,w,h);c.restore()
 const light=-h*.43-132*plunge
 glow(c,-76,light,318,'rgba(57,197,249,'+(.44-.31*night)+')')
 for(let j=0;j<6;j++){
   const x=-180+j*91+17*sin(t*.7+j)
   curve(c,x,y0,[[x+23+j%3*15,y0],[x-99,h*.44],[x-190,h*.44]],grad(c,0,y0,0,h*.29,'rgba(147,255,250,'+(.18-.12*night)+')','rgba(103,203,255,0)'))
 }
 for(const side of [-1,1])for(let layer=0;layer<2;layer++){
   c.save();c.scale(side,1)
   const rise=(46+layer*72)*smooth(0,4,t)+(120+layer*230)*plunge
   for(let j=-5;j<10;j++){
     const n=seed(j*37+side*15+layer*4),x=108+n*49+layer*35,y=j*128+side*57-rise
     if(y>h*.5||y<y0-192)continue
     const color=layer?'#061329':'#0a2a4c'
     curve(c,x,y,[[x+11,y-36],[x+100,y-57],[w/2+10,y-64],[w/2+10,y+146],[x+27,y+143],[x+22,y+88],[x+4,y+52]],color)
     curve(c,x,y,[[x+11,y-36],[x+99,y-57],[x+36,y-12],[x+8,y+47]],layer?'#163559':'#103b5c')
     line(c,x+4,y-11,x+11,y-34,layer?'#266075':'#206384',1.8)
     if(layer&&n>.34){
       for(let k=0;k<4;k++){
         const a=x+14+k*6,b=y-39-12*seed(n+k)
         curve(c,x+29,y-24,[[a+3,b+5,a,b]],null,'#197484',2)
         dot(c,a,b,1.6+k%2,'#5bd6d1')
       }
     }
   }
   c.restore()
 }
 for(let i=0;i<69;i++){
   const z=seed(i+57)
   const x=(seed(i)-.5)*w+7*cos(i+t*.7)-shock*13
   const y=mod(seed(i+14)*h-(10+z*20)*t-z*400*plunge,h)+y0
   if(i%10===0)bubble(c,x,y,2.3+z*2.4)
   else dot(c,x,y,.46+z*1.2,'rgba(141,225,251,'+(.17+z*.46)+')')
 }
 shoal(c,t)
 if(shock>0)for(let j=0;j<29;j++){
   const f=mod(.97*t+seed(j),1),x=lerp(w*.6,-w*.64,f)
   const y=(seed(2*j)-.5)*h+103*f,d=12+seed(j*9)*72
   line(c,x,y,x+d,y-15,'rgba(185,248,255,'+shock*.4+')',1+j%2)
 }
 const v=c.createRadialGradient(0,0,Math.min(w,h)*.22,0,2,Math.max(w,h)*.59)
 v.addColorStop(0,'rgba(0,0,24,0)');v.addColorStop(1,'rgba(1,7,24,.84)')
 c.fillStyle=v;c.fillRect(-w/2,y0,w,h)
}

// 潜水手套的腕口绕掌根转动，手指从包住机背到完全张开，拇指留到相机之后绘制。
function hand(c,side,x,y,angle,spread,press,thumb){
 c.save();c.translate(x,y);c.scale(side,1);c.rotate(angle)
 const suit=grad(c,-12,46,55,75,'#16ccd3','#039ba9','#004970')
 const glove=grad(c,-14,-30,17,14,'#506bb9','#294085','#171f52')
 if(thumb){
   const tipX=-27-16*spread,tipY=2-26*spread
   curve(c,8,19,[[0,27,-13,25,-21,18],[tipX-5,tipY+11,tipX-13,tipY+1,tipX-6,tipY-6],
      [tipX+3,tipY-13,-12,tipY-1,2,3]],glove,ink,3)
   curve(c,tipX-4,tipY-2,[[tipX,tipY-6,tipX+6,tipY-4]],null,'#829fe0',2.6)
   curve(c,-20,2-10*spread,[[-17,5-10*spread,-19,10-10*spread]],null,'#1c2759',1.8)
   if(side===1&&spread<.4){
     c.save();c.globalAlpha*=1-smooth(.03,.38,spread)
     const y=-58+4*press
     curve(c,1,-31,[[-7,-43,-33,y-11,-48,y-6],[-58,y-2,-55,y+10,-45,y+10],
       [-27,y+8,-23,y+17,-17,-26]],glove,ink,3)
     curve(c,-48,y-1,[[-39,y-4,-28,y+1]],null,'#8aa7ea',2.8)
     c.restore()
   }
   c.restore();return
 }
 c.save();c.translate(10,42);c.rotate(-.51+.22*spread)
 curve(c,-24,0,[[-46,134],[-62,425],[68,425],[49,146],[24,0]],suit,ink,4)
 curve(c,-18,13,[[-18,51,-36,91,-27,127]],null,'#43e1df',4)
 for(const u of [32,48,91]){
   curve(c,-28,u,[[-9,u+6,10,u+6,28,u-2]],null,'#03516b',3)
   curve(c,-25,u+4,[[0,u+13,23,u+4]],null,'#15b7bc',2)
 }
 box(c,-29,-11,58,31,9,'#142044',ink,3)
 box(c,-30,-7,60,20,6,grad(c,-29,0,30,0,'#ffe282','#ffc435','#ec7919'),ink,3)
 line(c,-23,-3,2,-3,'#fff5b5',3)
 for(let k=0;k<3;k++)line(c,11+5*k,-2,11+5*k,8,'#ae511d',2)
 c.restore()
 // 四指以不同的节奏从机壳边松开，右手食指在快门上方短暂停留。
 const fingers=side===1?[[-45,-55],[-23,-25],[-23,1],[-18,16]]:[[-31,-36],[-22,-22],[-23,1],[-15,15]]
 for(let j=3;j>=0;j--){
   const bend=clip(spread*(1.16-j*.055))
   const px=-12+j*10,py=-12+j*3
   const a=lerp(fingers[j][0],[-28,-7,16,40][j],bend)
   const b=lerp(fingers[j][1]+(j?0:4*press),[-74,-81,-72,-55][j],bend)
   const h=lerp(-34+9*j,-42+4*j,bend)
   for(const [color,width] of [[ink,20-j],[glove,14.6-j]]){
     curve(c,px,py,[[px+5,h,lerp(a+17,a,bend),b-4,a,b]],null,color,width)
   }
   if(bend>.2||!j)line(c,a-2,b+1,a+1,b+3,'#879cda',2.6)
 }
 curve(c,7,42,[[-6,38,-15,29,-21,16],[-28,-5,-20,-32,-7,-33],[16,-40,30,-15,29,5],[30,17,29,26,28,31]],glove,ink,3.5)
 curve(c,9,-26,[[20,-25,25,-5,20,8]],null,'#5069b4',3.5)
 curve(c,-4,32,[[6,23,17,21]],null,'#1c265b',2)
 c.restore()
}

function shell(c,press){
 // 快门、闪光灯和防水密封圈。
 box(c,-71,-53,33,15,5,'#637d92',ink,3)
 box(c,-65,-51,20,11,3,'#c6fdff',ink,2)
 box(c,35,-57+4*press,31,15,5,'#fa5540',ink,3.5)
 line(c,40,-53+4*press,57,-53+4*press,'#ffb898',2.4)
 box(c,28,-49,44,12,4,'#5a3d38',ink,2.5)
 box(c,-83,-47,166,98,17,grad(c,0,-47,0,51,'#fff093','#ffba35','#da6923','#ad4220'),ink,4.5)
 box(c,-80,-44,160,90,14,null,'#ffce43',2)
 box(c,-82,-31,164,66,11,'#173146',ink,2.5)
 line(c,-68,-42,-18,-42,'#fff4ba',3.1)
 for(const k of [-1,1])for(const y of [-37,41]){
   dot(c,k*71,y,3.7,'#f8bd4b',ink,1.8);line(c,k*71-1,y-1,k*71+1,y+1,'#8a4522',1.25)
 }
}
function glass(c,t,after,fall){
 // 镜中只取星灯、眉眼和牙三处特写，镜外始终留在深水。闪光时由灯心移到下方的眼睛。
 const focus=smooth(2.43,3.81,t)
 const sink=smooth(.04,.53,fall)
 box(c,-51,-31,102,62,6,grad(c,0,-31,0,31,'#176589','#0c385e','#061331'))
 c.save();c.clip()
 c.globalAlpha=1-focus
 if(focus<1){
   c.save();c.scale(.34,.34);c.translate(0,65);shoal(c,t);c.restore()
 }
 c.globalAlpha=focus
 if(focus>0){
   c.fillStyle=grad(c,0,-32,0,32,'#092745','#04132e','#040b20')
   c.fillRect(-52,-32,104,64)
   if(sink<1){
     const seek=smooth(-.12,.28,after),gape=smooth(.55,1.34,after),turn=smooth(2.09,3.1,after)
     const z=.9+.6*seek-.48*gape+.21*turn
     const x=(1-seek)*cos(t*2.3)*6+seek*(4*sin(t*2.33)-4)+66*turn
     const y=lerp(65*z+4*sin(t*1.87),14-31*gape-65*turn,seek)
     c.save();c.translate(x,y);c.rotate(-.12*seek+.41*turn);c.scale(z,z)
     c.globalAlpha*=1-sink
     drawShadow(c,t,gape)
     c.restore()
   }
 }
 c.globalAlpha=1
 for(let j=0;j<22;j++){
   const x=mod(seed(j+8)*104+t*2,104)-52,y=mod(63*seed(j)-t*1.8,64)-32
   dot(c,x,y,.18+j%3*.12,'rgba(171,226,243,.49)')
 }
 const edge=c.createRadialGradient(0,0,20,0,0,54)
 edge.addColorStop(0,'rgba(0,8,12,0)');edge.addColorStop(1,'rgba(1,8,19,.74)')
 c.fillStyle=edge;c.fillRect(-52,-32,104,64)
 const lock=smooth(3.78,5.43,t)*(1-smooth(.03,.22,after))
 const r=18-5*lock,reticle=lock>.96?aqua:'#d5f3eaa0'
 if(fall<.5){
   for(const a of [-1,1])for(const b of [-1,1]){
     curve(c,41*a,25*b,[[45*a,25*b],[45*a,21*b]],null,'#d6f7ff99',.7)
     curve(c,(r-4)*a,r*b,[[r*a,r*b],[r*a,(r-4)*b]],null,reticle,.94)
   }
   dot(c,0,0,.75,reticle)
 }
 curve(c,-51,-31,[[-25,-31],[-51,11]],'rgba(110,216,255,.11)')
 curve(c,-19,-31,[[-13,-31],[-50,28],[-50,21]],'rgba(110,216,255,.08)')
 c.restore()
}
function rear(c,t,after,fall,press){
 shell(c,press)
 box(c,-58,-39,116,78,10,'#51626e',ink,3)
 box(c,-56,-36,112,73,8,'#162643','#91a6b1',1.7)
 box(c,-52,-32,104,64,7,ink,ink,2)
 glass(c,t,after,fall)
 for(const x of [-69,69]){
   dot(c,x,-20,7.7,'#8396ac',ink,2)
   dot(c,x,-20,4.5,x>0?'#ff6455':'#10506b',ink,1.5)
   for(let j=0;j<5;j++)line(c,x-4,-4+j*7,x+4,-4+j*7,'#547389',2)
 }
 // 机械计数窗在曝光后只走一格。
 box(c,-17,35,34,14,3,'#193b45',ink,2)
 c.textAlign='center';c.textBaseline='middle';c.font='bold 10px sans-serif';c.fillStyle='#b8fcef'
 c.fillText(after>=0?'23':'24',3,42.4)
 box(c,-12,39,5,6,1,null,'#b6f6d7',.8)
}
function front(c){
 shell(c,0)
 for(const [r,k] of [[44,ink],[40,'#f9be43'],[36,'#73351e'],[33,ink],[29,'#45c2c8'],[26,'#124260'],[20,'#08273f'],[12,ink]])dot(c,0,0,r,k)
 dot(c,-10,-11,7,'#cbffff');dot(c,12,8,4,'#55bfd5')
 dot(c,-66,-13,6,'#f74731',ink,2)
 for(let j=0;j<5;j++)line(c,54+j*4,-12,54+j*4,13,'#45697c',2)
}

// 腕带从机身耳扣接到右腕。拉直时先给一个停顿，断开后两端受力方向相反。
function leash(c,a,b,q,u){
 const [x,y]=a,[r,s]=b
 const midX=(x+r)/2,midY=(y+s)/2
 function strap(x,y,u,v,r,s){
   for(const [color,w] of [[ink,8],['#eb4b37',5.4],['#ff9461',1.5]]){
     curve(c,x,y,[[u,v,r,s]],null,color,w)
   }
 }
 if(u<=0)strap(x,y,midX+23*(1-q),midY+99*(1-q),r,s)
 else{
   c.save()
   c.globalAlpha=1-smooth(1,2.1,u)
   if(u<2.1){
     const l=Math.max(.12,1-smooth(.04,1.9,u))
     strap(x,y,x+29*l,y-38*l,x+(46-6*sin(10*u))*l,y-l*(12+16*sin(8*u)))
     const f=smooth(0,.32,u)
     strap(r,s,r-36+16*f,s-22*f,r-59+26*f,s-30*f+12*sin(u*15))
   }
   c.restore()
   if(u<.3){
     const k=clip(u/.3)
     for(let j=0;j<8;j++){
       const a=j*PI/4-.36,d=9+34*k
       line(c,midX+cos(a)*d,midY+sin(a)*d,midX+cos(a)*(d+22*(1-k)),midY+sin(a)*(d+22*(1-k)),j%2?snow:gold,.5+3*(1-k))
     }
   }
 }
 if(u<.93)for(const [x,y] of [a,b]){
   dot(c,x,y,5.5,ink);dot(c,x,y,3.6,gold);dot(c,x,y,1.8,'#683229')
 }
}
function apparatus(c,t,fall){
 const after=t-dive.aim-dive.flash
 const lift=smooth(.31,2.64,t),focus=smooth(2.8,5.43,t)
 const press=smooth(-.25,-.02,after)*(1-smooth(.08,.43,after))
 const expose=smooth(-.05,.01,after)*(1-smooth(.04,.47,after))
 const panic=smooth(1.98,3.28,after)
 const pull=smooth(.08,dive.snap,fall),u=fall-dive.snap,slip=smooth(.04,.63,fall)
 const drop=smooth(0,3.48,u),reach=smooth(.04,.69,u),miss=smooth(.71,1.35,u),retract=smooth(1.33,2.91,u)
 const recoil=sin(37*after)*Math.exp(-6*Math.max(0,after))*(after>0?1:0)
 const sway=.06*sin(t*2.08)*(1-focus)
 c.save()
 const shake=sin(48*u)*4*pull*Math.exp(-9*Math.max(0,u))
 const move=lerp(92,6,lift)+4*sin(t*2.37)+9*recoil+8*panic-68*smooth(.02,2.32,fall)
 const zoom=lerp(.89,1.09,lift)+1.98*focus-2.1*panic
 c.translate(3*cos(t*1.5)+shake,move+shake*.5)
 c.rotate(sway-.021*sin(2*t)+.12*sin(3*panic)+.04*recoil)
 c.scale(zoom,zoom)
 // 双手在相同局部坐标中握住机身；松手后右腕被绷紧的腕带拽向画面中心。
 const leftX=-101-44*slip+27*reach-13*miss-132*retract
 const leftY=4-6*slip+94*reach+36*miss+200*retract
 const rightX=101+9*slip-24*pull+44*reach+45*miss+119*retract
 const rightY=4-8*pull+22*slip+162*reach+239*retract
 const leftAngle=.02-.37*slip-.36*reach+.48*miss
 const rightAngle=.04-.22*slip+.3*reach
 const leftOpen=slip-.81*miss+.35*retract
 const wristX=rightX+14*cos(rightAngle)-46*sin(rightAngle),wristY=rightY+14*sin(rightAngle)+46*cos(rightAngle)
 const arm=(thumb)=>{
   hand(c,1,rightX,rightY,rightAngle,slip,press,thumb)
   hand(c,-1,leftX,leftY,leftAngle,leftOpen,press,thumb)
 }
 if(u<.32)arm(false)
 // 绳断前相机已经滑出了指缝，绳断后随着水流翻面、转动、下沉到两道岩壁之间。
 const spin=1-Math.exp(-Math.max(0,u)*.83)
 const cx=-49*pull+96*spin-4*sin(spin*full)-32*drop
 const cy=63*pull-54*spin+103*drop
 const size=(1-.28*pull)*Math.exp(-Math.max(0,u)*(.67+.048*u))
 const roll=-.44*pull-5.46*spin
 const yaw=3.31*spin
 const face=cos(yaw),side=sin(yaw)
 const x=cx+(82*face*cos(roll)-20*sin(roll))*size,y=cy+(82*face*sin(roll)+20*cos(roll))*size
 if(u<.32)leash(c,[x,y],[wristX,wristY],smooth(.21,.62,fall),u)
 c.save();c.translate(cx,cy);c.rotate(roll);c.scale(size,size)
 // 转到侧面时，由壳体厚度和镜筒接替背板，保持可读的三维轮廓。
 if(side>.02){
   const w=164*Math.abs(face),d=49*side
   box(c,-w/2,-45,w+d,95,11,grad(c,-w/2,0,w/2+d,0,'#87391f','#ffbb34','#e87922'),ink,4)
   box(c,w/2,-30,d,62,Math.min(7,d*.3),'#213249',ink,2)
   if(side>.51){
     box(c,-w/2-25*side,-37,26,75,6,'#10263f',ink,3)
     line(c,-w/2-19,-28,-w/2-19,27,gold,4)
   }
 }
 if(Math.abs(face)>.05){
   c.save();c.scale(face,1)
   if(face>0)rear(c,t,after,fall,press)
   else front(c)
   c.restore()
 }
 c.restore()
 if(u<.32)arm(true)
 else{
   // 左手扑空时，拇指与其余四指收拢。
   arm(false);arm(true)
 }
 if(u>0&&u<2.1){
   if(u>=.32)leash(c,[x,y],[wristX,wristY],1,u)
 }
 if(fall>0&&u<=0)dot(c,wristX,wristY,5,gold,ink,2)
 if(u>.05){
   for(let j=0;j<29;j++){
     const age=u-j*.046
     if(age<=0||age>1.38)continue
     const n=seed(j+2),z=sin(age/1.38*PI)
     bubble(c,cx+cos(j)*27+sin(age*4+j)*23*age,cy+8-age*(76+n*145),z*(1.6+n*5.2))
   }
   if(size<.37){
     const z=(.44+.56*Math.sin(t*8)**4)*(1-smooth(3.4,4.45,u))
     glow(c,cx,cy,18+12*z,'rgba(255,171,59,'+z*.4+')')
     dot(c,cx,cy,.3+2*z,'rgba(255,222,138,'+z+')')
   }
 }
 c.restore()
 return expose
}
module.exports=function memory(c,top,cut,i,age){
 const h=cut-top,scale=Math.max(.52,Math.min(1,(h-40)/339))
 const w=410/scale,v=(h+2*top+175)/scale
 // 手动停留时定住这一拍的姿态，不让下一句画面和声效提前出现。
 const times=[0,dive.aim,dive.aim+dive.exposure]
 const t=times[i-2]+Math.min([dive.aim,dive.exposure,dive.fall][i-2],age)
 const fall=t-dive.aim-dive.exposure
 const shock=smooth(.02,.68,fall)*(1-smooth(.8,2.1,fall))
 c.save();c.translate(195,top+h*.5+18);c.scale(scale,scale)
 trench(c,w,v,t,fall,shock)
 const flash=apparatus(c,t,fall)
 // 往前扑时浅色气泡从面罩两侧逸出，视线留给中间逐渐缩小的镜头。
 if(fall>.52)for(let j=0;j<31;j++){
   const age=fall-.52-j*.068,depth=seed(j+199)
   if(age<0||age>2.35)continue
   const side=j%2?-1:1,x=side*(111+67*depth+sin(age*4+j*5)*12)
   const y=h*.6/scale-age*(123+83*depth)
   bubble(c,x,y,(3+7*depth)*sin(age/2.35*PI))
 }
 if(flash>0){
   c.fillStyle='rgba(228,251,255,'+flash*.88+')';c.fillRect(-w*.5,-v*.5,w,v)
   glow(c,0,0,184,'rgba(255,255,255,'+flash+')')
 }
 c.restore()
}
