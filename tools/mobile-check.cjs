const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const brand=require('../minigame/brand')
const base=path.resolve('试玩','深海急送_Demo.html'),url=process.env.SEA_URL||pathToFileURL(base).href
function trackArt(){
 const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
 window.drawnArt=new Set()
 ctx.drawImage=function(img,...args){
   const result=draw.call(this,img,...args)
   window.drawnArt.add(img.width)
   return result
 }
}
const loaded=()=>window.drawnArt.has(810)&&window.drawnArt.has(828)
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 try{
  for(const [width,height] of [[320,568],[393,852],[430,932]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1})
   await p.addInitScript(trackArt)
   p.on('pageerror',err=>errors.push(err.message));p.on('console',m=>{if(m.type()==='error'&& !m.text().includes('404'))errors.push(m.text())})
   await p.goto(url);assert((await p.title()).startsWith(brand.name))
   await p.waitForFunction(loaded,null,{timeout:5000})
   await p.screenshot({path:'测试/首页-'+width+'.png'})
   if(errors.length)throw new Error(errors.join('|'))
   if(width===393){
    await p.touchscreen.tap(198,790);await p.waitForTimeout(100)
    assert.equal(await p.evaluate(()=>localStorage.getItem('harbor-v1-guide')),'off')
    const cdp=await p.context().newCDPSession(p)
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const at=(x,y,id)=>({x,y,id})
    await touch('touchStart',at(80,771,1),at(313,771,2))
    await touch('touchMove',at(95,725,1),at(316,732,2));await p.waitForTimeout(640);assert(await p.evaluate(()=>audio.state==='running'&&musicNode.loop&&musicNode.buffer.duration===40))
    await p.screenshot({path:'测试/双指射击.png'})
    await touch('touchEnd')
    await p.touchscreen.tap(35,32);await p.waitForTimeout(100);assert(await p.evaluate(()=>!musicNode));await p.screenshot({path:'测试/暂停.png'})
    await p.touchscreen.tap(192,413);await p.waitForTimeout(100)
   }else if(width===320){
    await p.touchscreen.tap(107,426);await p.touchscreen.tap(160,482)
    assert.equal(await p.evaluate(()=>localStorage.getItem('harbor-v1-guide')),'off')
   }else{
    await p.touchscreen.tap(214,788)
    assert.equal(await p.evaluate(()=>localStorage.getItem('harbor-v1-guide')),'on')
   }
   const box=await p.locator('canvas').boundingBox()
   assert(box.width<=width+1&&box.height<=height+1)
   console.log('screen',width,box)
   await p.close()
  }
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1})
  p.on('pageerror',err=>errors.push(err.message))
  const html=fs.readFileSync(base,'utf8')
  const game=fs.readFileSync('minigame/game.js','utf8')
  const bundle=html.slice(html.indexOf('<script>')+'<script>'.length,html.indexOf('const surface='))
  const sim="const wx={createCanvas(){return document.querySelector('canvas')},getWindowInfo(){return {windowWidth:390,windowHeight:844,pixelRatio:1,safeArea:{top:42,bottom:816}}},getMenuButtonBoundingClientRect(){return {bottom:84}},onTouchStart(fn){},onTouchMove(fn){},onTouchEnd(fn){},onTouchCancel(fn){},onShow(fn){},onHide(fn){},getStorageSync(){},setStorageSync(){}}; const require=k=>\'./reward\'===k?()=>({type:\'none\'}):requireLocal(k);"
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
  await p.waitForFunction(loaded,null,{timeout:5000})
  await p.screenshot({path:'测试/微信安全区模拟.png'})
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
      tests.push([key,textures.size,blits>0,world.width,world.height,pixel[3]])
    }
    return tests
  })
  assert.deepEqual(results,[['offscreen',3,true,390,844,255],['canvas',3,true,390,844,255],['fallback',0,false,390,844,255]])
  if(errors.length)throw new Error(errors.join('|'))
  console.log('PASS web, simulated WeChat canvas, offscreen textures and fallback')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
