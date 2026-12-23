"""《深海投递员》原创配乐。先运行 node tools/orchestra-samples.cjs，再用 Python + NumPy、SciPy、FFmpeg 渲染。
主页主题单独运行 python tools/harbor.py 渲染。只打包编码后的立体声 MP3。VSCO 2 CE 的单音录音（CC0）置于本机测试缓存中。
"""
from functools import lru_cache
from pathlib import Path
from subprocess import run
import warnings
import numpy as np
from scipy import signal, ndimage
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT/'测试'/'vsco'
R = 32000
warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)
pitches = {}
for file in sorted(LIB.glob('*-*.wav')):
    name, note = file.stem.split('-')
    # Harp 的标注比其他乐器低一组八度。
    pitches.setdefault(name, {})[int(note)-(12 if name == 'harp' else 0)] = file

def filter_audio(x, cutoff, mode='lowpass'):
    return signal.sosfilt(signal.butter(2, cutoff, btype=mode, fs=R, output='sos'), x, axis=0).astype('f')

@lru_cache(None)
def sample(path):
    rate, wave = wavfile.read(path)
    a = wave[:rate*4].astype('f')
    if a.ndim == 2:
        a = a.mean(axis=1)
    a /= np.max(np.abs(a))
    start = max(0, np.flatnonzero(np.abs(a)>.034)[0]-round(rate*.004))
    a = a[start:]
    if rate != R:
        a = signal.resample_poly(a, R, rate)
    a = filter_audio(a, 32, 'highpass')
    # 按最强的 75 毫秒而非每个采样的峰值配平，保留自然的起音。
    power = ndimage.uniform_filter1d(a*a, int(R*.075), mode='constant').max()
    return a / (np.sqrt(power)+np.max(np.abs(a))*.025)

@lru_cache(None)
def sound(name, midi):
    if name in pitches:
        notes = pitches[name]
        src = min(notes, key=lambda n: abs(n-midi))
        a = sample(notes[src])
        speed = 2**((midi-src)/12)
        if src != midi:
            a = np.interp(np.arange(0, len(a)-1, speed), np.arange(len(a)), a).astype('f')
    else:
        a = sample(LIB/(name+'.wav'))
    return a

pan = dict(bass=0, cello=-.18, low=.24, pluck=.44, harp=-.52, glock=.42,
           chop=.23, violin=-.31, bow=-.38, horn=.21, brass=.27, flute=.36,
           reed=-.12, clar=-.09, marimba=-.32, bone=-.26, hit=.18, trumpet=-.08)
class Score:
    def __init__(self, boss, *, bpm=None, beats=128):
        self.boss = boss
        self.name = 'battle' if boss else 'tide'
        self.beat = 60/(bpm or (150 if boss else 112.5))
        self.step = self.beat/4
        self.n = round(R*self.beat*beats)
        self.rng = np.random.default_rng(336 if boss else 517)
        self.dry = np.zeros((self.n,2), 'f')
        self.room = np.zeros_like(self.dry)
        self.swing = .025 if boss else .073

    def hit(self, pos, inst, pitch, dur, vol, side=None, offset=0):
        if vol<=0:
            return
        # 八分音符稍靠后，木管略提前换气；尾音越过小节线和循环首拍。
        pickup = .023 if inst in ('clar','horn','trumpet','violin') else .009 if inst in ('brass','reed','low','bow','chop') else 0
        beat = pos/4
        t = (beat + self.swing*(1-abs(beat%1-.5)*2))*self.beat
        t += offset + self.rng.normal(0,.005 if self.boss else .008)-pickup
        start = round(t*R)%self.n
        body = inst in ('clar','horn','trumpet','violin')
        release = .115 if body else .061
        duration = dur*self.step
        a = sound(inst, pitch)
        size = min(len(a), int(R*(duration+release)))
        a = a[:size].copy()
        fall = min(int(R*release), size)
        a[-fall:] *= np.cos(np.linspace(0,np.pi/2,fall))**2
        a[:48] *= np.linspace(0,1,48)
        if body:
            a *= np.interp(np.arange(size)/size,[0,.18,.64,1],[.78,1,.93,.72])
        side = np.clip(pan.get(inst,0) if side is None else side,-.9,.9)
        g = vol*self.rng.uniform(.935,1.065)
        pair = a[:,None]*np.array([[np.sqrt(1-side)*g,np.sqrt(1+side)*g]],'f')
        wet = .13 if inst in ('bass','bdrum_muted_mf_1') else .33 if inst in ('chop','cello','snare1_f_2') else .68 if inst in ('harp','glock','violin') else .48
        end = min(size,self.n-start)
        for target,scale in [(self.dry,1),(self.room,wet)]:
            target[start:start+end] += pair[:end]*scale
            if size>end:
                target[:size-end] += pair[end:]*scale

    def finish(self, *, output_level=None, rate=44100, bitrate='112k'):
        # 近墙早反射与短厅堂尾音。循环卷积让音场跨过循环点，不用把主旋律淡出。
        a,send = self.dry,filter_audio(filter_audio(self.room,145,'highpass'),6800)
        for ch in (0,1):
            for ms,level in [(21,.19),(47,.16),(86,.13),(144,.09),(243,.06)]:
                a[:,ch] += np.roll(send[:,1-ch],round((ms+ch*7)*R/1000))*level
            t = np.arange(R*2)/R
            impulse = self.rng.normal(0,1,len(t))*np.exp(-t*4.2)*np.minimum(1,t*13)
            impulse[:int(.026*R)] = 0
            impulse = filter_audio(impulse,5100)
            impulse /= np.linalg.norm(impulse)
            wet = signal.oaconvolve(send[:,ch],impulse)
            wet[:len(impulse)-1] += wet[len(a):]
            a[:,ch] += wet[:len(a)]*.42
        # 轻压总线，低频保持在中央；给游戏音效预留峰值余量。
        a += filter_audio(a,170)*.12
        energy = (a*a).mean(axis=1)
        env = np.sqrt(np.maximum(ndimage.uniform_filter1d(energy, int(R*.23), mode='wrap'),1e-8))
        gain = np.minimum(1.35, (np.mean(env)*1.08/env)**.52)
        a *= ndimage.uniform_filter1d(gain,int(R*.12),mode='wrap')[:,None]
        a /= np.sqrt(np.mean(a*a))
        a = np.tanh(a*.198)*(output_level or (.55 if self.boss else .47))
        print(self.name, 'seconds', len(a)/R, 'peak/RMS',np.max(abs(a)),np.sqrt(np.mean(a*a)))
        wavfile.write(ROOT/'测试'/(self.name+'-mix.wav'),R,(a*32767).astype('<i2'))
        run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','pipe:0',
             '-ar',str(rate),'-codec:a','libmp3lame','-b:a',bitrate,'-write_xing','1',
             '-map_metadata','-1',str(ROOT/'minigame'/'audio'/(self.name+'.mp3'))],
             input=a.astype('<f4').tobytes(), check=True)

# 低音、五度低音、四声部和弦。D 小调的六度音和半音经过音是港口的色彩。
changes = {
 'd':(38,33,[53,57,62,71]),'dm':(38,33,[53,57,62,65]),'d7':(38,33,[54,60,62,69]),
 'bb':(34,41,[53,57,62,70]),'b':(35,41,[53,57,62,65]),'g':(31,38,[55,58,62,69]),
 'gm':(31,38,[55,58,62,67]),'a':(33,40,[55,58,61,69]),'a7':(33,40,[55,61,64,69]),
 'e':(40,34,[55,58,62,67]),'em':(40,35,[56,59,62,68]),'c':(36,31,[52,58,64,67]),
 'f':(41,36,[53,57,64,69]),'f6':(41,36,[53,57,62,69]),'eb':(39,34,[55,58,62,67]),
 'ab':(32,39,[55,60,63,68]),'gb':(30,37,[54,58,61,66]),'cs':(37,33,[52,57,61,67])
}
# 每个音为十六分音符位置、实际音高、时值。用留白给下一件乐器接话。
a_theme=[
 [(0,69,2),(3,74,2),(6,77,3),(10,76,1),(12,74,3)],
 [(2,72,2),(5,69,2),(8,65,4),(14,64,1)],
 [(0,62,3),(4,67,2),(7,70,2),(10,74,4)],
 [(0,73,2),(3,70,2),(6,69,5),(14,68,1)],
 [(0,69,2),(3,74,2),(6,77,3),(10,81,2),(13,79,2)],
 [(0,77,5),(6,74,2),(9,70,2),(12,69,2)],
 [(0,67,3),(4,70,2),(7,74,2),(10,76,2),(13,74,1)],
 [(0,73,6),(8,69,2),(11,67,2),(14,64,1)]]
b_theme=[
 [(0,65,3),(4,69,3),(8,72,6)],
 [(2,76,2),(5,74,2),(8,70,3),(12,67,2)],
 [(0,69,5),(6,72,2),(10,77,5)],
 [(2,76,2),(6,74,7),(14,69,1)],
 [(0,70,3),(4,74,3),(8,79,3),(12,77,2)],
 [(0,76,4),(6,72,3),(10,70,3),(14,67,2)],
 [(0,69,8),(10,67,2),(13,65,2)],
 [(0,64,4),(6,67,2),(10,73,2),(13,76,2)]]

def explore():
    # 《潮汐邮班》 半拍拨弦、单簧管与马林巴对话，转大调后由弦乐接唱。
    score=Score(False)
    hit=score.hit
    form=('d f6 g a d bb e a7  dm f6 g a7 dm bb e a '
          'f c f bb g c f6 a7  d f6 g a dm bb e a7').split()
    for i,k in enumerate(form):
        group,j=divmod(i,8)
        t=16*i
        root,fifth,ch=changes[k]
        next_root=changes[form[(i+1)%len(form)]][0]
        # 木贝斯迈步，弱拍回弹，不重复同一段四小节鼓。
        for p,n,d,v in [(0,root,5,.84),(6,root+12,1.8,.43),(8,fifth,4.7,.69),(14,next_root+(1 if j%2 else -1),1.8,.48)]:
            if p==6 and j in (0,2,5):continue
            if p==14 and not (group==2 or j%2):continue
            hit(t+p,'bass',n,d,v)
            if p==0:hit(t+p,'cello',n+12,3.3,.34)
        for p,v in [(2,.26),(7,.17),(10,.28),(13,.18)]:
            if p==7 and j%2==0 or p==13 and j!=6: continue
            for h,m in enumerate(ch[:3]):
                hit(t+p,'pluck' if h else 'cello',m+(12 if h==1 or h==2 and j%2==0 else 0),2.3,v,offset=.012*h)
        for z in range(8):
            if group==0 and z in (0,3,6):continue
            hit(t+z*2,['shake1','shake3','shake5'][(z+i)%3],0,1.25,.071 if z%2 else .036,.38)
        for p in ([0,7,10] if j in (1,3,7) else [0,8]):
            hit(t+p,'bdrum_muted_mf_1',0,2.8,.42 if p==0 else .3)
        for p in [4,12]:
            hit(t+p,'snare1_click',0,1,.14,-.28)
            if group:hit(t+p,'snare1_mp_1',0,1.1,.083,.07)
        if j%2 or group==1:
            for p,hi in ([(6,0),(11,1),(14,0)] if j!=7 else [(5,1),(7,0),(10,1),(11,1),(14,0)]):
                hit(t+p,'HighBongo1' if hi else 'LowBongo2',0,1.6,.21 if hi else .25,-.42)
        melody=(b_theme if group==2 else a_theme)[j]
        if group==1 and j==3:melody=[(0,73,3),(4,76,3),(8,79,2),(11,76,2),(14,73,1)]
        if group==3 and j==6:melody=[(0,67,2),(3,70,2),(6,74,4),(12,70,2)]
        if group==3 and j==7:melody=[(0,69,4),(6,67,2),(9,64,2),(12,61,1),(14,62,1),(15,64,1)]
        for n,(p,m,d) in enumerate(melody):
            v=.78 if n==0 or d>=4 else .64
            # 相同主题依次换领奏，最后一次木管与琴槌合奏。
            if group in (0,3):
                hit(t+p,'clar' if d>=3 else 'reed',m,d*.79,v*.84)
                hit(t+p,'marimba',m,3.6,v*(.65 if group==0 else .42))
                if group==3 and (p==0 or d>=4): hit(t+p,'flute',m+12,d,.21)
            elif group==1:
                hit(t+p,'low',m-12,2.5,v*.67)
                hit(t+p,'marimba',m,4,v*.9)
                if j>=4:hit(t+p,'pluck',m,2.6,.31)
            else:
                hit(t+p,'violin' if d>=4 else 'bow',m,d*.92,v*.62)
                hit(t+p,'clar' if d>=4 else 'reed',m-12,d*.9,.33)
                hit(t+p,'harp',m,6,.26)
            if (n==0 and j in (0,4)) or (j in (2,5) and d>=4):
                hit(t+p,'glock',m+12,6,.115)
        if group==2 or j in (2,5):
            for h,m in enumerate(ch[1:]):
                hit(t+h*.15,'harp',m,10,.22)
                if group==2:hit(t+.15*h,'violin',m,14,.088,.24*h-.4)
        if j in (1,3,7):
            for h,m in enumerate([ch[0],ch[2],ch[1]+12]):
                hit(t+10+h*2,'harp',m,7,.28,.52)
                if group==1:hit(t+10+h*2,'flute',m+12,1.6,.19)
                if group==0:hit(t+10+h*2,'low',m,1.7,.25)
        if group==3 and j<7:
            for p,m in [(0,ch[1]),(6,ch[2]),(10,ch[0])]:
                hit(t+p,'bow',m,2,.18)
    score.finish()

# 战斗把开场动机压为 3+3+2 的节拍，低音弦乐和长号交替追赶，中央留出八小节半拍段落。
fight_theme=[
 [(0,69,2),(3,74,2),(6,77,2),(8,76,2),(10,74,2),(12,69,3)],
 [(0,72,5),(6,69,2),(8,65,5),(14,69,1)],
 [(0,70,2),(3,74,2),(6,79,3),(10,77,2),(13,74,2)],
 [(0,73,5),(6,70,2),(8,69,4),(12,67,2),(14,64,2)],
 [(0,69,2),(3,74,2),(6,77,2),(8,81,5),(14,79,2)],
 [(0,77,4),(6,74,2),(8,70,3),(12,69,3)],
 [(0,67,2),(3,70,2),(6,74,2),(8,76,5),(14,74,1)],
 [(0,73,5),(6,69,2),(8,76,3),(12,73,2),(14,69,2)]]
bridge=[
 [(0,70,6),(8,74,2),(11,77,4)],[(0,79,6),(8,75,2),(10,74,2),(12,70,4)],
 [(0,68,6),(8,72,2),(11,75,4)],[(0,77,7),(8,74,4),(12,69,4)],
 [(0,70,4),(6,74,2),(8,79,6)],[(0,76,6),(8,72,3),(12,67,3)],
 [(0,65,6),(8,69,3),(12,74,4)],[(0,73,4),(6,70,2),(8,69,2),(10,70,2),(12,73,3)]]

def battle():
    # 《闸门拉响》：短弓、定音鼓、木管轮奏、铜管齐奏。
    score=Score(True)
    hit=score.hit
    form=('dm f6 gm a dm bb e a7  dm f6 g a dm bb e a '
          'bb eb ab dm g c f6 a  dm f6 gm a dm bb e a7').split()
    for i,k in enumerate(form):
        group,j=divmod(i,8)
        t=i*16
        root,fifth,ch=changes[k]
        fill=j in [3,7]
        for p in ([0,6,8,14] if group==2 else [0,3,6,8,11,14]):
            m=fifth if p==8 else root if p in (0,6,14) else root+12
            hit(t+p,'bass',m,2.9,.77 if p%8==0 else .44)
            hit(t+p,'chop',m+12,2,.53 if p%8==0 else .32)
            if p in (0,8) or group==3 and p==6:
                hit(t+p,'bone',m+12,2.9,.31 if p==0 else .23)
        if group!=2:
            for p in range(0,16,2):
                if fill and p>=12:break
                m=ch[[1,2,0,1,2,1,0,2][p//2]]
                hit(t+p,'bow',m+12 if m<57 else m,1.8,.30 if p%4==0 else .24)
                if group in (1,3):hit(t+p,'marimba',m+12,2,.19,.47)
        for p in ([0,6,10] if group==2 else [0,3,6,8,11]):
            hit(t+p,'bdrum_muted_mf_1',0,2.4,.6 if p%8==0 else .39)
        for p in ([4,10,12,13,14,15] if fill else [8] if group==2 else [4,12]):
            hit(t+p,'snare1_f_2' if p%4==0 else 'snare1_mp_2',0,2,.37 if p%4==0 else .225)
        for p in range(0,16,2):
            hit(t+p,['shake1','shake3','shake5'][(i+p)%3],0,1,.104 if p%4 else .05,.5)
        if j==0 or j==4:
            hit(t,'susp_hit_softmall_f',0,14,.29 if j==0 else .18,.32)
            hit(t,'bdrum_f_1',0,7,.46)
        if fill:
            for p in [7,10,14]:
                hit(t+p,'Timpani2_Hit_v3_rr1_Sum' if p<14 else 'Timpani4_Hit_v3_rr1_Sum',0,3.7,.26)
        phrase=(bridge if group==2 else fight_theme)[j]
        if group==3 and j==7:phrase=[(0,73,4),(6,70,2),(8,69,3),(12,64,2),(14,67,2)]
        for n,(p,m,d) in enumerate(phrase):
            v=.69 if n==0 or d>3 else .56
            if group==1:
                hit(t+p,'clar' if d>3 else 'reed',m,d*.84,v)
                hit(t+p,'marimba',m,3,.44)
                hit(t+p,'low',m-12,2,.31)
            elif group==2:
                hit(t+p,'violin' if d>=4 else 'bow',m,d*.95,v*.94)
                hit(t+p,'horn',m-12,d*.9,v*.64)
            else:
                hit(t+p,'trumpet' if d>=4 else 'hit',m,d*.92,v*.8)
                hit(t+p,'horn' if d>=4 else 'brass',m-12,d*.92,v*.8)
                if group==3:hit(t+p,'violin' if d>=4 else 'bow',m,d*.85,.35)
        if group in (1,2):
            for p in [2,6,11]:
                for m in ch[:3]:
                    hit(t+p,'brass' if group==1 else 'bow',m,2,.17)
        if group!=1 and j in (1,3,5,7):
            for idx,note in enumerate([ch[2],ch[1],ch[0]]):
                hit(t+10+2*idx,'flute',note+12,1.6,.22)
                hit(t+10+2*idx,'pluck',note+12,2,.27)
    score.finish()

if __name__=='__main__':
    explore()
    battle()
