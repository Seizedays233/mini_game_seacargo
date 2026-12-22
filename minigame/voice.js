'use strict'
// 固定台词只排一次拍子。出字、声波和短音共用同一条时间线，暂停或跳句没有挂起的定时器。
const phrases=new WeakMap()
function score(line,actor,pace,offset=0){
 if(phrases.has(line))return phrases.get(line)
 const rows=offset?line.slice(offset):line
 const text=rows.join(''),letters=[],beats=[]
 let t=0,last=-1,previous=-1
 const combat=actor==='Crab'||actor==='Queen'
 const start=combat?.14:pace===20?.09:.045
 for(let i=0;i<text.length;i++){
   const ch=text[i]
   letters.push(t)
   if(/[，。！？、…：；]/.test(ch)){
     t+=pace===30?.105:.145
     continue
   }
   if(!/[“”‘’\s]/.test(ch)&&t-last>=.096-1e-6){
     // 声调按字和句尾变化。连续的字合成一拍，疑问上扬，陈述收低。
     const end=text.slice(i+1,i+Math.ceil(.096*pace)+1).match(/[，。！？、…]/)?.[0]
     let note=(ch.charCodeAt(0)+i*7)%4
     if(note===previous)note=(note+1)%4
     if(end==='？'||end==='！')note=4
     if(end==='。'||end==='…')note=5
     beats.push({at:t+start,key:'talk'+actor+note})
     last=t;previous=note
   }
   t+=1/pace
 }
 const phrase={rows,actor,letters,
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
function radio(s){
 const d=s.dock,call=d.call
 if(call){
   const turn=s.route.finale[call.key][call.index]
   return score(turn,turn[0]==='阿波'?'Bo':'Chi',30,1)
 }
 return d.reply?score(s.route.reply,'Chi',30):score(s.route.call,'Bo',30)
}
function pier(turn){return score(turn,turn[0]==='阿波'?'Bo':'Chi',20,1)}
function boss(words,big){return score(words,big?'Queen':'Crab',big?17:19)}
module.exports={radio,pier,boss}
