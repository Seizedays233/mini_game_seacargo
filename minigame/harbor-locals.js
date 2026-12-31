'use strict'
// 青屿港的浅礁。角色共用脚下的岩架和水流，各自按受惊后的秒数活动。
const ink='#101b3f',cream='#fff0bd',tau=Math.PI*2
function finish(c,color,border=0){
  c.fillStyle=color;c.fill()
  if(border){c.lineWidth=border;c.strokeStyle=ink;c.stroke()}
}
function oval(c,x,y,rx,ry,color,border=0,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);finish(c,color,border)
}
function arc(c,x,y,a,b,u,v,color,w){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v)
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function ease(k){
  k=Math.max(0,Math.min(1,k))
  return k*k*(3-2*k)
}
function startle(age,inTime,hold,end){
  return ease(age/inTime)*(1-ease((age-hold)/(end-hold)))
}
function bubbles(c,x,y,k,spread){
  if(k<=0||k>=1)return
  c.save();c.globalAlpha*=ease(k*7)*(1-k*k)
  for(let i=-1;i<=1;i++){
    const r=i===0?2:1.3,a=x+i*spread*k,b=y-(21-6*i*i+i*3)*k
    oval(c,a,b,r,r,'#71edf6aa');c.strokeStyle='#c6faff';c.lineWidth=.68;c.stroke()
    oval(c,a-r*.28,b-r*.37,r*.29,r*.26,'white')
  }
  c.restore()
}
function eye(c,x,y,t,surprise){
  const h=(1-.84*Math.max(0,Math.cos(t*2))**80*(1-surprise))*(1+.13*surprise)
  oval(c,x,y,2.9,3.55*h,'#ffffdc',1.19)
  oval(c,x+.6,y+.16*h,1.76,2.65*h,ink)
  oval(c,x+.18,y-h,.72,.84*h,'white')
}

// 扇贝先收珠，再扣壳。壳体绕后侧铰合线翻转，重新张开前小试一次。
function pearl(c,t,step,motion,kind,age=Infinity){
  const shut=startle(age,.18,.71,1.06)-.15*startle(age-.47,.07,.085,.18)
  const tuck=startle(age,.13,.8,1.1)
  const swing=Math.sin(t*2.2),open=(1-shut)*(1+.047*swing)
  const bounce=age<.39&&age>.18?Math.sin((age-.18)*48)*(1-(age-.18)/.21):0
  const y=2-19*open-bounce
  // 放射状的扇边在合拢时缩到背后，露出粉红色外壳。
  c.beginPath();c.moveTo(-5,3)
  c.quadraticCurveTo(-19,1,-16,y+11*open)
  c.quadraticCurveTo(-15,y+7*open,-12,y+7*open)
  c.quadraticCurveTo(-12,y+1*open,-5,y+2*open)
  c.quadraticCurveTo(0,y-3*open,5,y+2*open)
  c.quadraticCurveTo(12,y+open,12,y+7*open)
  c.quadraticCurveTo(15,y+7*open,16,y+11*open)
  c.quadraticCurveTo(19,1,5,3);c.closePath()
  finish(c,'#f69da3',1.55)
  if(open>.05){
    for(let i=-2;i<=2;i++){
      const h=i*i*open*2.46
      arc(c,i*1.65,2,i*4.2,y+8*open+h*.4,i*6.23,y+2.4*open+h,cream,3.45*open)
    }
    oval(c,0,1,11,7.8*open,'#e66d86')
  }
  oval(c,0,4,17.5,7,'#a94066',1.5)
  oval(c,0,2.6,16,5.55,'#ffbea7')
  oval(c,0,2,13,4.1,'#75396b')
  c.save();c.translate(0,-2.6+swing*.36+6*tuck);c.scale(1-.37*tuck,1-.5*tuck)
  oval(c,0,0,6.7,6.7,'#86bfe8',1.28)
  oval(c,-.5,-1,5.95,5.27,'#c5f6ff')
  oval(c,1,1,3.96,3.98,'#f0e2fa')
  oval(c,-2,-2.7,2.27,1.76,'#fff',0,-.46)
  oval(c,1.45,-3.5,.85,.85,'#fff')
  c.restore()
  // 前缘落在下壳上，贝珠完全被遮住。
  const rim=4.5-12.4*shut-bounce
  c.beginPath();c.moveTo(-17,3)
  c.bezierCurveTo(-15,rim,-7,rim-1,0,rim)
  c.bezierCurveTo(7,rim-1,15,rim,17,3)
  c.quadraticCurveTo(16,9,9,8.1)
  c.quadraticCurveTo(4,12.7,0,9.9)
  c.quadraticCurveTo(-4,12.7,-9,8.1)
  c.quadraticCurveTo(-16,9,-17,3);c.closePath()
  finish(c,'#fa827f',1.5)
  for(let i=-2;i<=2;i++){
    const r=i*i
    arc(c,2.2*i,rim+1.5+r*.49,5*i,rim+2.9+r*.22,6.26*i,8-r*.88,cream,1.65)
  }
  if(shut>.6)arc(c,-12,6,-1,10,12,6,'#883b60',1.37)
  bubbles(c,9,3,(age-.15)/.42,10)
}

// 两层海葵触手之间留出洞口。小丑鱼急转身潜下去，再斜着从一侧探头。
function anemone(c,t,step,motion,kind,age=Infinity){
  const hide=startle(age,.19,.78,1.13),peek=startle(age-.5,.16,.25,.54)
  const curl=startle(age-.05,.22,.59,1.09)-.41*peek,flow=Math.sin(t*2.6)
  function tendril(i,front){
    const wave=Math.sin(t*2.6+i*1.22+(front?1:0))
    const x=i*(front?5.45:7.9)+wave*1.36-i*curl*1.4
    const y=(front?4.5-8*curl:-12+2.5*curl)+wave*1.3-.62*i*i
    const base=i*(front?3.45:4.3),bend=x+2.6*flow-i*1.45
    arc(c,base,8,bend,4,x,y,ink,front?6.3:5.5)
    arc(c,base,8,bend,4,x,y,front?'#a265d9':'#7950c2',front?4.4:3.65)
    oval(c,x,y,front?2.65:2.15,front?3.2:2.76,front?'#f7a3cf':'#c29cff',.89,.26*i)
    oval(c,x-.58,y-1,.89,.94,'#fff6e5')
  }
  oval(c,0,7,15,4.6,'#694596',1.5)
  for(let i=-2;i<=2;i++)tendril(i,false)
  oval(c,0,2,13,6,'#4a316d',1.45)
  c.save()
  // 限制潜入后的轮廓，尾巴不会穿过岩架露出来。
  const lip=8-16*hide
  c.beginPath();c.moveTo(-26,-29);c.lineTo(-26,lip)
  c.quadraticCurveTo(-12,lip,-9,6);c.lineTo(11,6)
  c.quadraticCurveTo(13,lip,24,lip);c.lineTo(24,-29);c.closePath();c.clip()
  c.translate(1+1.7*flow*(1-hide)+1.2*peek,-6+Math.sin(3*t)+19.6*hide-14.25*peek)
  c.rotate(-.13+.12*flow+.36*startle(age,.12,.13,.32)-.27*peek)
  c.scale(1-.26*hide,1-.11*hide)
  c.save();c.translate(-9,0);c.rotate(.26*Math.sin(8*t))
  c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(-10,-11,-10,-.8)
  c.quadraticCurveTo(-10,9,1,0);finish(c,'#ff8a24',1.85)
  arc(c,-7,-3,-8,0,-7,2.6,'#fff0bf',1.85);c.restore()
  oval(c,-1,-5.6,6,3,'#ff781d',1.54,.09)
  oval(c,1,0,12.5,7.23,'#ff841f',1.66)
  oval(c,2.5,3.4,8.35,2.43,'#ffcf80')
  for(const x of [-6.6,2]){
    const h=x<0?4.73:6.26
    arc(c,x,-h,x-3.38,0,x,h,ink,5.1)
    arc(c,x,-h,x-3.38,0,x,h,'#fff8dc',3.21)
  }
  oval(c,-.4,2.52,3.76,2.17,'#ec561e',1.15,-.44+.34*flow)
  eye(c,7,-1.64,t,hide)
  arc(c,9,2.1,10,3.34,12,1.49,ink,1.15)
  c.restore()
  for(let i=-3;i<=3;i++)tendril(i,true)
  bubbles(c,-8,-6,(age-.06)/.54,8)
}

// 河豚猛吸一口水，腹部先鼓起，短刺一根根竖起。泄气时朝后退，嘴边留下一串气泡。
function puffer(c,t,step,motion,kind,age=Infinity){
  const puff=startle(age,.23,.62,1.09),spines=startle(age-.09,.13,.57,.84)
  const exhale=startle(age-.59,.18,.26,.52),wave=Math.sin(t*3.7)
  const wobble=age<1?Math.sin(31*age)*puff*(1-age):0
  const x=13.25+3.65*puff,y=9.7+7.35*puff
  c.translate(1.5+wave*.9-6.3*exhale,-1.35+.91*wave-8.5*puff)
  c.rotate(.078*wave+.17*wobble-.13*exhale)
  c.save();c.translate(-x+2,0);c.rotate(.25*Math.sin(t*7))
  oval(c,-5.4,0,5.13,6.1,'#e8943b',1.46)
  for(let i=-1;i<=1;i++)arc(c,-7.8,i*3.24,-4,i*2.31,-2,0,'#ffde80',1.28)
  c.restore()
  if(spines>0){
    for(let i=0;i<15;i++){
      if(i===0||i===7||i===8)continue
      const a=tau*i/15,r=1/Math.hypot(Math.cos(a)/x,Math.sin(a)/y)
      c.save();c.rotate(a)
      c.beginPath();c.moveTo(r-3,-2.7);c.lineTo(r+4.3*spines,0);c.lineTo(r-3,2.7)
      finish(c,'#ffe8a2',1.23);c.restore()
    }
  }
  oval(c,0,0,x,y,'#e99c38',1.59)
  oval(c,0,-y*.14,x-.81,y*.79,'#ffc947')
  oval(c,.86,y*.32,x*.84,y*.63,'#fff1bb')
  for(let i=0;i<6;i++){
    const a=i*.481-2.74
    oval(c,.78*x*Math.cos(a),.7*y*Math.sin(a),i%2?1.63:1.19,1.31,'#9d5832')
  }
  oval(c,-x*.4,-y*.79,2.68,1.05,'#fff5b2',0,-.34)
  oval(c,-x*.63,1.3,4.46,3.26,'#ef9731',1.23,-.39+.45*wave)
  oval(c,-x*.64,.5,2.73,1.43,'#ffda5c',0,-.39+.45*wave)
  for(const side of [-1,1]){
    eye(c,4+side*4.42,-2.92-puff,t,puff)
    oval(c,4+side*5.44,2.76,1.87,1.1,'#f49b79')
  }
  const h=1.15+1.24*puff+.97*exhale
  oval(c,4.6,2.44,2.46,h,'#f88748',1.06)
  oval(c,4.6,2.44,1.25,h*.59,ink)
  bubbles(c,6,2,(age-.64)/.54,15)
}
module.exports={pearl,anemone,puffer}
