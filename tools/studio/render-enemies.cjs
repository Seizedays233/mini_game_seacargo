'use strict'
// 小怪重绘后运行 node tools/studio/render-enemies.cjs。创作台仅使用输出的透明 PNG。
const fs=require('node:fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const createSprites=require('../../minigame/sprites')
const {units}=require('../../minigame/voyage')
const teaArt=require('../../minigame/tea-art')
const {bosses}=require('../../minigame/tea-bosses')

// 取各自辨识度高的一帧。保留螃蟹举钳、鳐鱼倾身和乌贼连发中的姿势。
const poses=[
 {state:'rush'}, {state:'rush'}, {}, {state:'rush',angle:-1.34},
 {state:'burst',angle:Math.PI/2,rounds:5},
 ...Array(5),{angle:Math.PI/2},{angle:-.13}
]
function render([name,hp,r],type,size=420,pose=poses[type],pad=size*24/420,image){
 // 精英头像与图鉴共用原画比例。实战半径放大后也要让第一轮轮廓探测容得下整幅图。
 const model={x:0,y:0,type,hp,max:hp,r:type>=10?undefined:r,angle:type<5?-Math.PI/2:-.19,...pose}
 return portrait(name,size,pad,4,c=>createSprites(c,null,undefined,undefined,image).enemy(model,.18))
}
function teaBoss(id,size=420){
 const model={tea:id,big:id===17,x:0,y:0,phase:1,progress:1,state:'fight'}
 return portrait(bosses[id].name,size,size*18/420,1.8,c=>teaArt(c).boss(model,0))
}
function portrait(name,size,pad,zoom,paint){
 const canvas=createCanvas(size,size),c=canvas.getContext('2d')
 function draw(scale,x,y){
   c.clearRect(0,0,size,size)
   c.save();c.lineCap=c.lineJoin='round'
   c.translate(size/2,size/2);c.scale(scale,scale);c.translate(-x,-y)
   paint(c)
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
 const probe=size*zoom/420,b=draw(probe,0,0)
 const final=draw(probe*(size-2*pad)/b.span,b.x/probe,b.y/probe)
 if(Math.abs(final.x)>3||Math.abs(final.y)>3)throw Error('敌人图样未居中 '+name)
 return canvas.toBuffer('image/png')
}
module.exports={render,teaBoss}
async function main(){
 const sponge=await loadImage(path.join(__dirname,'../../minigame/art/echo-sponge.png'))
 const image=(file,done)=>done(file==='art/echo-sponge.png'?sponge:null)
 const images=units.map((unit,type)=>render(unit,type,420,poses[type],24,image))
 images.forEach((png,i)=>fs.writeFileSync(path.join(__dirname,'art','enemy'+i+'.png'),png))
 for(const id of Object.keys(bosses))fs.writeFileSync(path.join(__dirname,'art','boss'+id+'.png'),teaBoss(+id))
 console.log('已生成 '+images.length+' 张敌人图及 '+Object.keys(bosses).length+' 张茶街首领图')
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
