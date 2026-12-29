'use strict'
// 纯动作拟声。发射按波次触发，非弹幕技能还会在实际落点单独爆发。
module.exports=function reefSounds(cue){
 const decay=(_,p)=>Math.exp(-5*p)
 const swell=(_,p)=>Math.sin(Math.PI*p)
 // 蟹不让的主声源是硬壳摩擦、碎礁和击水，飞钳突出破水声，落钳突出甲壳撞击。
 cue('reefPincer',.29,.077,.32,({layer,wash,chirp})=>{
   layer('load',.67,1.7)
   wash(.012,.27,.35,180,2020,swell)
   chirp(.01,.23,.13,455,110,2,.015)
 })
 cue('reefPincerHit',.37,.101,.39,({thud,layer,ping,bubbles})=>{
   thud();layer('clawHit',.8,1.04);ping(.008,614,.076)
   bubbles(.026,.25,6,.068)
 })
 cue('reefChip',.28,.085,.34,({layer,wash,chirp})=>{
   layer('scatter',.59,1.38)
   for(let i=0;i<5;i++){
     const t=.014*i
     wash(t,.103,.34,460,3160,decay)
     chirp(t,.16,.071,745-i*79,115+i*24,3)
   }
 })
 cue('reefTwins',.35,.085,.36,({wash,layer,chirp})=>{
   for(const t of [0,.056]){
     layer('anchorFire',.51,t?.9:1.22,t)
     wash(t,.27,.39,120,1500,swell)
     chirp(t,.18,.14,t?284:395,85,2)
   }
 })
 cue('reefTwinsHit',.43,.104,.4,({layer,thud,chirp,wash})=>{
   thud();layer('clawHit',.72,.89);layer('clawHit',.9,1.23,.044)
   chirp(.048,.33,.23,212,49,4)
   wash(.051,.37,.31,90,2670,decay)
 })
 cue('reefSpine',.31,.078,.32,({layer,ping,wash,chirp})=>{
   layer('badgeBreak',.5,1.26)
   wash(0,.18,.24,1060,3460,decay)
   chirp(.004,.22,.127,316,1110,3)
   ping(.042,991,.075)
 })
 // 暴怒期三重刺环和交错碎礁均缩短尾音，第二钳起飞前第一击也已收声。
 cue('reefCrown',.27,.074,.31,({wash,chirp,ping})=>{
   wash(0,.24,.31,320,2700,decay)
   for(const f of [1073,822,379])chirp(.007,.24,.066,f,f*.23,3)
   ping(.031,1442,.042)
 })
 cue('reefChase',.26,.083,.34,({layer,chirp,wash})=>{
   layer('cableSnap',.49,1.6)
   chirp(0,.22,.12,759,168,2)
   wash(.009,.248,.4,272,2635,(_,p)=>Math.sin(Math.PI*Math.sqrt(p))**2)
 })
 cue('reefChaseHit',.285,.096,.38,({layer,thud,wash})=>{
   thud();layer('clawHit',.87,1.37)
   for(const t of [0,.016,.039])wash(t,.154,.44,950,3460,decay)
 })
 cue('reefCross',.29,.081,.33,({layer,wash,chirp})=>{
   layer('scatter',.56,1.19)
   for(let i=0;i<7;i++){
     const t=.009*i
     wash(t,.105,.26,562+i*92,3370,decay)
     chirp(t,.176,.079,241+i*69,i%2?98:763,3)
   }
 })
 cue('reefQuake',.42,.09,.35,({put,layer,wash,chirp})=>{
   layer('reelRush',.6,1.14)
   wash(.008,.404,.42,72,1310,swell)
   put(0,.36,.16,(t,p)=>Math.sin(t*540+t*t*1170)*Math.sin(Math.PI*p))
   chirp(.033,.32,.085,1013,151,2)
 })
 cue('reefQuakeHit',.49,.106,.41,({thud,layer,wash,chirp,bubbles})=>{
   thud();layer('detonate',.86,.82);layer('clawHit',.64,1.25)
   chirp(.04,.44,.2,148,37,3)
   for(const t of [.03,.06,.11,.15,.21])wash(t,.13,.29,1260,3450,decay)
   bubbles(.08,.31,11,.061)
 })
 // 深渊灯母。喷射为电弧，星环有空泡共振，横扫和雷击则分清来袭与触地。
 cue('reefFan',.27,.076,.3,({chirp,wash})=>{
   wash(.006,.18,.2,490,3390,decay)
   for(let i=0;i<7;i++)chirp(i*.007,.213,.056,641+81*i,159+i*19,3,.006)
 })
 cue('reefBolt',.38,.078,.31,({put,wash,chirp})=>{
   chirp(0,.354,.067,439,1867,1.3,.024)
   put(.014,.36,.14,(t,p)=>Math.sin(t*1370+t*t*7360+2.14*Math.sin(t*171))*Math.sin(Math.PI*p))
   wash(0,.3,.19,1200,3410,decay)
 })
 cue('reefBoltHit',.44,.104,.408,({thud,wash,chirp,layer})=>{
   thud();layer('detonate',.44,1.35)
   chirp(.003,.14,.19,1592,143,3)
   for(const t of [0,.019,.064,.09,.17])wash(t,.19,.49,230,3640,decay)
 })
 cue('reefHalo',.38,.074,.3,({layer,chirp,ping,bubbles})=>{
   layer('echoMark',.41,1.22)
   for(const f of [360,369])chirp(0,.33,.076,f,f*2.7,2,.016)
   ping(.012,1334,.056);bubbles(.012,.252,7,.044)
 })
 cue('reefWhip',.32,.081,.33,({layer,wash,chirp})=>{
   layer('reelSwing',.68,1.66)
   wash(.01,.3,.44,240,2820,(_,p)=>swell(0,p)**3)
   chirp(.008,.29,.098,396,142,1.2,.024)
 })
 cue('reefWhipHit',.33,.098,.39,({layer,wash,chirp,bubbles})=>{
   layer('cableSnap',.88,1.16)
   wash(0,.171,.61,350,3160,decay)
   chirp(.009,.32,.23,243,58,4)
   bubbles(.014,.237,8,.091)
 })
 cue('reefCurtain',.36,.081,.33,({wash,put,chirp})=>{
   wash(0,.35,.14,950,3120,swell)
   for(const f of [220,332]){
     put(0,.35,.085,(t,p)=>Math.sin(t*f*6.28+Math.sin(t*167)*1.7)*swell(t,p))
     chirp(.007,.34,.072,f*2,f*4.4,1)
   }
 })
 cue('reefCurtainHit',.4,.1,.38,({chirp,wash,layer})=>{
   layer('charged',.65,1.15)
   for(const f of [271,702]){
     chirp(0,.31,.143,f,88,2.5)
     wash(.01,.36,.31,f,3540,(t,p)=>decay(t,p)*(.74+.25*Math.sin(294*t)))
   }
 })
 cue('reefWeave',.31,.078,.32,({wash,chirp})=>{
   wash(0,.25,.3,420,3210,decay)
   for(let i=0;i<3;i++){
     chirp(.013*i,.24,.086,1304-101*i,321,3)
     chirp(.013*i,.26,.059,267+52*i,948,3)
   }
 })
 cue('reefChain',.4,.078,.32,({wash,layer,chirp})=>{
   for(const t of [0,.121]){
     layer('echoMark',.52,t?1.47:1.78,t)
     chirp(t,.27,.114,t?690:420,t?1689:1213,1.8,.015)
     wash(t,.18,.26,1240,3240,decay)
   }
 })
 cue('reefChainHit',.47,.104,.407,({thud,wash,layer,chirp})=>{
   thud()
   for(const t of [0,.066]){
     layer('charged',.72,t?1.42:.88,t)
     wash(t,.31,.58,220,3330,decay)
     chirp(t,.35,.2,t?438:279,62,4)
   }
 })
 cue('reefOrbit',.35,.076,.31,({chirp,bubbles,ping})=>{
   chirp(.001,.33,.112,202,495,2)
   chirp(.017,.31,.071,1093,249,2)
   ping(.028,789,.069);bubbles(.01,.246,12,.059)
 })
 cue('reefSpiral',.2,.063,.264,({put,chirp,wash})=>{
   put(0,.196,.116,(t,p)=>Math.sin(2763*t+6113*t*t+Math.sin(75*t)*4)*Math.sin(Math.PI*Math.sqrt(p)))
   chirp(0,.19,.107,229,64,3)
   wash(.007,.17,.15,920,3260,decay)
 })
 cue('reefPrison',.42,.087,.35,({wash,chirp,put})=>{
   for(const f of [96,297,751])chirp(0,.414,.094,f,f*2.64,.8,.031)
   put(0,.405,.092,(t,p)=>Math.tanh(Math.sin(1318*t+Math.sin(t*232))*4)*swell(t,p))
   wash(.017,.39,.24,720,3050,swell)
 })
 cue('reefPrisonHit',.49,.107,.414,({thud,wash,layer,chirp})=>{
   thud();layer('detonate',.83,.94)
   for(const f of [1051,512,288])chirp(.003,.402,.116,f,f*.16,2.9)
   wash(.006,.478,.53,74,3090,(t,p)=>Math.exp(-3.9*p)*(.62+.36*Math.sin(t*83)))
 })
 cue('reefHunt',.246,.071,.29,({chirp,wash,ping})=>{
   ping(.008,742,.063)
   chirp(.003,.227,.116,1087,148,2.9)
   wash(.002,.167,.18,820,2810,decay)
 })
 cue('reefRain',.365,.079,.319,({layer,wash,chirp})=>{
   layer('gillVent',.39,1.52)
   for(let i=0;i<9;i++){
     const t=.023*i
     wash(t,.081,.257,702,3305,decay)
     chirp(t,.133,.085,1724-(i*577)%1000,170,4)
   }
 })
}
