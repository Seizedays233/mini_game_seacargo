'use strict'
const createArt=require('./boss-art')
const voice=require('./voice')
const crab=require('./crab')
const queen=require('./queen')
const deepBattle=require('./deep-battle')
const deepArt=require('./deep-art')
module.exports=function createBattleView(c,{box,line,label,ring,gradient}){
 const trench=deepArt(c)
 const creature=createArt(c),tau=2*Math.PI
 const white='#f2fffe',mint='#6cfbd8',amber='#ffd485',ink='#061e32'
 const color=b=>!b.big?(b.phase===2?'#ff593c':'#ffae55'):[null,'#a597ff','#ff71bf','#ff623c'][b.phase]
 // 铁闸嵌在水道两侧。锁舌在门扇碰合后才落下，震动只作用在门体上。
 function sluice(b,y){
   const k=b.gate||0,closing=b.state!=='dying'&&b.active
   const dt=(b.doorTime||0)-.72,hit=closing&&dt>=0&&dt<.72
   const lamp=!closing?mint:k<1&&Math.sin(dt*28)>0?amber:'#ff6944'
   const latch=closing?Math.min(1,Math.max(0,dt*7)):Math.max(0,k*8-7)
   c.save();c.translate(0,y)
   // 门洞与原路同宽，开放时能直接看到由室外延续进来的水道。
   const edge=y<0?-1:1
   box(-110,-16,220,32,3,gradient(16*edge,-32*edge,'#166a6c','#12364c'))
   for(const sign of [-1,1]){
     const v=sign*12
     line(-110,v,110,v,'rgba(127,209,216,.27)',1)
     line(sign*104,v,sign*74,v,'#588298',2)
   }
   if(hit&&dt<.2)c.translate(0,Math.sin(dt*88)*2.7*(1-dt*5))
   const steel=gradient(-12,24,'#7996a8','#203f56')
   for(const sign of [-1,1]){
     c.save();c.scale(sign,1)
     // 门扇平移到液压座内，警示条、铆钉和钢筋保持固定大小。
     c.save();c.beginPath();c.rect(-2,-19,116,38);c.clip()
     c.translate((1-k)*104,0)
     box(0,-13,116,26,3,steel,'#041525',2)
     line(5,-11,113,-11,'#a8ccda',1.3)
     box(13,-8,101,16,3,'#0b2438','#6d91a2')
     for(let j=0;j<5;j++){
       const x=21+j*17
       line(x,-6,x+6,6,'#e48c37',6)
       line(x,-6,x+3,0,'#ffd166',6)
     }
     box(1,-15,10,30,2,steel,'#061b30',1.7)
     line(2,-12,2,12,'#c0dce6',1.2)
     for(const v of [-10,10])ring(6,v,1.8,'#bdd4dc','#0d3244')
     c.restore()
     // 边柱、活塞及舱门信号灯。
     box(103,-17,32,34,5,'#071e2e','#5c8397',1.5)
     box(106,-14,12,28,3,steel,'#061420')
     for(const v of [-10,10])line(109,v,115,v,'#a4c4ce',2)
     box(120,-12,11,24,4,'#020f22','#314e66')
     box(123,-9,5,18,2,lamp)
     if(latch>0){
       for(const v of [-1,1]){
         const h=v*(13-latch*7)
         box(-.5,h-3,15,6,1,steel,'#041525',1.4)
         line(1,h,10,h,lamp,1.8)
       }
     }
     if(hit){
       const q=dt/.72
       c.globalAlpha*=1-q
       for(let i=0;i<5;i++){
         const x=5+q*(13+i*9)+2*Math.sin(q*12+i),h=-q*(42+(i*17)%36)
         ring(x,h+(i%2)*7,1.6+i*.48,'rgba(115,221,244,.2)','#affaff',1)
       }
       if(dt<.25)for(let j=0;j<7;j++){
         const x=dt*(75+j*24),h=(j%2?1:-1)*dt*(30+j*17)+80*dt*dt
         line(x*.66,h*.66,x,h,j%2?'#fff6b4':'#ffb74a',2)
       }
     }
     c.restore()
   }
   c.restore()
 }
 function floor(b,t){
   const open=b.state==='dead',lamp=open?mint:color(b),dir=b.dir
   c.save();c.translate(b.cx,b.cy)
   box(-194,-211,388,422,35,'#041825','#315163',3)
   box(-185,-205,370,410,26,gradient(-200,400,b.big?'#182950':'#103450',b.big?'#0b1832':'#062738'),'#497087',1.5)
   const center=c.createRadialGradient(0,dir*80,4,0,0,215)
   center.addColorStop(0,b.big?'rgba(85,91,180,.46)':'rgba(32,150,150,.34)');center.addColorStop(1,'rgba(3,16,35,.06)')
   box(-180,-200,360,400,23,center)
   // 深海圆闸、刻度、透光格栅。地板上的标线不使用攻击预警色。
   for(const side of [-1,1]){
     for(let j=-3;j<=3;j++){
       const x=side*175,y=j*51
       box(x-12,y-19,24,38,6,'#0a2035','#375773')
       for(let k=-1;k<=1;k++)line(x-6,y+k*7,x+6,y+k*7,'#27445e',3)
       box(x-2+side*10,y-12,4,24,2,j%2?lamp:'#71cbe4')
     }
     for(const v of [-1,1]){
       const x=side*146,y=v*166
       line(x,y,side*90,v*110,'#0a1b31',11);line(x,y,side*90,v*110,'#335675',2)
       ring(x,y,17,'#0a2339','#416481',2);ring(x,y,11,'#122c4a','#294e65',2)
       for(let i=-1;i<=1;i++)line(x-6,y+4*i,x+6,y+4*i,'#52728b',1.5)
       box(x-13,y+v*22-2,26,4,2,'#6cdce5')
     }
   }
   ring(0,0,142,null,'rgba(3,22,38,.35)',19)
   for(const r of [152,133,96,60])ring(0,0,r,null,'rgba(101,177,195,.27)',1.4)
   c.beginPath()
   for(let i=0;i<60;i++){
     const a=i*tau/60,u=Math.cos(a),v=Math.sin(a),r=i%5?140:135
     c.moveTo(u*r,v*r);c.lineTo(u*147,v*147)
   }
   c.strokeStyle='rgba(131,191,213,.32)';c.lineWidth=2;c.stroke()
   for(let i=0;i<8;i++){
     const a=t*.09+i*tau/8
     c.beginPath();c.arc(0,0,89,a,a+.34);c.strokeStyle='rgba(92,163,180,.22)';c.lineWidth=3;c.stroke()
   }
   if(b.deep)trench.floor(b)
   for(const end of [-1,1])sluice(b,dir*end*197)
   if(b.state==='fight'&&b.spawn<=1&&b.side){
     const x=b.side*154,y=-dir*54
     ring(x,y,21,'#0c5365',mint,2)
     ring(x,y,12+9*b.spawn,null,mint,2)
     label('O₂',x,y,13,white,true)
   }
   c.restore()
 }
 // 灯母的光脉随阶段变色，所有能伤人的弹芯保持红橙色。
 const veins=['','#99ecff','#f4b1ff','#ffe087']
 function stroke(k,w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function spark(x,y,r,col){
   line(x-r,y,x+r,y,col,1.25);line(x,y-r,x,y+r,col,1.25)
 }
 // 警戒带外沿始终是判定的真实宽度，内侧的两束光在命中帧合拢。
 function warning(b,h){
   const half=h.w/2,top=b.cy-b.halfY,end=b.cy+b.halfY
   const left=(b.prep>0?b.prep+b.travel:b.flight*b.travel)/(b.prepare+b.travel)
   const pulse=.5+.5*Math.cos(17*b.clock)
   c.save();c.translate(h.x,0)
   c.fillStyle='rgba(255,54,67,'+(.12+.11*(1-left)+.035*pulse)+')'
   c.fillRect(-half,top,h.w,end-top)
   for(const side of [-1,1]){
     const edge=side*half,x=edge*left
     line(edge,top,edge,end,'#43112f',4)
     line(edge,top,edge,end,'#ff7259',1.9)
     line(x,top,x,end,'rgba(255,167,59,.24)',5)
     line(x,top,x,end,'#ffe792',1.2)
     c.beginPath()
     for(let y=top+9;y<end-4;y+=21){
       c.moveTo(edge,y-4);c.lineTo(edge-4*side,y+3)
     }
     stroke('#ffc36c',2)
     for(const y of [top+8,end-8])line(edge,y,0,y,'#ffbc6e',2.8)
   }
   c.restore()
 }
 // 电弧的偏移受两端约束，暂停时仍保留同一条弧线。
 function discharge(x,y,len,width,t,tint){
   const n=Math.max(4,Math.ceil(len/14))
   c.beginPath();c.moveTo(x,y)
   for(let i=1;i<n;i++){
     const w=width*(.62*Math.sin(i*4.1+31*t)+.38*Math.sin(i*8.8-22*t))
     c.lineTo(x+w,y+len*i/n)
   }
   c.lineTo(x,y+len)
   stroke('#ff405f',6);stroke(tint,3);stroke(white,1.15)
 }
 // 触须的发光吸盘沿波形分布，枝杈只在扫过整列时张开。
 function lash(y,len,w,t,spread){
   const n=Math.max(3,Math.ceil(len/17))
   c.beginPath()
   for(let i=0;i<=n;i++){
     const x=w*Math.sin(i*.93+t*8)*Math.sin(Math.PI*i/n),v=y+len*i/n
     if(i)c.lineTo(x,v);else c.moveTo(x,v)
   }
   stroke('#351445',spread+5);stroke('#a43391',spread+2);stroke('#fa7a98',spread-3)
   for(let i=1;i<n;i++){
     const x=w*Math.sin(i*.93+t*8)*Math.sin(Math.PI*i/n),v=y+len*i/n
     ring(x+(i%2?1:-1)*spread*.28,v,spread*.23,'#7a255c','#ffe3ae',1.45)
     if(spread>12&&i%3===1){
       const s=i%2?1:-1
       line(x,v,x+16*s,v+8,'#fd578f',4);ring(x+16*s,v+8,2.7,white)
     }
   }
 }
 function flying(b,h,tint){
   const k=1-b.flight,dy=h.y-h.fromY,t=b.clock
   const trail=Math.min(76,k*Math.abs(dy)),r=h.kind==='lane'?12:9
   c.save();c.translate(h.x,h.fromY+k*dy);c.scale(1,dy>=0?1:-1)
   if(b.skill==='触须横扫')lash(-trail,trail,8,t,10)
   else if(trail>0){
     discharge(0,-trail,trail,9,t,tint)
     for(const side of [-1,1]){
       c.beginPath();c.moveTo(0,-trail)
       c.quadraticCurveTo(side*19,-trail*.57,side*5,0);stroke(tint,1.6)
     }
   }
   ring(0,0,r+6,'rgba(255,48,84,.2)')
   ring(0,0,r,'#d9205d','#ffe49d',2)
   for(let i=0;i<3;i++){
     const a=t*9+i*tau/3
     c.beginPath();c.arc(0,0,r+4,a,a+1.22);stroke(tint,1.6)
   }
   ring(0,0,r*.58,'#ff9e53');spark(0,0,r*.8,white);ring(0,0,3.3,white)
   c.restore()
 }
 function impact(b,h,tint){
   const t=b.clock,k=1-b.after/.32,flash=1-k*k
   c.save();c.translate(h.x,h.y);c.globalAlpha*=flash
   if(h.kind==='lane'){
     const y=b.cy-b.halfY-h.y,len=b.halfY*2,half=h.w/2
     const g=c.createLinearGradient(-half,0,half,0)
     g.addColorStop(0,'#ff4a65');g.addColorStop(.2,'rgba(218,33,102,.35)')
     g.addColorStop(.5,'#ff824a');g.addColorStop(.8,'rgba(218,33,102,.35)');g.addColorStop(1,'#ff4a65')
     c.fillStyle=g;c.fillRect(-half,y,h.w,len)
     for(const side of [-1,1])line(side*half,y,side*half,y+len,'#fff0b0',2)
     if(b.skill==='触须横扫')lash(y,len,14,t,18)
     else{
       line(0,y,0,y+len,'#ff5267',21*flash)
       line(0,y,0,y+len,'#fff0ad',11*flash)
       line(0,y,0,y+len,white,5*flash)
       for(const side of [-1,1])discharge(side*half*.54,y,len,half*.32,t+side,tint)
     }
   }else{
     ring(0,0,h.r,'rgba(255,60,87,.34)','#ff8369',2.4)
     ring(0,0,h.r*(1-(1-k)**3),null,tint,4*flash)
     ring(0,0,h.r*.3*flash,'#ffac56','#fff4c5',2)
     for(let i=0;i<6;i++){
       c.rotate(tau/6)
       discharge(0,0,h.r*.9,9,t+i,tint)
     }
   }
   spark(0,0,17*flash,white)
   for(let i=0;i<9;i++){
     const a=i*2.4,r=(h.r||h.w*.48)*(.3+.68*k)
     const y=h.kind==='lane'?b.cy-h.y+b.halfY*Math.sin(a)-16*k:r*Math.sin(a)
     ring(Math.cos(a)*r,y,1+i%3,null,'#fff0bf',1)
   }
   c.restore()
 }
 // 每发只读自己的出手技能，后一招蓄力不改变场上已有弹丸。密集弹幕不用逐弹渐变。
 function missile(u,t,tint){
   const move=u.move,wave=u.wave||0,r=u.r
   const star=move==='星环'||move==='双重星环',spiral=move==='螺旋弹幕'
   const spear=move==='追猎',rain=move==='暴雨'
   const length=spear?24:rain?20:star?10:15
   const pulse=Math.sin(t*13+u.x*.06+wave)*1.8
   c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(u.vy,u.vx))
   c.beginPath();c.moveTo(1,-r);c.quadraticCurveTo(-length*.55,-r,-length,pulse)
   c.quadraticCurveTo(-length*.52,r+pulse,1,r);c.closePath()
   c.fillStyle='rgba(255,55,111,.44)';c.fill()
   line(-length*.77,pulse,0,0,wave%2?tint:'#ff8a5a',1.45)
   if(spiral){
     c.rotate(t*9+wave)
     c.beginPath();c.moveTo(0,-r*.72)
     for(let i=0;i<3;i++){
       c.quadraticCurveTo(r*.56,-r*1.62,r*1.33,-r*.31)
       c.rotate(tau/3);c.lineTo(0,-r*.72)
     }
     c.closePath()
   }else if(star){
     c.rotate(-4*t+wave)
     c.beginPath()
     for(let i=0;i<8;i++){
       const a=i*tau/8,d=i%2?r*.72:r*1.42
       if(i)c.lineTo(Math.cos(a)*d,Math.sin(a)*d);else c.moveTo(d,0)
     }
     c.closePath()
   }else{
     c.beginPath();c.moveTo(spear?8:6,0)
     if(spear){
       c.lineTo(-7,-6);c.lineTo(-4,0);c.lineTo(-7,6)
     }else{
       c.quadraticCurveTo(0,-10,rain?-10:-6,0);c.quadraticCurveTo(0,10,6,0)
     }
     c.closePath()
   }
   c.fillStyle=wave%2?'#ee225a':'#ff493b';c.fill();stroke('#591334',2.6);stroke(wave%2?tint:'#ffe294',1.25)
   ring(0,0,2.15,white)
   c.restore()
 }
 function paint(s){
   const b=s.boss,t=b.clock
   if(b.deep)return trench.boss(b,t)
   if(!b.big){creature(b,t);return}
   const tint=veins[b.phase]
   if(b.prep>0&&b.laneTargets)for(const h of b.laneTargets)warning(b,h)
   if(b.flight>0)for(const h of b.hazards)if(h.kind==='lane')warning(b,h)
   if(b.after>0)for(const h of b.hazards)impact(b,h,tint)
   if(b.strike>0){
     c.save();c.globalAlpha*=b.strike
     for(let i=0;i<6;i++){
       const a=t*3+i*tau/6
       c.beginPath();c.arc(b.x,b.y,66+32*(1-b.strike),a,a+.5);stroke(tint,3*b.strike)
     }
     c.restore()
   }
   creature(b,t)
   if(b.flight>0)for(const h of b.hazards)flying(b,h,tint)
   for(const u of b.bolts)missile(u,t,tint)
 }
 // 换行按台词停顿安排。使用战斗时钟，暂停后不会漏过下一句。
 const {lines,spans}=crab
 const cues={
   enter:{words:[lines.enter.slice(0,3),lines.enter.slice(3)],span:spans.enter,edge:'#ffb336',paper:'#ffe7a2',accent:'#ae4111'},
   rage:{words:[lines.rage.slice(0,8),lines.rage.slice(8)],span:spans.rage,edge:'#ff643c',paper:'#ffd1af',accent:'#ac241d'},
   defeat:{words:[lines.defeat.slice(0,7),lines.defeat.slice(7)],edge:'#46cbbf',paper:'#c0f7ef',accent:'#13526a'}
 }
 const banter=crab.banter.map(words=>({words,span:spans.banter,edge:'#ffbf52',paper:'#fff0bf',accent:'#a34010'}))
 const calm={edge:'#73e7f2',paper:'#c4efff',accent:'#184a82'}
 const queenCues={
   enter:{...calm,words:queen.lines.enter,span:queen.spans.enter},
   laser:{...calm,words:queen.lines.laser,span:queen.spans.laser,event:'laser'},
   miss:{...calm,words:queen.lines.miss,span:queen.spans.miss,event:'miss'},
   phase2:{words:queen.lines.phase2,span:queen.spans.phase2,edge:'#e68aff',paper:'#f8daff',accent:'#8d2060'},
   rage:{...cues.rage,words:queen.lines.rage,span:queen.spans.rage},
   defeat:{...calm,words:queen.lines.defeat}
 }
 const queenChat=queen.banter.map(words=>({...calm,words,span:queen.spans.banter}))
 function cueFor(s){
   const b=s.boss
   if(!b||!b.active||b.state==='ambush'||s.mode==='ready')return null
   if(b.deep)return deepBattle.cue(b)
   if(b.big){
     const q=queenCues
     if(b.state==='dying')return q.defeat
     if(b.phase===1){
       if(b.time<q.enter.span)return q.enter
     }else{
       const shift=b.phase===2?q.phase2:q.rage
       if(b.time-b.phaseAt<shift.span)return shift
     }
     const chat=b.chat
     if(b.state==='fight'&&chat?.phase===b.phase){
       if(chat.miss!=null&&b.time-chat.miss<q.miss.span)return q.miss
       if(chat.laser!=null&&b.time-chat.laser<q.laser.span)return q.laser
       if(chat.id>=0&&b.time-chat.at<queen.spans.banter)return queenChat[chat.id]
     }
     return null
   }
   if(b.state==='dying')return cues.defeat
   if(b.phase===2&&b.time-b.rageAt<spans.rage)return cues.rage
   if(b.phase===1&&b.time<spans.enter)return cues.enter
   const chat=b.chat
   if(b.state==='fight'&&chat?.phase===b.phase&&chat.id>=0&&b.time-chat.at<spans.banter)return banter[chat.id]
   return null
 }
 // 气泡与拟声共用同一个出场判断和战斗时钟，不因重复绘制或暂停而重播。
 function cueAge(b,cue){
   if(b.deep)return cue.age
   if(b.state==='dying')return b.progress*b.span
   if(cue===queenCues.enter||cue===cues.enter)return b.time
   if(cue===queenCues.phase2||cue===queenCues.rage)return b.time-b.phaseAt
   if(cue===cues.rage)return b.time-b.rageAt
   return b.time-(cue.event?b.chat[cue.event]:b.chat.at)
 }
 function speak(s,dt,sound){
   const cue=cueFor(s)
   if(cue)voice.boss(cue.words,s.boss.big,s.boss.deep).play(cueAge(s.boss,cue),dt,sound)
 }
 // 海沟首领会横穿、腾空和分身。气泡从血条下方弹出，既不盖住落点，也不暴露真身。
 function trenchSpeech(cue,top){
   const text=cue.words.join(''),size=Math.min(14,336/text.length),w=text.length*size+26
   const t=Math.min(1,cue.age/.16),fade=Math.min(1,(cue.span-cue.age)/.17)
   c.save();c.globalAlpha*=fade*(.72+.28*t)
   c.translate(195,top+125);const scale=1-.16*(1-t)**3;c.scale(scale,scale)
   box(-w/2,-13,w,26,13,gradient(-13,26,'#fffef6',cue.paper),ink,5)
   c.beginPath();c.moveTo(-8,-12);c.lineTo(-14,-19);c.lineTo(6,-12)
   c.fillStyle=cue.edge;c.fill()
   box(-w/2,-13,w,26,13,null,cue.edge,2)
   label(text,0,1,size,cue.accent,true)
   c.restore()
 }
 // 灯母在战场下半部。对白朝下排，避开头顶飘字，玩家绕到身后时让出落脚点。
 function queenSpeech(b,cue,x,y,zoom,top,playBottom,playerX,playerY){
   const q=queenCues,fall=cue===q.defeat,shift=cue===q.phase2||cue===q.rage
   const span=fall?b.span:cue.span
   const age=cueAge(b,cue)
   const below=y+65*zoom+8+Math.sin(age*4)
   // 矮屏通常排一行。邮差游到灯母背后时改用侧边两行，留出中间的闪避空间。
   const behind=playerY>Math.min(playBottom-52,below)-32&&playerY<below+78
   const single=zoom<.92&&!behind,h=single?27:46
   const words=single?[cue.words.join('')]:cue.words
   const longest=Math.max(...words.map(a=>a.length))
   const size=single?13:behind?Math.min(14.5,128/longest):14.5,w=longest*size+26
   const bound=u=>Math.min(382-w,Math.max(8,u))
   let u=bound(x-w*.5)
   const v=Math.max(top+148,Math.min(playBottom-h-6,below))
   if(behind&&Math.abs(playerX-u-w*.5)<w*.5+31){
     u=bound(playerX<195?playerX+36:playerX-36-w)
   }
   const t=Math.min(1,age/.16),fade=Math.min(1,(span-age)/.17)
   const anchor=Math.max(19,Math.min(w-19,x-u)),tip=Math.max(-10,Math.min(w+10,x-u))
   c.save();c.globalAlpha*=fade*(.72+.28*t)
   c.translate(u+anchor,v);const scale=1-.16*(1-t)**3;c.scale(scale,scale);c.translate(-anchor,0)
   const r=12
   c.beginPath();c.moveTo(r,0);c.lineTo(anchor-8,0)
   c.quadraticCurveTo(anchor-2,-3,tip,-10);c.lineTo(anchor+8,0)
   c.lineTo(w-r,0);c.quadraticCurveTo(w,0,w,r)
   c.lineTo(w,h-r);c.quadraticCurveTo(w,h,w-r,h)
   c.lineTo(r,h);c.quadraticCurveTo(0,h,0,h-r);c.lineTo(0,r);c.quadraticCurveTo(0,0,r,0)
   c.closePath();c.lineJoin='round';stroke(ink,6);stroke(cue.edge,3)
   c.fillStyle=gradient(0,h,'#fffef6',cue.paper);c.fill()
   words.forEach((word,i)=>label(word,w/2,h/2+1+(single?0:i?9:-9),size,single||i===(shift?1:0)?cue.accent:ink,true))
   c.restore()
 }
 function speech(s,x,y,zoom,top,playBottom,playerX,playerY){
   const cue=cueFor(s)
   if(!cue)return
   if(s.boss.deep&&s.boss.state!=='dying')return trenchSpeech(cue,top)
   if(s.boss.big||s.boss.deep)return queenSpeech(s.boss,cue,x,y,zoom,top,playBottom,playerX,playerY)
   const b=s.boss,dying=cue===cues.defeat,rage=cue===cues.rage
   const span=dying?b.span:cue.span
   const age=cueAge(b,cue)
   const lip=top+122,tip=y-(rage?49:44)*zoom
   // 给蟹冠上方的两发伤害留出整列。按战场高度决定是否收为一行，开火时气泡不跳动。
   const showHits=s.numbers&&!dying,single=showHits&&playBottom-top<621
   const compact=zoom<.84,h=single?26:compact?46:54,size=single?13:compact?14:15
   const words=single?cue.words.join(''):''
   const w=single?words.length*size+24:Math.max(cue.words[0].length,cue.words[1].length)*size+28
   const limit=(v,a,b)=>Math.min(b,Math.max(a,v))
   const left=v=>limit(v,8,382-w)
   const base=limit((showHits?y-98*zoom:tip-14)-h+1.4*Math.sin(age*4),lip,playBottom-h-10)
   const home=left(x-w/2+(195-x)*.24)
   let u=home,v=base
   // 玩家游到蟹背时向一侧让位。把飞钳抛物线和爆炸半径也算入避让范围。
   const targets=b.flight>0?b.hazards:b.clawTargets
   function penalty(px,py){
     function overlap(cx,cy,r){
       const dx=Math.max(px-cx,0,cx-px-w),dy=Math.max(py-cy,0,cy-py-h)
       return Math.max(0,r-Math.hypot(dx,dy))
     }
     let score=overlap(playerX,playerY,26*zoom+6)*6
     for(const a of targets){
       score+=overlap(x+(a.x-b.x)*zoom,y+(a.y-b.y)*zoom,a.r*zoom+5)*3
       for(let i=1;i<6;i++){
         const f=i/6,arc=Math.sin(Math.PI*f)
         const tx=a.fromX+(a.x-a.fromX)*f+a.side*(b.move==='double'?40:23)*arc
         const ty=a.fromY+(a.y-a.fromY)*f-38*arc
         score+=overlap(x+(tx-b.x)*zoom,y+(ty-b.y)*zoom,9*zoom)
       }
     }
     return score
   }
   let best=penalty(u,v)
   if(best>0){
     const side=playerX<x?1:-1
     for(const offset of [0,side,-side]){
       const px=offset?left(x-w/2+offset*(w/2+30)):home
       for(const py of [base,Math.max(lip,base-46)]){
         const cost=penalty(px,py)+.025*(Math.abs(px-home)+base-py)
         if(cost<best){u=px;v=py;best=cost}
       }
     }
   }
   const t=limit(age/.19,0,1),fade=limit((span-age)/.18,0,1)
   const scale=1-.38*(1-t)**3+.06*Math.sin(t*Math.PI)-.14*(1-fade)
   const end=limit(x-u-(showHits?35*zoom:0),-30,w+30),tail=limit(end+(showHits?-12:14),27,w-27)
   const drop=limit(tip-v-h,7,26),r=14
   c.save();c.globalAlpha*=fade*(.7+.3*t)
   c.translate(u+end,v+h+drop);c.scale(scale,scale);c.translate(-end,-h-drop)
   c.beginPath();c.moveTo(r,0);c.lineTo(w-r,0);c.quadraticCurveTo(w,0,w,r)
   c.lineTo(w,h-r);c.quadraticCurveTo(w,h,w-r,h)
   c.lineTo(tail+10,h);c.quadraticCurveTo(tail+6,h+drop*.64,end,h+drop)
   c.quadraticCurveTo(tail-10,h+drop*.58,tail-10,h)
   c.lineTo(r,h);c.quadraticCurveTo(0,h,0,h-r);c.lineTo(0,r);c.quadraticCurveTo(0,0,r,0)
   c.closePath();c.lineJoin='round'
   stroke(ink,6);stroke(cue.edge,3)
   c.fillStyle=gradient(0,h,'#fffef6',cue.paper);c.fill()
   const emph=rage?1:0
   if(single)label(words,w/2,h/2+1,size,cue.accent,true)
   else for(let i=0;i<2;i++){
     const strong=i===emph
     label(cue.words[i],w/2,h/2+1+(i?1:-1)*(compact?9:10),size+(strong&&!compact?1:0),strong?cue.accent:ink,true)
   }
   c.restore()
 }
 function hud(s,y){
   const b=s.boss,p=b.hp/b.max,d=b.state==='dying',col=d?mint:color(b)
   box(12,y+55,366,52,14,'#041729','#3a5971',1.2)
   label(b.name,26,y+71,15,white,true,'left')
   // 血条只保留阶段和生命值。攻击预警在场内绘制，气泡只承载角色对白。
   label(d?'击败':['','一阶段','二阶段','三阶段'][b.phase],209,y+71,12,col,true)
   label(Math.ceil(b.hp)+' / '+b.max,362,y+71,13,white,true,'right')
   box(26,y+85,336,12,6,'#30354c')
   if(b.trailTime>0&&b.trailHp>b.hp)box(26,y+85,b.trailHp/b.max*336,12,6,'#ffe0a3')
   if(p>0)box(26,y+85,p*336,12,6,gradient(y+85,12,col,b.big&&b.phase!==3?'#bb4fbe':'#de4338'))
   if(s.mode==='ready'){
     label(s.keyboard?'按 WASD 开战  ·  左键射击':'拖动左摇杆开战  ·  右摇杆射击',195,y+121,13,mint,true)
     return
   }
   if(d){
     const photo=b.deep===9&&!s.challenge&&s.dock.remaining===1
     const text=photo?'咔嚓  ·  剩余 1 张':b.name+'已被击败'
     label(b.progress<.66?text:'补氧 +18%  ·  出口正在开启',195,y+121,13,mint,true)
   }else if(!b.deep&&s.noticeTime>0&&s.notice&&(b.big||!cueFor(s))){
     label(s.notice,195,y+121,13,mint,true)
   }
 }
 return {floor,paint,speech,hud,speak}
}
