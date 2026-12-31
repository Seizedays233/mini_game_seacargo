'use strict'
// 稳定的背景、带有真实落点的箱体和飞散碎瓷分开绘制。图中洞底宽 390，高 585。
const files=['art/shrimp-grotto.jpg','art/porcelain-crates.png']
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
function create(c,image){
  const sprites=[]
  function load(){
    if(!image)return
    for(let i=0;i<files.length;i++)if(sprites[i]===undefined){
      sprites[i]=null
      image(files[i],a=>{if(a?.width)sprites[i]=a})
    }
  }
  function debris(a,age,{oval}){
    const dt=age-a.smashed
    if(dt>=1.1)return
    if(dt<.27){
      c.save();c.globalAlpha*=1-dt/.27
      oval(a.x,a.y+12,19+dt*90,6+dt*42,'#deffff',0,1.75)
      c.restore()
    }
    for(let i=0;i<15;i++){
      const ang=i*2.4+a.tilt,v=26+(i*73%33)
      const f=dt/(.36+(i*13%24)*.012)
      const k=Math.min(1,f),after=clamp((f-1)/.32)
      const h=(68+i*6)*(k*(1-k)+after*(1-after)*.09)
      const d=k*(1.26-.26*k)+after*.09
      const wood=i%3===0
      c.save()
      c.globalAlpha*=clamp((1.10-dt)*2.05)
      c.translate(a.x+Math.cos(ang)*v*d,a.y+(10+Math.sin(ang)*v*.52)*k-h)
      c.rotate(ang+(k+.15*after)*(i%2?4:-6))
      c.scale(1,.35+.65*Math.abs(Math.cos(k*i)))
      c.lineWidth=1.3;c.lineJoin='round';c.strokeStyle=wood?'#53241a':'#0c2753'
      c.fillStyle=wood?'#d78230':'#daefff'
      c.beginPath()
      if(wood){
        c.moveTo(-10,-3);c.lineTo(10,-2);c.lineTo(7,0);c.lineTo(9,2);c.lineTo(-9,3)
      }else{
        c.moveTo(-6,-4);c.quadraticCurveTo(-5,1,4,5);c.lineTo(7,-3);c.lineTo(3,-1)
      }
      c.closePath();c.fill();c.stroke()
      c.strokeStyle=wood?'#ffcf66':'#0c56bb';c.lineWidth=1.55
      c.beginPath();c.moveTo(wood?-8:-4,-1);c.quadraticCurveTo(-2,-.6,wood?6:4,wood?-1:3);c.stroke()
      c.restore()
    }
  }
  function box(a,t,brushes){
    if(a.gone){debris(a,t,brushes);return}
    c.save()
    c.translate(a.x,a.y);c.rotate(a.tilt)
    brushes.oval(0,17,23,8,'#02234470')
    const art=sprites[1]
    if(art){
      // 图集四格有不同的内边距，木箱外沿和命中框对齐。
      const sx=a.kind%2? .729:.268,sy=a.kind>1?.73:.26
      const crop=.403*art.width
      c.drawImage(art,sx*art.width-crop/2,sy*art.height-crop/2,crop,crop,-26,-28,52,53)
    }else{
      c.fillStyle='#a35c24';c.fillRect(-21,-17,42,34)
      brushes.oval(0,-9,17,9,'#dbefff',0)
      brushes.oval(0,-9,14,6,'#2154ae',0,2)
    }
    c.restore()
  }
  function floor(q,T,H,{glow,oval}){
    load()
    const t=q.age,a=sprites[0]
    c.save()
    c.fillStyle='#031432';c.fillRect(0,T,390,H)
    if(a){
      c.drawImage(a,0,0,390,585)
      // 上下画面边缘向深色岩缝收束，兼容长屏和短屏视口。
      if(T<0)c.drawImage(a,0,0,a.width,22,0,T,390,-T+1)
      if(T+H>585)c.drawImage(a,0,a.height-18,a.width,18,0,584,390,T+H-584)
      for(const [y,v] of [[50,-90],[526,650]]){
        const dark=c.createLinearGradient(0,y,0,v)
        dark.addColorStop(0,'#02153900');dark.addColorStop(1,'#021539')
        c.fillStyle=dark;c.fillRect(0,v<0?T:y,390,v<0?y-T:T+H-y)
      }
    }else{c.fillStyle='#076484';c.fillRect(44,89,290,300);c.fillRect(150,384,85,201)}
    c.globalCompositeOperation='lighter'
    for(const [x,y] of [[92,45],[325,72],[140,432],[242,433]]){
      c.save();c.globalAlpha=.38+.1*Math.sin(3*t+x)
      glow(x,y,41,'#ffb42bca');c.restore()
    }
    // 底部水光向外涌，标出唯一的回程通道。
    glow(192,554,61,'#56fbe875')
    c.restore()
    for(let i=0;i<11;i++){
      const k=(t*.44+i*.41)%1
      c.save();c.globalAlpha*=Math.sin(Math.PI*k)*.7
      oval(191+29*Math.cos(i*27+t),573-k*74,1+i%3,1+i%3,'#bbffff',0,1)
      c.restore()
    }
  }
  function cargo(q,brushes){
    for(const a of q.crates)box(a,q.age,brushes)
    if(q.phase==='spill'){
      const k=clamp(q.time/.8),a=q.from,b=q.landing,e=k*(2-k)
      const x=a.x+(b.x-a.x)*e,y=a.y+(b.y-a.y)*e-160*k*(1-k)
      const size=clamp(k*3)
      c.save();c.translate(x,y+Math.sin(q.age*3)*3*k);c.rotate((1-k)*-.79)
      brushes.glow(0,0,43*size,'#ffe689cf')
      c.scale(1,.22+.78*clamp(k*2))
      if(size)brushes.drawFragment(c,2,0,0,48*size)
      c.restore()
    }
  }
  return {preload:load,floor,cargo}
}
module.exports={files,create}
