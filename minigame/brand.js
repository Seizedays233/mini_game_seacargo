'use strict'
const name='一口气送到'
const files={cover:'art/harbor.jpg',title:'art/title.png',avatar:'art/diver.jpg'}

// 美术异步就绪，加载过程中仍可勾选教学或直接出发。
function createBrand(c,s,art,ui,env){
 const {box,ring,line,label,register,gradient}=ui
 const images={}
 if(env.image)for(const key of Object.keys(files)){
   if(key==='cover'&&s.mode!=='intro')continue
   env.image(files[key],img=>{images[key]=img})
 }
 function title(y,w){
   if(images.title)c.drawImage(images.title,195-w/2,y-w/6,w,w/3)
   else {
     const size=w/5.6
     c.font='bold '+size+'px sans-serif';c.textBaseline='middle';c.textAlign='center'
     c.lineWidth=size*.16;c.strokeStyle='#002144';c.strokeText(name,195,y)
     label(name,195,y,size,'#fff8bf',true)
   }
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
 return {intro,portrait,title}
}
module.exports={name,files,createBrand}
