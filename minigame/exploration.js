'use strict'
const {pos}=require('./channels')

// 按水道里程记录探索，平面上相邻的另一条航道不会被隔墙点亮。
module.exports=function createExploration(s,load,save){
 const sea=s.sea
 if(!sea)return null
 const key='survey'+s.level,parts=new Map(),segments=[],revealed=new Map()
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
 function rebuild(){
   segments.length=0;known=0;revealed.clear()
   for(const [e,{offset,n,step}] of parts){
     for(let i=0;i<n;){
       if(bits[offset+i]==='0'){i++;continue}
       const first=i
       while(i<n&&bits[offset+i]==='1')i++
       const a=first===0?e.a:pos(e,first*step)
       const b=i===n?e.b:pos(e,i*step)
       segments.push({a,b,kind:e.kind})
        // 按整条捷径的里程合并，走过拐角时不会在接缝重新起雾。
        if(e.cut){
          let spans=revealed.get(e.cut)
          if(!spans)revealed.set(e.cut,spans=[])
          const last=spans[spans.length-1],lo=e.offset+first*step,hi=e.offset+i*step
          if(last&&lo-last[1]<1e-6)last[1]=hi
          else spans.push([lo,hi])
        }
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
   if(!dirty)return
   save(key,layout+bits.join(''));last=s.clock;dirty=false
 }
 let px=Infinity,py=Infinity
 function visit(){
   if(dirty&&s.clock-last>=2)flush()
   const p=s.p
   if(Math.abs(p.x-px)+Math.abs(p.y-py)<5)return
   px=p.x;py=p.y
   const {edge:e,u}=sea.locate(p),{offset,n,step,gate}=parts.get(e)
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
