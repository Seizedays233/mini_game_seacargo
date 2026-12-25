'use strict'
const {ovalPath,rounded}=require('./drawing')
// 海沟里的联合摄影师。所有部件按传入时钟逐帧计算，可任意寻帧。
function drawDevice(c,x,y,width,wide=false){
  c.save()
  c.translate(x,y)
  c.scale(width/136,width/136)
  c.lineJoin=c.lineCap='round'
  octopus.device(c,0,wide,0,0)
  c.restore()
}
function octopus(c,t,mode='shoot'){
  octopus.actor(c,t,mode)
}
;(function(){
  const ink='#0f1733',skin='#ff6257',cream='#fff6ce',coral='#ff8470'
  const {sin,cos,PI}=Math
  const clamp=t=>Math.max(0,Math.min(1,t))
  const go=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
  const wave=(t,a,b,d)=>go(t,a,b)*(1-go(t,b,d))
  const mix=(a,b,t)=>a+(b-a)*t
  function paint(c,fill,stroke,w){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function oval(c,x,y,rx,ry,col,border,w=3,ang=0){
    c.beginPath();ovalPath(c,x,y,rx,ry,ang,0,2*PI);paint(c,col,border,w)
  }
  function box(c,x,y,w,h,r,col,border,line=3){
    c.beginPath();rounded(c,x,y,w,h,r);paint(c,col,border,line)
  }
  function trace(c,pts,col,edge,w=3){
    c.beginPath();c.moveTo(...pts[0])
    for(const p of pts.slice(1)){
      if(p.length===2)c.lineTo(...p)
      if(p.length===4)c.quadraticCurveTo(...p)
      if(p.length===6)c.bezierCurveTo(...p)
    }
    if(col)c.closePath()
    paint(c,col,edge,w)
  }
  function grad(c,y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x))
    return g
  }
  // 正交投影的机身、镜筒、快门和取景器，旋转时远近表面按深度交换。
  octopus.device=function(c,yaw,wide,press,shine){
    const v=cos(yaw),s=sin(yaw),u=Math.abs(v),front=v>=0
    const a=13*s,side=56*v
    const d=wide?33:21,b=wide?28:36
    const x=b*v
    function cap(cx,w,h,y,base,light,deep,z){
      const xx=cx*v+z*s,ww=w*u+13*s
      box(c,xx-ww/2,y,ww,h,3,deep,ink,3.7)
      box(c,xx-ww/2+.5,y+1,ww-1,h*.53,2,base)
      box(c,xx-ww/2+2,y+1,Math.max(1,ww*.48),1.65,1,light)
    }
    cap(-36,20,15,-40,'#c9fdfc','white','#4b8497',-3)
    cap(b,d,16,-41+5*press,'#ff5247','#ffd4a6','#b9283e',0)
    const l=-Math.abs(side)-a,r=-l
    for(const sign of [-1,1]){
      if(u<.08)continue
      oval(c,sign*56*v,0,10*u+2,11,'#f3ad45',ink,4)
      oval(c,sign*56*v,0,4.5*u+.1,5,ink)
    }
    box(c,l,-30,r-l,60,7,grad(c,-30,60,'#ffc65c','#874127','#693531'),ink,4)
    box(c,l+1,-21,r-l-2,37,2,'#252c46')
    const far=v>0?-a:a,near=v>0?a:-a
    if(s>.05){
      box(c,l+1,-27,r-l-2,6,1,'#f39b41')
      box(c,l+1,18,r-l-2,4,1,'#db792e')
    }
    c.save()
    c.translate(near,0);c.scale(Math.max(.001,u),1)
    if(u>.03){
      box(c,-55,-29,110,58,6,'#bb5b21',ink,3)
      box(c,-53,-27.5,106,52,5,grad(c,-29,52,'#ffdb6f','#f5a634','#f99e29'))
      box(c,-50,-26,100,3,1.5,'#fff1af')
      box(c,-54,-15,108,30,2,'#182038')
      box(c,-52,-12,104,24,2,'#294659')
      if(!front){
        box(c,-43,-24,64,46,4,'#324455',ink,3.5)
        box(c,-39,-20,56,38,2,grad(c,-19,38,'#172338','#0a2740','#305568'),'#081530',2)
        trace(c,[[-36,2],[-14,-19],[1,-19],[-33,14],[-36,14]],'#6eafbb45')
        trace(c,[[-25,16],[10,-19],[15,-19],[-19,16]],'#7cb1ba29')
        box(c,27,-20,17,9,2,'#9de0dc',ink,3)
        oval(c,35,-1,6,6,'#ff5145',ink,2.5)
        oval(c,35,13,5,5,'#ffd364',ink,2.5)
      }else{
        for(let i=0;i<5;i++)box(c,34+i*3.5,-9,2.2,18,1.1,'#111a31')
        oval(c,-40,0,6,6,'#ff464d',ink,2)
        oval(c,-41,-1.8,2.8,2.1,'#ffccb2')
        for(const k of [-1,1])oval(c,k*46,20,1.9,1.9,'#965624')
      }
    }
    c.restore()
    if(s>.02){
      const cx=-side
      box(c,cx-7*s,-10,14*s,20,4,'#b97634',ink,2.8)
      oval(c,cx,0,s*4.8,5,'#ffdc69',ink,2)
    }
    // 镜头外筒在侧视图中仍可见，机身后方遮挡其余部分。
    c.save()
    if(!front){c.beginPath();c.rect(r-.8,-50,90,100);c.clip()}
    function ring(z0,z1,R,color,edge){
      const x0=z0*s,x1=z1*s
      c.beginPath();c.moveTo(x0,-R)
      ovalPath(c,x0,0,R*u+.01,R,0,-PI*.5,PI*.5,true)
      c.lineTo(x1,R);ovalPath(c,x1,0,R*u+.01,R,0,PI*.5,-PI*.5,true)
      c.closePath();paint(c,color,edge,3.5)
    }
    ring(13,21,30,grad(c,-30,60,'#fff0a0','#ffd361','#ad5b26','#f8a532'),ink)
    ring(21,29,25,grad(c,-25,50,'#62758e','#222e43','#425870'),ink)
    ring(29,33,22,'#ffc64e',ink)
    if(front&&u>.01){
      c.translate(33*s,0);c.scale(u,1)
      oval(c,0,0,18.7,18.7,grad(c,-19,38,'#65f5f4','#086697','#082756','#41cfea'),ink,2.5)
      oval(c,0,-.3,13.5,13.5,'#103463')
      oval(c,0,0,9.2,9.2,'#031430')
      oval(c,-7-1.5*shine,-8,5.2,5.2,'#fff9db')
      oval(c,8,9,2.9,2.9,'#8bffff')
      trace(c,[[-5,14],[3,17,11,12]],null,'#52f0ff',2)
      if(shine>0){
        c.globalAlpha=shine
        trace(c,[[-14,-4],[-5,-15],[8,-15],[-15,8]],'#edffff70')
      }
    }
    c.restore()
  }
  // 三阶曲线沿腕心取样，沿法线量出两侧宽度，保留末端收尖和关节连续性。
  function ribbon(c,pts,w0,w1,col,under,show,light=1){
    const count=(pts.length-2)/6,core=[],edgeA=[],edgeB=[]
    for(let part=0;part<count;part++){
      const [x1,y1,x2,y2,x3,y3,x4,y4]=pts.slice(part*6,part*6+8)
      for(let j=part===0?0:1;j<=22;j++){
        const v=j/22,u=1-v,at=(part+v)/count
        const x=u*u*u*x1+3*u*u*v*x2+3*v*v*u*x3+v*v*v*x4
        const y=u*u*u*y1+3*u*u*v*y2+3*v*v*u*y3+v*v*v*y4
        const dx=u*u*(x2-x1)+2*u*v*(x3-x2)+v*v*(x4-x3)
        const dy=u*u*(y2-y1)+2*u*v*(y3-y2)+v*v*(y4-y3)
        const m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m
        const r=w1+(w0-w1)*Math.pow(1-at,1.23)
        core.push({x,y,r,nx,ny})
        edgeA.push([x+r*nx,y+r*ny]);edgeB.push([x-r*nx,y-r*ny])
      }
    }
    const body=core[0],end=core[core.length-1]
    const p=()=>{c.beginPath();c.moveTo(...edgeA[0]);for(const xy of edgeA.slice(1))c.lineTo(...xy)
      c.arc(end.x,end.y,end.r,Math.atan2(end.ny,end.nx),Math.atan2(end.ny,end.nx)-PI,true)
      for(const xy of edgeB.slice().reverse())c.lineTo(...xy)
      c.arc(body.x,body.y,body.r,Math.atan2(-body.ny,-body.nx),Math.atan2(-body.ny,-body.nx)-PI,true);c.closePath()}
    p();paint(c,col,ink,4)
    c.save();c.clip()
    trace(c,[...core.map(o=>[o.x+o.nx*o.r*.24,o.y+o.ny*o.r*.24]),...edgeA.slice().reverse()],under)
    if(show){
      let last
      for(const v of core.slice(7,-3)){
        if(!last||Math.hypot(v.x-last.x,v.y-last.y)>v.r*1.13){
          const x=v.x+v.nx*v.r*.49,y=v.y+v.ny*v.r*.49
          oval(c,x,y,v.r*.32,v.r*.35,'#ffc99b')
          oval(c,x+.6,y+.8,v.r*.15,v.r*.17,'#f78466')
          last=v
        }
      }
    }
    if(light)trace(c,core.slice(6,-2).map(o=>[o.x-o.nx*o.r*.62,o.y-o.ny*o.r*.62]),null,'#ffb792',1.6)
    c.restore()
    p();paint(c,null,ink,3.5)
  }
  octopus.actor=function(c,t,mode){
    const gift=mode==='gift',cover=mode==='cover',live=!cover
    const at=gift?2.92:6.65
    if(cover)t=.48
    const a=gift?t+3.73:t
    const lift=cover?0:go(a,5.02,5.75)*(1-go(a,6.92,7.45))
    const grip=cover?0:go(a,5.59,6.11)*(1-go(a,6.84,7.28))
    const turn=cover||gift?1:go(a,4.10,5.00)
    const jump=cover?0:wave(a,4.04,4.53,5.08)
    const wink=cover?0:go(a,5.42,5.59)*(1-go(a,6.77,6.93))
    const press=cover?0:wave(t,at-.09,at,at+.22)
    const recoil=cover?0:wave(t,at-.015,at+.088,at+.31)
    const blink=cover?0:Math.max(...[.86,2.93,4.55,6.83].map(v=>wave(a,v-.08,v,v+.11)))
    const hover=4.7*sin(t*2.54)+1.25*sin(t*5.12)-7*jump-5*lift+3*recoil
    c.save();c.lineCap=c.lineJoin='round';c.translate(195+3*sin(t*1.8),285+hover)
    const bob=cover?0:wave(a,1.33,2.25,3.7)
    const tilt=(cover?-.055:.014*sin(t*3.7)+.164*bob-.065*jump-.055*lift)
    const happy=cover?1:gift?1:go(a,3.45,3.99)
    const eyeX=cover?0:(gift?0:-4*wave(t,.23,.43,1.14)+5.5*wave(t,1.11,1.23,1.97)-3*wave(t,2.1,2.24,2.90))
    const eyeY=cover?0:4.7*wave(a,2.97,3.24,3.94)+4.7*jump+2.8*lift
    // 六条自由腕分三层划水，另外两条绕过机身。手腕翻转时遮挡机背。
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      const q=sin(t*2.13+k*.8),p=cos(t*2.44+k*1.45)
      const u=sin(t*2.2+k*1.8+.95)
      ribbon(c,[9,0,22,37,-26,106,18+5*k*q,111+10*u,38+8*p,114+12*u,35+7*p,88+9*u,24+8*p,96+10*u],21,5,'#ce3848','#fc7664',false,0)
      ribbon(c,[17,7,43,39,37,97+8*q,81+9*p,85+8*q,102+9*p,79+7*q,86+6*p,58+8*q,78+6*p,68+9*q],23,5.8,'#ef4948','#ff9274',true)
      const x=113+6*p,y=20+12*q-14*lift
      ribbon(c,[37,-3,73,11,86,67+10*q-9*lift,x+6,y+19,x+26,y-12,x-9,y-16,x-5,y+1],19,6.4,'#ff6454','#ff9371',true)
      c.restore()
    }
    // 头部光影、额斑和脸颊。
    c.save();c.translate(-1,-49);c.rotate(tilt)
    const w=78+sin(t*3)*1.4,h=71+1.7*cos(t*3)
    oval(c,0,0,w,h,'#dd374d',ink,5.2)
    c.save();c.clip()
    oval(c,-5,-10,w+1,h-1,skin)
    oval(c,-14,-24,w-10,h-12,grad(c,-71,95,'#ff9e73','#ff7763','#ff6257'))
    oval(c,-42,-40,17,6.5,'#ffddaa',null,0,-.69)
    oval(c,-58,-24,4,3.3,'#ffdac2')
    oval(c,28,-43,7,6,'#ffb388')
    oval(c,43,-34,4,4,'#ffaf7c')
    oval(c,14,-50,3.1,2.8,'#ffe4b2')
    c.restore()
    oval(c,0,0,w,h,null,ink,5.2)
    for(const k of [-1,1]){
      const x=k*30,y=3+2*lift
      oval(c,k*56,24,10,6,'#f04054')
      for(const v of [-1,1])trace(c,[[k*56+v*3-1,25],[k*56+v*3+1,22]],null,'#ffb984',1.7)
      const close=Math.max(blink,k>0?wink:0)
      c.save();c.translate(x,y)
      if(close>.76){
        trace(c,[[-15,5],[-3,-6,8,-5,15,5]],null,ink,5)
      }else{
        const z=(1-.9*close)
        c.scale(1,z)
        oval(c,0,0,21,22.4,'#ffedcc',ink,4.2)
        oval(c,0,-2,19,18.5,'#fffaf2')
        const gx=eyeX-k*3,gy=eyeY
        oval(c,gx,gy,13.8,15,ink)
        oval(c,gx+.9,gy+9,8,3.2,'#435684')
        oval(c,gx-4.3,gy-6.3,4.8,4.8,'white')
        oval(c,gx+5.7,gy+2.6,2,2,'#fbfdff')
      }
      c.restore()
      if(!cover){
        const m=k>0?1:0
        const yy=-26-4*bob+3*m*wink
        trace(c,[[k*33,yy],[k*27,yy-4,k*23,yy-1]],null,'#9e3442',2.8)
      }
    }
    const smile=10*happy
    if(happy>.3)trace(c,[[-smile,26+9*lift],[0,30+smile+9*lift,smile,26+9*lift]],'#ffb8aa',ink,3)
    else oval(c,0,28,4.8+3*happy,6-4*happy,'#7b3044',ink,2.4)
    c.restore()
    // 相机水平偏航。卷腕先托机身，再绕到右上方按动快门。
    c.save()
    const z=1.085+.06*lift+.085*jump-.055*recoil
    c.translate(3*sin(t*1.55)*(1-lift)-4*jump,51+2*sin(t*3.1)-36*lift-8*jump-5*recoil)
    c.rotate((.024*cos(t*2.14)-.12*jump)*(1-lift)-.02*recoil)
    c.scale(z,z)
    const yaw=PI*(1-turn),reach=(56*Math.abs(cos(yaw))+13*sin(yaw)),proj=reach+11*sin(yaw)
    const armH=25-25*lift
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      ribbon(c,[43,-armH,61,-armH+6,90-16*jump,34,proj-4,20],19,12,'#dc3d48','#ff765d',false)
      c.restore()
    }
    octopus.device(c,yaw,gift,press,wave(a,4.78,5.51,6.04))
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      // 右腕的运动由按键高度约束，移到机身上缘后再落下。
      const g=k>0?grip:0,q=sin(t*2.31+k*.4),stage=go(g,0,.62),land=go(g,.47,1)
      const px=proj-7,py=2+1.3*q
      const tipX=mix(px+5*stage,gift?30:36,land)
      const tipY=mix(py,-59,stage)+land*(9+5*press)
      const guideX=proj+11+6*stage,guideY=14-29*stage
      const out=10+8*stage
      ribbon(c,[proj-7,28,proj+3,28,guideX,guideY+10+10*stage,guideX,guideY,guideX,guideY-10-15*stage,tipX+out,tipY-3-7*stage,tipX,tipY],12,8.4,skin,'#ff9172',false)
      oval(c,tipX-1.4,tipY-3,3.6,2.2,'#ffdbaf',null,0,-.31)
      c.restore()
    }
    c.restore()
    c.restore()
  }
})()
module.exports={octopus,drawDevice}
