// 初遇总览直接读写图鉴使用的文案键，避免为同一张卡维护两份内容。
export function createEncounters({$,esc,icon,btn,art,img,getState,fieldValue,setValue,toast,go}){
 let category='all',selected='0',weapon=1,mode='touch',held=1,query=''
 let fields,rows,guns,live,stages,weapons,active
 const field=k=>fields.get(k)
 const changed=f=>f&&fieldValue(f)!==fieldValue(f,live)
 const rowChanged=r=>r.fields.some(changed)
 const action=(key,label,inner,cls='quiet')=>'<button class="'+cls+'" data-enc="'+key+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+inner+'</button>'
 const undoTools=()=>'<div class="tools push">'+btn('undo','undo','','撤销 Ctrl + Z')+btn('redo','redo','','重做 Ctrl + Y')+'</div>'
 function read(){
   const s=getState()
   fields=new Map(s.fields.map(f=>[f.key,f]))
   live=s.live;stages=s.stages;weapons=s.weapons
   rows=s.fields.filter(f=>/^book\.enemy\.\d+\.tip$/.test(f.key)).map(f=>{
     return {id:String(f.typeId),name:f.entity,pic:'enemy'+f.typeId,fields:[f],
       chapter:stages[f.level]?.chapterId,tip:f}
   })
   if(field('book.armed.weakness'))rows.push({id:'armed',name:'持枪小怪',pic:'weapon1',fields:[field('book.armed.prefix'),field('book.armed.weakness')]})
   guns=s.fields.filter(f=>/^pickup\.\d+\.trait$/.test(f.key)).map(f=>({
     id:f.typeId,pic:'weapon'+f.typeId,name:weapons[f.typeId],
     fields:s.fields.filter(v=>v.key.startsWith('pickup.'+f.typeId+'.'))
   }))
 }
 const common=()=>[...fields.values()].filter(f=>f.key.startsWith('pickup.common.'))
 function navChoice(key,title,mark,n,on){
   return action(key,title,icon(mark,17)+'<span>'+esc(title)+'</span><small class="push">'+n+'</small>','encNav '+(on?'on':''))
 }
 function rail(){
   const armed=rows.find(r=>r.id==='armed')
   const groups=[...new Set(rows.filter(r=>r.chapter).map(r=>r.chapter))]
   const set=category==='guns'
   $('rail').innerHTML='<div class="heading">'+icon('cards')+'初遇文案</div><div class="encSection">'+
    navChoice('group:all','小怪初遇','enemy',rows.length-Number(!!armed),!set)+
    navChoice('group:guns','武器配装说明','gun',guns.length,set)+'</div>'+
    (set?'<div class="encSection"><h4>副武器</h4>'+guns.map(g=>action('gun:'+g.id,g.name,img(art(g.pic))+'<span>'+esc(g.name)+'</span><i class="dot push" hidden></i>','encNav '+(weapon===g.id?'on':''))).join('')+'</div>':
     '<div class="encSection"><h4>按章节查看</h4>'+
      navChoice('group:all','全部小怪','layer',rows.length-Number(!!armed),category==='all')+
      groups.map(n=>navChoice('group:'+n,stages.find(v=>v.chapterId===n).chapterLabel,'map',rows.filter(r=>r.chapter===n).length,category===String(n))).join('')+
      (armed?navChoice('group:armed','持枪通用','gun',1,category==='armed'):'')+'</div>')+
    '<div class="encNote fine">'+icon('save',15)+'<span>自动保存到本机草稿<br>不会直接改动游戏</span></div>'
 }
 function parts(r){
   if(!r.tip)return r.fields.map(f=>fieldValue(f))
   const raw=fieldValue(r.tip)
   return raw.includes('\n')?raw.split('\n'):[raw.slice(0,r.tip.lineMax),raw.slice(r.tip.lineMax)]
 }
 function textInput(f,label,value,part='',cls=''){
   return '<input type="text" class="'+cls+'" data-copy="'+esc(f.key)+'" data-part="'+part+'" value="'+esc(value)+
     '" aria-label="'+esc(label)+'" maxlength="'+f.lineMax+'" required autocomplete="off" spellcheck="false">'
 }
 function enemyRow(r){
   const [trait,response]=parts(r),armed=!r.tip
   const name=img(art(r.pic))+'<b>'+esc(r.name)+'</b>'
   const first=textInput(r.fields[0],r.name+'特点',trait,'0')
   return '<div class="encGrid encRow" data-foe="'+r.id+'">'+action('focus:'+r.id,r.name,name,'encName')+
     (armed?'<div class="prefixField">'+first+'<small>＋ 武器名</small></div>':first)+
     textInput(armed?r.fields[1]:r.tip,r.name+'应对',response,'1','responseField')+
     action('restore:'+r.id,'还原'+r.name+'初遇文案',icon('restore',16),'quiet i')+'</div>'
 }
 function filter(){
   const pattern=query.trim().toLowerCase()
   const visible=rows.filter(r=>{
     const yes=(category==='all'||category==='armed'&&r.id==='armed'||String(r.chapter)===category)&&
       (!pattern||[r.name,...r.fields.map(f=>fieldValue(f))].join(' ').toLowerCase().includes(pattern))
     $('form').querySelector('[data-foe="'+r.id+'"]').hidden=!yes
     return yes
   })
   $('encEmpty').hidden=!!visible.length
   active=visible.find(r=>r.id===selected)||visible[0]
   if(active)selected=active.id
   details()
 }
 function enemyForm(){
   $('bar').innerHTML='<b class="stageTitle">小怪初遇</b><label class="encSearch">'+icon('search',15)+
     '<input id="encSearch" type="search" placeholder="搜索名称、特点或应对" aria-label="搜索初遇文案" value="'+esc(query)+'"></label>'+undoTools()
   $('form').innerHTML='<div class="encList"><div class="encGrid encHead"><span>敌人</span><span>特点</span><span>应对</span><span></span></div>'+
     rows.map(enemyRow).join('')+'<p id="encEmpty" hidden>没有匹配的小怪</p></div>'
   $('encSearch').oninput=e=>{query=e.target.value;filter()}
   filter()
 }
 const line=t=>'<span style="font-size:'+Math.min(16,145/Math.max(1,Array.from(t).length))+'px">'+esc(t)+'</span>'
 function details(){
   if(!active){$('inspector').innerHTML='';return}
   const r=active,armed=!r.tip,[trait,response]=parts(r)
   const options=weapons.map((name,i)=>'<option value="'+i+'"'+(i===held?' selected':'')+'>'+esc(name)+'</option>').join('')
   $('inspector').innerHTML='<div class="heading">'+icon('cards')+'卡片预览</div><div class="pad">'+
    '<div id="encCard"><div>'+img(art(armed?'enemy0':r.pic))+'<strong>'+esc(armed?rows[0].name:r.name)+'</strong><b class="chip push">初遇</b></div>'+
    '<p><b>特点</b>'+line(trait+(armed?weapons[held]:''))+'</p><p><b>应对</b>'+line(response)+'</p></div>'+
    (armed?'<label class="field"><span>预览用枪</span><select id="encHeld">'+options+'</select></label>':'')+'</div>'+
    (armed?'<div class="section"><h4>持枪小怪共用</h4><p class="fine">遇到持枪小怪时，特点会自动带上武器名称，应对使用这一行的文案。</p></div>':
     '<div class="section">'+action('book:'+r.id,'查看图鉴',icon('book')+'查看图鉴','link')+action('stats:'+r.id,'敌人参数',icon('sliders')+'敌人参数','link')+'</div>')+
    '<div class="section"><h4>编辑提示</h4><p class="fine">' + (armed?'特点前缀限 4 字，应对限 10 字。':'初遇卡和图鉴共用这两行文案，每行最多 10 字。') + '橙点标记与游戏不同的文案。</p></div>'
   if(armed)$('encHeld').onchange=e=>{held=+e.target.value;details()}
   marks()
 }
 function marks(){
   if(category==='guns'){
     for(const g of guns)$('rail').querySelector('[data-enc="gun:'+g.id+'"] i').hidden=!rowChanged(g)
   }else{
     for(const r of rows){
       const el=$('form').querySelector('[data-foe="'+r.id+'"]')
       el.classList.toggle('selected',r===active)
       el.classList.toggle('modified',rowChanged(r))
       el.querySelector('[data-enc^="restore:"]').disabled=!rowChanged(r)
     }
   }
   for(const el of document.querySelectorAll('[data-copy]')){
     const f=field(el.dataset.copy)
     el.classList.toggle('modified',changed(f))
   }
   for(const el of document.querySelectorAll('[data-enc^="reset:"]'))el.disabled=!changed(field(el.dataset.enc.slice(6)))
 }
 // 数字按当前草稿试算，保存的仍是带占位符的原文。
 const stat=k=>{const f=field('weapon.'+weapon+'.'+k);return f?Number(fieldValue(f)):undefined}
 function values(){
   const t={...field('pickup.'+weapon+'.line1').tokens}
   const n=stat('pellets'),d=stat('damage')
   const v={'{伤害}':d,'{射速}':stat('rate'),'{回程}':stat('back'),'{蓄满}':stat('chargeTime'),
    '{弹数}':n===9?'九':n,'{全中}':d*n,'{满蓄伤害}':d+stat('bonus')}
   for(const k of Object.keys(t))if(v[k]==='九'||Number.isFinite(v[k]))t[k]=v[k]
   return t
 }
 function weaponForm(){
   active=guns.find(g=>g.id===weapon)||guns[0]
   if(!active){$('form').innerHTML='<p class="pad">请重新启动创作台，载入武器文案。</p>';$('inspector').innerHTML='';return}
   weapon=active.id
   const group=(title,list)=>'<section class="encGunFields"><h3>'+title+'</h3>'+list.map(f=>
    '<div class="encGunLine"><label><span>'+esc(f.label)+'</span>'+textInput(f,f.entity+f.label,fieldValue(f))+
     '</label>'+action('reset:'+f.key,'还原'+f.label,icon('restore',15),'quiet i')+'</div>').join('')+'</section>'
   $('bar').innerHTML='<b class="stageTitle">武器配装说明</b><span class="chip">'+esc(active.name)+'</span>'+undoTools()
   $('form').innerHTML='<div class="encGunForm">'+group('弹框文案',active.fields)+
    '<div class="encValues"><small>数值随武器参数更新</small>'+Object.entries(values()).map(([k,v])=>
      '<code>'+esc(k)+' '+esc(v)+'</code>').join('')+'</div>'+group('所有武器通用',common())+'</div>'
   $('inspector').innerHTML='<div class="heading">'+icon('cards')+'弹框预览</div><div class="pad">'+
     '<div class="encModes">'+[['touch','触控'],['desktop','键鼠'],['classic','固定关卡']].map(([k,l])=>action('mode:'+k,l,l)).join('')+
     '</div><div id="encWeapon"></div><p class="fine">玩家可在出发前的配装页主动查看。弹量按基础弹匣展示。</p></div>'
   drawWeapon();marks()
 }
 function drawWeapon(){
   const t=values(),read=k=>esc(fieldValue(field(k)).replace(/\{[^{}]+\}/g,v=>t[v]??v))
   const key='pickup.'+weapon+'.'
   for(const el of document.querySelectorAll('[data-enc^="mode:"]'))el.classList.toggle('on',el.dataset.enc==='mode:'+mode)
   $('encWeapon').innerHTML='<b>'+read('pickup.common.title')+'</b>'+img(art(active.pic))+'<h2>'+esc(active.name)+'</h2>'+
     '<strong>'+read(key+'trait')+' · '+stat('ammo')+' 发 · '+read(mode==='classic'?'pickup.common.fixed':'pickup.common.reload')+'</strong>'+
     '<p>'+read(key+(mode==='desktop'&&field(key+'desktop')?'desktop':'line1'))+'</p><p>'+read(key+'line2')+'</p>'+
     '<div>'+read('pickup.common.confirm')+'</div><small>'+read('pickup.common.'+mode)+'</small>'
 }
 function draw(keep=false){
   const y=keep?$('form').scrollTop:0
   read();rail()
   if(category==='guns')weaponForm()
   else enemyForm()
   $('form').scrollTop=y
 }
 function focus(id){
   const r=rows.find(row=>row.id===id)
   if(r&&active!==r){selected=id;active=r;details()}
 }
 function input(el){
   const f=field(el.dataset.copy),v=el.value
   const invalid=!v.trim()||/[\r\n]/.test(v)||(f.tokens&&/[{}]/.test(v.replace(/\{[^{}]+\}/g,k=>Object.hasOwn(f.tokens,k)?'':k)))
   el.setAttribute('aria-invalid',String(!!invalid))
   if(invalid)return
   let value=v
   if(f.multiline){
     const pair=parts(active)
     pair[+el.dataset.part]=v
     value=pair.join('\n')
   }
   setValue(f,value,f.key+':'+el.dataset.part)
   if(category==='guns')drawWeapon()
   else if(el.closest('[data-foe]'))details()
   marks()
 }
 function handle(cmd){
   const [op,k]=cmd.split(':')
   if(op==='group'){
     category=k;query=''
     go(k==='guns'?'pickups':'encounters')
   }else if(op==='focus'){
     focus(k)
     $('form').querySelector('[data-foe="'+k+'"] input').focus()
   }else if(op==='gun'){
     weapon=+k;draw()
   }else if(op==='mode'){
     mode=k;drawWeapon()
   }else if(op==='restore'||op==='reset'){
     const r=rows.find(row=>row.id===k)
     const list=op==='reset'?[field(k)]:r.fields
     for(const f of list)setValue(f,fieldValue(f,live),'restore:'+k)
     draw(true)
   }else if(op==='book'||op==='stats'){
     go(op==='book'?'图鉴':'敌人',active.name)
   }
 }
 // 只在当前标签下处理本页输入，沿用创作台的自动保存、撤销、快照与差异统计。
 document.addEventListener('focusin',e=>{
   const row=e.target.closest('[data-foe]')
   if(row)focus(row.dataset.foe)
 })
 document.addEventListener('input',e=>{
   const el=e.target
   if(!el.dataset.copy||e.isComposing)return
   if(category==='guns'){
     if(el.dataset.copy.endsWith('.desktop'))mode='desktop'
     else if(el.dataset.copy.endsWith('.classic')||el.dataset.copy.endsWith('.fixed'))mode='classic'
     else if(el.dataset.copy.endsWith('.reload')&&mode==='classic')mode='touch'
     else if(el.dataset.copy.endsWith('.touch')||el.dataset.copy.endsWith('.line1'))mode='touch'
   }
   input(el)
 })
 document.addEventListener('compositionend',e=>{if(e.target.dataset.copy)input(e.target)})
 document.addEventListener('focusout',e=>{
   const el=e.target
   if(!el.dataset.copy||el.getAttribute('aria-invalid')!=='true')return
   const f=field(el.dataset.copy)
   el.value=f.multiline?parts(active)[+el.dataset.part]:fieldValue(f)
   el.removeAttribute('aria-invalid')
   toast('请填写有效文案，已保留上次的内容。',true)
 })
 document.addEventListener('click',e=>{
   const btn=e.target.closest('[data-enc]')
   if(btn&&!btn.disabled)handle(btn.dataset.enc)
 })
 return {draw,open(page){
   if(page==='pickups')category='guns'
   else if(category==='guns'){category='all';query=''}
 }}
}
