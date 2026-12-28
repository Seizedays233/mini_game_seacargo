'use strict'
// 修改游戏的藏品画法后，在有 @napi-rs/canvas 的开发环境运行 node tools/studio/render-relics.cjs。
// 生成静态图后，创作台和游戏都不需要这个依赖。
const fs=require('node:fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {albums}=require('../../minigame/collection')
const collectionView=require('../../minigame/collection-view')
const files=require('../../minigame/cinema/files')

function render(key,size=420,shot5){
 if(key==='photo5'&&!shot5)throw Error('缺少第二章尾声的最后一张照片')
 const canvas=createCanvas(size,size),c=canvas.getContext('2d')
 c.lineJoin=c.lineCap='round'
 const paint=(fill,stroke,width=1)=>{
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 }
 const ui={
   shot5:()=>shot5,
   box(x,y,w,h,r,...args){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));paint(...args)},
   ring(x,y,r,...args){c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(...args)},
   line(x,y,u,v,...args){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,...args)}
 }
 collectionView(c,{},ui).badge(size/2,size/2,key,size/38)
 const pixels=c.getImageData(0,0,size,size).data
 let count=0
 for(let i=0;i<size*size;i++){
   if(!pixels[i*4+3])continue
   const x=i%size,y=Math.floor(i/size)
   if(!x||!y||x===size-1||y===size-1)throw Error('藏品图样超出画布 '+key)
   count++
 }
 if(!count)throw Error('未找到藏品图样 '+key)
 return canvas.toBuffer('image/png')
}
async function main(){
 const shot5=await loadImage(path.join(__dirname,'../../minigame',files.shot5))
 const images=new Map()
 for(const {icon} of albums.flat()){
   const name='relic'+icon.toLowerCase()
   if(!/^relic[a-z]+\d*$/.test(name)||images.has(name))throw Error('藏品图名错误或重复 '+name)
   images.set(name,render(icon,420,shot5))
 }
 for(const [name,png] of images)fs.writeFileSync(path.join(__dirname,'art',name+'.png'),png)
 console.log('已生成 '+images.size+' 张藏品图')
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1})
module.exports={render}
