'use strict'
// 音效用 PCM 离线生成。两首配乐由 orchestra.py 单独渲染。
const RATE=16000,TAU=Math.PI*2,hz=m=>440*2**((m-69)/12),sin=x=>Math.sin(TAU*x)
function track(seconds,rate=RATE){
 const n=Math.round(rate*seconds),a=new Float64Array(n)
 let seed=7519407
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function put(at,len,level,voice,attack=.003){
   const size=Math.round(len*rate),start=Math.round(at*rate)
   for(let i=0;i<size;i++){
     const j=start+i
     if(j<0||j>=n)continue
     const t=i/rate
     a[j]+=Math.min(1,t/attack,(size-i-1)/(rate*.008))*level*voice(t,i/size)
   }
 }
 function wash(at,len,level,lo,hi,env){
   let u=0,v=0
   const l=1-Math.exp(-TAU*lo/rate),h=1-Math.exp(-TAU*hi/rate)
   put(at,len,level,(t,p)=>{const e=noise();u+=l*(e-u);v+=h*(e-v);return (v-u)*env(t,p)},.0006)
 }
 function chirp(at,len,level,start,end,decay=5,attack=.0015){
   put(at,len,level,(t,p)=>sin(t*(start+(end-start)*p*.5))*Math.exp(-decay*p),attack)
 }
 function glass(at,len,level,f){
   put(at,len,level,(t,p)=>{
     const z=f*t+.007*sin(4*t)
     return Math.exp(-4.3*p)*(sin(z)+.34*sin(2.006*z)*Math.exp(-11*t)+.18*sin(3.924*z)*Math.exp(-19*t))
   },.004)
 }
 function mix(targetRms,peakCap,drive){
   // 只给金属和爆炸等瞬态较大的音效软限幅，避免几个噪声尖峰压低整段音量。
   if(drive)for(let i=0;i<n;i++)a[i]=Math.tanh(drive*a[i])
   let sum=0,peak=0
   for(const x of a){sum+=x*x;peak=Math.max(peak,Math.abs(x))}
   const gain=Math.min(peakCap/peak,targetRms/Math.sqrt(sum/n))
   const wav=Buffer.alloc(44+n*2)
 wav.write('RIFF');wav.writeUInt32LE(36+2*n,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(2*rate,28)
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(2*n,40)

   for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(a[i]*gain*32767),44+i*2)
   return wav
 }
 return {put,wash,chirp,glass,mix,noise}
}
function soundBank(){
 const bank={}
 const fx=(name,len,render,rms=.091,peak=.37,drive=0)=>{const clip=track(len);render(clip);bank[name]=clip.mix(rms,peak,drive)}
 const notes=(pitches,step,dur)=>({glass})=>pitches.forEach((m,i)=>glass(i*step,dur,1,hz(m)))
 // 拟声短音。用声带基频的整数倍模拟元音共振，轻微阶梯化保留像素颗粒。
 // 每人四个不同口型，加上问句上扬、句尾收低两种尾音。
 const vowels=[
   [.090,.89,1.07,430,960],[.082,1.17,1.02,620,1720],
   [.094,.97,.84,710,1220],[.081,1.04,1.22,345,1960],
   [.135,.94,1.36,555,1510],[.129,1.03,.74,445,1040]
 ]
 for(const [actor,pitch,throat,volume] of [['Chi',225,1,.058],['Bo',317,1.13,.053],['Crab',139,.82,.045],['Queen',252,.94,.044]]){
   vowels.forEach(([len,lo,hi,f1,f2],index)=>{
     const crab=actor==='Crab',bo=actor==='Bo',queen=actor==='Queen'
     fx('talk'+actor+index,len,({put,wash})=>{
       let phase=0
       const count=Math.min(19,Math.floor(3940/(pitch*Math.max(lo,hi))))
       const waves=Array.from({length:count},(_,j)=>{
         const f=(j+1)*pitch*(lo+hi)*.5
         const resonance=(center,width)=>Math.exp(-(((f-center*throat)/width)**2))
         return (.6/(j+1)+.94*resonance(f1,196)+.47*resonance(f2,242)+.13*resonance(2700,356))/Math.sqrt(j+1)
       })
       wash(0,.022,bo?.27:.17,920,3970,(_,p)=>(1-p)**2)
       put(.003,len-.003,1,(t,p)=>{
         const sweep=lo+(hi-lo)*p+.053*sin(.5*p)-.12*Math.exp(-t*190)
         const f=pitch*sweep*(1+(queen?.038*sin(13*t):crab?.045*sin(41*t):.006*sin(19*t)))
         phase+=f/RATE
         let v=0
         for(let i=0;i<waves.length;i++)v+=sin((i+1)*phase)*waves[i]
         if(crab)v=v*(.76+.24*sin(phase*.5))+.36*sin(.5*phase)
         if(bo)v+=.17*sin(phase*2.04)
         if(queen)v=.67*v+.36*sin(phase*.5)+.18*sin(phase*1.49)
         const steps=queen?64:bo?19:crab?12:24
         return Math.round(Math.tanh(v*1.1)*steps)/steps*Math.min(1,(1-p)*2.7)*(.86+.14*sin(p*.82))
       },.007)
     },volume*(index===5?.86:1),.225)
   })
 }
 // 把已有的六种元音短音重新采样，削去尖亮的高频和长尾。
 // 前段有短促的水滴式起音，后段压成低位深的电台颗粒。老焦取投递员原音降调、放慢。
 function filterVoice(wav,ratio,duration,smooth,grain,level){
   const n=(wav.length-44)/2
   const sample=i=>i>=0&&i<n?wav.readInt16LE(44+i*2)/32768:0
   const dst=track(duration)
   let pos=0,low=0,body=0
   dst.put(0,duration,1,(t,q)=>{
     // 口型从亮变暗，保留原来的尾音升降。插值后滤波，避免变速产生毛刺。
     const base=Math.floor(pos),part=pos-base
     const v=sample(base)*(1-part)+sample(base+1)*part
     pos+=ratio*(.96+.17*Math.exp(-t*96))
     low+=smooth*(v-low)
     body+=.23*(low-body)
     const shaped=Math.tanh((.5*low+.5*body)*10)
     const decay=Math.min(1,(1-q)*3.1)*(.68+.32*Math.exp(-q*5))
     return Math.round(shaped*grain)/grain*decay
   },.005)
   return dst.mix(level,.19,0)
 }
 for(let i=0;i<6;i++){
   const chi=bank['talkChi'+i],tail=i>=4
   for(const [who,src,ratio,duration,smooth,grain,level] of [
     ['Jiao',chi,.67,tail?.166:.123,.42,10,.048],
     ['Bo',bank['talkBo'+i],.84,tail?.128:.086,.52,9,.044],
     ['Chi',chi,.86,tail?.125:.09,.49,11,.048],
     ['Crab',bank['talkCrab'+i],.93,tail?.126:.088,.61,8,.042],
     ['Queen',bank['talkQueen'+i],.89,tail?.135:.092,.47,16,.041]
   ])bank['talk'+who+i]=filterVoice(src,ratio,duration,smooth,grain,level*(i===5?.88:1))
 }
 fx('start',.69,notes([57,62,69,76],.078,.45))
 fx('click',.108,({glass,chirp})=>{glass(.012,.096,.53,935);chirp(0,.043,1,650,436)},.067,.25)
 for(const [name,len,pitch,end,noise,vol] of [['nail',.125,349,60,520,.072],['rifle',.08,568,206,1120,.06],['spear',.47,1440,125,400,.11],['pop',.29,235,51,330,.075]]){
   fx(name,len,({wash,chirp,put})=>{
     wash(0,len*.57,1.28,noise,5100,(t,p)=>Math.exp(-5*p))
     chirp(0,len*.6,.68,pitch,end,4);chirp(.005,len*.92,.62,pitch*.47,67,4)
     if(name==='spear')put(0,.34,1,(t,p)=>sin(83*t+8*(1-Math.exp(-34*t)))*Math.exp(-6*p))
     if(name==='pop')chirp(.08,.18,.42,236,690)
   },vol,.38)
 }
 // 头盔受击：先是有金属壳共振的撞击，再接气阀泄压和两颗气泡。与命中小怪的短音区分。
 fx('hurt',.43,({wash,chirp,put})=>{
   wash(0,.045,1.3,480,4450,(_,p)=>Math.exp(-6*p))
   chirp(.002,.16,.88,307,72,3)
   put(.004,.18,.48,(t,p)=>(sin(488*t)+.55*sin(792*t)+.27*sin(1219*t))*Math.exp(-5*p))
   wash(.044,.36,1.05,1420,4880,(t,p)=>(1-Math.exp(-85*t))*Math.exp(-3*p)*(.85+.15*sin(27*t)))
   chirp(.128,.081,.29,423,852,2.7,.004)
   chirp(.213,.116,.23,276,596,3.2,.006)
 },.106,.46,1.75)
 // 弹头敲击甲壳，短促的敲击和低沉的水压声先后抵达，连射时不叠尾音。
 fx('impact',.105,({wash,put})=>{
   wash(0,.041,1.3,780,3850,(t,p)=>Math.exp(-5*p))
   put(0,.063,.53,(t,p)=>(sin(672*t)+.44*sin(1146*t)+.22*sin(1760*t))*Math.exp(-5.6*p),.0009)
   put(.004,.101,.74,(t,p)=>sin(184*t+.86*(1-Math.exp(-212*t)))*Math.exp(-5*p))
   wash(.008,.08,.94,120,770,(t,p)=>Math.exp(-4*p))
 },.042,.19)
 // 暴击时金属外壳共振，高频先退，留一点闷在水下的回响。
 fx('critical',.23,({wash,put,chirp})=>{
   // 给同帧的枪响和受击音让出最初的 8 毫秒。
   wash(.008,.071,1.44,550,4010,(t,p)=>Math.exp(-6*p))
   chirp(.011,.122,.83,344,111,4.7)
   for(const [f,v,len] of [[784,.58,.22],[1263,.38,.165],[2098,.23,.11],[3065,.13,.074]]){
     put(.010,len,v,(t,p)=>sin(f*t+.022*sin(9*t))*Math.exp(-4.6*p),.001)
   }
   wash(.037,.168,.67,155,1250,(t,p)=>Math.exp(-4*p))
 },.063,.30)
 // 徽章先裂开，再散成大小不一的冰晶。错开受击音的低频撞击。
 fx('badgeBreak',.33,({wash,put})=>{
   wash(.012,.062,1.55,950,4740,(t,p)=>Math.exp(-6*p))
   for(const [at,f,v] of [[.015,898,1],[.032,1465,.68],[.059,1194,.61],[.096,1767,.37],[.123,1106,.38],[.181,1518,.22]]){
     wash(at,.044,v,1090,3750,(t,p)=>Math.exp(-5*p))
     put(at,.145,v*.64,(t,p)=>(sin(f*t)+.39*sin(f*1.891*t)*Math.exp(-7*p))*Math.exp(-5*p),.0012)
   }
 },.048,.24)
 fx('wave',.65,({chirp,wash})=>{chirp(0,.53,1,329,50,4);chirp(.04,.51,.54,658,103,4);chirp(.13,.52,.37,218,41);wash(.07,.46,.93,78,1750,(t,p)=>Math.sin(Math.PI*p)**2*Math.exp(-3*p))})
 fx('dash',.38,({wash,chirp})=>{wash(0,.38,1.45,306,3850,(t,p)=>Math.sin(Math.PI*p**.5)**2);chirp(.008,.36,.39,159,659,4,.017);chirp(.04,.25,.33,268,59,4,.012)},.078,.33)
 fx('net',.38,({wash,chirp})=>{for(let i=0;i<5;i++){wash(.044*i,.12,1.35,430,4060,(t,p)=>Math.exp(-6*p));chirp(i*.044,.168,.61,460-69*i,137-17*i,5)}})
 fx('load',.25,({wash,chirp})=>{for(const z of [0,.135]){wash(z,.09,1,640,3810,(t,p)=>Math.exp(-6*p));chirp(z,.086,.48,z===0?398:326,165)}},.068)
 fx('ready',.18,notes([74,81],.049,.13),.064)
 // 送达时用《早安，青屿港》的两声呼唤、三声应答。让过锁链的第一响，最后落在 D 大调。
 fx('clear',1.85,({glass,put})=>{
   for(const [at,m,len,v] of [[.055,69,.37,.84],[.205,74,.44,1],[.505,78,.35,.84],[.655,76,.31,.76],[.805,74,1.03,1]]){
     glass(at,len,v,hz(m))
     put(at+.007,len,.62*v,(t,p)=>(sin(hz(m-12)*t)+.17*sin(hz(m)*3*t))*Math.exp(-5*p),.012)
   }
   for(const [i,m] of [50,57,62,66,69].entries()){
     put(.80+.022*i,.96,.26,(t,p)=>sin(hz(m)*t+.016*sin(4*t))*Math.exp(-3*p),.065)
   }
   glass(.947,.82,.26,hz(81));glass(1.085,.76,.17,hz(86))
 },.104,.41)
 fx('oxygen',.46,({chirp,glass})=>{for(const [i,f] of [365,549,730].entries())chirp(i*.086,.155,1,f,f*2.4,4,.008);glass(.18,.28,.4,hz(81))},.074)
 // 短促的电子蜂鸣，三连响间隔由战斗时钟控制，便于在补氧后立刻取消。
 fx('low',.11,({chirp})=>{
   chirp(0,.105,1,1040,1040,.55,.006)
   chirp(0,.095,.23,2080,2080,.95,.005)
 },.126,.32)
 fx('attack',.39,({put,wash,chirp})=>{
   for(const z of [0,.076]){wash(z,.074,1,440,3980,(t,p)=>Math.exp(-4*p));chirp(z,.062,.47,562,140)}
   put(.024,.36,.56,(t,p)=>sin(t*(167+114*p)+.49*sin(38*t))*(.67+.33*sin(19*t))*Math.sin(Math.PI*p)**.8)
 })
 fx('sting',.32,({chirp})=>{chirp(0,.24,.84,890,282);chirp(.05,.27,.46,575,162)},.073)
 fx('pickup',.49,notes([64,71,76,81],.059,.31),.08)
 fx('empty',.139,({chirp})=>{chirp(0,.072,1,219,160);chirp(.066,.072,.8,165,100)},.06)
 // 渡船长鸣。气压升起时音高略抬，松阀后高频先退，留下较暗的岸壁回声。
 fx('horn',2.76,({put,wash})=>{
   wash(0,.33,.5,300,2380,t=>Math.exp(-15*t))
   wash(.05,1.76,.28,135,1350,(t,p)=>Math.sin(Math.PI*p)**.5)
   for(const [at,gain,bright] of [[.035,1,1],[.187,.36,.64],[.361,.24,.46],[.59,.16,.27],[.83,.095,.18]]){
     let phase=0
     put(at,1.93,gain,t=>{
       const release=Math.max(0,t-1.46)
       const pressure=(1-Math.exp(-21*t))*Math.exp(-59*release*release)
       const drift=.56*sin(1.14*t)+.21*sin(4.2*t)+.33*sin(17*t)
       phase+=(143.4-11*Math.exp(-18*t)-29*release+drift)/RATE
       const bell=sin(phase)+.83*sin(2*phase+.08)+.61*sin(3*phase+.27+.045*sin(7.1*t))
         +.45*sin(.5*phase)+.17*sin(2.523*phase)
       const edge=.42*sin(4*phase-.03)+.23*sin(5*phase+.21)+.16*sin(6*phase)+.1*sin(8*phase)+.07*sin(9*phase)
       return pressure*(bell+bright*pressure*edge)*(.92+.043*sin(2.1*t)+.038*sin(7.8*t)+.019*sin(23*t))
     },.026)
   }
 },.105,.41)
 fx('lose',1.33,notes([69,65,64,57],.183,.78),.086)
 // 左右链环交替滑过吊耳，面板落到最低点时收紧，随后轻响一次。
 fx('chainDrop',.53,({put,wash,chirp})=>{
   for(const [i,at] of [0,.059,.103,.139,.171,.20,.23,.267,.308,.35,.429].entries()){
     const f=[734,956,813,1067][i%4],v=i===10?.14:i===9?1:.48+.18*sin(i*.38)
     wash(at,.04,v,850,4650,(t,p)=>Math.exp(-6*p))
     for(const m of [1,1.67,2.52])put(at,.1,v/m,(t,p)=>sin(f*m*t)*Math.exp(-(4+m)*p),.001)
   }
   chirp(.35,.15,.84,297,130,4)
   chirp(.429,.098,.14,286,140,5)
 },.058,.29)
 // 三种门共用液压滑轨。开启先退销、泄压，合拢时电机降调，撞合由画面到位时单独触发。
 for(const [name,len,pitch] of [['hatchOpen',.5,215],['gateOpen',.86,146],['gateClose',.55,177]]){
   fx(name,len,({put,wash,chirp})=>{
     const opening=name!=='gateClose',travel=opening?len-.12:len
     if(opening){
       chirp(0,.092,.72,pitch*4.5,pitch*1.8,5)
       wash(.014,.31,1.4,620,3440,(t,p)=>Math.exp(-3.4*p))
       for(const [i,f] of [481,663,537].entries())chirp(.07+i*.059,.10,.21,f,1.82*f,4,.006)
       wash(travel,.09,1.34,450,3250,(t,p)=>Math.exp(-5*p))
       chirp(travel,.12,.59,pitch*2.2,pitch*.71,4)
       put(travel,.12,.32,(t,p)=>(sin(746*t)+.64*sin(1270*t))*Math.exp(-4*p),.001)
     }
     const rail=(t,p)=>Math.sin(Math.PI*p)**.67*(.78+.22*sin(24*t-.39*sin(p)))
     wash(.035,travel-.035,1.72,154,1370,rail)
     put(.035,travel-.035,.28,(t,p)=>{
       const z=pitch*t*(opening?.91+.25*p:1.56-.37*p)+.05*sin(18*t)
       return rail(t,p)*(sin(z)+.58*sin(z*2.01)+.43*sin(z*3.07)+.26*sin(z*5.11))
     })
     for(const [i,q] of [.11,.26,.38,.48,.57,.66,.77,.89].entries()){
       const f=pitch*(i%2?4.28:5.53)
       wash(q*travel,.043,.73,840,3470,(t,p)=>Math.exp(-5*p))
       put(q*travel,.058,.30,(t,p)=>(sin(f*t)+.42*sin(1.91*f*t))*Math.exp(-4*p),.001)
     }
   },.085,.35,1.1)
 }
 // 潜艇只用低中频，独立用 8 kHz 单声道合成。引擎和尾流共用桨叶节奏。
 const {voyageSeconds,arrivalSeconds}=require('../minigame/docking')
 for(const [name,len,from,to] of [['subEngine',1.45,82,167],['subVoyage',voyageSeconds,160,143],['subArrive',arrivalSeconds,152,65]]){
   const {put,wash,chirp,mix}=track(len,8000)
   const cruise=name==='subVoyage',arrive=name==='subArrive'
   const envelope=(t,p)=>Math.min(1,t/.16,(len-t)/.22)*(.40+.60*Math.sin(Math.PI*p))
   const phase=(t,p)=>t*(from+.5*(to-from)*p)+.035*sin(3.5*t)
   const pulse=(t,p)=>envelope(t,p)*(.72+.28*sin(phase(t,p)/12))
   put(0,len,.46,(t,p)=>{
     const z=phase(t,p)
     return pulse(t,p)*(.78*sin(z)+sin(2*z+.11)+.49*sin(3*z)+.18*sin(5*z))
   })
   wash(0,len,1.55,132,980,pulse)
   wash(0,len,.52,810,2620,(t,p)=>envelope(t,p)*(.8+.2*sin(phase(t,p)/6)))
   if(cruise){
     // 镜头跟上艇身时发出一次探测声，岩壁传回两次逐渐变暗的回波。
     for(const [at,gain,f] of [[.60,.64,932],[.99,.28,917],[1.50,.14,903]]){
       chirp(at,.81,gain,f,f*.965,5,.012)
       chirp(at,.34,gain*.38,2*f,1.96*f,6,.007)
     }
   }else if(arrive){
     // 入坞反推，泄压声收在锁销落下之前。
     wash(.94,.59,1.18,380,2070,(_,p)=>Math.sin(Math.PI*p)**2)
     chirp(1.21,.31,.38,310,108,3,.026)
   }else{
     wash(.08,.48,1.21,520,2450,(_,p)=>Math.sin(Math.PI*p)**2)
     chirp(.08,.48,.31,149,423,3,.032)
   }
   bank[name]=mix(cruise?.066:.074,.30,1.08)
 }
 // 闸门撞合后，锁销再落下。门板与销舌用不同的金属共振频率。
 fx('gateLock',.62,({put,wash,chirp})=>{
   for(const [at,f,weight] of [[0,158,1],[.091,436,.49],[.143,304,.78]]){
     wash(at,.107,1.44*weight,450,3680,(t,p)=>Math.exp(-5*p))
     chirp(at,.126,.67*weight,f*1.8,f*.44,5)
     for(const [mode,vol] of [[1,.60],[1.49,.49],[2.68,.43],[4.13,.27],[7.19,.17]]){
       put(at,.46,weight*vol,(t,p)=>sin(f*mode*t)*Math.exp(-(4+mode)*p),.001)
     }
   }
   put(.143,.47,.22,(t,p)=>(sin(957*t)+.54*sin(1560*t))*Math.exp(-4*p),.001)
   wash(.025,.55,1.25,56,560,(t,p)=>Math.exp(-4*p))
 },.104,.41,1.4)
 // 甲壳迸裂后压低音高，叠加不规则颤动和能在手机扬声器上听清的泛音。
 fx('crabRage',1.08,({put,wash,chirp})=>{
   for(const [at,f] of [[0,946],[.041,583],[.113,778],[.147,402]]){
     wash(at,.124,1.46,770,4190,(t,p)=>Math.exp(-6*p))
     chirp(at,.12,.73,f,f*.32,5)
   }
   put(.105,.96,.81,(t,p)=>{
     const z=128*t-28*t*t+.14*sin(6*t)+.041*sin(35*t)
     const growl=sin(z)+.65*sin(2*z)+.35*sin(3.01*z)+.28*sin(4.99*z)
     return growl*(.77+.15*sin(21*t)+.08*sin(39*t))*Math.min(1,2.4*(1-p))**2
   },.075)
   wash(.08,1,1.3,110,1110,(t,p)=>Math.sin(Math.PI*Math.sqrt(p))**2)
 },.123,.44)
 // 钳击以低沉的撞击为主，随后是短促的碎礁声与水下回响。
 fx('clawHit',.45,({put,wash,chirp})=>{
   put(0,.44,.85,(t,p)=>{
     const z=57*t+4.5*(1-Math.exp(-46*t))
     return (sin(z)+.57*sin(2*z)+.33*sin(3.05*z))*Math.exp(-5*p)
   })
   wash(.002,.27,1.28,98,1630,(t,p)=>Math.exp(-4*p))
   for(const at of [.028,.061,.114])wash(at,.082,.56,470,2980,(t,p)=>Math.exp(-5*p))
   chirp(.082,.34,.37,195,58,4,.014)
 },.091,.35)
 // 引信从嘶声中冒出两声短促警报，留出约 40 毫秒给爆炸的起音。
 fx('fuse',.31,({chirp,wash})=>{
   wash(0,.28,.4,1160,3900,(t,p)=>(.52+.48*p)*(.78+.22*sin(t*51)))
   for(const [at,f] of [[0,953],[.144,1260]]){
     chirp(at,.106,.88,f,f*1.12,2.45)
     chirp(at,.068,.31,f*1.96,f*1.53,4)
   }
 },.077,.29)
 // 桶壁炸裂后是下沉的压力波。中频泛音和二次冲击保留小扬声器上的爆破感。
 fx('detonate',.81,({put,wash,chirp})=>{
   // 错开同帧受伤、敌人击败及下一桶引信的初始峰值。
   wash(.013,.18,1.82,430,4070,(t,p)=>Math.exp(-5*p))
   wash(.022,.43,1.84,173,2100,(t,p)=>Math.exp(-4*p))
   put(.017,.68,1.1,(t,p)=>{
     const z=62*t+4.2*(1-Math.exp(-42*t))
     return (sin(z)+.65*sin(2.05*z)+.46*sin(3.09*z)+.29*sin(4.98*z))*Math.exp(-5.7*p)
   })
   wash(.066,.74,2.7,60,780,(t,p)=>Math.exp(-4*p)*(.84+.16*sin(t*17)))
   chirp(.083,.33,.64,209,57,5,.012)
   for(const [i,f] of [1270,805,1750,641].entries()){
     const at=.045+.018*i*i
     wash(at,.081,.66,550,3020,(t,p)=>Math.exp(-5*p))
     chirp(at,.10,.24,f,f*.75,5)
   }
   for(const at of [.19,.27,.37,.48])chirp(at,.11,.123,271+at*650,497+at*1060,4,.006)
 },.126,.45,1.17)
 fx('bossCall',1.14,({put,wash,chirp})=>{
   chirp(0,.39,.88,178,49,4)
   wash(.04,.86,1.1,90,1460,(t,p)=>Math.sin(Math.PI*p)**2)
   for(const [i,m] of [53,50].entries())put(.035+i*.27,i?.83:.28,.72,(t,p)=>{
     const z=hz(m)*t+.086*sin(t*6)-.36*Math.exp(-16*t)
     return (sin(z)+.58*sin(z*1.503)+.35*sin(z*2)+.23*sin(z*3))*Math.min(1,3*(1-p))
   },.043)
 },.122,.45)
 fx('barrage',.225,({wash,chirp})=>{
   for(const t of [0,.055,.11]){
     wash(t,.109,.85,380,3540,(t,p)=>Math.exp(-5*p))
     chirp(t,.112,.74,479-990*t,69,4)
   }
 },.076,.31)
 fx('bossFall',1.83,({put,wash,chirp,glass})=>{
   put(0,.93,.63,(t,p)=>sin(t*(208-85*p)+.51*sin(18*t))*(1-p))
   for(const i of [0,.19,.37,.46]){
     wash(i,1.13,1.95,86,2310,(t,p)=>Math.exp(-5*p))
     chirp(i,.74,.79,134-101*i,32,4)
   }
   for(const [i,m] of [50,57,62,65,69,76].entries())glass(.6+.073*i,.85,.41,hz(m))
 },.118,.47)
 // 水下霰弹的短促冲击、蓄能枪的低鸣、环刃的扫频和双帘机械快门。
 fx('scatter',.42,({wash,chirp})=>{
   wash(0,.38,1.9,98,2670,(t,p)=>Math.exp(-6*p))
   for(const at of [0,.012,.021,.036])chirp(at,.25,.61,315+at*3200,51,7)
 },.096,.42)
 fx('charged',.56,({wash,chirp})=>{
   chirp(0,.11,.48,420,1340,2);chirp(.03,.49,.84,570,67,5)
   wash(.04,.37,1.45,73,1420,(t,p)=>Math.exp(-5*p))
 },.086,.37)
 fx('disc',.55,({wash,chirp})=>{
   for(const f of [490,726,979])chirp(0,.44,.25,f,f*1.45,4)
   wash(.015,.49,1.32,370,2930,(t,p)=>Math.sin(Math.PI*p)*(1-p))
 },.061,.32)
 fx('shutter',.43,({wash,chirp})=>{
   for(const at of [0,.018,.097,.132]){
     wash(at,.07,1.7,510,4900,(t,p)=>Math.exp(-7*p))
     chirp(at,.09,.52,at>.08?1400:930,210,6)
   }
   chirp(.17,.19,.13,1230,840,3)
 },.079,.38)
 // 第二章开场用 8 kHz 单声道。门铃和快门接收器都留出对白的空间。
 const scene=(name,len,render,rms,peak)=>{
   const clip=track(len,8000)
   render(clip);bank[name]=clip.mix(rms,peak)
 }
 scene('pierBell',1.5,({put,chirp,wash})=>{
   // 门闩先动，开门放进一阵港风，悬铃摆动中轻碰第二次。
   wash(0,.11,.91,420,2680,(t,p)=>Math.exp(-6*p))
   chirp(.008,.13,.35,302,106,5)
   wash(.04,1.46,.56,78,634,(t,p)=>Math.sin(Math.PI*p)*(.75+.19*sin(1.9*t)+.06*sin(9*t)))
   for(const [at,gain] of [[.16,1],[.38,.44]]){
     wash(at,.04,.61*gain,620,2910,(t,p)=>Math.exp(-6*p))
     for(const [f,v,decay] of [[835,.55,4],[841,.29,5],[1361,.31,7],[2132,.21,12],[2946,.09,21]]){
       put(at,1.5-at,gain*v,(t,p)=>sin(f*t+.05*sin(3*t))*Math.exp(-p*decay),.0013)
     }
   }
 },.051,.26)
 scene('trenchRush',1.5,({put,chirp,wash})=>{
   // 吸水声逼近镜头。水压下滑的同时保留手机外放能听见的中频谐波。
   const swell=t=>t<.76?Math.sin(t/.76*Math.PI/2)**2:Math.exp(-5*(t-.76))
   wash(0,1.5,1.7,52,896,t=>swell(t)*(.83+.13*sin(6*t)+.04*sin(21*t)))
   wash(.25,.54,.86,630,2350,(t,p)=>p*p)
   put(0,1.5,.59,t=>{
     const z=61*t+22*(1-Math.exp(-3.5*t))+.04*sin(8*t)
     return swell(t)*(sin(z)+.47*sin(2*z)+.36*sin(3*z)+.24*sin(4*z))
   })
   // 挂扣拉紧、绷断，余下两片金属在水中短暂碰撞。
   put(.48,.28,.21,(t,p)=>sin(t*(347+264*p))*p*p)
   wash(.76,.091,2.2,451,3200,(t,p)=>Math.exp(-7*p))
   chirp(.76,.1,.85,1485,417,6,.0007)
   chirp(.77,.26,.83,258,57,5)
   for(const f of [738,1116,1835])chirp(.801,.24,.32,f,f*.97,6)
 },.082,.36)
 scene('cameraSink',2,({put,wash,chirp})=>{
   wash(0,2,.87,58,482,(t,p)=>Math.min(1,t*8)*(1-p)**1.3*(.77+.23*sin(3*t)))
   chirp(0,1.8,.36,266,63,3,.115)
   // 单个泡破裂时音高上扬，整簇气泡则渐疏、渐远。
   for(const [at,f] of [[.015,484],[.064,936],[.108,662],[.19,1153],[.22,435],[.31,873],[.43,524],[.48,706],[.69,382],[.83,740],[1.09,423],[1.15,662],[1.44,352],[1.73,543]]){
     const gain=.84*(1-at/2)**.8
     put(at,.135,gain,(t,p)=>{
       const z=f*t*(1+.55*p)
       return (sin(z)+.15*sin(2*z))*Math.exp(-6*p)
     },.005)
     wash(at,.085,.42*gain,352,1770,(t,p)=>Math.exp(-4*p))
   }
 },.054,.26)
 scene('receiver',.4,({put})=>{
   for(const [at,f] of [[0,986],[.155,1318]]){
     put(at,.125,.83,(t,p)=>(sin(f*t)+.13*sin(f*t*2))*Math.min(1,(1-p)*2)**2,.008)
     put(at+.058,.173,.12,(t,p)=>sin(f*t)*Math.exp(-4*p),.009)
   }
 },.056,.21)
 // 海沟首领预演的音色。每个动作只占一个微信音效通道，起手和命中由战斗帧分别触发。
 function cue(name,len,rms,peak,render){
   const {put,wash,chirp,mix,noise}=track(len,8000)
   // 将原有音色提前混入，线性插值变速，降采样前用短窗软化过高的分音。
   function layer(id,gain,speed=1,at=0){
     const wav=bank[id],rate=wav.readUInt32LE(24),n=(wav.length-44)/2
     const sample=i=>wav.readInt16LE(44+2*Math.min(n-1,Math.max(0,i)))
     const smooth=i=>(sample(i-1)+2*sample(i)+sample(i+1))/131072
     put(at,Math.min(len-at,(n-1)/(speed*rate)),gain,t=>{
       const z=t*rate*speed,k=Math.floor(z),f=z-k
       return smooth(k)*(1-f)+smooth(k+1)*f
     },.0005)
   }
   function bubbles(at,span,count,vol){
     for(let j=0;j<count;j++){
       const p=(j+.5+.34*sin(j*.41))/count,f=318+784*sin(.19*j+.17)**2
       const t=at+p*span
       chirp(t,Math.min(len-t,.097+.037*sin(j*.23)),vol*(1-.64*p),f,1.87*f,5,.005)
     }
   }
   function ping(at,f,vol){
     for(const [r,v] of [[1,1],[1.005,.42],[2.37,.24],[3.54,.13]]){
       if(r*f<3750)chirp(at,Math.min(len-at,.39),vol*v,r*f,r*f*.98,4+r,.002)
     }
   }
   function thud(){
     chirp(0,Math.min(len,.59),.17,103,43,5)
     chirp(0,.29,.105,224,71,4)
     wash(0,Math.min(.34,len),.36,74,1760,(_,p)=>Math.exp(-6*p))
   }
   render({put,wash,chirp,layer,bubbles,ping,thud,noise})
   bank[name]=mix(rms,peak,2.32)
 }
 cue('anchorFire',.31,.082,.32,({layer,wash,chirp})=>{
   layer('spear',.61,1.13)
   chirp(0,.31,.089,840,261,1)
   wash(0,.31,.22,374,3355,(_,p)=>sin(p*.5))
 })
 cue('anchorSet',.33,.086,.34,({layer,ping,thud})=>{
   layer('clawHit',.44,1.19);thud();ping(.01,726,.084);ping(.027,898,.047)
 })
 cue('reelWind',.55,.071,.28,({layer,put,wash,chirp})=>{
   layer('load',.42,.96)
   put(0,.55,.086,(t,p)=>{
     const gear=t*(95+55*p)
     return (.42+.58*p)*(sin(gear)+.44*sin(2*gear)+.23*sin(4*gear))*(.75+.25*sin(gear/9))
   },.035)
   for(let j=0;j<15;j++){
     const at=.55*(1-Math.sqrt(1-.98*j/16))/.86
     wash(at,.049,.24,668,3450,(_,p)=>Math.exp(-6*p))
     chirp(at,.065,.052,484,204)
   }
   chirp(0,.55,.066,274,628,.1,.48)
 })
 function swing(len){
   return ({wash,chirp,layer,bubbles})=>{
     wash(0,len,.47,121,2360,(_,p)=>sin(p*.5)**.82)
     chirp(0,len,.095,657,137,1.6,.045)
     layer('chainDrop',.61,.73)
     if(len<.5)layer('dash',.58,.94)
     bubbles(.08,len-.16,10,.057)
   }
 }
 cue('reelRush',.41,.096,.36,swing(.41))
 cue('reelSwing',.8,.081,.33,swing(.8))
 cue('reelSlam',.64,.103,.39,({layer,thud,bubbles})=>{
   thud();layer('detonate',.73,.78)
   for(let j=0;j<10;j++)layer('impact',.64-.032*j,.65+j%3*.34,.038+j**1.38*.021)
   bubbles(.1,.47,11,.047)
 })
 cue('cableSnap',.38,.089,.34,({layer,chirp,wash,ping})=>{
   layer('badgeBreak',.88)
   wash(0,.105,.76,510,3640,(_,p)=>Math.exp(-6*p))
   chirp(0,.37,.125,1210,167,4)
   for(let j=0;j<4;j++)ping(.03+j*.073,1530-j*242,.05)
 })
 cue('echoCharge',.86,.066,.25,({wash,chirp})=>{
   for(const d of [-1,1])chirp(0,.86,.067,186+d*3,550+d*12,-.27,.78)
   wash(0,.86,.31,146,1560,(_,p)=>p*p)
   chirp(0,.86,.086,82,148,-.2,.77)
 })
 cue('whirlpool',1.59,.084,.32,({put,wash,bubbles})=>{
   wash(0,1.59,.42,65,1640,(t,p)=>(.67+.32*p)*(.72+.28*sin(4.71*t)))
   put(0,1.59,.122,(t,p)=>{
     const phase=78*t+6*t*p+.11*sin(4.71*t)
     return (sin(phase)+.39*sin(phase*3))*(.8+.2*sin(4.71*t))
   },.09)
   bubbles(.03,1.45,28,.072)
 })
 cue('gillVent',.68,.081,.32,({wash,chirp,bubbles})=>{
   wash(0,.68,.51,160,2380,(t,p)=>Math.exp(-2.8*p)*(.78+.16*sin(9*t)))
   for(const d of [-1,1])chirp(0,.68,.092,213+d*17,67,3.1,.032)
   bubbles(.035,.54,21,.074)
 })
 // 复用鳃孔的排水和漩涡素材，放慢第一股水压，后两股错开，避免盖过武器声。
 cue('thermalJet',1.08,.056,.24,({layer})=>{
   layer('gillVent',.92,.77)
   layer('whirlpool',.5,1.67,.04)
   layer('gillVent',.43,1.21,.32)
   layer('gillVent',.26,1.42,.59)
 })
 cue('echoMark',.32,.063,.23,({layer})=>{
   layer('receiver',.69,1.1,.022);layer('nail',.35,.61,.128)
 })
 cue('lightOut',.36,.069,.27,({chirp,bubbles})=>{
   chirp(0,.28,.093,1060,102,4);chirp(0,.36,.089,302,61,3)
   bubbles(.01,.27,4,.036)
 })
 cue('echoLunge',.52,.086,.32,({wash,chirp})=>{
   wash(0,.52,.5,74,2125,(_,p)=>Math.sqrt(p))
   chirp(0,.52,.154,169,56,.6,.13)
 })
 cue('echoBite',.48,.102,.39,({layer,thud,chirp,bubbles})=>{
   thud();layer('clawHit',.81,.74)
   for(let j=0;j<4;j++)chirp(j*.015,.12,.081,890+j*218,248,4)
   bubbles(.06,.33,14,.072)
 })
 cue('lurePing',.225,.058,.22,({ping,chirp})=>{
   chirp(0,.103,.048,440,698,2,.018);ping(.025,880,.096)
 })
 cue('lureBreak',.79,.087,.34,({layer,thud,ping,chirp,bubbles})=>{
   thud();layer('badgeBreak',.91)
   for(let j=0;j<8;j++)ping(j*.037,2217-j*151,.059)
   for(let j=0;j<3;j++)chirp(.28+.15*j,.21,.077,770-j*110,598-j*92,2.3)
   bubbles(.09,.6,13,.062)
 })
 // 万响掠过头顶，水压在第 0.43 秒到达峰值，尾鳍留下较轻的一股水流。
 cue('shadowPass',1.05,.073,.3,({put,wash})=>{
   const swell=t=>t<.43?sin(t/.43*.25)**2:Math.exp(-5.8*(t-.43))
   wash(0,1.05,.52,53,676,t=>swell(t))
   wash(.18,.54,.24,274,1680,(_,p)=>sin(p*.5)**3)
   wash(.51,.54,.16,99,940,(_,p)=>sin(p*.5)**2)
   let phase=0
   put(0,1.05,.123,t=>{
     phase+=(92-27*Math.tanh((t-.43)*9)+1.8*sin(t*4))/8000
     return swell(t)*(sin(phase)+.61*sin(2*phase)+.3*sin(3*phase)+.12*sin(5*phase))
   })
 })
 // 短、短、长的急电带着接通和断开的杂音，第三声给出较高的音头。
 cue('radioUrgent',.33,.084,.29,({put,wash})=>{
   for(const at of [0,.285])wash(at,.045,.44,550,3240,(_,p)=>Math.exp(-5*p))
   for(const [at,len,f] of [[.012,.052,986],[.088,.052,986],[.162,.125,1318]]){
     put(at,len,.135,(t,p)=>{
       const z=f*t+.036*sin(15*t)
       return (sin(z)+.27*sin(2*z)+.11*sin(z*.5))*(1-.42*p)
     },.004)
   }
 })
 // 面罩内的长呼气，由短暂的带声气流逐渐过渡到气声和两颗小泡。
 cue('sigh',.68,.061,.24,({put,noise,chirp})=>{
   let phase=0
   function formant(r){
     let a=0,b=0
     return (n,f)=>{
       const y=n+2*r*Math.cos(TAU*f/8000)*a-r*r*b
       b=a;a=y
       return y*(1-r)
     }
   }
   const low=formant(.954),mid=formant(.914),high=formant(.856)
   put(0,.68,.21,(t,p)=>{
     const air=noise()
     const f=1-Math.exp(-5*p)
     phase+=(251-122*f+2*sin(5*t))/8000
     const z=phase+.034*sin(41*t)
     const voiced=(sin(z)+.51*sin(2*z)+.27*sin(3*z))*Math.exp(-3.1*p)*Math.min(1,t*12)
     const v=air+.39*voiced
     const breath=low(v,514-180*f)+mid(v,1071-248*f)*.71+high(v,2470)*.6
     return (breath+.34*voiced)*Math.min(1,t/.103)*(1-p)**1.25
   })
   chirp(.381,.119,.015,461,829,4,.009)
   chirp(.498,.152,.012,348,613,5,.012)
 })
 // 失败时以合口的闷击接一声带水的吞咽，给后续结算留出空隙。
 cue('swallowed',.57,.097,.39,({thud,put,wash,chirp})=>{
   thud()
   wash(0,.08,.48,384,2870,(_,p)=>Math.exp(-5*p))
   chirp(.012,.108,.112,737,130,5)
   for(const [at,f] of [[.066,302],[.214,211]]){
     put(at,.29,.12,(t,p)=>{
       const z=f*t*(1-.65*p+.42*p*p)
       return (sin(z)+.43*sin(2*z))*sin(.5*Math.sqrt(p))*(1-p)
     },.009)
   }
   wash(.147,.423,.39,66,498,(_,p)=>sin(p*.5)*(1-p))
   chirp(.24,.33,.097,134,45,3.2,.018)
 })
 // 诱饵每次闪光只响一声，沿用战斗中假灯的音高，留一层柔和的八度回响。
 cue('baitGlow',.36,.046,.19,({put,ping})=>{
   ping(.012,880,.08)
   put(0,.36,.059,(t,p)=>{
     const z=440*t+.13*sin(2.4*t)
     return (sin(z)+.46*sin(2.01*z))*Math.exp(-3.1*p)
   },.026)
   ping(.098,1760,.027)
 })
 require('./reef-sounds.cjs')(cue)
 require('./trench-sounds.cjs')(cue)
 require('./tea-sounds.cjs')(cue)
 require('./secret-sounds.cjs')(cue)
 return bank
}
module.exports={RATE,soundBank}
