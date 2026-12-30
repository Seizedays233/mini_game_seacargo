'use strict'
const {weapons:wp}=require('./studio-stats')
const oxygen=require('./oxygen')
// 说明与 HUD 共用装备、补给和徽章图标。操作页按正在使用的输入方式生成。
const white='#efffff',mint='#68f4d3',pale='#bcdae5',gold='#ffce77',ink='#06233b'
const topics=['出发','操控','武器','氧气','探索','首领','改装','挑战']
function guides(pc){
 return [
  [
   ['portrait','你的第一单','你是深海投递员。带上包裹，选好航线，','在氧气耗尽前安全送达。'],
   ['last','从旧港邮局出发','首次出发自带铆钉枪、步枪、穿甲枪和声爆炮。','出发时可边游边听电台，也可轻点翻页。'],
   ['stick','游出补给舱',pc?'按 W 向上游，舱门会自动打开。':'把左摇杆向上推，舱门会自动打开。','沿水道前进，看右上角还剩多少米。'],
   ['finish','怎样算送达','穿过拦网，游进终点亮着绿灯的补给舱。','超时也能过关，先学会安全送达。']
  ],
  [
   ['stick','移动和瞄准',pc?'用 WASD 或方向键游动，鼠标指向敌人。':'左摇杆控制游动方向，右摇杆轻推瞄准。',pc?'边移动边瞄准，别停在敌人正前方。':'两只手可以同时操作，边游边瞄准。'],
   ['damage','开火和换枪',pc?'按住左键连射，松开后按 1～4 换枪。':'右摇杆推到边缘连射，松开就停。',pc?'按 R 提前换弹，打空也会自动换弹。':'松开右摇杆后，点武器图标换枪。'],
   ['dash','冲刺破网',pc?'朝前移动，按空格、Shift 或鼠标右键冲刺。':'左摇杆指向拦网，点中间的冲刺键。','冲刺时短暂无敌。消耗 3 点氧气，冷却 3 秒。'],
   ['pause','暂停与调整',pc?'按 Esc 或点左上角暂停，可回到主界面。':'点左上角暂停，选「个人设置 → 按键布局」。',pc?'改用手机时，可在设置里调整按键布局。':'按自己习惯拖动摇杆、武器和冲刺键后保存。']
  ],
  [
   ['damage','铆钉枪  ·  固定主枪','所有武器备弹无限，打空自动换弹。','铆钉枪每匣 '+wp[0].ammo+' 发，普通航程对首领主弹暴击翻倍。'],
   ['rifle','潮汐步枪  ·  高速连射','每匣 '+wp[1].ammo+' 发，适合持续压制。','连续命中同一目标，第三发暴击。'],
   ['pierce','穿甲枪  ·  一枪打穿一排',pc?'趁敌人还没靠近，按 R 提前换弹。':'趁敌人还没靠近，点「换弹」提前装填。','每匣 '+wp[2].ammo+' 发，等敌人排成一线再开枪。'],
   ['sonic','声爆炮  ·  近爆心伤害更高',pc?'瞄准怪群中央，按住左键连射。':'瞄准怪群中央，推满右摇杆连射。','每匣 '+wp[3].ammo+' 发。爆炸会震晕附近的敌人。']
  ],
  [
   ['tank','把氧气当作生命','航行、受击和冲刺都会耗氧，归零就会失败。','低于 10% 会响警报，游近氧气瓶能补满。'],
   ['bubble','游近气泡补氧','击败敌人后别急着走，靠近气泡就能吸收。','气泡越大，补得越多。'],
   ['clean','信封盾完整  ·  本局无伤','它记录你有没有受伤，不能替你挡子弹。','自然耗氧、冲刺耗氧和成功避伤都不破盾。'],
   ['broken','信封盾破碎  ·  无伤中断','受击后会短暂无敌，趁机游出包围。','复活或从首领门口重试也会中断无伤。']
  ],
  [
   ['map','水道要自己探',pc?'从第二关起，按 M 或点小地图放大。':'从第二关起，点右上角小地图可暂停并放大。','黄点是你，浅蓝线是已走过的路。'],
   ['relic','藏品和宝箱','游近发光的藏品，送达后到藏品柜查看。','遇到宝箱，开枪打破，再游近拾取补给。'],
   ['current','拦网和逆流','靠近橙色拦网后朝网冲刺，就能破网。','遇到逆流，射击风扇上的橙色阀门能停 6 秒。'],
   ['barrel','爆炸桶','受到攻击后引爆，对范围内的单位造成爆炸伤害。','你也会受伤，游远一些再开火。']
  ],
  [
   ['aim','海沟首领  ·  普通航程','躲过整招会掉气泡，趁破绽反击增伤 45%。','主动击破万响的星灯，也能获得反击加成。'],
   ['dash','避开重击','看到钳子落点或激光预警，横向游出范围。','来不及时，用冲刺的短暂无敌躲过去。'],
   ['bubble','打小兵，补氧气','首领战中击败小兵会掉大气泡。','基础补氧 '+oxygen.guardMin+'%～'+oxygen.guardMax+'%，记得在 15 秒内吸收。'],
   ['finish','战后补给与重试','击败首领会自动补满氧气，藏品要游近拾取。','普通航程战败可从门口重试，或从头探索。']
  ],
  [
   ['relic','送达赚津贴','送达后每 1% 完成度可得 2 津贴，每关最多 200。','重玩时，完成度提高多少就补发多少。'],
   ['tank','升级自己的装备','点首页「改装室」，选中实物再点强化。','武器分别升级，退回一级会退还对应津贴。'],
   ['reserve','解锁和装配是两步','沿途拾取或击败指定首领能解锁插件。','回改装室装配，三件里最多同时装两件。'],
   ['portrait','查看阿驰的属性','点首页左上角头像，看游速、防御和武器伤害。','改装在下次普通航程出发时生效。']
  ],
  [
   ['map','继续游戏或选择关卡','点「继续游戏」接着送，点「选择关卡」重玩。','在邮路海图上点地名选章，点数字定位关卡。'],
   ['clean','完成度可以分次拿满','送达占 50%，收集占 40%，无伤占 10%。','可以先找齐藏品，下次再挑战无伤送达。'],
   ['finish','查看最佳用时','每关单独记录最佳用时，可在航程记录中查看。','花多久都不影响完成度和津贴。'],
   ['last','挑战自己的最快纪录','通关后解锁同关挑战，统一基础属性，不可复活。','可携带本章与此前章节的武器，计时含首领战。']
  ],
  [
   ['scatter','碎浪霰弹枪  ·  通关 1-5 解锁','每发打出'+(wp[4].pellets===9?'九':wp[4].pellets)+'颗弹丸，近身齐中可造成 '+(wp[4].damage*wp[4].pellets)+' 点伤害。','同一发命中同一目标，只增加一次连击。'],
   ['charged','潮压蓄能枪  ·  通关 1-5 解锁','停火 '+wp[5].chargeTime+' 秒蓄满，伤害 '+wp[5].damage+' → '+(wp[5].damage+wp[5].bonus)+'，换枪保留蓄力。','普通航程打首领，满蓄主弹直击必暴击。'],
   ['disc','回潮环刃  ·  通关 1-5 解锁','环刃飞出造成 '+wp[6].damage+' 点伤害，碰墙或到达射程折返。','横移引导回程，再造成 '+wp[6].back+' 点伤害。'],
   ['damage','在「选择关卡」底部配装','出发就带齐铆钉枪和三把选好的副枪。','通关第一章解锁自选，挑战只能用本章及此前武器。']
  ]
 ]
}
module.exports=function createHandbook(s,ui){
 const {box,line,ring,label,measure,art,barrel,equipment,seal,collection,brand,gradient,skin}=ui
 let section=0
 const pages=[guides(false),guides(true)]
 function act(id){
   if(id==='prefHelp')section=0
   if(id.startsWith('prefTopic'))section=Number(id.slice(9))
 }
 function icon(key,x,y){
   if(key==='clean'||key==='broken')return seal(x,y,key==='clean')
   if(key==='portrait')return brand.portrait(x,y,19)
   if(key==='relic')return collection.badge(x,y,'seal',1.2)
   if(key==='barrel')return barrel({x,y},s.clock)
   if(key==='bubble')return art.bubble(x,y,s.clock)
   if(key==='stick'||key==='aim'){
     ring(x,y,16,ink,mint,1.6);ring(x,y,10,null,pale,1)
     if(key==='stick')ring(x+5,y-6,8,gold,'#fff6d3')
     else {line(x-20,y,x+20,y,gold,1.4);line(x,y-20,x,y+20,gold,1.4)}
   }else if(key==='dash'||key==='pause'){
     const col=key==='dash'?gold:mint
     ring(x,y,17,'#072335',col,2)
     for(const i of [-1,1]){
       const u=x+4*i
       if(key==='pause')line(u,y-6,u,y+6,col,4)
       else {line(u-2,y-6,u+3,y,col,3);line(u+3,y,u-2,y+6,col,3)}
     }
   }else if(key==='map'){
     if(skin.sprite(5,x,y,39))return
     line(x-14,y+13,x-14,y-5,pale,4);line(x-14,y-5,x+12,y-5,pale,4)
     ring(x+10,y-5,8,ink,gold,1.4);ring(x+10,y-5,4,gold)
   }else if(key==='finish'){
     box(x-16,y-17,32,34,7,ink,mint,1.6)
     for(const j of [-4,4]){
       line(x-8,y+j+2,x,y+j-3,mint,3);line(x,y+j-3,x+8,y+j+2,mint,3)
     }
   }else equipment(key,x,y,41)
 }
 function draw(y,btn){
   const topic=section===8?2:section
   if(topic===2)btn(section===2?'Topic8':'Topic2',section===2?'第二章武器  ›':'‹  第一章武器',14,false,214,140,38)
   else label(s.keyboard?'键鼠操作':'触屏操作',349,y+34,13,mint,true,'right')
   topics.forEach((name,i)=>btn('Topic'+i,name,72+38*Math.floor(i/4),i===topic,31+83*(i%4),78,33))
   const rows=pages[+!!s.keyboard][section]
   box(27,y+151,336,273,14,'#04182e','#3f7993',1.1)
   box(29,y+153,332,269,12,gradient(y+153,269,'#0e3759','#071f3c'))
   rows.forEach(([key,title,first,second],i)=>{
     const v=y+152+i*69
     if(i)line(81,v-2,348,v-2,'#285574',1)
     ring(55,v+34,22,'#041830')
     ring(55,v+33,21,gradient(v+12,42,'#1f6386','#0d3557'),'#4987a5',1.1)
     icon(key,55,v+33)
     label(title,81,v+13,14,gold,true,'left')
     for(const [j,t] of [first,second].entries()){
       const size=Math.min(13,13*274/Math.max(1,measure(t,13)))
       label(t,81,v+34+18*j,size,j?pale:white,false,'left')
     }
   })
   btn('Back','返回设置',436,false,30,104,39)
   if(topic>0)btn('Topic'+(topic-1),'上一页',436,false,141,106,39)
   if(topic<topics.length-1)btn('Topic'+(topic+1),'下一页',436,true,254,106,39)
   else btn('Back','知道了',436,true,254,106,39)
 }
 return {act,draw}
}
