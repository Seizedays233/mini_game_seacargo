from pathlib import Path
import math
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader
base=Path(__file__).resolve().parent
dest=base.parent/'深海急送_微信小游戏竖屏玩法方案.pdf'
for f,n in [('R','msyh.ttc'),('B','msyhbd.ttc'),('N','consolab.ttf'),('M','consola.ttf'),('A','arialbd.ttf'),('I','arialbi.ttf')]:
    fm.registerFont(TTFont(f,'C:/Windows/Fonts/'+n))
W,H=720,960
c=canvas.Canvas(str(dest),pagesize=(W,H),pageCompression=1)
c.setTitle('深海急送 | 微信小游戏竖屏玩法方案')
c.setAuthor('深海急送 · 游戏设计')
c.setSubject('用氧气争取时间的俯视角射击闯关游戏')
sea='#062635'; abyss='#051F2D'; light='#A7C5C9'; white='#FFFFFF'; paper='#F5F5EE'
ink='#0A2D39'; sub='#40606A'; mist='#D8E5E1'; teal='#006960';foam='#64F2D1'
amber='#FFAD3F'; rust='#A34812'; coral='#FF7864';slate='#174354'; aqua='#63DDFA'
C=HexColor
over=[]
def box(x,y,w,h,fill,r=0,stroke=None,lw=1):
    c.setLineWidth(lw)
    if fill:c.setFillColor(C(fill))
    if stroke:c.setStrokeColor(C(stroke))
    c.roundRect(x,H-y-h,w,h,r,fill=int(bool(fill)),stroke=int(bool(stroke)))
def ring(x,y,r,fill,stroke=None,lw=1):
    c.setLineWidth(lw)
    if fill:c.setFillColor(C(fill))
    if stroke:c.setStrokeColor(C(stroke))
    c.circle(x,H-y,r,fill=int(bool(fill)),stroke=int(bool(stroke)))
def line(p,color,lw=1,dash=None):
    c.saveState();c.setStrokeColor(C(color));c.setLineWidth(lw);c.setLineCap(1);c.setLineJoin(1)
    if dash:c.setDash(dash)
    path=c.beginPath();path.moveTo(p[0][0],H-p[0][1])
    for a,b in p[1:]:path.lineTo(a,H-b)
    c.drawPath(path,fill=0,stroke=1);c.restoreState()
def poly(p,color):
    c.setFillColor(C(color));path=c.beginPath();path.moveTo(p[0][0],H-p[0][1])
    for a,b in p[1:]:path.lineTo(a,H-b)
    path.close();c.drawPath(path,fill=1,stroke=0)
def txt(x,y,s,sz=16,col=ink,f='R',align='l',cap=None):
    width=fm.stringWidth(s,f,sz)
    if cap and width>cap+.3:over.append((c.getPageNumber(),round(width-cap,1),s))
    if align=='r':x-=width
    if align=='c':x-=width/2
    if x<0 or x+width>W+0.1:over.append((c.getPageNumber(),'page',s))
    c.setFont(f,sz);c.setFillColor(C(col));c.drawString(x,H-y,s)
    return width
def notes(x,y,ss,sz=16,col=sub,lead=26,f='R',cap=None):
    for i,s in enumerate(ss):txt(x,y+i*lead,s,sz,col,f,cap=cap)
def envelope(x,y,w,fill,edge):
    h=w*.66;box(x-w/2,y-h/2,w,h,fill,w*.08);line([(x-w*.45,y-h*.39),(x,y+h*.06),(x+w*.45,y-h*.39)],edge,w*.072)
def chevron(x,y,s,color,up=False):
    for d in [-.27,.27]:
        p=[(-.25+d,-.5),(.15+d,0),(-.25+d,.5)]
        line([(x+b*s,y-a*s) if up else (x+a*s,y+b*s) for a,b in p],color,s*.2)
def oxygen(x,y,s):
    box(x-.2*s,y-.78*s,.4*s,.3*s,white,s*.035);box(x-.42*s,y-.54*s,.84*s,1.24*s,'#0A999E',s*.2,aqua,s*.085)
    box(x-.28*s,y+.03*s,.56*s,.14*s,white);box(x-.075*s,y-.18*s,.15*s,.56*s,white)
def crab(x,y,s):
    for i in [-1,1]:
        for a in [-.03,.26]:line([(x+i*.33*s,y+a*s),(x+i*.68*s,y+(a+.15)*s),(x+i*.73*s,y+(a+.24)*s)],coral,s*.12)
        line([(x+i*.36*s,y-.05*s),(x+i*.76*s,y-.29*s)],coral,s*.15);ring(x+i*.76*s,y-.30*s,s*.2,coral)
    box(x-s*.51,y-s*.36,1.02*s,.78*s,coral,.24*s);box(x-s*.36,y-.14*s,.72*s,.29*s,abyss,.1*s)
    for i in [-1,1]:ring(x+i*s*.16,y,s*.066,white)
def diver(x,y,s):
    for i in [-1,1]:
        line([(x+i*.27*s,y+.30*s),(x+i*.36*s,y+.66*s)],amber,s*.17)
        ring(x+i*.46*s,y+.15*s,.15*s,amber)
    ring(x,y-s*.13,s*.48,amber,abyss,s*.052)
    line([(x-s*.24,y-s*.32),(x+s*.24,y-s*.32)],'#FFF5CE',.09*s)
    box(x-s*.4,y+s*.045,s*.8,s*.57,'#EB681A',.1*s,abyss,.055*s)
    envelope(x,y+s*.32,s*.45,white,'#EB681A')
def head(no,title,dark=False):
    b=sea if dark else paper;main=white if dark else ink;small=light if dark else sub
    box(0,0,W,H,b)
    envelope(56,43,24,amber,sea)
    txt(81,48,'深海急送',15,main,'B');txt(163,48,'/   '+title,14,small,'B')
    txt(676,48,'DESIGN   /   0'+str(no)+' — 06',14,small,'N','r')
    line([(44,68),(676,68)],'#305562' if dark else '#C1D2D0',1)
    line([(44,900),(676,900)],'#305562' if dark else '#C1D2D0',1)
    txt(44,927,'微信小游戏   /   竖屏玩法提案',13,small,'B')
    txt(676,927,'V 0.2     /     概念设计',13,small,'B','r')
def title(s,subt,dark=False):
    txt(44,126,s,34,white if dark else ink,'B',cap=632)
    txt(45,162,subt,16.3,light if dark else sub,cap=632)
def finish():c.showPage()
def section(x,y,k,h,accent=teal,fg=ink):
    txt(x,y,k,17,accent,'N');txt(x+35,y,h,20,fg,'B')
def shot(x,y,w):
    im=ImageReader(str(base.parents[1]/'美术'/'概念图'/'深海潜水员武器界面.png'));iw,ih=im.getSize();hh=w*ih/iw
    c.drawImage(im,x,H-y-hh,w,hh,mask='auto')
    return hh
def cover():
    head(1,'创意概览',True)
    txt(44,117,'01   /   青屿港邮路',16,foam,'B')
    txt(40,207,'深海急送',60,white,'B')
    txt(45,247,'手动射击  ×  限时送达',20,amber,'B')
    notes(45,307,['青屿港沉没六年后，海底邮局','突然收到一份加急单。'],17.4,white,29,cap=269)
    line([(46,368),(46,441)],amber,3)
    notes(63,387,['“今晚有船回家。请把灯芯','  送到三号航标。”'],19.5,amber,33,'B',cap=250)
    notes(45,492,['你背着灯芯潜入旧港。氧气每秒','都在减少，闸口还有两只机械蟹。','左边能补氧，右边有条近路。'],16.2,light,27,cap=270)
    line([(44,580),(302,580)],'#325463')
    txt(44,621,'一罐氧气，两种用法',21,white,'B')
    notes(44,658,['氧气是倒计时，也是冲刺燃料。','主动花掉 2 秒，能穿过破网，','也可能躲掉一次损失 4 秒的撞击。'],15.9,light,26,cap=273)
    pix=shot(327,103,349)
    txt(501.5,103+pix+25,'战斗概念图  /  画面与按钮位置以真机调试为准',12.6,light,'R','c',349)
    box(44,788,632,81,foam,10)
    for j,(k,v) in enumerate([('90 秒','首关初始氧量'),('双拇指','左手移动，右手开火'),('1 + 3 把武器','基础枪与三把限弹武器')]):
        xx=64+j*211
        if j:line([(xx-20,804),(xx-20,853)],'#289C8B')
        txt(xx,823,k,21,sea,'B');txt(xx,850,v,14,sea,'R')
    finish()
def diagram(x,y,w,h):
    box(x,y,w,h,sea,26);box(x+7,y+7,w-14,h-14,'#0D4855',21)
    box(x+13,y+11,w-26,44,abyss,16)
    txt(x+26,y+39,'系统安全区',11.5,light,'B');box(x+w-88,y+21,66,24,slate,12)
    for j in range(3):ring(x+w-75+j*5,y+33,1.5,white)
    ring(x+w-36,y+33,6,None,white,1);ring(x+w-36,y+33,2.3,white)
    a=x+w/2
    box(a-53,y+65,106,34,abyss,10)
    txt(a,y+88,'O2 00:38',19,foam,'N','c')
    box(x+21,y+66,31,31,abyss,9)
    for q in [31,39]:box(x+q,y+75,4,13,white,1)
    for xx in (x+24,x+w-38):
        for j in range(4):box(xx,y+116+j*62,14,53,'#1C6671',3)
    chevron(a,y+129,21,foam,True)
    for xx,yy in [(x+83,y+190),(x+126,y+211),(x+83,y+229)]:
        box(xx-18,yy-18,36,36,'#1A6870',4,'#498181')
        line([(xx-12,yy-12),(xx+12,yy+12)],'#498181',2);line([(xx+12,yy-12),(xx-12,yy+12)],'#498181',2)
    oxygen(x+57,y+155,17)
    crab(a+61,y+184,20);crab(x+62,y+290,18)
    line([(a,y+320),(a+57,y+199)],amber,2.8,[7,8])
    ring(a+61,y+184,23,None,white,1.2)
    diver(a,y+308,29)
    txt(a,y+347,'角色中心约在屏高 56%',12,light,'R','c')
    box(x+8,y+357,w-16,h-365,'#0A3546',18)
    for i,(name,ammo) in enumerate([('声波','2'),('鱼叉','4'),('泡沫','6'),('铆钉','12/∞')]):
        xx=x+72+45*i
        box(xx,y+363,41,41,'#155A63' if i==3 else sea,7,amber if i==3 else '#49808B',1.4)
        txt(xx+20.5,y+379,name,11.4,white,'B','c')
        txt(xx+20.5,y+397,ammo,12,amber if i==3 else white,'B','c')
    line([(a,y+413),(a,y+h-38)],'#366072',1,[3,4])
    for xx,word,d in [(x+61,'移动',0),(x+w-61,'瞄准 / 开火',21)]:
        ring(xx,y+458,37,'#1D5262',amber if d else '#7EB8C0',1.8)
        if d:ring(xx,y+458,21,None,light,1.5)
        ring(xx+d,y+458-(28 if d else 17),12,white)
        txt(xx,y+519,word,13.5,white,'B','c')
    ring(a,y+458,18,amber);chevron(a+1,y+458,12,sea)
    line([(a-37,y+h-15),(a+37,y+h-15)],light,3)
def controls():
    head(2,'触屏操作')
    title('轻推瞄准，推过外圈才开火','射击和走位互相独立。可以边退边打，也能只瞄着敌人游过去，一发子弹都不浪费。')
    diagram(44,199,265,554)
    for i,(k,h,lines) in enumerate([
        ('01','左手控制走位',['左下按住拖动，松开停步。往后游时，','右手仍可以朝前射击。两指独立操作，','手指跨过屏幕中线也不串键。']),
        ('02','右手控制枪口和扳机',['右盘按下处就是圆心。小幅拖动显示弹道，','推到橙圈才发射。基础枪按住连射，','高级武器每次推出只发射一枚。']),
        ('03','松开右手，点格子换枪',['四格位置固定，常用的铆钉枪在最右。','换枪只切换武器，重新推杆才开火。','射击时手指滑过武器栏，也不会误切。']),
        ('04','两根拇指就能完成冲刺',['左手维持走位，右手收枪点中间橙键。','沿移动方向冲刺，耗氧 2 秒，冷却 3 秒。','氧量不足时禁用，静止时沿上次方向冲。'])]):
        yy=227+i*141
        section(338,yy,k,h)
        notes(338,yy+34,lines,15.6,sub,25,cap=338)
    box(44,777,632,98,'#DFECE6',10)
    txt(60,805,'防误触与屏幕适配',16,teal,'B')
    notes(60,832,['以逻辑像素试调，8 以内忽略抖动，推到 30 开火，收回 18 以内停火并允许下一发。','枪位热区至少 44 × 44，避开微信胶囊和系统手势条。切后台暂停并清空触点。'],14.5,ink,24,cap=603)
    finish()
