'use strict'
module.exports=function secretSounds(cue){
 // 同一根海绵管的两种呼气。保留相同的起音，长音中间保持响度，收尾不拖入下一拍。
 const sin=z=>Math.sin(2*Math.PI*z)
 for(const [id,len] of [['secretShort',.22],['secretLong',.95]]){
   cue(id,len,.066,.26,({put,wash,chirp})=>{
     put(0,len,.11,(t,u)=>{
       const phase=674*t-.86*(1-Math.exp(-38*t))+.13*sin(4.3*t)
       const tail=Math.min(1,(len-t)/Math.min(.14,len*.33))
       const body=sin(phase)+.21*sin(phase*2.006)+.12*sin(phase*.5)
       return tail*(1-.22*u)*body
     },.024)
     wash(0,len,.046,320,1510,(_,u)=>Math.sin(Math.PI*u))
     chirp(.007,.076,.045,357,782,2,.009)
   })
 }
 // 同一只青花碗。举碗时擦过石板，扣下时碗沿磕地、轻弹，再被地面压住。
 cue('bowlLift',.31,.055,.23,({wash,ping,chirp})=>{
   wash(0,.088,.24,420,2260,(_,u)=>Math.sin(Math.PI*u))
   chirp(.022,.14,.09,238,486,2,.013)
   ping(.071,1194,.105);ping(.081,1922,.041)
 })
 cue('bowlHide',.33,.072,.32,({wash,ping,chirp})=>{
   chirp(0,.17,.21,305,92,3)
   for(const [t,g] of [[0,1],[.081,.45],[.129,.15]]){
     wash(t,.046,.47*g,430,2900,(_,u)=>Math.exp(-4*u))
     ping(t,1194,.107*g);ping(t,1922,.049*g)
   }
 })
 // 瓶底撞岩时先响一声闷裂，玻璃的高频碎响错开、水中迅速衰减，最后只留下气泡。
 cue('glassBreak',.48,.075,.34,({wash,chirp,bubbles})=>{
   chirp(0,.127,.24,264,68,5,.0006)
   wash(0,.086,.88,119,3450,(_,u)=>Math.exp(-6*u))
   for(const f of [824,1921,3108])chirp(0,.057,.16,f,f*.98,4,.0005)
   const chips=[[7,2784],[12,1489],[23,3403],[29,2195],[41,2614],[52,1673],
     [71,3190],[79,2358],[104,2861],[127,1232],[161,1894],[216,2506],[294,1721]]
   for(const [ms,f] of chips){
     const t=ms/1000,v=.17*Math.exp(-5.7*t)
     wash(t,.022,2.4*v,730,3680,(_,u)=>Math.exp(-4*u))
     chirp(t,226/f,v,f,f*.992,3.8,.0005)
     chirp(t,145/f,v*.39,f*1.053,f*1.046,4,.0007)
   }
   wash(.028,.45,.34,88,1340,(_,u)=>Math.sin(Math.PI*Math.sqrt(u))*(1-u)**2)
   bubbles(.062,.365,8,.061)
 })
 // 湿纸展开的沙沙声中掠过一串细泡，最后露出带余振的高亮泛音。
 cue('chartPiece',.69,.072,.32,({wash,bubbles,ping,chirp})=>{
   wash(0,.18,.3,490,2870,(_,u)=>Math.sin(Math.PI*u))
   bubbles(.026,.205,5,.069)
   chirp(.062,.255,.112,292,1294,2,.036)
   ping(.18,971,.098);ping(.211,1960,.04)
   ping(.306,1457,.088)
 })
}
