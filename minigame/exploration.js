'use strict'
const {pos,cutView}=require('./channels')

// 每条捷径都用从入口起算的里程。只合并相接的视野，两头都看过时仍保留中间的未知区。
function reveal(spans,lo,hi){
 if(hi<=lo)return false
 let i=0
 while(i<spans.length&&spans[i][1]<lo-1e-6)i++
 if(i<spans.length&&spans[i][0]<=lo&&spans[i][1]>=hi)return false
 let j=i
 while(j<spans.length&&spans[j][0]<=hi+1e-6){
   lo=Math.min(lo,spans[j][0]);hi=Math.max(hi,spans[j][1]);j++
 }
 spans.splice(i,j-i,[lo,hi])
 return true
}

// 按水道里程记录探索，平面上相邻的另一条航道不会被隔墙点亮。
module.exports=function createExploration(s,load,save){
 const sea=s.sea
 if(!sea)return null
 const key='survey'+s.level,parts=new Map(),segments=[]
 const viewKey='waterView'+s.level,revealed=new Map(sea.cuts.map(cut=>[cut,[]]))
 let viewDirty=false
 let count=0,total=0,known=0,dirty=false,last=s.clock
 const layout=sea.edges.map(e=>{
   const n=Math.ceil(e.len/36)
   const gate=e.kind==='cut'?s.walls.find(w=>w.axis===e):null
   parts.set(e,{offset:count,n,step:e.len/n,gate})
   count+=n;total+=e.len
   return [e.kind[0],Math.round(e.a.x-sea.start.x),Math.round(e.a.y-sea.start.y),
     Math.round(e.b.x-sea.start.x),Math.round(e.b.y-sea.start.y),n].join(',')
 }).join(';')+'|'
 // 只有几何布局相同才复用。旧邮戳、通关和藏品均不代表探过整张图。
 const raw=load(key),stored=typeof raw==='string'&&raw.startsWith(layout)?raw.slice(layout.length):''
 const bits=stored.length===count&&/^[01]+$/.test(stored)?stored.split(''):'0'.repeat(count).split('')
 // 本机记住看见过的地形。地图脚印和云端探索率仍只取原来的 survey。
 const view=load(viewKey)
 if(typeof view==='string'&&view.startsWith(layout)){
   try{
     const saved=JSON.parse(view.slice(layout.length))
     sea.cuts.forEach((cut,i)=>{
       if(!Array.isArray(saved?.[i]))return
       for(const pair of saved[i]){
         if(!Array.isArray(pair))continue
         const [lo,hi]=pair
         if(Number.isFinite(lo)&&Number.isFinite(hi)&&lo>=0&&hi<=cut.len)reveal(revealed.get(cut),lo,hi)
       }
     })
   }catch(_){} // 旧档或损坏的本机记录仍可从脚印恢复。
 }
 function rebuild(){
   segments.length=0;known=0
   for(const [e,{offset,n,step}] of parts){
     for(let i=0;i<n;){
       if(bits[offset+i]==='0'){i++;continue}
       const first=i
       while(i<n&&bits[offset+i]==='1')i++
       const a=first===0?e.a:pos(e,first*step)
       const b=i===n?e.b:pos(e,i*step)
       segments.push({a,b,kind:e.kind})
       if(e.cut)reveal(revealed.get(e.cut),e.offset+first*step,e.offset+i*step)
       known+=(i-first)*step
     }
   }
 }
 // 合并其他设备已探索的区段，同时保留当前航程中还没写盘的足迹。
 function importSurvey(){
   const raw=load(key)
   if(typeof raw!=='string'||!raw.startsWith(layout)||raw.length!==layout.length+count)return
   let changed=false
   for(let i=0;i<count;i++)if(raw[layout.length+i]==='1'&&bits[i]==='0'){bits[i]='1';changed=true}
   if(changed)rebuild()
 }
 function flush(){
   if(!dirty&&!viewDirty)return
   if(dirty)save(key,layout+bits.join(''))
   if(viewDirty)save(viewKey,layout+JSON.stringify(sea.cuts.map(cut=>revealed.get(cut))))
   last=s.clock;dirty=viewDirty=false
 }
 let px=Infinity,py=Infinity,vx=Infinity,vy=Infinity
 function visit(){
   if((dirty||viewDirty)&&s.clock-last>=2)flush()
   const p=s.p
   if(p.x===vx&&p.y===vy)return
   vx=p.x;vy=p.y
   const loc=sea.locate(p)
   // 实景会越过弯道，也能从主路望见岔口。即使没达到记入地图的距离，已见水道也不收回。
   for(const cut of sea.cuts){
     const spans=revealed.get(cut)
     if(spans.length===1&&spans[0][0]===0&&spans[0][1]>=cut.len)continue
     for(const [lo,hi] of cutView(s,cut,loc))if(reveal(spans,lo,hi))viewDirty=true
   }
   if(Math.abs(p.x-px)+Math.abs(p.y-py)<5)return
   px=p.x;py=p.y
   const {edge:e,u}=loc,{offset,n,step,gate}=parts.get(e)
   // 在岔口擦边经过不算走进分支。留一小段视距，使转弯时水道连续。
   const path=e.cut||e.branch
   const enter=Math.min(path&&e.a===path.a?108:64,e.len*.4)
   const exit=Math.min(path&&e.b===path.b&&path.loop?108:64,e.len*.4)
   if(e.a!==sea.start&&u<enter&&bits[offset]==='0')return
   if(e.b!==sea.end&&!(e.branch&&e.b===e.branch.room)&&u>e.len-exit&&bits[offset+n-1]==='0')return
   let from=Math.max(0,Math.floor((u-118)/step)),to=Math.min(n,Math.ceil((u+118)/step))
   // 从任一侧接近完整拦网时，视距止于网前，已记录的另一侧仍然保留。
   if(gate&&!gate.gone){
     const stop=(gate.x-e.a.x)*e.ux+(gate.y-e.a.y)*e.uy
     if(u<stop)to=Math.min(to,Math.floor(stop/step))
     else from=Math.max(from,Math.ceil(stop/step))
   }
   let changed=false
   for(let i=offset+from;i<offset+to;i++){
     if(bits[i]==='0'){bits[i]='1';changed=true}
   }
   if(changed){dirty=true;rebuild()}
 }
 rebuild();visit()
 return {segments,visit,flush,importSurvey,knownCut:cut=>revealed.get(cut),
   percent:()=>Math.min(100,Math.floor(100*known/total+1e-6))}
}
