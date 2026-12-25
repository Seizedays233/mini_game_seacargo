'use strict'

// 第一章片尾独立分镜。轮廓和配色取自 minigame/boss-art.js 的常态灯母。
// 仅用传入的秒数采样，跳转、暂停和逐帧导出时姿态保持一致。

const tau=2*Math.PI, ink='#041e36', white='#fffde4', sides=[-1,1]
const {sin,cos}=Math
const clamp=a=>Math.max(0,Math.min(1,a))
const blinkAt=t=>Math.pow(Math.max(0,cos(t*1.61-2.49)),79)
function brush(c,calm,sleep){
const light=(1-.42*calm)*(1-.8*sleep)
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
  c.save();c.globalAlpha*=intensity*light;dot(x,y,r,g);c.restore()
}
function sparkle(x,y,r,k){
  plate([x,y-r,x+r*.2,y-r*.19,x+r*.72,y,x+r*.2,y+r*.19,x,y+r,x-r*.2,y+r*.19,x-r*.72,y,x-r*.2,y-r*.19],k)
}
function gem(x,y,r,k,d){
  plate([x,y-r,x+r*.73,y,x,y+r,x-r*.73,y],d,ink,2)
  plate([x,y-r*.85,x+r*.58,y,x,y+r*.52,x-r*.58,y],k)
  plate([x,y-r*.85,x,y,x-r*.58,y],white)
}

function mix(a,b,r){
  return '#'+[1,3,5].map(i=>{
    const start=parseInt(a.slice(i,i+2),16),end=parseInt(b.slice(i,i+2),16)
    return Math.round(start+(end-start)*r).toString(16).padStart(2,'0')
  }).join('')
}

// 松劲时腕足先沉，发光的末端略慢半拍。
function tendril(i,t,s,p,curl){
  const wave=t*2.74+i*1.76+s*.7
  const amp=1-.48*sleep
  const a=sin(wave)*amp, f=sin(wave-1.5)*amp, v=sin(wave-2.8)*amp
  const drift=calm*13+sleep*25
  const x=[74,99,94][i]+v*(i===2?8:6)+sleep*(i===0?4:-3)
  const y=[-78,-52,6][i]+f*8+drift*(i===2 ? .69 : 1)
  const mx=[72,89,73][i]+f*6, my=[-22,-7,38][i]+a*6+(i===2 ? .24 : .5)*drift
  const tx=i===2?19:9*a,ty=i===2?f*9:-22+sleep*7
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
    dot(x,y,5,p.heart,p.rim,1)
    dot(x-1.2,y-2,1.7,white)
    glow(x,y,18,p.heart,.5)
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
function tiara(t,p){
  const h=.7*sin(t*3)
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
  sparkle(0,top+1,(4+sin(5*t))*light,white)
  c.restore()
}
function bell(t,p,closed){
  const dome=c.createRadialGradient(-17,-42,0,0,-6,73)
  dome.addColorStop(0,p.rim);dome.addColorStop(.37,p.bell)
  dome.addColorStop(.79,p.body);dome.addColorStop(1,p.shade)
  path(0,-56,[[42,-56,64,-26,68,3],[70,16,57,23],[35,34,-35,34,-57,23],
    [-70,16,-68,3],[-64,-26,-42,-56,0,-56]],dome,ink,3)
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
  // 暗色面罩是小水母的特征。眼尾沿同一条曲线放松，合眼时保留眼睑。
  path(0,-11,[[29,-29,50,-13,44,13],[41,32,17,37],[0,46,-17,37],
    [-41,32,-44,13],[-50,-13,-29,-29,0,-11]],
    gradient(-15,58,'#0b1642','#131439',p.shade),ink,3)
  for(const s of sides){
    c.save();c.scale(s,1)
    const lift=calm*6, a=1-closed
    path(0,-12-lift,[[18,-24-lift*.51,35,-22,47,-10+lift],[34,-14+lift,28,-9,22,-7-lift*.5],[9,-lift*1.35,0,-6-lift]],p.shade,ink,2)
    path(0,-14-lift,[[20,-27-lift*.38,34,-22,46,-12+lift],[30,-20+lift*.75,21,-11-lift*.33,9,-9-lift]],p.vein)
    path(6,-15-lift,[[22,-25,33,-20+lift*.65]],null,p.rim,1.8)
    glow(19,6,20,p.heart,.37*a)
    // 外眼角从上挑放平，最后连同瞳孔一起收至一条柔和弧线。
    c.save();c.translate(19,6)
    if(a>.012){
      c.scale(1,a)
      path(-12,0,[
         [-2,-3-lift,9,-6-lift*.3,16,-12+lift*1.6],
         [13,-9+lift*1.4,12,-6+lift],
         [17,-8+lift],[13,-5+lift,11,-2+lift*.62],
         [7,10,-6,10,-12,0]
      ],p.heart)
      path(-9,1,[[0,-1-lift*.93,9,-5+lift*.44],[4,4,-4,5]],white)
      oval(-.5+calm,1,1.9+1.6*calm,5.1,p.shade)
      dot(-1.1,.1,1.18,white)
    }
    c.restore()
    c.save();c.globalAlpha*=closed
    path(8,6,[[15,12,24,13,30,4]],null,p.heart,3.1)
    path(27,7,[[31,7,33,5]],null,p.heart,1.7)
    c.restore()
    path(12,25,[[33,22,42,10],[36,28,19,32]],p.body)
    path(12,30,[[32,26,38,18]],null,p.vein,2.6)
    for(let i=0;i<3;i++)dot(28+4*i,15-2.2*i,1.55-i*.22,p.rim)
    c.restore()
  }
  const y=-22
  plate([0,y-15,11,y,0,y+19,-11,y],gradient(y-14,31,white,'#ffcb61','#d67435'),ink,2.5)
  gem(0,y,10.5,p.heart,p.shade)
  glow(0,y,13,p.heart,.4)
  // 垂在下缘的灯芯，长度随伞盖呼吸变化。
  const pulse=sin(t*(4.6))
  path(-13,23,[[0,15,13,23],[11,38,0,48],[-11,38,-13,23]],p.body,ink,2.3)
  gem(0,32,11+pulse,p.vein,p.shade)
  glow(0,31,15,p.vein,.43+.16*pulse)
}

function mother(t){
  const p={rim:'#a6fbff',bell:'#599afb',body:'#5943c9',shade:'#302481',arm:'#806bed',vein:'#54faff',heart:'#ffc386'}
  const dim=1-light
  p.rim=mix(p.rim,'#86c7fc',dim)
  p.vein=mix(p.vein,'#7392fc',dim)
  const beat=sin(t*2.17), swell=beat*(1-.47*sleep)
  const curl=.028*(1+swell)+.05*sleep
  c.translate(0,5+2*swell)
  c.rotate(.016*sin(t*1.53)+.059*sleep)
  glow(0,0,116,p.vein,.25)
  for(const s of sides){
    c.save();c.scale(s,1)
    for(let i=0;i<3;i++)tendril(i,t*.62,s,p,curl)
    for(let i=2;i>=0;i--)ribbon(i,t*.57,s,p,curl+.12*sleep)
    c.restore()
  }
  c.scale(1+.036*swell,1-.044*swell)
  tiara(t*.57,p)
  bell(t*.57,p,1-(1-blinkAt(t))*(1-sleep))
}

function kid(t){
  const beat=sin(t*3.15+.4), bounce=beat*(1-.66*sleep)
  const lid=1-(1-blinkAt(t*1.13+.27))*(1-sleep)
  const mint=mix('#acfff8','#96d7f6',sleep)
  c.translate(0,-3+2.3*bounce)
  c.rotate(.046*sin(t*2.06)-.13*sleep)
  glow(0,0,61,'#4aefff',.37)
  for(const s of sides){
    c.save();c.scale(s,1)
    for(let i=0;i<2;i++){
      const f=sin(3.15*t+i+s)
      const x=11+i*15+(8-3*sleep)*f
      const y=48-9*i+4*bounce-9*sleep
      path(7+i*14,9,[[4+16*i,31,x-10,38-8*i,x,y],[x+5,y+4,x+8,y-3,x+5,y-7],
        [16+22*i,27,27+i*11,18,22+i*12,13]],gradient(19,28,'#4c59cd','#61cdff',mint),ink,3.3)
    }
    c.restore()
  }
  c.scale(1+.035*bounce,1-.043*bounce)
  path(-45,3,[[-46,-51,39,-59,45,3],[51,18,33,19],[12,25,-28,25,-38,18],[-49,14,-45,3]],
    gradient(-39,60,mint,'#42bdfd','#4943c8'),ink,4.4)
  path(-28,-19,[[-19,-29,-10,-29]],null,white,5)
  dot(-32,-12,2.4,white)
  path(-32,5,[[-33,-12,-18,-15,0,-9],[22,-15,33,-11,32,5],[31,19,11,27,0,26],
    [-16,26,-32,19,-32,5]],gradient(-12,40,'#102252','#15395e','#413c9d'),ink,3.8)
  for(const s of sides){
    c.save();c.scale(s,1)
    path(4,-8,[[30,-22,33,0,43,1]],null,mint,3.2)
    if(lid<.99){
      oval(13,5,4.9,8.3*(1-lid),'#ffdd91')
      oval(12.3,5-3.4*(1-lid),2.5,2.5*(1-lid),white)
    }
    c.save();c.globalAlpha*=lid
    path(6,5,[[12,12,18,9,20,5]],null,'#ffe6ac',3.9)
    c.restore()
    oval(21,13,4.4,2.1,'#fd8d9d')
    c.restore()
  }
  gem(0,-12,7,mint,'#327bb8')
  glow(0,-12,15,mint,.35)
  path(-3,13,[[0,16+sleep*2,3,13]],null,mint,2.1)
}
return {mother,kid}
}

function draw(c,x,y,scale,t,calm,sleep,who){
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.lineCap=c.lineJoin='round'
  brush(c,clamp(calm),clamp(sleep))[who](t)
  c.restore()
}
const drawMother=(c,x,y,w,t,calm=0,sleep=0)=>draw(c,x,y,w/218,t,calm,sleep,'mother')
const drawKid=(c,x,y,w,t,sleep=0)=>draw(c,x,y,w/98,t,0,sleep,'kid')
module.exports={drawMother,drawKid}
