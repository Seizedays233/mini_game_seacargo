// 坐标均以关卡出生点为原点。视图可旋转四次，不改世界位置。
const colors={main:'#57ded2',cut:'#ecb85d',spur:'#9d99fc'}
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
export function chart(el,ui){
 const c=el.getContext('2d'),images=new Map()
 let w,h,dpr,zoom=1,scale=1,ox=0,oy=0,rotation=0,map,drag=null,space=false,points=[],pending,hot,ghost,base,locator
 const hidden=new Set(),rot=(p,k=rotation)=>[p,{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][k%4]
 const pos=p=>{const v=rot(p);return {x:v.x*scale+ox,y:v.y*scale+oy}}
 const world=p=>rot({x:(p.x-ox)/scale,y:(p.y-oy)/scale},4-rotation)
 const local=e=>{const box=el.getBoundingClientRect();return {x:e.clientX-box.x,y:e.clientY-box.y}}
 function resize(){
   const r=el.getBoundingClientRect()
   if(!r.width||!r.height)return
   w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,2)
   el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);base=null
   fit()
 }
 new ResizeObserver(resize).observe(el)
 function fit(){
   if(!w||!map)return
   const pts=map.nodes.map(n=>rot(n)),bounds=k=>[Math.min(...pts.map(n=>n[k])),Math.max(...pts.map(n=>n[k]))]
   const [l,r]=bounds('x'),[t,b]=bounds('y')
   scale=Math.max(.01,Math.min((w-96)/(r-l+260),(h-120)/(b-t+260)))
   zoom=scale;ox=w/2-(l+r)*scale/2;oy=h/2-(t+b)*scale/2+2
   draw()
 }
 function zoomAt(q,p={x:w/2,y:h/2}){
   const n=clamp(scale*q,zoom*.5,Math.max(zoom*9,1.9))
   ox=p.x-(p.x-ox)*n/scale;oy=p.y-(p.y-oy)*n/scale;scale=n;draw()
 }
 function redraw(){if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw()})}
 function tile(){
   // 暗色等深线和网格只描一次，拖拽时复用背景。
   const layer=document.createElement('canvas')
   layer.width=el.width;layer.height=el.height
   const b=layer.getContext('2d');b.scale(dpr,dpr)
   const grad=b.createRadialGradient(w*.48,h*.44,10,w*.5,h*.5,w*.7)
   grad.addColorStop(0,'#123044');grad.addColorStop(1,'#081723')
   b.fillStyle=grad;b.fillRect(0,0,w,h)
   b.lineWidth=1
   for(const [x,y,r] of [[-.05,.64,.26],[.32,1.15,.32],[.91,-.17,.42],[1.08,.9,.29],[.1,-.13,.3]]){
     for(let i=0;i<10;i++){
       b.strokeStyle='rgba(73,145,170,'+(.145-i*.009)+')';b.beginPath()
       for(let k=0;k<=160;k++){
         const a=k*Math.PI/80,dist=h*(r+i*.021)*(.95+.13*Math.sin(a*3+x)+.08*Math.cos(a*5+y)+.038*Math.cos(a*9+i*.13))
         b.lineTo(x*w+Math.cos(a)*dist*1.3,y*h+Math.sin(a)*dist)
       }
       b.stroke()
     }
   }
   base=layer
 }
 function line(a,b,color,width,dash=[]){
   c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash)
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([])
 }
 function disk(p,r,color,stroke,width=1){
   c.beginPath();c.arc(p.x,p.y,Math.max(r,.1),0,Math.PI*2)
   if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function rect(p,width,height,r,fill,border,bw=1){
   c.beginPath();c.roundRect(p.x-width/2,p.y-height/2,width,height,r)
   if(fill){c.fillStyle=fill;c.fill()}if(border){c.strokeStyle=border;c.lineWidth=bw;c.stroke()}
 }
 function art(file,p,size){
   let img=images.get(file)
   if(!img){img=new Image();img.onload=redraw;img.src=file;images.set(file,img)}
   if(img.naturalWidth){
     const k=size/Math.max(img.naturalWidth,img.naturalHeight)
     c.drawImage(img,p.x-k*img.naturalWidth/2,p.y-k*img.naturalHeight/2,k*img.naturalWidth,k*img.naturalHeight)
   }
 }
 // 布防范围用世界坐标保存。画布旋转时只交换屏幕宽高，标牌始终正向。
 function extent(area){
   const {w,h}=area
   return rotation%2?[h,w]:[w,h]
 }
 function area(o,p,on,drawing=false){
   const [u,v]=extent(o).map(length=>Math.max(4,length*scale))
   const color=on?'#ffdc83':'#94edff'
   c.save()
   c.setLineDash(on?[7,4]:[5,4])
   rect(p,u,v,Math.min(6,u/3,v/3),on?'#ffb14221':'#76d9ff18',color,on?2:1.5)
   c.setLineDash([])
   if(on)for(const dx of [-1,1])for(const dy of [-1,1])
     disk({x:p.x+dx*u/2,y:p.y+dy*v/2},2.8,color,'#172634')
   c.font='600 11px Microsoft YaHei';c.textAlign='center';c.textBaseline='middle'
   const name=drawing?Math.round(o.w)+' × '+Math.round(o.h):o.name||'布防区'
   const width=c.measureText(name).width+16
   const label={x:p.x-u/2+width/2,y:p.y-v/2-13}
   rect(label,width,19,5,'#0b2334',color)
   c.fillStyle=color;c.fillText(name,label.x,label.y+.5)
   c.restore()
   if(!drawing)points.push({o,p,u,v,label,width})
 }
 function eventMarker(event){
   const p=pos(event),color='#ffe28c'
   const offset=map.boss&&Math.hypot(event.x-map.boss.x,event.y-map.boss.y)<200?68:34
   const label={x:p.x,y:p.y+(p.y<offset+18?offset:-offset)}
   c.save()
   c.font='600 11px Microsoft YaHei';c.textAlign='center';c.textBaseline='middle'
   const width=c.measureText(event.name).width+18
   label.x=clamp(label.x,width/2+4,w-width/2-4)
   if(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h){
     line(p,label,'#182b35',4);line(p,label,color,1.6)
     rect(label,width,21,6,'#332c22',color)
     c.fillStyle=color;c.fillText(event.name,label.x,label.y+.5)
     disk(p,12,'#ffbf3344','#ffe08190')
     c.translate(p.x,p.y);c.rotate(Math.PI/4)
     rect({x:0,y:0},11,11,2,'#4b3422',color,2)
     disk({x:0,y:0},2.5,color)
   }
   c.restore()
 }
 // 远看整群，近看个体。点到群标时仍然选中真实成员，避免生成不可定位的虚拟编号。
 function compact(objects,sel){
   if(!map.seed||scale>=.6)return objects
   const result=[],groups=new Map()
   for(const o of objects){
     if(o.kind!=='enemy'||o.schoolId==null){result.push(o);continue}
     if(!groups.has(o.schoolId))groups.set(o.schoolId,[])
     groups.get(o.schoolId).push(o)
   }
   for(const group of groups.values()){
     if(group.length===1){result.push(group[0]);continue}
     const primary=group.find(o=>o.id===sel)||group[0]
     const gunner=group.find(o=>o.gun>=0)
     result.push({...primary,gun:gunner?.gun??-1,members:group.length,name:primary.name+' ×'+group.length})
   }
   return result
 }
 function draw(){
   if(!w||!map||!el.clientWidth)return
   c.setTransform(dpr,0,0,dpr,0,0);if(!base)tile()
   c.drawImage(base,0,0,w,h)
   c.lineCap=c.lineJoin='round'
   let pitch=100*scale
   while(pitch<25)pitch*=2
   while(pitch>51)pitch/=2
   for(let x=ox%pitch;x<w;x+=pitch)line({x,y:0},{x,y:h},'#7abfdb12',1)
   for(let y=oy%pitch;y<h;y+=pitch)line({x:0,y},{x:w,y},'#7abfdb12',1)
   const sel=ui.selected(),nodeView=ui.tool()==='nodes',dragging=drag?.moved&&drag.p
   const P=o=>pos(dragging&&drag.p.id===o.id?drag.next:o)
   const nodes=Object.fromEntries(map.nodes.map(n=>[n.id,P(n)]))
   const edges=map.edges.filter(e=>!hidden.has(e.kind))
   const bands=[[7,'#05151eee'],[4,'#20596a'],[1.5,'#449eaa'],[0,'#0c3345'],[-4,'#114155'],[-10,'#164a60']]
   for(const [extra,color] of bands){
     for(const e of edges){
       const width=Math.max(10,e.r*scale)*2+extra
       line(nodes[e.a],nodes[e.b],color,width)
     }
     for(const p of map.halls){
       if(dragging&&p.kind==='hall'||hidden.has(p.kind))continue
       disk(pos(p),Math.max(10,p.r*scale)+extra/2,color)
     }
   }
   for(const e of edges){
     const a=nodes[e.a],b=nodes[e.b],col=colors[e.kind],width=Math.max(10,e.r*scale)*2
     line(a,b,e.kind==='main'?'#258b9444':e.kind==='cut'?'#c5933644':'#7c64c644',Math.max(5,width-9))
     line(a,b,col+'9c',1.4,[5,7])
     if(e.kind==='spur'||Math.hypot(b.x-a.x,b.y-a.y)<55)continue
     c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
     line({x:-3,y:-4},{x:2,y:0},col,2);line({x:-3,y:4},{x:2,y:0},col,2);c.restore()
   }
   if(map.boss){
     const p=P(map.boss)
     disk(p,Math.max(29,185*scale),'#714934a0','#ffbe7570',1.5)
     art('/art/boss'+map.level+'.png',p,clamp(320*scale,52,110))
   }
   points=[]
   if(!hidden.has('zone'))for(const o of map.areas||[])
     area(o,P(o),o.id===sel||o.id===hot)
   function node(o){
     if(hidden.has(o.kind))return
     const p=nodes[o.id],r=nodeView?6:4,on=o.id===sel||o.id===hot
     if(on)disk(p,12,'#ffe57425','#ffdb83',1.3)
     rect(p,r*2,r*2,2,'#0d2233',on?'#ffdc71':colors[o.kind],nodeView?2.5:1.7)
     points.push({o,p,r:nodeView?13:8})
   }
   function object(o){
     const p=P(o),on=sel===o.id,hov=hot===o.id
     const size=clamp((o.kind==='enemy'?30:40)*Math.sqrt(scale/.36),17,58)
     if(p.x<-250||p.x>w+250||p.y<-250||p.y>h+250)return
     c.save()
     if(nodeView)c.globalAlpha=.44
     if(o.w){
       const u=Math.max(7,o.w*scale),v=Math.max(5,o.h*scale)
       c.translate(p.x,p.y);c.rotate(rotation*Math.PI/2+(o.angle||0))
       rect({x:0,y:0},u,v,2,o.kind==='net'?'#b66534':'#546777',on?'#ffda7a':o.kind==='net'?'#ffdc80':'#adc1cd',1.6)
       for(let i=6;i<u-1;i+=8)line({x:i-u/2-3,y:v/2},{x:i-u/2,y:-v/2},'#162534aa',2)
       c.restore()
       points.push({o,p,r:10,angle:rotation*Math.PI/2+(o.angle||0),u,v})
       return
     }
     if(on||hov){
       disk(p,size*.64,'#ffb13a33','#ffda78',1.8)
       if(on)for(const a of [0,1,2,3]){
         const k=a*Math.PI/2
         disk({x:p.x+Math.cos(k)*size*.64,y:p.y+Math.sin(k)*size*.64},2.6,'#ffdb7e','#5d4429')
       }
     }
     c.shadowColor='#030c17aa';c.shadowBlur=3;c.shadowOffsetY=2
     if(o.kind==='gun'||o.kind==='tank'||o.kind==='relic')rect(p,size*.86,size*.86,7,'#10293d',o.kind==='gun'?'#57d9ef':o.kind==='relic'?'#ffe38e':'#6af6b9',1.5)
     art(ui.image(o),p,size)
     if(o.trigger)disk({x:p.x-size*.33,y:p.y-size*.33},4,'#ffca74','#513618',1)
     if(o.kind==='enemy'&&o.gun>=0){
       const k=Math.max(8,size*.32)
       disk({x:p.x+k,y:p.y+k},3.8,'#ffd068','#624328',1)
     }
     if(o.members){
       const badge={x:p.x+size*.42,y:p.y-size*.38}
       rect(badge,21,15,6,'#113545','#99f6ef')
       c.font='bold 11px Arial';c.textAlign='center';c.textBaseline='middle'
       c.fillStyle='#d9fff5';c.fillText('×'+o.members,badge.x,badge.y+.5)
       points.push({o,p:badge,r:10})
     }
     c.restore();points.push({o,p,r:Math.max(size*.46,9)})
   }
   if(!nodeView)map.nodes.forEach(node)
   const visible=map.objects.filter(o=>!hidden.has(o.kind==='enemy'?'enemy':'item'))
   for(const t of visible)if(t.trigger&&(t.id===sel||t.trigger===sel)){
     const g=visible.find(o=>o.id===t.trigger)
     if(g){line(P(t),P(g),'#392714',4);line(P(t),P(g),'#ffc452',2,[5,5]);disk(P(g),17,null,'#ffca74',1.6)}
   }
   const icons=compact(visible,sel)
   icons.filter(o=>o.id!==sel).forEach(object)
   icons.filter(o=>o.id===sel).forEach(object)
   if(nodeView)map.nodes.forEach(node)
   if(map.event&&!hidden.has('event'))eventMarker(map.event)
   for(const [p,t,col] of [[nodes.m0,'起点','#62f3c6'],[P(map.nodes.filter(n=>n.kind==='main').at(-1)),'终点','#ffc568']]){
     if(!p)continue
     if(!nodeView){
       rect(p,48,25,6,'#0a2330',col,1.3)
       c.fillStyle=col;c.font='600 12px Microsoft YaHei';c.textAlign='center';c.textBaseline='middle';c.fillText(t,p.x,p.y+.5)
     }
   }
   if(drag?.zone){
     const a=drag.origin,b=drag.next||a
     area({w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)},pos({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),true,true)
   }else if(ghost&&ui.placement()){
     c.save();c.globalAlpha=.78;art(ui.image(ui.placement()),ghost,42);c.restore()
   }
   if(locator){
     const t=(performance.now()-locator.start)/1000
     if(t>=1)locator=null
     else{
       c.save();c.globalAlpha=1-t
       disk(pos(locator),24+30*t,null,'#ffe885',3)
       c.restore();redraw()
     }
   }
   ui.zoom(Math.round(scale/zoom*100))
 }
 function hit(p){
   let best=Infinity,result,zone
   for(const {o,p:a,r,u,v,angle,label,width} of points){
     if(ui.tool()==='nodes'&&!o.id.match(/^(m\d+|[cs]\d+-\d+)$/))continue
     const x=p.x-a.x,y=p.y-a.y
     if(o.kind==='zone'){
       // 物件与水道节点优先于区域。点空白处或标牌可移动布防区。
       if(Math.abs(x)<=u/2+3&&Math.abs(y)<=v/2+3||
         Math.abs(p.x-label.x)<=width/2&&Math.abs(p.y-label.y)<=10)zone=o
       continue
     }
     if(u){
       if(Math.abs(x*Math.cos(angle)+y*Math.sin(angle))>u/2+4||Math.abs(-x*Math.sin(angle)+y*Math.cos(angle))>v/2+4)continue
     }
     const d=Math.hypot(x,y)/r
     if(!u&&d>1)continue
     if(d<=best){best=d;result=o}
   }
   return result||zone
 }
 function move(e){
   const p=local(e),q=world(p)
   ui.coords(q)
   if(drag){
     if(drag.id!==e.pointerId)return
     if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<3)return
     drag.moved=true
     if(drag.zone)drag.next=q
     else if(!drag.p){ox=drag.ox+e.clientX-drag.x;oy=drag.oy+e.clientY-drag.y}
     else if(!drag.p.locked){
       const o=drag.p
       drag.next={x:o.lockX?o.x:ui.round(o.x+q.x-drag.origin.x),y:o.lockY?o.y:ui.round(o.y+q.y-drag.origin.y)}
       ui.coords(drag.next,true)
     }
     redraw();return
   }
   ghost=p
   const drawing=ui.tool()==='zone',target=drawing?null:hit(p)
   el.style.cursor=space||ui.tool()==='hand'?'grab':drawing||ui.placement()?'crosshair':target?.locked?'pointer':target?'move':'grab'
   if(hot!==target?.id||ui.placement()){hot=target?.id;el.title=target?.name||'';redraw()}
 }
 el.addEventListener('pointerdown',e=>{
   if(!map||e.button>1||drag)return
   const p=local(e)
   if(ui.tool()==='zone'&&!space&&e.button===0){
     el.setPointerCapture(e.pointerId)
     drag={zone:true,origin:world(p),id:e.pointerId,x:e.clientX,y:e.clientY}
     el.style.cursor='crosshair'
     return
   }
   if(ui.placement()&&!space&&e.button===0){ui.place(world(p));return}
   const o=space||ui.tool()==='hand'||e.button===1?null:hit(p)
   if(o)ui.select(o.id)
   if(o?.locked)return
   el.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,p:o,ox,oy,origin:world(p)}
   el.style.cursor=o?'move':'grabbing'
 })
 el.addEventListener('pointermove',move)
 el.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const {next,p,zone,origin,x,y}=drag;drag=null
   if(zone)ui.zone(origin,Math.hypot(e.clientX-x,e.clientY-y)<3?origin:world(local(e)))
   else if(next)ui.move(p,next)
   redraw()
 })
 el.addEventListener('pointercancel',()=>{drag=null;redraw()})
 el.addEventListener('pointerleave',()=>{hot=ghost=null;redraw()})
 el.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-clamp(e.deltaY,-150,150)*.0019),local(e))},{passive:false})
 el.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'})
 el.addEventListener('drop',e=>{e.preventDefault();ui.place(world(local(e)),e.dataTransfer.getData('text/plain'))})
 window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.closest('input,textarea,select,button,dialog')){e.preventDefault();space=true}})
 window.addEventListener('keyup',e=>{if(e.code==='Space')space=false})
 window.addEventListener('blur',()=>{space=false;drag=null;redraw()})
 return {
   set(m,reset){map=m;drag=locator=null;if(reset){rotation=m.level<5?1:3;fit()}else draw()},
   fit,draw,zoom:zoomAt,delta:(x,y)=>rot({x,y},4-rotation),rotate(){rotation=(rotation+1)%4;fit()},
   center(o){
     if(!o)return
     const p=rot(o)
     scale=Math.max(scale,.62)
     if(o.kind==='zone'){
       const [u,v]=extent(o)
       scale=Math.max(zoom*.5,Math.min(scale,(w-64)/u,(h-96)/v))
     }
     ox=w/2-p.x*scale;oy=h/2-p.y*scale
     locator={x:o.x,y:o.y,start:performance.now()}
     draw()
   },
   hide(k){if(hidden.has(k))hidden.delete(k);else hidden.add(k);draw();return hidden.has(k)}
 }
}
