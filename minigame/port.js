'use strict'
const createDive=require('./core')
const voice=require('./voice')
const createLobby=require('./lobby')
const harborUI=require('./harbor-ui')
const {courier}=require('./voyage')
const oxygen=require('./oxygen')
const {visibleGate}=require('./seascape')
const createHitView=require('./hit-view')
const createSprites=require('./sprites')
const createReef=require('./reef')
const createPilot=require('./pilot')
const createBattleView=require('./boss-view')
const {createFile,canRead}=require('./crab-file')
const {createEnemyFile}=require('./enemy-file')
const createCrabMail=require('./crab-mail')
const createTransit=require('./transit')
const createGuide=require('./guidance')
const createControls=require('./controls')
const createCabinet=require('./cabinet')
const createPowderArt=require('./powder-art')
const {radius:blastRadius,cost:blastCost}=require('./explosives')
const createSettings=require('./settings')
const equipmentArt=require('./equipment-art')
const createShare=require('./relic-share')
const createCollectionView=require('./collection-view')
const {createBrand,name:gameName}=require('./brand')
function createPort(canvas,env){
 const c=canvas.getContext('2d'),s=createDive(env),art=createSprites(c),map=createReef(c)
 const brand=createBrand(c,s,art,{box,ring,line,label,register,gradient},env)
 const pilot=createPilot(c,s,art,map,{box,ring,label:playLabel,line,register},env.layer)
 const collection=createCollectionView(c,s,{box,ring,line,label,register,measure,gradient})
 const battle=createBattleView(c,{box,line,label:playLabel,ring,gradient}),transit=createTransit(c)
 const teach=createGuide(c,{box,ring,line,label:playLabel,measure})
 const controls=createControls(c,s,art,{box,ring,line,label,gradient,clear})
 const tools={box,ring,label,line,gradient,measure,register,collection,layer:env.layer}
 const {suspension,board,plateButton}=Object.assign(tools,harborUI(c,tools))
 const equipment=tools.equipment=equipmentArt(c,art,tools)
 const share=createShare(c,s,tools,env)
 const powderArt=createPowderArt(c,tools)
 const hits=createHitView(c,s,tools)
 const mail=createCrabMail(c,tools),bossFile=createFile(c,s,{...tools,lamp:mail.lamp})
 const enemyFile=createEnemyFile(c,s,art,tools)
 let bossIndex=-1,bossPage=0,readingLamp=false,enemyIndex=-1,enemyPage=0
 const cabinet=createCabinet(c,s,{...tools,shareRelic:share.open})
 const settings=createSettings(s,{...tools,art,brand,barrel:powderArt.barrel,seal:hits.seal,openControls:controls.open,atHome:()=>lobby.active(),logout:()=>s.account.logout()},env)
 let launchOptions=null,parked=false
 const lobby=createLobby(c,s,{...tools,brand,privacy:settings.privacy,home:toHome,lift,
   rect:(x,y,w,h)=>({left:margin*scale/ratio+x*scale,top:y*scale,width:w*scale,height:h*scale}),
   entered:async()=>{const options=launchOptions;launchOptions=null;await enter(options||{},true)},
   launch:(i,challenge,resume)=>{
     if(!s.account.user)return false
     if(resume&&parked&&s.mode==='pause'&&s.level===i&&!challenge)s.resume()
     else if(!s.reset(i,false,challenge))return false
     parked=false
     clear();book=-1;menu=false;survey='';last=acc=0
     return true
   }
 },env)
 function toHome(){
   if(!env.lobby){env.exitReview?.();return}
   clear();book=-1;menu=false;survey='';readingLamp=false
   s.exploration?.flush();s.rescue.discard();s.account.flush()
   parked=s.mode==='pause'&&!s.challenge&&!s.replay&&s.level===s.unlocked
   if(!parked){s.cacheMask=0;s.lesson='';s.mode='home';s.challenge=false}
   lobby.open('home')
 }
 if(env.lobby){
   const change=s.account.onChange
   s.account.onChange=kind=>{
     change(kind)
     if(kind==='logout'){
       parked=false;settings.close();share.close();controls.cancel();cabinetOpen=false
       survey='';book=-1;readingLamp=false;menu=false;clear();launchOptions=null
       lobby.open('login')
     }else if(kind==='sync'&&lobby.active())lobby.refresh()
   }
 }
 let cabinetOpen=false
 // 独立审关从第一台风扇前起步，复用真实触发、瞄准和水流逻辑。
 if(env.previewRun&&env.fanPreview&&s.level===2&&s.pumps.length){
   const {x,y,axis}=s.pumps[0]
   Object.assign(s.p,{x:x-axis.ux*155,y:y-axis.uy*155,face:axis.angle,angle:axis.angle})
   s.lookX=axis.ux;s.lookY=axis.uy
   s.begin()
 }
 let previewFinale=!!(env.finalePreview&&s.route.finale),previewTime=0
 let previewWait=previewFinale&&!!env.previewAudioReady&&!env.previewAudioReady()
 const panel=()=>lobby.active()||share.active()||settings.active()||cabinetOpen||previewFinale
 let pads=null
 const W=390,tau=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const desktop=!!env.desktop
 let margin=0
 let starting=false,frozen=false,phone=false,mouse=null,playerX=195,playerY=330
 const navy='#06253b',mint='#69f2d2',gold='#ffc15c',white='#f5ffff',pale='#b3d6df'
 let survey='',book=-1,albumPage=0,albumItem=-1,menu=false,guide=null,H=844,scale=1,ratio=1,top=0,bottom=0,cam=0,row,cy,R,midx,playBottom,slotW,slotX,cardY,buttons=[],pending={},keys={},space=false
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
 // 调换摇杆后，操作提示始终按功能指认，避免按左右手误导。
 function playLabel(str,...args){
   if(pads&&typeof str==='string')str=str.replace('左摇杆','移动杆').replace('右摇杆','射击杆')
   label(str,...args)
 }
 function gradient(y,h,a,b){const k=c.createLinearGradient(0,y,0,y+h);k.addColorStop(0,a);k.addColorStop(1,b);return k}
 function resize(w,h,dpr,safeTop=0,safeBottom=0,windowWidth=w){
   lobby.cancel();scale=w/W;H=h/scale
   const density=Math.min(2.25,dpr||1,4096/Math.max(windowWidth,h))
   ratio=desktop&&!env.wx?Math.max(2,Math.min(3,dpr*scale)):density*scale
   canvas.width=Math.round(windowWidth*ratio/scale);canvas.height=Math.round(H*ratio)
   margin=(windowWidth-w)*.5*ratio/scale
   top=safeTop/scale;bottom=safeBottom/scale
   const use=H-top-bottom;R=clamp(use*.075,47,57);cy=H-bottom-R-22;row=cy-R-74;slotW=71;slotX=10
   controls.resize(H,top,bottom,R)
   cardY=top+(use-406)/2
   clear();draw()
 }
 function clear(){mouse=null;pending={};s.controlsOff();keys={};space=false}
 function pause(quiet=true){if(frozen||starting||lobby.active())return;s.pause(quiet);readingLamp=false;book=-1;menu=false;survey='';clear()}
 function act(id){
   if(lobby.page()==='login'){
     if(settings.active())settings.act(id)
     else lobby.act(id)
     return
   }
   if(s.adBusy){if(id==='endad')s.closeDemo();return}
   if(s.rescue.phase){
     if(id==='rescueCard')s.rescue.tapCard()
     else if(id==='rescueCancel')s.rescue.back()
     return
   }
   if(id==='rescue'){clear();s.rescue.begin();return}
   if(share.active()){s.click();share.act(id);return}
   if(cabinetOpen){s.click();if(cabinet.act(id))lift(()=>{cabinetOpen=false});return}
   if(settings.active()){s.click();settings.act(id);return}
   if(id==='cabinet'){clear();s.click();cabinet.open();cabinetOpen=true;return}
   if(id==='settings'){clear();s.click();settings.open();return}
   if(lobby.active()&&book<0&&id!=='library'){
     clear();s.click();lobby.act(id);return
   }
   if(id==='harborHome'){toHome();return}
   if(id==='map'&&env.lobby){clear();s.click();lobby.open('routes',true);return}
   if(id==='check'){s.click();s.guideCheck=!s.guideCheck;return}
   if(id==='beginGame'||id==='skipIntro'){clear();s.optIn(id==='beginGame'&&s.guideCheck);return}
   if(id==='understood'){clear();s.understood();return}
   if(id==='playFinale'){clear();previewWait=false;return}
   if(id==='skipFinale'){
     clear();env.stopSound?.('horn')
     if(previewFinale){previewFinale=false;s.dock.radio=0}
     else s.skipFinale()
     return
   }
   if(id==='nextPier'){clear();s.advancePier();return}
   if(id==='replayFinale'){clear();s.replayFinale();return}
   if(id==='transit'){clear();s.skipTransit();return}
   if(id==='radio'){clear();s.advanceRadio();return}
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
   if(id==='retryBoss'){
     if(!s.canRetryBoss())return
     s.click();clear();s.retryBoss();return
   }
   if(id==='reload'){s.reloadGun();return}
   if(id==='coach'){if(desktop&&!phone&&env.switchPhone)env.switchPhone();clear();menu=false;book=-1;if(s.lesson||s.catchup){s.skip();s.resume()}else s.training();return}
   if(book===3&&id.startsWith('relicSlot')){albumItem=+id.slice(9);s.click();return}
   if(id.startsWith('album')){albumPage=+id.slice(-1);albumItem=-1;s.click();return}
   if(id==='readLetter'&&s.mode==='win'&&s.boss?.letterUnlocked&&canRead(s)){
     book=4;bossIndex=2;bossPage=2;s.boss.letterUnlocked=false;s.click();return
   }
   if(id==='readLampNow'&&s.mode==='play'&&s.boss?.lampUnlocked&&s.queenDrop){
     pause()
     if(s.mode!=='pause')return
     s.noticeTime=0;readingLamp=true;book=4;bossIndex=4;bossPage=2;s.click();return
   }
   if(id==='closeLamp'&&readingLamp){
     lift(()=>{readingLamp=false;book=bossIndex=-1;clear();s.resume()});return
   }
   if(id==='readLamp'&&s.mode==='win'&&s.boss?.lampUnlocked&&s.queenDrop){
     book=4;bossIndex=4;bossPage=2;s.boss.lampUnlocked=false;s.click();return
   }
   if(book===4&&id.startsWith('boss')){
     if(id==='bossList')bossIndex=-1
     else if(id.startsWith('bossOpen')&&s.bossMet[+id.slice(-1)]){bossIndex=+id.slice(-1);bossPage=0}
     else if(id.startsWith('bossPage')&&s.bossMet[bossIndex])bossPage=+id.slice(-1)
     s.click();return
   }
   if(book===0&&id.startsWith('enemy')){
     if(id.startsWith('enemyOpen')&&enemyFile.unlocked(+id.slice(-1))){enemyIndex=+id.slice(-1);enemyPage=0}
     else if(id.startsWith('enemyPage'))enemyPage=+id.slice(-1)
     else if(id==='enemyList')enemyIndex=-1
     else if(id==='enemyPrev'||id==='enemyNext'){
       enemyIndex=enemyFile.step(enemyIndex,id==='enemyNext'?1:-1)
     }
     s.click();return
   }
   if(id==='tab3'){albumPage=s.level;albumItem=-1}
   if(id==='closebook'){
     s.click();lift(()=>{book=enemyIndex=bossIndex=-1;readingLamp=false});return
   }
   if(id==='library'||id.startsWith('tab')){
     enemyIndex=bossIndex=-1;readingLamp=false
     book=id==='library'?0:+id.slice(-1);s.click();return
   }
   if(menu&&id.startsWith('stage')){
     s.click()
     lift(()=>{menu=false;env.dockPreview=env.gatePreview=false;env.bossPreview=0;s.reset(+id.slice(-1))},true)
     return
   }
   if(id==='reset'||id==='next'||id.startsWith('stage')){
     s.click();clear();menu=false;book=-1
     if(id!=='reset'){env.dockPreview=env.gatePreview=false;env.bossPreview=0}
     if(id==='next')s.next()
     else s.reset(id==='reset'?s.level:+id.slice(-1),id==='reset'&&s.replay,id==='reset'&&s.challenge)
     return
   }
   if(id==='map'){menu=true;s.click();return}
   if(id==='back'){s.click();lift(()=>{menu=false});return}
   if(id==='resume'){clear();s.resume();return}
   if(['sound','music'].includes(id)){s.toggle(id);return}
   if(id==='dash'){s.dash();return}
   if(id.startsWith('gun'))s.choose(+id[3])
 }
 function inside(b,x,y){return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h}
 function register(id,x,y,w,h){buttons.push({id,x,y,w,h})}
 function down(id,X,Y){
   if(starting||lifting)return
   if(controls.active())return controls.down(id,X/scale,Y/scale)
   const x=X/scale,y=Y/scale,b=buttons.find(b=>inside(b,x,y))
   // 对讲期间接收轻点，忽略拖动、多指残留和靠泊中已经按下的手指。
   if(!panel()&&s.awaitingRadio()&&b?.id!=='pause'){
     if(s.dock.arrival===1)pending[id]={id:'radio',x,y}
     return
   }
   if(b){
     if(b.id==='dash'){s.dash();return}
     pending[id]=b;return
   }
   if(panel()||s.mode!=='ready'&&s.mode!=='play')return
   if(desktop&&!phone)return
   // 默认布局保留原有浮动摇杆区域。自定义后按摇杆的新位置判断，兼容交换左右手。
   if(pads){
     if(y>H-bottom)return
     const d=k=>Math.hypot(x-pads[k].x,y-pads[k].y)
     const key=d('left')<d('right')?'left':'right'
     if(!s[key]&&d(key)<=R+12)s[key]={id,x,y,dx:0,dy:0}
     return
   }
   if(y<row-3||y>H-bottom+4)return
   if(x<164&&!s.left){s.left={id,x,y,dx:0,dy:0};return}
   if(x>228&&y>row+62&&!s.right){s.right={id,x,y,dx:0,dy:0}}
 }
 function motion(id,X,Y){
   if(controls.active())return controls.motion(id,X/scale,Y/scale)
   const tap=pending[id]
   if(tap?.id==='radio'&&Math.hypot(X/scale-tap.x,Y/scale-tap.y)>16)delete pending[id]
   const p=s.left&&s.left.id===id?s.left:s.right&&s.right.id===id?s.right:null
   if(!p)return
   const dx=X/scale-p.x,dy=Y/scale-p.y,d=Math.hypot(dx,dy),m=Math.min(p===s.right?(R-7)*scale/30:1,(R-7)/Math.max(d,1))
   p.dx=dx*m;p.dy=dy*m
   if(p===s.left){const r=clamp((d-5)/25,0,1)/Math.max(1,d);s.move(dx*r,dy*r)}
   else s.aim(dx,dy,d*scale)
 }
 function up(id,X,Y,cancel){
   if(controls.active())return controls.up(id,X/scale,Y/scale,cancel)
   if(s.left&&s.left.id===id){s.left=null;s.move(0,0)}
   if(s.right&&s.right.id===id){s.right=null;s.off()}
   const b=pending[id];delete pending[id]
   if(b?.id==='radio'){
     if(!cancel&&!panel()&&s.awaitingRadio()&&Math.hypot(X/scale-b.x,Y/scale-b.y)<=16)act('radio')
     return
   }
   if(!cancel&&b&&inside(b,X/scale,Y/scale)&&buttons.some(j=>j.id===b.id))act(b.id)
 }
 function key(code,on){
   if(starting||lifting)return
   if(controls.active()){if(on&&code==='Escape')controls.cancel();return}
   if(previewFinale){
     if(on&&['Escape','Enter','Space'].includes(code))act(previewWait&&code!=='Escape'?'playFinale':'skipFinale')
     return
   }
   if(on&&cabinetOpen&&!share.active()&&(code==='ArrowLeft'||code==='ArrowRight')){
     act(code==='ArrowLeft'?'cabPrev':'cabNext');return
   }
   if(lobby.active()&&!settings.active()&&!share.active()&&!cabinetOpen){
     if(on&&code==='Escape'){
       if(book>=0)act(book===4&&bossIndex>=0?'bossList':book===0&&enemyIndex>=0?'enemyList':'closebook')
       else lobby.back()
     }else if(on&&book<0&&lobby.page()==='home'&&(code==='Space'||code==='Enter'))act('depart')
     return
   }
   if(panel()||s.rescue.phase){
     if(on&&code==='Escape'){
       if(share.active())share.close()
       else if(settings.active())settings.back()
       else if(cabinetOpen)act('cabBack')
       else s.rescue.back()
     }
     return
   }
   if(on&&keys[code])return
   keys[code]=on
   if(s.adBusy)return
   if(on&&code==='KeyT'&&s.mode==='lost'&&!frozen&&buttons.some(b=>b.id==='retryBoss')){act('retryBoss');return}
   if(buttons.some(b=>b.id==='skipFinale')){
     if(on&&(code==='Space'||code==='Escape'||code==='Enter')){
       act(code!=='Escape'&&buttons.some(b=>b.id==='nextPier')?'nextPier':'skipFinale')
     }
     return
   }
   if(s.mode==='transit'){if(on&&(code==='Space'||code==='Escape'))act('transit');return}
   if(s.mode==='fan'){
     if(on&&(code==='Space'||code==='Enter'||code==='Escape'))act('understood')
     return
   }
   if(s.mode==='intro'||s.mode==='weapon'){
     if(on&&code==='Space')act(s.mode==='intro'?'beginGame':'understood')
     if(on&&code==='Escape'&&s.mode==='intro')act('skipIntro')
     return
   }
   if(survey){if(on&&(code==='Escape'||code==='KeyM'))act('closeSurvey');return}
   if(on&&book===4&&bossIndex>=0&&code==='Escape'){act(readingLamp?'closeLamp':s.mode==='win'?'closebook':'bossList');return}
   if(on&&book===0&&enemyIndex>=0){
     if(code==='Escape'){act('enemyList');return}
     if(code==='ArrowLeft'||code==='ArrowRight'){act(code==='ArrowLeft'?'enemyPrev':'enemyNext');return}
   }
   if(on&&code==='Escape'){if(book!==-1)act('closebook');else if(menu)act('back');else if(s.mode==='pause')act('resume');else pause(false);return}
   if(on&&code==='KeyM'&&!s.dock.call&&s.exploration&&(s.mode==='play'||s.mode==='ready')){act('surveyNow');return}
   if(s.awaitingRadio()){
     if(on&&(code==='Space'||code==='Enter')&&s.dock.arrival===1)act('radio')
     return
   }
   if(on&&code==='KeyR'){act('reload');return}
   if(!['ready','play'].includes(s.mode))return
   const n=k=>keys[k]?1:0
   if(!s.left)s.move(n('KeyD')+n('ArrowRight')-n('KeyA')-n('ArrowLeft'),n('KeyS')+n('ArrowDown')-n('KeyW')-n('ArrowUp'))
   if(on&&/^Digit[1234]$/.test(code)){
     const k=+code.slice(-1)-1
     if(desktop&&mouse&&mouse.held&&k!==s.weapon&&(!k||s.ammo[k])){s.off();mouse.held=false}
     s.choose(k)
   }
   if(code==='ShiftLeft'||code==='ShiftRight'||desktop&&code==='Space'){
     if(on)dashToward()
     return
   }
   if(code==='Space'){space=on;if(on)s.aim(Math.cos(s.p.angle),Math.sin(s.p.angle),41);else s.off()}
 }
 // 优先按住的移动方向。停下后用准星方向，贴近拦网时由关卡处理破网方向。
 function dashToward(x,y){
   if(desktop&&!s.mx&&!s.my){
     if(x!=null)s.p.face=Math.atan2(y-playerY,x-playerX)
     else if(mouse)s.p.face=s.p.angle
   }
   s.dash()
 }
 function arena(){
   const p=s.p,t=s.clock,sea=s.sea,boss=s.boss,active=boss&&boss.active
   const follow=clamp(Math.hypot(p.x-s.home.x,p.y-s.home.y)/155,0,1)
   const mid=(top+80+playBottom)*.5,center=battleCenter()
   let streetX=sea?195-(32+8*follow)*s.lookX:p.x
   let streetY=sea?mid-62*s.lookY*follow+(1-follow)*Math.max(0,top+245-mid):
     Math.min(p.y+top+102,top+80+(playBottom-top-80)*.645)
   // 登艇时镜头留在泊位，出舱时再逐步跟回潜水员。
   if(s.level===2&&s.mode==='win')streetY+=.67*(p.y-s.berth.y)
   if(s.level===3){
     const dx=p.x-s.home.x
     streetX+=.67*dx*clamp((235-Math.abs(dx))/145,0,1)
   }
   // 在同一片海床上平移、缩放。角色、准星和水道都使用这一帧实际的相机变换。
   let focus=active?1:0
   if(boss&&!active){
     const d=Math.max(Math.abs(p.x-boss.cx),(boss.cy-p.y)*boss.dir)
     const k=boss.state==='dead'?boss.release||0:clamp((350-d)/180,0,1)
     focus=k*k*(3-2*k)
   }
   const scaleTo=Math.min(1,(playBottom-top-141)/426)
   const zoom=1+focus*(scaleTo-1)
   playerX=focus?streetX+focus*(195+(p.x-boss.cx)*scaleTo-streetX):streetX
   playerY=focus?streetY+focus*(center+(p.y-boss.cy)*scaleTo-streetY):streetY
   const left=p.x-playerX/zoom
   cam=p.y-playerY/zoom
   // 以实际镜头判断阀门是否露出。短屏等它游出氧气栏、小地图和拾取提示下方再打开教学。
   if(s.pumps.length&&s.introduceFan(m=>{
     const x=(m.x-left)*zoom,y=(m.y-cam)*zoom
     const above=x>216?192:s.noticeTime>0||s.findLeft>0?160:114
     return x>36&&x<W-36&&y>top+above&&y<row-94
   }))clear()
   guide=s.awaitingRadio()?null:s.getHint()
   c.save()
   c.scale(zoom,zoom);c.translate(-left,-cam)
   pilot.terrain(left,cam,H/zoom,t,row/zoom,W/zoom)
   if(boss&&(active||Math.abs(boss.cx-p.x)<420&&Math.abs(boss.cy-p.y)<playBottom+225)){
     battle.floor(boss,boss.clock)
     if(active||boss.state==='waiting')battle.paint(s)
   }
   const show=y=>active||y>cam-160&&y<cam+playBottom+165
   if(!active)for(const w of s.walls)if(!w.gone&&show(w.y)&&w.x<left+W+100&&w.x+(w.w||100)>left-100){
     if(w.k==='net'){
       if(!visibleGate(s,w))continue
       pilot.barrier(w)
       if(desktop&&!phone&&s.nearNet()===w){
         const x=w.x+(w.axis?0:w.w/2),y=w.y+(w.axis?0:5)
         register('dash',x-left-21,y-cam-21,42,42)
       }
     }
     else map.crate(w.x,w.y,w.w,w.h,w.k)
   }
   if(!active)for(const m of s.pumps){
     // 即使机身出了屏幕，也要保留吹进画面的水流。
     const reach=m.rest>0?0:250,x=m.x-reach*m.axis.ux,y=m.y-reach*m.axis.uy
     if(Math.max(x,m.x)<left-80||Math.min(x,m.x)>left+W+80||
        Math.max(y,m.y)<cam-80||Math.min(y,m.y)>cam+H+80)continue
     c.save();c.translate(m.x,m.y);c.rotate(m.axis.angle+Math.PI/2);pump(m);c.restore()
     if(m.rest>0)label(Math.ceil(m.rest),m.x,m.y,15,mint,true)
     else if(s.fanFocus?.pump===m&&s.fanFocus.until>t){
       valveFocus(m.x,m.y,t)
     }
   }
   if(!active)for(const b of s.barrels){
     if(b.gone||!show(b.y)||b.x<left-blastRadius||b.x>left+W+blastRadius||!s.visible(b))continue
     powderArt.barrel(b,t,Math.hypot(p.x-b.x,p.y-b.y)<blastRadius+40)
   }
   if(!active&&s.pluginPickup&&Math.abs(s.pluginPickup.x-p.x)<300&&show(s.pluginPickup.y)){
     const {x,y}=s.pluginPickup
     ring(x,y,27+Math.sin(t*4)*2,'rgba(3,25,44,.86)',gold,1.6)
     equipment('current',x,y+Math.sin(t*4)*2,44)
     box(x-46,y+30,92,22,8,'#062938',gold,1)
     label('逆流推进器',x,y+41,13,gold,true)
   }
   if(!s.dock.aboard||s.dock.diver>0)for(const a of s.items)if(!a.gone&&!a.hidden&&Math.abs(a.x-p.x)<375&&show(a.y)){
     if(a.axis&&!visibleGate(s,a)||a.inCut&&!s.visible(a))continue
     if(a.kind==='relic'){collection.pickup(a,t);continue}
     if(a.dropped){
       const k=a.gun,x=a.x,y=a.y-(a.reinforcement?39:33)+Math.sin(t*3+a.age)*2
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
       const k=clamp(.4+a.age*3.6,.4,1)*oxygen.scale(oxygen.amount(a))
       c.scale(k,k);art.bubble(0,0,t);c.restore()
     }else{
       if(a.gateSupply){
         ring(a.x,a.y,23+2*Math.sin(4*t),'rgba(21,209,196,.14)','#77ffdf',1.4)
         if(s.gatePlugin){
           box(a.x-73,a.y+27,146,25,8,'#062938',gold,1)
           equipment('reserve',a.x-58,a.y+39,23)
           label('满氧瓶 ＋ 应急氧气囊',a.x+11,a.y+40,12,gold,true)
         }else{
           box(a.x-34,a.y+26,68,20,7,'#062938',mint,1)
           label('满氧瓶',a.x,a.y+36,12,mint,true)
         }
       }
       art.bottle(a.x,a.y,t)
     }
   }
   // 信件已入柜时，满氧瓶沿原来的落点掉下，留在闸内等玩家取用。
   if(boss?.mailTank&&!boss.mailTank.gone){
     const tank=boss.mailTank,q=boss.state==='dying'?clamp((boss.progress-.14)/.49,0,1):1
     if(q){
       const x=boss.x+(tank.x-boss.x)*q,y=boss.y+(tank.y-boss.y)*q*q-12*Math.sin(Math.PI*q)
       ring(x,y,22+2*Math.sin(4*t),'rgba(21,209,196,.14)',mint,1.4)
       art.bottle(x,y,t)
     }
   }
   for(const e of s.enemies)if(e.x>left-42&&e.x<left+W/zoom+42&&show(e.y)&&s.visible(e)){
     art.enemy(e,t)
     enemyFile.observe(e,(e.x-left)*zoom,(e.y-cam)*zoom,top,playBottom)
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
   if((s.aiming||s.shooting||s.mode==='ready'&&!s.dockPreview)&&s.canFight()&&!s.dock.aboard){
     const a=p.angle,color=s.colors[s.weapon],dx=Math.cos(a),dy=Math.sin(a)
     const reach=desktop&&!phone&&mouse&&!space?Math.hypot(mouse.x-playerX,mouse.y-playerY)/zoom:157
     for(let d=28;d<reach-3;d+=12)line(p.x+dx*d,p.y+dy*d,p.x+dx*(d+4),p.y+dy*(d+4),'rgba(245,255,236,.86)',1.55)
     const x=p.x+dx*reach,y=p.y+dy*reach
     ring(x,y,11,null,color,1.6)
     for(let i=0;i<4;i++){let u=Math.cos(i*tau/4),v=Math.sin(i*tau/4);line(x+u*8,y+v*8,x+u*15,y+v*15,color,1.8)}
   }
   for(const b of s.shots){
     const k=s.colors[b.k],m=[11,16,30,10][b.k],dx=Math.cos(b.a)*m,dy=Math.sin(b.a)*m
     line(b.x,b.y,b.x-dx,b.y-dy,k,b.k===3?9:4);line(b.x,b.y,b.x-dx,b.y-dy,white,1.4)
   }
   // 迎面射击时，危险弹头仍在玩家的弹道和准星上方。
   for(const b of s.darts){
     if(b.gun!=null){
       art.enemyRound(b)
       continue
     }
     if(!b.burst){art.venom(b);continue}
     line(b.x-Math.cos(b.a)*15,b.y-Math.sin(b.a)*15,b.x,b.y,'#ff9b37',4)
     ring(b.x,b.y,5,'#fff7b5','#ff7827',2.4)
   }
   for(const f of s.effects){
     const q=1-f.life/f.max;c.globalAlpha=1-q
     if(f.type==='text'||f.type==='leak')continue
     if(f.type==='strike'){hits.spark(f,q);continue}
     if(f.type==='detonation'){powderArt.detonation(f,q);continue}
     if(f.type==='venomHit'){art.venomHit(f,q);continue}
     if(f.type==='enemyImpact'){art.enemyImpact(f,q);continue}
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
   const size=s.dock.diver
   if(size>0){
     const boarding=s.mode==='win'&&s.level===2
     hits.guard(p)
     c.save();c.translate(p.x,p.y)
     if(s.knock>0){
       const k=s.knock/.27,bend=Math.sin((1-k)*Math.PI*3)*k
       c.rotate(.23*bend);c.scale(1+.12*bend,1-.12*bend)
     }
     if(size<1){
       c.globalAlpha=size
       c.scale(.48+.52*size,.48+.52*size)
     }
     const angle=boarding?-Math.PI/2:s.dock.aboard?s.home.angle:p.angle
     art.diver(0,0,angle,t,!!(s.mx||s.my||boarding||s.dock.aboard),s.weapon,p.inv>0,p.dash>0,p.shield,p.deflect)
     c.restore()
   }
   if(s.flash>0)ring(p.x+Math.cos(p.angle)*31,p.y+Math.sin(p.angle)*31,4+42*s.flash,'#fffcc2','#ffb745',2)
   if(s.reload&&s.weapon===0){
     arc(p.x,p.y,28,1-s.reload/(1.2*s.gear.reload),gold,3);box(p.x-34,p.y+30,68,20,6,navy);label('换弹 '+s.reload.toFixed(1),p.x,p.y+40,12,gold,true)
   }
   hits.numbers(left,W/zoom,cam+(top+(active?112:76))/zoom)
   for(const f of s.effects)if(f.type==='leak'){
     c.globalAlpha=Math.min(1,f.life*5);hits.leak(f,1-f.life/f.max)
   }
   c.globalAlpha=1
   for(const f of s.effects)if(f.type==='text'){
     const q=1-f.life/f.max,x=clamp(f.x,left+64,left+326),y=Math.min(f.y-40-42*q,p.y-42)
     c.globalAlpha=Math.min(1,3*(1-q));box(x-58,y-12,116,24,10,'rgba(3,42,52,.9)')
     label(f.text,x,y+1,f.size,f.color,true)
   }
   c.restore()
   if(boss){
     const bx=(boss.x-left)*zoom,by=(boss.y-cam)*zoom
     const point=boss.big?!s.queenDrop&&boss.lampDrop:!s.crabMail&&boss.mailDrop
     if(point)mail.drop(boss,bx,by,(point.x-left)*zoom,(point.y-cam)*zoom,t,top,playBottom)
     if(active)battle.speech(s,bx,by,zoom,top,playBottom,playerX,playerY)
   }
   if(s.knock>0){c.strokeStyle='rgba(255,91,62,'+s.knock*2.5+')';c.lineWidth=18;c.strokeRect(0,0,W,H)}
 }
 function stroke(k,w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 let stream
 function pump(m,flow=true){
   const on=m.rest<=0,t=m.phase,k=on?'#ff914c':mint
   if(on&&flow){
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
 function valveFocus(x,y,t){
   const d=19+Math.sin(t*6)*2
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2
     c.beginPath();c.arc(x,y,d,a-.48,a+.48);stroke(navy,5);stroke('#ffe46c',2.4)
   }
 }
 function fanLesson(y){
   const t=s.clock-s.fanFocus.start
   box(27,y+24,336,358,26,'#082e44','#6599a8',1.5)
   label('逆流风扇',195,y+63,24,white,true)
   c.save();c.translate(195,y+141);c.scale(1.37,1.37)
   pump({phase:t,rest:0},false);valveFocus(0,0,t);c.restore()
   label('射击风扇中央的橙色阀门',195,y+216,17,gold,true)
   label('风扇会停转 '+s.fanStop+' 秒，趁机游过去！',195,y+244,16,white,true)
   box(53,y+278,284,54,15,mint)
   label('知道了',195,y+306,17,navy,true)
   register('understood',53,y+278,284,54)
   playLabel(s.keyboard?'鼠标瞄准，按左键开火':'瞄准后把右摇杆推到外圈开火',195,y+355,13,pale)
 }
 function stick(x,y,p,f){
   const live=f&&(s.shooting||s.aimLock),q=live?'#ffae38':f?'#ffc879':'#bcecf0'
   if(p&&!pads){x=clamp(p.x,R+5,385-R);y=clamp(p.y,row+58+R,H-bottom-R-3)}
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
   const x=pads?pads.reload.x:340,v=pads?pads.reload.y-31:row,y=v+20,loading=s.reload>0,usable=s.canReload()
   const q=usable?gold:loading?mint:'#90b1bf'
   box(x-40,v,80,62,12,usable?'#63401c':'#07283d',q,usable?2:1)
   ring(x,y,13,null,'#456474',2)
   if(loading){
     arc(x,y,14,1-s.reload/(1.2*s.gear.reload),mint,3.4)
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
   label(loading?'装填中':s.weapon!==0?'限弹':s.ammo[0]===12?'换弹 · 满':'换弹',x,v+48,usable?16:13,q,true)
   register('reload',x-42,v-1,84,65)
 }
 function battleCenter(){return (top+141+playBottom)/2}
 // 两位说话人共用同一块屏幕。按整段累计字数换行，避免第二行提前出现。
 function radio(){
   const y=top+84,compact=H-top-bottom<720,scene=s.dock.call
   const {call,reply:answer,finale}=s.route
   const dialogue=scene&&finale[scene.key],phrase=voice.radio(s)
   const reply=phrase.actor==='Chi',rows=phrase.rows,age=scene?scene.age:s.dock.radio
   const lead=compact?18:20,font=compact?14.5:15.5
   const lineCount=scene?Math.max(...dialogue.map(a=>a.length-1)):Math.max(call.length,answer.length)
   const h=(compact?74:82)+(lineCount-2)*lead,head=y+(h-lineCount*lead)/2
   const accent=reply?gold:mint,name=reply?courier.name:'邮局调度员 · 阿波'
   box(19,y+3,352,h,16,'rgba(1,17,29,.38)')
   box(19,y,352,h,16,'rgba(4,32,49,.97)',reply?'#d9aa5e':'#66a5ac',1.3)
   if(reply)brand.portrait(51,y+h/2,21)
   else art.portrait(51,y+h/2,21,'dispatch')
   label(name,83,head,13,accent,true,'left')
   let remaining=phrase.count(age)
   for(let i=0;i<rows.length&&remaining>0;i++){
     const text=rows[i]
     label(text.slice(0,remaining),83,head+(i+1)*lead,font,white,true,'left')
     remaining-=text.length
   }
   const bars=reply?127:195,talking=phrase.speaking(age)
   for(let j=0;j<5;j++){
     const d=talking?2+Math.abs(Math.sin(age*24+j*.9))*4:2
     line(bars+j*4.5,head-d,bars+j*4.5,head+d,accent,2)
   }
   const dx=349+Math.sin(age*5)*1.4
   const last=scene&&scene.index===dialogue.length-1
   const hint=last?(scene.key==='gate'?'前往点灯':'去码头接船'):!scene&&reply?'点击出发':'点击继续'
   label(hint,337,head,12.5,accent,true,'right')
   line(dx-4,head-4,dx,head,accent,1.8);line(dx,head,dx-4,head+4,accent,1.8)
 }
 function hud(){
   const t=top+9,nav=s.nav(),progress=clamp(nav.d/s.route.length,0,1),low=s.air<=20,shade=s.air<=10?'#ff765a':low?'#ffbc53':mint
   c.fillStyle=gradient(0,top+118,'rgba(2,22,36,.90)','rgba(2,30,43,0)');c.fillRect(0,0,W,top+118)
   box(13,t+1,44,44,15,'rgba(3,31,47,.89)','#76b5be')
   line(31,t+17,31,t+29,white,3.8);line(39,t+17,39,t+29,white,3.8);register('pause',9,t-3,52,51)
   box(59,t+1,57,44,10,'rgba(3,28,44,.82)')
   label(s.challenge?'标准挑战':s.route.chapter.id+' - '+s.route.number,87,t+11,s.challenge?11:13,s.challenge?gold:mint,true)
   label(s.route.name,87,t+30,s.level===0?12:10,white,true)
   box(118,t-2,154,53,17,'#052438','#75adba',1.6)
   label('O₂',147,t+19,17,shade,true);label(Math.ceil(s.air)+'%',207,t+19,25,low?shade:white,true)
   box(133,t+36,124,6,3,'#254c5d');box(133,t+36,124*s.air/100,6,3,shade)
   if(s.boss&&s.boss.active){
     label('小兵补氧',348,t+11,11,pale,true);label((s.boss.big?oxygen.guards:oxygen.crabGuards).replace(/\d+/g,v=>Number((v*s.gear.bubble/s.gear.tank).toFixed(1))),348,t+32,s.gear.bubble===s.gear.tank?14:11,mint,true)
     battle.hud(s,t,battleCenter())
   }else{
     label('剩余路程',348,t+11,11,'#d0ecec',true);label(Math.ceil(nav.remain/10)+' m',348,t+32,15,white,true)
     box(22,t+62,346,4,2,'#143e4b');box(22,t+62,Math.max(5,346*progress),4,2,mint)
     ring(22+346*progress,t+64,4.5,gold,navy,1.3)
     pilot.mini(top);collection.toast(top)
     if(s.mode==='ready'&&s.atBossGate){
       const big=s.boss.big,dir=big?'向下':'向上'
       const move=desktop&&!phone?'按 '+(big?'S':'W')+' '+dir+'游':dir+'拖动左摇杆'
       box(60,t+79,270,32,12,'rgba(4,31,47,.94)','#5e9a9e')
       playLabel(move+'，挑战'+(big?s.boss.name:'蟹不让'),195,t+95,14,mint,true)
     }else if(s.mode==='ready'&&s.dockPreview){
       box(50,row-46,290,32,12,'rgba(4,31,47,.94)','#5e9a9e')
       label('按 W 游进潜艇，前往沉船船坞',195,row-30,14,white,true)
     }else if(s.mode==='ready'&&s.gatePreview){
       box(16,t+78,222,30,12,'rgba(4,31,47,.94)')
       label(s.boss.big?'按 S 向下游，进入灯母战':'按 W 向上游，拾取满氧瓶入场',127,t+93,14,white,true)
     }else if(s.dock.aboard&&s.dock.arrival<1){
       box(119,t+79,152,30,12,'rgba(4,31,47,.94)')
       label('潜艇正在靠泊',195,t+94,14,mint,true)
     }else if(s.mode==='play'&&s.noticeTime>0&&s.noticeAction==='readLampNow'&&s.queenDrop){
       box(50,t+76,290,44,13,'#0a3147',gold,1.4)
       mail.lamp(76,t+99,.72,-.12)
       label(s.notice,99,t+99,16,gold,true,'left')
       label('查看申请单  ›',322,t+99,14,mint,true,'right')
       register('readLampNow',50,t+76,290,44)
     }else if(['ready','play'].includes(s.mode)&&s.noticeTime>0&&!s.dock.call){
       box(42,t+77,306,31,13,'rgba(4,31,47,.94)');label(s.notice,195,t+93,14,white,true)
     }
     c.fillStyle=gradient(row-64,108,'rgba(2,30,44,0)','rgba(3,28,44,.85)');c.fillRect(0,row-64,W,H-row+64)
   }
   if(s.mode==='play'&&s.pluginToast?.until>s.clock){
     const {id,name,until}=s.pluginToast,v=row-34
     c.save();c.globalAlpha=Math.min(1,(until-s.clock)*4)
     box(74,v-23,242,46,14,'rgba(4,32,49,.95)',gold,1.3)
     equipment(id,100,v,36)
     label((s.previewRun?'试玩拾取  ·  ':'已解锁  ·  ')+name,125,v-8,14,gold,true,'left')
     label(s.previewRun?'独立试玩，不计入账号进度':'回改装室装配，下次出发生效',125,v+10,12,white,false,'left')
     c.restore()
   }
   hits.seal(294,t+24)
   const guided=guide&&guide.step
   const launchHint=s.mode==='play'&&s.elapsed<2&&nav.d<14&&!s.boss?.active&&!s.retriedBoss&&!s.previewBoss&&!s.dockPreview
   for(let i=0;i<4;i++){
     const pos=pads&&pads['gun'+i],v=pos?pos.y-31:row
     const x=pos?pos.x-32.5:slotX+(desktop&&!phone?i:3-i)*slotW,sel=s.weapon===i,clr=s.colors[i],locked=!s.owned[i],empty=i&&!s.ammo[i],mark=guided&&guide.control==='gun'+i
     box(x,v,65,62,11,sel?'#124563':empty?'rgba(4,27,43,.90)':'#082c41',sel?gold:empty?'#476b7e':'#6fa8bb',sel?2.4:1)
     c.globalAlpha=empty?.5:1;art.gun(x+32,v+14,i);c.globalAlpha=1
     label(s.weapons[i],x+32,v+33,12,empty?'#a1bdc8':clr,true)
     if(locked){
       const a=x+14,b=v+49;c.beginPath();c.arc(a,b-1,3.2,Math.PI,0);c.strokeStyle=pale;c.lineWidth=1.4;c.stroke()
       box(a-4.6,b-1,9.2,7.3,1.5,pale);label('待拾取',x+38,v+51,11,pale,true)
     }else label(i?(empty?'用尽':s.ammo[i]):s.reload?s.reload.toFixed(1)+'s':s.ammo[i]+'/∞',x+32,v+51,empty?12:15,sel?gold:empty?pale:white,true)
     if(i>=2&&s.cd[i]&&!empty)box(x+7,v+58,51*(1-s.cd[i]/s.cadence[i]),2.5,1,clr)
     if(mark||s.pickupTime>0&&s.lastGun===i)box(x-2,v-2,69,66,13,null,mark?'#ffea69':clr,2.5+Math.sin(s.clock*9))
     register('gun'+i,x-2,v-1,69,65)
   }
   reloadButton()
   if(desktop&&!phone){
     for(let i=0;i<4;i++){
       const x=slotX+i*slotW
       label(i+1,x+9,row+11,10,s.weapon===i?gold:pale,true)
     }
     const cd=s.p.boost,disabled=cd>0||s.air<=s.dashRules.cost
     const gate=!s.p.dash&&s.nearNet()
     const y=row+68
     box(10,y,230,35,10,disabled?'#153c50':gradient(y,35,gate?'#ffe698':'#ffce65','#ff982c'),disabled?'#548493':'#ffdf84',1.5)
     for(const x of [26,34]){
       line(x,y+12,x+5,y+17,disabled?pale:navy,2.4)
       line(x+5,y+17,x,y+22,disabled?pale:navy,2.4)
     }
     const caption=cd?'冲刺冷却  '+(Math.ceil(cd*10)/10).toFixed(1)+' 秒':s.air<=s.dashRules.cost?'氧气不足':'空格 / Shift  '+(gate?'冲刺破网':'无敌冲刺')+' −'+Number(s.dashRules.cost.toFixed(1))+'%'
     label(caption,137,y+17,13,disabled?pale:navy,true)
     if(cd)box(20,y+30,210*(1-cd/s.dashRules.cooldown),3,1.5,gold)
     register('dash',10,y,230,35)
     box(247,y,133,35,10,'#062235','#427383')
     label('R  换弹',313,y+18,12,pale,true)
     register('reload',247,y,133,35)
     if(guide?.step)teach(guide,{keyboard:true,row,cam,top,clock:s.clock,player:s.p})
     else if(guide)coach(guide)
     else if(launchHint){
       box(82,row-46,226,32,14,'rgba(4,31,47,.94)','#5e9a9e')
       label(s.dock.aboard?'按 A 向左出发':'按 '+['W','W','D','A','W'][s.level]+' 出舱  ·  鼠标左键开火',195,row-29,14,mint,true)
     }
     return
   }
   const moveX=pads?pads.left.x:79,moveY=pads?pads.left.y:cy,aimX=pads?pads.right.x:311,aimY=pads?pads.right.y:cy
   stick(moveX,moveY,s.left,false);stick(aimX,aimY,s.right,true)
   const dx=pads?pads.dash.x:195,dy=pads?pads.dash.y:cy
   const d=s.p.boost,off=d>0||s.air<=s.dashRules.cost
   ring(dx,dy,31,'#092a40','#588494',2)
   ring(dx,dy,27,off?'#325165':gradient(dy-27,54,'#ffc150','#ee731d'),off?'#53899a':'#ffe396',1.8)
   if(d){arc(dx,dy,29,1-d/s.dashRules.cooldown,mint,3);label(d.toFixed(1),dx,dy,15,white,true)}
   else for(let j=-1;j<=1;j+=2){const x=dx+j*6;line(x-5,dy-9,x+3,dy,white,3.6);line(x-5,dy+9,x+3,dy,white,3.6)}
   register('dash',dx-35,dy-35,70,70)
   label('无敌冲刺 −'+Number(s.dashRules.cost.toFixed(1))+'%',dx,dy+47,12,'#ffddae',true)
   if(s.mode==='ready'||s.elapsed<9||s.lesson){
     label(s.mode==='ready'&&!s.awaitingRadio()?'拖动出发':'移动',moveX,moveY+R+11,12,white,true)
     label('轻瞄 · 推远开火',aimX,aimY+R+11,12,white,true)
   }
   if(guide&&guide.step)teach(guide,{pads,row,cy,R,slotX,slotW,cam,top,H,bottom,clock:s.clock,left:s.left,right:s.right,player:s.p})
   else if(guide)coach(guide)
   else if(launchHint){
     box(79,row-46,232,32,14,'rgba(4,31,47,.94)','#5e9a9e')
     playLabel(s.dock.aboard?'向左拖动摇杆，游出潜艇':s.sea?(['','向上','向右','向左','向上'][s.level]+'拖动左摇杆，游出舱门'):'拖动左摇杆，开始投递',195,row-29,14,mint,true)
   }
 }
 function coach(h){
   const focus=h.key==='dash'||h.key==='wait'||h.key==='barrel'||h.key==='fire',k=focus?gold:mint
   const w=clamp(c.measureText?measure(h.text,15)+53:292,192,360),left=(W-w)*.5
   box(left,row-49,w,35,15,'rgba(3,29,43,.96)',k,1.4)
   ring(left+17,row-31,6,k)
   label(h.text,204,row-31,15,white,true)
   if(h.key==='gun'){
     const p=pads&&pads['gun'+h.gun],x=p?p.x:slotX+(3-h.gun)*slotW+32,v=p?p.y-31:row
     line(x-5,v-11,x,v-6,k,2.4);line(x+5,v-11,x,v-6,k,2.4)
   }
   if(desktop&&!phone||!['move','fire','dash'].includes(h.key))return
   const dash=h.key==='dash',move=h.key==='move',p=pads&&pads[dash?'dash':move?'left':'right']
   const x=p?p.x:dash?195:move?79:311,cy0=p?p.y:cy,r=dash?31:R,q=s.clock%1.35/1.35
   if(!dash&&(move?s.left:s.right))return
   c.save()
   c.globalAlpha=.9*(1-q);ring(x,cy0,r+2+q*9,null,k,3)
   if(!dash){
     const y=cy0-5-Math.min(1,q*1.85)*(R-13)
     c.globalAlpha=.95*(1-Math.max(0,q-.65)/.35)
     line(x,cy0+4,x,y+4,'rgba(0,33,52,.77)',7);line(x,cy0+4,x,y+4,k,3.2)
     line(x-6,y+6,x,y,k,3);line(x+6,y+6,x,y,k,3)
     ring(x,y,11,'rgba(245,255,250,.29)','#fffce9',1.8)
   }
   c.restore()
 }
 function measure(str,size){c.font='bold '+size+'px sans-serif';return c.measureText(str).width}
 function catalog(y){
   if(book===0&&!enemyFile.unlocked(enemyIndex))enemyIndex=-1
   if(book===4&&!s.bossMet[bossIndex])bossIndex=-1
   board(y,2,'潜航图鉴')
   const button=(id,dy,text,main,x=38,w=314,h=45)=>plateButton(id,x,y+dy,w,h,text,main,15)
   ;['敌人','武器','道具','收集品','首领'].forEach((n,i)=>{
     const x=32+i*66
     plateButton('tab'+i,x,y+66,62,40,n,i===book,14.5)
   })
   const back=lobby.active()?'返回主界面':s.mode==='win'?'返回结算':'返回暂停菜单'
   if(book===0){
     if(enemyIndex>=0)enemyFile.detail(y+10,enemyIndex,enemyPage,button)
     else{enemyFile.list(y);button('closebook',481,back,false)}
     return
   }
   if(book===4){
     if(bossIndex>=0){
       bossFile.detail(y+10,bossIndex,bossPage)
       const exit=readingLamp?'closeLamp':s.mode==='win'?'closebook':'bossList'
       const text=readingLamp?'继续投递':s.mode==='win'?back:'首领列表'
       if(bossIndex===4&&s.queenDrop&&bossPage===2){
         button(exit,481,text,false,38,170)
         button('bossPage3',481,'读后记  ›',true,216,136)
       }else button(exit,481,text,false)
     }
     else{bossFile.list(y);button('closebook',481,back,false)}
     return
   }
   if(book===3){collection.album(albumPage,y,albumItem);button('closebook',481,back,false);return}
   const guns=s.keyboard?[
     '按住左键连射，按 R 换弹，打空自动换弹。',
     '按住左键高速连射，短按更省弹药。',
     '单击左键打一发，可贯穿多个敌人。',
     '单击左键发射，越靠近爆心伤害越高。'
   ]:[
     '推满右摇杆连射，点「换弹」或打空自动换弹。',
     '右摇杆推到底高速连射，短推更省弹药。',
     '推到底打一发，松手再滑或回中再推。',
     '右摇杆推到底发射，松手再滑打下一发。'
   ]
   const specs=['12 发一匣 · 每秒 5 发','100 发 · 每秒 12 发','10 发 · 穿透','8 发 · 震晕']
   const list=book===1?s.weapons.map((n,i)=>[n+'   /   '+specs[i],guns[i]]):
     [['氧气瓶   /   回满氧气','沿途、清场后和侧舱内都可能找到。'],['氧气气泡   /   +'+oxygen.min+'–'+oxygen.max+'%','气泡越大补氧越多，持枪敌人额外 +1%。'],['小兵气泡   /   '+oxygen.guards,'首领战中击败小兵掉落，15 秒内拾取。'],['爆炸桶   /   −'+blastCost+'% 氧气','受到攻击后引爆，对范围内的单位造成爆炸伤害。']]
   list.forEach(([name,desc],i)=>{
     const h=book===1?78:89,a=y+118+i*h
     box(38,a,314,h-8,13,'#0c3449','#25566a')
     const v=a+(h-8)/2
     ring(68,v,23,'#08283b','#2e6374',1.1)
     if(book===1)art.gun(68,v,i)
     else if(i===3)powderArt.barrel({x:68,y:v},s.clock)
     else if(i===0)art.bottle(68,v,s.clock)
     else{
       const k=i===2?1.33:1
       c.save();c.translate(68,v);c.scale(k,k);art.bubble(0,0,s.clock);c.restore()
     }
     label(name,99,v-12,14.5,book===1?s.colors[i]:mint,true,'left')
     label(desc,99,v+13,Math.min(13,242*13/measure(desc,13)),white,false,'left')
   })
   if(book===1)label('铆钉枪是初始装备，其余沿途拾取。连续第三击暴击。',195,y+449,12,gold,true)
   button('closebook',481,back,false)
 }
 function overlay(){
   const win=s.mode==='win',paused=s.mode==='pause',last=s.level===s.routes.length-1
   const hanging=(win||s.mode==='lost')&&!s.adBusy&&!survey
   const t=hanging?Math.max(0,s.clock-s.screenStart-(s.resultDelay||0)):1
   // 链条拉紧后略微回弹。实际绘制坐标同时用于按钮命中，快速下落时不接收点击。
   const u=clamp(t/.35,0,1),v=clamp((t-.35)/.25,0,1)
   buttons=[]
   const y=cardY-(cardY+418)*(1-u*u*(3-2*u))+11*u*u*Math.cos(v*2.5*Math.PI)*(1-v)**2
   c.fillStyle='rgba(2,18,32,'+(.70*Math.min(1,t/.32))+')';c.fillRect(0,0,W,H)
   if(s.mode==='weapon'){pilot.modal(y);return}
   if(s.mode==='fan'){fanLesson(y);return}
   if(paused&&!survey&&y-top>90)brand.title((top+y)/2,Math.min(280,(y-top-12)*2.55))
   if(hanging)box(26,y+6,338,406,25,'rgba(1,12,24,.45)')
   box(26,y,338,406,25,'#082e44','#6599a8',1.4)
   if(hanging){suspension(89,y);suspension(301,y)}
   const button=(id,dy,text,main,x=53,w=284,h=49)=>{
     box(x,y+dy,w,h,13,main?mint:'#123e54',main?null:'#488298')
     label(text,x+w/2,y+dy+h/2+1,main?17:15,main?navy:white,true)
     if(t>=.43)register(id,x,y+dy,w,h)
   }
   if(survey){
     label(s.route.name,49,y+32,20,white,true,'left')
     label('已探索 '+s.exploration.percent()+'%',341,y+32,15,mint,true,'right')
     box(43,y+58,304,234,15,'#042033','#306073')
     pilot.chart(45,y+60,300,230)
     line(88,y+313,106,y+313,pilot.chartInk,4)
     label('已探索水道',116,y+313,13,pilot.chartInk,true,'left')
     ring(232,y+313,7,null,gold,1.2);ring(232,y+313,4,gold)
     label('你的位置',247,y+313,13,gold,true,'left')
     button('closeSurvey',338,survey==='surveyNow'?'继续投递':paused?'返回暂停菜单':'返回结算',true)
     return
   }
   if(s.rescue.phase){
     const demo=s.rescue.phase==='card'
     label(demo?'群聊卡片 · 试玩模拟':'群卡片复活',195,y+55,20,mint,true)
     if(s.rescue.busy()){
       label(s.rescue.phase==='claim'?'正在核对本次卡片…':'正在准备分享…',195,y+190,16,white,true)
     }else if(demo){
       label('点开下方卡片，模拟从群聊返回',195,y+103,14,pale)
       box(54,y+131,282,143,17,'#124960','#5fceb9',1.6)
       art.portrait(105,y+192,32,'diver')
       label(gameName,222,y+177,21,gold,true)
       label('一起潜入青屿港',222,y+208,14,white,true)
       label('点击卡片回到游戏  ›',195,y+248,13,mint,true)
       register('rescueCard',54,y+131,282,143)
       label('本机演练，不会发送消息',195,y+300,13,pale)
     }else{
       label('分享完成后，请从群聊中',195,y+159,16,pale,true)
       label('点开刚才的卡片返回本局',195,y+196,17,white,true)
       label('直接切回游戏不会消耗机会',195,y+247,13,mint)
     }
     if(!s.rescue.busy())button('rescueCancel',326,'返回复活选项',false)
     return
   }
   if(s.adBusy){
     label(s.demoDone?'激励视频 · 试玩模拟':'正在播放激励视频',195,y+88,21,mint,true)
     label('完整观看后满氧复活，保留当前弹药',195,y+145,15,white)
     if(s.demoDone){
       label(s.demoTime>0?Math.ceil(s.demoTime):'可领取',195,y+212,30,gold,true)
       button('endad',292,s.demoTime>0?'放弃复活':'原地复活',s.demoTime<=0)
     }
     return
   }
   if((paused||win)&&s.exploration){
     label(s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,48,y+30,14,mint,true,'left')
     button('survey',10,'地图  '+s.exploration.percent()+'%  ›',false,225,119,39)
   }else label('第一章 · 青屿港邮路    /    '+s.route.chapter.id+'-'+s.route.number+'  '+s.route.name,195,y+31,13,mint,true)
   label(paused?(s.challenge?'标准挑战暂停':'航程暂停'):win?(s.challenge?'标准挑战完成':last?'第一章 · 已送达':'抵达'+s.goal.name):'氧气耗尽',195,y+(win?64:paused?68:76),win?26:29,win?gold:white,true)
   if(paused){
     const challenge=s.cleanRun()?'本次无伤':'本次无伤已中断'
     const target=s.route.parAtBoss?'塔前':'送达'
     const time=s.approachTime??s.elapsed
     const timing=s.previewBoss||s.dockPreview?'单独试玩':target+' '+time.toFixed(1)+' / '+s.route.par+' 秒'
     label(timing+'   ·   '+challenge,195,y+94,12,s.cleanRun()?mint:pale,true)
     const q=s.routes.map((_,i)=>s.progress(i,false))
     button('cabinet',109,'藏品柜  '+q.reduce((n,r)=>n+r.found,0)+'/'+q.reduce((n,r)=>n+r.total,0),false,53,137,45)
     button('settings',109,'个人设置',false,200,137,45)
     button('resume',165,'继续投递',true,53,284,46)
     button('reset',221,'重试',false,53,83,48)
     button('map',221,'关卡',false,144,83,48)
     button('library',221,'图鉴',false,235,102,48)
     const group=env.lobby?['music','sound','coach','harborHome']:['music','sound','coach']
     group.forEach((k,i)=>{
       const w=288/group.length,x=51+w*i
       if(k==='harborHome'){button(k,306,'主界面',false,x+2,w-4,70);return}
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
       if(s.boss?.letterUnlocked&&canRead(s))mail.reward(y,cardY-top,t)
       if(s.boss?.lampUnlocked&&s.queenDrop)mail.reward(y,cardY-top,t,true)
       label(s.replay&&env.lobby?'重练教学不计成绩，选择普通航程可正式送达。':s.route.ending,195,y+100,s.replay?12.5:13.5,white,true)
       collection.result(y)
     }else{
       label(s.boss&&s.boss.active?s.boss.name+'还剩 '+Math.ceil(100*s.boss.hp/s.boss.max)+'% 生命':'距'+s.goal.name+'还有 '+Math.max(1,Math.ceil(s.nav().remain/10))+' 米',195,y+115,14,white,true)
       label('用时 '+s.elapsed.toFixed(1)+' 秒    ·    击退 '+s.kills+' 只    ·    补氧 '+Math.round(s.bonus)+'%',195,y+148,14,pale)
       if(s.challenge){
         label('标准挑战需从起点完成全程',195,y+194,16,gold,true)
         label('本次未计入挑战成绩',195,y+221,13,pale)
         button('reset',250,'重新挑战',true)
           button('map',313,'选择关卡',false,53,env.lobby?136:284)
           if(env.lobby)button('harborHome',313,'主界面',false,201,136)
         return
       }
       const left=2-s.revives,video=s.rewardType!=='none',group=s.rescue.eligible()
       if(s.canRetryBoss()){
         button('retryBoss',169,'从首领门口重试',true)
         label('免费重试，保留沿途藏品，首领恢复满血',195,y+234,12.5,pale)
         button('stage'+s.level,251,'从头探索',false,53,182,44)
         button('map',251,'关卡',false,245,92,44)
         if(left&&(group||video)){
           label(s.adStatus||'原地复活保留首领血量  ·  剩余 '+left+' 次',195,y+317,12.5,s.adStatus?gold:mint,true)
           if(group)button('rescue',334,s.rescue.demo?'群卡复活 · 模拟':'分享群卡复活',false,53,video?137:284,46)
           if(video)button('ad',334,s.rewardType==='demo'?'视频复活 · 模拟':'看视频复活',false,group?200:53,group?137:284,46)
         }else label(left?'当前暂无可用的复活方式':'本关原地复活次数已用完',195,y+347,14,pale)
         return
       }
       if(group)button('rescue',182,s.rescue.demo?'群卡片复活 · 试玩模拟':'分享到群，点卡片复活',!video,53,284,43)
       else label(left?'本关可复活 '+left+' / 2 次':'本关复活次数已用完',195,y+201,15,mint,true)
       if(left&&video)button('ad',236,s.rewardType==='demo'?'模拟激励视频 · 原地复活':'看视频原地复活',true)
       else if(left&&!group)label('当前暂无可用的复活方式',195,y+252,14,pale)
       if(group)label('剩余 '+left+' 次',300,y+77,12,mint,true)
       button('reset',301,s.previewBoss?'重新挑战':'从补给站重试',false,53,182)
       button('map',301,'关卡',false,245,92)
       label(s.adStatus||(s.previewBoss?'试玩不会改变正式存档':'免费重新出发，只携带铆钉枪'),195,y+376,12,s.adStatus?gold:pale)
       return
     }
     // 首行保留续关、重练或查看航线。次行统一排列可选操作。
     const actions=[]
     if(s.challenge||s.replay&&env.lobby){
       button('reset',272,s.challenge?'再次挑战':'再练一次',true)
       actions.push(['map','选择关卡'])
     }else if(!last){
       button('next',272,(s.level===2?'驶向':s.level===3?'乘升降舱前往':'继续前往')+s.routes[s.level+1].name,true)
       actions.push(['reset','再跑一次'],['map','选择关卡'])
     }else{
       button('map',272,'查看本章航线',true)
       if(s.route.finale)actions.push(['replayFinale','重温回港'])
       actions.push(['reset','再跑一次'])
     }
     if(env.lobby||env.exitReview)actions.push(['harborHome','主界面'])
     const gap=actions.length===3?10:12,w=(284-(actions.length-1)*gap)/actions.length
     actions.forEach(([id,text],i)=>button(id,334,text,false,53+i*(w+gap),w))
   }
 }
 function draw(){
   if(!margin)return drawGame()
   // 频繁缩放窗口也不能让关卡背景越过可点击的游戏区域。
   c.save()
   c.setTransform(1,0,0,1,0,0)
   c.fillStyle='#041c2a'
   c.fillRect(0,0,canvas.width,canvas.height)
   c.beginPath();c.rect(margin,0,W*ratio,canvas.height);c.clip()
   drawGame()
   c.restore()
 }
 // 关卡预览也使用同一副吊链，保留独立试玩原有的收集进度和邮戳。
 function previewRoutes(y){
   board(y,4,s.route.chapter.name,'第一章')
   s.routes.forEach((r,i)=>{
     const t=y+78+78*i,open=i<=s.unlocked
     box(32,t,326,68,14,open?'#10465b':'#092438',open?'#5d9da8':'#204559')
     label(r.chapter.id+'-'+r.number,60,t+34,15,open?mint:'#7492a3',true)
     label(r.name,91,t+22,15,open?white:pale,true,'left')
     const target=r.parAtBoss?r.par+' 秒内抵达塔前':'目标 '+r.par+' 秒内送达'
     const best=s.bests[i]&&(r.parAtBoss?'全程最佳 ':'最佳 ')+s.bests[i].toFixed(1)+' 秒'
     label(!open?'通关 '+s.routes[i-1].chapter.id+'-'+s.routes[i-1].number+' 后解锁':best||target,91,t+46,12,pale,false,'left')
     if(open){
       const q=s.progress(i,false)
       for(let j=0;j<3;j++)ring(204+j*14,t+22,4.5,s.stamps[i]&(1<<j)?gold:'#19354b','#6c8899',1)
       label(q.score+'%',291,t+22,16,q.score===100?gold:mint,true)
       label('收集 '+q.found+'/'+q.total,291,t+46,12,pale,true)
       register('stage'+i,32,t,326,68)
       line(335,t+28,341,t+34,mint,2);line(335,t+40,341,t+34,mint,2)
     }
   })
   plateButton('back',32,y+481,326,45,'返回')
 }
 // 只在进出整块面板时移动。链环、吊耳、内容和命中区共用 boardY。
 let boardKey='',boardY=0,boardShade=0,droppedAt=0,lifting=null
 const offscreen=-556
 function lift(done,depart=false){
   if(!boardKey){done();return}
   if(lifting)return
   clear();buttons=[]
   lifting={at:s.clock,y:boardY,shade:boardShade,done,depart}
 }
 function placeBoard(){
   const key=cabinetOpen?'cabinet':book>=0?'library':menu?'previewRoutes':lobby.boardPage()
   if(key!==boardKey){
     boardKey=key;droppedAt=s.clock;lifting=null;pending={}
   }
   if(!key)return
   if(lifting){
     const u=clamp((s.clock-lifting.at)/.30,0,1)
     if(u>=1){
       const {done}=lifting
       lifting=null;boardKey='';done()
       return
     }
     // 先绷紧，再把整块吊牌提离画面。进入关卡前不重新露出首页。
     const pull=Math.max(0,(u-.1)/.9)
     boardY=lifting.y+4*Math.sin(u*Math.PI)+(offscreen-lifting.y)*pull*pull*(2.4-1.4*pull)
     boardShade=lifting.shade*(lifting.depart?1:1-u*u*(3-2*u))
     return
   }
   const rest=top+(H-top-bottom-544)/2,t=s.clock-droppedAt
   const u=clamp(t/.32,0,1),bounce=clamp((t-.32)/.18,0,1)
   const slack=clamp(H-bottom-rest-551,0,16)
   boardY=offscreen+(rest-offscreen)*u*u*(2.25-1.25*u)+slack*u*u*Math.cos(bounce*2*Math.PI)*(1-bounce)**2
   boardShade=clamp(t/.25,0,1)
 }
 function drawField(){
   c.fillStyle=navy;c.fillRect(0,0,W,H);arena()
 }
 function drawBoard(){
   if(lobby.active()&&!lobby.fromGame())lobby.backdrop(H,top,bottom,boardShade)
   else{
     drawField();hud()
     if(boardShade<1&&!readingLamp){
       c.save();c.globalAlpha=1-boardShade;overlay();c.restore()
     }
     c.fillStyle='rgba(2,18,32,'+.75*boardShade+')';c.fillRect(0,0,W,H)
   }
   // 底层首页或暂停菜单在过渡期间可见，但不能误触。
   buttons=[]
   if(cabinetOpen)cabinet.draw(boardY)
   else if(book>=0)catalog(boardY)
   else if(menu)previewRoutes(boardY)
   else lobby.drawBoard(boardY)
   if(lifting||s.clock-droppedAt<.36)buttons=[]
 }
 let activeCall
 function drawGame(){
   // 战斗中按住的鼠标和方向键不能在电台收线后继续触发。
   if(activeCall!==s.dock.call){activeCall=s.dock.call;clear()}
   placeBoard()
   const custom=desktop&&!phone?null:controls.layout()
   pads=custom&&custom.points
   row=desktop&&!phone?H-bottom-111:custom?custom.row:cy-R-74
   playBottom=row-10
   c.setTransform(ratio,0,0,ratio,margin,0);c.lineCap='round';c.lineJoin='round';c.globalAlpha=1;buttons=[]
   if(starting){
     c.fillStyle=gradient(0,H,'#092f40','#041928');c.fillRect(0,0,W,H)
     brand.title(H/2-45,220)
     label(s.rescue.busy()?'正在核对群卡片…':'正在读取个人档案…',195,H/2+45,15,mint,true)
     return
   }
   if(controls.active()){controls.draw();return}
   if(previewFinale){
     brand.loadFinale()
     if(previewWait){
       c.fillStyle='#000';c.fillRect(0,0,W,H)
       const cy=top+(H-top-bottom)*.47
       box(85,cy-26,220,52,26,'#0c3546','#75e9da',1.5)
       c.fillStyle=mint;c.beginPath();c.moveTo(120,cy-9);c.lineTo(134,cy);c.lineTo(120,cy+9);c.fill()
       label('点击播放回港片段',211,cy,17,white,true)
       register('playFinale',0,0,W,H)
     }else brand.finale(H,top,bottom,previewTime,true)
     return
   }
   if(!settings.active()&&!share.active()){
     if(boardKey){drawBoard();return}
     if(lobby.active()){lobby.draw(H,top,bottom);return}
   }
   if(panel()){
     c.fillStyle=gradient(0,H,'#092f40','#041928');c.fillRect(0,0,W,H)
     const y=top+(H-top-bottom-490)/2
     if(share.active())share.draw(y)
     else settings.draw(y)
     return
   }
   if(s.mode==='intro'){brand.intro(H,top,bottom);return}
   if(s.route.finale)brand.loadFinale()
   drawField()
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
   if(s.awaitingRadio()){
     buttons=s.mode==='win'?[]:buttons.filter(b=>b.id==='pause')
     c.fillStyle='rgba(1,19,31,.38)';c.fillRect(0,row-8,W,H-row+8)
     if(s.dock.arrival===1)radio()
     return
   }
   enemyFile.firstSight(top)
   if(s.mode==='win'&&s.clock-s.screenStart<s.resultDelay){
     buttons=[]
     const t=s.clock-s.screenStart-s.dock.finaleAt
     if(t>=0){brand.finale(H,top,bottom,t);return}
     box(57,row-59,276,44,15,navy,mint,1.5)
     const msg=s.route.finale?'正在装入灯芯…':s.level===2?(s.dock.depart>0?'潜艇启航   ·   已存档':s.dock.close>0?'密封舱门   ·   满氧 100%':'正在登艇'):'已入舱   ·   满氧 100%   ·   已存档'
     label(msg,195,row-36,15,mint,true)
   }else if(!['ready','play'].includes(s.mode))overlay()
 }
 // 键鼠瞄准使用实际屏幕上的潜水员位置，兼容水道跟随镜头与首领战的缩放。
 function aimAtMouse(){
   if(!mouse||s.right||space||s.awaitingRadio()||!['ready','play'].includes(s.mode))return
   const x=mouse.x-playerX,y=mouse.y-playerY
   if(Math.hypot(x,y)>2)s.aim(x,y,mouse.held?41:14)
 }
 function point(op,id,X,Y,button){
   if(starting||controls.active()||panel())return false
   if(frozen)return
   if(s.awaitingRadio())return button===2
   const x=X/scale,y=Y/scale,playing=s.mode==='play'||s.mode==='ready'
   if(op==='up'){
     if(mouse&&mouse.id===id&&mouse.held&&button!==2){mouse.held=false;s.off()}
     return false
   }
   if(op==='leave'){if(mouse&&!mouse.held){mouse=null;if(!space&&!s.right)s.off()}return true}
   if(!playing||s.left||s.right||pending[id])return false
   if(op==='down'&&button===2){
     dashToward(x,y);return true
   }
   if(!(mouse&&mouse.held)&&(y>=row||buttons.some(b=>inside(b,x,y)))){
     if(mouse){mouse=null;if(!space)s.off()}
     return false
   }
   if(op==='down'&&button!==0)return false
   mouse={x,y,id,held:op==='down'||!!(mouse&&mouse.held)}
   aimAtMouse()
   return true
 }
 function inspect(){
   const nav=s.nav(),b=s.boss
   return {level:s.level,name:s.route.name,mode:lobby.page()||s.mode,challenge:s.challenge,x:s.p.x,y:s.p.y,angle:s.p.angle,air:s.air,ammo:s.ammo.slice(),
     weapon:s.weapon,fired:s.fired,elapsed:s.elapsed,clock:s.clock,frozen,boss:!!(b&&b.active),
     dash:s.p.dash,shield:s.p.shield,boost:s.p.boost,nets:s.nets,preview:s.previewBoss,gatePreview:s.gatePreview,dockPreview:s.dockPreview,phase:b&&b.phase,d:nav.d,remaining:nav.remain,phone,lesson:s.lesson}
 }
 function retry(){
   if(!env.lobby)return jump(s.level,s.previewBoss,s.gatePreview,s.dockPreview)
   if(!s.account.user||starting||panel()||controls.active()||s.adBusy||s.rescue.phase||s.rescue.busy())return
   frozen=false;survey='';menu=false;book=-1;readingLamp=false;last=acc=0
   act('reset');draw()
 }
 function jump(n,trial=false,gatePreview=false,dockPreview=false){
   if(env.lobby){
     // 电脑版审关必须切换到独立试玩分区，不能在登录存档中跳关。
     env.review?.(n,trial,gatePreview,dockPreview);return
   }
   if(starting||s.adBusy||s.account.busy||s.rescue.busy()||n<0||n>=s.routes.length)return
   controls.cancel();share.close();settings.close();cabinetOpen=previewFinale=false
   clear();frozen=false;survey='';menu=false;book=-1;readingLamp=false;last=acc=0
   env.bossPreview=trial?n+1:0;env.gatePreview=gatePreview
   env.dockPreview=dockPreview
   s.reset(n);draw()
 }
 function freeze(value){
   if(s.adBusy)return
   frozen=value;last=acc=0
   if(!value)clear()
   if(frozen)env.music?.(false)
   else s.refreshMusic()
 }
 function step(){
   if(!frozen)freeze(true)
   if(!frozen)return
   if(!lobby.active())s.tick(1/60);draw()
 }
 let last=0,acc=0
 function frame(now){
   if(frozen)return
   if(last&&now-last>1600&&s.mode==='play')pause()
   acc+=last?clamp((now-last)/1000,0,.15):0;last=now
   const dt=1/60
   while(acc>=dt){
     if(starting||lobby.active())s.clock+=dt
     else if(previewFinale){
       // 独立预览只走回港时间线，避免与关卡开场通话同时出声。
       if(env.previewAudioReady?.())previewWait=false
       if(!previewWait){
         const prev=previewTime
         previewTime=(prev+dt)%s.route.finale.duration
         s.pierSound(previewTime<prev?0:prev,previewTime)
       }
     }else{
       if(desktop)aimAtMouse()
       s.tick(dt)
       if(s.sound&&env.sound&&s.mode==='play'&&s.boss?.active)battle.speak(s,dt,env.sound)
     }
     acc-=dt
   }
   draw()
 }
 async function enter(options={},cold=false){
   if(env.lobby&&!s.account.user){if(options.query?.rescue||options.query?.relic)launchOptions=options;return}
   const query=options.query||{}
   if(query.rescue){
     if(await s.rescue.enter(options,cold)){lobby.open('');clear();last=acc=0}
     return
   }
   if(query.relic&&!s.adBusy&&!controls.active()&&!s.rescue.phase&&share.show(query.relic)){
     if(s.mode==='play')pause()
     clear()
   }
 }
 async function start(options){
   starting=!!(s.account.enabled&&s.account.get('auto'))
   try{
     if(env.lobby){
       launchOptions=options
       if(!await lobby.start())return
       launchOptions=null
     }else if(!env.previewRun)await s.account.start()
     await enter(options,true)
   }
   finally{starting=false;last=acc=0}
 }
 if(desktop&&env.wx)return {point,resize,frame,down,motion,up,key,pause,clear,start,enter}
 if(desktop)return {point,inspect,jump,retry,freeze,step,setPhone:v=>{phone=v;s.keyboard=!v},resize,frame,down,motion,up,key,pause,clear,start,enter}
 return {resize,frame,down,motion,up,key,pause,clear,start,enter}
}
module.exports=createPort
