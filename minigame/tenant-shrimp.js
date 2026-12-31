'use strict'
// 岩台上的租客虾。足尖、尾扇、眼柄、触须和托碗的钳子各自活动，步态从岩台上的实际路程取样。
const tau=Math.PI*2
const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>(x=unit(x),x*x*(3-2*x))
const ink='#1b1033',red='#e6470c',coral='#ff8526',cream='#ffdc7b'

module.exports=function tenant(c,q,{sprite,oval,glow}){
  const t=q.age,home=q.cave
  const visit=q.phase==='idle'?0:q.phase==='open'?q.time:2.5
  const entering=ease((visit-.12)/.71),inside=ease((visit-.69)/.67)
  const lift=1-ease(q.shelter),look=q.peek*(1-lift)
  const hit=q.hitAt==null?Infinity:t-q.hitAt
  const impact=hit-.16
  const rattle=impact>=0&&impact<.34?Math.sin(impact*53)*Math.pow(1-impact/.34,2):0
  const gait=(q.travel+entering*26+inside*24)/18
  const stride=tau*gait,walking=visit?1:unit(q.speed/48)
  const hop=Math.sin(Math.PI*entering),step=Math.sin(stride),bounce=walking*Math.cos(2*stride)
  const headY=6.2+.78*bounce+6*(1-lift),handY=headY-7.4
  const d=q.homeDir
  c.lineCap=c.lineJoin='round'
  function line(w,color,...points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function limb(w,color,...pts){
    line(w+1.9,ink,...pts);line(w,color,...pts)
  }
  function shell(x,y,a,b,color,angle=0,w=1.15){
    oval(x,y,a,b,color,angle);oval(x,y,a,b,ink,angle,w)
  }
  function feet(far){
    for(let j=0;j<3;j++){
      // 每足有一半周期踩在同一块石头上，收腿时前伸。远侧三足错半拍。
      const k=(gait+j*.5+(far?.5:0))%1
      const back=k<.5?4.5-18*k:9*ease(2*k-1)-4.5
      const h=k<.5?0:Math.sin(tau*(k-.5))
      const x=j*6-8+(far?1.8:0),foot=x+back*walking+2.7*(j-1)
      const y=16-4.6*h*walking-(far?1.9:0)
      const knee=x+1.8+back*walking*.54
      limb(far?1.4:1.96,far?'#b63719':coral,x,headY+2,knee,y-3,foot,y,foot+1.6,y-.35)
      if(!far)oval(knee,y-3,1,.74,cream)
    }
  }
  function tail(){
    const flap=walking*Math.sin(stride-.78)
    c.save();c.translate(-6,headY+1);c.rotate(.06+.22*flap+.08*Math.sin(t*5))
    for(const a of [-.8,-.12,.65]){
      const v=a-.22
      shell(-9-4.7*Math.cos(v),-1+4.7*Math.sin(v),5.1,2.8,coral,-v)
    }
    for(let i=0;i<3;i++){
      const x=-8+3.5*i,y=1.4*Math.sin(i*1.66)
      shell(x,y,3.7,3.4+i*.55,i===1?red:coral,.28)
      oval(x-1,y-1.6,1.65,.65,cream,.48)
    }
    c.restore()
  }
  function face(){
    shell(2,headY,9.5,6.5,red,-.22)
    oval(2.8,headY-.5,8.3,4.7,coral,-.22)
    oval(4,headY+3.1,4.5,1.65,cream,-.22)
    for(const j of [-1,1]){
      const sway=1.9*Math.sin(7*t+j)+1.7*step*walking
      c.beginPath();c.moveTo(10,headY+1)
      c.bezierCurveTo(14,headY+2,19,headY+5*j+sway,22+j,headY+4*j+1+sway)
      c.lineWidth=1.86;c.strokeStyle=ink;c.stroke()
      c.lineWidth=.89;c.strokeStyle='#ffa34d';c.stroke()
    }
  }
  function eyes(){
    // 先从碗沿探出，再随头抬起。全过程只画同一双眼睛。
    if(lift<=.08&&look<=.01)return
    const blink=1-.86*Math.pow(Math.max(0,Math.cos(2.41*t)),132)
    const scale=.8+.2*lift
    c.save()
    if(q.peek)c.globalAlpha*=ease(Math.max(look,lift*2))
    for(const j of [0,1]){
      const x=3.2+j*6.5+1.6*look,y=headY-2.4+j*.5+(1-lift)*(3.7-2*look)
      const h=(j?3.4:3.85)*blink*scale
      shell(x,y,(j?2.95:3.4)*scale,h,'#fff4c0')
      const iris=x+1.2-2.4*look
      oval(iris,y,1.95*scale,h*.77,ink)
      oval(iris+.6,y-.85*blink,.74,.9*blink,'#fff')
    }
    c.restore()
  }
  function carry(){
    // 收进碗下时先缩足和尾巴，随后探眼、试抬碗沿，再伸出足尖。
    c.save()
    const spread=unit(1.65*lift)
    c.translate(0,10+6*spread);c.scale(.57+.43*spread,.24+.76*spread);c.translate(0,-16)
    feet(true);tail();feet(false)
    c.restore()
    if(lift>.08)face()
    if(!q.peek)eyes()
    const tilt=-.08*lift+.048*step*walking-.135*look-.1*hop+.077*rattle
    const y=handY-14+9*(1-lift)-2.8*look-.42*walking*Math.sin(stride*2-.5)-1.6*Math.abs(rattle)
    c.save();c.translate(0,y);c.rotate(tilt)
    // 图集第二格为完整的青花碗，只绘制到碗沿，碗下的手脚由骨架控制。
    c.beginPath();c.rect(-24,-24,48,39.75);c.clip()
    sprite(1,0,0,48)
    // 原图碗沿下有两截橙色触须，补齐被它们遮住的青花釉边。
    for(const x of [-5.4,4.8]){
      line(1.15,'#0a1739',x-1.45,15.55,x+1.45,15.55)
      line(.67,'#b6dcff',x-1.3,14.97,x+1.3,14.97)
    }
    c.restore()
    if(q.peek)eyes()
    if(impact>=0&&impact<.55){
      // 碗沿落地时挤出两小串气泡。
      for(let i=0;i<6;i++){
        const k=(impact-.032*(i%3))/.45
        if(k<=0||k>=1)continue
        const x=(i%2?1:-1)*(16+(6+i)*Math.sin(k*1.7)),h=13-k*(15+i*3)
        const radius=(1-k)*(.94+i%3*.58)
        oval(x,h,radius,radius,'#86e9ffbb')
        oval(x-.35*radius,h-.38*radius,.34*radius,.34*radius,'#f2ffff')
      }
    }
    if(lift>.22){
      const up=y+14
      c.save();c.globalAlpha*=ease((lift-.22)*4)
      for(const x of [-9,15]){
        const h=up+x*tilt
        limb(2.3,coral,x<0?-4:8,headY+2,x+(x<0?-1:1),headY+.76,x,h)
        shell(x,h,2.38,2.89,coral,x<0?-.24:.27)
        oval(x-.7,h-1.1,.78,1,cream)
      }
      c.restore()
    }
  }
  // 洞和洞里的桌椅一直在原处。进洞时虾转向门内，依次被桌面、提灯和右边的岩壁遮住。
  const lantern=ease(1-(q.extent-q.travel)/106)*(.91+.09*Math.sin(t*5))
  const size=97
  const lamp=()=>{
    c.save()
    c.globalAlpha*=lantern*.64
    c.globalCompositeOperation='lighter'
    glow(17,6,17,'#ff9b2199')
    oval(17,5,2,3.6,'#ffdf78')
    c.restore()
  }
  c.save()
  c.translate(home.x,home.y);c.scale(d,1)
  sprite(2,0,0,size)
  lamp()
  if(visit<1.36){
    const x=(q.at.x-home.x)*d*(1-entering)-6*entering+33*inside
    const y=(q.at.y-home.y)*(1-entering)+11*entering-11*inside
    const scale=1-.34*entering-.18*inside
    const dip=Math.sin(Math.PI*unit(visit/.21))
    oval(x,y+14*scale,(16-4*hop)*scale,3.7*scale,'#020e2b8f')
    c.save()
    c.translate(x,y-9*hop+2*dip)
    c.scale(scale*q.dir*d,scale)
    c.rotate(.26*q.at.uy*(1-entering)-.17*hop)
    carry()
    c.restore()
    if(entering>.55){
      // 先从门框下经过，再走到矮桌后。遮挡边缘沿着原图中的屋檐和灯座。
      c.save()
      c.beginPath()
      const lip=23*(1-ease((entering-.55)/.31))
      c.translate(0,lip)
      c.moveTo(-35,34);c.lineTo(-35,13);c.lineTo(-17,13)
      c.lineTo(-15,20);c.lineTo(-10,20);c.lineTo(-9,15)
      c.lineTo(5,14);c.lineTo(6,10);c.lineTo(10,5)
      c.lineTo(10,-3);c.lineTo(15,-8);c.lineTo(13,-19)
      c.lineTo(42,-19);c.lineTo(42,34);c.closePath()
      c.clip()
      c.translate(0,-lip)
      sprite(2,0,0,size)
      lamp()
      c.restore()
    }
  }
  c.restore()
}
