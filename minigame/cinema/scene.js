'use strict'
const {ovalPath,rounded}=require('./drawing')
const W=390,H=W*16/9
const ink='#081633',ivory='#fff6d8',mint='#79fce0',gold='#ffcf62',pi=Math.PI,tau=pi*2
const sat=t=>Math.max(0,Math.min(1,t)),jitter=i=>{const v=Math.sin(i*174.129+12.356)*47901;return v-Math.floor(v)}
const ease=(a,b,v)=>{const s=sat((v-a)/(b-a));return s*s*(3-2*s)}
const mix=(a,b,v)=>a+(b-a)*v

function scene(c,A,script){
 function push(x=0,y=0,z=1,r=0,opacity=1){c.save();c.translate(x,y);c.rotate(r);c.scale(z,z);c.globalAlpha*=sat(opacity)}
 function pop(){c.restore()}
 function style(f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
 function box(x,y,w,h,r,f,s,v=1){c.beginPath();rounded(c,x,y,w,h,r);style(f,s,v)}
 function ellipse(x,y,w,h,f,s,v=1){c.beginPath();ovalPath(c,x,y,w,h,0,0,tau);style(f,s,v)}
 function disk(x,y,r,f,s,v){ellipse(x,y,r,r,f,s,v)}
 function poly(p,f,s,v=1){c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);if(f)c.closePath();style(f,s,v)}
 function line(x,y,u,v,f,w){poly([x,y,u,v],null,f,w)}
 function path(parts,f,s,v){
  c.beginPath()
  for(const p of parts){
    if(p.length===2)c.moveTo(...p)
    else if(p.length===4)c.quadraticCurveTo(...p)
    else c.bezierCurveTo(...p)
  }
  style(f,s,v)
 }
 function fill(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function grad(x,y,u,v,...colors){let g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
 function shade(y,h,...colors){fill(0,y,W,h,grad(0,y,0,y+h,...colors))}
 function glow(x,y,r,co,p=1){
  if(p<=.001||r<.1)return
  push(x,y,1,0,p);let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,co);g.addColorStop(.48,co+'66');g.addColorStop(1,co+'00')
  fill(-r,-r,2*r,2*r,g);pop()
 }
 function star(x,y,r,f='#fff7cc'){if(r<.3)return;push(x,y,r);path([[0,-1],[.08,-.07,.79,0],[.08,.05,0,1],[-.06,.06,-.79,0],[-.1,-.07,0,-1]],f);pop()}
 function label(s,x,y,h,f=ivory,bold=true,align='center',max=Infinity){
  c.fillStyle=f;c.textAlign=align;c.textBaseline='middle';c.font=(bold?'bold ':'')+h+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
  if(max===Infinity)c.fillText(s,x,y);else c.fillText(s,x,y,max)
 }
 function pic(img,x,y,w,h){c.drawImage(img,x,y,w,h??w*img.height/img.width)}
 function cover(img,x,y,w,h){const z=Math.max(w/img.width,h/img.height),u=w/z,v=h/z;c.drawImage(img,(img.width-u)*.5,(img.height-v)*.5,u,v,x,y,w,h)}
 function sel(t){let i=script.length-1;while(i>0&&script[i].t>t+1e-8)i--;return i}
 function textfx(t,title,subtitle='',show=true){
  const i=sel(t),r=script[i],dt=t-r.t,col=r.who==='阿波'?mint:r.who==='老焦'?gold:'#ffad6e'
  if(!show)return
  if(title){
  shade(0,106,'#021129f4','#05173396','#06153000')
  push(0,0,1,0,.98)
  label(title,18,32,14.6,ivory,true,'left')
  if(subtitle)label(subtitle,18,56,12.2,'#ffdf85',true,'left')
  pop()
  }
  if(!r.who)return
  const y=552
  shade(468,115,'#01173400','#04132aaa','#04132b')
  fill(0,583,W,H-582,'#04132b')
  box(15,y,360,125,16,'#0b293f','#53849a',1.35)
  box(29,y+12,61,27,8,col)
  label(r.who,59.5,y+25.5,16.4,ink)
  label(r.role,100,y+26,13,col,true,'left')
  const beat=r.beats.find(b=>dt>=b.at&&dt<b.at+.114)
  if(beat)for(let k=0;k<3;k++){const l=(k===1?6.5:4.5)*(.6+.4*Math.cos(27*dt+2*k));let x=108+13*r.role.length+4*k;line(x,y+26-l,x,y+26+l,col,2)}
  let count=0
  while(count<r.letters.length&&r.letters[count]<=dt)count++
  for(let j=0;j<r.lines.length&&count>0;j++){
    const s=r.lines[j]
    label(s.slice(0,count),31,y+64+j*26,Math.min(16.3,324/s.length),ivory,false,'left');count-=s.length
  }
 }
 function particles(t,n=62){
  for(let j=0;j<n;j++){
  let x=jitter(j+17)*410-10+6*Math.sin(t*.82+j*7),y=700-((jitter(j)*740+t*(5+12*jitter(j+26)))%740),r=.4+jitter(j+46)*1.15
  if(j%6===0)bubble(x,y,r*3.6,.55)
  else disk(x,y,r,'#abf5ff69')
  }
 }
 function bubble(x,y,r,p=1){
  if(r<.2)return
  push(x,y,1,0,p)
  disk(0,0,r,'#65dcfc32','#9af4ffd9',Math.min(r*.15,1.3))
  c.beginPath();c.arc(0,0,r*.72,pi*1.12,pi*1.44);style(null,'#e3fdff',Math.max(.5,r*.13))
  disk(.42*r,.4*r,.12*r,'#d9fffe');pop()
 }
 function underwater(t,depth=1){
  cover(A.shot3,-9,-7,W+18,H+14)
  push(0,0,1,0,depth)
  for(let i=0;i<6;i++){let x=52*i+42+18*Math.sin(.5*t+i*12);poly([x,-1,x+25,-1,x-30,525,x-120,525],grad(0,0,0,520,'#94f3ff24','#5cdaf000'))}
  glow(175+53*Math.sin(.4*t),190,280,'#31dcf2',.12)
  pop()
  particles(t)
 }
 function dissolve(t,d=.25,col='#03142d'){if(t>=0&&t<d){push(0,0,1,0,1-ease(0,d,t));fill(0,0,W,H,col);pop()}}
 function blink(t,at,d=.46,color='#fffff7'){
  const k=t-at;if(k>=-.05&&k<=d){push(0,0,1,0,k<0?ease(-.05,0,k):1-ease(.033,d,k));fill(0,0,W,H,color);pop()}
 }
 function endfade(t,T){if(t>T-.45){push(0,0,1,0,ease(T-.45,T-.03,t));fill(0,0,W,H,'#020d23');pop()}}
 function windowDust(t){for(let i=0;i<42;i++){let x=jitter(i+84)*425-20+Math.sin(t+i)*6,y=(jitter(900+i)*600+t*(4+jitter(i*2)*8))%600;disk(x,y,jitter(i)*1.38,'#ffdc945e')}}
 function office(t){
  pic(A.shot2,0,0,390,585)
  glow(208,54,63,'#ffe587',.38+.08*Math.sin(3*t))
  const signal=.35+.6*Math.sin(17*t)**2
  glow(64,311,14,'#ff5023',signal);disk(64,310,2.7,'#ffdd72')
  for(let k=0;k<3;k++){
    const q=(t*1.5+k/3)%1
    push(20,253,1,0,.84*(1-q));c.beginPath();c.arc(0,0,7+22*q,-1.18,-.24);style(null,'#8fffea',1.55);pop()
  }
  for(let i=0;i<6;i++)star(287+(i*17)%60,155+(i*19)%25,3.8*Math.sin(2.4*t+i*2.7))
  windowDust(t)
 }
 function parcel(x,y,z,stamp=0){
  push(x,y,z)
  ellipse(1,53,93,10,'#57100169')
  box(-84,-39,168,95,9,grad(0,-38,0,56,'#ffbc58','#cb6524'),ink,3.8)
  poly([-84,-34,-69,-58,71,-58,84,-34],'#ffdd82',ink,3.6)
  box(-84,-36,168,14,4,'#eb9739','#6a351a',1.6)
  box(-82,-35,164,3,1,'#fff0a4')
  fill(-81,4,162,13,'#93372a');fill(-82,4,164,9,'#e94f39')
  box(-49,-35,14,89,1,'#a32920');box(-49,-35,11,89,1,'#fc5937')
  poly([-49,-36,-42,-56,-30,-56,-36,-36],'#ff8154')
  box(-28,-14,101,55,4,ivory,'#a96432',1.3)
  for(let i=0;i<9;i++){line(-22+10.8*i,-10,-19+10.8*i,-10,i%2?'#2e828f':'#df6352',2)}
  label('联合摄影师',23,4,13,ink)
  if(stamp>0) {
  push(22,25,1+.5*(1-stamp),-.072,stamp)
  box(-41,-9,82,18,2,null,'#bf3120',1.51);label('−3600 m',0,.3,13,'#bf3120');pop()
  }else{line(-16,27,60,27,'#9c765c',1)}
  push(-42,-43,.92,-.15)
  path([[0,0],[-7,-28,-38,-16,-23,-4],[-14,1,0,1],[0,0],[12,-26,33,-16,22,-5],[15,1,0,2]],'#ff5532',ink,3)
  disk(0,0,6.5,'#ef382a',ink,2.3);pop()
  pop()
 }
 return {c,A,script,W,H,ink,ivory,mint,gold,pi,tau,sat,jitter,ease,mix,push,pop,style,box,ellipse,disk,poly,line,path,fill,grad,shade,glow,star,label,pic,sel,textfx,bubble,underwater,dissolve,blink,endfade,windowDust,office,parcel}
}
module.exports={scene,W,H}
