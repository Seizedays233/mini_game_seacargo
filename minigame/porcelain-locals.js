'use strict'
// 窑山的瓷器。沿用岩台住客的局部坐标，陶瓷硬件只旋转、平移，不拉伸。
const ink='#0b193a',blue='#2953ac',sky='#a1d5fb',glaze='#fff8df',gold='#ffbd53'
const tau=2*Math.PI
function stroke(c,w,color=ink){
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function fill(c,color,w=0){
  c.fillStyle=color;c.fill()
  if(w)stroke(c,w)
}
function oval(c,x,y,w,h,color,a=0,border=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,tau);fill(c,color,border)
}
function curve(c,x,y,u,v,X,Y,color,w,edge=0){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y)
  if(edge)stroke(c,w+edge)
  stroke(c,w,color)
}
function ease(x){
  x=Math.max(0,Math.min(1,x))
  return x*x*(3-2*x)
}
function hop(k){
  return k<=0||k>=1?0:4*k*(1-k)
}
function spray(c,x,y,k){
  if(k<=0||k>=1)return
  c.save();c.globalAlpha*=1-k*k
  for(let i=-1;i<=1;i++){
    const X=x+i*(1+6*k),Y=y-(i===0?17:11+i*2)*k,r=i===0?1.8:1.22
    oval(c,X,Y,r,r,'#6eefff85')
    stroke(c,.7,'#b1faff')
    oval(c,X-.35,Y-.42,.48,.47,'white')
  }
  c.restore()
}

// 碗足嵌在下面一只碗的口沿里。撞击从底座传到最上方，落地时反向收回。
function stack(c,t,step,motion,kind,age=Infinity){
  for(let i=0;i<3;i++){
    const k=age-.007*i,d=.36+.196*i
    const lift=hop(k/d),bounce=hop((k-d)/.158)
    const sway=k>0&&k<1.06?Math.sin(k*23)*(1-ease(k/1.04)):0
    const sign=i===1?1:-1
    const x=sign*((2+i*3.3)*lift+1.2*sway)
    const a=sign*((.15+.09*i)*lift+.125*sway-.08*bounce)
    c.save()
    c.translate(x,4-i*7-(6+11*i)*lift-(1.2+i*.87)*bounce)
    c.rotate(a)
    oval(c,0,4.4,7.4,2.2,blue,0,1.35)
    oval(c,-.3,4.2,6.1,1.13,sky)
    c.beginPath();c.moveTo(-15,-5)
    c.bezierCurveTo(-12.6,8.4,12.6,8.4,15,-5)
    c.closePath();fill(c,sky,1.6)
    c.beginPath();c.moveTo(-14,-5)
    c.bezierCurveTo(-12,5.2,10,6.8,12.8,-5)
    c.closePath();fill(c,glaze)
    for(const side of [-1,1]){
      oval(c,side*8,-.87,1.03,2.52,blue,side*.94)
      oval(c,side*4,.08,1.2,2.8,blue,side*.96)
    }
    oval(c,0,.55,1.27,2.56,blue)
    oval(c,0,-5,15.3,3.04,glaze,0,1.45)
    oval(c,0,-5.24,13.14,1.78,blue)
    oval(c,-3.8,-4.7,7.22,.82,sky)
    oval(c,-10.7,-2.88,2.23,.82,'white',.19)
    c.restore()
  }
  spray(c,12,-6,age/.58)
  spray(c,-12,-8,(age-.72)/.46)
}

function octopus(c,t,h,look){
  // 壶颈遮住头部下缘，触手扒住壶沿，再缩回壶内。
  c.save()
  c.beginPath();c.rect(-16,-40,32,31.2);c.clip()
  c.translate(look*1.5,-2.1-14.3*h)
  for(const side of [-1,1]){
    const flick=2*Math.sin(t*12+side)
    curve(c,side*3,3,side*10,9,side*(9+flick*.53),flick,'#ee5c49',2.45,1.96)
    oval(c,side*9,3+.32*flick,.79,.63,'#ffe0ac')
  }
  oval(c,0,0,7.3,7.24,'#df4141',0,1.43)
  oval(c,-.14,-1.15,6.55,5.51,'#ff8056')
  oval(c,-3,-4.29,2.09,.88,'#ffd682',-.44)
  for(const side of [-1,1]){
    const x=side*2.92
    oval(c,x,-.28,2.49,2.9,glaze,0,1.03)
    oval(c,x+.98*look,-.14,1.31,1.87,ink)
    oval(c,x+.98*look-.42,-.77,.53,.63,'white')
  }
  oval(c,0,3,1.78,1.5,'#ffb16c',0,.98)
  oval(c,.24,3,.76,.72,ink)
  c.restore()
  for(const side of [-1,1]){
    const k=ease((h-.58)/.42)
    if(k>0)curve(c,side*3.8,-9.7,side*5.5,-9+6*k,side*7,-9+3*k,'#ff7350',2.4,1.95)
  }
}

function pot(c,t,step,motion,kind,age=Infinity){
  const lift=ease(age/.236)*(1-ease((age-.72)/.26))
  const look=ease((age-.17)/.12)-2*ease((age-.44)/.16)+ease((age-.69)/.19)
  const jump=hop(age/.29),settle=hop((age-.98)/.16)
  // 象牙白壶把与翘起的壶嘴。
  curve(c,7,-6,28,-14,13,3,glaze,3.1,2.8)
  curve(c,13,3,11,5,8,4,sky,3.1,2.5)
  c.beginPath();c.moveTo(-8,-3)
  c.quadraticCurveTo(-14,-2,-15,-10);c.lineTo(-20,-10)
  c.quadraticCurveTo(-17,4,-9,5);c.closePath();fill(c,glaze,1.45)
  curve(c,-18.4,-6,-16.4,-5.5,-14.94,-7,blue,1.65)
  oval(c,-17.6,-9.85,3.97,1.75,sky,.13,1.28)
  oval(c,-17.6,-10.07,2.58,.83,blue,.14)
  oval(c,0,8.1,7.5,1.9,blue,0,1.4)
  oval(c,0,0,12.86,9.13,sky,0,1.65)
  oval(c,-.86,-1,11.34,7.72,glaze)
  oval(c,-7.35,-4.43,3.12,1.03,'white',-.48)
  for(let i=0;i<5;i++){
    const a=tau*i/5
    oval(c,2.53*Math.sin(a),.26-2.53*Math.cos(a),1.23,2.36,blue,a)
  }
  for(const side of [-1,1]){
    oval(c,side*7,.57,1.05,2.71,blue,side*.76)
    oval(c,side*9.5,-2.8,1.1,1.08,blue)
  }
  oval(c,0,.26,1.5,1.42,gold)
  oval(c,0,-8.56,8.9,2.46,blue,0,1.4)
  oval(c,0,-9.3,7.28,1.47,ink)
  if(lift>0)octopus(c,t,lift,look)
  c.save()
  c.translate(1.7*look-3.5*jump,-9.67-14.1*lift-5.2*jump-2*settle)
  c.rotate(.19*look-.4*jump+.11*settle)
  oval(c,0,-.8,8.54,3.25,glaze,0,1.4)
  curve(c,-7.52,-.2,0,2.28,7.52,-.2,blue,1.58)
  oval(c,0,-5.2,2.8,2.08,gold,0,1.3)
  oval(c,-.76,-5.87,1.03,.63,'#fffcc8')
  c.restore()
  spray(c,-17,-11,age/.51)
}

// 海贝缀在窑场的小木架上。瓷片先偏摆，撞到相邻的一串才传递摆幅。
function chime(c,t,step,motion,kind,age=Infinity){
  for(const side of [-1,1]){
    curve(c,side*16,9,side*17,-3,side*15.8,-14,'#ab633f',3.14,2.62)
    curve(c,side*15.2,6,side*16.5,-3,side*15,-13,'#f2ae58',.95)
    oval(c,side*16,8.6,4.24,2.8,'#5676ac',0,1.36)
    oval(c,side*15,7.49,2.5,.87,'#9dd9ec',.15)
  }
  curve(c,-19,-13,0,-17.8,19,-13,'#ad5838',3.6,2.9)
  curve(c,-19,-13.8,0,-18.5,19,-13.8,'#f8bf6c',1.17)
  for(const side of [-1,1]){
    oval(c,side*15.8,-13.4,1.74,2.93,gold,side*.19,1.05)
  }
  for(let i=0;i<3;i++){
    const k=age-i*.085,mid=i===1
    const swing=k>0&&k<1?.82*Math.sin(k*16.9)*(1-k)**1.4:0
    // 外侧两片贝壳向支柱摆动时，摆幅受木架宽度限制。
    const sway=swing*(i-1)>0?swing*.42:swing
    c.save();c.translate((i-1)*9,mid?-15:-14)
    c.rotate(.082*Math.sin(t*2.6+i*.81)-sway)
    const len=mid?13:9
    curve(c,0,0,0,6,0,len+5,'#ffdf8d',1.16,1.13)
    oval(c,0,4,1.77,1.77,mid?gold:'#65eed9',0,1.02)
    c.translate(0,len)
    if(mid){
      c.beginPath();c.moveTo(0,-5.5)
      c.lineTo(4.33,-1);c.lineTo(2.51,6.51);c.lineTo(-2.51,6.51);c.lineTo(-4.33,-1)
      c.closePath();fill(c,glaze,1.35)
      oval(c,0,-1.5,1.43,1.43,blue)
      curve(c,-2.97,1.44,-.5,5.3,3,1.57,blue,1.42)
      oval(c,0,8.45,1.92,1.95,gold,0,1.17)
    }else{
      c.beginPath();c.moveTo(-.94,-2.36)
      c.bezierCurveTo(-9,3,-3.8,8,0,6)
      c.bezierCurveTo(3.8,8,9,3,.94,-2.36)
      c.closePath();fill(c,'#ffa078',1.31)
      for(const j of [-1,0,1])curve(c,0,-.86,j*2,2,j*2.67,4.95,'#fff0bc',1.07)
    }
    c.restore()
    if(!mid)spray(c,(i-1)*7,-3,(k-.082)/.47)
  }
}
module.exports={stack,pot,chime}
