'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const base=path.resolve(__dirname,'..'),game=path.join(base,'minigame'),dir=path.join(base,'试玩')
const {RATE,soundBank}=require('./score.cjs')
const brand=require('../minigame/brand')
const tones={},bank=soundBank()
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(path.join(game,'audio'),{recursive:true})
for(const [key,wav] of Object.entries(bank)){
 fs.writeFileSync(path.join(game,'audio',key+'.wav'),wav)
 tones[key]=wav.subarray(44).toString('base64')
}
console.log('Audio:',Object.keys(tones).length,'tracks',Object.values(bank).reduce((n,w)=>n+w.length,0),'bytes')
if(process.argv.includes('--audio-only'))process.exit(0)
let js='const tones='+JSON.stringify(tones)+',pcmRate='+RATE+';\nconst localModules={};function requireLocal(id){return localModules[id]}\n'
const illustrations={}
for(const file of Object.values(brand.files))illustrations[file]=fs.readFileSync(path.join(game,file)).toString('base64')
js+='const illustrations='+JSON.stringify(illustrations)+';\n'
for(const id of ['channels','voyage','collection','sonic','exploration','armed','boss','core','reef','sprites','guidance','seascape','cabin','pilot','transit','boss-art','boss-view','collection-view','brand','port']){
 const code=fs.readFileSync(path.join(game,id+'.js'),'utf8')
 if(!/module\.exports\s*=/.test(code))throw new Error('Missing export in '+id)
 js+="localModules['./"+id+"']=(function(module,require){\n"+code+"\nreturn module.exports;})({},requireLocal);\n"
}
const html=fs.readFileSync(path.join(__dirname,'player.html'),'utf8').replaceAll('{{GAME_NAME}}',brand.name).replace('/*GAME_BUNDLE*/',()=>js).replace(/\r\n/g,'\n')
new vm.Script(html.split('<script>')[1].split('</script>')[0])
// Pages 与本地离线页使用同一份完整游戏，保留原文件路径以延续本地进度。
fs.writeFileSync(path.join(base,'index.html'),html)
fs.writeFileSync(path.join(dir,'深海急送_Demo.html'),html)
console.log('Built index.html and offline demo:',Buffer.byteLength(html),'bytes')
