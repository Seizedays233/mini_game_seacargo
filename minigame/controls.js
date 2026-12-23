'use strict'
// 坐标相对于手机底部操作区。保存的是各键中心的比例，安全区、屏幕高度和像素比不进存档。
const ids=['left','right','dash','reload','gun3','gun2','gun1','gun0']
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const same=(a,b)=>Math.abs(a.x-b.x)<1e-5&&Math.abs(a.y-b.y)<1e-5

function geometry(H,top,bottom,R){
 const floor=H-bottom,cy=floor-R-22,row=cy-R-74
 const height=clamp(floor-top-285,222,354),start=floor-height
 const base={left:{x:79,y:cy},right:{x:311,y:cy},dash:{x:195,y:cy},reload:{x:340,y:row+31}}
 const stick={w:R+2,t:R+2,b:R+18},size={left:stick,right:stick,dash:{w:42,t:35,b:54},reload:{w:42,t:32,b:33}}
 for(let i=0;i<4;i++){
   base['gun'+i]={x:42.5+(3-i)*71,y:row+31}
   size['gun'+i]={w:34.5,t:32,b:33}
 }
 function fit(key,x,y){
   const {w,t,b}=size[key]
   return {x:clamp(x,w+4,386-w),y:clamp(y,start+t+3,floor-b-3)}
 }
 function contains(key,p,x,y){
   const {w,t,b}=size[key]
   return Math.abs(x-p.x)<=w&&y>=p.y-t&&y<=p.y+b
 }
 function overlaps(key,p,other,q){
   const a=size[key],b=size[other]
   return Math.abs(p.x-q.x)<a.w+b.w+1-1e-5&&p.y+a.b+1>q.y-b.t+1e-5&&q.y+b.b+1>p.y-a.t+1e-5
 }
 // 换屏后优先平移到相邻按键的边缘。候选点只取各边界与原位置的交点，避免逐像素搜索。
 function nearest(key,p,placed){
   const taken=ids.filter(k=>k!==key&&placed[k])
   const free=v=>taken.every(k=>!overlaps(key,v,k,placed[k]))
   if(free(p))return p
   const a=size[key],xs=[p.x],ys=[p.y]
   for(const k of taken){
     const q=placed[k],b=size[k]
     xs.push(q.x-a.w-b.w-1,q.x+a.w+b.w+1)
     ys.push(q.y-a.b-b.t-1,q.y+a.t+b.b+1)
   }
   let best=null,distance=Infinity
   for(const x of xs)for(const y of ys){
     const d=(x-p.x)**2+(y-p.y)**2
     if(d>=distance)continue
     const v={x,y}
     if(same(v,fit(key,x,y))&&free(v)){best=v;distance=d}
   }
   return best
 }
 function encode(points){
   if(ids.every(k=>same(points[k],base[k])))return null
   const out={}
   for(const k of ids)out[k]=[points[k].x/390,(points[k].y-start)/height]
   return {v:1,points:out}
 }
 function decode(data){
   if(!data||data.v!==1||!data.points)return null
   const valid=n=>Number.isFinite(n)&&n>=0&&n<=1
   for(const key of ids){
     const p=data.points[key]
     if(!Array.isArray(p)||p.length!==2||!valid(p[0])||!valid(p[1]))return null
   }
   const points={}
   for(const key of ids){
     const [x,y]=data.points[key]
     points[key]=nearest(key,fit(key,x*390,start+y*height),points)
     if(!points[key]){
       // 极短屏排不下时保持左右手和武器顺序，临时收回到两排，不改动保存的布局。
       const packed={...base},sortX=(a,b)=>data.points[a][0]-data.points[b][0]
       if(sortX('left','right')>0){packed.left=base.right;packed.right=base.left}
       const guns=ids.filter(k=>k.startsWith('gun'))
       guns.slice().sort(sortX).forEach((k,i)=>packed[k]=base[guns[i]])
       return packed
     }
   }
   return points
 }
 return {H,top,floor,start,height,R,base,size,fit,contains,overlaps,nearest,encode,decode}
}
function createControls(c,s,art,{box,ring,line,label,gradient,clear}){
 const ink='#062236',mint='#6bf5d4',gold='#ffcd63',ice='#ebffff',red='#ff9985',tau=Math.PI*2
 let geo,draft=null,grab=null,note='',actions=[],cache,live=null
 const active=()=>draft!==null
 function resize(H,top,bottom,R){
   const data=active()?geo.encode(draft):null
   geo=geometry(H,top,bottom,R)
   if(active())draft=geo.decode(data)||geo.base
   grab=null;cache=undefined;live=null
   const y=top+12
   actions=[['cancel','取消',12,y,74],['save','保存',304,y,74],['swap','互换摇杆',50,y+83,138],['reset','恢复默认',202,y+83,138]]
 }
 function layout(){
   const data=s.readLayout()
   if(data!==cache){
     cache=data;live=null
     const points=geo.decode(data)
     if(points)live={points,row:Math.min(...ids.map(k=>points[k].y-geo.size[k].t+1))}
   }
   return live
 }
 function open(){
   clear()
   draft=layout()?.points||geo.base;note='';grab=null
 }
 function cancel(){draft=grab=null;clear()}
 function actionAt(x,y){
   return actions.find(a=>x>=a[2]&&x<=a[2]+a[4]&&y>=a[3]&&y<=a[3]+40)
 }
 function act(id){
   if(id==='cancel')cancel()
   if(id==='save'){
     if(s.saveLayout(geo.encode(draft))===false){note='暂时无法保存，请重试';return}
     cache=undefined;cancel()
   }
   if(id==='swap'){draft={...draft,left:draft.right,right:draft.left};note='摇杆位置已互换，保存后生效'}
   if(id==='reset'){draft=geo.base;note='已恢复默认位置，保存后生效'}
   s.click()
 }
 function down(id,x,y){
   if(grab)return
   const action=actionAt(x,y)
   if(action){grab={id,action};return}
   const key=ids.find(k=>geo.contains(k,draft[k],x,y))
   if(!key)return
   grab={id,key,dx:x-draft[key].x,dy:y-draft[key].y,pos:draft[key]};note=''
 }
 function motion(id,x,y){
   if(!grab||grab.id!==id||!grab.key)return
   const {key,dx,dy}=grab,p=geo.fit(key,x-dx,y-dy)
   const hits=ids.filter(k=>k!==key&&geo.overlaps(key,p,k,draft[k]))
   const other=hits[0]
   grab.swap=null;grab.blocked=false;grab.pos=p
   if(!hits.length)return
   const pair=key.startsWith('gun')&&other.startsWith('gun')||geo.size[key]===geo.size[other]
   if(pair&&Math.hypot(p.x-draft[other].x,p.y-draft[other].y)<geo.size[key].w){
     grab.swap=other;grab.pos=draft[other];return
   }
   const q=geo.nearest(key,p,draft)
   if(q&&Math.hypot(p.x-q.x,p.y-q.y)<=18)grab.pos=q
   else grab.blocked=true
 }
 function up(id,x,y,cancelled){
   if(!grab||grab.id!==id)return
   if(!cancelled)motion(id,x,y)
   const {action,key,pos,swap,blocked}=grab
   grab=null
   if(cancelled)return
   if(action){if(actionAt(x,y)===action)act(action[0]);return}
   if(blocked){note='按键重叠，已放回原位';return}
   const next={...draft,[key]:pos}
   if(swap)next[swap]=draft[key]
   draft=next
 }
 function paint(key,p){
   const {x,y}=p,{R}=geo,held=grab&&grab.key===key
   const k=held?(grab.blocked?red:gold):mint
   const fill=held?'#274b59':'#092c40'
   if(key==='left'||key==='right'){
     ring(x,y,R,fill,k,2);ring(x,y,R-6,null,'#317282',1.15)
     for(let i=0;i<16;i++){
       const a=i*tau/16,u=Math.cos(a),v=Math.sin(a),r=R-(i%4?11:16)
       line(x+u*r,y+v*r,x+u*(R-6),y+v*(R-6),'#81bbca',1.3)
     }
     ring(x,y,20,gradient(y-20,40,'#e9ffff','#6097b4'),ice,1.4)
     if(key==='right')ring(x,y,8,null,ink,1.7)
     for(const j of [-1,1]){line(x+5*j,y,x+12*j,y,ink,1.6);line(x,y+5*j,x,y+12*j,ink,1.6)}
     label(key==='left'?'移动':'射击',x,y+R+10,12,ice,true)
   }else if(key==='dash'){
     ring(x,y,32,ink,k,1.5);ring(x,y,27,gradient(y-27,54,'#ffc455','#ee731d'),'#ffeca2',1.6)
     for(const j of [-6,6]){line(x+j-5,y-9,x+j+3,y,ice,3.6);line(x+j-5,y+9,x+j+3,y,ice,3.6)}
     label('无敌冲刺',x,y+46,12,gold,true)
   }else{
     const gun=key!=='reload',half=gun?32.5:40
     box(x-half,y-31,half*2,62,11,fill,k,1.4)
     if(gun){
       const i=Number(key[3])
       const id=s.guns[i]
       art.gun(x,y-11,id);label(s.weapons[id],x,y+14,id>=4?11:13,s.colors[id],true)
     }else{
       ring(x,y-10,13,null,ice,2)
       for(let j=-1;j<=1;j++)line(x+5*j,y-14,x+5*j,y-6,ice,2.5)
       label('换弹',x,y+15,14,ice,true)
     }
   }
 }
 function draw(){
   const {H,top,start,floor}=geo
   c.save()
   c.fillStyle=gradient(0,H,'#104456','#041c31');c.fillRect(0,0,390,H)
   label('手机按键布局',195,top+32,19,ice,true)
   label('拖动按键调整位置，同类按键可拖到一起互换',195,top+72,13,'#bde8eb')
   for(const [id,text,x,y,w] of actions){
     const save=id==='save',on=grab?.action?.[0]===id
     box(x,y,w,40,12,on?gold:save?mint:'#113a51',save?mint:'#61899b',1.3)
     label(text,x+w/2,y+20,15,on||save?ink:ice,true)
   }
   const gap=start-top-183
   if(gap>80){
     const y=top+144+gap*.5,r=Math.min(67,gap*.43)
     ring(195,y,r,null,'rgba(87,218,216,.16)',1.6)
     ring(195,y,r*.76,'rgba(3,34,56,.26)','rgba(87,218,216,.30)',1.4)
     c.save();c.translate(195,y);c.scale(r/52,r/52)
     art.diver(0,0,-Math.PI/2,s.clock,false,0,false,false);c.restore()
   }
   const hint=grab?.blocked?'此处会挡住其他按键':grab?.swap?'松手交换这两个按键':grab?.key?'松手放置按键':note||'下方区域可放置按键'
   label(hint,195,start-20,14,grab?.blocked?red:grab?.key||note?gold:mint,true)
   box(2,start,386,floor-start,16,'rgba(2,18,34,.58)','#3a7786',1.3)
   c.beginPath()
   for(let x=15;x<390;x+=20)for(let y=start+13;y<floor-6;y+=20)c.rect(x,y,1.6,1.6)
   c.fillStyle='rgba(97,212,231,.29)';c.fill()
   for(const key of ids){
     if(key===grab?.key)continue
     paint(key,key===grab?.swap?draft[grab.key]:draft[key])
   }
   if(grab?.key)paint(grab.key,grab.pos)
   c.restore()
 }
 return {resize,layout,open,cancel,active,draw,down,motion,up}
}
module.exports=createControls
module.exports.geometry=geometry
