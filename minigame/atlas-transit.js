'use strict'
const {atlasTravel}=require('./docking')
const {depart,arrive,duration}=atlasTravel
// 剖面上的起终点与交互海图共用坐标。画面不按米等比，深度读数取自实际邮路。
function crossing(from,to,bend1,bend2,start,end,depth){
 const mark=place=>place.mark.map(n=>n/100)
 return {from,to,path:[mark(from),bend1,bend2,mark(to)],start,end,depth}
}
const mix=(a,b,k)=>a+(b-a)*k
function ease(a,b,v){
 const u=Math.min(1,Math.max(0,(v-a)/(b-a)))
 return u*u*(3-2*u)
}
function point([a,b,c,d],u){
 const v=1-u
 const at=i=>a[i]*v**3+3*b[i]*v*v*u+3*c[i]*v*u*u+d[i]*u**3
 return [at(0),at(1)]
}
module.exports=function createAtlasTransit(c,submarine){
 const {places}=require('./atlas')
 const crossings={
   5:crossing(places[0],places[1],[.171,.158],[.16,.435],[.128,.236],[.205,.196],[0,680]),
   10:crossing(places[1],places[2],[.29,.335],[.61,.33],[.203,.85],[.154,.74],[3600,795])
 }
 // 只提交视口内的裁剪区。横幅海图在竖屏上随潜艇平移，不拉伸或露出图边。
 function camera(img,w,h,z,focus,anchor){
   const ratio=img?img.width/img.height:1.5
   const height=Math.max(h,w/ratio)*z,width=height*ratio
   const x=Math.min(0,Math.max(w-width,w*anchor-focus[0]*width))
   const y=Math.min(0,Math.max(h-height,h*.45-focus[1]*height))
   return {project:([u,v])=>[x+u*width,y+v*height],
     draw(alpha){
       if(!img||alpha<=0)return
       const dx=img.width/width,dy=img.height/height
       c.globalAlpha=alpha
       c.drawImage(img,-x*dx,-y*dy,w*dx,h*dy,0,0,w,h)
       c.globalAlpha=1
     }}
 }
 function tint(w,h,color,alpha){
   if(alpha<=0)return
   c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(0,0,w,h);c.globalAlpha=1
 }
 function dot(x,y,r,col){
   c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
 }
 function line(path,u,color,weight){
   c.strokeStyle=color;c.lineWidth=weight;c.beginPath()
   c.moveTo(...path[0])
   for(let i=1;i<=34;i++)c.lineTo(...point(path,u*i/34))
   c.stroke()
 }
 function sail(path,k,t){
   const near=point(path,Math.max(0,k-.01)),far=point(path,Math.min(1,k+.01))
   const [x,y]=point(path,k),tilt=Math.atan2(far[1]-near[1],far[0]-near[0])
   line(path,1,'rgba(3,28,53,.42)',3.5)
   for(let i=1;i<36;i++)dot(...point(path,i/36),1.65,'#e0fffd')
   line(path,k,'#ffdc75',2.4)
   for(const pos of [path[0],path[3]]){
     dot(...pos,9,'#062538');dot(...pos,7,'#fff5c2');dot(...pos,5,'#ffc442')
   }
   c.save();c.translate(x,y)
   c.rotate(tilt)
   c.scale(.245,.245)
   submarine(t,0,.92)
   c.restore()
 }
 function text(value,x,y,size,color){
   c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle='#031933';c.fillText(value,x,y+1.5)
   c.fillStyle=color;c.fillText(value,x,y)
 }
 return function draw(s,w,h,top,bottom,p,atlas){
   const r=crossings[s.level],t=p*duration,k=ease(depart,arrive,t)
   // 同帧请求三张图。未解码时用水色及航线兜底，不改变计时，也不阻塞跳过。
   const profile=atlas?.image('qingyu'),origin=atlas?.image(r.from.key),destination=atlas?.image(r.to.key)
   const out=ease(0,depart,t),into=ease(arrive,duration,t)
   const show=ease(.26,depart,t)*(1-ease(arrive,arrive+.57,t))
   const depth=Math.round(mix(...r.depth,k))
   const focus=point(r.path,k)
   const sea=camera(profile,w,h,(s.level===5?1.22:1.04)+.8*(1-out+into),focus,.4+.2*k)
   const water=c.createLinearGradient(0,0,0,h)
   water.addColorStop(0,'#159fc2');water.addColorStop(.5,'#07609c');water.addColorStop(1,'#081943')
   if(!profile)tint(w,h,water,1)
   if(show>0||!(t<depart?origin:destination))sea.draw(1)
   if(t<depart)camera(origin,w,h,1.48-.48*out,r.start,.42).draw(1-show)
   if(t>arrive)camera(destination,w,h,1+.45*into,r.end,.46).draw(1-show)
   tint(w,h,'#041540',.11*show+depth/3600*.15)
   if(show>0){
     c.save();c.globalAlpha=show
     sail(r.path.map(sea.project),k,t)
     c.restore()
   }
   const shade=c.createLinearGradient(0,h-bottom-264,0,h-bottom)
   shade.addColorStop(0,'rgba(2,17,39,0)');shade.addColorStop(.66,'rgba(2,17,39,.87)');shade.addColorStop(1,'#021127')
   tint(w,h,shade,1)
   const cx=w/2,y=h-bottom-133
   text(r.from.name+'  →  '+r.to.name,cx,y,22,'#fff7da')
   const band=depth<200?'表层带':depth<1000?'中层带':'深层带'
   text(band+'  ·  水深 '+depth+' 米',cx,y+31,16,'#83fff3')
   tint(w,h,'#021127',ease(duration-.22,duration,t))
 }
}
