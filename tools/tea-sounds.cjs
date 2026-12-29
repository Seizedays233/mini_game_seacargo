'use strict'
// 同一件道具分成拿起、使用两拍。短音在游戏内按动画事件触发，连击不按整段音频计时。
module.exports=function teaSounds(cue){
 const ring=(_,u)=>Math.exp(-6*u),swell=(_,u)=>Math.sin(Math.PI*u)**1.4
 const put=(name,len,render,vol=.072,peak=.31)=>cue('tea'+name,len,vol,peak,render)
 function steam(s,at,len,gain,cut=3150){
   s.wash(at,len,gain,660,cut,swell)
   s.wash(at,len,gain*.71,97,990,(_,u)=>(1-u)**1.5)
 }
 function china(s,at,hz,gain){
   s.ping(at,hz,gain)
   s.ping(at+.004,hz*1.54,gain*.4)
   s.wash(at,.037,gain*2,950,3520,ring)
 }
 // 寄存处。滑轨有等间距的滚轮声，转盘的齿轮由慢到快，柜门撞到止挡才落锁。
 put('BeltOn',.33,({layer,chirp})=>{layer('load',.8,1.32);chirp(.04,.27,.17,95,415,1.5)})
 put('Belt',.32,({wash,chirp})=>{
   wash(0,.31,.33,130,1650,swell)
   for(let i=0;i<5;i++)chirp(i*.059,.079,.16,330+i*22,83,5)
 },.058,.26)
 put('SealUp',.32,({wash,chirp})=>{
   wash(0,.18,.43,800,2980,ring);chirp(.014,.19,.16,329,617,2);chirp(.12,.19,.09,770,1130,2)
 })
 put('Stamp',.235,({thud,chirp,wash})=>{
   thud();chirp(.012,.13,.27,318,83,5);wash(.034,.16,.51,390,2360,ring)
 },.086,.34)
 put('Spindle',.37,({ping,chirp,layer})=>{layer('chainDrop',.46,1.38);ping(.03,587,.069);chirp(.012,.31,.12,83,226,1.1)})
 put('Spin',.59,({wash,chirp})=>{
   wash(0,.55,.56,96,1630,swell)
   for(let i=0;i<8;i++)chirp(.083*i-.0025*i*i,.061,.16,410+i*50,113+i*20,4)
 })
 put('Unlock',.37,({layer,ping,chirp})=>{layer('load',.55,.9);ping(.052,341,.16);chirp(.146,.17,.2,428,186,4)})
 put('Rack',.49,({layer,chirp,wash,ping})=>{
   layer('reelRush',.5,.91);wash(0,.29,.42,170,1620,swell)
   chirp(.236,.25,.28,241,43,4);ping(.242,315,.16);wash(.242,.21,.6,52,817,ring)
 },.096,.39)
 // 沿用旧的资源键，构建时原位覆盖。Cup / Pour 是茶宠金蟾的蓄力和每次落地。
 put('Cup',.49,s=>{
   // 瓷腹鼓起发出两段颤音，离地时铜钱在嘴边轻响。
   for(const t of [0,.145]){
     s.chirp(t,.132,.19,438,153,1.9,.009)
     s.chirp(t,.124,.09,862,317,2,.006)
   }
   s.chirp(.253,.202,.123,175,715,1.3,.034)
   s.wash(.219,.229,.29,170,1320,swell);s.ping(.314,1265,.081)
 })
 put('Pour',.395,s=>{
   s.thud();china(s,.008,472,.1)
   s.chirp(.006,.144,.153,278,71,3)
   s.ping(.046,1334,.106);s.ping(.118,1579,.064)
   s.bubbles(.017,.153,4,.072)
 },.083,.345)
 // Bud / Leaf 是房东查房。插入钥匙时逐齿顶起弹子，转动时锁芯咬合后扫过。
 put('Bud',.41,s=>{
   s.ping(0,983,.098);s.ping(.034,1507,.069)
   s.wash(.045,.224,.32,490,2890,swell)
   for(const t of [.063,.129,.181,.22]){
     s.chirp(t,.061,.145,784,362,4)
     s.wash(t,.045,.61,840,3310,ring)
   }
   s.chirp(.251,.142,.198,348,122,3);s.ping(.254,657,.105)
 })
 put('Leaf',.665,s=>{
   s.chirp(0,.19,.182,292,74,3);s.ping(.007,426,.114)
   s.wash(.014,.589,.55,74,1320,swell)
   for(const t of [.046,.146,.224,.29,.35,.415,.501]){
     s.wash(t,.053,.47,438,2930,ring)
     s.chirp(t,.084,.118,508,237,4)
   }
   s.chirp(.535,.128,.154,311,87,4);s.ping(.541,681,.083)
 },.081,.331)
 put('Sugar',.35,s=>{for(let i=0;i<3;i++)china(s,i*.054,1060+i*361,.064+i*.021)})
 put('Melt',.5,s=>{
   s.thud();china(s,.012,1460,.15);steam(s,.04,.39,.39)
   s.bubbles(.069,.36,9,.087)
 },.087,.35)
 put('Stack',.53,s=>{
   for(const [at,hz] of [[0,657],[.148,803],[.264,865],[.355,977]])china(s,at,hz,.109)
   s.chirp(.16,.31,.079,411,613,1.8)
 },.062)
 put('Shard',.22,s=>{
   s.chirp(0,.13,.182,379,114,5)
   for(const [t,f] of [[0,898],[.012,1710],[.038,1954],[.088,1256]])china(s,t,f,.081)
   s.wash(0,.19,.52,470,3600,ring)
 },.066,.285)
 // 炉火。炭粒的闷爆与两种茶格互换分开配音。
 put('Coals',.4,s=>{
   s.chirp(0,.39,.095,119,236,1.9)
   for(let i=0;i<6;i++)s.wash(.01+i*.061,.043,.51,391,2600,ring)
 })
 put('Flare',.33,s=>{s.thud();steam(s,.01,.3,.38,2040);s.chirp(.022,.27,.17,413,71,3)},.082,.34)
 put('Pair',.42,s=>{china(s,.002,654,.16);china(s,.165,1077,.14)})
 function swap(s,reverse){
   const lo=reverse?1040:468,hi=reverse?468:1040
   china(s,.003,lo,.109);s.chirp(.046,.27,.096,lo,hi,1.9);steam(s,.018,.386,.34);china(s,.16,hi,.081)
 }
 put('Blend',.45,s=>swap(s,false))
 put('Turn',.45,s=>swap(s,true))
 // 壶盖打水漂沿用 Fracture / Gold 两个资源键。盖沿磕一下壶口，带起一股水流。
 put('Fracture',.48,s=>{
   china(s,.001,904,.102);s.ping(.058,667,.062)
   s.wash(.066,.375,.38,107,1160,swell)
   s.wash(.133,.235,.17,480,2320,swell)
   s.chirp(.107,.292,.084,238,585,1.48,.056)
   s.bubbles(.211,.152,3,.042)
 },.061,.255)
 // 这里只合成一次触水。前沿短促，瓷盖回弹的余音在下一跳之前收净。
 put('Gold',.31,s=>{
   s.chirp(0,.138,.191,286,92,3.4,.003)
   s.wash(.001,.176,.67,110,1780,(_,u)=>(1-u)**2.4)
   s.wash(.011,.153,.29,750,2870,swell)
   s.chirp(.022,.103,.115,393,839,3.6,.005)
   s.ping(.034,904,.066)
   s.bubbles(.045,.146,5,.074)
 },.067,.275)
 put('Whisk',.43,s=>{
   for(let i=0;i<5;i++)s.wash(.073*i,.092,.42,510,2760,swell)
   s.bubbles(.016,.37,9,.099)
 })
 put('Froth',.55,s=>{
   s.bubbles(.008,.434,20,.179);s.chirp(0,.32,.16,455,98,2)
   s.wash(.014,.48,.41,132,2560,(_,p)=>(1-p)**1.5)
 },.086,.34)
 // 沸壶。翻盘的木框碰撞、茶笔擦过粗瓷、破冰与热气对冲、扣盏的空腔共鸣。
 put('Tray',.66,s=>{
   // 木盘一边磕桌，茶汤先晃向另一边，再越过盘沿。
   for(const t of [0,.091]){
     s.chirp(t,.126,.188,274,149,4);s.chirp(t,.083,.094,568,392,5)
     s.wash(t,.063,.61,130,2190,ring)
   }
   s.wash(.046,.32,.36,76,876,swell);s.bubbles(.089,.177,5,.08)
   s.wash(.25,.402,.45,138,1770,swell);s.bubbles(.313,.284,9,.09)
 })
 put('Surge',.81,s=>{
   s.thud();s.chirp(.011,.74,.21,229,45,2);s.wash(.036,.744,.83,71,1460,swell)
   s.bubbles(.012,.55,13,.074);steam(s,.28,.51,.192)
 },.096,.39)
 put('Brush',.58,s=>{
   for(const [t,n] of [[0,.27],[.2,.192],[.34,.23]])s.wash(t,n,.54,529,2280,swell)
   s.bubbles(.26,.21,4,.086)
 },.061)
 // 步步留香逐朵绽开，每朵只给一声短爆，留出能分辨下一次落笔的空隙。
 put('Scald',.227,s=>{
   s.chirp(0,.126,.185,318,84,2.7)
   steam(s,.005,.157,.38,2430)
   s.bubbles(.011,.099,4,.084);s.chirp(.048,.145,.07,612,1011,4)
 },.062,.264)
 put('Kettle',.56,s=>{
   s.bubbles(.004,.496,14,.075);steam(s,.02,.512,.25)
   s.chirp(.04,.496,.071,569,1097,.17,.24)
 })
 put('Chill',.51,s=>{
   china(s,0,1646,.087);china(s,.059,2101,.068)
   s.chirp(.018,.43,.105,1509,264,2.9);s.wash(.036,.454,.34,680,3380,swell)
   s.bubbles(.07,.35,6,.083)
 })
 put('Boil',.58,s=>{s.thud();steam(s,.006,.54,.52);s.bubbles(.012,.438,19,.13)},.097,.396)
 put('Drop',.48,s=>{china(s,0,842,.14);s.chirp(.028,.44,.12,956,207,1.41,.038);s.wash(.069,.396,.3,270,2049,swell)})
 put('Cloche',.61,s=>{
   s.thud();china(s,.009,543,.16);s.ping(.015,358,.13);s.ping(.09,604,.063)
   s.bubbles(.02,.316,6,.096);s.wash(.01,.33,.34,188,1720,ring)
 },.103,.402)
 put('Shatter',.41,s=>{
   s.wash(.001,.183,.62,610,3590,ring);s.chirp(.002,.189,.183,414,142,4)
   for(const [at,hz] of [[0,1321],[.026,881],[.075,1703],[.13,1991],[.19,1364]])china(s,at,hz,.069)
 },.081,.34)
 put('Lid',.58,s=>{china(s,0,620,.123);s.chirp(0,.31,.14,112,389,3);steam(s,.016,.54,.384)})
 put('Rage',.67,s=>{s.thud();s.bubbles(.082,.49,12,.109);s.wash(.031,.6,.46,118,1456,swell);china(s,.054,733,.143);china(s,.097,926,.08)},.089,.36)
}
