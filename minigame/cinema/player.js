'use strict'
const {scene,W,H}=require('./scene')
const scripts=require('./script')
const render={intro:require('./intro'),home:require('./home'),ending:require('./ending')}
const assets={
 intro:['shot0','shot1','shot2','shot3','achi','title'],
 home:['shot1','shot3','threshold','harbor','airwaves','signal'],
 ending:['shot2','shot3','shot4','shot5','shot7','shot8']
}
const duration={}
for(const id of Object.keys(scripts)){
 const rows=scripts[id],last=rows[rows.length-1]
 duration[id]=last.t+last.seconds
}

// 动画、按钮和点击热区共享竖屏分镜坐标。横向留白时也不拉宽角色。
function layout(height=H,top=0,bottom=0){
 const available=Math.max(1,height-top-bottom),scale=Math.min(1,available/H)
 return {x:(W-W*scale)/2,y:top+(available-H*scale)/2,scale}
}

// 只缓存纯绘图函数，不保留帧号或计时器。预载资源释放后即可随之回收。
const frames=new WeakMap()
function draw(c,clip,t,images,height=H,top=0,bottom=0){
 if(!images||!assets[clip]||!assets[clip].every(k=>images[k]&&images[k].width>0&&images[k].height>0))return false
 let frame=frames.get(images)
 if(!frame||frame.clip!==clip||frame.c!==c){
   frame={clip,c,paint:render[clip](scene(c,images,scripts[clip]))}
   frames.set(images,frame)
 }
 const {x,y,scale}=layout(height,top,bottom)
 c.save()
 try{
   c.fillStyle='#04132b'
   c.fillRect(0,0,W,height)
   c.translate(x,y);c.scale(scale,scale)
   c.beginPath();c.rect(0,0,W,H);c.clip()
   c.lineCap=c.lineJoin='round'
   c.fillStyle='#061c31';c.fillRect(0,0,W,H)
   frame.paint(Math.max(0,Math.min(t,duration[clip])))
   // 高屏和安全区上下的暗边与画面渐变衔接，保留片名和对话区。
   if(y>1||height-y-H*scale>1){
     const fades=c.createLinearGradient(0,0,0,H)
     fades.addColorStop(0,'#04132b')
     fades.addColorStop(.032,'rgba(4,19,43,0)')
     fades.addColorStop(.978,'rgba(4,19,43,0)')
     fades.addColorStop(1,'#04132b')
     c.fillStyle=fades;c.fillRect(0,0,W,H)
   }
 }finally{c.restore()}
 return true
}
module.exports={draw,layout,duration,scripts,assets}
