'use strict'
// 用打包后的实际页面比较同一段水道。绘图提交耗时不含异步 GPU 渲染，另测相邻帧间隔。
// node tools/perf-check.cjs [HTML 路径] [每组帧数] [截图前缀]
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
async function main(){
 const [file=require('./preview-paths.cjs').demo,num='120',prefix]=process.argv.slice(2)
 const frames=Number(num)
 assert(Number.isInteger(frames)&&frames>0,'采样帧数需为正整数')
 const src=fs.readFileSync(file,'utf8')
  .replaceAll('requestAnimationFrame(frame)','void 0')
  .replace('function routed(api){','function routed(api){window.bench={s,draw,coast};')
  .replace("new URLSearchParams(location.search)","new URLSearchParams('preview=3&seed=123450')")
 const b=await chromium.launch({headless:true,channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent(src)
  await p.evaluate(()=>{
    const {s,draw}=bench
    window.sample=(level,target,stopped,n)=>{
      // 只模拟已完成出舱，补选通过实战入口。升级弹窗、教学或通话期间的静帧不参与测试。
      s.reset(level);s.intros=127;s.optedOut=true
      Object.assign(s.dock,{photoIntro:-1,open:1,aboard:false,arrival:1,diver:1})
      s.protected=false;s.begin()
      const bonus=s.rogue?.free
      if(bonus){s.tick(0);s.rogueInput(-2)}
      if(!s.rogue||s.rogue.free||s.rogue.level<bonus||s.mode!=='play')throw Error('没有完成肉鸽航程补选 '+level)
      // 随机路线会挪动机关。用生成后的实际位置取样，原始表中的里程不一定在镜头中。
      const pump=target==='pump',plain=typeof target==='number'
      const z=pump?s.pumps[0]:!plain&&s.sea.zones.find(a=>a.kind===target)
      if(!plain&&!z)throw Error('未找到机关 '+target)
      if(stopped)z.rest=n/60+1
      const d=plain?target:s.sea.locate(z).d-(pump?207:111)
      const axis=s.sea.section(d),span=target==='vents'?82:pump?171:192
      const off=target==='vents'?-z.side*z.axis.r*.67:0
      s.elapsed=target==='vents'||target==='cables'?1.87:12
      s.lookX=axis.ux;s.lookY=axis.uy
      return i=>{
        const xyz=s.sea.at(d+span*Math.max(-.1,i/n),off)
        s.p.x=xyz.x;s.p.y=xyz.y;s.move(axis.ux,axis.uy)
        const t=performance.now()
        s.tick(1/60)
        const a=performance.now()
        draw()
        if(s.mode!=='play'||s.dock.call)throw Error('采样被打断 '+level+' '+s.mode+' frame '+i)
        return [a-t,performance.now()-a]
      }
    }
  })
  const runs=[
    [2,1110,'第三关普通'],[2,'pump','第三关逆流'],[2,'pump','第三关停机',true],[4,'pump','第五关逆流'],
    [5,390,'雪落无声'],[6,'vents','黑烟花园热泉'],[7,'cables','绞索深井收线'],[8,'currents','倒影盐湖横流'],[9,390,'万籁井底']
  ]
  for(const [level,target,name,off=false] of runs){
    const result=await p.evaluate(async ({level,target,off,n})=>{
      const render=window.sample(level,target,off,n)
      const raf=()=>new Promise(done=>requestAnimationFrame(done))
      const ready=()=>bench.coast.ready(level)&&(level<5?bench.coast.stations:bench.coast.trenchStations)
      for(let frame=0;frame<150&&!ready();frame++)await raf()
      if(!ready())throw Error('海景或接驳舱未加载 '+level)
      for(let i=0;i<12;i++){await raf();render(i-12)}
      const proto=CanvasRenderingContext2D.prototype,orig={}
      let paints=0,offscreen=0
      for(const key of ['fill','fillRect','stroke','strokeRect','drawImage','fillText']){
        orig[key]=proto[key]
        proto[key]=function(...args){
          if(this.canvas===document.querySelector('canvas'))paints++
          else offscreen++
          return orig[key].apply(this,args)
        }
      }
      try{render(0)}finally{Object.assign(proto,orig)}
      const sims=[],draws=[],gap=[]
      let prev=await raf()
      for(let j=1;j<=n;j++){
        const [sim,cost]=render(j)
        const ts=await raf()
        gap.push(ts-prev);prev=ts
        draws.push(cost);sims.push(sim)
      }
      function quant(data,k){return +data.sort((a,b)=>a-b)[Math.floor(k*(data.length-1))].toFixed(2)}
      return {paints,offscreen,sim95:quant(sims,.95),draw50:quant(draws,.5),draw95:quant(draws,.95),gap95:quant(gap,.95),gapMax:quant(gap,1),over25:gap.filter(n=>n>25).length,frames:n,mode:bench.s.mode}
    },{level,target,off,n:frames})
    assert.equal(result.mode,'play')
    console.log(name,JSON.stringify(result))
    if(prefix)await p.screenshot({path:'测试/'+prefix+name+'.png'})
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
