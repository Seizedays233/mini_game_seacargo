const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const brand=require('../minigame/brand')
const base=path.resolve('index.html'),url=process.env.SEA_URL||pathToFileURL(base).href
function trackArt(){
 const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage,fill=ctx.fillText
 window.drawnArt=new Set()
 window.drawnLabels=new Map()
 ctx.fillText=function(text,x,y,...args){
   if(this.canvas===document.querySelector('main canvas')){
     const offset=this.textAlign==='left'?this.measureText(text).width/2:0
     const point=this.getTransform().transformPoint({x:x+offset,y})
     window.drawnLabels.set(text,[point.x/this.canvas.width,point.y/this.canvas.height])
   }
   return fill.call(this,text,x,y,...args)
 }
 ctx.drawImage=function(img,...args){
   const result=draw.call(this,img,...args)
   window.drawnArt.add(img.width)
   return result
 }
}
const titleWidth=fs.readFileSync(path.join(__dirname,'../minigame',brand.files.title)).readUInt32BE(16)
const loaded=width=>window.drawnArt.has(width)&&window.drawnArt.has(828)
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 try{
  for(const [width,height] of [[320,568],[393,852],[430,932]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1})
   await p.addInitScript(trackArt)
   p.on('pageerror',err=>errors.push(err.message));p.on('console',m=>{if(m.type()==='error'&& !m.text().includes('404'))errors.push(m.text())})
   await p.goto(url);assert((await p.title()).startsWith(brand.name))
   assert.equal(await p.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content'),brand.shortName)
   await p.waitForFunction(loaded,titleWidth,{timeout:5000})
   const box=await p.locator('main canvas').boundingBox()
   assert(box.width<=width+1&&box.height<=height+1)
   const see=text=>p.waitForFunction(t=>drawnLabels.has(t),text,{timeout:5000})
   const tap=async text=>{
     await see(text)
     const [x,y]=await p.evaluate(t=>drawnLabels.get(t),text)
     await p.touchscreen.tap(box.x+x*box.width,box.y+y*box.height)
   }
   // 普通试玩从未授权的新账号进入。验证首屏门槛、模拟登录、逐关解锁以及首次教学。
   await tap('本机模拟登录')
   await see('请先勾选同意隐私保护指引')
   assert.equal(await p.evaluate(()=>localStorage.getItem('seacargo-play-harbor-account-auto')),null)
   await tap('我已阅读并同意')
   await tap('本机模拟登录')
   await see('跳过  ›')
   assert.equal(await p.evaluate(()=>drawnLabels.has('选择关卡')||drawnLabels.has('开启新手教学')),false,'首登应先放剧情')
   assert.equal(await p.evaluate(()=>localStorage.getItem('seacargo-play-harbor-account-auto')),'demo')
   if(process.argv.includes('--screens'))await p.screenshot({path:'测试/首登剧情-'+width+'.png'})
   if(errors.length)throw new Error(errors.join('|'))
   await tap('跳过  ›')
   await see('开启新手教学')
   assert.equal(await p.evaluate(()=>drawnLabels.has('普通航程')),false,'首次出发直接进入教学，不经过选关页')
   if(width===393){
    await tap('跳过教学')
    assert.equal(await p.evaluate(()=>localStorage.getItem('seacargo-play-harbor-account-demo-guide')),'off')
    await p.waitForFunction(()=>musicName==='tide'&&musicNode?.loop,null,{timeout:5000})
    const cdp=await p.context().newCDPSession(p)
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const at=(x,y,id)=>({x,y,id})
    await touch('touchStart',at(80,771,1),at(313,771,2))
    await touch('touchMove',at(95,725,1),at(316,732,2));await p.waitForTimeout(640);await p.waitForFunction(()=>audio.state==='running'&&musicNode?.loop&&Math.abs(musicNode.buffer.duration-68.267)<.1,null,{timeout:5000})
    if(process.argv.includes('--screens'))await p.screenshot({path:'测试/双指射击.png'})
    await touch('touchEnd')
    await p.touchscreen.tap(35,32);await p.waitForTimeout(100);assert(await p.evaluate(()=>!musicNode));if(process.argv.includes('--screens'))await p.screenshot({path:'测试/暂停.png'})
    await p.touchscreen.tap(192,413);await p.waitForTimeout(100)
   }else if(width===320){
    await tap('开启新手教学');await tap('直接出发')
    assert.equal(await p.evaluate(()=>localStorage.getItem('seacargo-play-harbor-account-demo-guide')),'off')
   }else{
    await tap('开始教学')
    assert.equal(await p.evaluate(()=>localStorage.getItem('seacargo-play-harbor-account-demo-guide')),'on')
   }
   await p.reload()
   await see('继续游戏')
   assert.equal(await p.evaluate(()=>drawnLabels.has('跳过  ›')),false,'再次启动停在主页')
   console.log('screen',width,box)
   await p.close()
  }
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1})
  p.on('pageerror',err=>errors.push(err.message))
  const html=fs.readFileSync(base,'utf8')
  const game=fs.readFileSync('minigame/game.js','utf8')
  const bundle=html.slice(html.indexOf('<script>')+'<script>'.length,html.indexOf("const surface=document.querySelector('canvas')"))
  const input=fs.readFileSync('minigame/wechat-input.js','utf8')
  const sim="const wx={createCanvas(){return document.querySelector('canvas')},getWindowInfo(){return {windowWidth:390,windowHeight:844,pixelRatio:1,safeArea:{top:42,bottom:816}}},getMenuButtonBoundingClientRect(){return {bottom:84}},onTouchStart(fn){},onTouchMove(fn){},onTouchEnd(fn){},onTouchCancel(fn){},onShow(fn){},onHide(fn){},getStorageSync(){},setStorageSync(){}}; const inputModule={};(function(module){"+input+"})(inputModule);const require=k=>k==='./wechat-input'?inputModule.exports:k==='./reward'?()=>({type:\'none\'}):requireLocal(k);"
  const mockImages=`wx.createImage=()=>{
   const img=new Image()
   const set=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src').set
   Object.defineProperty(img,'src',{set(file){
    if(!illustrations[file])throw Error('Missing local asset '+file)
    set.call(img,'data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+illustrations[file])
   }})
   return img
  };`
  await p.evaluate(trackArt)
  await p.setContent('<meta name="viewport" content="width=device-width"><body style="margin:0"><canvas></canvas><script>'+bundle+sim+mockImages+game+'</script>')
  await p.waitForFunction(loaded,titleWidth,{timeout:5000})
  if(process.argv.includes('--screens'))await p.screenshot({path:'测试/微信安全区模拟.png'})
  // 模拟微信新旧两种离屏接口以及画布不可用。跨关复用材质，不能改动主画布尺寸。
  const results=await p.evaluate(()=>{
    const tests=[]
    for(const key of ['offscreen','canvas','fallback']){
      const world=document.createElement('canvas'),textures=new Set()
      const make=()=>{const l=document.createElement('canvas');textures.add(l);return l}
      wx.createOffscreenCanvas=key==='offscreen'?({width,height})=>{
        const l=make();l.width=width;l.height=height;return l
      }:undefined
      wx.createCanvas=key==='fallback'?()=>world:make
      const data={'harbor-v1-last':2,'harbor-v1-open':4,'harbor-v1-guide':'off'}
      const ctx=world.getContext('2d'),draw=ctx.drawImage
      let blits=0
      ctx.drawImage=function(img,...args){
        if(textures.has(img))blits++
        return draw.call(this,img,...args)
      }
      const scene=createPort(world,{layer:env.layer,read:k=>data[k],write:(k,v)=>data[k]=v})
      scene.resize(390,844,1)
      for(let j=0;j<8;j++)scene.frame(10+j*17)
      const pixel=ctx.getImageData(195,200,1,1).data
      // 岩石、地砖、珊瑚与七把枪的图集。旧版 createCanvas() 默认只有 300×150。
      const atlas=[...textures].find(a=>a.width===156*7&&a.height===120)
      let guns=0
      if(atlas)for(let k=0;k<7;k++){
        const bytes=atlas.getContext('2d').getImageData(156*k,0,156,120).data
        if(bytes.some((v,i)=>i%4===3&&v>0))guns++
      }
     // 双摇杆、暂停、枪位及换弹的静态键帽必须合在一张离屏图里，跨帧复用。
     const pads=[...textures].find(t=>t.width===768&&t.height===376)
     const baked=pads&&pads.getContext('2d')
     const hud=!!baked&&[[120,120],[360,120],[552,168],[70,308],[700,294]].every(([x,y])=>
       baked.getImageData(x-22,y-22,44,44).data.some((v,i)=>i%4===3&&v>0))
     tests.push([key,textures.size,guns,hud,blits>0,world.width,world.height,pixel[3]])
    }
    return tests
  })
  assert.deepEqual(results,[['offscreen',5,7,true,true,390,844,255],['canvas',5,7,true,true,390,844,255],['fallback',0,0,false,false,390,844,255]])
  if(errors.length)throw new Error(errors.join('|'))
  console.log('PASS consent, local sign-in, first story, tutorial, return home, web, simulated WeChat canvas, offscreen textures and fallback')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
