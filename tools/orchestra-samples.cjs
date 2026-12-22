const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve(__dirname,'../测试/vsco'),sha='440300901dfe9275fd84e0b7763af1f8443ae62e'
fs.mkdirSync(dir,{recursive:true})
// VSCO 2 CE, CC0, https://github.com/sgossner/VSCO-2-CE. Only used for offline recording.
const sets={
 bass:['Strings/Solo Contrabass/Pizz',2,'E0 G0 A#0 D1 F#1 A1'],
 cello:['Strings/Cello Section/pizzT',2,'G1 D2 F2 A2 C3 E3 G3'],
 chop:['Strings/Cello Section/spic',2,'E1 B1 F2 A2 C3 E3'],
 pluck:['Strings/Violin Section/Pizz',2,'B2 D3 F#3 A3 C4 E4 G4'],
 bow:['Strings/Violin Section/Spic',2,'B2 F#3 A3 C4 E4 G4'],
 violin:['Strings/Violin Section/susVib',1,'F#3 A3 C4 E4 G4'],
 harp:['Strings/Harp',0,'A2 C3 E3 G3 B3 D4 F4 A4 C5'],
 marimba:['Percussion/Marimba',0,'C2 G2 B2 F3 C4 G4 B4'],
 glock:['Percussion/Glock',0,'G4 C5 G5'],
 reed:['Woodwinds/Clarinet/stac',2,'A#2 D3 F3 A#3 D4 F4'],
 clar:['Woodwinds/Clarinet/susLong',2,'D3 F3 A#3 D4 F4'],
 flute:['Woodwinds/Flute/stac',2,'A3 C4 E4 A4'],
 low:['Woodwinds/Bassoon/stac',2,'C2 E2 G2 A2 C3 E3'],
 horn:['Brass/F Horn/sus',2,'F2 A2 C3 D4'],
 brass:['Brass/F Horn/stac',2,'D2 F2 A2 C3 D4'],
 bone:['Brass/Tenor Trombone/stac',3,'A#1 F2 A#2 D3'],
 hit:['Brass/Trumpet/stac',2,'C3 F3 A#3 D4 F4'],
 trumpet:['Brass/Trumpet/susvib',2,'F3 A#3 D4 F4'],
}
const kit=['bdrum_muted_mf_1','bdrum_f_1','HighBongo1','LowBongo2','snare1_click','snare1_mp_1','snare1_f_2','snare1_mp_2','shake1','shake3','shake5','susp_hit_woodmall_mp','susp_hit_softmall_f','Timpani2_Hit_v3_rr1_Sum','Timpani4_Hit_v3_rr1_Sum']
async function main(){
 const index=path.join(dir,'index.json')
 if(!fs.existsSync(index)){
   const r=await fetch('https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/'+sha+'?recursive=1')
   if(!r.ok)throw Error(r.status)
   fs.writeFileSync(index,await r.text())
 }
 const {tree}=JSON.parse(fs.readFileSync(index))
 const queue=[]
 for(const [id,[d,v,notes]] of Object.entries(sets)){
   for(const note of notes.split(' ')){
     const choices=tree.filter(f=>path.posix.dirname(f.path)===d&&(f.path.includes('_'+note+'_')||f.path.endsWith('_'+note+'.wav')))
     const sample=choices.find(f=>f.path.includes('_v'+v+'_'))||choices[0]
     if(!sample)throw Error(id+' '+note)
     const m=24+note.at(-1)*12+'C D EF G A B'.indexOf(note[0])+(note[1]==='#'?1:0)
     queue.push([id+'-'+m,sample])
   }
 }
 for(const k of kit)queue.push([k,tree.find(f=>f.path.endsWith('/'+k+'.wav'))])
 console.log(queue.length,'samples,',Math.round(queue.reduce((a,[,f])=>a+f.size,0)/1e6),'MB')
 async function worker(){
   while(queue.length){
     const [file,f]=queue.shift(),dest=path.join(dir,file+'.wav')
     if(fs.existsSync(dest)&&fs.statSync(dest).size===f.size)continue
     const url='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/'+sha+'/'+f.path.split('/').map(encodeURIComponent).join('/')
     for(let i=0;i<4;i++)try{
       const res=await fetch(url,{signal:AbortSignal.timeout(35000)})
       if(!res.ok)throw Error(res.status)
       const data=Buffer.from(await res.arrayBuffer())
       if(data.length!==f.size||data.toString('ascii',0,4)!=='RIFF')throw Error('Invalid sample')
       fs.writeFileSync(dest,data);break
     }catch(e){if(i===3){console.error(file,e.message);process.exitCode=1}}
   }
 }
 await Promise.all(Array.from({length:6},worker))
}
main().catch(e=>{console.error(e);process.exitCode=1})
