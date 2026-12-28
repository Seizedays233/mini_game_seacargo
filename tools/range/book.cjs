'use strict'
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto')
const fail=(status,message)=>{throw Object.assign(Error(message),{status})}

function rangeBook(root,rules){
 const file=path.join(root,'.studio','range.json')
 function load(){
   if(!fs.existsSync(file))return {revision:null,store:null}
   const {schema,revision,updatedAt,writer,sequence,store}=JSON.parse(fs.readFileSync(file,'utf8'))
   if(schema!==1||!revision||!store)fail(409,'不支持的草稿格式，已保留原文件')
   return {revision,updatedAt,writer,sequence,store}
 }
 function save(body){
   const {revision,writer,sequence,store}=body||{}
   if(typeof writer!=='string'||!writer||writer.length>64||!Number.isSafeInteger(sequence)||sequence<1)fail(400,'无效的保存请求')
   const prev=load()
   // 同一页的关页保存可能先于上一次自动保存到达。旧请求和过期的其他窗口均不能覆盖新草稿。
   if(writer===prev.writer&&sequence<=prev.sequence)return {revision:prev.revision,sequence:prev.sequence}
   if(writer!==prev.writer&&revision!==prev.revision)fail(409,'其他窗口已更新，当前草稿未覆盖项目')
   const model=rules()
   if(!model.validStore(store))fail(422,'参数或方案与当前试验场不兼容')
   const current={schema:1,revision:randomUUID(),updatedAt:new Date().toISOString(),writer,sequence,
     ...model.report(store.draft),store:{draft:store.draft,saves:store.saves}}
   const tmp=file+'.'+current.revision+'.tmp'
   fs.mkdirSync(path.dirname(file),{recursive:true})
   try{
     fs.writeFileSync(tmp,JSON.stringify(current,null,2)+'\n',{flag:'wx',flush:true})
     fs.renameSync(tmp,file)
   }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
   return {revision:current.revision,sequence}
 }
 return {load,save}
}
module.exports={rangeBook}
