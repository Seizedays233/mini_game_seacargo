'use strict'
// 用打包后的实际页面比较同一段水道。绘图提交耗时不含异步 GPU 渲染，另测相邻帧间隔。
// node tools/perf-check.cjs [HTML 路径] [每组帧数] [截图前缀]
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
async function main(){
 const [file=require('./preview-paths.cjs').demo,num='120',prefix]=process.argv.slice(2)
 const src=fs.readFileSync(file,'utf8')
  .replaceAll('requestAnimationFrame(frame)','void 0')
  .replace('return {resize,frame,down','window.bench={s,draw};return {resize,frame,down')
  .replace("new URLSearchParams(location.search)","new URLSearchParams('preview=3')")
 const b=await chromium.launch({headless:true,channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent(src)
  await p.evaluate(()=>{
    const {s,draw}=bench
    window.sample=(level,index,stopped,start)=>{
      // 性能采样需要连续游动，首次教学卡由功能测试单独覆盖。
      s.reset(level);s.intros=127;s.optedOut=true;s.begin();s.elapsed=level===6?2.08:12
      const m=s.pumps[index]
      if(stopped)m.rest=6
      const d=start||s.sea.data.pumps[index]-207,axis=s.sea.section(d)
      s.lookX=axis.ux;s.lookY=axis.uy
      const render=i=>{
        const xyz=level===6?s.sea.at(d+i*.45,-87):s.sea.at(d+1.6*i)
        s.p.x=xyz.x;s.p.y=xyz.y;s.move(axis.ux,axis.uy)
        const t=performance.now()
        s.tick(1/60)
        const a=performance.now()
        draw()
        return [a-t,performance.now()-a]
      }
      return render
    }
  })
  const runs=[[2,0,false,1110,'第三关普通'],[2,0,false,0,'第三关逆流'],[2,0,true,0,'第三关停机'],[4,0,false,0,'第五关逆流'],[6,0,false,376,'黑烟花园热泉']]
  for(const [level,index,off,start,name] of runs){
    const result=await p.evaluate(async ({level,index,off,start,n})=>{
      const render=window.sample(level,index,off,start)
      const raf=()=>new Promise(done=>requestAnimationFrame(done))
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
      render(0)
      Object.assign(proto,orig)
      const sims=[],draws=[],gap=[]
      let prev=await raf()
      for(let j=1;j<=n;j++){
        const [sim,cost]=render(j)
        const ts=await raf()
        gap.push(ts-prev);prev=ts
        draws.push(cost);sims.push(sim)
      }
      function quant(data,k){return +data.sort((a,b)=>a-b)[Math.floor(k*(data.length-1))].toFixed(2)}
      return {paints,offscreen,sim95:quant(sims,.95),draw50:quant(draws,.5),draw95:quant(draws,.95),gap95:quant(gap,.95),over25:gap.filter(n=>n>25).length,frames:n,mode:bench.s.mode}
    },{level,index,off,start,n:Number(num)})
    assert.equal(result.mode,'play')
    console.log(name,JSON.stringify(result))
    if(prefix)await p.screenshot({path:'测试/'+prefix+name+'.png'})
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
