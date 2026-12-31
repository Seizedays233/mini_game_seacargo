Object.assign(paths,{
 cross:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0ZM1 12h5m12 0h5M12 1v5m0 12v5m-11-11h2m-1-1v2',
 pause:'M8 5v14h1V5H8Zm7 0v14h1V5h-1Z',sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m-6 0 6-6',
 star:'m12 2 3 6 7 1-5 5 1 7-6-3.4L6 21l1-7-5-5 7-1Z',
 brush:'M9 13 19 3a2 2 0 0 1 3 3L12 16M4 14q5-4 7 2t-9 5q3-2 2-7Z',
 marker:'M12 22q8-9 8-13a8 8 0 1 0-16 0q0 4 8 13ZM9 9a3 3 0 1 1 6 0 3 3 0 1 1-6 0Z'
})
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const choice=(n,label,current,disabled=false)=>'<option value="'+n+'" '+(current===n?'selected ':'')+(disabled?'disabled':'')+'>'+esc(label)+'</option>'
const asText=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
const star=icon('star',13).replace('fill="none"','fill="currentColor"')
const paintBtn=(id,k,text='')=>{$(id).innerHTML=icon(k)+text}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)+el.innerHTML
const store=rangeStorage.store
const canvas=$('field'),ctx=canvas.getContext('2d'),dialog=$('popup')
const W=720,H=432,tau=2*Math.PI,keys=new Set()
const backdrop=base.use('sea')(ctx)
let draft=store.draft,lab,engine,s,art,tab='stats',paused=false,edit=false,auto=false,speed=1,muted=false
let targetType=0,tool='point',pointer=null,drag=null,undo=[],timer,toastTimer
const aim={x:326,y:216},hover={x:-100,y:-100}
const build=()=>draft.plans[draft.id], builds=()=>draft.plans.map(flat)
// 对照只从本轮实弹中拿掉指定联动。草稿、命名方案和另一个搭档都不受影响。
let disabledPair=null
function equip(exclude=null){
 disabledPair=exclude
 const guns=builds(),gun=guns[draft.id]
 if(exclude)gun.evos=gun.evos.filter(b=>b!==exclude.branch)
 engine.equip(draft.id,guns,draft.params,draft.links)
}
const typename=type=>type<0?'标准靶':units[type][0]
const kind=e=>e.plain?-1:e.type
const pos=e=>[kind(e),round(e.x),round(e.y)]
const home=()=>{aim.x=326;aim.y=216}
const precision=(x,n=2)=>Number(x.toFixed(n))
function notify(text){
 $('toast').textContent=text;$('toast').hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2100)
}
function snapshot(){
 draft.targets=s.enemies.map(pos)
 draft.player={x:round(s.p.x),y:round(s.p.y)}
}
function persist(){
 clearTimeout(timer)
 snapshot();store.draft=draft
 return rangeStorage.save()
}
function saveSoon(){
 clearTimeout(timer);timer=setTimeout(persist,320)
}
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
let audio
const sounds={},played={}
function unlock(){
 if(muted)return
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   for(const [k,data] of Object.entries(sfx)){
     const array=Uint8Array.from(atob(data),v=>v.charCodeAt(0))
     audio.decodeAudioData(array.buffer,b=>sounds[k]=b,()=>{})
   }
  }
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
 }catch{}
}
function sound(k){
 if(muted||!audio||!sounds[k]||audio.currentTime-(played[k]??-1)<(k==='pop'?.06:.036))return
 played[k]=audio.currentTime
 const node=audio.createBufferSource(),gain=audio.createGain()
 node.buffer=sounds[k];gain.gain.value=.31;node.connect(gain);gain.connect(audio.destination);node.start()
}
document.addEventListener('pointerdown',unlock,{capture:true})
function showSound(){
 paintBtn('sound',muted?'mute':'sound')
 $('sound').title=muted?'开启音效':'关闭音效'
 $('sound').setAttribute('aria-label',$('sound').title)
}
$('sound').onclick=()=>{muted=!muted;unlock();showSound();if(!muted)sound('click')}
function fresh(){
 lab=createLab(draft.params)
 engine=lab.use('engine')(sound);s=engine.s
 equip()
 Object.assign(s.p,draft.player)
 engine.setMortal(draft.mortal)
 for(const a of draft.targets)engine.add(...a)
 art=lab.use('render')(ctx,s)
 $('mortal').checked=draft.mortal
 aimAt()
}
function thumbnail(type,id){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=156;c.height=type==='gun'?104:156
 g.translate(c.width/2,c.height/2)
 if(type==='gun'){g.scale(3.45,3.45);base.use('sprites')(g).gun(0,0,id)}
 else{g.scale(2.85,2.85);base.use('render')(g,s).target({x:0,y:0,type:id},.25)}
 return c
}
function initShelf(){
 names.forEach((name,i)=>{
   const b=document.createElement('button')
   b.dataset.weapon=i;b.title=(i+1)+' · '+name
   b.appendChild(thumbnail('gun',i))
   b.insertAdjacentHTML('beforeend','<span><b>'+name+'</b><small></small></span>')
   b.onclick=()=>selectGun(i)
   $('guns').appendChild(b)
 })
 for(let i=-1;i<units.length;i++){
   const b=document.createElement('button')
   b.dataset.type=i;b.title=typename(i);b.setAttribute('aria-label',b.title)
   b.appendChild(thumbnail('enemy',i))
   b.onclick=()=>{targetType=i;if(tool==='erase')tool='point';editBar()}
   $('types').appendChild(b)
 }
 $('metrics').innerHTML=['累计伤害','近 1 秒伤害','命中次数','开火次数','命中靶数'].map(t=>'<div><small>'+t+'</small><b>0</b></div>').join('')
}
function selectGun(i){
 if(i===draft.id)return
 draft.id=i
 equip()
 panel();saveSoon();aimAt();sound('click')
}
function applyBuild(){
 equip();engine.reset()
 panel();aimAt();saveSoon()
}
function panel(){
 const plan=build(),id=draft.id,n=plan.cards.length
 for(const b of $('guns').children){
   const k=+b.dataset.weapon,lv=draft.plans[k].cards.length
   b.classList.toggle('selected',id===k);b.setAttribute('aria-pressed',id===k)
   b.querySelector('small').innerHTML=lv?'<span class="star">'+star+'</span>'+lv+' 星 · '+draft.plans[k].evos.filter(n=>n!=null).length+' 阶':['基础连射','高速连射','直线贯穿','范围爆破','近距散射','停火蓄力','往返穿透'][k]
   if(k===id&&$('guns').scrollWidth>$('guns').clientWidth)$('guns').scrollLeft=b.offsetLeft-($('guns').clientWidth-b.clientWidth)/2
 }
 $('gunTitle').innerHTML='<h2>'+names[id]+'</h2><span class="pill">'+star+n+' 星</span><button class="quiet" id="defaults">'+icon('restore',15)+(tab==='hero'?'恢复武器默认':'恢复默认')+'</button>'
 $('defaults').onclick=resetDialog
 $('levels').innerHTML=Array.from({length:10},(_,i)=>'<button data-level="'+i+'" class="'+(i===n?'on':i<n?'filled':i&&i%3===0?'evo':'')+'" title="'+i+' 星 · '+Math.floor(i/3)+' 次进阶" aria-pressed="'+(n===i)+'">'+i+'</button>').join('')
 for(const b of $('tabs').children){
   b.classList.toggle('active',b.dataset.tab===tab)
   b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
 }
 showPad()
 if(tab==='stats')stats()
 if(tab==='perks')perks()
 if(tab==='evos')routes()
 if(tab==='hero')heroPanel()
 effective()
}
function setLevel(n){
 level(build(),n);applyBuild()
}
$('levels').onclick=e=>{const b=e.target.closest('[data-level]');if(b)setLevel(+b.dataset.level)}
$('tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;$('config').scrollTop=0;panel()}}
function current(f){
 if(draft.id>=2&&(f.sub==='rate'||f.sub==='interval')){
   const dt=lab.wp[draft.id].interval
   return f.sub==='rate'?roundRate(dt):precision(dt,2)
 }
 return value(f,draft.params)
}
function field(f){
 const v=current(f),args=' min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+v+'" data-key="'+f.key+'"'
 return '<div class="param"><label for="num-'+f.key+'" title="原值 '+f.value+f.unit+'">'+f.label+'</label><input aria-label="'+f.label+'滑杆" type="range"'+args+'><input id="num-'+f.key+'" type="number" aria-label="'+f.label+'"'+args+'><small>'+f.unit+'</small></div>'
}
function sync(f){
 const v=current(f)
 for(const el of $('config').querySelectorAll('[data-key="'+f.key+'"]')){
  if(document.activeElement!==el||el.type==='range')el.value=v
  el.style.setProperty('--pct',100*(v-f.min)/(f.max-f.min)+'%')
  el.classList.toggle('changed',v!==f.value)
  el.title='默认 '+f.value+f.unit+'  ·  '+f.min+' – '+f.max
 }
}
const heading=(i,t)=>'<h3 class="subhead">'+icon(i,15)+t+'</h3>'
function stats(){
 const fields=defs[draft.id]
 $('config').innerHTML=heading('cross','武器特性')+fields.filter(f=>f.unique).map(field).join('')+heading('sliders','通用参数')+
   fields.filter(f=>!f.unique).map(field).join('')+'<p class="note" id="summary"></p>'
 fields.forEach(sync)
}
// 主角参数仅改变本轮模拟的属性，保留弹道、靶位、连击及按住的移动方向。
const movement=heroDefs.find(f=>f.key==='hero.speed')
function heroPanel(){
 const other=keys=>keys.map(key=>field(heroDefs.find(f=>f.sub===key))).join('')
 const shortcuts=[.75,1,1.25,1.5].map(rate=>{
   const n=clean(movement,rate*movement.value)
   return '<button data-pace="'+n+'" title="'+n+' px/s">'+(rate===1?'原速':rate+'×')+'</button>'
 }).join('')
 $('config').innerHTML='<div class="heroHead">'+heading('wave','移动与冲刺')+
   '<button class="quiet small" id="heroDefaults">'+icon('restore',14)+'恢复主角默认</button></div>'+
   field(movement)+'<div id="paces"><button data-step="-5" aria-label="移速减 5">−5</button>'+shortcuts+
   '<button data-step="5" aria-label="移速加 5">＋5</button></div>'+
   '<p class="rule">'+(keyboard()?'按住 WASD 移动，用 <kbd>[</kbd> <kbd>]</kbd> 微调移速。':'拖动场地左下角的摇杆，另一只手可同时调速。')+'</p>'+
   other(['dashSpeed','cooldown'])+heading('armor','生命与减伤')+other(['hp','armor'])+
   '<p class="note">模拟受击按减伤比例扣除生命。生命归零仍可试射，重测时回满。</p>'
 const choosePace=e=>{
   const b=e.target.closest('button')
   if(b&&!b.disabled)setPace(b.dataset.step?current(movement)+Number(b.dataset.step):Number(b.dataset.pace))
 }
 $('paces').onclick=choosePace
 // 按住摇杆时第二根手指不会产生普通 click，应在仍游动时就应用这一档。
 $('paces').onpointerdown=e=>{
   if(e.pointerType==='touch'&&!e.isPrimary){e.preventDefault();choosePace(e)}
 }
 $('heroDefaults').onclick=()=>{
   for(const f of heroDefs)delete draft.params[f.key]
   engine.heal();applyHero();notify('已恢复主角默认属性，保留武器与靶阵')
 }
 syncHero()
}
function syncHero(){
 heroDefs.forEach(sync)
 const v=current(movement)
 for(const b of $('paces').children){
   const n=Number(b.dataset.step)
   if(n)b.disabled=n<0?v<=movement.min:v>=movement.max
   else b.setAttribute('aria-pressed',String(Number(b.dataset.pace)===v))
 }
}
function applyHero(){
 engine.setHero(draft.params)
 if(tab==='hero')syncHero()
 heroReadouts();saveSoon()
}
function setPace(next){
 const n=clean(movement,next)
 if(n===current(movement))return
 if(n===movement.value)delete draft.params[movement.key];else draft.params[movement.key]=n
 applyHero()
}
function heroReadouts(){
 const {hp,max,speed}=engine.hero(),life=asText(hp)+' / '+asText(max)
 updateText($('heroLife'),life)
 updateText($('heroSpeed'),String(speed))
 const pct=hp/max*100+'%'
 if($('heroHUD').style.getPropertyValue('--life')!==pct)$('heroHUD').style.setProperty('--life',pct)
 $('heroHUD').classList.toggle('low',hp<=max*.25)
 if(tab==='hero'){
   updateText($('heroRemaining'),life)
   $('heroHurt').disabled=hp<=0
   $('heroHeal').disabled=hp>=max
 }
}
function effective(){
 if(tab==='hero'){
   $('effective').innerHTML='<div><small>当前生命</small><b id="heroRemaining"></b></div>'+
     '<button id="heroHurt" title="模拟 10 点伤害，再按受伤减免结算">模拟受击 10</button><button id="heroHeal">回满生命</button>'
   $('heroHurt').onclick=()=>{
     const loss=engine.hurt(10)
     heroReadouts();notify(loss?'生命 −'+asText(loss):'已完全减免')
   }
   $('heroHeal').onclick=()=>{engine.heal();heroReadouts()}
   heroReadouts()
   return
 }
 const id=draft.id,w=lab.wp[id],g=flat(build()),p=lab.cat.counts(g),e=lab.cat.ranks(g.evos)
 const power=w.damage*(1+p[0]*lab.cat.perks[0][2]/100),rate=1/s.cadence[id]
 const row=(label,val,unit='')=>'<div><small>'+label+'</small><b>'+asText(val)+'<em> '+unit+'</em></b></div>'
 $('effective').innerHTML=row(['单发伤害','单发伤害','贯穿伤害','爆心伤害','单颗伤害','连射伤害','去程伤害'][id],power)+row('理论射速',rate,'发/s')+row('弹匣',s.capacity[id],'发')+row('换弹',s.reloadDuration(),'s')
 const dmg=a=>asText(a*(1+p[0]*lab.cat.perks[0][2]/100))
 if($('summary'))$('summary').textContent=[
 '起始枪备弹无限，打空后自动换弹。铆钉越粗，命中判定越宽。',
   '按住连射。加速路线需要连续开火，面板射速不计热机。',
 '主弹可连续贯穿一整排靶子。试试直线靶阵，观察分裂与连锁。',
 '主弹扩散半径 '+asText(w.blast*(1+[0,.3,.55,.8][e[2]]))+' px，伤害从爆心向外分六档衰减。',
 '每次齐射 '+(w.pellets+4*e[0])+' 颗，覆盖 '+asText(w.spread*(w.pellets-1))+'°。增加弹丸数保持总角度不变。',
 '停火 '+w.chargeTime+' 秒蓄满，满蓄主弹伤害 '+dmg(w.damage+w.bonus)+'。按住可持续连射。',
 '去程 '+lab.cat.discRange(lab.cat.discRank(g))+' px，伤害 '+dmg(w.damage)+' 点。回程 '+dmg(w.back)+' 点，追随你的位置。'
 ][id]
}
function tweak(el,commit){
 const f=(tab==='hero'?heroDefs:defs[draft.id]).find(x=>x.key===el.dataset.key)
 if(!f)return
 if(el.value===''||!Number.isFinite(el.valueAsNumber)){if(commit)el.value=current(f);return}
 const n=clean(f,el.valueAsNumber)
 if(!commit&&el.type==='number'&&n!==el.valueAsNumber)return
 if(commit)el.value=n
 if(n===current(f))return
 if(draft.id>=2&&['rate','interval'].includes(f.sub)){
   delete draft.params['lab.'+draft.id+'.rate']
   delete draft.params['weapon.'+draft.id+'.interval']
 }
 if(n===f.value)delete draft.params[f.key];else draft.params[f.key]=n
 if(tab==='hero')return applyHero()
 if(f.sub==='pellets'||f.sub==='cone'){
   // 调整弹丸数时保持总扇面，未改动时不额外保存字段。
   const cone=defs[4].find(x=>x.sub==='cone')
   if('weapon.4.pellets' in draft.params)draft.params[cone.key]=value(cone,draft.params)
 }
 snapshot();fresh();defs[draft.id].forEach(sync);effective();saveSoon()
}
$('config').addEventListener('input',e=>{if(e.target.dataset.key)tweak(e.target,false)})
$('config').addEventListener('focusout',e=>{if(e.target.dataset.key)tweak(e.target,true)})
$('config').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.key)e.target.blur()})
function perks(){
 const plan=build(),total=lab.cat.counts(flat(plan)),id=draft.id
 const {perksFor,farPerk,discRank,discRange}=lab.cat
 const labels=['伤害','射速','弹匣','换弹速度','满匣首发','末段伤害','换枪首发','冲刺首发','去程长度']
 if(id===6)total[farPerk]=discRank(flat(plan))
 const bonus=i=>i===2?(id?Math.max(1,Math.round(lab.wp[id].ammo/4)):4)+'发':lab.cat.perks[i][2]+'%'
 const select=(row,j,k)=>'<select aria-label="第'+(j+1)+'星'+(k?'烫金':'主属性')+'" data-card="'+j+'" data-place="'+k+'" class="'+(k&&row.length===2?'gold':'')+'">'+
   (k?choice(-1,'无附加属性',row[k]??-1):'')+
   perksFor(id).map(i=>choice(i,labels[i]+' +'+bonus(i),row[k],row[1-k]===i||total[i]>=3&&row[k]!==i)).join('')+'</select>'
 $('config').innerHTML=heading('star','逐星选择强化')+
 (id===6?'<div class="discReach"><div><strong>去程长度</strong><span>每层 +'+bonus(farPerk)+' · '+total[farPerk]+' / 3 层</span></div>'+
   '<div>'+[0,1,2,3].map(n=>'<b class="'+(n===total[farPerk]?'current':'')+'">'+discRange(n)+'</b>').join(' › ')+' px</div></div>':'')+
 '<p class="rule">左列是主属性，右列可额外选一项组成烫金卡。每种属性最多叠加 3 次。</p>'+
 plan.cards.map((row,j)=>'<div class="starline"><b>'+star+(j+1)+'</b>'+select(row,j,0)+select(row,j,1)+'</div>').join('')+
 (plan.cards.length<9?'<button style="margin-top:11px" id="addStar">'+icon('plus')+'升一星</button>':'')+
 '<p class="note">上方数字可直达指定星级。升级自动填入一套组合，随时可以换。满匣、末段、换枪和冲刺加成按实战条件触发。</p>'
 if($('addStar'))$('addStar').onclick=()=>{setLevel(plan.cards.length+1);$('config').scrollTop=$('config').scrollHeight}
}
const tiers=['Ⅰ','Ⅱ','Ⅲ']
function linkState(o){
 const {slots,levels,stars}=linkContext(draft),id=draft.id,p=o.partner
 if(!slots.includes(id)||!slots.includes(p))return '未同时携带'
 if(!lab.cat.unlocked(levels,id,p))return '改装不足 Lv.2'
 if(stars[id]<6)return '主枪不足 6 星'
 if(stars[p]<3)return '搭档不足 3 星'
 return ''
}
function routeSlots(expanded=false){
 const rows=build().evos
 return '<div class="routeSlots">'+tiers.map((_,k)=>{
   const attrs=perksAt(build(),k)
   const options=lab.cat.evolutions(draft.id,rows.slice(0,k),attrs),now=options[rows[k]],label=3*(k+1)+' 星'
   const ids=lab.cat.standard(draft.id,rows.slice(0,k),attrs)
   if(k>0)for(const o of lab.cat.links(draft.id)){
     if(!linkState(o)&&!rows.some((v,j)=>j!==k&&v===o.branch))ids.push(o.branch)
   }
   if(now&&!ids.includes(now.branch))ids.push(now.branch)
   return '<label><strong>'+label+'</strong><select '+(expanded?'data-compare':'data-route')+'="'+k+'" aria-label="'+label+'进阶">'+
    (now?'':'<option value="" disabled selected>'+(rows[k]===null?'待选择 · 进阶位已腾出':'选择进阶路线')+'</option>')+
    ids.map(i=>{
      const o=options[i],pair=o.partner!=null
      if(i===lab.cat.far)return choice(i,'旧版保留 · 去程长度 +25%',rows[k],true)
      return choice(i,(pair?(linkState(o)||disabledPair?.branch===i?'暂停 · ':'')+o.tag:o.requires?'衍生':o.tag+' '+tiers[o.rank-1])+' · '+o.name,rows[k])
    }).join('')+'</select></label>'
 }).join('')+'</div>'
}
// 从当前试验参数生成全部阶数，避免霰弹枪等可调武器的说明与实弹不符。
function routeList(){
 const rows=build().evos
 const options=lab.cat.evolutions(draft.id)
 return heading('nodes','双枪联动')+pairRows()+lab.cat.standard(draft.id).map(branch=>{
   const {tag}=options[branch]
   const slots=rows.flatMap((n,i)=>n===branch?[3*(i+1)]:[])
   const group=branch===0?heading('gun','武器专属'):branch===3?derivedRow()+heading('nodes','通用进阶'):''
   return group+'<div class="routeLine"><h3>'+esc(tag)+'</h3>'+tiers.map((tier,k)=>{
     const o=lab.cat.evolutions(draft.id,Array(k).fill(branch))[branch]
     const badge=slots[k]?'<span>'+icon('check',12)+slots[k]+' 星</span>':''
     return '<div class="routeTier'+(badge?' picked':'')+'"><b><i>'+tier+'</i>'+esc(o.name)+badge+'</b>'+
       '<p>'+esc(o.lead)+'</p><small>'+esc(o.detail)+'</small></div>'
   }).join('')+'</div>'
 }).join('')
}
function derivedRow(){
 const rows=build().evos,id=draft.id,o=lab.cat.evolutions(id,rows,build().cards.flat())[lab.cat.gated]
 const picked=rows.indexOf(o.branch),min=(o.requires.length+1)*3
 const status=picked>=0?(picked+1)*3+' 星已生效':o.eligible&&rows.length<3?'下次进阶可抽':o.eligible?'可重新试配':'需要前置'
 return heading('nodes','衍生进阶')+'<section class="pairRow derivedRow '+(picked>=0?'live':'')+'">'+
   '<div><b>'+esc(o.name)+'</b><small>'+status+'</small></div><strong>'+esc(o.condition)+' · 最早 '+min+' 星</strong>'+
   '<p>'+esc(o.lead)+'，'+esc(o.detail)+'</p>'+
   (picked<0?'<button class="small" data-derived title="补齐前置和进阶位，仅更改试验场搭配">配好试射</button>':'')+'</section>'
}
function tryDerived(){
 const plan=build(),{gated,evolutions}=lab.cat
 const {requires:need,requirePerk}=evolutions(draft.id)[gated]
 // 优先留住已有前置和搭档。如果只有选择前置才能试射，则按正确顺序补齐。
 const existing=plan.evos.indexOf(need[0])
 const start=need.length===1&&existing===1?1:0
 let slot=need.length===1&&(start===1||lab.cat.isLink(plan.evos[1]))?2:need.length
 if(requirePerk!=null){
   // 已有远投时放在它之后的首个进阶位，避免用第 7 星的强化解锁第 3 星的衍生。
   const first=plan.cards.findIndex(row=>row.includes(requirePerk))
   const legacy=plan.evos.indexOf(lab.cat.far)
   if(first>=0)slot=Math.floor(first/3)
   else if(legacy>=0&&legacy<2)slot=legacy+1
   else{
     const empty=!plan.cards.length
     if(empty)level(plan,3)
     const room=plan.cards.findIndex(row=>row.length===1)
     if(!empty&&room>=0){plan.cards[room].push(requirePerk);slot=Math.floor(room/3)}
     else plan.cards[0][0]=requirePerk
   }
 }
 if(plan.cards.length<(slot+1)*3)level(plan,(slot+1)*3)
 plan.evos.splice(start,need.length,...need)
 plan.evos[slot]=gated
 if(dialog.open)dialog.close()
 applyBuild();mode(false);$('config').scrollTop=0
 notify('已配好前置与「'+evolutions(draft.id)[gated].name+'」')
}
function pairRows(){
 return '<div class="pairRows">'+lab.cat.links(draft.id).map(o=>{
   const i=build().evos.indexOf(o.branch),off=linkState(o)
   const disabled=disabledPair?.branch===o.branch,active=i>=0&&!off
   const badge=i<0?off||'可入池':off?'暂停 · '+off:disabled?'对比中 · 已关闭':(i+1)*3+' 星已生效'
   const action=active?'<button class="small" data-toggle-pair="'+o.partner+'" title="重置统计并单独切换此联动，保留原配装和靶位">'+(disabled?'恢复联动':'关闭联动')+'</button>':
     '<button class="small" data-try="'+o.partner+'" title="补齐携带、改装和星级条件，装入主枪进阶位">配好试射</button>'
   return '<section class="pairRow '+(disabled?'comparing':active?'live':'')+'"><div><b>'+esc(o.name)+'</b><small>'+badge+'</small></div>'+
     '<strong>＋ '+names[o.partner]+'</strong><p>'+esc(o.lead)+'，'+esc(o.detail)+'</p>'+action+'</section>'
 }).join('')+'</div>'
}
function comparePair(p){
 const o=lab.cat.links(draft.id).find(a=>a.partner===p)
 if(!o||!build().evos.includes(o.branch)||linkState(o))return
 if(dialog.open)dialog.close()
 if(edit)mode(false)
 equip(disabledPair?.branch===o.branch?null:o)
 engine.reset();panel();aimAt()
 notify((disabledPair?'临时关闭':'已恢复')+'「'+o.name+'」 · 本轮统计已清零')
}
function tryPair(p){
 if(!lab.cat.paired(draft.id,p))return
 const id=draft.id,links=draft.links=linkSettings(draft)
 const rows=build().evos,pick=lab.cat.linkStart+p
 // 优先使用退役后腾出的进阶位。另一条联动也能保留，一起试射。
 let slot=rows.indexOf(pick)
 if(slot<0)slot=rows.indexOf(null,1)
 if(slot<0)slot=(lab.cat.isLink(rows[1])&&!lab.cat.isLink(rows[2])||rows[1]===lab.cat.gated)?2:1
 if(rows[2]===lab.cat.gated&&!lab.cat.standard(id,[rows[0],pick],perksAt(build(),2)).includes(lab.cat.gated))slot=2
 if(build().cards.length<(slot+1)*3)level(build(),(slot+1)*3)
 const mate=draft.plans[p]
 if(mate.cards.length<3)level(mate,3)
 build().evos[slot]=pick
 const preferred=build().evos.filter(lab.cat.isLink).map(i=>i-lab.cat.linkStart)
 links.slots=[...new Set([0,id,p,...preferred,...links.slots])].slice(0,4)
 for(const i of [id,p])links.levels[i]=Math.max(2,links.levels[i])
 if(dialog.open)dialog.close()
 applyBuild();mode(false);$('config').scrollTop=0
 notify('已配好 '+lab.cat.evolutions(id)[pick].name+' · '+(slot+1)*3+' 星位')
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-derived]'))return tryDerived()
 const toggle=e.target.closest('[data-toggle-pair]')
 if(toggle)return comparePair(+toggle.dataset.togglePair)
 const btn=e.target.closest('[data-try]')
 if(btn)tryPair(+btn.dataset.try)
})
function setupLinks(){
 popup(names[draft.id]+' · 联动试配','<div id="linkView"></div>')
 const view=$('linkView')
 const ids=[draft.id,...lab.cat.links(draft.id).map(o=>o.partner)]
 function render(){
   const {slots,levels,stars}=linkContext(draft)
   const options=(n,v,suffix)=>Array.from({length:n+1},(_,k)=>choice(k,k+suffix,v)).join('')
   view.innerHTML='<p>同时携带，双枪改装均达到 Lv.2。主枪达到 6 星、搭档达到 3 星后，可在主枪 6 或 9 星进阶时随机抽到。</p>'+
    '<div class="pairSetup"><small>勾选携带</small><small>改装等级</small><small>局内星数</small>'+
    ids.map(i=>{const n=names[i];return '<label class="'+(i===draft.id?'asPrimary':'')+'"><input type="checkbox" data-slot="'+i+'" '+(slots.includes(i)?'checked ':'')+(!i?'disabled':'')+'>'+n+'</label>'+
     '<select data-garage="'+i+'" aria-label="'+n+'改装等级">'+options(5,levels[i],' 级')+'</select>'+
     '<select data-count="'+i+'" aria-label="'+n+'局内星数">'+options(9,stars[i],' 星')+'</select>'}).join('')+'</div>'+
    '<small>只列出本枪和可联动的搭档。携带位满时会替换最后一把无关副枪。模拟改装只判定资格。</small>'+
    '<div class="rollButtons"><span>模拟抽卡</span>'+[6,9].map(n=>'<button class="small" data-roll="'+n+'" '+(stars[draft.id]<n||!slots.includes(draft.id)?'disabled':'')+'>'+n+' 星抽一次</button>').join('')+'</div>'+
    '<div id="dealt"></div>'+pairRows()
 }
 view.onchange=e=>{
   const el=e.target,d=el.dataset,config=draft.links=linkSettings(draft)
   if(d.slot!=null){
     // 0 号枪固定携带，主枪至多两名搭档，满位时一定有未参与试配的副枪。
     if(el.checked&&config.slots.length===4){
       const free=config.slots.findLastIndex(k=>k!==0&&!ids.includes(k))
       if(free<0){el.checked=false;return}
       config.slots.splice(free,1)
     }
     config.slots=el.checked?[...config.slots,+d.slot]:config.slots.filter(i=>i!==+d.slot)
   }else if(d.garage!=null)config.levels[+d.garage]=+el.value
   else if(d.count!=null)level(draft.plans[+d.count],+el.value)
   applyBuild();render()
 }
 view.onclick=e=>{
   const n=+e.target.dataset.roll
   if(!n)return
   const id=draft.id,index=n/3-1,context=linkContext(draft),rows=build().evos
   context.stars[id]=n
   const g={stars:n,evos:rows.slice(0,index),perks:perksAt(build(),index)}
   const cards=lab.use('rogue').evolve(id,g,Math.random,[],context)
   $('dealt').innerHTML=cards.map(o=>'<button data-drawn="'+o.branch+'" title="'+o.desc+'">'+o.name+'</button>').join('')
   for(const b of $('dealt').children)b.onclick=()=>{
     const branch=+b.dataset.drawn
     const j=rows.indexOf(branch)
     if((lab.cat.isLink(branch)||branch===lab.cat.gated)&&j>index)rows[j]=rows[index]
     chooseRoute(index,branch);dialog.close();notify('已装入 '+n+' 星进阶位')
   }
 }
 render()
 dialog.scrollTop=0
}
function chooseRoute(k,branch){
 if(build().evos.length<=k)level(build(),(k+1)*3)
 build().evos[k]=branch
 checkDerived()
 applyBuild()
}
function checkDerived(){
 const rows=build().evos
 for(let j=0;j<rows.length;j++){
   if(rows[j]!==lab.cat.gated||lab.cat.standard(draft.id,rows.slice(0,j),perksAt(build(),j)).includes(lab.cat.gated))continue
   rows[j]=0
   notify('前置已改变，'+(j+1)*3+' 星衍生已换为「'+lab.cat.evolutions(draft.id,rows.slice(0,j))[0].name+'」')
 }
}
function routes(){
 const config=$('config'),scroll=config.scrollTop
 config.innerHTML='<div class="routeHead">'+heading('nodes','进阶搭配')+'<button id="setupLinks" class="small">联动试配</button><button id="compareRoutes" class="small">'+icon('fit',14)+'全部对照</button></div>'+
   routeSlots()+'<p class="rule">同场携带且双枪改装达 2 级，搭档已有 3 星，主枪升 6 或 9 星时有机会抽到。点「配好试射」补齐条件。</p>'+routeList()
 config.scrollTop=scroll
 $('setupLinks').onclick=setupLinks
 $('compareRoutes').onclick=()=>{
   popup(esc(names[draft.id])+' · 进阶对照','<div id="routeView"></div>')
   const view=$('routeView')
   const render=()=>{view.innerHTML=routeSlots(true)+routeList()}
   view.onchange=e=>{
     const k=+e.target.dataset.compare
     chooseRoute(k,+e.target.value)
     render()
     view.querySelectorAll('select')[k].focus({preventScroll:true})
   }
   render()
   dialog.scrollTop=0
 }
}
$('config').onchange=e=>{
 const el=e.target,d=el.dataset
 if(d.key)return tweak(el,true)
 if(d.card!=null){
   const card=build().cards[+d.card]
   if(+el.value<0)card.pop();else card[+d.place]=+el.value
   checkDerived()
 }else if(d.route!=null)return chooseRoute(+d.route,+el.value)
 else return
 applyBuild()
}

// 靶阵布置与存档。撤销记录只留最近 20 次操作，不限制场上的目标数量。
function fill(points){
 engine.clear()
 for(const p of points)engine.add(...p)
 engine.reset()
}
function remember(){
 undo.push({player:{x:s.p.x,y:s.p.y},points:s.enemies.map(pos)})
 if(undo.length>20)undo.shift()
}
function revert(){
 const old=undo.pop();if(!old)return
 Object.assign(s.p,old.player);fill(old.points);editBar();saveSoon()
}
const keyboard=()=>!matchMedia('(pointer: coarse)').matches
function editBar(){
 $('undo').disabled=undo.length===0
 $('clear').disabled=!s.enemies.length
 for(const b of $('types').children)b.classList.toggle('on',tool!=='erase'&&+b.dataset.type===targetType)
 $('typeName').textContent=tool==='erase'?'擦除靶子':typename(targetType)
 $('brush').classList.toggle('on',tool==='brush')
 $('erase').classList.toggle('on',tool==='erase')
 $('tips').innerHTML=edit?'点空白放置 · 拖动靶子或投递员移位 · 右键删除 · 连放可画出一排靶子':
   keyboard()?'<kbd>左键</kbd> 按住连射　<kbd>WASD</kbd> 移动　<kbd>1–7</kbd> 切枪　<kbd>E</kbd> 布置　<kbd>P</kbd> 暂停':'按住场地瞄准射击，拖动改变方向。在布置模式中可以拖动投递员和靶子。'
}
function stop(){
 pointer=null;drag=null;keys.clear()
 releasePad()
 engine?.stop();engine?.move(0,0)
}
function mode(change){
 stop();edit=change;auto=false;paused=false
 $('playTools').hidden=edit;$('editTools').hidden=!edit
 $('edit').classList.toggle('on',edit);$('shoot').classList.toggle('on',!edit)
 canvas.classList.toggle('edit',edit);canvas.style.cursor=''
 $('pause').disabled=edit;$('speed').disabled=edit
 $('tooltip').hidden=true
 if(!edit)aimAt()
 toolbar();editBar()
}
function toolbar(){
 $('auto').classList.toggle('on',auto)
 showPad()
 paintBtn('auto',auto?'pause':'play',auto?'停止开火':'自动开火')
 $('frozen').hidden=!paused
 paintBtn('pause',paused?'play':'pause')
 $('pause').title=paused?'恢复模拟 (P)':'暂停模拟 (P)'
 $('pause').setAttribute('aria-label',$('pause').title)
}
$('edit').onclick=()=>mode(true)
$('shoot').onclick=()=>mode(false)
$('auto').onclick=()=>{if(edit)mode(false);paused=false;auto=!auto;toolbar();aimAt()}
$('pause').onclick=()=>{stop();paused=!paused;toolbar()}
$('speed').onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;$('speed').textContent=speed+'×'}
$('brush').onclick=()=>{tool=tool==='brush'?'point':'brush';editBar()}
$('erase').onclick=()=>{tool=tool==='erase'?'point':'erase';editBar()}
$('undo').onclick=revert
$('clear').onclick=()=>{remember();fill([]);editBar();saveSoon()}
$('reset').onclick=()=>{stop();auto=false;engine.reset();toolbar();heroReadouts();notify('已清零战斗数据并补满生命和弹匣')}
$('mortal').onchange=()=>{draft.mortal=$('mortal').checked;engine.setMortal(draft.mortal);saveSoon();notify(draft.mortal?'使用原始血量，击倒后 1.5 秒重生':'固定靶持续承伤，不会被击倒')}
$('reload').onclick=()=>engine.reload()
$('dash').onclick=()=>{if(!paused)engine.dash()}
function point(ev){
 const r=canvas.getBoundingClientRect()
 return {x:clamp((ev.clientX-r.left)*W/r.width,0,W),y:clamp((ev.clientY-r.top)*H/r.height,0,H)}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function pick(p){
 let best=null,near=Infinity
 for(const e of s.enemies){
  const d2=(e.x-p.x)**2+(e.y-p.y)**2
  if(d2<=(e.r+5)**2&&d2<=near){near=d2;best=e}
 }
 return best
}
function aimAt(){
 if(!s||edit||paused||dialog.open)return
 engine.aim(aim.x-s.p.x,aim.y-s.p.y,auto||pointer!==null||keys.has('KeyF'))
}
function movePlayer(){
 if(padId!==null)return
 const down=(...ids)=>Number(ids.some(k=>keys.has(k)))
 engine.move(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),down('KeyS','ArrowDown')-down('KeyW','ArrowUp'))
}
// 触屏调速时把移动和瞄准分给两根手指，原来的画布仍只负责开火和布置。
const pad=$('movePad')
let padId=null
function releasePad(e){
 if(padId===null||e&&e.pointerId!==padId)return
 padId=null;pad.firstElementChild.style.transform=''
 movePlayer();saveSoon()
}
function showPad(){
 pad.hidden=tab!=='hero'||edit||paused
 if(pad.hidden)releasePad()
}
pad.onpointermove=e=>{
 if(e.pointerId!==padId)return
 const r=pad.getBoundingClientRect(),limit=r.width*.3
 const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const scale=Math.max(limit,Math.hypot(x,y))
 pad.firstElementChild.style.transform='translate('+x/scale*limit+'px,'+y/scale*limit+'px)'
 engine.move(x/scale,y/scale)
}
pad.onpointerdown=e=>{
 if(padId!==null||e.button!==0)return
 padId=e.pointerId;pad.setPointerCapture(padId);pad.onpointermove(e)
}
pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=releasePad
function place(p){
 if(drag.erase){
   const e=pick(p);if(e)engine.remove(e)
 }else if(drag.obj){
   const e=drag.obj,r=e===s.p?24:e.r+2
   e.x=clamp(p.x+drag.dx,r,W-r);e.y=clamp(p.y+drag.dy,r,H-r)
 }else if(!drag.last||dist(p,drag.last)>=32){
   engine.add(targetType,p.x,p.y);drag.last=p
 }
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(pointer!==null||e.button!==0&&!(edit&&e.button===2))return
 canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
 const p=point(e);pointer=e.pointerId
 Object.assign(hover,p)
 if(!edit){Object.assign(aim,p);aimAt();return}
 remember()
 const erase=tool==='erase'||e.button===2
 const obj=erase||tool==='brush'?null:dist(p,s.p)<23?s.p:pick(p)
 if(obj)drag={obj,dx:obj.x-p.x,dy:obj.y-p.y}
 else if(erase||tool==='brush'){drag={erase};place(p)}
 else drag={obj:engine.add(targetType,p.x,p.y),dx:0,dy:0}
 engine.reset();editBar()
}
canvas.onpointermove=e=>{
 if(pointer!==null&&e.pointerId!==pointer)return
 const p=point(e);Object.assign(hover,p)
 if(!edit){Object.assign(aim,p);aimAt()}
 else if(drag)place(p)
 else canvas.style.cursor=tool==='erase'?'not-allowed':tool==='point'&&(dist(p,s.p)<24||pick(p))?'grab':'crosshair'
 if(!edit)canvas.style.cursor=''
}
function release(e){
 if(pointer!==e.pointerId)return
 pointer=null;drag=null
 if(edit){editBar();saveSoon()}else aimAt()
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=release
canvas.onpointerleave=()=>{hover.x=-100;$('tooltip').hidden=true}
window.addEventListener('keydown',e=>{
 if(dialog.open||e.target.matches('input[type=number],input[type=text],select,textarea')||e.metaKey&&!edit||e.altKey)return
 const code=e.code
 if(e.ctrlKey||e.metaKey){if(edit&&code==='KeyZ'){e.preventDefault();revert()}return}
 if(e.target.type==='range'&&code.startsWith('Arrow'))return
 if(!edit&&(code==='BracketLeft'||code==='BracketRight')){
   e.preventDefault();setPace(current(movement)+(code==='BracketLeft'?-5:5));return
 }
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))e.preventDefault()
 if(e.repeat)return
 unlock()
 if(code==='KeyE'){mode(!edit);return}
 if(/^Digit[1-7]$/.test(code)){selectGun(+code.slice(-1)-1);return}
 if(edit){if(code==='Escape')mode(false);return}
 if(code==='KeyP'){$('pause').click();return}
 if(paused)return
 keys.add(code);movePlayer()
 if(code==='KeyR')engine.reload()
 if(code==='Space'||code==='ShiftLeft')engine.dash()
 if(code==='KeyF')aimAt()
})
window.addEventListener('keyup',e=>{
 if(!keys.delete(e.code))return
 movePlayer();aimAt();saveSoon()
})
window.addEventListener('blur',()=>{stop();auto=false;toolbar();saveSoon()})
function popup(title,body,action,handler){
 stop();auto=false;toolbar()
 dialog.innerHTML='<header>'+title+'<span class="space"></span><button id="close" class="quiet" aria-label="关闭">'+icon('close')+'</button></header><div class="dialogbody">'+body+'</div>'+
 (action?'<div class="dialogfoot"><button id="cancel">取消</button><button id="confirm" class="mint">'+action+'</button></div>':'')
 $('close').onclick=()=>dialog.close()
 if(action){$('cancel').onclick=()=>dialog.close();$('confirm').onclick=handler}
 if(!dialog.open)dialog.showModal()
}
dialog.onclick=e=>{if(e.target===dialog){
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}}
function resetDialog(){
 const id=draft.id
 popup('恢复 '+names[id]+' 的默认值','<p>仅恢复当前武器。其他武器、靶子和已保存的方案都会保留。</p><p><label class="check"><input type="checkbox" checked id="dropStats">恢复基础参数</label></p><p><label class="check"><input type="checkbox" checked id="dropLevel">回到 0 星，清除进阶</label></p>','恢复默认',()=>{
   if($('dropStats').checked)for(const f of defs[id])delete draft.params[f.key]
   if($('dropLevel').checked)draft.plans[id]=initial()
   dialog.close();snapshot();fresh();panel();saveSoon()
 })
}
$('formation').onclick=()=>{
 popup('预设靶阵','<div class="forms">'+['混合敌群','单个近靶','贯穿直线','环形包围','密集方阵','远近散点'].map((n,i)=>'<button data-form="'+i+'">'+icon(['enemy','cross','right','rotate','grid','nodes'][i])+n+'</button>').join('')+
  '</div><p class="rule">预设会替换当前场地，在布置模式可撤销。也可以选择靶型和数量，分批追加到场上。</p>'+
  '<div id="batch"><select id="batchType" aria-label="批量靶型">'+[-1,...units.map((_,i)=>i)].map(i=>choice(i,typename(i),targetType)).join('')+'</select><input type="number" min="1" step="1" id="amount" aria-label="追加数量" value="30"><button id="append">追加</button></div><small>场地不设数量上限。密集时靶子会重叠，性能取决于设备。</small><div id="batchHint"></div>')
 const groups=[
   preset(),[[-1,245,216]],Array.from({length:7},(_,i)=>[0,245+i*59,216]),
   Array.from({length:12},(_,i)=>[i%3===0?4:2,360+137*Math.cos(tau*i/12),216+137*Math.sin(tau*i/12)]),
   Array.from({length:40},(_,i)=>[0,270+(i%8)*46,124+Math.floor(i/8)*46]),
   Array.from({length:18},(_,i)=>[i%units.length,228+(i%6)*76+Math.random()*30,72+Math.floor(i/6)*120+Math.random()*43])
 ]
 for(const b of dialog.querySelectorAll('[data-form]'))b.onclick=()=>{
    remember();dialog.close();const i=+b.dataset.form
    Object.assign(s.p,i===3?{x:360,y:216}:origin())
    fill(groups[i]);aim.x=s.enemies[0].x;aim.y=s.enemies[0].y
    editBar();aimAt();saveSoon()
 }
 $('append').onclick=()=>{
   const n=$('amount').valueAsNumber,t=+$('batchType').value
   if(!Number.isSafeInteger(n)||n<1){$('batchHint').textContent='请输入正整数';return}
   remember();targetType=t;let i=0
   const cols=Math.ceil(Math.sqrt(n*1.28)),rows=Math.ceil(n/cols),shift=s.enemies.length
   engine.reset()
   const hint=$('batchHint')
   const addBatch=()=>{
     if(!dialog.open||!hint.isConnected){editBar();saveSoon();return}
     const until=Math.min(i+1000,n)
     for(;i<until;i++)engine.add(t,217+((i%cols+.5+shift*.031)%cols)*448/cols,48+((Math.floor(i/cols)+.5+shift*.027)%rows)*336/rows)
     if(i<n){hint.textContent='已添加 '+i+' / '+n+'，关闭弹窗停止追加。';requestAnimationFrame(addBatch)}
     else{dialog.close();editBar();saveSoon();notify('已追加 '+i+' 个'+typename(t))}
   }
   for(const b of dialog.querySelectorAll('.dialogbody button'))b.disabled=true
   addBatch()
 }
}
$('local').onclick=$('showChanges').onclick=()=>{
 const {changes,derived,builds:tests}=report(draft)
 const list=rows=>rows.map(f=>'<div class="changeRow"><span>'+esc(f.weapon)+' · '+esc(f.label)+'</span><b><s>'+round(f.from)+'</s> → '+round(f.to)+' '+esc(f.unit)+'</b></div>').join('')
 popup('当前草稿 · 对比游戏原值',
   '<p>'+esc($('status').textContent)+'</p>'+heading('sliders','基础参数 · '+changes.length+' 项')+
   (list(changes)||'<p>主角和七把武器均为默认值。</p>')+
   (derived.length?heading('nodes','由上方参数换算')+list(derived):'')+
   (tests.length?heading('star','试射搭配')+tests.map(b=>'<p><b>'+esc(b.weapon)+' · '+b.stars+' 星</b><br>'+esc(b.cards.join(' ／ '))+(b.routes.length?'<br>'+esc(b.routes.join(' → ')):'')+'</p>').join(''):'')+
   '<p class="note">'+(rangeStorage.online?'试验数据自动存到项目的 .studio/range.json，不会写入正式游戏。':'离线文件只在浏览器保存。请通过「启动武器试验场.cmd」进入可保存到项目的版本。')+'</p>')
}
$('save').onclick=()=>{
 popup('保存试验方案','<p>保留主角属性、七把武器的参数和强化，以及当前靶阵和站位。载入时生命回满。'+(rangeStorage.online?'草稿自动写入本机项目。命名方案可随时载入对比。':'离线版的方案仅保存在本机浏览器。')+'</p><p><input id="name" placeholder="输入方案名称" aria-label="方案名称" maxlength="42"></p>','保存',()=>{
   const name=$('name').value.trim();if(!name){$('name').focus();return}
   snapshot();store.saves.unshift({name,model:structuredClone(draft)})
   if(!persist()){store.saves.shift();$('name').setCustomValidity('无法保存，请检查浏览器存储空间');$('name').reportValidity();return}
   dialog.close();notify('已加入我的方案 · '+name)
 })
 $('name').value=(tab==='hero'?'移速 '+current(movement)+' · 生命 '+engine.hero().max+' · ':'')+names[draft.id]+' '+build().cards.length+'星 · '+s.enemies.length+'靶'
 $('name').select();$('name').onkeydown=e=>{if(e.key==='Enter')$('confirm').click()}
}
$('library').onclick=function library(){
 popup('我的方案',store.saves.length?store.saves.map(({name,model:m},i)=>'<div class="saved"><div><b>'+esc(name)+'</b><small>'+names[m.id]+' · '+m.plans[m.id].cards.length+' 星 · '+m.targets.length+' 靶</small></div><button data-use="'+i+'">载入</button><button class="quiet danger" title="删除方案" data-del="'+i+'">'+icon('trash')+'</button></div>').join('')+'<p class="rule">载入会替换当前试验。需要保留的组合请先保存为方案。</p>':'还没有保存的方案。调好参数和靶位后，点击「保存方案」即可反复试射。')
 for(const b of dialog.querySelectorAll('[data-use]'))b.onclick=()=>{
   const model=store.saves[+b.dataset.use].model
   if(!validLab(model)){b.textContent='不兼容';return}
   dialog.close();draft=structuredClone(model);moveDiscPerks(draft);undo=[];if(tab!=='hero')tab='stats'
   home();fresh();panel();mode(false);saveSoon();notify('方案已载入')
 }
 for(const b of dialog.querySelectorAll('[data-del]'))b.onclick=()=>{
   if(!b.dataset.sure){b.dataset.sure=1;b.textContent='确认删除';return}
   store.saves.splice(+b.dataset.del,1);persist();library()
 }
}
$('help').onclick=()=>popup('试验场操作说明',
 '<p><b>主角属性</b>　拖动滑杆或输入数值即可试跑。按 [ 或 ] 每次调节 5 px/s，按住可连续调整。调速保留弹道与统计。模拟受击只测试减伤，冲刺不消耗生命。</p>'+
 '<p><b>调枪</b>　点击武器或按 1–7 换枪。拖动滑杆或输入数值，参数立即生效。0–9 是单把武器的星级，每 3 星可进阶一次。改参数和强化会清空当轮统计，单纯换枪会保留联动标记。</p>'+
 '<p><b>联动</b>　在进阶路线里点「配好试射」装入联动。开火时点「关闭联动」可临时单独停用该联动并清零统计。换枪、改配装或重新打开页面会恢复联动，保存的方案也会保留它。</p>'+
 '<p><b>试射</b>　按住鼠标左键、F 键或触摸场地持续开火。WASD 或方向键移动，空格冲刺，R 换弹。备弹无限，打空仍需换弹。P 暂停，可选半速或四分之一速。</p>'+
 '<p><b>布置</b>　按 E 切换。选靶型后点空白放置，拖动更改靶位或投递员站位。右键或擦除工具移除。可连放或批量追加，Ctrl + Z 撤销。</p>'+
 '<p><b>统计</b>　伤害按实际扣血累计，近 1 秒按模拟时间计算。每次扣血计一次命中，霰弹同轮打中同一个靶会合并结算。理论射速包含升星加成，实际射速受每秒 60 帧的战斗步进、换弹和热机影响。重测可清空记录并装满弹匣。</p>'+
 '<p><b>靶子</b>　默认不反击，保留连击暴击和护甲，滤壳蚌固定开壳。开启可击倒后按原血量结算，1.5 秒重生。无局外改装，不改游戏存档。</p>')

// 复现主声波弹的离散步进。命中时在靶心引爆，撞墙时退回上一个有效位置。
function blastCenter(p,w){
 const dx=Math.cos(p.angle),dy=Math.sin(p.angle),step=w.v/60
 const edge=(v,u,span)=>u>0?(span-8-v)/u:u<0?(8-v)/u:Infinity
 const limit=Math.min(edge(p.x,dx,W),edge(p.y,dy,H))
 const last=Math.max(0,Math.min(Math.floor((limit-10)/step),Math.floor(w.range/step)))
 let frame=last+1,x=Math.min(Math.max(0,Math.floor((limit-10)/step)),frame)*step+10,y=0
 for(const e of s.enemies){
   if(e.hp<=0)continue
   const u=(e.x-p.x)*dx+(e.y-p.y)*dy,v=(e.y-p.y)*dx-(e.x-p.x)*dy
   const chord=(e.r+8)**2-v*v
   if(chord<0)continue
   const half=Math.sqrt(chord),first=Math.max(1,Math.ceil((u-half-10)/step-1e-9))
   if(first<frame&&10+first*step<=u+half+1e-9){frame=first;x=u;y=v}
 }
 return {x,y}
}
// 预览只画真实的射程、散射外缘与声波范围。弹体和命中反馈由 render.js 读取核心状态。
function guides(){
 const c=ctx,p=s.p,id=draft.id,w=lab.wp[id],a=p.angle,mods=lab.cat.ranks(build().evos)
 const length=id===6?lab.cat.discRange(lab.cat.discRank(s.rogue.guns[id])):w.range*(id===0?1+.2*mods[2]:1)+(id===4?0:10)
 const color=colors[id],fan=id===4?(w.pellets-1)*w.spread*tau/720:0
 c.save();c.translate(p.x,p.y);c.rotate(a)
 if(fan){
   const wash=c.createLinearGradient(0,0,length,0)
   wash.addColorStop(0,color+'43');wash.addColorStop(1,color+'0c')
   c.beginPath();c.moveTo(0,0);c.arc(0,0,length,-fan,fan);c.closePath()
   c.fillStyle=wash;c.fill();c.strokeStyle=color+'d1';c.lineWidth=1;c.setLineDash([6,5]);c.stroke()
   const n=w.pellets+mods[0]*4
   for(let i=0;i<n;i++){
     const q=fan*(2*i/(n-1)-1)
     c.fillStyle=color;c.beginPath();c.arc(length*Math.cos(q),length*Math.sin(q),1.9,0,tau);c.fill()
   }
 }else if(id===3){
   const {x,y}=blastCenter(p,w)
   c.beginPath();c.arc(x,y,w.blast*(1+[0,.3,.55,.8][mods[2]]),0,tau)
   c.strokeStyle=color;c.lineWidth=1.3;c.setLineDash([5,4]);c.stroke()
   c.fillStyle=color+'20';c.fill()
 }
 c.strokeStyle='#e5fdffb3';c.lineWidth=1.3;c.setLineDash([4,6]);c.beginPath();c.moveTo(32,0);c.lineTo(length,0);c.stroke()
 c.setLineDash([]);c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(length,-5);c.lineTo(length,5);c.stroke()
 c.restore()
}
function cross(x,y,color){
 const c=ctx
 c.save();c.translate(x,y);c.lineWidth=1.7;c.strokeStyle=color
 c.shadowColor='#001326';c.shadowBlur=3
 c.beginPath();c.arc(0,0,12,0,tau)
 for(let k=0;k<4;k++){c.moveTo(8,0);c.lineTo(17,0);c.rotate(tau/4)}
 c.stroke();c.restore()
}
function hud(){
 const c=ctx
 c.save();c.textAlign='left';c.textBaseline='middle';c.font='600 12px "Microsoft YaHei UI",sans-serif'
 const txt='靶子  '+s.enemies.length
 const wide=c.measureText(txt).width+38
 c.fillStyle='#06182cbe';c.beginPath();c.roundRect(W-wide-14,14,wide,26,7);c.fill()
 c.fillStyle='#dbf8ff';c.fillText(txt,W-wide+13,27)
 c.strokeStyle='#72edd9';c.lineWidth=1.5;c.beginPath();c.arc(W-wide,27,6,0,tau);c.stroke()
 c.fillStyle='#72edd9';c.beginPath();c.arc(W-wide,27,2,0,tau);c.fill()
 const d=Math.round(dist(s.p,edit&&hover.x>=0?hover:aim))
 c.fillStyle='#06182cbe';c.beginPath();c.roundRect(14,14,94,26,7);c.fill()
 c.fillStyle='#c7eef5';c.fillText('距离  '+d+' px',24,27)
 if(disabledPair){
   const text='对比中 · '+disabledPair.name+' 已关闭',w=c.measureText(text).width+24
   c.fillStyle='#231c15db';c.beginPath();c.roundRect(14,48,w,26,7);c.fill()
   c.fillStyle='#ffcf77';c.fillText(text,26,61)
 }
 c.restore()
}
function draw(t){
 const c=ctx
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
 backdrop(t)
 c.save();c.beginPath()
 for(let x=0;x<W;x+=36){c.moveTo(x,0);c.lineTo(x,H)}
 for(let y=0;y<H;y+=36){c.moveTo(0,y);c.lineTo(W,y)}
 c.lineWidth=.8;c.strokeStyle=edit?'#a3f6ff36':'#a3f6ff10';c.stroke();c.restore()
 if($('guides').checked)guides()
 art.draw(t)
 if(!edit)cross(aim.x,aim.y,'#fff1c5')
 else if(hover.x>=0&&!drag){
   const e=pick(hover)
   if(e||dist(s.p,hover)<23){
     const o=e||s.p;c.save();c.strokeStyle=tool==='erase'?'#ff816b':'#82ffe3';c.lineWidth=1.6
     c.beginPath();c.arc(o.x,o.y,(o.r||20)+8,0,tau);c.stroke();c.restore()
   }else if(tool!=='erase'){
     c.save();c.globalAlpha=.6;art.target({x:hover.x,y:hover.y,type:targetType},t);c.restore()
   }
 }
 hud()
}
const nodes=()=>[...$('metrics').querySelectorAll('b')]
const updateText=(el,text)=>{if(el.textContent!==text)el.textContent=text}
function readouts(){
 heroReadouts()
 const m=engine.metrics(),i=s.weapon,n=s.ammo[i],cap=s.capacity[i]
 const ammo=n+' / '+cap
 if($('ammo').textContent!==ammo)$('ammo').innerHTML=n+' <span>/ '+cap+'</span>'
 $('mag').firstChild.style.width=n/cap*100+'%'
 $('mag').firstChild.style.background=colors[i]
 $('reload').disabled=n===cap||!!s.reload||paused
 $('dash').disabled=!!s.p.boost||paused
 const els=nodes()
 ;[m.damage,m.dps,m.hits,m.shots,m.targets].forEach((v,j)=>updateText(els[j],asText(v)))
 const e=hover.x>=0&&!pointer&&!drag?pick(hover):null
 const tip=$('tooltip')
 tip.hidden=!e||!edit&&(!e.totalDamage||auto)
 if(!tip.hidden){
   updateText(tip,typename(kind(e))+'  ·  累计 '+asText(e.totalDamage)+'  ·  '+Math.round(dist(s.p,e))+' px')
   tip.style.left=clamp(e.x/W*100,22,78)+'%'
   tip.style.top=(e.y<67?e.y+61:e.y-30)/H*100+'%'
 }
}
let last=0,acc=0,lastRead=0,phase=0
function frame(ms){
 const dt=Math.min(.1,(ms-last)/1000)
 last=ms
 if(!document.hidden&&!dialog.open){
   if(!paused&&!edit){
     acc+=dt*speed
     while(acc>=1/60){
       aimAt();engine.step();acc-=1/60;phase+=1/60
     }
   }
   draw(phase)
   if(ms-lastRead>80){readouts();lastRead=ms}
 }
 requestAnimationFrame(frame)
}
const retired=retirePairs(draft)
for(const saved of store.saves)retirePairs(saved.model)
moveDiscPerks(draft)
const params=new URLSearchParams(location.search),requested=params.get('weapon')
const pickWeapon=requested!==null&&/^[0-6]$/.test(requested)
if(pickWeapon||params.get('tab')==='hero'){
 if(pickWeapon)draft.id=Number(requested)
 if(['stats','perks','evos','hero'].includes(params.get('tab')))tab=params.get('tab')
 if(location.protocol==='http:')history.replaceState(null,'',location.pathname)
}
fresh();initShelf();panel();showSound();mode(false);readouts();draw(0);requestAnimationFrame(frame)
rangeStorage.init()
if(retired)notify('旧联动已下架，'+retired+' 个进阶位可重新选择')
