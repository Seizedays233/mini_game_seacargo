'use strict'
// node tools/intro-movie.cjs [画面.mp4]  或  node tools/intro-movie.cjs --frame 秒数 > 预览.png
// 仅渲染无声画面。输入是本地原画与微信小游戏同一组绘制模块，不播放网页、读存档或依赖实时时钟。
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process')
const {once}=require('node:events')
const {intro}=require('../minigame/photo-story')
const root=path.resolve(__dirname,'..'),game=path.join(root,'minigame')
const width=1080,height=1920,fps=30,seconds=48
const durations=intro.map((row,i)=>i===0?4.75:i===intro.length-1?3.5:row.seconds)
const starts=[0]
for(const duration of durations)starts.push(Math.round(100*(starts.at(-1)+duration))/100)
if(starts.at(-1)!==seconds-2)throw Error('开场对白长度变动，请同步调整画面与音轨时间。')
const modules=['studio-copy','photo-story','voice','trench-actors','photo-art','dive-memory','commission']
const picture=path.join(root,'测试','第二章开场_对白画面.mp4')
function sources(){
 const js=modules.map(name=>{
   const code=fs.readFileSync(path.join(game,name+'.js'),'utf8')
   return "local['./"+name+"']=(function(module,require){\n"+code+"\nreturn module.exports\n})({},key=>local[key])"
 }).join(';\n')
 const data=JSON.stringify({copy:require('../minigame/studio-data.json').copy||{}}).replace(/</g,'\\u003c')
 return 'const local={"./studio-data":'+data+'};\n'+js+';\nwindow.commission=local["./commission"]'
}
function art(){
 return Object.fromEntries(['commission','receiver','title'].map(id=>{
   const type=id==='title'?'png':'jpg'
   const data=fs.readFileSync(path.join(game,'art',id+'.'+type)).toString('base64')
   return [id,'data:image/'+(type==='jpg'?'jpeg':type)+';base64,'+data]
 }))
}
async function setup({width,height,art,starts}){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 const assets={}
 await Promise.all(Object.entries(art).map(async([key,src])=>{
   const image=new Image();image.src=src;await image.decode();assets[key]=image
 }))
 await document.fonts.ready
 const W=390,H=height/width*W,TAU=Math.PI*2
 const ease=(a,b,v)=>{const q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q)}
 const rand=n=>{const v=Math.sin(31.51*n+23.1)*37771;return v-Math.floor(v)}
 function label(text,x,y,size,k,bold=false,align='center'){
   c.font=(bold?'bold ':'')+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
   c.textAlign=align;c.textBaseline='middle';c.fillStyle=k;c.fillText(String(text),x,y)
 }
 function box(x,y,w,h,r,f,k,l=1){
   c.beginPath();c.roundRect(x,y,w,h,r)
   if(f){c.fillStyle=f;c.fill()}if(k){c.strokeStyle=k;c.lineWidth=l;c.stroke()}
 }
 function disk(x,y,r,f,k,l=1){
   c.beginPath();c.arc(x,y,r,0,TAU)
   if(f){c.fillStyle=f;c.fill()}if(k){c.strokeStyle=k;c.lineWidth=l;c.stroke()}
 }
 function line(x,y,u,v,k,l=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=l;c.stroke()
 }
 function endCard(t){
   const fade=ease(0,.29,t),text=ease(.14,.49,t)
   c.save();c.globalAlpha=fade
   const sea=c.createLinearGradient(0,0,0,H)
   sea.addColorStop(0,'#0a7e9d');sea.addColorStop(.31,'#064376');sea.addColorStop(.62,'#08294c');sea.addColorStop(1,'#020f27')
   c.fillStyle=sea;c.fillRect(0,0,W,H)
   const sun=c.createRadialGradient(232,-10,0,232,-10,327)
   sun.addColorStop(0,'rgba(153,255,246,.77)');sun.addColorStop(.37,'rgba(41,199,212,.28)');sun.addColorStop(1,'rgba(31,164,247,0)')
   c.fillStyle=sun;c.fillRect(0,0,W,H)
   for(let i=0;i<11;i++){
     const x=10+43*i+9*Math.sin(.8*t+i*17),w=8+rand(i)*30
     const g=c.createLinearGradient(0,0,0,460)
     g.addColorStop(0,'rgba(177,255,242,'+(.08+rand(i+3)*.11)+')');g.addColorStop(1,'rgba(74,210,255,0)')
     c.beginPath();c.moveTo(x,-1);c.lineTo(x+w,-1);c.lineTo(x*1.65+w*3-262,465);c.lineTo(x*1.65-262,465);c.closePath()
     c.fillStyle=g;c.fill()
   }
   for(let i=0;i<80;i++){
     const x=rand(i+80)*429-20+Math.sin(i+t)*7,y=rand(i+12)**3*46
     line(x,y,x+rand(i+23)*36,y,'rgba(173,255,253,.20)',.6+rand(i+51))
   }
   // 两侧的岩脊留出向深处延伸的负空间。
   for(const s of [-1,1]){
     c.save();c.translate(s<0?0:W,0);c.scale(-s,1)
     for(let i=0;i<3;i++){
       const y=H-208+i*54+21*s,m=99+i*8
       c.beginPath();c.moveTo(-3,y-36);c.lineTo(18,y-17);c.lineTo(29,y+16)
       c.lineTo(65,y+26);c.lineTo(79,y+60);c.lineTo(m+7,y+65)
       c.quadraticCurveTo(101,y+134,190,y+156);c.lineTo(204,H+2);c.lineTo(-3,H+2);c.closePath()
       c.fillStyle=['#0c3760','#062442','#041431'][i];c.fill()
       for(let k=0;k<8;k++){
         const u=54+k*4,v=y+46+8*Math.sin(k*4),q=-12+rand(k+i)*24
         c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u-15,v-31,u+q,v-42-rand(k)*22)
         c.strokeStyle=['#0c4166','#092849','#061b36'][i];c.lineWidth=3;c.stroke()
       }
     }
     c.restore()
   }
   for(let j=0;j<83;j++){
     const x=5+rand(j)*380+3*Math.sin(j*333+t*2),y=H-((rand(j+17)*H+t*(12+rand(j)*25))%H)
     if(j%7===0){
       const r=2.1+rand(j)*5
       disk(x,y,r,'rgba(97,197,224,.15)','rgba(168,246,255,.43)',.7)
       disk(x-r*.34,y-r*.48,r*.21,'#c1fcff')
     }else disk(x,y,.5+rand(j+27)*1.2,'rgba(185,250,255,.5)')
   }
   c.globalAlpha=fade
   const logo=326-10*(1-ease(.04,.81,t)),cy=H*.443+10*(1-ease(0,.57,t))
   c.save();c.shadowColor='#031633';c.shadowBlur=23;c.shadowOffsetY=12
   c.drawImage(assets.title,(W-logo)*.5,cy-logo/6,logo,logo/3);c.restore()
   c.globalAlpha=text
   const y=H*.59+6*(1-text)
   label('第二章　海沟里的摄影师',W/2,y,18,'#f2fff6',true)
   for(const s of [-1,1]){
     const x=W/2+s*114
     line(x,y,x+s*34,y,'#80e6ee',1)
     c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#ffda68';c.fillRect(-2,-2,4,4);c.restore()
   }
   c.restore()
 }
 window.frame=(time,png)=>{
   c.setTransform(width/W,0,0,width/W,0,0)
   c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';c.imageSmoothingQuality='high'
   const tail=time-starts.at(-1)
   if(tail<.31){
     let i=0
     while(i<starts.length-2&&time>=starts[i+1])i++
     window.commission(c,H,0,0,{box,label},{photoIntro:i,introAge:time-starts[i],autoIntro:true,cinematic:true},assets)
   }
   if(tail>=0)endCard(tail)
   if(tail>1.63){
     c.fillStyle='rgba(1,9,27,'+ease(1.63,1.96,tail)+')';c.fillRect(0,0,W,H)
   }
   return canvas.toDataURL(png?'image/png':'image/jpeg',.98).split(',')[1]
 }
}
async function render(output,time){
 const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true})
 try{
   const page=await browser.newPage({viewport:{width,height}})
   await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body></body></html>')
   await page.addScriptTag({content:sources()})
   await page.evaluate(setup,{width,height,art:art(),starts})
   const frame=async(t,png=false)=>Buffer.from(await page.evaluate(([t,png])=>window.frame(t,png),[t,png]),'base64')
   if(time!=null){
     if(!Number.isFinite(time)||time<0||time>=seconds)throw Error('秒数应大于等于 0 且小于 48')
     process.stdout.write(await frame(time,true));return
   }
   fs.mkdirSync(path.dirname(output),{recursive:true})
   const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
     '-an','-c:v','libx264','-threads','5','-preset','fast','-crf','17.5','-maxrate','3600k','-bufsize','5600k',
     '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709','-pix_fmt','yuv420p',
     // Chrome 导出的 JPEG 带 ICC，明确写入 H.264 码流标签，避免转封装时丢失色域和传递函数。
     '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
     '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
     '-movflags','+faststart',output],
     {windowsHide:true,stdio:['pipe','ignore','inherit']})
   const done=once(ff,'close')
   let pipeError
   ff.stdin.on('error',e=>{pipeError=e})
   try{
     for(let n=0;n<fps*seconds;n++){
       const data=await frame(n/fps)
       if(pipeError)throw pipeError
       if(!ff.stdin.write(data))await once(ff.stdin,'drain')
       if(n%150===0)console.log('已渲染',n/fps,'秒')
     }
   }finally{ff.stdin.end()}
   if((await done)[0]!==0)throw Error('ffmpeg 编码失败')
   const bytes=fs.statSync(output).size
   if(bytes>24000000)throw Error('输出超过 24 MB')
   console.log(output,bytes,'bytes',fps*seconds,'frames')
 }finally{await browser.close()}
}
if(require.main===module){
 const arg=process.argv[2],preview=arg==='--frame'
 const output=arg&&!preview?path.resolve(arg):picture
 render(output,preview?Number(process.argv[3]):null).catch(e=>{console.error(e);process.exitCode=1})
}
module.exports={starts,durations,seconds,width,height,fps,picture}
