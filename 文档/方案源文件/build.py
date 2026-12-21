from routes import *
def screen(x,y,win):
    w=299; h=389;a=x+w/2
    box(x,y,w,h,sea,21);box(x+6,y+6,w-12,h-12,'#0E394A',16)
    txt(a,y+34,'02     /     水下分拣桥',13.5,light,'B','c')
    ring(a,y+83,28,'#15535D' if win else '#594338')
    if win: envelope(a,y+83,34,foam,teal)
    else:oxygen(a,y+83,24)
    txt(a,y+150,'航标已点亮' if win else '氧气耗尽',25,white,'B','c')
    txt(a,y+181,'用时 01:12  /  受击 0 次  /  新纪录' if win else '离气闸还差 6 米',15,foam if win else amber,'B','c')
    box(x+28,y+206,w-56,45,foam,9)
    txt(a,y+235,'接下一单' if win else '免费重试',17,sea,'B','c')
    if win:
        txt(a,y+280,'重跑本关     /     返回海图',14,white,'R','c')
        box(x+16,y+303,w-32,57,'#234B5C',5,'#557684')
        txt(a,y+337,'横幅广告预留区',14.2,light,'B','c')
    else:
        box(x+28,y+265,w-56,43,None,9,amber,1.4)
        txt(a,y+292,'看视频广告，补 12 秒继续',15,amber,'B','c')
        txt(a,y+332,'本局限一次  ·  续关不计排名',13,light,'R','c')
        txt(a,y+363,'返回海图',14,white,'R','c')
def ads():
    head(6,'广告与验证')
    title('广告放在玩家停下来的时候','战斗时不展示横幅，不弹视频。下面两种结算状态都保留一个清晰、免费的主要操作。')
    screen(44,191,True);screen(377,191,False)
    section(44,620,'A','选关和通关页放横幅')
    section(377,620,'B','快到终点时给一次续氧')
    notes(44,650,['手指全部离屏后再显示广告，按实际高度','预留底部空间，避开手势条。屏幕太小或','广告没加载出来，就隐藏，按钮保持原位。'],14.7,sub,23,cap=301)
    notes(377,650,['仅在最后一段失败时出现。自愿完整观看','后补 12 秒，保护 1 秒，不补弹。续关后','可解锁下一关，不发邮戳、不进竞速榜。'],14.7,sub,23,cap=302)
    line([(44,724),(676,724)],'#BDCFCA')
    txt(44,756,'通完三关，解锁「夜航急件」',18,teal,'B')
    notes(44,784,['复用旧港邮局，只靠头灯找路。集齐 6 枚邮戳或完整看 1 次视频广告，均可永久解锁这一支线。','视频未就绪时隐藏入口，中途退出不给奖励，播放失败可直接返回。首轮只测试这两处激励。'],14.3,sub,22,cap=633)
    box(44,827,632,52,'#D9EBE3',8)
    txt(59,848,'试玩重点',14.2,teal,'B')
    notes(147,848,['观察新手是否主动绕怪、两条路是否都有人走。接广告后，比较每百局完播次数、','失败后的再玩率和次日留存，判断续氧入口值不值得保留。'],13.3,ink,19,cap=520)
    finish()
from weapons import weapons
cover();controls();weapons();route();orders();ads()
c.save()
print('OVER',over)
pdf=PdfReader(str(dest))
assert len(pdf.pages)==6
for p,word in zip(pdf.pages,['深海急送','触屏操作','气动铆钉枪','分拣桥','第一次换弹','免费重试']):
    assert word in p.extract_text(),word
print('Verified',dest.stat().st_size)
