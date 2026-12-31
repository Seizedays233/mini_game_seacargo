'use strict'
// 万籁海沟的岩台生物。动作由命中后经过的秒数控制，闲置时只跟着水流小幅摆动。
const ink='#0b1438',milk='#fff5dc',ice='#a5fff7',tau=Math.PI*2
function ease(t){
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}
function hold(age,inTime,wait,end){
  return ease(age/inTime)*(1-ease((age-wait)/(end-wait)))
}
function stroke(c,w,color=ink){
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function fill(c,color,w=0){
  c.fillStyle=color;c.fill()
  if(w)stroke(c,w)
}
function oval(c,x,y,w,h,color,a=0,rim=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,tau)
  fill(c,color,rim)
}
function eye(c,x,y,t,shut){
  const h=1-.89*Math.max(0,Math.cos(t*1.58))**88
  if(shut){
    c.beginPath();c.moveTo(x-1.6,y-1.3);c.lineTo(x+1.4,y);c.lineTo(x-1.6,y+1.35)
    stroke(c,1.5)
    return
  }
  oval(c,x,y,2.94,3.42*h,milk,0,1.13)
  oval(c,x+.64,y,1.84,2.56*h,ink)
  oval(c,x+.08,y-1.2*h,.76,.84*h,'#fff')
}

// 乌贼朝须尖方向喷墨，同时收鳍后蹿。墨团从喷口分成小滴，原地散开。
function squid(c,t,step,motion,kind,age=Infinity){
  const jet=hold(age-.06,.20,.36,.99),flare=hold(age,.09,.32,.61)
  const drift=Math.sin(2.9*t),flap=Math.cos(4.7*t)
  const k=(age-.065)/.8
  if(k>0&&k<1){
    const travel=1-(1-k)**3
    c.save();c.globalAlpha*=1-ease((k-.36)/.64)
    for(let i=0;i<9;i++){
      const a=i*2.4,r=(2+i)*travel
      const x=7+travel*15+r*Math.cos(a),y=4+travel*3+r*Math.sin(a)-9*k*k
      const d=(i<5?5.6:2.65)*(.1+.9*ease(k/.14))*(1-.58*k)
      oval(c,x,y,d*1.19,d,i%3?'#211855':'#312674',a,.82)
      oval(c,x-.1*d,y-.55*d,d*.53,d*.23,'#8170ce',-.33)
    }
    c.restore()
  }
  c.save();c.translate(-12*jet,-6*jet+1.1*drift)
  c.rotate(-.06*drift+.17*flare)
  // 头部两侧的瓣鳍在推进时贴向外套膜。
  for(const j of [-1,1]){
    const a=.7+.7*j+j*(.14*flap-.42*flare)
    const x=-8+4*j,y=-8-4*j
    oval(c,x,y,4.6,6.9,'#8750cc',a,1.34)
    oval(c,x,y-1,2.9,5,'#f39bef',a)
  }
  for(let j=-2;j<=2;j++){
    const wave=Math.sin(5*t+j*1.6)*(1-flare)
    const x=11+j*3.1+wave*1.3+5*flare,y=8-j*2.4-.39*j*j+wave*1.5
    c.beginPath();c.moveTo(3+j*2,2-j)
    c.bezierCurveTo(5+j*3,10-j,9+j*3,y+2.4,x,y)
    stroke(c,4.1);stroke(c,1.96,j%2?'#f084ca':'#ffb4c3')
    oval(c,x,y,.92,.9,ice)
  }
  c.beginPath();c.moveTo(-13,-17)
  c.bezierCurveTo(-3,-18,7,-12,9,-4)
  c.quadraticCurveTo(10,4,1,6)
  c.bezierCurveTo(-6,7,-15,-9,-13,-17)
  fill(c,'#ae4ca9',1.6)
  c.beginPath();c.moveTo(-12,-16)
  c.bezierCurveTo(-3,-17,7,-11,8,-4)
  c.quadraticCurveTo(0,5,-6,-4)
  c.quadraticCurveTo(-11,-10,-12,-16)
  fill(c,'#fa77aa')
  oval(c,-4,-11,5.1,1.45,'#ffbfaf',.62)
  oval(c,-6,-12.4,2.34,.77,milk,.58)
  for(let i=0;i<3;i++){
    const x=-8.3+i*2.1,y=-7+i*2.62
    oval(c,x,y,1.71,1.42,'#673b98')
    oval(c,x,y,1.07,.96,ice)
  }
  oval(c,3.7,1.7,6.88,3.73,'#ffb9ad',-.33)
  eye(c,.45,-.7,t,flare>.67);eye(c,6.23,-2.63,t,flare>.67)
  oval(c,4.8,2.6,1.1,.87+flare*.8,ink)
  c.restore()
}

// 羽毛管虫先把放射状羽冠合成一束，再缩回管口。探出时从中间向两边开扇。
function fan(c,t,step,motion,kind,age=Infinity){
  const gather=hold(age,.085,.72,1.1)
  const sink=hold(age-.04,.095,.53,.79)
  const sway=Math.sin(2.4*t)
  oval(c,0,8.9,9.3,2.6,'#6055ae',0,1.25)
  for(let j=-1;j<=1;j+=2){
    oval(c,j*6.5,6.8,2.6,4.4,'#517dd9',j*.71,1)
    oval(c,j*7.8,5,1.4,1.6,ice)
  }
  oval(c,0,5,5.6,5.4,'#a45e63',0,1.4)
  for(let j=0;j<3;j++){
    oval(c,0,7.6-2.7*j,5+j*.54,1.94,'#e69768',0,1)
    oval(c,-1.9,7.32-2.7*j,2.33,.72,'#ffe9aa')
  }
  oval(c,0,0,7.16,2.83,'#fbd8b2',0,1.35)
  oval(c,0,0,5.56,1.8,'#3c2568')
  if(sink<1){
    c.save()
    c.beginPath();c.rect(-25,-26,50,27);c.clip()
    c.translate(0,1+24*sink)
    const span=1-.81*gather
    for(let j=-4;j<=4;j++){
      const a=.318*j*span+.064*sway+.03*Math.sin(t*4+j)
      const h=19-.42*Math.abs(j)+.84*Math.cos(t*3+j)
      c.save();c.rotate(a)
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-4.7,-h*.7,0,-h)
      c.quadraticCurveTo(5,-h*.75,0,0)
      fill(c,j%2?'#9271f3':'#457add',1.1)
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-h+2)
      stroke(c,1.16,j%2?'#f4baff':ice)
      for(let i=0;i<3;i++){
        const y=-h+4+i*3
        c.beginPath();c.moveTo(-2.1,y-1.34);c.lineTo(0,y+.43);c.lineTo(2.1,y-1.34)
        stroke(c,.98,j%2?'#dfcaff':'#70e4fc')
      }
      oval(c,0,1-h,1.21,1.62,j%2?'#ffd6f2':'#abfff8')
      c.restore()
    }
    c.restore()
  }
  c.beginPath();c.moveTo(-6.25,1);c.quadraticCurveTo(0,4.2,6.25,1)
  stroke(c,1.35,'#ffcc89')
  for(let i=0;i<4;i++){
    const u=(age-.1-.045*i)/.5
    if(u>0&&u<1){
      const x=(i%2?1:-1)*(2+u*(i+3)),y=-u*(12+2*i)
      oval(c,x,y,1.6-u,1.6-u,'#73dbf877');stroke(c,.74,ice)
    }
  }
}

// 点灯鱼受惊时灭灯，触须从额前弹回，亮光从头顶依次沿侧线传到尾巴。
function lantern(c,t,step,motion,kind,age=Infinity,reply=Infinity){
  const dark=hold(age,.045,.33,.46),flip=hold(age-.27,.16,.49,.81)+.58*hold(reply,.14,.3,.66)
  const wiggle=Math.sin(t*3.3),tail=Math.sin(t*5.8)
  c.save();c.translate(0,.95*wiggle+1.7*dark-1.45*flip)
  c.rotate(.09*dark-.15*flip)
  c.save();c.translate(-11,1);c.rotate(.22*tail-.28*flip)
  for(const j of [-1,1]){
    oval(c,-4,3*j,5.35,3.5,'#537ad6',-.54*j,1.24)
    oval(c,-5.7,3.82*j,2.77,1.23,'#76ecd7',-.54*j)
  }
  c.restore()
  oval(c,-4,-6,7,4,'#7271d1',.34,1.42)
  oval(c,-4,-7,5,1.71,'#b5afd9',.34)
  oval(c,1.4,.13,14.52,9.77,'#3e419f',-.11,1.74)
  oval(c,2.7,-1.94,12.44,6.7,'#3276c9',-.13)
  oval(c,2.4,-5.32,6.2,1.9,'#60cad9',-.18)
  oval(c,6.4,5.83,7.9,2.8,'#a2dbed',-.22)
  // 摆动的钓竿和末端灯球。
  const x=15+1.6*wiggle+2.5*dark-6*flip,y=-13+.77*tail+8*dark-5*flip
  c.beginPath();c.moveTo(3,-8.4)
  c.bezierCurveTo(2,-19-5*flip,x+1,-21+9*dark-3*flip,x,y)
  stroke(c,3.1);stroke(c,1.27,'#97dffe')
  const flash=Math.max(hold(age-.33,.105,.5,.86),hold(reply,.12,.34,.73))
  if(dark<1){
    c.save();c.globalAlpha*=1-dark
    oval(c,x,y,6+5.5*flash,6+5.5*flash,'#ffd66535')
    if(flash>0)oval(c,x,y,5+2*flash,5+2*flash,'#ffcc6044')
    c.restore()
  }
  oval(c,x,y,3.72,3.85,'#544798',0,1.25)
  if(dark<1){
    c.save();c.globalAlpha*=1-dark
    oval(c,x,y,3.5,3.56,'#ff9b45')
    oval(c,x-.33,y-.65,2.84,2.5,'#ffe078')
    oval(c,x-.77,y-1.2,1.56,1.29,milk)
    c.restore()
  }
  eye(c,9.34,-1.58,t,dark>.72)
  c.beginPath();c.moveTo(11.25,3.35);c.quadraticCurveTo(13,4.5,15.37,2.1);stroke(c,1.22)
  oval(c,-1.4,4.76,4.65,2.35,'#52acc7',-.48+.2*tail,1.14)
  for(let j=0;j<4;j++){
    const u=Math.min(age-.43,reply-.12)-.104*j,on=hold(u,.074,.122,.35)
    const dx=4.13-j*4.12,dy=-.75+j*.58
    oval(c,dx,dy,1.83,1.89,ink)
    c.save();c.globalAlpha*=1-hold(age,.04,.43+.104*j,.51+.104*j)
    oval(c,dx,dy,1.18,1.18,ice)
    if(on>0){
      c.globalAlpha*=on
      oval(c,dx,dy,3.46,3.46,'#ffce5c6b')
      oval(c,dx,dy,2.06,2.06,'#ffbd49')
      oval(c,dx,dy,1.43,1.43,milk)
    }
    c.restore()
  }
  c.restore()
}

module.exports={squid,fan,lantern}
