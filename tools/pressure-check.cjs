'use strict'
// node tools/pressure-check.cjs [每组局数] [种子] [main|shortcut|room|all|boss] [关卡 1–5]
// all 从起点跑完整航线；boss 单独用第三、五关的战场试玩入口，击败后仍需游进舱。
const create=require('../minigame/core'),{path,drive,battleFrames,seeded}=require('./balance.cjs')
const {routes:stages}=require('../minigame/voyage')
const groups=[['正常失误',.10,.12],['频繁失误',.28,.38]]
function simulate(level,route,seed,hesitation,error){
 const random=seeded(seed)
 const st={'harbor-v1-open':4,'harbor-v1-guide':'off','harbor-v1-last':level}
 const preview=route==='boss'
 const g=create({random:seeded(seed^0x92dfa1),read:k=>st[k],write:(k,v)=>st[k]=v,bossPreview:preview?level+1:0})
 if(preview){
   if(!g.boss?.active)throw Error('首领试玩入口未开启 '+(level+1))
   g.begin()
 }
 const controls=Object.create(g)
 let shot=-1,angle=0,frame=0,stop=0,low=100,battle=0,bossHits=0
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
 const points=preview?[g.goal]:path(g,route==='shortcut',route==='room')
 for(const pt of points){
   while((g.boss?.active||Math.hypot(pt.x-g.p.x,pt.y-g.p.y)>2)&&g.mode!=='lost'&&g.mode!=='win'){
     const fighting=g.boss?.active,hits=g.hits
     if(fighting)battle++
     if(frame-battle>g.route.length*5||battle>battleFrames)throw Error('stuck: '+[level+1,route,pt.x,pt.y,g.boss?.state])
     // 每 5 秒有一次随机迟疑，松开双摇杆，场景仍正常运行。
     if(frame%300===0)stop=frame+Math.floor(random()*(300-300*hesitation))
     if(fighting&&!g.canFight())g.tick(1/60)
     else if(frame>=stop&&frame<stop+300*hesitation){
       g.move(0,0);g.off();g.tick(1/60)
     }else drive(controls,pt)
     if(fighting)bossHits+=g.hits-hits
     low=Math.min(low,g.air)
     frame++
   }
   if(g.mode==='lost'||g.mode==='win')break
 }
 if(!['win','lost'].includes(g.mode))throw Error('incomplete route '+[level+1,route,g.mode])
 return {win:g.mode==='win',time:g.elapsed,approach:g.approachTime,low,hits:g.hits,tanks:g.tanks,battle:battle/60,bossHits,defeated:g.boss?.state==='dead'}
}
function main([n='4',seed='42',route='main',stage='0']){
 const routes=['main','room','shortcut']
 n=Number(n);seed=Number(seed);stage=Number(stage)
 if(!(Number.isInteger(n)&&n>0&&Number.isSafeInteger(seed)&&Number.isInteger(stage)&&stage>=0&&stage<=5&&[...routes,'all','boss'].includes(route)))throw Error('参数格式见文件首行')
 if(route==='boss'&&![0,3,5].includes(stage))throw Error('首领战仅在第三、五关')
 console.log('种子',seed,'每组',n,'局。关卡用时和最低氧气按胜局平均，受击和拾瓶按全部局平均。')
 console.log('战场耗时按击败首领的局数平均，包含关卡计时排除的登场、转阶段和退场动画。战斗受击按进入战场的局数平均。')
 for(let i=0;i<5;i++)for(const way of route==='all'?routes:[route]){
   if(stage&&stage!==i+1||!i&&way!=='main'||way==='boss'&&i!==2&&i!==4)continue
   for(const [group,h,e] of groups){
     const all=Array.from({length:n},(_,j)=>simulate(i,way,seed+i*10007+j*7919,h,e))
     const wins=all.filter(a=>a.win),avg=(a,k)=>a.length?(a.reduce((s,v)=>s+v[k],0)/a.length).toFixed(1):'–'
     const reached=all.filter(a=>a.battle),cleared=reached.filter(a=>a.defeated)
     const result=i===2||i===4?'首领击败/遇到 '+cleared.length+'/'+reached.length+'，战场耗时 '+avg(cleared,'battle')+'s，战斗受击 '+avg(reached,'bossHits'):''
     if(i===4&&way!=='boss')console.log('首次抵达灯母 '+reached.length+'/'+n+'，平均 '+avg(reached,'approach')+'s，'+stages[i].par+'秒内 '+reached.filter(a=>a.approach!=null&&a.approach<=stages[i].par+1e-8).length+' 局')
     console.log(i+1,way,group,'胜 '+wins.length+'/'+n,Math.round(100*wins.length/n)+'%','用时 '+avg(wins,'time')+'s','最低氧 '+avg(wins,'low')+'%','受击 '+avg(all,'hits'),'拾瓶 '+avg(all,'tanks'),result)
   }
 }
}
if(require.main===module)main(process.argv.slice(2))
module.exports={simulate}
