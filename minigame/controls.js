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
// 战斗和编辑器共用同一套仪表。只缓存静态的外壳、旋钮与键帽；
// 手指位置、射击/装填进度和提示仍逐帧读取，不进贴图。
function instrumentPanel(screen){
 const ink='#041c36',aqua='#73ffe1',cream='#fff8dc',gold='#ffd066'
 const cells={
   move:[0,0,120,120],aim:[120,0,120,120],
   moveKnob:[240,0,48,48],aimKnob:[288,0,48,48],firing:[336,0,48,48],
   dash:[240,48,72,72],off:[312,48,72,72],
   slot:[0,120,70,68],current:[70,120,70,68],reload:[140,120,84,68],ready:[224,120,84,68],pause:[308,120,54,54]
 }
 let sheet,layer
 function painter(c){
   function finish(fill,edge,w){
     if(fill){c.fillStyle=fill;c.fill()}
     if(edge){c.strokeStyle=edge;c.lineWidth=w||1;c.stroke()}
   }
   function disk(x,y,r,k,e,w){
     c.beginPath();c.arc(x,y,r,0,Math.PI*2);finish(k,e,w)
   }
   function arc(r,a,b,k,w){
     c.beginPath();c.arc(0,0,r,a,b);finish(null,k,w)
   }
   function path(pts,k,e,w){
     c.beginPath();c.moveTo(pts[0],pts[1])
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
     if(k)c.closePath()
     finish(k,e,w)
   }
   function ramp(r,a,b,d){
     const g=c.createLinearGradient(0,-r,0,r)
     g.addColorStop(0,a);g.addColorStop(.55,b);g.addColorStop(1,d);return g
   }
   function dial(aim){
     const light=aim?'#ffcf75':'#76f4eb'
     disk(0,1,56,ramp(55,'rgba(3,20,44,.8)','rgba(3,27,50,.6)','rgba(8,51,73,.74)'),ink,3)
     disk(0,0,55,null,ramp(55,aim?'#ffedb3':'#bcfff7',aim?'#ae7132':'#3383ab',aim?'#edab52':'#5ab7cb'),4)
     disk(0,0,52,null,ink,2)
     arc(55,3.54,4.55,'#fffdeb',1.6);arc(55,4.64,4.71,'#fffdeb',1.6)
     arc(50,.45,2.28,'rgba(142,233,247,.27)',1.3)
     arc(35,3.38,4.25,'rgba(198,245,255,.13)',4)
     arc(35,4.42,4.6,'rgba(198,245,255,.13)',4)
     c.beginPath()
     for(let i=0;i<32;i++){
       if(i%8===0)continue
       const a=Math.PI*i/16,x=Math.cos(a),y=Math.sin(a),r=i%4?45:41
       c.moveTo(r*x,r*y);c.lineTo(48*x,48*y)
     }
     finish(null,aim?'#bfafa0':'#84bdcb',1.35)
     for(let i=0;i<4;i++){
       path([-5,-47,0,-39,5,-47],light,ink,1)
       path([-3,-47,0,-44,3,-47],cream)
       disk(39,-39,3.2,ink)
       disk(39,-39,2.15,aim?'#e49d47':'#4f9cbd')
       disk(38.5,-39.7,1.25,'#ffffd9')
       c.rotate(Math.PI/2)
     }
   }
   function knob(key){
     const fire=key==='firing',aim=key==='aimKnob'
     disk(0,1,20,'#09223e',ink,2.5)
     disk(0,-1,18.5,fire?ramp(18,'#fff394','#ffa126','#eb5121'):aim?ramp(18,'#fffbe0','#ffdc73','#e49232'):ramp(18,'#dcffff','#65e3e6','#0b95be'),fire?'#fff0aa':aim?'#ffdf82':'#aefff7',1.6)
     arc(16,3.77,4.73,'#fffef2',2)
     if(fire||aim){
       disk(0,0,8,null,ink,1.8);disk(0,0,2,fire?'#ef3022':ink)
       for(let i=0;i<4;i++){
         path([0,-5,0,-12],null,ink,2);c.rotate(Math.PI/2)
       }
     }else{
       for(let i=0;i<4;i++){
         path([-3.3,-7,0,-11,3.3,-7],null,ink,2.3);c.rotate(Math.PI/2)
       }
       disk(0,0,2.8,cream,ink,1.8)
     }
   }
   function push(key){
     const pause=key==='pause',off=key==='off',r=pause?21:31
     disk(0,1,r,'#082441',ink,3)
     disk(0,0,r,null,ramp(r,off?'#91c7d3':'#fff3ad',off?'#447c99':'#ca7925',off?'#6298ad':gold),2.8)
     disk(0,0,r-3,'#03213c',ink,1.5)
     const color=pause?ramp(r,'#58eee0','#0ba4c1','#005b94'):off?ramp(r,'#4683a2','#154369','#0f3354'):ramp(r,'#ffdb62','#ff9423','#ee4725')
     disk(0,-1,r-5,color,off?'#568599':pause?'#9cfff4':'#fff3a1',1.5)
     arc(r-8,3.68,4.49,off?'#7aacc0':cream,2.1)
     if(pause){
       for(const x of [-4.6,4.6]){
         path([x,-6,x,6],null,ink,7)
         path([x,-7,x,5],null,'#f6fff5',4.3)
       }
     }
   }
   function face(key){
     const active=key==='current',ready=key==='ready',r=key==='reload'||ready?40:32.5
     function shape(t,y,fill,edge,w){
       const u=r-t,v=30-t,d=11-t
       c.beginPath();c.moveTo(-u+d,y-v)
       c.lineTo(u-d,y-v);c.quadraticCurveTo(u,y-v,u,y-v+d)
       c.lineTo(u,y+v-d);c.quadraticCurveTo(u,y+v,u-d,y+v)
       c.lineTo(-u+d,y+v);c.quadraticCurveTo(-u,y+v,-u,y+v-d)
       c.lineTo(-u,y-v+d);c.quadraticCurveTo(-u,y-v,-u+d,y-v)
       c.closePath();finish(fill,edge,w)
     }
     shape(0,1,ink,ink,2)
     shape(.5,0,active?ramp(30,'#fff5ae','#ffb42d','#ffce65'):ready?ramp(30,'#ffe99c','#b3522f','#ffa643'):ramp(30,'#92d4e2','#2e6284','#5da0b5'))
     shape(active?3.4:2,0,ink)
     shape(active?4.5:3,0,active?ramp(30,'#1b7292','#154363','#052447'):ready?ramp(30,'#b5672e','#804029','#402033'):ramp(30,'#165479','#0a304e','#061e39'))
     path([-r+10,-29,-r+20,-29],null,active?'#fffce1':'#d9ffff',1.5)
     if(active){
       path([-r+2,7,-r+2,-6],null,'#fffaaf',2)
       path([r-2,7,r-2,-6],null,'#fffaaf',2)
     }
   }
   return (key,x,y,scale)=>{
     c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin=c.lineCap='round'
     if(key==='move'||key==='aim')dial(key==='aim')
     else if(key==='moveKnob'||key==='aimKnob'||key==='firing')knob(key)
     else if(key==='dash'||key==='off'||key==='pause')push(key)
     else face(key)
     c.restore()
   }
 }
 const direct=painter(screen)
 function bake(){
   const atlas=layer(768,376)
   if(!atlas||atlas===screen.canvas)throw Error('需要独立画布')
   if(atlas.width!==768)atlas.width=768
   if(atlas.height!==376)atlas.height=376
   const paint=painter(atlas.getContext('2d'))
   for(const key of Object.keys(cells)){
     const [x,y,w,h]=cells[key]
     paint(key,2*x+w,2*y+h,2)
   }
   sheet=atlas
 }
 function draw(key,x,y,scale=1){
   if(layer){
     try{
       if(!sheet)bake()
       const [u,v,w,h]=cells[key]
       screen.drawImage(sheet,u*2,v*2,w*2,h*2,x-w*scale/2,y-h*scale/2,w*scale,h*scale)
       return
     }catch(_){sheet=layer=null}
   }
   direct(key,x,y,scale)
 }
 function arrows(x,y,disabled){
   for(const d of [-6.5,6.5]){
     screen.beginPath();screen.moveTo(x+d-5,y-9);screen.lineTo(x+d+3,y);screen.lineTo(x+d-5,y+9)
     screen.strokeStyle=disabled?ink:'#923819';screen.lineWidth=7;screen.stroke()
     screen.strokeStyle=disabled?'#91adc0':cream;screen.lineWidth=4.1;screen.stroke()
   }
 }
 return {draw,arrows,cache:create=>{layer=create}}
}

function createControls(c,s,art,{box,ring,line,label,gradient,clear}){
 const panel=instrumentPanel(c)
 const ink='#062236',mint='#6bf5d4',gold='#ffcd63',ice='#ebffff',red='#ff9985'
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
   if(key==='left'||key==='right'){
     panel.draw(key==='left'?'move':'aim',x,y,R/57)
     panel.draw(key==='left'?'moveKnob':'aimKnob',x,y)
     if(held)ring(x,y,R,null,k,3)
     label(key==='left'?'移动':'射击',x,y+R+10,12,ice,true)
   }else if(key==='dash'){
     panel.draw('dash',x,y)
     panel.arrows(x,y)
     if(held)ring(x,y,32,null,k,3)
     label('无敌冲刺',x,y+46,12,gold,true)
   }else{
     const gun=key!=='reload',half=gun?32.5:40
     panel.draw(gun?'slot':'reload',x,y)
     if(held)box(x-half,y-31,half*2,62,10,null,k,3)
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
   c.fillStyle=gradient(0,H,'#14658a','#03162e');c.fillRect(0,0,390,H)
   label('手机按键布局',195,top+32,19,ice,true)
   label('拖动按键调整位置，同类按键可拖到一起互换',195,top+72,13,'#bde8eb')
   for(const [id,text,x,y,w] of actions){
     const save=id==='save',on=grab?.action?.[0]===id
     box(x,y+2,w,40,13,ink,ink,2)
     box(x,y,w,40,12,on?gold:save?gradient(y,40,'#a6ffe4','#22cfbe'):gradient(y,40,'#19638a','#0c3753'),save?'#dcfff3':'#7ec5db',1.4)
     line(x+11,y+3,x+w*.42,y+3,save?'#ecffdd':'#a5e3eb',1.5)
     label(text,x+w/2,y+20,15,on||save?ink:ice,true)
   }
   const gap=start-top-183
   if(gap>80){
     const y=top+144+gap*.5,r=Math.min(67,gap*.43)
     panel.draw('move',195,y,r/57)
     c.save();c.translate(195,y);c.scale(r/52,r/52)
     art.diver(0,0,-Math.PI/2,s.clock,false,0,false,false);c.restore()
   }
   const hint=grab?.blocked?'此处会挡住其他按键':grab?.swap?'松手交换这两个按键':grab?.key?'松手放置按键':note||'下方区域可放置按键'
   label(hint,195,start-20,14,grab?.blocked?red:grab?.key||note?gold:mint,true)
   box(2,start,386,floor-start,16,'rgba(2,18,34,.58)','#4794b1',1.3)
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
 return {resize,layout,open,cancel,active,draw,down,motion,up,panel}
}
module.exports=createControls
module.exports.geometry=geometry
