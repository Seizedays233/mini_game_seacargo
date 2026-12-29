'use strict'
// 危险物与判定用同一组轮廓。盖碗单独留出邮差前面的绘制层。
const {groups,field}=require('./tea-battle')
const createCup=require('./tea-gaiwan')
module.exports=function teaEffects(c,pens){
 // 落物的外圈给范围，内圈像被挤开的水纹，贴到外圈时正好命中。
 const {dot,arc,oval,white}=pens
 function target(x,y,r,k){
   c.save();c.translate(x,y)
   const pulse=k*k,inner=r*(.18+.82*pulse)
   dot(0,0,r,'rgba(255,54,67,'+(.14+.18*pulse)+')','#441730',4)
   dot(0,0,r,null,'#ff755d',2)
   arc(0,0,inner,-2.95,-.55,'#ffe69c',1.65)
   arc(0,0,inner,.04,2.41,'#ffe69c',1.65)
   if(k>.86)dot(0,0,r,null,white,(k-.86)*15)
   c.restore()
 }
 function bubble(x,y,r){
   dot(x,y,r,'#4acedd46','#adf7fa',.9)
   oval(x-r*.29,y-r*.39,r*.29,r*.17,white,null,1,-.66)
 }
 pens={...pens,target,bubble}
 const {gaiwan,cover:drawCup}=createCup(c,pens)
 const render=new Map()
 for(const group of groups){
   const draw=group.create(c,pens)
   for(const [id] of group.menu)render.set(id,draw)
 }
 render.set('gaiwan',(_,e)=>gaiwan(e))
 // 压盏的金蟾从盖婶钳上起跳，落地圈在盏下，金蟾和碎瓷在邮差上方。
 function cover(b){
   drawCup(b)
   if(b.cast?.move!=='gaiwan')return
   field(b,e=>{
     if(!e.smash)return
     c.save();c.globalAlpha*=e.fade;c.lineCap=c.lineJoin='round'
     c.beginPath();c.rect(b.cx-194,b.cy-243,388,456);c.clip()
     render.get(e.kind)(b,e,b.cast.age)
     c.restore()
   })
 }
 return {cover,
   danger(b,e,t){
     if(e.smash){if(e.k<1)target(e.x,e.y,e.r,e.k);return}
     render.get(e.kind)(b,e,t)
   },
   airborne(b,t){render.get(b.cast.move)?.airborne?.(b,t)}
 }
}
