'use strict'
// node tools/pressure-check.cjs [每组局数] [种子] [main|shortcut|room|all] [关卡 1–5]
const create=require('../minigame/core'),{path,drive}=require('./balance.cjs')
const groups=[['正常失误',.10,.12],['频繁失误',.28,.38]]
function simulate(level,route,seed,hesitation,error){
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const st={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-last':level}
 const g=create({read:k=>st[k],write:(k,v)=>st[k]=v})
 const controls=Object.create(g)
 let shot=-1,angle=0,frame=0,stop=0,low=100
 // drive 已有每五发一次偏枪。在余下的射击中按概率额外转偏 20–35 度。
 controls.aim=(x,y,d)=>{
   if(shot!==g.fired){
     shot=g.fired
     angle=shot%5!==2&&random()<error?(random()<.5?1:-1)*(.35+random()*.26):0
   }
   if(!angle)return g.aim(x,y,d)
   const c=Math.cos(angle),s=Math.sin(angle)
   g.aim(x*c-y*s,y*c+x*s,d)
 }
 for(const pt of path(g,route==='shortcut',route==='room')){
   while(Math.hypot(pt.x-g.p.x,pt.y-g.p.y)>2&&g.mode!=='lost'&&g.mode!=='win'){
     if(frame>g.route.length*5)throw Error('stuck: '+[level+1,route,pt.x,pt.y])
     // 每 5 秒有一次随机迟疑，松开双摇杆，场景仍正常运行。
     if(frame%300===0)stop=frame+Math.floor(random()*(300-300*hesitation))
     if(frame>=stop&&frame<stop+300*hesitation){
       g.move(0,0);g.off();g.tick(1/60)
     }else drive(controls,pt)
     low=Math.min(low,g.air)
     frame++
   }
   if(g.mode==='lost'||g.mode==='win')break
 }
 if(!['win','lost'].includes(g.mode))throw Error('incomplete route '+[level+1,route,g.mode])
 return {win:g.mode==='win',time:g.elapsed,low,hits:g.hits,tanks:g.tanks}
}
function main([n='4',seed='42',route='main',stage='0']){
 const routes=['main','room','shortcut']
 n=Number(n);seed=Number(seed);stage=Number(stage)
 if(!(Number.isInteger(n)&&n>0&&Number.isSafeInteger(seed)&&Number.isInteger(stage)&&stage>=0&&stage<=5&&[...routes,'all'].includes(route)))throw Error('参数格式见文件首行')
 console.log('种子',seed,'每组',n,'局。耗时和最低氧气按胜局平均，受击和拾瓶按全部局平均。')
 for(let i=0;i<5;i++)for(const way of route==='all'?routes:[route]){
   if(stage&&stage!==i+1||!i&&way!=='main')continue
   for(const [group,h,e] of groups){
     const all=Array.from({length:n},(_,j)=>simulate(i,way,seed+i*10007+j*7919,h,e))
     const wins=all.filter(a=>a.win),avg=(a,k)=>a.length?(a.reduce((s,v)=>s+v[k],0)/a.length).toFixed(1):'–'
     console.log(i+1,way,group,'胜 '+wins.length+'/'+n,Math.round(100*wins.length/n)+'%','用时 '+avg(wins,'time')+'s','最低氧 '+avg(wins,'low')+'%','受击 '+avg(all,'hits'),'拾瓶 '+avg(all,'tanks'))
   }
 }
}
if(require.main===module)main(process.argv.slice(2))
module.exports={simulate}
