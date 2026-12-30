'use strict'
// node tools/coast-check.cjs
const assert=require('node:assert/strict')
const path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const createCoast=require('../minigame/coast')
const createSeascape=require('../minigame/seascape')
const {chart}=require('../minigame/channels')
const {chapterOf,stageCount}=require('../minigame/chapters')
const {pens}=require('../minigame/relic-art')
const battle=require('../minigame/boss-view')
const deepArt=require('../minigame/deep-art')
const createCabin=require('../minigame/cabin')
const trench=require('../minigame/trench-scene')
const kiln=require('../minigame/kiln-scene')
const W=390,H=682

async function checkSponge(){
 const file='art/echo-sponge.png',atlas=await loadImage(path.join(__dirname,'../minigame',file))
 function renderer(inTrench,load){
   const c=createCanvas(192,64).getContext('2d')
   const {enemy}=deepArt(c,null,()=>inTrench,load)
   return (state='idle',angle=0,flash=0)=>{
     c.clearRect(0,0,192,64)
     enemy({type:9,x:96,y:32,angle,state,wait:.32,flash,r:15},.3)
     // 单独看海绵本体，不让瞄准线使两张相同的敌人贴图通过检查。
     for(const side of [-1,1]){
       const line=c.getImageData(side>0?132:12,30,48,4).data
       assert.equal(line.some(v=>v>0),state==='echo'&&side*Math.cos(angle)>0,'回声预警方向错误')
     }
     return Buffer.from(c.getImageData(78,14,36,36).data)
   }
 }
 const base=renderer(false)()
 for(const inTrench of [true,false]){
   const pending=[]
   const draw=renderer(inTrench,(name,done)=>{assert.equal(name,file);pending.push(done)})
   assert.equal(pending.length,0)
   assert.ok(draw().equals(base)&&draw().equals(base),'解码期间应保留海绵造型')
   pending[0](atlas)
   const idle=draw()
   assert.ok(!idle.equals(base)&&!idle.equals(draw('echo'))&&!idle.equals(draw('idle',0,.05)))
   draw('echo',Math.PI)
   assert.equal(pending.length,1,'拟声海绵不可逐帧重复加载')
 }
 const broken=renderer(false,(_,done)=>done(null))
 assert.ok(broken().equals(base)&&broken('echo').equals(renderer(false)('echo')))
}

async function run(){
 await checkSponge()
 const art=new Map()
 for(const file of createCoast.files)art.set(file,await loadImage(path.join(__dirname,'../minigame',file)))
 const requested=[]
 const image=(file,done)=>{requested.push(file);done(art.get(file))}
 let paints=0,layers=0
 function layer(){
   const buf=createCanvas(300,150),ctx=buf.getContext('2d'),transform=ctx.setTransform
   layers++
   ctx.setTransform=function(...args){paints++;return transform.apply(this,args)}
   return buf
 }
 function setup(makeCanvas,loader=image,roomCanvas=makeCanvas){
   const c=createCanvas(W,H).getContext('2d'),coast=createCoast(c,loader,makeCanvas)
   const cabin=createCabin(c,makeCanvas,coast)
   function station(id,angle=-Math.PI/2,q=1,start=false){
     c.clearRect(0,0,W,H)
     cabin(W/2,H/2,angle,start,3,start,id,q)
     return Buffer.from(c.getImageData(W/2-146,H/2-146,292,292).data)
   }
   const draw=createSeascape(c,makeCanvas,coast)
   const room=battle(c,{...pens(c),layer:roomCanvas,gradient(y,h,u,v){
     const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,u);g.addColorStop(1,v);return g
   }})
   function arena(id,gate=1,t=3){
     c.clearRect(0,0,W,H);c.save();c.translate(W/2,H/2)
     if(id<10)coast.arena({deep:id,halfX:186,halfY:197},t)
     else room.floor({tea:id,big:id===17,halfX:180,halfY:200,cx:0,cy:0,dir:1,
       active:true,gate,doorTime:gate===1?2.4:.42,state:'fight',spawn:6},t,coast.ready(id)?coast:null)
     c.restore()
     const data=Buffer.from(c.getImageData(0,0,W,H).data)
     assert.equal(data[4*(W*H/2+W/2)+3],255,'首领区域中心不可透明')
     return data
   }
   return {coast,station,arena,render(s,x,y){
     const left=x-W/2,top=y-H/2
     c.clearRect(0,0,W,H)
     c.save();c.translate(-left,-top)
     if(s.sea)draw(s,left,top,W,H,3)
     else coast.pier(left,top,W,H,3)
     c.restore()
     const data=Buffer.from(c.getImageData(0,0,W,H).data)
     for(let i=3;i<data.length;i+=4*13)assert.ok(data[i]>=248,'水层出现透明接缝')
     return data
   }}
 }
 const cached=setup(layer),direct=setup(),fallback=setup(()=>null)
 assert.equal(cached.coast.ready(stageCount),false)
 assert.equal(cached.coast.ready(-1),false)
 assert.equal(requested.length,0)
 for(const i of [0,5,10])assert.equal(createCoast({},null).ready(i),false)
 for(const view of [cached,direct,fallback])assert.ok(view.coast.ready(0))
 const tutorial={level:0}
 assert.ok(cached.render(tutorial,195,490).equals(direct.render(tutorial,195,490)))
 const harborSheet=art.get('art/harbor-stations.png'),deepSheet=art.get('art/trench-stations.png')
 const kilnSheet=art.get('art/kiln-stations.png'),arenaSheet=art.get(kiln.files[4])
 assert.ok(harborSheet&&deepSheet&&kilnSheet&&arenaSheet)
 for(let level=0;level<stageCount;level++){
   const s={level,startY:943,walls:[]}
   s.sea=level===0?chart(s,{path:[[0,0],[0,-740,124],[440,-740,104]],halls:[[1,132]],cuts:[],branches:[]}):chart(s)
   s.p=s.sea.at(285)
   const {x,y}=s.p
   const kind={6:'vents',7:'cables',8:'currents',14:'currents',15:'vents',16:'vents',17:'vents'}[level]
   if(kind){
     s.elapsed=1
     s.sea.zones=[{kind,x,y,side:1,axis:s.sea.section(285),phase:time=>time,taut:()=>true}]
   }
   const a=direct.render(s,x,y),b=cached.render(s,x,y)
   assert.ok(a.equals(fallback.render(s,x,y)))
   const chapter=chapterOf(level)
   assert.equal(cached.coast.stations,chapter===0?harborSheet:null)
   assert.equal(cached.coast.trenchStations,chapter===1?deepSheet:null)
   assert.equal(cached.coast.kilnStations,chapter===2?kilnSheet:null)
   assert.equal(layers,chapter+1,'章内切关复用离屏画布，跨章换用新图集')
   if(level===9)assert.ok(!direct.arena(7).equals(direct.arena(9)),'井底与绞索首领场地应有独立背景')
   let diff=0
   for(let n=0;n<a.length;n++)diff+=Math.abs(a[n]-b[n])
   assert.ok(diff/a.length<4,'缓存与正常绘制的差异过大 '+(diff/a.length).toFixed(2))
   const count=paints
   if(kind){
     // 只推进机关时钟，水层和镜头不动，确认预警和喷发没有一起烘进缓存。
     s.elapsed=3.2
     assert.ok(!b.equals(cached.render(s,x,y)),'机关没有逐帧绘制 '+kind)
     assert.equal(paints,count,'机关更新不应重绘整片礁岸')
   }
   cached.render(s,x+30,y-12)
   assert.equal(paints,count,'镜头小幅移动不应重绘礁岸')
   cached.render(s,x+132,y-80)
   assert.equal(paints,count+1,'镜头离开留边后需更新')
   if(s.sea.cuts.length){
     const cut=s.sea.cuts[0]
     s.p=cut.at(cut.len*.22)
     const k=cached.render(s,s.p.x,s.p.y)
     s.exploration={knownCut:route=>route===cut?[[0,cut.len]]:[]}
     const shown=cached.render(s,s.p.x,s.p.y)
     assert.ok(!shown.equals(k),'探索进度改变后水道必须更新')
     const known=paints
     const {x,y}=s.p
     s.p=s.sea.at(285)
     assert.ok(cached.render(s,x,y).equals(shown),'离开探索过的捷径后不可重新盖雾')
     assert.equal(paints,known,'完整揭雾后离开捷径不应重绘同一画面')
   }
 }
 for(const file of createCoast.files)assert.equal(requested.filter(f=>f===file).length,3,'同一个实例只解码一次 '+file)

 // 首领封场时复用底图，灯光与门仍需逐帧变化。往返两间房不能复用错贴图。
 const missing=setup(null,null)
 assert.ok(!direct.arena(13).equals(direct.arena(17)),'寄存处与茶楼应有独立背景')
 const firstRoom=cached.arena(13)
 for(const id of [13,17]){
   const floor=cached.arena(id)
   assert.ok(!direct.arena(id).equals(missing.arena(id)),'首领房未使用窑山贴图 '+id)
   assert.ok(!floor.equals(cached.arena(id,.4)),'首领闸门停在原位 '+id)
   assert.ok(!floor.equals(cached.arena(id,1,4.2)),'首领房灯光停止 '+id)
 }
 assert.ok(firstRoom.equals(cached.arena(13)),'切换首领房后复用了错误的房间贴图')

 // 连续切换三章，模拟上一章和上次同章的异步请求晚到。
 const pending=[]
 const delayed=setup(null,(file,done)=>pending.push({file,done}),createCanvas)
 function finish(rows){for(const {file,done} of rows)done(art.get(file))}
 const stale=[0,5,10].map(level=>{
   assert.equal(delayed.coast.ready(level),false)
   return pending.splice(0)
 })
 assert.equal(delayed.coast.ready(0),false)
 finish(stale[0])
 assert.equal(delayed.coast.ready(0),false,'旧港区请求不可写入新一轮加载')
 assert.ok(!delayed.coast.stations)
 finish(pending.splice(0))
 assert.equal(delayed.coast.ready(0),true)
 assert.equal(delayed.coast.stations,harborSheet)
 for(const [level,files,key,sheet,first,end] of [
   [5,trench.files,'trenchStations',deepSheet,6,12],
   [10,kiln.files,'kilnStations',kilnSheet,12,21]
 ]){
   assert.equal(delayed.coast.ready(level),false)
   finish(stale[chapterOf(level)])
   assert.equal(delayed.coast.ready(level),false,'过期请求不可写入新一轮加载')
   assert.ok(!delayed.coast.stations&&!delayed.coast.trenchStations&&!delayed.coast.kilnStations)
   assert.deepEqual(pending.map(p=>p.file).sort(),[...files].sort())

   // 水层和岩岸先到，舱体未到时仍有备用舱门。
   const s={level,startY:943,walls:[]}
   s.sea=chart(s);s.p=s.sea.at(285)
   const {x,y}=s.p,original=missing.render(s,x,y)
   assert.ok(delayed.render(s,x,y).equals(original),'等待贴图时应回退到矢量绘制')
   finish(pending.filter(p=>files.indexOf(p.file)<3))
   assert.ok(delayed.coast.ready(level))
   const full=direct.render(s,x,y)
   assert.ok(delayed.render(s,x,y).equals(full)&&!original.equals(full))
   assert.ok(delayed.station(first).equals(missing.station(first)))
   if(level===10){
     assert.ok(delayed.arena(17).equals(setup(null,null,createCanvas).arena(17)),'首领房底图未到时需要备用场景')
     finish(pending.filter(p=>art.get(p.file)===arenaSheet))
     assert.ok(delayed.arena(17).equals(cached.arena(17)),'首领房贴图解码后仍沿用旧场景')
   }
   finish(pending.splice(0).filter(p=>art.get(p.file)===sheet))
   assert.equal(delayed.coast[key],sheet)
   for(let id=first;id<end;id++)for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
     for(const start of [false,true]){
       const open=delayed.station(id,angle,1,start)
       assert.ok(!open.equals(missing.station(id,angle,1,start)),'舱体没有使用贴图 '+id)
       assert.ok(!open.equals(delayed.station(id,angle,0,start)),'舱门开关画面相同 '+id)
     }
   }
   // 某张图解码失败时，保住其余可独立使用的资源，且不重复发起加载。
   for(const file of files){
     let attempts=0
     const broken=setup(null,(name,done)=>{
       if(name!==file)return done(art.get(name))
       attempts++;done({width:0,height:0})
     })
     const lostCabin=art.get(file)===sheet,lostArena=art.get(file)===arenaSheet
     const hasCoast=lostCabin||lostArena
     assert.equal(broken.coast.ready(level),hasCoast,file)
     assert.ok(broken.render(s,x,y).equals(hasCoast?full:original))
     assert.ok(broken.station(first).equals((lostCabin?missing:direct).station(first)))
     if(level===10&&hasCoast)assert.ok(broken.arena(13).equals((lostArena?missing:direct).arena(13)))
     assert.equal(attempts,1)
   }
 }
 assert.equal(delayed.coast.ready(stageCount),false)
 assert.ok(!delayed.coast.trenchStations&&!delayed.coast.stations&&!delayed.coast.kilnStations&&!delayed.coast.kilnArena)
 console.log('PASS 拟声海绵与回声预警、三章十八关、教学直道、跨章换图、过期回调、解码失败、海沟与窑山十五站四向开合、机关、四间首领房、缓存与探索揭雾')
}
run().catch(e=>{console.error(e);process.exitCode=1})
