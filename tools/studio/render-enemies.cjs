'use strict'
// 小怪重绘后运行 node tools/studio/render-enemies.cjs。创作台仅使用输出的透明 PNG。
const fs=require('node:fs'),path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const createSprites=require('../../minigame/sprites')
const {units}=require('../../minigame/voyage')

// 取各自辨识度高的一帧。保留螃蟹举钳、鳐鱼倾身和乌贼连发中的姿势。
const poses=[
 {state:'rush'}, {state:'rush'}, {}, {state:'rush',angle:-1.34},
 {state:'burst',angle:Math.PI/2,rounds:5}
]
function render([name,hp,r],type,size=420,pose=poses[type],pad=size*24/420){
 const canvas=createCanvas(size,size),c=canvas.getContext('2d')
 const art=createSprites(c)
 const model={x:0,y:0,type,hp,max:hp,r,angle:type<5?-Math.PI/2:-.19,...pose}
 function draw(scale,x,y){
   c.clearRect(0,0,size,size)
   c.save();c.lineCap=c.lineJoin='round'
   c.translate(size/2,size/2);c.scale(scale,scale);c.translate(-x,-y)
   art.enemy(model,.18)
   c.restore()
   const pixels=c.getImageData(0,0,size,size).data
   let left=size,top=size,right=-1,bottom=-1
   for(let i=0;i<size*size;i++){
     if(!pixels[i*4+3])continue
     const u=i%size,v=Math.floor(i/size)
     left=Math.min(left,u);top=Math.min(top,v)
     right=Math.max(right,u);bottom=Math.max(bottom,v)
   }
   if(right<0)throw Error('未找到敌人图样 '+name)
   if(!left||!top||right===size-1||bottom===size-1)throw Error('敌人图样超出画布 '+name)
   return {x:(left+right+1-size)/2,y:(top+bottom+1-size)/2,span:Math.max(right-left,bottom-top)+1}
 }
 // 用实际轮廓计算构图，再按目标倍率直接重绘矢量图，避免缩放位图造成模糊。
 const probe=size*4/420,b=draw(probe,0,0)
 const final=draw(probe*(size-2*pad)/b.span,b.x/probe,b.y/probe)
 if(Math.abs(final.x)>3||Math.abs(final.y)>3)throw Error('敌人图样未居中 '+name)
 return canvas.toBuffer('image/png')
}
module.exports={render}
if(require.main===module){
 const images=units.map((unit,type)=>render(unit,type))
 images.forEach((png,i)=>fs.writeFileSync(path.join(__dirname,'art','enemy'+i+'.png'),png))
 console.log('已生成 '+images.length+' 张敌人图')
}
