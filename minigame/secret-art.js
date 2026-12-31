'use strict'
const {drawFragment}=require('./fragment-album')
const sheet='art/sea-secrets.png'
const clamp=v=>Math.max(0,Math.min(1,v)),tau=Math.PI*2
const tenant=require('./tenant-shrimp')
const drawBottle=require('./echo-bottle')
function create(c,image,{box,label}){
  const grotto=require('./grotto-art').create(c,image)
  let art
  function load(){
    if(art===undefined&&image){
      art=null
      image(sheet,img=>{if(img?.width&&img.height)art=img})
    }
  }
  function sprite(i,x,y,size,angle=0,flip=1){
    if(!art)return
    const cell=art.width/3
    c.save();c.translate(x,y);c.rotate(angle);c.scale(flip,1)
    c.drawImage(art,i%3*cell,Math.floor(i/3)*cell,cell,cell,-size/2,-size/2,size,size)
    c.restore()
  }
  function oval(x,y,rx,ry,color,tilt=0,stroke=0){
    c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau)
    if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'rgba(60,212,255,0)')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  function bubbles(x,y,t,h,amount=5){
    for(let j=0;j<amount;j++){
      const k=(t*.77+j*.389)%1,dx=x+Math.sin(j*23+t*3)*6,dy=y-k*h,r=1+1.9*(j%3)/2
      c.save();c.globalAlpha*=Math.sin(k*Math.PI)
      oval(dx,dy,r,r,'#91f8ff',0,.8);oval(dx-r*.38,dy-r*.44,r*.38,r*.32,'#efffff')
      c.restore()
    }
  }
  function sparkle(x,y,r,fill){
    c.beginPath()
    for(let j=0;j<8;j++){
      const a=j*tau/8,h=r*(j%2?.26:1)
      c.lineTo(x+Math.cos(a)*h*.76,y+Math.sin(a)*h)
    }
    c.closePath();c.fillStyle=fill;c.fill()
  }
  function sponge(q,p,size,t){
    const active=p===q?.at&&q.phase!=='found'
    const age=t-(p.hitAt??-1),struck=!active&&age<.54
    const hit=struck?clamp(1-age/.26):active&&q.pressed!=null?1:(p.recoil||0)*4
    const live=active&&q.phase==='idle'
    c.save();c.translate(p.x,p.y)
    oval(1,size*.32,size*.34,size*.09,'#020d326b')
    c.scale(size/512,size/512)
    const pop=active&&q.phase==='open'?q.time:-1
    // 根部贴住岩石，管口先吸气收缩，释放后回弹一次。
    const squeeze=pop<0?0:pop<.19?.22*Math.sin(Math.PI*pop/.19):-.18*Math.sin((pop-.19)*24)*Math.exp(-8*(pop-.19))
    c.translate(0,192);c.scale(1+.036*hit+squeeze*.51,1+.022*Math.sin(t*2.5+p.x)-hit*.061-squeeze);c.translate(0,-192)
    c.save();c.globalAlpha*=.92;sprite(3,0,0,512);c.restore()
    const holes=[[-109,-61,52,21,-.32],[12,-151,63,27,-.06],[109,-24,44,18,.33]]
    for(let i=0;i<3;i++){
      const [x,y,w,h,a]=holes[i],flash=struck&&p.lit===i
      const calling=flash||live&&q.lit===i&&q.pulse>0
      const held=live&&q.pressed!==null&&i===q.notes
      const lit=active&&(q.phase==='open'||live&&(q.flare>0||i<q.notes))
      if(!art)oval(x,y,w,h,'#55dbe7',a,10)
      // 第一轮答完只留一圈金边，第二轮仍能看清每个孔亮起和熄灭的时机。
      if(live&&q.round>0)oval(x,y,w+9,h+8,'#ffd777',a,10)
      if(!lit&&!calling&&!held)continue
      if(flash){c.save();c.globalAlpha*=clamp((.54-age)/.24)}
      const tone=lit?'#ffdc70':'#86ffff'
      const answering=flash||held||lit||live&&q.notes>0
      glow(x,y,w*1.78,lit?'#ffcc4cdb':answering?'#72fbffef':'#72fbff95')
      oval(x,y,w,h,answering?(calling||held?'#fffdeb':tone):'#7af2ff',a)
      oval(x,y,w+5,h+6,tone,a,7)
      if(calling||held){
        const grow=1+((t*2.5)%1)*.64
        oval(x,y-14,w*grow,h*grow,'#ccfffb',a,6)
        if(answering)bubbles(x,y,t,156)
      }
      if(flash)c.restore()
    }
    c.restore()
    if(struck||live&&(q.pressed!==null||q.flare>0||q.notes&&q.pulse>0))bubbles(p.x+1,p.y-18,t,24,3)
  }
  const brushes={sprite,glow,bubbles,sparkle,oval,drawFragment}
  function world(s){
    const q=s.secret
    load()
    const far=a=>Math.abs(a.x-s.p.x)>490||Math.abs(a.y-s.p.y)>870
    // 各株按自己的位置裁剪，远离藏图海绵时主航道上的同类仍然可见。
    if(s.sponges)for(const a of s.sponges)if(!far(a))sponge(q,a,56+5*Math.sin(a.x+a.y),s.clock)
    if(!q)return
    const t=q.age,p=q.at,r=q.landing
    if(!q.inside&&far(p)&&(!q.cave||far(q.cave)))return
    c.save()
    if(q.bit===1){
      if(q.phase==='open')drawBottle(c,q,brushes)
    }else if(q.inside)grotto.cargo(q,brushes)
    else{
      if(!far(q.cave))grotto.preload()
      tenant(c,q,brushes)
    }
    if(q.phase==='drop'&&(q.bit===1||q.inside)){
      const x=r.x,y=r.y+Math.sin(t*3)*3
      glow(x,y,43,'#ffe689d8')
      drawFragment(c,q.bit,x,y,48)
      for(let j=0;j<4;j++){
        const a=t*.86+j*Math.PI/2
        sparkle(x+Math.cos(a)*28,y+Math.sin(a)*21,3+2*Math.sin(4*t+j),'#fff6be')
      }
    }
    if(q.phase==='found'&&q.time<.7&&(q.bit===1||q.inside)){
      const k=q.time/.7
      c.globalAlpha*=1-k*k
      for(let j=0;j<13;j++){
        const a=tau*j/13
        sparkle(r.x+Math.cos(a)*k*56,r.y+Math.sin(a)*k*50,5-k*3,'#ffec9e')
      }
    }
    c.restore()
  }
  function reward(s,top){
    const q=s.secret
    if(q?.phase!=='found'||q.time>=4.15||s.mode!=='play')return
    const t=q.time,k=clamp(t/.24)*clamp((4.15-t)/.4)
    const y=top+116-12*(1-k)
    c.save();c.globalAlpha*=k
    box(23,y-29,215,58,15,'#07243bf5','#ffda79',1.6)
    drawFragment(c,q.bit,60,y,56)
    label('神秘地图碎片',97,y-9,16,'#ffdf8a',true,'left')
    label(q.trial?'试玩 · 刷新可重试':'已收入藏品柜',97,y+12,12,'#b8fff2',true,'left')
    c.restore()
  }
  return {world,reward,floor:(q,T,H)=>grotto.floor(q,T,H,brushes)}
}
module.exports={create,sheet}
