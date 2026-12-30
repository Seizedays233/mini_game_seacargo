'use strict'
// node tools/atlas-transit-check.cjs。只读本地资源，所有进度留在本次测试的内存档案。
const assert=require('node:assert/strict')
const path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const create=require('../minigame/core')
const createTransit=require('../minigame/transit')
const {atlasTravel}=require('../minigame/docking')

function crossing(level,hz,skipAt){
 const store={'harbor-v1-open':level,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':127}
 const played=[],stopped=[]
 const s=create({read:k=>store[k],write:(k,v)=>store[k]=v,random:()=>.425,
   sound:k=>played.push(k),stopSound:k=>stopped.push(k)})
 s.begin();s.boss.state='dead';Object.assign(s.p,{x:s.goal.x,y:s.goal.y});s.tick(1/hz)
 assert.equal(s.mode,'win')
 assert.equal(s.unlocked,level+1)
 for(let t=0;t<hz*60;t++)s.tick(1/hz)
 played.length=0
 s.next()
 assert.equal(s.mode,'transit')
 assert.equal(s.level,level+1)
 const saved={...store},seconds=skipAt??atlasTravel.duration
 for(let i=0;i<Math.round(hz*seconds);i++){
   assert.equal(s.mode,'transit')
   s.tick(1/hz)
 }
 if(skipAt!==undefined)s.skipTransit()
 assert.equal(s.mode,'ready')
 assert.deepEqual([s.dock.photoIntro,s.dock.introAge,s.air,s.elapsed],[0,0,100,0])
 assert.deepEqual(store,saved)
 assert.deepEqual(played.filter(k=>k==='subVoyage'),seconds>atlasTravel.depart?['subVoyage']:[])
 assert.deepEqual(stopped,seconds>atlasTravel.depart&&seconds<atlasTravel.arrive?['subVoyage']:[])
 s.reset(level+1)
 assert.equal(s.mode,'ready','直接选关不重播跨章航线')
}
async function check(){
 for(const level of [4,9])for(const hz of [30,60,120])for(const skip of [0,1.6,3.8,undefined])crossing(level,hz,skip)
 const images={}
 for(const id of ['harbor','trench','kiln','qingyu']){
   images[id]=await loadImage(path.join(__dirname,'../minigame/art/atlas-'+id+'.jpg'))
 }
 for(const h of [568,844]){
   const c=createCanvas(390,h).getContext('2d'),draw=createTransit(c),labels=[],seen=[]
   c.fillText=text=>labels.push(text)
   const paint=c.drawImage.bind(c)
   c.drawImage=(img,...args)=>{seen.push(img);paint(img,...args)}
   for(const [level,from,to,start,end] of [[5,'harbor','trench',0,680],[10,'trench','kiln',3600,795]]){
     for(const [transit,id,depth] of [[0,from,start],[.5,'qingyu'],[.95,to,end]]){
       draw({level,transit},390,h,24,12,{image:key=>images[key]})
       assert.equal(seen.at(-1),images[id])
       if(depth!=null)assert(labels.at(-1).endsWith('水深 '+depth+' 米'))
       assert.equal(c.globalAlpha,1)
       draw({level,transit},390,h,24,12,{image:()=>null})
     }
   }
 }
 console.log('PASS 两次跨章航行、自然到达及跳过音效、剧情和存档、选关、两种屏高及缺图降级')
}
check().catch(error=>{console.error(error);process.exitCode=1})
