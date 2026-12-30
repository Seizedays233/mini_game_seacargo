'use strict'
// 用实际摇杆、射击、冲刺输入跑熟路。每次从空藏品柜开始，不改位置、敌人、血量或计时。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {path,seeded,drive,battleFrames}=require('./balance.cjs')
function run(level,style,verbose=false){
 const {range,turn,interval,stop,react,name}=style
 const save={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const g=create({read:k=>save[k],write:(k,v)=>save[k]=v,random:seeded(42)})
 // 船坞探两条支路并绕行取船钟，航标塔从聚光镜的出口切进第一条捷径，再穿过另外两座侧舱。
 const pts=path(g,level===4?1:false,true),p=g.p,dist=a=>Math.hypot(a.x-p.x,a.y-p.y)
 let lastDash=-10,wait=0,dashes=0,low=100,idx=0
 for(const pt of pts){
   const limit=g.relics.some(o=>!o.gone&&Math.hypot(o.x-pt.x,o.y-pt.y)<10)?25:turn
   let count=0
   while(g.mode!=='win'&&g.mode!=='lost'&&!g.boss?.active&&(pt===g.goal||dist(pt)>limit)){
     assert(++count<1600,'未能游过转角 '+[level+1,idx])
     if(wait>0){
       wait--;g.move(0,0);g.off();g.tick(1/60);low=Math.min(low,g.air)
       continue
     }
     g.move(pt.x-p.x,pt.y-p.y)
     // 不等怪物靠拢，不停下开宝箱。直道冲刺，转角前收住。
     if(g.elapsed>=lastDash+interval&&!g.dock.aboard&&!p.boost&&g.air>7&&dist(pt)>108){
       g.dash();if(p.boost){lastDash=g.elapsed;dashes++}
     }
     // 每隔几帧重选正前方的威胁。拐过弯就舍弃身后的敌人。
     if(!p.dash&&count%react===1){
       const front=g.enemies.concat(g.pumps.filter(m=>!m.rest)).filter(e=>g.visible(e)&&dist(e)<range&&(e.x-p.x)*g.mx+(e.y-p.y)*g.my>-12)
       // 前方没有威胁时顺手点射沿途的宝箱，不绕路捡取。
       if(!front.length)front.push(...g.items.filter(o=>o.kind==='gun'&&!o.gone&&!o.hidden&&g.visible(o)&&
         dist(o)<168&&(o.x-p.x)*g.mx+(o.y-p.y)*g.my>0))
       const e=front.sort((a,b)=>dist(a)-dist(b))[0]
       if(e){
         const k=g.ammo[1]?1:g.ammo[2]?2:g.ammo[3]?3:0
         if(k!==g.weapon){g.off();g.choose(k)}
         if(g.aimLock)g.off()
         g.aim(e.x-p.x,e.y-p.y,40)
       }else g.off()
     }
     g.tick(1/60)
     low=Math.min(low,g.air)
   }
   idx++
   // 熟路也给转向留一点反应时间，停下期间照常耗氧、碰撞和受击。
   wait=stop
   if(verbose)console.log('路点',idx,'用时',g.elapsed.toFixed(2),'氧气',g.air.toFixed(1),'受击',g.hits,'满氧瓶',g.tanks,'冲刺',dashes,'收集',g.progress().found)
   if(g.mode==='win'||g.mode==='lost'||g.boss?.active)break
 }
 const goal=g.route.parAtBoss?g.approachTime:g.elapsed
 assert.equal(g.route.par,level===3?120:140)
 assert.equal(g.progress().found,3,'未能沿途收齐 '+[level+1,g.mode,idx,g.elapsed])
 assert(goal>0&&goal<=g.route.par+1e-8,'错过限时 '+[level+1,goal])
 const kills=g.kills,hits=g.hits
 if(g.route.parAtBoss){
   assert(g.boss.active)
   assert(g.nets>=1,'全收集路线应包含破网捷径')
   // 正常击破再进舱，确保塔前限时和三件藏品同时入档。
   for(let i=0;i<battleFrames&&g.mode==='play';i++)drive(g,g.goal)
 }
 assert.equal(g.mode,'win')
 assert.equal(g.revives,0)
 assert(g.medals[1]&&(g.stamps[level]&2))
 assert.equal(g.progress(level,false).found,3)
 const reload=create({read:k=>save[k],write(){}})
 assert.equal(reload.progress(level,false).found,3)
 assert(reload.stamps[level]&2)
 console.log(name,'PASS 1-'+(level+1),'收集 3/3',g.route.parAtBoss?'进塔':'送达',goal.toFixed(2)+'s','冲刺',dashes,'破网',g.nets,'击退',kills,'受击',hits,'最低氧气',low.toFixed(1)+'%','全程',g.elapsed.toFixed(2)+'s')
}
// 模拟极限走线及留出转向反应的两种操作。间隔以秒为单位，停顿与瞄准周期以 60 Hz 帧数为单位。
const styles=[
 {name:'极限',range:250,turn:45,interval:3,stop:0,react:6},
 {name:'熟练',range:240,turn:30,interval:4,stop:9,react:9},
]
// 前三关沿主路全探索。走捷径会跳过沿途藏品，改在长直道冲刺抢时间。
for(const level of [0,1,2]){
 const save={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
 const g=create({read:k=>save[k],write:(k,v)=>save[k]=v,random:seeded(42)})
 for(const pt of path(g,false,true)){
   const distance=()=>Math.hypot(pt.x-g.p.x,pt.y-g.p.y)
   for(let i=0;(g.boss?.active||distance()>2)&&['play','ready'].includes(g.mode);i++){
     assert(i<battleFrames)
     if(level&&!g.boss?.active&&!g.p.boost&&g.air>15&&distance()>162&&g.mode==='play'){
       g.move(pt.x-g.p.x,pt.y-g.p.y);g.dash()
     }
     drive(g,g.boss?.state==='dead'&&g.boss.mailDrop||pt)
   }
 }
 assert.equal(g.mode,'win')
 assert(g.medals[1]&&!g.revives)
 assert.equal(g.progress(level,false).found,g.progress().total)
 console.log('PASS 1-'+(level+1),'全收集',g.progress().total,'件，送达',g.elapsed.toFixed(2)+'s')
}
for(const level of [3,4])for(const style of styles)run(level,style,process.argv.includes('--trace'))
