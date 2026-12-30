'use strict'
const voice=require('./voice')
const name='深海投递员',shortName='深海投递'
const files={cover:'art/harbor.jpg',title:'art/title.png',avatar:'art/diver.jpg',ui:'art/postal-ui.png',homecoming:'art/homecoming.jpg',commission:'art/commission.jpg',receiver:'art/receiver.jpg',tea:'art/film/tea.jpg'}

// 美术异步就绪，加载过程中仍可勾选教学或直接出发。
function createBrand(c,s,art,ui,env){
 const {box,ring,line,label,register,gradient}=ui
 const images={}
 if(env.image)for(const key of Object.keys(files)){
   if(key==='tea'||key==='commission'||key==='receiver'||key==='homecoming'||key==='cover'&&s.mode!=='intro'&&!env.lobby&&!env.exitReview)continue
   env.image(files[key],img=>{images[key]=img})
 }
 // 在驶向三号塔时预读，前四关不占用结尾插画的解码内存。
 let requested=false
 function loadFinale(){
   if(requested||!env.image)return
   requested=true
   env.image(files.homecoming,img=>{images.homecoming=img})
 }
 let loadingStory=false
 function storyArt(){
   if(!loadingStory&&env.image){
     loadingStory=true
     for(const k of ['commission','receiver'])env.image(files[k],img=>{images[k]=img})
   }
   return images
 }
 const period=.64
 function signal(x,y,r,t,count){
   // 以方形插画的原始 1024 像素坐标定位，每次亮起后完整熄回到底色。
   if(t<0||t>=period*count)return
   const phase=(t%period)/.47
   if(phase>1)return
   c.save();c.globalAlpha*=Math.sin(phase*Math.PI)**1.4
   const glow=c.createRadialGradient(x,y,0,x,y,r*6)
   glow.addColorStop(0,'#ffffff');glow.addColorStop(.2,'#ceffff')
   glow.addColorStop(.42,'rgba(50,221,255,.83)');glow.addColorStop(1,'rgba(0,160,255,0)')
   ring(x,y,r*6,glow)
   ring(x,y,r*1.18,'#fff')
   // 四角星的尖端随灯光收拢。
   c.beginPath()
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4,d=r*(i%2 ? .65 : 3.8)
     c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
   }
   c.closePath();c.fillStyle='#efffff';c.fill()
   c.restore()
 }
 // 海面上沿用对讲头像，字幕直接排在夜空里，给船和珍珠留出完整画面。
 function pierVoice(lines,span,t,y){
   const index=Math.floor(t/span),age=t-index*span
   const [speaker,text]=lines[index],phrase=voice.pier(lines[index]),dispatch=phrase.actor==='Bo'
   const accent=dispatch?'#82ffe1':'#ffcc6c'
   const x=195-(text.length*18+56)/2
   c.save()
   c.globalAlpha*=Math.min(1,age/.22,(span-age)/.24)
   if(dispatch)art.portrait(x+21,y,20,'dispatch')
   else portrait(x+21,y,20)
   label(speaker,x+55,y-14,13,accent,true,'left')
   for(let j=0;j<5;j++){
     const d=phrase.speaking(age)?2+Math.abs(Math.sin(age*24+j*.9))*4:2
     line(x+92+j*5,y-14-d,x+92+j*5,y-14+d,accent,1.8)
   }
   label(text.slice(0,phrase.count(age)),x+55,y+10,18,'#f2fbff',true,'left')
   c.restore()
 }
 function harbor(H,x,y,side,t,shipAge,pearlAge){
   c.fillStyle=gradient(0,H,'#052475','#03142e');c.fillRect(0,0,390,H)
   if(images.homecoming){
     c.save()
     c.translate(x,y);c.scale(side/1024,side/1024)
     c.drawImage(images.homecoming,0,0,1024,1024)
     signal(384,323,11,shipAge,2)
     signal(586,509,16.5,pearlAge,3)
     c.restore()
     c.fillStyle=gradient(y-1,side*.13,'#052475','rgba(5,36,117,0)');c.fillRect(x,y-1,side,side*.13)
     c.fillStyle=gradient(y+side*.91,side*.09,'rgba(3,20,46,0)','#03142e');c.fillRect(x,y+side*.91,side,side*.09+1)
     c.fillStyle=gradient(0,y,'#011038','#052475');c.fillRect(0,0,390,y)
     // 延展插画上方的夜空，星光亮度远低于两处暗号。
     for(let i=0;i<30;i++){
       const u=7+(i*107)%376,v=(y+side*.074)*((i*i*11+47*i+9)%97)/97
       ring(u,v,i%7?.54:1.05,'rgba(195,224,255,'+(.46+.23*Math.sin(t*1.25+i*5))+')')
     }
     c.fillStyle='#03142e';c.fillRect(0,y+side,390,H-y-side)
   }else title(y+side/2,230)
 }
 function finale(H,top,bottom,t,preview=false){
   const {caption,duration,pier,pierSpan,signalAt}=s.route.finale
   const use=H-top-bottom,side=Math.min(390,use-176),x=(390-side)/2
   const y=top+(use-side-54)/2
   const shipAge=t-signalAt-.2,pearlAge=shipAge-2.05
   c.save()
   // 黑场只听电台，最后一句打到「听船笛」时才看见港口。
   const lastLine=(pier.length-1)*pierSpan
   const finalTurn=pier[pier.length-1]
   const cue=voice.pier(finalTurn).letters[finalTurn[1].indexOf('听船笛')]??.45
   const reveal=Math.min(1,Math.max(0,(t-lastLine-cue)/.92))
   c.globalAlpha=preview?1:Math.min(1,Math.max(0,(duration-t)/.55))
   if(reveal>0)harbor(H,x,y,side,t,shipAge,pearlAge)
   if(reveal<1){
     c.save()
     c.globalAlpha*=1-reveal*reveal*(3-2*reveal)
     c.fillStyle='#000';c.fillRect(0,0,390,H)
     c.restore()
   }
   if(t<signalAt-1e-8){
     const voiceY=t<lastLine?top+use*.47:top+(y-top+side*.055)*.57
     pierVoice(pier,pierSpan,t,voiceY)
   }
   const foot=H-bottom-y-side,baseline=y+side+Math.min(54,foot*.26)
   const fade=Math.min(1,Math.max(0,(pearlAge-2*period-.4)/.62))
   c.save();c.globalAlpha*=fade
   label(caption,195,baseline+5*(1-fade),18,'#ffedbe',true)
   c.restore()
   const next=baseline+Math.min(88,foot*.45)
   if(preview||t>.42){
     label(preview?'结束预览  ›':'查看结算  ›',195,next,14,'#a6ccdc')
     if(!preview&&t<signalAt-1e-8){
       register('skipFinale',122,next-25,146,50)
       register('nextPier',0,0,390,H)
     }else register('skipFinale',0,0,390,H)
   }
   c.restore()
 }
 function title(y,w){
   if(images.title){
     c.drawImage(images.title,195-w/2,y-w/6,w,w/3)
     return
   }
   // 仅在原画还未解码或读取失败时提供文字回退。
   const size=w/(name.length+.7)
   c.save()
   c.font='bold '+size+'px sans-serif';c.textBaseline='middle';c.textAlign='center'
   c.lineJoin='round';c.lineWidth=size*.14;c.strokeStyle='#002144'
   c.strokeText(name,195,y)
   c.fillStyle=gradient(y-size*.45,size*.94,'#fffde7','#ffcb52')
   c.fillText(name,195,y)
   c.restore()
 }
 function portrait(x,y,r){
   if(!images.avatar){art.portrait(x,y,r,'diver');return}
   ring(x,y,r+1,'#ffc455')
   c.save();c.beginPath();c.arc(x,y,r-1,0,Math.PI*2);c.clip()
   c.drawImage(images.avatar,x-r,y-r,2*r,2*r);c.restore()
 }
 function intro(H,top,bottom){
   const use=H-top-bottom,t=s.clock,navy='#032140'
   const small=use<620
   const skip=H-bottom-Math.min(62,Math.max(30,(use-440)*.15))
   const go=skip-(small?59:69),check=go-(small?59:66)
   c.fillStyle='#021c3b';c.fillRect(0,0,390,H)
   const h=Math.max(390*1471/828,Math.min(810,use*1.02))
   const w=h*828/1471,x=(390-w)/2
   const y=top+use*.401-h*.41
   const markY=top+Math.max(52,(y+h*.245-top)*.54)
   if(images.cover){
     // 只延展水面留白，潜水员保持原画比例。下方按钮避开手机安全区。
     const img=images.cover,split=225,seam=y+h*split/1471
     if(y>0){
       c.drawImage(img,0,0,828,split,x,0,w,seam+.5)
       c.drawImage(img,0,split,828,1471-split,x,seam,w,h+y-seam)
     }else c.drawImage(img,x,y,w,h)
   }else{
     c.fillStyle=gradient(0,H,'#0898c3','#03203e');c.fillRect(0,0,390,H)
     portrait(195,top+use*.4,Math.min(72,use*.116))
   }
   const fade=check-(small?93:127)
   const shade=gradient(fade,check+80-fade,'rgba(0,20,52,0)','#00112e')
   shade.addColorStop(.56,'rgba(1,22,53,.65)');c.fillStyle=shade;c.fillRect(0,fade,390,H-fade)
   // 浮泡集中在两侧，不压住头盔和正文。
   for(let i=0;i<12;i++){
     const q=(t*(.043+.006*(i%4))+i*.374)%1
     const bx=(i%2?360:24)+13*Math.cos(i*5+t*.86),by=check-q*(check+16),r=2+i%5
     c.globalAlpha=Math.sin(q*Math.PI)*.62
     ring(bx,by,r,'rgba(62,201,255,.16)','#acffff',1)
     ring(bx-r*.35,by-r*.44,r*.24,'#fff')
   }
   c.globalAlpha=1
   title(markY+Math.sin(t*1.56)*2,Math.min(346,Math.max(266,(markY-top)*4.85)))
   const on=s.guideCheck
   box(121,check-11,22,22,6,on?'#65f6e6':'#0b2943','#c9ffff',1.6)
   if(on){line(126,check,131,check+5,navy,3);line(131,check+5,139,check-5,navy,3)}
   label('开启新手教学',155,check+1,19,'#f7ffff',true,'left')
   register('check',68,check-24,254,47)
   box(54,go-29,282,66,33,'#001830')
   box(57,go-26,276,60,30,'#d6600d','#fff0a3',2)
   box(58,go-26,274,54,27,gradient(go-26,54,'#fff389','#ffab24'),'#fff4c2',1.5)
   label(on?'开始教学':'直接出发',195,go+1,23,navy,true)
   for(const i of [0,1]){
     const a=279+i*8
     line(a,go-6,a+5,go,'#a45611',3);line(a+5,go,a,go+6,'#a45611',3)
   }
   register('beginGame',54,go-29,282,66)
   if(on){
     label('跳过教学',195,skip,16,'#d7f8ff',true)
     register('skipIntro',75,skip-21,240,44)
   }else label('可在暂停菜单里重练教学',195,skip,14,'#badeec')
 }
 return {intro,portrait,title,loadFinale,finale,storyArt,cover:()=>images.cover,sheet:()=>images.ui}
}
module.exports={name,shortName,files,createBrand}
