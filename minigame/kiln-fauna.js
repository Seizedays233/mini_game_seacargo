'use strict'
// 岩台上的寄居蟹、淘瓷虾、海兔、招潮蟹和两种搬运虾。
const ink='#0b193a',pearl='#fff1c2',sky='#bce9ff',blue='#366bc3',orange='#ff9246'
const tau=Math.PI*2
function oval(c,x,y,rx,ry,fill,a=0,border=0){
  c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau)
  c.fillStyle=fill;c.fill()
  if(border){c.strokeStyle=ink;c.lineWidth=border;c.stroke()}
}
function trace(c,w,color){
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function stick(c,color,w,x,y,a,b,u,v){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v)
  trace(c,w+1.65,ink);trace(c,w,color)
}
function eye(c,x,y,t){
  const h=1-.85*Math.max(0,Math.cos(t*1.9))**90
  oval(c,x,y,2.35,2.8*h,pearl,0,1.15)
  oval(c,x+.58,y,1.39,2*h,ink)
  oval(c,x+.25,y-h,.55,.68*h,'#fff')
}
// 受惊动作按命中后的秒数取样，收回和探出分开计时。未受击时 age 为 Infinity。
function ease(x){
  x=Math.max(0,Math.min(1,x))
  return x*x*(3-2*x)
}
function tuck(age,inTime,wait,end){
  return ease(age/inTime)*(1-ease((age-wait)/(end-wait)))
}
function arc(age,duration){
  if(age<=0||age>=duration)return 0
  const k=age/duration
  return 4*k*(1-k)
}
function spray(c,x,y,k,spread){
  if(!(k>0&&k<1))return
  c.save();c.globalAlpha*=1-k*k
  for(const i of [-1,0,1]){
    const r=i===0?1.85:1.28,X=x+i*k*spread,Y=y-(19-7*i*i+2*i)*k
    oval(c,X,Y,r,r,'#65eafa8c')
    trace(c,.75,'#b8ffff')
    oval(c,X-.35,Y-.49,.47,.5,'#ffffff')
  }
  c.restore()
}

// 钳子轮流翻石，蓝纹螺壳随探身略微前倾。
function hermit(c,t,step,motion,kind,age=Infinity){
  const lean=Math.sin(1.85*t),arm=Math.sin(3.5*t)
  const hide=tuck(age,.14,.62,1.04),peek=tuck(age-.58,.13,.22,.43)
  const rock=age<.7?Math.sin(32*age)*.19*hide*(1-age/.7):0
  c.save();c.translate(-5+4*hide,0);c.rotate(lean*.082+rock)
  oval(c,0,-1,12.8,12.2,'#537cd0',-.32,1.65)
  oval(c,-1,-2.6,11.5,10.3,'#bedcfa',-.32)
  oval(c,-2,-4,10,8.7,pearl,-.34)
  c.beginPath()
  for(let i=0;i<=30;i++){
    const k=i/30,a=k*tau*1.55+.95,r=1.1+8.9*k
    c.lineTo(-2+r*Math.cos(a),-3+.91*r*Math.sin(a))
  }
  trace(c,2.2,'#3253a9')
  oval(c,-6,-9,3,1.2,'#fff',-.43)
  for(let i=0;i<5;i++)oval(c,4+Math.sin(i*1.8),-9+i*3.6,1.05,1.45,blue,i*.41)
  oval(c,-6.4,-8.9,1.6,.75,'#fff',-.46)
  oval(c,-9.5,-6,.73,1.08,'#fff',.5)
  stick(c,sky,1.3,-15,3,-11,10,-3,9)
  c.restore()
  // 壳留在原地轻轻晃动，足和钳从壳口缩入，眼柄先探出来。
  if(hide>0){
    spray(c,6,0,(age-.1)/.47,7)
    oval(c,3+4*hide,4,4.8*hide,5.1*hide,'#18285e',-.41,1)
    const lip=-16+21*hide
    c.beginPath();c.moveTo(lip+11,-24);c.quadraticCurveTo(lip-5,0,lip+8,17)
    c.lineTo(30,17);c.lineTo(30,-24);c.closePath();c.clip()
    c.translate(-16*hide,1.5*hide)
  }
  for(let i=0;i<3;i++){
    const x=3-i*4,y=11+.8*Math.sin(4*t+2*i)
    stick(c,orange,2,x+1,5,x-4,5,x-5,y)
  }
  c.translate(lean*1.3,lean*.6)
  oval(c,7,3,8,6,'#dd5438',.2,1.5)
  oval(c,7,2,7,4.4,orange)
  oval(c,8,3.5,3.7,1.4,'#ffcc80')
  for(const x of [5,11]){
    stick(c,'#e06641',1.8,x,1,x,-2,x+lean+11*peek,-4-3*peek)
    eye(c,x+lean+11*peek,-4-3*peek,t)
  }
  for(const sign of [-1,1]){
    const x=8+sign*7,y=6+sign*arm*2
    oval(c,x,y,4.2,3.2,'#dc4839',-.32,1.2)
    oval(c,x+1,y-1.6,3.3,1.68,'#ffa449',-.45)
    oval(c,x+2.2,y,1.9,.58,ink,-.22)
    oval(c,x-1,y-1.5,1.3,.66,pearl)
  }
}

// 一只在碎瓷边挑沙的小虾，尾扇、前足和两根须各自活动。
function cleaner(c,t,step,motion,kind,age=Infinity){
  const guard=tuck(age,.18,.57,.91)
  const sift=Math.sin(3.4*t)*(1-guard),curl=Math.cos(2.7*t)
  const peek=tuck(age-.38,.14,.2,.42)
  c.save();c.translate(-12,2);c.rotate(-.35+.18*curl)
  for(let j=-1;j<=1;j++){
    oval(c,-4,-j*3,4.5,2.3,'#ec6051',j*.5,1.25)
    oval(c,-4.6,-j*3-.3,2.7,1.08,'#ffc883',j*.5)
  }
  c.restore()
  for(let j=0;j<4;j++){
    const x=j*4-10
    stick(c,'#eda269',1.35,x,2,x-3,4,x+Math.sin(t*5+j*2),8)
    oval(c,x,1.9-j*.66,4,4+.42*j,'#db5140',-.36,1.3)
    oval(c,x-1,-.6-j*.66,1.5,2.3,'#ffc26d',-.58)
    oval(c,x-1,-1.2-j*.66,.98,.66,'#ffebcc',-.58)
  }
  oval(c,5,0,7.8,6.65,'#ff8047',-.18,1.35)
  oval(c,4.6,3,5.3,2,'#ffd38c')
  oval(c,1,1,2,1.23,'#dd5248')
  oval(c,.3,.33,.8,.6,'#ffdcba')
  for(const j of [-1,1]){
    c.beginPath();c.moveTo(10,1);c.bezierCurveTo(14,1,16,-6+j*5,21,-5+j*5+j*curl*2.4)
    trace(c,1.8,ink);trace(c,.88,'#ffd394')
  }
  eye(c,4,-3.5,t);eye(c,9,-3.8,t)
  // 把淘洗的小碟翻转到面前，再从碟后偷看。
  const dx=12-5*guard+5*peek,dy=9-10.8*guard+4*peek
  const handX=dx-2+2*sift-5*guard,handY=dy-3+sift+7*guard
  stick(c,orange,1.55,3,4,4,9,handX,handY)
  c.save();c.translate(dx,dy);c.rotate(-.27+.4*guard)
  oval(c,0,0,8+1.9*guard,3.5+5.8*guard,blue,0,1.5)
  oval(c,0,-.6,7+1.2*guard,2.25+5.34*guard,'#efffff')
  if(guard>.12){
    c.save();c.globalAlpha*=guard
    for(let j=0;j<5;j++){
      c.rotate(tau/5)
      oval(c,0,4.1*guard,1.4,2.34*guard,blue)
    }
    c.restore()
  }
  for(const j of [-1,0,1])oval(c,j*2.4*(1-guard),-.5,1.24,.74+guard,blue,j*.85)
  c.restore()
  oval(c,handX,handY,2.9,1.55,orange,-.53,1)
  spray(c,13,-6,(age-.13)/.42,9)
}

// 海兔在小片苔藓上伸缩爬行，背鳃和前端一对嗅角随水摆动。
function bunny(c,t,step,motion,kind,age=Infinity){
  const wave=Math.sin(1.32*t),lift=Math.sin(2.7*t)
  const ball=tuck(age,.21,.64,1.02),curl=tuck(age,.12,.55,.87)
  c.translate(wave*2.1*(1-ball),0)
  spray(c,-6,-5,(age-.09)/.68,9)
  for(let i=-1;i<=1;i++){
    const a=i*.58+.14*lift
    const x=-9+6*Math.sin(a)+6*curl,y=-4-3*Math.cos(a)+7*curl
    oval(c,x,y,2.6,6.4-4*curl,'#d290cf',a,1.2)
    oval(c,x+2*Math.sin(a),y-1-Math.cos(a),1.1,3,'#ffbfbd',a)
  }
  oval(c,0,5,16.1+wave-8*ball,5.3,'#897bce',-.05,1.6)
  for(let j=0;j<7;j++)oval(c,(-12+4*j)*(1-.53*ball),7.7+.36*Math.sin(3*t+j),1.5,.96,sky)
  oval(c,1,.7-2*ball,13.8+wave-3*ball,8.2+3.3*ball,'#cacefc',-.17,1.5)
  oval(c,2,-1-2*ball,12.1-2.8*ball,6.3+3.1*ball,'#f0eafa',-.18)
  for(let j=0;j<6;j++)oval(c,(-11+j*2.34)*(1-.34*ball),1-3*Math.sin(j*.47)+(j%2)*2.5-2*ball,1.35,1.1,'#544891')
  oval(c,-2,-5-4*ball,3.4,1.2,'#fff',-.23)
  for(const x of [4,10]){
    const fold=tuck(age,.12,x===4?.53:.72,x===4?.84:1.1)
    const a=(x-7)*.16+lift*.2,ear=x+6*Math.sin(a),eyeX=x-2.6*ball
    if(fold<1){
      c.save();c.translate(x,-5-3*ball);c.scale(1-fold,1-fold)
      stick(c,'#ebd3f1',2.3,0,0,0,-3,ear-x,-6)
      oval(c,ear-x,-6,2.08,3.34,'#514675',a,.95)
      oval(c,ear-x,-7.3,1.14,.91,sky)
      c.restore()
    }
    if(ball>.58){
      c.beginPath();c.moveTo(eyeX-1.4,-1);c.lineTo(eyeX+.8,.5);c.lineTo(eyeX-1.4,1.8);trace(c,1.4,ink)
    }else{
      oval(c,eyeX,.55,1.24,1.54,ink)
      oval(c,eyeX-.23,.04,.5,.54,'#fff')
    }
  }
  oval(c,3-2.6*ball,3,1.8,1,'#f5a9b2')
}

// 两侧步足错半拍，足尖落地后随位移往回蹬。停下觅食时只动眼柄、须和钳。
function legs(c,x,y,step,motion,side){
  for(let j=0;j<3;j++){
    const a=step+(j+(side>0?1:0))*Math.PI
    const foot=x+side*(3+j*4)+motion*2.2*Math.cos(a)
    const lift=motion*3.1*Math.max(0,Math.sin(a))
    stick(c,j===2?'#d74920':orange,1.95,x+side*j*2.6,y,foot+side*1.7,y+.3,foot,y+6-lift)
  }
}
function claw(c,x,y,angle,size,pinch){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
  oval(c,0,0,5.45,5.2,'#cc341e',-.46,1.55)
  oval(c,-.2,-1.2,4.7,4.3,'#ff6426',-.46)
  // 外指弯向内指，钳口始终留一条能看清的缝。
  c.beginPath();c.moveTo(-4,2);c.quadraticCurveTo(-9,-4,-2,-10)
  c.quadraticCurveTo(-2,-5,.4,-3)
  c.lineTo(2.9+pinch,-8.1);c.quadraticCurveTo(7+pinch,-1,3.6,2)
  c.fillStyle='#ff7226';c.fill();trace(c,1.48,ink)
  oval(c,-3,-4,1.03,2.46,'#ffdf88',.32)
  oval(c,-1.1,-.2,1,.77,'#ffbd5a')
  c.restore()
}
function fiddler(c,t,step,motion,kind,age=Infinity){
  const wave=Math.sin(t*2.48),lift=Math.max(0,wave)**2
  // 蹬腿前压低身体，腾空时举起两钳，触地后弯腿卸力。
  const jump=arc(age-.075,.48),up=tuck(age,.18,.5,.79)
  const bend=.24*arc(age,.115)+.27*arc(age-.54,.165)-.065*arc(age-.705,.12)
  spray(c,1,7,(age-.09)/.41,12)
  c.translate(0,10-21*jump);c.scale(1+bend*.4,1-bend);c.translate(0,-10)
  c.rotate(-.16*jump)
  for(const side of [-1,1])legs(c,side*3,4,step,motion,side)
  c.translate(0,-motion*Math.abs(Math.sin(step)))
  for(const j of [-1,1])stick(c,orange,2,j*4,-1,j*4,-5,j*4.45+.48*wave,-8.6+j*wave*.6)
  oval(c,0,1,11.4,7.8,'#bb3520',0,1.6)
  oval(c,0,-.3,10.3,6.2,'#f9671e')
  oval(c,0,-2,8.2,4.6,'#ffa13b')
  oval(c,-4,-4,3.2,1.2,pearl,-.19)
  oval(c,0,4,6,2,'#ffcc78')
  for(const j of [-1,1]){
    const x=j*4.45+.48*wave,y=-8.6+j*wave*.6
    eye(c,x,y,t)
    oval(c,j*6,1.4,1.62,.85,'#df421a')
  }
  c.beginPath();c.moveTo(-2,.5);c.quadraticCurveTo(0,2.7,2,.5);trace(c,1.22,ink)
  const leftY=(-2-6*lift)*(1-up)-13*up,rightY=(1+wave)*(1-up)-11*up
  stick(c,orange,2.7,-9,3,-15,8-10*up,-16,leftY+1)
  stick(c,orange,2.4,8,3,12,6-9*up,15,rightY)
  claw(c,-16,leftY,-.21-.28*lift-.24*up,1.06,1-wave+up)
  claw(c,15,rightY,.52-.2*wave,.79,1+wave+up)
}
// 送茶的小虾把青花杯端在身前。普通虾用相同的尾扇和须，背上有浅色横纹。
function prawn(c,t,step,motion,kind,age=Infinity){
  const carry=kind==='porter',red=carry?'#e6470c':'#da4945',shell=carry?'#ff8526':'#ff8662'
  const wave=Math.sin(t*3.3),flick=Math.sin(t*5.5),bob=motion*Math.sin(step*2)
  const flickBack=carry?0:tuck(age,.12,.15,.36)
  const kick=carry?0:arc(age-.06,.35)
  const toss=carry?arc(age-.105,.57):0
  if(!carry){
    // 猛折尾扇，身体先向后弹开，再小步游回。
    spray(c,6,3,(age-.08)/.49,7)
    c.translate(-14*tuck(age-.045,.165,.34,.87),-8*kick)
    c.rotate(.34*flickBack-.17*kick)
  }
  c.save();c.translate(-10,1);c.rotate(.3+.23*flick-1.73*flickBack)
  for(const j of [-1,0,1]){
    oval(c,-7,j*3,5.4,2.4,shell,-j*.6,1.33)
    oval(c,-8,j*3-.6,2.5,.84,pearl,-j*.6)
  }
  c.restore()
  legs(c,4,4,step,motion,-1)
  c.translate(0,bob*.65)
  for(let i=0;i<3;i++){
    const x=-10+i*4.25,y=(2-i)*.49*wave
    oval(c,x,y,4.7,4.6+i*.67,red,.19,1.4)
    oval(c,x-.7,y-1.1,3.48,3.32+i*.52,shell,.19)
    oval(c,x-1.42,y-1,carry?.97:1.27,carry?2.1:3.9,pearl,-.33)
  }
  oval(c,5,.6,8.1,6.9,red,-.18,1.6)
  oval(c,5,-.47,6.95,5.3,shell,-.18)
  oval(c,5.5,3.8,4.7,1.64,'#ffda85',-.19)
  for(const j of [-1,1]){
    c.beginPath();c.moveTo(10,.52);c.bezierCurveTo(16,0,17,-9+j*5,23,-8+j*4.7+j*flick*2)
    trace(c,2.05,ink);trace(c,1,'#ffc76a')
  }
  eye(c,3.48,-3.54-toss*1.5,t);eye(c,9.03,-3.3-toss*1.5,t)
  // 抛杯和接杯时前足先向上托，杯子离钳后单独走抛物线。
  const reach=carry?tuck(age,.105,.675,.81):0
  const armY=5+wave*.8-6.8*reach+(carry?1.8*arc(age-.675,.22):0)
  c.save();c.translate(13+2*reach,armY)
  stick(c,shell,2.26,-9-2*reach,4-armY,-8,5,-1,3)
  if(carry){
    spray(c,-9,-27,(age-.26)/.48,11)
    c.save();c.translate(-9*toss,-24*toss)
    c.rotate(-.44*toss+.15*arc(age-.675,.17))
    // 侧面的杯耳和敞口与租客头上倒扣的盖碗不同。
    oval(c,7,-1.96,3.3,2.7,sky,0,1.24)
    oval(c,7,-1.96,1.8,1.07,blue)
    oval(c,1,4.6,5.2,1.3,sky,0,1.05)
    c.beginPath();c.moveTo(-6,-5);c.quadraticCurveTo(-5,5,1,4.1)
    c.quadraticCurveTo(7,4,8,-5);c.closePath()
    c.fillStyle='#fff8da';c.fill();trace(c,1.54,ink)
    oval(c,1,-5,7,2.23,sky,0,1.37)
    oval(c,1,-5,5.28,1.28,'#4264b3')
    for(const j of [-1,0,1])oval(c,1+j*2.55,.1,.95,1.68,blue,j*.72)
    c.restore()
  }
  oval(c,-3.9,2.1,3.78,2.1,shell,-.32,1.19)
  oval(c,-4.3,1.46,1.9,.72,pearl,-.29)
  c.restore()
}
module.exports={hermit,cleaner,bunny,crab:fiddler,porter:prawn,prawn}
