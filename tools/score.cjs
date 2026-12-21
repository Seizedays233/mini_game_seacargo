'use strict'
// 青屿夜航。96 BPM，16 小节原创循环，音符、鼓组与环境声离线合成为 PCM。
const RATE=16000,beat=.625,bar=beat*4,TAU=Math.PI*2,hz=m=>440*2**((m-69)/12),sin=x=>Math.sin(TAU*x)
function track(seconds,loop=false){
 const n=Math.round(RATE*seconds),a=new Float64Array(n)
 let seed=7519407
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function put(at,len,level,voice,attack=.003){
   const size=Math.round(len*RATE),start=Math.round(at*RATE)
   for(let i=0;i<size;i++){
     let j=start+i
     if(loop)j=(j+n)%n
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
function song(){
 const {put,wash,glass,mix}=track(bar*16,true)
 const dm=[38,50,57,60,65,76],bb=[34,48,53,57,62,72],f=[41,48,57,60,64,67],c=[36,48,55,62,64,69]
 const gm=[31,46,53,57,62,67],am=[33,48,55,60,64,69],a=[33,49,55,57,64,69]
 const progression=[dm,bb,f,c,dm,bb,gm,a,bb,c,dm,am,gm,f,bb,a]
 const tune=[
   [0,74,3,69,6,76,10,77,13,76],[0,74,6,69,10,65],
   [2,69,4,72,7,76,12,67],[0,64,6,67,12,72,14,76],
   [0,74,3,69,6,76,10,77,13,81],[0,77,4,74,10,72],
   [0,70,6,69,10,67,12,65],[2,64,5,67,8,69,14,73],
   [0,74,3,77,6,81,12,77,14,76],[0,79,6,76,10,72],
   [2,69,4,72,6,74,10,76,13,77],[0,76,7,72,12,69],
   [0,70,3,74,6,77,12,74],[0,72,6,69,11,67,14,65],
   [0,62,4,65,7,69,10,74],[2,76,6,74,8,73,12,69]]
 for(let b=0;b<16;b++){
   const at=b*bar,[root,...chord]=progression[b],step=i=>at+(i+(i%2?.1:0))*beat/4,rise=b>=4&&b<15
   for(let j=0;j<chord.length;j++){
     const base=hz(chord[j])
     put(at-.10,bar+.84,.054-j*.005,(t,p)=>{
       const x=base*t,swell=Math.min(1,t/.29,(1-p)*3.9),pump=.83-.17*Math.cos(TAU*(t-.10)/beat)
       return swell*pump*(sin(x+.017*sin(.71*t))+.68*sin(x*1.003)+.23*sin(2*x))
     })
     if(j<4)put(at+j*.021,1.6,.044,(t,p)=>Math.exp(-4*p)*(sin(base*t+.14*sin(base*2*t)*Math.exp(-6*t))+.17*sin(base*3*t)),.015)
   }
   for(const [i,offset,vel] of [[0,0,1],[6,12,.63],[8,0,.8],...(rise?[[14,b%4===3?7:12,.42]]:[])]){
     const v=hz(root+offset)
     put(step(i),i===6||i===14?.27:.81,.146*vel,(t,p)=>Math.exp(-2.9*p)*(sin(v*t)+.66*sin(2*v*t)+.27*sin(3*v*t)*Math.exp(-4*t)),.012)
   }
   const line=tune[b]
   for(let j=0;j<line.length;j+=2){
     const v=hz(line[j+1]),t=step(line[j]),vol=j===0?.159:.125
     glass(t,.92,vol,v);glass(t+beat*.75,1,.22*vol,v*.998);glass(t+beat*1.5,1.12,.085*vol,v*1.003)
     put(t,.54,vol*.34,(z,p)=>sin(v*z/2)*Math.exp(-4*p),.02)
   }
   if(rise)for(let j=0;j<4;j++)glass(step(2+j*4),.31,b>=8?.048:.031,hz(chord[[1,2,0,3][j]]))
   for(const i of (rise?[0,6,8,11]:[0,8]))put(step(i),.27,i%8===0?.225:.105,(t,p)=>sin(67*t+1.95*(1-Math.exp(-43*t)))*Math.exp(-5.8*p))
   for(const i of [4,12]){
     wash(step(i),.15,rise?.165:.096,930,4350,(t,p)=>Math.exp(-5.6*p))
     put(step(i),.093,.054,(t,p)=>sin(285*t+.073*sin(t*413))*Math.exp(-5.9*p),.001)
   }
   for(const i of (rise?[2,5,7,10,13,14]:[2,10]))wash(step(i),i===10?.13:.069,i%4===2?.084:.046,2350,6300,(t,p)=>Math.exp(-5.4*p))
   wash(at-1.1,4.17,.034,125,960,(t,p)=>Math.sin(Math.PI*p)**2)
 }
 return mix(.069,.263)
}
// 逆流警报。D 小调，160 BPM，16 小节。尾音绕回首拍，整段恰好 24 秒。
function battle(){
 const step=60/160/4,{put,wash,glass,mix}=track(16*16*step,true)
 const dm=[38,57,62,65],bb=[34,53,58,62],g=[31,55,58,62],a=[33,52,57,61],c=[36,55,60,64]
 const changes=[dm,bb,g,a,dm,c,bb,a,bb,c,dm,dm,g,bb,a,a]
 // 每行是一个小节的铜管旋律，按十六分音符标注起拍、音高和时值。
 const melody=[
   [[0,62,6],[6,69,3],[10,69,2],[12,72,4]],[[0,70,10],[10,69,2],[12,65,4]],
   [[0,67,6],[6,62,4],[10,67,2],[12,70,4]],[[0,69,8],[8,64,4],[12,61,3]],
   [[0,62,6],[6,69,3],[10,69,2],[12,74,4]],[[0,72,7],[8,67,4],[12,64,4]],
   [[0,65,6],[6,70,4],[10,69,2],[12,65,4]],[[0,64,9],[12,69,2],[14,73,2]],
   [[0,74,10],[10,72,2],[12,70,4]],[[0,72,6],[6,67,3],[10,72,2],[12,76,4]],
   [[0,77,6],[6,76,4],[10,74,6]],[[0,69,6],[6,65,2],[8,69,4],[12,72,4]],
   [[0,70,7],[8,67,4],[12,62,4]],[[0,65,6],[6,70,3],[10,74,2],[12,77,4]],
   [[0,76,6],[6,74,4],[10,73,6]],[[0,69,7],[8,64,2],[10,67,2],[12,69,2],[14,73,2]]
 ]
 for(let b=0;b<changes.length;b++){
   const at=i=>(b*16+i)*step,[root,...chord]=changes[b],fill=b%4===3,rise=b>=8
   for(const [i,m,d] of melody[b]){
     const f=hz(m)
     put(at(i),d*step+.09,.138,(t,p)=>{
       const z=f*t+.026*sin(5.3*t)-.08*Math.exp(-48*t)
       return (sin(z)+.42*sin(2*z)+.24*sin(3*z)+.24*sin(.5*z)+.28*sin(z*1.005))*
         (.74+.26*Math.exp(-5*t))*Math.min(1,(1-p)*5)
     },.026)
     glass(at(i+3),.48,.03,f*2)
   }
   // 切分低音与跳弓弦乐，后半段加八度应答。
   for(const i of [0,3,6,8,11,14]){
     const f=hz(root+(i===11||i===3?12:0))
     put(at(i),step*(i%8===6?2:3),i%8===0?.25:.16,(t,p)=>
       (sin(f*t)+.54*sin(2*f*t)+.23*sin(3*f*t))*Math.exp(-1.85*p),.006)
   }
   for(let i=0;i<16;i+=2){
     const f=hz(chord[[0,1,2,1,0,2,1,2][i/2]])
     put(at(i),step*2,.086,(t,p)=>{
       const z=f*t
       return (sin(z)+.71*sin(1.008*z)+.59*sin(2*z)+.36*sin(3.005*z)+.21*sin(4*z))*(1-p)**1.4
     },.016)
     if(rise&&i%4===2)glass(at(i+1),.29,.051,f*2)
   }
   for(const i of (fill?[0,6,8]:[0,3,6,8,10,14])){
     put(at(i),.35,i%8===0?.41:.23,(t,p)=>sin(59*t+2.51*(1-Math.exp(-52*t)))*Math.exp(-5.5*p))
     wash(at(i),.058,.21,520,2780,(t,p)=>Math.exp(-6*p))
   }
   for(const i of (fill?[4,10,12,13,14,15]:[4,12])){
     wash(at(i),.18,.36,580,5100,(t,p)=>Math.exp(-4.6*p))
     put(at(i),.19,.21,(t,p)=>sin(t*(206-i*4)+.46*(1-Math.exp(-70*t)))*Math.exp(-5*p))
   }
   for(let i=2;i<16;i+=4)wash(at(i),.12,.126,2800,6860,(t,p)=>Math.exp(-5*p))
   if(!(b%4))wash(at(0),.93,.182,1870,6480,(t,p)=>Math.exp(-4*p))
   if(fill)wash(at(8),step*8,.21,690,3980,(t,p)=>p*p)
 }
 return mix(.093,.39)
}
function soundBank(){
 const bank={tide:song(),battle:battle()}
 const fx=(name,len,render,rms=.091,peak=.37)=>{const clip=track(len);render(clip);bank[name]=clip.mix(rms,peak)}
 const notes=(pitches,step,dur)=>({glass})=>pitches.forEach((m,i)=>glass(i*step,dur,1,hz(m)))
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
 fx('horn',1.68,({put})=>{for(const [m,v] of [[38,1],[45,.61],[50,.48],[57,.22]]){
   put(0,1.68,v,(t,p)=>{const x=hz(m)*t+.08*sin(t*1.4)-.26*Math.exp(-18*t);return (sin(x)+.39*sin(x*2.003)+.18*sin(x*3))*Math.min(1,(1-p)*2.32)**2},.086)
 }})
 fx('lose',1.33,notes([69,65,64,57],.183,.78),.086)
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
