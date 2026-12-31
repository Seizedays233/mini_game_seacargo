'use strict'
// 时间只读关卡时钟，暂停、低帧率、重试时玻璃和卷纸都与落地音同步。
const clamp=v=>Math.min(1,Math.max(0,v))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const tau=Math.PI*2
const contact=1.30,split=.052
const glass='#082d4f',foam='#d4ffff'

// 图集内瓶身圆心在 (93,132)，瓶颈向右偏 24°。以瓶身作轴，最后让瓶底接地。
function bottle(sprite,size,turn){
  const scale=size/216,cs=Math.cos(turn),sn=Math.sin(turn)
  sprite(4,(15*cs+24*sn)*scale,(15*sn-24*cs)*scale,size,turn)
}

// 相对瓶身圆心的破口。外侧保留弧形玻璃，内侧是相互咬合的断面。
// 每行依次为中心、水平抛距、弹起高度、落点纵深、翻转量、轮廓。
const shards=[
  [-14,-6,-69,20,5,-4.8,[-20,1,-21,-12,-10,-16,-9,-8,-5,-6,-14,-3,-12,1]],
  [ 15, 1, 61,13,1, 5.8,[16,-10,23,-1,16,9,11,6,12,1,7,-2,14,-4]],
  [ -8,13,-41,9,13,3.2,[-18,8,-14,18,-3,18,-6,11,-4,9,-11,10,-12,1]],
  [  7,13, 36,7,17,-3.8,[-3,18,8,20,16,9,11,6,5,12,2,7,-6,11]],
  [ -4,-9,-34,39,-4,5.1,[-9,-15,-4,-19,3,-17,-1,-11,2,-8,-5,-6,-9,-8]],
  [  4,-1, 29,26,5,6.4,[2,-8,4,-6,7,-2,12,1,7,1,4,6,3,1,0,-2]]
]
// 瓶口和软木塞从同一张图中分离，避免碎裂时整只瓶子淡出。
const fittings=[
  [ 0,-31, 38,33,-5,5.3,[-9,-39,9,-39,7,-27,3,-26,-6,-26]],
  [ 0,-21,-53,24,-9,-4.4,[-10,-26,10,-26,10,-16,3,-13,-1,-16,-4,-13,-10,-17]],
  [13,-12, 55,23,12,3.3,[5,-13,9,-15,9,-19,13,-17,18,-19,17,-14,20,-10,15,-10,13,-5,10,-9]]
]
function shard(c,sprite,part,t,fitting){
  const [x,y,dx,h,z,spin,points]=part
  const duration=.31+h*.007
  const age=t/duration
  if(age>=1.58)return
  // 每块玻璃按各自初速抛出，落底后余速衰减，再弹一次。
  const k=Math.min(1,age),bounce=clamp((age-1)/.32)
  const rise=4*h*(k*(1-k)+.095*bounce*(1-bounce))
  c.save()
  c.globalAlpha*=1-ease((age-.98)/.6)
  c.translate(x+dx*(k*(1.35-.35*k)+bounce*.08),y+(z+14-y)*k*k-rise)
  c.rotate(spin*(k+.12*bounce))
  if(!fitting)c.scale(1,.30+.70*Math.abs(Math.cos(spin*k)))
  c.translate(-x,-y)
  c.beginPath();c.moveTo(points[0],points[1])
  if(!fitting)c.quadraticCurveTo(points[2],points[3],points[4],points[5])
  for(let i=fitting?2:6;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath()
  if(fitting){
    c.clip();bottle(sprite,64.8,-.42)
  }else{
    const glint=c.createLinearGradient(x-6,y-5,x+5,y+5)
    glint.addColorStop(0,'#078fcbe0');glint.addColorStop(.45,'#60f9ffd2')
    glint.addColorStop(.65,'#0ccbd9dc');glint.addColorStop(1,'#086695be')
    c.fillStyle=glint;c.fill()
    c.strokeStyle=glass;c.lineWidth=1.45;c.stroke()
    c.strokeStyle='#62faff';c.lineWidth=.65;c.stroke()
    c.beginPath();c.moveTo(points[0],points[1])
    c.quadraticCurveTo(points[2],points[3],points[4],points[5])
    c.strokeStyle=foam;c.lineWidth=1.2;c.stroke()
    c.beginPath();c.moveTo(points[6],points[7]);c.lineTo(x,y)
    c.strokeStyle='#fff';c.lineWidth=.9;c.stroke()
  }
  c.restore()
}

// 先弹出扎着麻线的纸卷，沿着纸芯向上下两边展开，图案随露出的纸面逐渐显现。
function scroll(c,t,age,{oval,drawFragment,glow,sparkle}){
  const u=clamp(t/.92),open=ease((t-.23)/.54),settle=ease((t-.74)/.35)
  // 冲出碎玻璃后摊开，水阻让纸面慢下来，接续可拾取状态的浮动。
  const y=(u<.45?-17-40*(1-(1-u/.45)**2):-57*(1-ease((t-.414)/.62)))+Math.sin(age*3)*3*settle
  const w=12+10*open,roll=4.7*(1-open)+2.8*Math.sin(open*Math.PI)
  glow(0,y,26+17*open,'#ffe689d8')
  c.save();c.translate(0,y);c.rotate(-.93*(1-u)**3+.22*Math.sin(tau*u))
  if(open>0){
    c.save();c.beginPath();c.rect(-w-2,-20*open,2*w+4,40*open);c.clip()
    drawFragment(c,1,0,0,48)
    c.restore()
  }
  if(roll>.15){
    const gap=19*open
    for(const sy of gap?[-gap,gap]:[0]){
      c.save();c.translate(0,sy)
      const g=c.createLinearGradient(0,-roll,0,roll)
      g.addColorStop(0,'#e6933b');g.addColorStop(.29,'#fff8cf')
      g.addColorStop(.7,'#ffd883');g.addColorStop(1,'#b06525')
      c.fillStyle=g;c.strokeStyle='#382232';c.lineWidth=1.3
      c.beginPath();c.moveTo(-w+2,-roll);c.lineTo(w,-roll)
      c.quadraticCurveTo(w+3,0,w,roll);c.lineTo(-w+2,roll);c.closePath();c.fill();c.stroke()
      oval(-w+2,0,roll*.53,roll,'#713719')
      oval(-w+2,0,roll*.37,roll*.78,'#ffda8e')
      oval(-w+2,0,roll*.21,roll*.55,'#793f16')
      c.restore()
    }
    if(t<.28){
      const slip=ease((t-.10)/.18)
      c.save();c.translate(15*slip,8*slip);c.rotate(-.22+slip)
      c.globalAlpha*=1-slip
      c.beginPath();c.moveTo(0,-5);c.lineTo(0,4);c.lineTo(4,8)
      c.moveTo(0,4);c.lineTo(-3,7)
      c.strokeStyle='#552a18';c.lineWidth=3.1;c.stroke()
      c.strokeStyle='#cf6a22';c.lineWidth=1.5;c.stroke();c.restore()
    }
  }
  if(settle)for(let i=0;i<4;i++){
    const a=age*.86+i*Math.PI/2
    sparkle(Math.cos(a)*28,Math.sin(a)*21,(3+2*Math.sin(4*age+i))*settle,'#fff6be')
  }
  c.restore()
}

module.exports=function drawBottle(c,q,art){
  const {sprite,glow,bubbles,oval}=art
  const p=q.at,r=q.landing,t=q.time-contact
  if(q.time<.20)return
  c.save()
  c.lineJoin=c.lineCap='round'
  if(t<0){
    const k=clamp((q.time-.20)/(contact-.20)),arc=4*k*(1-k)
    const x=p.x+(r.x-p.x)*k,y=p.y-17+(r.y-p.y)*k
    const dir=r.x<p.x?-1:1,size=64.8*(.26+.74*ease(k/.17))*(1+.12*arc)
    const height=105*arc
    // 影子沿直线越过岸沿，瓶子离底越远影子越淡，撞地前重新收拢。
    c.save();c.globalAlpha*=ease(k/.3)*(1-arc*.71)
    oval(x,y+17,19-10*arc,5-2.5*arc,'#03143499')
    c.restore()
    if(k<.55){
      c.save();c.globalAlpha*=ease(k/.09)*(1-ease((k-.27)/.28))
      bubbles(p.x+1,p.y-15,q.age,Math.min(65,Math.max(5,height*.85)),7)
      c.restore()
    }
    if(k<.15){
      c.beginPath();c.rect(p.x-78,p.y-120,156,104);c.clip()
    }
    c.translate(x,y-height+11*(1-ease(k/.065)))
    glow(0,0,size*.56,'#99fdfd82')
    bottle(sprite,size,-.42+dir*tau*(k-1))
  }else{
    c.translate(r.x,r.y)
    if(t<.46){
      const k=t/.46
      c.save();c.globalAlpha*=1-k
      oval(0,0,19+43*k,4+14*k,'#a3ffff',0,2.3-2*k)
      oval(0,0,16+27*k,4+8*k,'#05234d88')
      glow(0,-13,50,'#a2ffffed');c.restore()
    }
    c.translate(0,-17)
    if(t<split){
      bottle(sprite,64.8,-.42)
      c.beginPath()
      for(const a of [[-18,7,-12,1,-5,-5,-9,-15],[-12,1,-6,11,-3,18],[16,9,11,6,12,1,0,-2,3,-14]]){
        c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
      }
      c.strokeStyle=foam;c.lineWidth=1.5;c.stroke()
    }else{
      for(const part of shards)shard(c,sprite,part,t-split,false)
      for(const part of fittings)shard(c,sprite,part,t-split,true)
      c.translate(0,17)
      scroll(c,t-split,q.age,art)
    }
  }
  c.restore()
}
