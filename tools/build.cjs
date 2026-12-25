'use strict'
const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'..'),game=path.join(base,'minigame')
const preview=require('./preview-paths.cjs'),{dir}=preview
const {soundBank}=require('./score.cjs')
const tones={},bank=soundBank()
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(path.join(game,'audio'),{recursive:true})
for(const [key,wav] of Object.entries(bank)){
 fs.writeFileSync(path.join(game,'audio',key+'.wav'),wav)
 // 保留 WAV 头，缺少 Web Audio 时媒体元素也可直接使用同一份内嵌音效。
 tones[key]=wav.toString('base64')
}
console.log('Audio:',Object.keys(tones).length,'tracks',Object.values(bank).reduce((n,w)=>n+w.length,0),'bytes')
if(process.argv.includes('--audio-only'))process.exit(0)
const {outputs}=require('./package-game.cjs')
const files=outputs(JSON.parse(fs.readFileSync(path.join(game,'studio-data.json'),'utf8')),tones)
for(const [target,body] of files)fs.writeFileSync(target,body)
console.log('Built index.html:',Buffer.byteLength(files.get(path.join(base,'index.html'))),'bytes')
