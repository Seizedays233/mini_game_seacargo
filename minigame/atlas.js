'use strict'
const {progress}=require('./atlas-progress')
// 青屿海剖面坐标与创作台 ocean-atlas 的 site 对齐。detail 的每一点对应一个可玩的关卡。
// 同一地标有多关时沿画中的缆车、山脊展开，避免三个点压在同一座房子上。
const places=[
 {key:'harbor',name:'青屿港',mark:[14.3,12.1],depth:'0–200 米',points:[[12,14],[14,39],[12,65],[87,74],[92,18]]},
 {key:'trench',name:'万籁海沟',mark:[17.6,45],depth:'680–3,600 米',points:[[15,16],[78,23],[18.3,46.6],[74,65],[21,88]]},
 {key:'kiln',name:'窑山',mark:[77.5,31.8],depth:'360–795 米',points:[[12,76],[23,70],[33,61],[44,50],[55,43],[66,35],[77,27],[88,19]]}
]
const files={surface:'art/atlas-surface.jpg',qingyu:'art/atlas-qingyu.jpg',landmarks:'art/atlas-landmarks.png'}
for(const p of places)files[p.key]='art/atlas-'+p.key+'.jpg'
function create(load){
 // 航行、海图、明信片共用同一份解码结果。只在第一次打开时加载。
 let cache=null
 function image(key){
   if(!load||!files[key])return null
   if(!cache)cache=Object.create(null)
   if(!(key in cache)){
     const batch=cache
     batch[key]=null
     load(files[key],img=>{
       // 切走时尚未完成的解码，不能回填到下一次打开的海图。
       if(batch===cache)batch[key]=img||null
       else img?.close?.()
     })
   }
   return cache[key]
 }
 function release(){
   if(!cache)return
   for(const img of Object.values(cache))img?.close?.()
   cache=null
 }
 return {image,progress,places,release}
}
module.exports={create,files,places}
