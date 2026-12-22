'use strict'
// 音效用 PCM 离线生成。两首配乐由 orchestra.py 单独渲染。
const RATE=16000,TAU=Math.PI*2,hz=m=>440*2**((m-69)/12),sin=x=>Math.sin(TAU*x)
function track(seconds){
 const n=Math.round(RATE*seconds),a=new Float64Array(n)
 let seed=7519407
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function put(at,len,level,voice,attack=.003){
   const size=Math.round(len*RATE),start=Math.round(at*RATE)
   for(let i=0;i<size;i++){
     const j=start+i
     if(j<0||j>=n)continue
     const t=i/RATE
     a[j]+=Math.min(1,t/attack,(size-i-1)/(RATE*.008))*level*voice(t,i/size)
   }
 }
 function wash(at,len,level,lo,hi,env){
   let u=0,v=0
   const l=1-Math.exp(-TAU*lo/RATE),h=1-Math.exp(-TAU*hi/RATE)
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
 function mix(targetRms,peakCap){
   let sum=0,peak=0
   for(const x of a){sum+=x*x;peak=Math.max(peak,Math.abs(x))}
   const gain=Math.min(peakCap/peak,targetRms/Math.sqrt(sum/n))
   const rate=RATE,wav=Buffer.alloc(44+n*2)
 wav.write('RIFF');wav.writeUInt32LE(36+2*n,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(2*rate,28)
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(2*n,40)

   for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(a[i]*gain*32767),44+i*2)
   return wav
 }
 return {put,wash,chirp,glass,mix}
}
function soundBank(){
 const bank={}
 const fx=(name,len,render,rms=.091,peak=.37)=>{const clip=track(len);render(clip);bank[name]=clip.mix(rms,peak)}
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
 fx('start',.69,notes([57,62,69,76],.078,.45))
 fx('click',.108,({glass,chirp})=>{glass(.012,.096,.53,935);chirp(0,.043,1,650,436)},.067,.25)
 for(const [name,len,pitch,end,noise,vol] of [['nail',.125,349,60,520,.072],['rifle',.08,568,206,1120,.06],['spear',.47,1440,125,400,.11],['pop',.29,235,51,330,.075],['hurt',.32,208,56,225,.107]]){
   fx(name,len,({wash,chirp,put})=>{
     wash(0,len*.57,1.28,noise,5100,(t,p)=>Math.exp(-5*p))
     chirp(0,len*.6,.68,pitch,end,4);chirp(.005,len*.92,.62,pitch*.47,67,4)
     if(name==='spear')put(0,.34,1,(t,p)=>sin(83*t+8*(1-Math.exp(-34*t)))*Math.exp(-6*p))
     if(name==='pop')chirp(.08,.18,.42,236,690)
   },vol,.38)
 }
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
 fx('clear',1.85,({glass,put})=>{for(const [i,m] of [62,65,69,72,74,81].entries())glass(.107*i,.94,.8,hz(m));for(const m of [50,57,62,65,76])put(.55,1.3,.20,(t,p)=>sin(hz(m)*t)*Math.exp(-3.7*p),.05)})
 fx('oxygen',.46,({chirp,glass})=>{for(const [i,f] of [365,549,730].entries())chirp(i*.086,.155,1,f,f*2.4,4,.008);glass(.18,.28,.4,hz(81))},.074)
 fx('low',.224,({chirp})=>{chirp(0,.099,1,638,638,3);chirp(.114,.108,.91,638,638,3)},.055)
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
 // 开闸的泄压气流、气泡与滑轨，末尾门扇退到止挡处。
 fx('hatchOpen',.5,({put,wash,chirp})=>{
   wash(0,.32,1.2,690,3740,(t,p)=>Math.exp(-3.8*p))
   wash(.048,.38,1.4,185,1030,(t,p)=>Math.sin(Math.PI*p)*(.8+.2*sin(30*t)))
   put(.065,.35,.34,(t,p)=>sin(210*t+.95*sin(3*t))*Math.sin(Math.PI*p))
   for(const [i,f] of [489,685,544,773].entries())chirp(.035+i*.064,.096,.26,f,f*1.83,4,.005)
   wash(.398,.066,.85,520,2860,(t,p)=>Math.exp(-5*p))
   chirp(.398,.102,.56,328,151,4)
 },.057,.26)
 // 叶片掠过时发动机谐波和尾流同步起伏，首尾平滑淡入淡出。
 fx('subEngine',1.45,({put,wash})=>{
   const surge=(t,p)=>Math.sin(Math.PI*p)**1.3*(.72+.28*sin(11*t-.71*sin(p)))
   put(0,1.45,.58,(t,p)=>{
     const z=142*t-6.5*sin(p)+.044*sin(4*t)
     return surge(t,p)*(.47*sin(z)+sin(2*z)+.36*sin(3*z))
   })
   wash(0,1.45,1.52,156,1190,surge)
   wash(.07,1.38,.39,710,3160,(t,p)=>Math.sin(Math.PI*p)**2)
 },.053,.22)
 // 闸门撞合后，锁销再落下。门板与销舌用不同的金属共振频率。
 fx('gateLock',.62,({put,wash,chirp})=>{
   for(const [at,f,weight] of [[0,142,1],[.091,436,.43],[.156,304,.70]]){
     wash(at,.107,1.1*weight,450,3370,(t,p)=>Math.exp(-5*p))
     chirp(at,.126,.67*weight,f*1.8,f*.44,5)
     for(const [mode,vol] of [[1,.60],[1.49,.49],[2.68,.32],[4.13,.21]]){
       put(at,.46,weight*vol,(t,p)=>sin(f*mode*t)*Math.exp(-(4+mode)*p),.001)
     }
   }
   wash(.025,.55,1.25,56,560,(t,p)=>Math.exp(-4*p))
 },.104,.41)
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
 // 引信两次急促金属音，爆炸接低频水压与破碎的气泡声。
 fx('fuse',.31,({chirp,wash})=>{
   for(const at of [0,.158]){
     chirp(at,.093,.82,1260+at*1900,785+at*1600,3)
     wash(at,.11,.66,1270,3930,(t,p)=>Math.exp(-3*p))
   }
 },.075,.29)
 fx('detonate',.81,({put,wash,chirp})=>{
   wash(0,.21,1.65,420,3900,(t,p)=>Math.exp(-6*p))
   chirp(0,.23,1,202,44,5)
   put(.01,.76,1.24,(t,p)=>{
     const z=54*t+2.9*(1-Math.exp(-33*t))
     return (sin(z)+.63*sin(2.07*z)+.31*sin(3.02*z))*Math.exp(-5.4*p)
   })
   wash(.018,.75,2.35,60,850,(t,p)=>Math.exp(-4*p))
   for(const at of [.11,.17,.25,.32,.45])chirp(at,.11,.2,314+at*700,552+at*1230,3)
 },.126,.45)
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
 return bank
}
module.exports={RATE,soundBank}
