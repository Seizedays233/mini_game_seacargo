"""《早安，青屿港》——《深海投递员》主页。python tools/harbor.py 仅重制此曲。
6/8，附点四分音符每分钟 80 拍。每小节 12 个十六分音符，32 小节首尾衔接。
"""
import numpy as np
from orchestra import R, Score, filter_audio


def whistle(score, pos, note, length, volume, slide):
    """口哨。气流先于音高建立，短滑音接入主音，长音后半段才揉音。"""
    rng = score.rng
    seconds = length * score.step
    t = np.arange(round(seconds*R))/R
    edge = np.minimum(t/.045, (seconds-t)/.077).clip(0, 1)
    embouchure = np.sin(edge*np.pi/2)**2
    air = rng.standard_normal(len(t))
    flutter = filter_audio(air, 13)
    vibrato = np.sin(2*np.pi*rng.uniform(4.9, 5.7)*t)*np.clip((t-.11)*6, 0, 1)
    bends = (slide*np.exp(-t/.032) + .12*vibrato + .58*flutter
             - .35*np.exp((t-seconds)/.032) + rng.uniform(-.024, .024))
    phase = np.cumsum(440*2**((note-69+bends)/12))*(2*np.pi/R)
    # 暖基音、微弱泛音和共鸣腔中的气流。用嘴形控制短音的起伏。
    breath = filter_audio(filter_audio(air, 660, 'highpass'), 3400)
    a = (np.sin(phase)+.083*np.sin(phase*2+.2)+.037*np.sin(phase*3-.51))
    a = a*embouchure*(1+.035*vibrato)+breath*(.068+.24*np.exp(-t/.03))*edge
    a *= volume*1.22
    idx = (round((pos*score.step+rng.normal(.006,.006))*R)+np.arange(len(a)))%score.n
    score.dry[idx] += a[:,None]*[.98,1.02]
    score.room[idx] += a[:,None]*[.91,.83]


# 低音、次低音、竖琴与弦乐的和弦排列。
chords = {
    'D': (38,45,[54,57,62,64]), 'Bm': (35,42,[54,57,59,62]),
    'G': (31,38,[55,59,62,69]), 'A': (33,40,[55,57,61,64]),
    'D/F#': (42,45,[54,57,62,66]), 'Em': (40,47,[55,59,62,66]),
    'A/G': (43,40,[55,57,61,64]), 'F#m': (42,37,[52,57,61,66]),
    'Asus': (33,40,[55,57,62,64]), 'D6': (38,45,[54,59,62,69]),
    'E/G#': (44,40,[56,59,62,64]), 'Gm': (43,38,[55,58,62,67])
}
harmonies = ('D Bm G A D/F# Bm Em A  D Bm G A D/F# Em Asus D '
             'G A/G F#m Bm Em D/F# Gm A  D Bm G A D/F# E/G# G Asus').split()

# 开头两声，下一小节回三声，沿用邮船与蓝光珍珠的暗号。
call = [
    [(0,69,3),(4,74,6)],
    [(0,78,3),(4,76,2),(6,74,5)],
    [(0,71,3),(3,74,2),(6,69,3),(10,67,2)],
    [(0,69,7),(9,64,1),(10,66,2)],
    [(0,69,3),(4,74,2),(6,78,4),(10,76,2)],
    [(0,74,5),(6,71,4)],
    [(0,67,3),(4,71,2),(6,74,3),(10,71,2)],
    [(0,73,4),(4,71,2),(6,69,4)]
]
answer = call[:4]+[
    [(0,69,3),(4,74,2),(6,78,4),(10,81,2)],
    [(0,79,4),(4,78,2),(6,76,3),(10,71,2)],
    [(0,74,3),(4,76,2),(6,73,4),(10,69,2)],
    [(0,74,8)]
]
bridge = [
    [(0,79,7),(8,78,2),(10,76,2)],
    [(0,76,6),(6,73,3),(10,69,2)],
    [(0,76,7),(8,74,2),(10,73,2)],
    [(0,74,8),(10,78,2)],
    [(0,79,4),(4,78,2),(6,76,4),(10,71,2)],
    [(0,69,4),(4,74,2),(6,78,5)],
    [(0,79,3),(4,77,2),(6,74,4),(10,70,2)],
    [(0,69,8)]
]
coda = call[:3]+[
    [(0,69,6),(8,71,2),(10,73,2)],
    [(0,74,4),(4,69,2),(6,78,5)],
    [(0,76,3),(4,74,2),(6,71,4),(10,68,2)],
    [(0,67,3),(4,71,2),(6,74,5)],
    [(0,76,3),(4,74,2),(6,73,3)]
]


def harbor():
    s = Score(False, bpm=120, beats=96)
    s.name, s.swing = 'harbor', 0
    hit = s.hit
    previous = 65
    for i,(chord,melody) in enumerate(zip(harmonies,call+answer+bridge+coda,strict=True)):
        block,bar = divmod(i,8)
        t = i*12
        bass,fifth,ch = chords[chord]
        # 横摇的竖琴分解和弦，偶尔反方向抚弦。回答段换成短促的拨弦。
        for j,k in enumerate(([0,1,3,2,1,2] if i%2 else [0,1,2,3,2,1])):
            if j==3 and i%4==1 or j>=4 and bar==7:
                continue
            hit(t+2*j,'harp',ch[k]+(12 if j==4 and bar%2 else 0),7.2,
                [.34,.26,.29,.33,.21,.25][j],-.36 if j<3 else .34)
        hit(t,'bass',bass,7,.51)
        hit(t,'cello',bass+12,5,.34)
        if i not in (0,15,31):
            hit(t+6,'cello',fifth+12,4.9,.41)
        if block in (1,3) and i<30:
            for p in (2,4,8,10):
                hit(t+p,'pluck',ch[1 if p%6==2 else 2]+12,2.5,.19 if p%6==2 else .125)
            hit(t,'bdrum_muted_mf_1',0,3.5,.30)
            hit(t+6,'snare1_click',0,1.4,.13,.24)
            for j in range(6):
                hit(t+2*j,['shake3','shake5','shake1'][j%3],0,1.7,.041 if j%3 else .067,.49)
        if i in (8,16,24):
            hit(t,'susp_hit_softmall_f',0,13,.17,.36)
        # 长音在后半段才铺开，桥段由弦乐领唱，圆号从低一组八度托住。
        if i not in (0,1,30,31):
            for j,m in enumerate(ch[:3]):
                hit(t+.1*j,'violin',m+(12 if m<57 else 0),11.8,
                    [.076,.104,.136,.11][block],-.46+.43*j)
        for n,(p,m,d) in enumerate(melody):
            emph = 1 if n==0 or d>=4 else .81
            if block==2:
                hit(t+p,'violin',m,d*.96,emph*.65,-.18)
                hit(t+p,'horn',m-12,d*.93,emph*.41,.19)
            elif block==1:
                hit(t+p,'clar' if d>2 else 'reed',m-12,d*.89,emph*.65)
                hit(t+p,'flute',m,d*.92,emph*.28)
                hit(t+p,'harp',m,6,emph*.37,.31)
            else:
                slide = np.clip((previous-m)*.42,-2.1,1.2)
                whistle(s,t+p,m,d*.94,emph*(.64 if block==0 else .56),slide)
                if block==3:
                    hit(t+p,'violin',m-12,d*.92,emph*.34,-.16)
                if bar<2 or (n==0 and bar%2==0):
                    hit(t+p,'glock',m+12,6.3,.082,.36)
            previous = m
        # 句末留出换气声与回声，最后一小节直接接回开头的 A、D。
        if bar in (1,3,5,7):
            for j,m in enumerate([ch[0]+12,ch[1]+12,ch[2]+12]):
                hit(t+8+j*1.32,'harp',m,5.5,.23,.41)
                if block==2 or bar==7:
                    hit(t+8+j*1.32,'flute',m,1.28,.16,.33)
    s.finish(output_level=.39,rate=32000,bitrate='80k')


if __name__=='__main__':
    harbor()
