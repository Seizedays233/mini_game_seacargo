'use strict'
// node tools/intro-share.cjs 重新渲染并配音轨。只改混音时可以加 --reuse 复用已渲染的 48 秒画面。
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const {starts,seconds,width,height,fps,picture}=require('./intro-movie.cjs')
const {intro}=require('../minigame/photo-story')
const voice=require('../minigame/voice')
const {name}=require('../minigame/brand')
const root=path.resolve(__dirname,'..'),audio=path.join(root,'minigame','audio')
const out=path.join(root,'试玩',name+'_第二章开场动画_对白版.mp4')
const options={stdio:'inherit',windowsHide:true}
// 直接复用游戏逐字播放的拍子。每个片段只读一次，先在内存中叠好，避免给 FFmpeg 传上百个输入。
const rate=16000,dialogue=new Float32Array(rate*seconds),clips=new Map()
let beats=0
for(const [i,shot] of intro.entries()){
 const end=Math.round(starts[i+1]*rate)
 for(const {at,key} of voice.intro(shot).beats){
   if(!clips.has(key)){
     const wav=fs.readFileSync(path.join(audio,key+'.wav'))
     // tools/score.cjs 输出固定 44 字节头的 16 位单声道 PCM。
     if(wav.toString('ascii',8,16)!=='WAVEfmt '||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||
       wav.readUInt32LE(24)!==rate||wav.readUInt16LE(34)!==16||wav.toString('ascii',36,40)!=='data'||
       wav.readUInt32LE(40)!==wav.length-44)throw Error('对白音频格式不符，请重新构建 '+key)
     clips.set(key,wav.subarray(44))
   }
   const clip=clips.get(key),start=Math.round((starts[i]+at)*rate)
   if(!Number.isFinite(at)||at<0||start>=end)throw Error('第 '+(i+1)+' 镜对白超出时长')
   const length=Math.min(clip.length/2,end-start)
   for(let j=0;j<length;j++){
     const fade=length<clip.length/2?Math.min(1,(length-j-1)/(.008*rate)):1
     dialogue[start+j]+=clip.readInt16LE(2*j)*fade/32768
   }
   beats++
 }
}
if(!beats)throw Error('未找到开场对白')
if(!process.argv.includes('--reuse'))execFileSync(process.execPath,[require.resolve('./intro-movie.cjs'),picture],options)
const source=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',picture],{encoding:'utf8'})).streams[0]
if(source.width!==width||source.height!==height||Number(source.nb_frames)!==seconds*fps||Math.abs(Number(source.duration)-seconds)>.01)
 throw Error('画面时长或尺寸不正确，请重新渲染')
const master=path.join(root,'测试','第二章配乐底稿','memory.wav')
const fromMaster=fs.existsSync(master)
const inputs=['-i',picture,'-i',fromMaster?master:path.join(audio,'memory.mp3')]
// 本机优先使用未压缩原声。只取仓库文件时，游戏音乐已经做过相同的分段电平调整。
const score=fromMaster?"volume='pow(10,(-1.8+7*clip((t-6.5)/2,0,1)*clip((16.24-t)/1.15,0,1)+6*clip((t-32)/2,0,1)*clip((47-t)/2,0,1) )/20)':eval=frame:precision=float,afade=t=in:d=0.02,afade=t=out:st=47.22:d=0.78,":''
const mix=['[1:a]'+score+'aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS[music]']
const channels=['[music]']
const gains={pierBell:3,shutter:1.5,trenchRush:1,cameraSink:2,receiver:-2}
for(const [i,shot] of intro.entries())for(const [offset,key] of shot.cues||[]){
 const ms=Math.round(1000*(starts[i]+offset)),id=channels.length+1
 inputs.push('-i',path.join(audio,key+'.wav'))
 mix.push('['+id+':a]aresample=48000,aformat=channel_layouts=stereo,volume='+(gains[key]??0)+'dB,adelay='+ms+':all=1[cue'+id+']')
 channels.push('[cue'+id+']')
}
const cueCount=channels.length-1
inputs.push('-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:0')
mix.push('['+(channels.length+1)+':a]lowpass=f=4200,aresample=48000,aformat=channel_layouts=stereo[dialogue]')
channels.push('[dialogue]')
mix.push(channels.join('')+'amix=inputs='+channels.length+':duration=first:normalize=0,volume=7dB,alimiter=limit=0.81:attack=5:release=80:level=false:latency=1,atrim=duration='+seconds+'[score]')
fs.mkdirSync(path.dirname(out),{recursive:true})
execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',...inputs,'-filter_complex',mix.join(';'),
 '-map','0:v:0','-map','[score]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000',
 '-metadata','title='+name+' · 第二章 海沟里的摄影师','-movflags','+faststart',out],
 {windowsHide:true,stdio:['pipe','inherit','inherit'],input:Buffer.from(dialogue.buffer)})
execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',out,'-f','null','-'],options)
console.log(out,fs.statSync(out).size,'bytes,',seconds,'s,',cueCount,'sound cues,',beats,'dialogue beats')
