'use strict'
// 第二章两位首领的起手音。短音收尾对齐下一拍的锚落、水流、标记等现有动作，
// 同一时间点的机关、撞击和水声在这里混到一个通道，不额外占用真机播放实例。
module.exports=function trenchSounds(cue){
 const wave=x=>Math.sin(2*Math.PI*x)
 // 两支抛锚器错开数十毫秒弹出。回弹时与撞墙声同帧，保留中高频的机械声。
 cue('trenchHarpoon',.314,.078,.29,({wash,chirp,ping})=>{
   for(const [t,f] of [[0,810],[.055,1078]]){
     wash(t,.058,.47,730,3210,(_,p)=>Math.exp(-5*p))
     chirp(t,.154,.14,f,163,3.2)
     ping(t+.004,1.86*f,.048)
   }
   wash(.06,.25,.22,285,2090,(_,p)=>wave(.5*p))
 })
 // 砸地前，绞盘的离合器先“咔、嗒”脱扣，随后才是长链下放。
 cue('trenchSlam',.23,.084,.31,({thud,ping,layer,chirp})=>{
   thud();ping(.007,486,.063)
   layer('load',.65,1.65,.058)
   chirp(.112,.108,.155,443,132,4)
   ping(.121,845,.082)
 })
 // 套索从窄槽飞出，绳纤维摩擦的颤音随放线一起加速。
 cue('trenchSnare',.292,.072,.275,({wash,put,chirp})=>{
   wash(0,.29,.35,540,3220,(t,p)=>wave(.5*p)*(.68+.32*wave(t*(22+35*p))))
   put(0,.287,.117,(t,p)=>wave(t*(369+336*p)+.14*wave(t*37))*wave(.5*p)**2)
   chirp(.164,.128,.073,1730,760,2.5)
 })
 // 一排渔网坠子落水。每颗有自己的轻敲和水泡尾音。
 cue('trenchHaul',.288,.075,.29,({wash,chirp,ping,bubbles})=>{
   for(let i=0;i<6;i++){
     const t=.035*i+.006*wave(i*.37)
     ping(t,671+191*(i%3),.066)
     chirp(t,.08,.109,270+44*i,89,4.5)
     wash(t,.066,.26,162,1880,(_,p)=>Math.exp(-4*p))
   }
   bubbles(.047,.202,9,.068)
 })
 // 摆锤支轴卡紧，负重让金属的吱嘎声弯下去。
 cue('trenchSwing',.292,.077,.3,({layer,put,wash,ping})=>{
   layer('chainDrop',.62,1.72)
   ping(.018,332,.106)
   put(.039,.243,.078,(t,p)=>{
     const v=t*(418-113*p)+.184*wave(17*t)
     return (wave(v)+.56*wave(v*2.58)+.36*wave(v*4.1))*wave(.5*p)
   })
   wash(.05,.21,.16,440,1900,(_,p)=>wave(.5*p))
 })
 // 吞潮先扩张鳃囊，中低频向上聚拢，再交给持续吸水声。
 cue('trenchBreath',.845,.073,.285,({put,wash,bubbles})=>{
   put(0,.835,.124,(t,p)=>{
     const u=t*(69+30*p)+.042*wave(11*t)
     return (wave(u)+.73*wave(u*2)+.42*wave(u*3.02))*(.72+.28*wave(3.65*t))*(.39+.61*p)
   },.037)
   wash(0,.845,.38,91,1260,(_,p)=>p**1.45)
   bubbles(.24,.51,10,.042)
 })
 // 一次声呐脉冲，随后是两次衰减的井壁反射。
 cue('trenchSonar',.98,.067,.254,({put,wash})=>{
   for(const [at,gain] of [[0,.169],[.243,.105],[.499,.073]]){
     put(at,.48,gain,(t,p)=>{
       const z=914*t+.045*wave(7*t)-t*p*16
       return (wave(z)+.28*wave(z*1.017)+.31*wave(z*1.99))*Math.exp(-2.6*p)
     },.007)
     wash(at,.14,gain*.7,437,1862,(_,p)=>Math.exp(-6*p))
   }
 })
 // 灯饵弹出时短促的颚骨摩擦。第一枚灯点在第 0.16 秒亮起。
 cue('trenchSnap',.155,.082,.296,({chirp,wash})=>{
   for(const [at,f] of [[0,753],[.031,1137],[.09,521]]){
     chirp(at,.063,.111,f,112,3)
     wash(at,.062,.42,330,2560,(_,p)=>Math.exp(-5*p))
   }
 })
 // 压暗全场：气泡闭合，两层噪声依次被切断，末端只剩低沉水压。
 cue('trenchHush',.56,.065,.245,({wash,chirp,bubbles})=>{
   wash(0,.19,.215,820,3124,(_,p)=>1-p)
   wash(0,.43,.265,156,1159,(_,p)=>1-p)
   chirp(.03,.53,.14,254,54,1.28,.025)
   chirp(.018,.34,.074,608,79,2,.019)
   bubbles(0,.145,4,.04)
 })
 // 潜猎：体型庞大的鱼潜入暗处时，尾鳍扫过一次，枪声标记留给后续交互。
 cue('trenchHunt',.54,.071,.272,({wash,put,bubbles})=>{
   wash(0,.505,.42,75,1116,(_,p)=>wave(.5*p)**2)
   put(.018,.515,.128,(t,p)=>{
     const v=140*t-53*t*p+.056*wave(9*t)
     return (wave(v)+.47*wave(v*2)+.31*wave(v*3.02))*wave(p*.5)*(.67+.33*wave(t*6))
   })
   bubbles(.27,.2,6,.036)
 })
 // 分身：从同一振动分裂成三条不同方向的声纹，在三盏灯依次亮起前退清。
 cue('trenchTrio',.465,.068,.254,({chirp,wash})=>{
   for(const end of [164,467,1290])chirp(0,.458,.078,456,end,.84,.042)
   wash(0,.465,.235,273,1583,(_,p)=>wave(p*.5))
 })
}
