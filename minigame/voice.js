'use strict'
// 固定台词只排一次拍子。出字、声波和短音共用同一条时间线，暂停或跳句没有挂起的定时器。
const phrases=new WeakMap()
function score(line,actor,pace,offset=0,lead=0,deadline=Infinity){
 if(phrases.get(line)?.actor===actor)return phrases.get(line)
 const rows=offset?line.slice(offset):line
 const text=rows.join(''),letters=[],beats=[]
 let t=lead,last=-1,previous=-1
 const reel=actor==='Reel',echo=actor==='Echo',combat=actor==='Crab'||actor==='Queen'||reel||echo
 const sample=reel?'Jiao':echo?'Crab':actor
 const start=lead?0:combat?.14:pace===20?.09:.045
 // 开场一拍读两三个字，停顿随标点变化，结尾留时间看画面。
 const spacing=lead?(actor==='Bo'?.14:.165):reel?.098:echo?.16:combat?.112:.125
 for(let i=0;i<text.length;i++){
   const ch=text[i]
   letters.push(t)
   if(echo&&ch==='—'){t+=.18;continue}
   if(/[，。！？、…：；]/.test(ch)){
     t+=lead?(ch==='…'?.18:ch==='，'||ch==='、'?.15:.25):pace===30?.105:.145
     continue
   }
   if(!/[“”‘’\s]/.test(ch)&&t-last>=spacing-1e-6){
     // 声调按字和句尾变化。连续的字合成一拍，疑问上扬，陈述收低。
     const end=text.slice(i+1,i+Math.ceil(spacing*pace)+1).match(/[，。！？、…]/)?.[0]
     let note=(ch.charCodeAt(0)+i*7)%4
     if(note===previous)note=(note+1)%4
     if(end==='？'||end==='！')note=4
     if(end==='。'||end==='…')note=5
     beats.push({at:t+start,key:'talk'+sample+note})
     last=t;previous=note
   }
   // 长句里穿插轻重音，避免每个字都是同等间隔的哒哒声。
   t+=lead?[.91,1.03,.92,1.14,1,.88,1.12][i%7]/pace:1/pace
 }
 // 海沟里的尾音在井壁反弹一次。跟随对白时钟，打断或暂停后没有残留的延时播放。
 if(echo&&beats.length){
   const tail=beats[beats.length-1]
   beats.push({at:tail.at+.21,key:tail.key})
 }
 // 自定义对白比镜头长时只压缩出字节拍，不改变转场和快门时间。
 const end=Math.max(letters[letters.length-1]||0,beats[beats.length-1]?.at||0)
 if(end>deadline&&deadline>lead){
   const ratio=(deadline-lead)/(end-lead)
   for(let i=0;i<letters.length;i++)letters[i]=lead+(letters[i]-lead)*ratio
   let keep=0
   for(const beat of beats){
     beat.at=lead+(beat.at-lead)*ratio
     if(!keep||beat.at-beats[keep-1].at>=.095)beats[keep++]=beat
   }
   beats.length=keep
 }
 const phrase={rows,actor,letters,beats,
   count(age){
     const n=letters.findIndex(at=>at>age+1e-8)
     return n<0?letters.length:n
   },
   speaking(age){return beats.some(b=>age>=b.at&&age<b.at+.10)},
   play(age,dt,sound){
     for(const b of beats){
       if(b.at>age+1e-8)break
       if(b.at>age-dt+1e-8)sound(b.key)
     }
   }
 }
 phrases.set(line,phrase)
 return phrase
}
function intro(shot){
 const bo=shot.who==='阿波'
 const duration=shot.seconds||(shot.speechAt==null?4.75:3.5)
 return score(shot.lines,bo?'Bo':'Jiao',bo?12:10.8,0,shot.speechAt??.14,duration-.3)
}
function radio(s){
 const d=s.dock,call=d.call
 if(call){
   const turn=s.route.finale[call.key][call.index]
   return score(turn,turn[0]==='阿波'?'Bo':'Chi',30,1)
 }
 return d.reply?score(s.route.reply,'Chi',30):score(s.route.call,'Bo',30)
}
function pier(turn){return score(turn,turn[0]==='阿波'?'Bo':'Chi',20,1)}
function boss(words,big,deep){
 if(deep===7)return score(words,'Reel',20)
 if(deep===9)return score(words,'Echo',words[0].includes('！')?18:14)
 return score(words,big?'Queen':'Crab',big?17:19)
}
module.exports={radio,pier,boss,intro,score}
