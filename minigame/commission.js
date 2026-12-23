'use strict'
// 这里的时间只在开场播放时推进，离开镜头不会留下定时器。
const {intro}=require('./photo-story')
const voice=require('./voice')
const {camera}=require('./photo-art')
const memory=require('./dive-memory')
const ink='#061831',white='#fff7dd',mint='#6cffe1',gold='#ffcf55'
const tau=2*Math.PI,clip=x=>Math.max(0,Math.min(1,x))
const ease=(a,b,t)=>{const f=clip((t-a)/(b-a));return f*f*(3-2*f)}
function paint(c,color,edge,w){
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function dot(c,x,y,r,color,edge,w=1){
 c.beginPath();c.arc(x,y,r,0,tau);paint(c,color,edge,w)
}
function path(c,points,col,edge,w=2){
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 if(col)c.closePath()
 paint(c,col,edge,w)
}
function light(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,223,154,0)')
 dot(c,x,y,r,g)
}
function fade(c,x,y,w,h,colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
 c.fillStyle=g;c.fillRect(x,y,w,h)
}
function glint(c,x,y,r){
 if(r<.5)return
 path(c,[x,y-r,x+r*.17,y-r*.15,x+r*.75,y,x+r*.16,y+r*.14,x,y+r,x-r*.15,y+r*.16,x-r*.86,y,x-r*.16,y-r*.16],white)
}
function radio(c,i,t,label){
 // 相机上的 24→23 属于几天前的回忆。邮局接收器首次入镜已是 17，
 // 阿波接话时才响一次快门。之后换台词只延续读数。
 const trigger=i===7,blink=trigger?1-ease(.02,.62,t):0
 const color=i>=7?gold:mint
 light(c,108,612,72+22*Math.sin(6*t),'#ff8351ac')
 if(blink>0){light(c,749,1220,168*blink,'#ff6639');light(c,108,612,172*blink,'#fff691')}
 c.save();c.beginPath();c.rect(164,863,698,240);c.clip()
 fade(c,164,863,698,240,['#06152c','#073340','#03172b'])
 for(let j=0;j<10;j++)path(c,[162,865+j*26,860,865+j*26],null,'#1d525660',2)
 const sy=866+(t*95)%231
 fade(c,164,sy-85,698,85,['#2afbd400','#2afbd426'])
 path(c,[483,892,483,1067],null,'#236474',4)
 const a=t*1.8
 for(let j=0;j<3;j++)dot(c,237,934,17+j*15,null,'#39bda9',3)
 path(c,[237,934,237+46*Math.cos(a),934+46*Math.sin(a)],null,mint,5)
 dot(c,259,917,6,white)
 label('相机深度',371,938,35,mint,true)
 label('3600 m',324,1032,60,white,true)
 label('剩余底片',674,915,35,color,true)
 if(trigger&&t>0&&t<.26){
   c.save();c.beginPath();c.rect(520,946,280,141);c.clip()
   const y=145*ease(0,.26,t)
   label('17',646,1023+y,129,white,true)
   label('16',646,878+y,129,color,true);c.restore()
 }else label(i===6||trigger&&t===0?'17':'16',646,1023,129,color,true)
 label('张',777,1050,39,color,true)
 c.restore()
 if(trigger&&t<1.15){
   const f=1-ease(.28,1.15,t)
   for(const k of [-1,1])for(let j=0;j<3;j++){
     const x=515+k*(46+j*31)
     path(c,[x,640,x+k*31*f,640-(76-j*16)*f],null,gold,11*f+.01)
   }
 }
}
function office(c,images,i,t,top,cut,label){
 const rx=i>=6,img=rx?images.receiver:images.commission
 if(!img)return
 const span=cut-top
 // 让远处的老焦和前景头盔同时入镜。推进时朝左侧的空相机包移动。
 const push=i===1?ease(0,4.65,t):i===5?1-ease(0,5,t):0
 const zoom=rx?1+.06*(i===6?0:i===7?ease(0,.36,t):1):1+.018*ease(0,5,t)+.092*push
 const z=(rx?Math.min(.455,Math.max(390/1024,span/1255)):Math.max(390/1024,Math.min(.422,span/1330),span/1536))*zoom
 const x=rx?195-512*z:Math.min(0,195-(492-40*push)*z)
 const y=cut-(rx?1275:1290-115*push)*z
 c.save();c.translate(x,Math.min(y,top+65));c.scale(z,z)
 c.drawImage(img,0,0,1024,1536)
 // 灯、窗外海面、镜片反光和眼神都在原画坐标中绘制，镜头推进时不漂移。
 const pulse=.5+.5*Math.sin(t*2)
 light(c,rx?560:549,rx?122:143,127+17*pulse,'#fff08ea6')
 light(c,rx?922:882,rx?140:170,100,'rgba(255,240,140,'+(.68*pulse)+')')
 if(rx){
   radio(c,i,t,label)
   glint(c,756,197,19*Math.max(0,Math.cos(t*2.5)))
   glint(c,188,388,24*Math.max(0,Math.sin(t*2)))
 }else{
   for(let j=0;j<8;j++)glint(c,744+(j*31)%101,443+j*6,10*Math.sin(3*t+j*7))
   glint(c,244,515,17*Math.max(0,Math.sin(2*t-.55)))
   glint(c,712,631,18*Math.sin(t*2.7))
   const blink=(t+1.45)%3.85
   if(blink<.16){
     for(const [u,v] of [[295,548],[377,538]]){
       c.beginPath();c.ellipse(u,v,12.5,21.5,-.05,0,tau);paint(c,'#ffb680')
       c.beginPath();c.moveTo(u-10,v);c.quadraticCurveTo(u,v+7,u+10,v-1);paint(c,null,'#170c28',5.5)
     }
   }
   if(i===1){
     const a=ease(.39,1.3,t)*(1-ease(3.2,4.3,t))
     c.globalAlpha*=a
     for(let k=0;k<3;k++){
       const x=325+k*35,h=(25-8*Math.abs(k-1))*(.92+.08*Math.cos(t*8))
       path(c,[x,813,x+(k-1)*9,813-h],null,white,5)
     }
   }
 }
 for(let j=0;j<21;j++){
   const x=40+(j*317+t*(9+j%4*4))%939,y=1050-(j*181+t*18)%1030
   if(y<420||x>693)dot(c,x,y,1.3+j%4,'rgba(255,245,189,'+(.32+.23*Math.sin(j+t*2))+')')
 }
 c.restore()
 if(y>0)fade(c,0,0,390,Math.min(y,top+65)+26,['#07223f','#10293b','#10293b00'])
}
function draw(c,H,top,bottom,ui,d,images){
 const {label,register,box}=ui,i=d.photoIntro,t=d.introAge,row=intro[i]
 const h=H-top-bottom,cut=H-bottom-(h<635?150:170),under=i>=2&&i<=4
 const rx=i>=6,cinematic=!!d.cinematic
 c.save()
 c.lineJoin='round';c.lineCap='round'
 fade(c,0,0,390,H,['#0c3053','#135b75',ink])
 if(under)memory(c,top,cut,i,t)
 else if(images[rx?'receiver':'commission'])office(c,images,i,t,top,cut,label)
 else{
   camera(c,195,cut*.49,1.25)
   label('青屿港邮局',195,cut*.49+84,20,white,true)
 }
 // 只有切换场地时淡入。对话不遮挡柜台上的空相机包和接收器。
 if((i===2||i===5||i===6)&&t<.42){
   c.fillStyle='rgba(4,20,43,'+(1-ease(0,.42,t))+')';c.fillRect(0,0,390,H)
 }
 fade(c,0,0,390,top+102,['#03142de6','#05162b88','#04142800'])
 fade(c,0,cut-51,390,85,['#02102500','#041630bc','#03152b'])
 c.fillStyle='#03152b';c.fillRect(0,cut+33,390,H-cut)
 const heading=under?'几天前  ·  海沟边缘':i===0?'青屿港邮局  ·  次日清晨':rx?'青屿港邮局  ·  快门接收器':'青屿港邮局  ·  打捞委托'
 label(heading,18,top+30,14,white,true,'left')
 if(!cinematic){
   box(303,top+12,69,34,17,'#04162caa','#d3f3ff9e',1)
   label('跳过  ›',337,top+29,14,'#ffffff',true)
   register('skipPhoto',292,top+3,90,51)
 }
 if(i===0)label('第二章　海沟里的摄影师',18,top+54,12,'#ffe7a3',true,'left')
 if(d.waitForPlay&&!cinematic){
   box(84,cut+42,222,54,27,'#093049','#6cffe1',1.5)
   path(c,[110,cut+60,110,cut+78,125,cut+69],mint)
   label('点击播放开场',207,cut+69,18,white,true)
   c.restore();return
 }
 const tone=row.who==='阿波'?mint:gold,y=cut+22
 // 姓名牌贴在字幕区的边缘，剧本正文固定位置，避免自动换句时文字跳动。
 box(15,cut-2,360,(h<635?144:159)-(cinematic?21:0),17,'#0b293f','#44748b',1.4)
 box(29,cut+8,61,28,9,tone)
 label(row.who,60,y,17,ink,true)
 label(row.role,100,y,13.5,tone,true,'left')
 const first=i===0,last=i===intro.length-1
 if(!cinematic&&!first&&!last){
   const playing=d.autoIntro
   label(playing?'自动  Ⅱ':'手动  ▷',338,y,13,'#bde8eb',true,'right')
   register('autoPhoto',270,cut+1,92,39)
 }
 const speech=voice.intro(row),count=speech.count(t)
 let left=count
 for(let j=0;j<row.lines.length&&left>0;j++){
   const v=row.lines[j]
   label(v.slice(0,left),31,cut+58+j*(h<635?22:25),Math.min(16.5,325/v.length),white,false,'left')
   left-=v.length
 }
 // 名牌旁的三条声纹跟随实际音节起落，标点间歇时收回。
 if(speech.speaking(t)){
   const x=108+row.role.length*13.5
   for(let k=0;k<3;k++){
     const dy=2+(k===1?5:3)*(.5+.5*Math.sin(31*t+2*k))
     path(c,[x+4*k,y-dy,x+4*k,y+dy],null,tone,1.9)
   }
 }
 const reveal=count===speech.letters.length
 if(cinematic){
   if(last&&reveal)label('委托  ·  取回相机和底片',32,cut+94,13,gold,true,'left')
   c.restore();return
 }
 const tail=cut+(h<635?122:139)
 if(last&&reveal)label('委托  ·  取回相机和底片',32,tail,13,gold,true,'left')
 else if(!last)for(let k=0;k<intro.length;k++){
   const x=32+k*14
   box(x,tail-2,10,4,2,k<i?tone:'#31566c')
   if(k===i)box(x,tail-2,10*(row.seconds&&d.autoIntro?clip(t/row.seconds):1),4,2,tone)
 }
 label(first?'点击听老焦讲述':last?'接下委托':'点击继续',331,tail,13.5,mint,true,'right')
 const tip=342+2*Math.sin(t*4)
 path(c,[tip,tail-4,tip+5,tail,tip,tail+4],null,mint,2)
 c.restore()
}
module.exports=draw
