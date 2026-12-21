'use strict'
const createDive=require('./core')
const {visibleGate}=require('./seascape')
const createSprites=require('./sprites')
const createReef=require('./reef')
const createPilot=require('./pilot')
const createBattleView=require('./boss-view')
const createTransit=require('./transit')
const createGuide=require('./guidance')
const createCollectionView=require('./collection-view')
const {createBrand}=require('./brand')
function createPort(canvas,env){
 const c=canvas.getContext('2d'),s=createDive(env),art=createSprites(c),map=createReef(c)
 const brand=createBrand(c,s,art,{box,ring,line,label,register,gradient},env)
 const pilot=createPilot(c,s,art,map,{box,ring,label,line,register},env.layer)
 const collection=createCollectionView(c,s,{box,ring,line,label,register})
 const battle=createBattleView(c,{box,line,label,ring,gradient}),transit=createTransit(c)
 const teach=createGuide(c,{box,ring,line,label,measure})
 const W=390,tau=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const navy='#06253b',mint='#69f2d2',gold='#ffc15c',white='#f5ffff',pale='#b3d6df'
 let survey='',book=-1,albumPage=0,menu=false,guide=null,H=844,scale=1,ratio=1,top=0,bottom=0,cam=0,row,cy,R,midx,playBottom,slotW,slotX,cardY,buttons=[],pending={},keys={},space=false
 function box(x,y,w,h,r,fill,stroke,lw=1){
   r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
   c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
   c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
   if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
 }
 function line(x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function ring(x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
 function arc(x,y,r,p,k,w){c.beginPath();c.arc(x,y,r,-tau/4,-tau/4+clamp(p,0,1)*tau);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function label(str,x,y,size,k=white,bold=false,align='center'){
   c.font=(bold?'bold ':'')+size+'px sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=k;c.fillText(String(str),x,y)
 }
 function gradient(y,h,a,b){const k=c.createLinearGradient(0,y,0,y+h);k.addColorStop(0,a);k.addColorStop(1,b);return k}
 function resize(w,h,dpr,safeTop=0,safeBottom=0){
   scale=w/W;H=h/scale;ratio=Math.min(2.25,dpr||1)*scale
   canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
   top=safeTop/scale;bottom=safeBottom/scale
   const use=H-top-bottom;R=clamp(use*.075,47,57);cy=H-bottom-R-22;row=cy-R-74;slotW=71;slotX=10
   playBottom=row-10;cardY=top+(use-406)/2
   clear();draw()
 }
 function clear(){pending={};s.controlsOff();keys={};space=false}
 function pause(quiet=true){s.pause(quiet);book=-1;menu=false;survey='';clear()}
 function act(id){
   if(s.adBusy){if(id==='endad')s.closeDemo();return}
   if(id==='check'){s.click();s.guideCheck=!s.guideCheck;return}
   if(id==='beginGame'||id==='skipIntro'){clear();s.optIn(id==='beginGame'&&s.guideCheck);return}
   if(id==='understood'){clear();s.understood();return}
   if(id==='transit'){clear();s.skipTransit();return}
   if(id==='pause'){pause(false);return}
   if(id==='surveyNow'||id==='survey'){
     if(!s.exploration)return
     if(id==='surveyNow')pause()
     survey=id;s.click();return
   }
   if(id==='closeSurvey'){
     if(survey==='surveyNow'){clear();s.resume()}else s.click()
     survey='';return
   }
   if(id==='ad'){s.revive();return}
   if(id==='reload'){s.reloadGun();return}
   if(id==='coach'){clear();menu=false;book=-1;if(s.lesson||s.catchup){s.skip();s.resume()}else s.training();return}
   if(id.startsWith('album')){albumPage=+id.slice(-1);s.click();return}
   if(id==='tab3')albumPage=s.level
   if(id==='library'||id.startsWith('tab')||id==='closebook'){book=id==='library'?0:id==='closebook'?-1:+id.slice(-1);s.click();return}
   if(id==='reset'||id==='next'||id.startsWith('stage')){
     s.click();clear();menu=false;book=-1
     if(id==='next')s.next()
     else s.reset(id==='reset'?s.level:+id.slice(-1),id==='reset'&&s.replay)
     return
   }
   if(id==='map'||id==='back'){menu=id==='map';s.click();return}
   if(id==='resume'){clear();s.resume();return}
   if(['sound','music'].includes(id)){s.toggle(id);return}
   if(id==='dash'){s.dash();return}
   if(id.startsWith('gun'))s.choose(+id[3])
 }
 function inside(b,x,y){return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h}
 function register(id,x,y,w,h){buttons.push({id,x,y,w,h})}
 function down(id,X,Y){
   const x=X/scale,y=Y/scale,b=buttons.find(b=>inside(b,x,y))
   if(b){pending[id]=b;return}
   if(s.mode!=='ready'&&s.mode!=='play')return
   if(y<row-3||y>H-bottom+4)return
   if(x<164&&!s.left){s.left={id,x,y,dx:0,dy:0};return}
   if(x>228&&y>row+62&&!s.right){s.right={id,x,y,dx:0,dy:0}}
 }
 function motion(id,X,Y){
   const p=s.left&&s.left.id===id?s.left:s.right&&s.right.id===id?s.right:null
   if(!p)return
   const dx=X/scale-p.x,dy=Y/scale-p.y,d=Math.hypot(dx,dy),m=Math.min(p===s.right?(R-7)*scale/30:1,(R-7)/Math.max(d,1))
   p.dx=dx*m;p.dy=dy*m
   if(p===s.left){const r=clamp((d-5)/25,0,1)/Math.max(1,d);s.move(dx*r,dy*r)}
   else s.aim(dx,dy,d*scale)
 }
 function up(id,X,Y,cancel){
   if(s.left&&s.left.id===id){s.left=null;s.move(0,0)}
   if(s.right&&s.right.id===id){s.right=null;s.off()}
   const b=pending[id];delete pending[id]
   if(!cancel&&b&&inside(b,X/scale,Y/scale)&&buttons.some(j=>j.id===b.id))act(b.id)
 }
 function key(code,on){
   if(on&&keys[code])return
   keys[code]=on
   if(s.adBusy)return
   if(s.mode==='transit'){if(on&&(code==='Space'||code==='Escape'))act('transit');return}
   if(s.mode==='intro'||s.mode==='weapon'){
     if(on&&code==='Space')act(s.mode==='intro'?'beginGame':'understood')
     if(on&&code==='Escape'&&s.mode==='intro')act('skipIntro')
     return
   }
   if(survey){if(on&&code==='Escape')act('closeSurvey');return}
   if(on&&code==='Escape'){if(book!==-1)act('closebook');else if(menu)act('back');else if(s.mode==='pause')act('resume');else pause(false);return}
   if(on&&code==='KeyR'){act('reload');return}
   if(!['ready','play'].includes(s.mode))return
   const n=k=>keys[k]?1:0
   if(!s.left)s.move(n('KeyD')+n('ArrowRight')-n('KeyA')-n('ArrowLeft'),n('KeyS')+n('ArrowDown')-n('KeyW')-n('ArrowUp'))
   if(on&&/^Digit[1234]$/.test(code))s.choose(+code.slice(-1)-1)
   if(on&&code==='ShiftLeft')s.dash()
   if(code==='Space'){space=on;if(on)s.aim(Math.cos(s.p.angle),Math.sin(s.p.angle),41);else s.off()}
 }
 function arena(){
   const p=s.p,t=s.clock,sea=s.sea,boss=s.boss,active=boss&&boss.active
   const follow=clamp(Math.hypot(p.x-s.home.x,p.y-s.home.y)/155,0,1)
   const left=active?boss.cx-195:sea?p.x-195+(32+8*follow)*s.lookX:0
   const mid=(top+80+playBottom)*.5
   cam=sea?p.y-mid+62*s.lookY*follow-(1-follow)*Math.max(0,top+245-mid):
     Math.max(-top-102,p.y-(top+80+(playBottom-top-80)*.645))
   c.save()
   if(active){
     const z=Math.min(1,(playBottom-top-141)/426),center=battleCenter()
     cam=boss.cy-center
     c.fillStyle=gradient(top,playBottom,'#041427',boss.big?'#10152e':'#063445');c.fillRect(0,0,W,H)
     c.translate(195,center);c.scale(z,z);c.translate(-boss.cx,-boss.cy)
     battle.floor(boss,boss.clock)
     c.beginPath();c.rect(boss.cx-193,boss.cy-211,386,422);c.clip()
     battle.paint(s)
   }else{
     c.translate(-left,-cam)
     pilot.terrain(left,cam,H,t,row)
     if(boss&&Math.abs(boss.cx-p.x)<420&&Math.abs(boss.cy-p.y)<playBottom+225)battle.floor(boss,t)
   }
   const show=y=>active||y>cam-160&&y<cam+playBottom+165
   if(!sea)for(let i=0;i<=8;i++){
     const y=s.startY-221-i*261
     if(!show(y)||y<s.endY+135||s.items.some(a=>!a.gone&&Math.abs(a.y-y)<42))continue
     for(let j=0;j<2;j++){line(186,y+j*7,195,y+j*7-6,'rgba(195,251,224,.39)',2.7);line(195,y+j*7-6,204,y+j*7,'rgba(195,251,224,.39)',2.7)}
   }
   if(!active)for(const w of s.walls)if(!w.gone&&show(w.y)&&w.x<left+W+100&&w.x+(w.w||100)>left-100){
     if(w.k==='net'){if(visibleGate(s,w))pilot.barrier(w)}
     else map.crate(w.x,w.y,w.w,w.h,w.k)
   }
   if(!active)for(const m of s.pumps){
     // 即使机身出了屏幕，也要保留吹进画面的水流。
     const reach=m.rest>0?0:250,x=m.x-reach*m.axis.ux,y=m.y-reach*m.axis.uy
     if(Math.max(x,m.x)<left-80||Math.min(x,m.x)>left+W+80||
        Math.max(y,m.y)<cam-80||Math.min(y,m.y)>cam+H+80)continue
     c.save();c.translate(m.x,m.y);c.rotate(m.axis.angle+Math.PI/2);pump(m);c.restore()
     if(m.rest>0)label(Math.ceil(m.rest),m.x,m.y,15,mint,true)
   }
   for(const a of s.items)if(!a.gone&&!a.hidden&&Math.abs(a.x-p.x)<375&&show(a.y)){
     if(a.axis&&!visibleGate(s,a)||a.inCut&&!s.visible(a))continue
     if(a.kind==='relic'){collection.pickup(a,t);continue}
     if(a.dropped){
       const k=a.gun,x=a.x,y=a.y-22+Math.sin(t*3+a.age)*2
       c.save();c.translate(x,y)
       if(a.reinforcement&&a.age>13)c.globalAlpha=.6+.35*Math.cos(t*12)
       box(-22,-13,44,26,9,'#062436',s.colors[k],1.6)
       art.gun(0,0,k)
       const gain=Math.min(a.amount,s.capacity[k]-s.ammo[k])
       box(10,4,23,15,5,s.colors[k]);label(gain?'+'+gain:'满',21,12,10,navy,true)
       c.restore();continue
     }
     if(a.kind==='gun'){
       if(a.y-cam<top+84)continue
       art.cache(a.x,a.y,t,a.gun)
       const center=clamp(a.x,left+47,left+343)
       box(center-44,a.y+25,88,21,7,'rgba(2,29,46,.94)',s.colors[a.gun],.9)
       label(s.weapons[a.gun]+' ×'+s.capacity[a.gun],center,a.y+36,12,s.colors[a.gun],true)
     }else if(a.kind==='bubble'){
       c.save();c.translate(a.x,a.y)
       const k=clamp(.4+a.age*3.6,.4,1)*(a.reinforcement?1.32:1);c.scale(k,k);art.bubble(0,0,t);c.restore()
     }else art.bottle(a.x,a.y,t)
   }
   for(const e of s.enemies){
     if(e.freeze>0||(e.state!=='wind'&&e.state!=='burst')||!show(e.y)||Math.abs(e.x-p.x)>410||!s.visible(e))continue
     const burst=e.type===4,armed=e.gun!=null,ux=Math.cos(e.angle),uy=Math.sin(e.angle)
     let len=(burst||armed)?e.lane:[144,126,308,190][e.type]
     if(e.inCut)len=Math.min(len,Math.hypot(e.x-p.x,e.y-p.y)+25)
     if(armed){
       const col=s.colors[e.gun],x=e.x+ux*len,y=e.y+uy*len
       const charge=e.state==='wind'?clamp(1-e.wait/e.charge,0,1):1
       line(e.x,e.y,x,y,'rgba(247,55,53,.34)',e.gun===2?11:17)
       line(e.x,e.y,e.x+ux*len*charge,e.y+uy*len*charge,'#ff785b',3)
       if(e.gun===3&&len===e.lane){
         ring(x,y,44,'rgba(255,64,87,.20)','#ff877d',1.6)
         ring(x,y,44*charge,null,col,1.7)
       }
       for(let j=29;j<len-2;j+=12)line(e.x+ux*j,e.y+uy*j,e.x+ux*(j+4),e.y+uy*(j+4),col,1.7)
       continue
     }
     line(e.x,e.y,e.x+ux*len,e.y+uy*len,burst?'rgba(255,165,46,.24)':'rgba(249,77,54,.23)',burst?30:24)
     c.beginPath()
     for(let k=16;k<len;k+=13){
       const end=Math.min(k+6,len)
       c.moveTo(e.x+ux*k,e.y+uy*k);c.lineTo(e.x+ux*end,e.y+uy*end)
     }
     stroke(burst?'#ffcc67':'#ff9b78',burst?2.4:2)
   }
   for(const e of s.enemies)if(e.x>left-42&&e.x<left+W+42&&show(e.y)&&s.visible(e))art.enemy(e,t)
   for(const b of s.darts){
     if(b.gun!=null){
       const trail=b.gun===2?28:14,col=s.colors[b.gun]
       line(b.x-Math.cos(b.a)*trail,b.y-Math.sin(b.a)*trail,b.x,b.y,'#ff5d3d',b.gun===2?7:5)
       ring(b.x,b.y,b.r+1,col,'#ff3729',2)
       if(b.gun===3)ring(b.x,b.y,b.r+5,null,'#f8bbff',1.3)
       continue
     }
     line(b.x-Math.cos(b.a)*15,b.y-Math.sin(b.a)*15,b.x,b.y,b.burst?'#ff9b37':'#ff70bb',4)
     ring(b.x,b.y,5,b.burst?'#fff7b5':'#ffe9fa',b.burst?'#ff7827':'#f743a4',2.4)
   }
   if(guide&&guide.target&&show(guide.target.y)){
     const a=guide.target,k=guide.key==='fire'?gold:mint
     const rad=(a.kind==='gun'?35:24)+2*Math.cos(t*5)
     for(let j=0;j<4;j++){
       const u=j*tau/4+t*.42
       c.beginPath();c.arc(a.x,a.y,rad,u,u+.74);c.strokeStyle=k;c.lineWidth=2;c.stroke()
     }
   }
   for(let i=0;i<24;i++){
     const y=cam+((i*193-t*(8+i%5)*1.6)%H+H)%H
     ring(left+27+(i*109)%328+5*Math.sin(t+i),y,i%4+1,null,'rgba(205,253,255,.34)',.7)
   }
   if((s.aiming||s.shooting||s.mode==='ready')&&(!active||boss.state==='fight')){
     const a=p.angle,color=s.colors[s.weapon],dx=Math.cos(a),dy=Math.sin(a)
     for(let d=28;d<154;d+=12)line(p.x+dx*d,p.y+dy*d,p.x+dx*(d+4),p.y+dy*(d+4),'rgba(245,255,236,.86)',1.55)
     const x=p.x+dx*157,y=p.y+dy*157
     ring(x,y,11,null,color,1.6)
     for(let i=0;i<4;i++){let u=Math.cos(i*tau/4),v=Math.sin(i*tau/4);line(x+u*8,y+v*8,x+u*15,y+v*15,color,1.8)}
   }
   for(const b of s.shots){
     const k=s.colors[b.k],m=[11,16,30,10][b.k],dx=Math.cos(b.a)*m,dy=Math.sin(b.a)*m
     line(b.x,b.y,b.x-dx,b.y-dy,k,b.k===3?9:4);line(b.x,b.y,b.x-dx,b.y-dy,white,1.4)
   }
   for(const f of s.effects){
     const q=1-f.life/f.max;c.globalAlpha=1-q
     if(f.type==='text')continue
     if(f.type==='spark')ring(f.x+Math.cos(f.a)*q*f.v*.53,f.y+Math.sin(f.a)*q*f.v*.53,f.size*(1-q),f.color)
     else ring(f.x,f.y,Math.max(1,f.size*q),null,f.color,3)
   }
   c.globalAlpha=1
   if((s.mx||s.my)&&!['aim','fire','practice','reload','loading','dash','equip','burst'].includes(s.lesson)||p.dash){
     for(let j=0;j<7;j++){
       const d=(j*8+t*48)%53,a=p.face+Math.sin(j*4+t)*.24
       ring(p.x-Math.cos(a)*(d+15),p.y-Math.sin(a)*(d+15),1+(j%3),null,'rgba(213,255,255,.64)',1)
     }
   }
   art.diver(p.x,p.y,p.angle,t,!!(s.mx||s.my),s.weapon,p.inv>0,p.dash>0)
   if(s.flash>0)ring(p.x+Math.cos(p.angle)*31,p.y+Math.sin(p.angle)*31,4+42*s.flash,'#fffcc2','#ffb745',2)
   if(s.reload&&s.weapon===0){
     arc(p.x,p.y,28,1-s.reload/1.2,gold,3);box(p.x-34,p.y+30,68,20,6,navy);label('换弹 '+s.reload.toFixed(1),p.x,p.y+40,12,gold,true)
   }
   for(const f of s.effects)if(f.type==='text'){
     const q=1-f.life/f.max,x=clamp(f.x,left+64,left+326),y=Math.min(f.y-40-42*q,p.y-42)
     c.globalAlpha=Math.min(1,3*(1-q));box(x-58,y-12,116,24,10,'rgba(3,42,52,.9)')
     label(f.text,x,y+1,f.size,f.color,true)
   }
   c.restore()
   if(s.knock>0){c.strokeStyle='rgba(255,91,62,'+s.knock*2.5+')';c.lineWidth=18;c.strokeRect(0,0,W,H)}
 }
 function stroke(k,w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 let stream
 function pump(m){
   const on=m.rest<=0,t=m.phase,k=on?'#ff914c':mint
   if(on){
     if(!stream)stream=gradient(0,250,'rgba(141,238,255,.24)','rgba(138,242,255,0)')
     c.fillStyle=stream;c.fillRect(-76,0,152,250)
     c.beginPath()
     for(let i=0;i<17;i++){
       const u=i*51%139-68,v=27+(i*34+t*104)%215
       c.moveTo(u,v-10);c.lineTo(u,v)
     }
     stroke('rgba(183,255,255,.42)',1.6)
     c.beginPath()
     for(let i=0;i<17;i+=3){
       const u=i*51%139-68,v=27+(i*34+t*104)%215
       c.moveTo(u-5,v-5);c.lineTo(u,v);c.lineTo(u+5,v-5)
     }
     stroke('#b3f4fb',1.8)
   }
   for(const j of [-1,1])box(j*54-17,-12,34,24,6,'#13334e','#538c9b',2)
   c.beginPath()
   for(const j of [-1,1])for(let i=-1;i<=1;i++){
     const x=j*54+i*7
     c.moveTo(x,-6);c.lineTo(x,6)
   }
   stroke(k,3)
   ring(0,0,34,'#102d43','#a6b8be',3)
   ring(0,0,28,'#173c54','#4c7184',2)
   c.beginPath()
   for(let i=0;i<6;i++){
     const a=i*tau/6+t*4
     c.moveTo(12*Math.cos(a),12*Math.sin(a));c.lineTo(23*Math.cos(a+.47),23*Math.sin(a+.47))
   }
   stroke('#8cb5c4',7)
   ring(0,0,15,'#1b3543',k,3)
   if(on){ring(0,0,8,'#ff8237','#ffe5b6',2);ring(0,0,3,'#fff3c0')}
 }
 function stick(x,y,p,f){
   const live=f&&(s.shooting||s.aimLock),q=live?'#ffae38':f?'#ffc879':'#bcecf0'
   if(p){x=clamp(p.x,R+5,385-R);y=clamp(p.y,row+58+R,H-bottom-R-3)}
   ring(x,y,R,'rgba(3,28,48,.58)',q,live?3:2);ring(x,y,R-6,null,'rgba(188,230,241,.27)',1)
   if(f&&s.weapon>=2&&s.cd[s.weapon])arc(x,y,R-5,1-s.cd[s.weapon]/s.cadence[s.weapon],s.colors[s.weapon],3)
   if(f)ring(x,y,Math.min(R-10,18/scale),null,'rgba(233,251,251,.65)',1.1)
   c.beginPath()
   for(let i=0;i<24;i++){
     const a=i*tau/24,dx=Math.sin(a),dy=Math.cos(a),d=i%6?R-10:R-15
     c.moveTo(x+d*dx,y+d*dy);c.lineTo(x+(R-5)*dx,y+(R-5)*dy)
   }
   stroke('#83bac6',1.4)
   x+=p?p.dx:0;y+=p?p.dy:0
   ring(x,y,20,gradient(y-20,40,live?'#fff1c4':'#e3faff',live?'#f49716':'#699aae'),'#d5f5ff',1.5)
   if(f)ring(x,y,8,null,navy,1.6)
   for(const i of [-1,1]){line(x+i*5,y,x+i*12,y,navy,1.7);line(x,y+i*5,x,y+i*12,navy,1.7)}
 }
 function reloadButton(){
   const x=340,y=row+20,loading=s.reload>0,usable=s.canReload()
   const q=usable?gold:loading?mint:'#90b1bf'
   box(300,row,80,62,12,usable?'#63401c':'#07283d',q,usable?2:1)
   ring(x,y,13,null,'#456474',2)
   if(loading){
     arc(x,y,14,1-s.reload/1.2,mint,3.4)
     label(s.reload.toFixed(1),x,y+1,12,white,true)
   }else{
     c.beginPath();c.arc(x,y,13,-.22,4.58);c.strokeStyle=q;c.lineWidth=2.5;c.stroke()
     line(x-5,y-17,x+1,y-13,q,2.5);line(x-4,y-9,x+1,y-13,q,2.5)
     for(let j=-1;j<=1;j++){
       const a=x+j*5
       box(a-1.6,y-5,3.2,10,1.5,q)
       line(a-1.3,y+6.5,a+1.3,y+6.5,q,1.2)
     }
   }
   label(loading?'装填中':s.weapon!==0?'限弹':s.ammo[0]===12?'换弹 · 满':'换弹',x,row+48,usable?16:13,q,true)
   register('reload',298,row-1,84,65)
 }
 function battleCenter(){return (top+141+playBottom)/2}
 function hud(){
   const t=top+9,nav=s.nav(),progress=clamp(nav.d/s.route.length,0,1),low=s.air<=20,shade=s.air<=10?'#ff765a':low?'#ffbc53':mint
   c.fillStyle=gradient(0,top+118,'rgba(2,22,36,.90)','rgba(2,30,43,0)');c.fillRect(0,0,W,top+118)
   box(13,t+1,44,44,15,'rgba(3,31,47,.89)','#76b5be')
   line(31,t+17,31,t+29,white,3.8);line(39,t+17,39,t+29,white,3.8);register('pause',9,t-3,52,51)
   box(59,t+1,57,44,10,'rgba(3,28,44,.82)')
   label(s.route.chapter.id+' - '+s.route.number,87,t+11,13,mint,true)
   label(s.route.name,87,t+30,s.level===0?12:10,white,true)
   box(118,t-2,154,53,17,'#052438','#75adba',1.6)
   label('O₂',147,t+19,17,shade,true);label(Math.ceil(s.air)+'%',207,t+19,25,low?shade:white,true)
   box(133,t+36,124,6,3,'#254c5d');box(133,t+36,124*s.air/100,6,3,shade)
   if(s.boss&&s.boss.active){
     label('守卫补氧',332,t+11,11,pale,true);label('+'+s.battleGain+'%',332,t+32,16,mint,true)
     battle.hud(s,t,battleCenter())
   }else{
     label('剩余路程',338,t+11,11,'#d0ecec',true);label(Math.ceil(nav.remain/10)+' m',338,t+32,16,white,true)
     box(22,t+62,346,4,2,'#143e4b');box(22,t+62,Math.max(5,346*progress),4,2,mint)
     ring(22+346*progress,t+64,4.5,gold,navy,1.3)
     pilot.mini(top);collection.toast(top)
     if(s.mode==='ready'&&s.noticeTime<=0){
       const y=top+87,compact=H-top-bottom<690
       box(19,y,352,compact?68:88,18,'rgba(4,32,49,.95)','#669eaa',1.2)
       art.portrait(56,y+(compact?34:44),24,'dispatch')
       label('邮局调度员 · 阿波',92,y+(compact?13:19),13,mint,true,'left')
       for(let j=0;j<2;j++)label(s.route.call[j],92,y+(compact?34+19*j:43+22*j),14.4,j?white:'#d4e9ea',true,'left')
       for(let j=0;j<5;j++){const h=2+Math.abs(Math.sin(s.clock*5+j*.9))*4;line(328+j*5,y+19-h,328+j*5,y+19+h,mint,2)}
     }else if(['ready','play'].includes(s.mode)&&s.noticeTime>0){
       box(42,t+77,306,31,13,'rgba(4,31,47,.94)');label(s.notice,195,t+93,14,white,true)
     }else if(s.mode==='play'&&s.elapsed<1.8&&nav.d<146){
       const y=top+86
       box(46,y,298,48,16,'rgba(3,32,46,.93)','#9a946c')
       brand.portrait(73,y+24,18);label(s.route.reply,211,y+25,14,'#ffe1a2',true)
     }
     c.fillStyle=gradient(row-64,108,'rgba(2,30,44,0)','rgba(3,28,44,.85)');c.fillRect(0,row-64,W,H-row+64)
   }
   const guided=guide&&guide.step
   for(let i=0;i<4;i++){
     const x=slotX+(3-i)*slotW,sel=s.weapon===i,clr=s.colors[i],locked=!s.owned[i],empty=i&&!s.ammo[i],mark=guided&&guide.control==='gun'+i
     box(x,row,65,62,11,sel?'#124563':empty?'rgba(4,27,43,.90)':'#082c41',sel?gold:empty?'#476b7e':'#6fa8bb',sel?2.4:1)
     c.globalAlpha=empty?.5:1;art.gun(x+32,row+14,i);c.globalAlpha=1
     label(s.weapons[i],x+32,row+33,12,empty?'#a1bdc8':clr,true)
     if(locked){
       const a=x+14,b=row+49;c.beginPath();c.arc(a,b-1,3.2,Math.PI,0);c.strokeStyle=pale;c.lineWidth=1.4;c.stroke()
       box(a-4.6,b-1,9.2,7.3,1.5,pale);label('待拾取',x+38,row+51,11,pale,true)
     }else label(i?(empty?'用尽':s.ammo[i]):s.reload?s.reload.toFixed(1)+'s':s.ammo[i]+'/∞',x+32,row+51,empty?12:15,sel?gold:empty?pale:white,true)
     if(i>=2&&s.cd[i]&&!empty)box(x+7,row+58,51*(1-s.cd[i]/s.cadence[i]),2.5,1,clr)
     if(mark||s.pickupTime>0&&s.lastGun===i)box(x-2,row-2,69,66,13,null,mark?'#ffea69':clr,2.5+Math.sin(s.clock*9))
     register('gun'+i,x-2,row-1,69,65)
   }
   reloadButton()
   stick(79,cy,s.left,false);stick(311,cy,s.right,true)
   const d=s.p.boost,off=d>0||s.air<=2
   ring(195,cy,31,'#092a40','#588494',2)
   ring(195,cy,27,off?'#325165':gradient(cy-27,54,'#ffc150','#ee731d'),off?'#53899a':'#ffe396',1.8)
   if(d){arc(195,cy,29,1-d/3,mint,3);label(d.toFixed(1),195,cy,15,white,true)}
   else for(let j=-1;j<=1;j+=2){const x=195+j*6;line(x-5,cy-9,x+3,cy,white,3.6);line(x-5,cy+9,x+3,cy,white,3.6)}
   register('dash',160,cy-35,70,70)
   label('冲刺  −2%',195,cy+47,12,'#ffddae',true)
   if(s.mode==='ready'||s.elapsed<9||s.lesson){
     label(s.mode==='ready'?'拖动出发':'移动',79,cy+R+11,12,white,true)
     label('轻瞄 · 推远开火',311,cy+R+11,12,white,true)
   }
   if(guide&&guide.step)teach(guide,{row,cy,R,slotX,slotW,cam,top,H,bottom,clock:s.clock,left:s.left,right:s.right,player:s.p})
   else if(guide)coach(guide)
   else if(s.mode==='ready'&&!s.previewBoss){
     box(79,row-46,232,32,14,'rgba(4,31,47,.94)','#5e9a9e')
     label(s.sea?(['','向上','向右','向左','向上'][s.level]+'拖动左摇杆，游出舱门'):'拖动左摇杆，开始投递',195,row-29,14,mint,true)
   }
 }
 function coach(h){
   const focus=h.key==='dash'||h.key==='wait'||h.key==='fire',k=focus?gold:mint
   const w=clamp(c.measureText?measure(h.text,15)+53:292,192,360),left=(W-w)*.5
   box(left,row-49,w,35,15,'rgba(3,29,43,.96)',k,1.4)
   ring(left+17,row-31,6,k)
   label(h.text,204,row-31,15,white,true)
   if(h.key==='gun'){
     const x=slotX+(3-h.gun)*slotW+32
     line(x-5,row-11,x,row-6,k,2.4);line(x+5,row-11,x,row-6,k,2.4)
   }
   if(!['move','fire','dash'].includes(h.key))return
   const dash=h.key==='dash',move=h.key==='move',x=dash?195:move?79:311,r=dash?31:R,q=s.clock%1.35/1.35
   if(!dash&&(move?s.left:s.right))return
   c.save()
   c.globalAlpha=.9*(1-q);ring(x,cy,r+2+q*9,null,k,3)
   if(!dash){
     const y=cy-5-Math.min(1,q*1.85)*(R-13)
     c.globalAlpha=.95*(1-Math.max(0,q-.65)/.35)
     line(x,cy+4,x,y+4,'rgba(0,33,52,.77)',7);line(x,cy+4,x,y+4,k,3.2)
     line(x-6,y+6,x,y,k,3);line(x+6,y+6,x,y,k,3)
     ring(x,y,11,'rgba(245,255,250,.29)','#fffce9',1.8)
   }
   c.restore()
 }
 function measure(str,size){c.font='bold '+size+'px sans-serif';return c.measureText(str).width}
 function catalog(y,button){
   label('潜航图鉴',195,y+28,21,mint,true)
   ;['敌人','武器','补氧','收集品'].forEach((n,i)=>button('tab'+i,51,n,i===book,42+i*78,73,41))
   if(book===3){collection.album(albumPage,y);button('closebook',338,'返回暂停菜单',false);return}
   const guns=['每秒 5 发，12 发一匣，打空自动换弹。','100 发高速连射，短按能节省弹药。',s.capacity[2]+' 发，松手再滑或回中再推，均可开火。',s.capacity[3]+' 发，中心伤害 '+s.sonic.peak+' 点，边缘 1 点，附带震晕。']
   const sub=['近战 · 机械钳','重甲 · 缓慢','远程 · 毒刺','高速 · 突袭','远程 · 三连发']
   const list=book===0?s.units.map((e,i)=>[e[0]+'   /   '+sub[i],e[3]]):book===1?s.weapons.map((n,i)=>[n+'   /   '+(i?'沿途拾取':'初始装备'),guns[i]]):
     [['氧气瓶   /   回满氧气','沿途、清场后和侧舱内都可能找到。'],['氧气气泡   /   +'+s.bubbleGain+'%','击败普通敌人后掉落，靠近吸收。'],['守卫气泡   /   +'+s.battleGain+'%','首领战优先击倒守卫，靠近气泡补氧。']]
   list.forEach(([name,desc],i)=>{
     const h=book===2?76:book===0?46:55,a=y+103+i*h
     box(39,a,312,h-4,11,'#103b50')
     const v=a+h/2-2
     if(book===0){
       c.save();c.translate(68,v);c.scale(.84,.84)
       art.enemy({x:0,y:0,type:i,hp:1,max:1,angle:i===4?Math.PI/2:-Math.PI/2},s.clock)
       c.restore()
     }
     else if(book===1)art.gun(68,v,i)
     else if(i===0)art.bottle(68,v,s.clock)
     else art.bubble(68,v,s.clock)
     label(name,99,v-10,13.5,book===1?s.colors[i]:mint,true,'left')
     label(desc,99,v+11,Math.min(12,244*12/measure(desc,12)),white,false,'left')
   })
   button('closebook',338,'返回暂停菜单',false)
 }
 function overlay(){
   const win=s.mode==='win',paused=s.mode==='pause',last=s.level===s.routes.length-1,y=cardY
   buttons=[];c.fillStyle='rgba(2,18,32,.70)';c.fillRect(0,0,W,H)
   if(s.mode==='weapon'){pilot.modal(y);return}
   if(paused&&!survey&&!menu&&book<0&&y-top>90)brand.title((top+y)/2,220)
   box(26,y,338,406,25,'#082e44','#6599a8',1.4)
   const button=(id,dy,text,main,x=53,w=284,h=49)=>{
     box(x,y+dy,w,h,13,main?mint:'#123e54',main?null:'#488298')
     label(text,x+w/2,y+dy+h/2+1,main?17:15,main?navy:white,true);register(id,x,y+dy,w,h)
   }
   if(survey){
     label(s.route.name,49,y+32,20,white,true,'left')
     label('已探索 '+s.exploration.percent()+'%',341,y+32,15,mint,true,'right')
     box(43,y+58,304,234,15,'#042033','#306073')
     pilot.chart(45,y+60,300,230)
     ;[['主路','#ace6f7'],['支路','#ffac68'],['捷径',mint],['你',gold]].forEach(([name,col],i)=>{
       const x=61+76*i
       if(i===3)ring(x+4,y+313,4,col)
       else line(x-3,y+313,x+11,y+313,col,3.3)
       label(name,x+18,y+313,13,col,true,'left')
     })
     button('closeSurvey',338,survey==='surveyNow'?'继续投递':paused?'返回暂停菜单':'返回结算',true)
     return
   }
   if(book>=0){catalog(y,button);return}
   if(s.adBusy){
     label(s.demoDone?'激励视频 · 试玩模拟':'正在播放激励视频',195,y+88,21,mint,true)
     label('完整观看后满氧复活，保留当前弹药',195,y+145,15,white)
     if(s.demoDone){
       label(s.demoTime>0?Math.ceil(s.demoTime):'可领取',195,y+212,30,gold,true)
       button('endad',292,s.demoTime>0?'放弃复活':'原地复活',s.demoTime<=0)
     }
     return
   }
   if(menu){
     label('第一章 · '+s.route.chapter.name,195,y+32,21,mint,true)
     s.routes.forEach((r,i)=>{
       const t=y+55+55*i,open=i<=s.unlocked
       box(48,t,294,49,14,open?'#10465b':'#092438',open?'#5d9da8':'#204559')
       label(r.chapter.id+'-'+r.number,76,t+25,16,open?mint:'#7492a3',true)
       label(r.name,104,t+15,14,open?white:pale,true,'left')
       label(!open?'通过上一关后解锁':s.bests[i]?'最佳 '+s.bests[i].toFixed(1)+' 秒':'目标 '+r.par+' 秒内送达',104,t+34,11,pale,false,'left')
       if(open){
         const q=s.progress(i,false)
         for(let j=0;j<3;j++)ring(198+j*14,t+25,4.5,s.stamps[i]&(1<<j)?gold:'#19354b','#6c8899',1)
         label(q.score+'%',272,t+15,16,q.score===100?gold:mint,true)
         label('收集 '+q.found+'/'+q.total,272,t+34,11.5,pale,true)
       }
       if(open){register('stage'+i,48,t,294,49);line(311,t+19,317,t+25,mint,2);line(311,t+31,317,t+25,mint,2)}
     })
     button('back',336,'返回',false);return
   }
   if((paused||win)&&s.exploration){
     label(s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,48,y+30,14,mint,true,'left')
     button('survey',10,'地图  '+s.exploration.percent()+'%  ›',false,225,119,39)
   }else label('第一章 · 青屿港邮路    /    '+s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,195,y+31,13,mint,true)
   label(paused?'航程暂停':win?(last?'第一章 · 渡船回港':'抵达'+s.goal.name):'氧气耗尽',195,y+(win?64:76),win?26:29,win?gold:white,true)
   if(paused){
     label('左手移动，右盘轻推瞄准、推远开火。',195,y+117,14,pale)
     const q=s.progress()
     label('本关收集  '+q.found+' / '+q.total+'     ·     '+(q.added?'到达终点后存入图鉴':'图鉴中可查阅收集品'),195,y+143,13,gold,true)
     button('resume',165,'继续投递',true,53,284,46)
     button('reset',221,'重试',false,53,83,48)
     button('map',221,'关卡',false,144,83,48)
     button('library',221,'图鉴',false,235,102,48)
     const group=['music','sound','coach']
     group.forEach((k,i)=>{
       const w=288/group.length,x=51+w*i
       if(k==='coach'){
         button('coach',306,s.lesson||s.catchup?'跳过教学':'重练教学',false,x+3,w-6,70);return
       }
       box(x+3,y+306,w-6,70,13,'#0c394d','#315e70')
       label({music:'背景音乐',sound:'游戏音效',guide:'新手引导'}[k],x+w/2,y+325,13,pale,true)
       const on=s[k]
       box(x+w/2-20,y+340,40,22,11,on?mint:'#4d6676');ring(x+w/2+(on?9:-9),y+351,8,on?navy:white)
       register(k,x+3,y+306,w-6,70)
     })
   }else{
     if(win){
       label(s.route.ending,195,y+100,13.5,white,true)
       collection.result(y)
     }else{
       label(s.boss&&s.boss.active?s.boss.name+'还剩 '+Math.ceil(100*s.boss.hp/s.boss.max)+'% 生命':'距'+s.goal.name+'还有 '+Math.max(1,Math.ceil(s.nav().remain/10))+' 米',195,y+115,14,white,true)
       label('用时 '+s.elapsed.toFixed(1)+' 秒    ·    击退 '+s.kills+' 只    ·    补氧 '+Math.round(s.bonus)+'%',195,y+148,14,pale)
       label('本关可复活 '+(2-s.revives)+' / 2 次',195,y+184,15,mint,true)
       label(s.adStatus||(s.revives>=2?'复活次数已用完':s.rewardType==='none'?'暂时没有可用视频':'看完视频可满氧复活，保留弹药'),195,y+211,13,pale)
       if(s.revives<2&&s.rewardType!=='none')button('ad',236,s.rewardType==='demo'?'模拟激励视频 · 原地复活':'看视频原地复活',true)
       button('reset',301,s.previewBoss?'重新挑战':'从补给站重试',false,53,182)
       button('map',301,'关卡',false,245,92)
       label(s.previewBoss?'试玩不会改变正式存档':'免费重新出发，只携带铆钉枪',195,y+376,12,pale)
       return
     }
     if(win&&!last){
       button('next',272,(s.level===2?'搭潜艇前往':s.level===3?'乘升降舱前往':'继续前往')+s.routes[s.level+1].name,true)
       button('reset',334,'再跑一次',false,53,136)
       button('map',334,'选择关卡',false,201,136)
     }else{
       button('map',272,'查看回港航线',true)
       button('reset',334,'再跑一次',false)
     }
   }
 }
 function draw(){
   c.setTransform(ratio,0,0,ratio,0,0);c.lineCap='round';c.lineJoin='round';c.globalAlpha=1;buttons=[]
   if(s.mode==='intro'){brand.intro(H,top,bottom);return}
   c.fillStyle=navy;c.fillRect(0,0,W,H);guide=s.getHint();arena()
   if(s.mode==='transit'){
     transit(s,W,H,top,bottom)
     register('transit',0,0,W,H)
     if(s.level===3){
       box(132,H-bottom-66,126,32,16,'rgba(2,22,38,.76)','#528394')
       label('轻触跳过  ›',195,H-bottom-49,13,pale,true)
     }
     return
   }
   hud()
   if(s.mode==='win'&&s.clock-s.screenStart<1.35){
     buttons=[]
     box(57,row-59,276,44,15,navy,mint,1.5)
     label('已入舱   ·   满氧 100%   ·   已存档',195,row-36,15,mint,true)
   }else if(!['ready','play'].includes(s.mode))overlay()
 }
 let last=0,acc=0
 function frame(now){
   if(last&&now-last>1600&&s.mode==='play')pause()
   acc+=last?clamp((now-last)/1000,0,.15):0;last=now
   while(acc>=1/60){s.tick(1/60);acc-=1/60}
   draw()
 }
 return {resize,frame,down,motion,up,key,pause,clear}
}
module.exports=createPort
