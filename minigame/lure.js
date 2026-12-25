'use strict'
// 万响的三次露面。信号灯和鳞片都锚在分岔前的主航道，和实际行走里程无关。
const {starScale}=require('./collection')
function setup(s){
 const last=s.level===9
 const anchor=s.sea?.designAt||s.sea?.at
 const at=s.level===5?anchor(4180):s.level===8?anchor(1170):
   last?{x:s.boss.cx,y:s.boss.cy+12}:null
 s.lure=at?{...at,final:last,stage:'idle',age:0}:null
}
function preview(s){
 const a=s.lure
 if(!a||a.final)return
 Object.assign(s.p,{x:a.x,y:a.y-(s.level===5?153:214),angle:Math.PI/2,face:Math.PI/2})
 s.lookX=0;s.lookY=1;s.protected=false;s.dock.photoIntro=-1
 if(s.level===5)s.dock.remaining=13
 s.owned.fill(true);s.ammo=s.capacity.slice()
}
function stage(a,key){a.stage=key;a.age=0}
function busy(a){return a&&(a.stage==='strike'||a.stage==='leave'||a.stage==='caught')}
function ready(a){return a?.stage==='strike'&&a.dodgeAt==null}
function drop(s){
 const a=s.lure
 if(s.level!==8||((s.album[8]|s.cacheMask)&starScale.bit)||s.items.some(o=>o.key===starScale.key))return
 s.items.push({...starScale,kind:'relic',x:a.x,y:a.y,gone:false})
}
// 冷启动只需保存阶段。掉落位置由关卡重建，既不复制整件藏品，也不向旧档插入固定补给位。
function saved(s){
 const a=s.lure
 if(a?.stage==='caught')return 'caught'
 if(a?.stage==='done'||a?.stage==='report'||a?.stage==='shadow')return 'done'
 return null
}
function restore(s,flag){
 setup(s)
 if(s.level===9&&s.boss.state!=='waiting'&&s.boss.state!=='ambush'){s.lure=null;return}
 if(!flag)return
 stage(s.lure,flag)
 if(flag==='done')drop(s)
 else Object.assign(s.lure,{target:{x:s.p.x,y:s.p.y},window:s.level===9?1.05:1.55,age:.78,baitAge:0})
}
// 复活退回灯前，重新给完整反应时间，避免贴着嘴复活或绕过最终战开场。
function revive(s){
 const a=s.lure
 if(!a||a.stage!=='caught'&&s.boss?.state!=='ambush')return
 stage(a,'idle')
 Object.assign(s.p,{x:a.x,y:a.y-(a.final?162:190),face:Math.PI/2,angle:Math.PI/2})
 s.lookX=0;s.lookY=1;s.shots=[]
}
function approach(s,sound){
 const a=s.lure
 if(!a||a.stage!=='idle'&&a.stage!=='bait')return false
 const p=s.p,dx=p.x-a.x,dy=p.y-a.y
 if(s.level===5){
   if(Math.abs(dx)<151&&Math.abs(dy)<136){stage(a,'shadow');sound('shadowPass')}
   return false
 }
 if(a.final&&s.boss.state!=='ambush')return false
 if(a.stage==='idle'){
   if(!a.final&&(Math.abs(dx)>139||Math.abs(dy)>278))return false
   stage(a,'bait');sound('baitGlow')
 }
 // 两侧贴壁路过也会惊动它。距离不足时玩家仍可离开或停下观察。
 if(Math.hypot(dx,dy)>91&&(dy< -24||!a.final&&Math.abs(dx)>134))return false
 a.baitAge=a.age;a.target={x:p.x,y:p.y};a.dodgeAt=null
 a.window=a.final?1.05:1.55
 stage(a,'strike')
 p.dash=p.shield=p.boost=p.deflect=0
 s.noticeTime=s.flash=s.knock=0;s.shots=[];s.darts=[];s.effects=[];s.hitNumbers=[]
 if(!a.final)sound('radioUrgent')
 return true
}
function dodge(s,sound){
 const a=s.lure,p=s.p
 if(!ready(a))return
 a.dodgeAt=a.age
 // 窄道两侧都有墙，往较宽的一侧闪身。保持与冲刺键一致的速度。
 a.side=p.x>a.x?-1:1
 if(Math.abs(p.x-a.x)<8&&s.mx)a.side=Math.sign(s.mx)
 p.dir=a.side<0?Math.PI:0;p.face=p.angle=p.dir
 p.dash=.2;p.shield=.32;s.dashes++;sound('dash')
}
function tick(s,dt,{sound,slide,finish,awaken}){
 const a=s.lure,p=s.p
 if(!a||a.stage==='idle'||a.stage==='done')return false
 const old=a.age
 a.age+=dt
 switch(a.stage){
 case 'shadow':
   if(a.age>=1.85)stage(a,'done')
   return false
 case 'bait':
   if(Math.floor(old/1.4)!==Math.floor(a.age/1.4)&&Math.hypot(p.x-a.x,p.y-a.y)<270)sound('baitGlow')
   return false
 case 'strike':
   if(a.dodgeAt!=null){
     const d=Math.min(dt,p.dash)
     if(d>0)slide(p,a.side*d*500,0)
     p.dash=Math.max(0,p.dash-dt);p.shield=Math.max(0,p.shield-dt)
     // 早按时加快扑空动作，最后一瞬按下也要留出完整的闪身动画。
     a.age=Math.min(a.window,old+dt*(a.window-a.dodgeAt)/.28)
   }
   if(old<a.window-.52&&a.age>=a.window-.52)sound('echoLunge')
   if(a.age+1e-8>=a.window){
     p.dash=p.shield=0
     if(a.dodgeAt==null){
       stage(a,'caught');sound('swallowed')
     }else{
       stage(a,'leave');sound('echoBite')
     }
   }
   return true
 case 'caught':
   if(old<.78&&a.age>=.78){s.hits++;s.air=0;finish(false)}
   return true
 case 'leave':
   if(!a.final&&old<.28&&a.age>=.28)sound('sigh')
   if(!a.final&&old<.62&&a.age>=.62)drop(s)
   if(a.age>=1.05){
     p.inv=Math.max(p.inv,1.15);p.boost=0
     if(a.final){s.lure=null;awaken()}
     else stage(a,'report')
   }
   return true
 case 'report':
   if(old<.36&&a.age>=.36)sound('receiver')
   if(a.age>=4.7)stage(a,'done')
   return false
 }
 return false
}
module.exports={setup,preview,busy,ready,saved,restore,revive,approach,dodge,tick}
