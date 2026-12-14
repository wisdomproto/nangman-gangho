"""Original score for Gangho: '산문을 박차고'. 150 bpm, stereo, 48 bars.
Render with numpy to WAV. The last bar carries into the first bar.
"""
import numpy as np, wave, functools
rate=32000
pi=np.pi
def env(t,attack,release,hold):
    return (1-np.exp(-t/attack))*np.exp(-np.maximum(0,t-hold)/release)
def tone(n):
    return 293.66477*2**(n/12)
def tvec(d):
    return np.arange(int(rate*d))/rate
def air(t,lo,hi,seed):
    r=np.random.default_rng(seed).normal(size=len(t))
    f=np.fft.rfftfreq(len(t),1/rate)
    s=np.fft.irfft(np.fft.rfft(r)*np.exp(-((f-(lo+hi)/2)/((hi-lo)*.48))**2),len(t))
    return s/(s.std()+1e-8)
@functools.lru_cache(maxsize=540)
def sound(kind,n=0,length=1,orn=0):
    f=tone(n);hold=length*T
    if kind in ('lute','zither','chop'):
        short=kind=='chop';wide=kind=='zither'
        t=tvec(hold+(.29 if short else 1.32))
        bend=(.017*(1-np.exp(-t*84))/84)+(.00043*np.sin(28*t)*np.minimum(t,.24) if wide else 0)
        if orn:bend-=.114*(1-np.exp(-t*55))/55
        phi=2*pi*f*(t+bend)
        y=0
        for h in range(1,min(20,int(14100/f))):
            mode=h*np.sqrt(1+h*h*(.00012 if wide else .00005))
            a=np.sin(pi*(.187 if not wide else .131)*h)/h**1.17
            y+=a*(np.sin(mode*phi)+.34*np.sin(mode*phi*1.002+.2))*np.exp(-t*(2+.6*h+short*8))
        y+=.20*air(t,800,6900,31)*np.exp(-t*175)
        y+=.09*np.sin(2*pi*t*450)*np.exp(-t*39)
        return y*env(t,.0014,.06 if short else .18,hold)
    if kind=='dizi':
        t=tvec(hold+.21)
        # Short grace notes, air noise and vibrato which develops after the attack.
        drift=.0059*np.sin(2*pi*5.8*t+.31)*np.clip((t-.07)/.18,0,1)
        drift-= (.108 if orn else .026)*np.exp(-t*(62 if orn else 100))
        freq=2*pi*f*(1+drift+.0009*air(t,20,135,923))
        ph=np.cumsum(freq)/rate
        y=np.sin(ph)+.245*np.sin(ph*2+.42)+.153*np.sin(3*ph+1.21)+.065*np.sin(4*ph)+.036*np.sin(5*ph)
        y+=air(t,2100,8000,170)*(.028+.09*np.exp(-t*52))
        return y*(.83+.17*np.exp(-t*10))*env(t,.011,.039,max(.045,hold-.05))
    if kind=='bass':
        t=tvec(hold+.32)
        ph=2*pi*f*(t+.00092*(1-np.exp(-80*t)))
        return np.tanh(1.55*np.sin(ph)+.47*np.sin(2*ph)+.26*np.sin(3*ph)*np.exp(-t*9))*env(t,.006,.052,hold-.022)*np.exp(-t*1.5)
    if kind=='strings':
        t=tvec(hold+.33)
        y=0
        for spread in [.996,1.001,1.005]:
            phase=2*pi*f*spread*(t+.000068*np.sin(29*t))
            for j in range(1,9):
                y+=np.sin(j*phase+j*.3+spread*360)/j**1.25
        return y*.30*env(t,.027,.068,hold-.024)
    t=tvec(1.8);a=2*pi*t
    if kind in ('big','tom','tak'):
        k={'big':71,'tom':119,'tak':197}[kind]*2**(n/12)
        ph=k*(a+.094*(1-np.exp(-68*t)))
        y=(np.sin(ph)*np.exp(-t*8.9)+.56*np.sin(1.535*ph)*np.exp(-t*15)+.28*np.sin(2.309*ph)*np.exp(-t*22))
        y+=air(t,190,1400,107)*.31*np.exp(-t*46)+air(t,2500,6500,20)*.16*np.exp(-t*95)
        if kind=='tak':y+=.48*air(t,1300,7800,44)*np.exp(-t*22)
        return np.tanh(y*1.28)*(1-np.exp(-t*1100))
    if kind=='rim':
        return (np.sin(a*1080)+.5*np.sin(a*1757)+.38*np.sin(a*2438)+air(t,1000,7200,440)*.65)*np.exp(-t*69)
    if kind in ('hat','open','crash'):
        y=air(t,4200,14400,25)+.38*air(t,2000,12200,62)
        return y*np.exp(-t*{'hat':56,'open':14,'crash':3.1}[kind])*.5
    if kind=='gong':
        return sum(np.sin(a*708*q)*np.exp(-t*(1.55+q*.9))/q for q in [1,1.019,1.52,1.94,2.81,3.57,5.18])*env(t,.005,.28,1)
def begin(bpm,bars,seed):
    global rng,T,N,mix
    rng=np.random.default_rng(seed)
    T=15/bpm
    N=round(rate*T*bars*16)
    mix=np.zeros((N,2))
    sound.cache_clear()

def put(tick,kind,n,v,d=1,p=0,orn=0):
    y=sound(kind,n,d,orn)
    i=int((tick*T+rng.uniform(-.003,.003))*rate)%N
    for c,amp in enumerate([np.sqrt(1-p),np.sqrt(1+p)]):
        part=y*(v*amp)
        j=min(len(y),N-i)
        mix[i:i+j,c]+=part[:j]
        if j<len(y):mix[:len(y)-j,c]+=part[j:]

def finish(filename,drive=1.78):
    global mix
    # Circular early reflections plus diffuse short room tail.
    dry=mix.copy()
    for c in range(2):
        other=1-c
        for delay,gain in [(.029+c*.013,.064),(.067-c*.009,.059),(.127,.043),(.301,.066),(.454,.039)]:
            mix[:,c]+=np.roll(dry[:,other],int(delay*rate))*gain
        t=tvec(1.25)
        ir=air(t,500,5400,88+c)*np.exp(-t*5.6)*np.minimum(1,t*38)
        ir[:650]=0
        mix[:,c]+=.088*np.fft.irfft(np.fft.rfft(dry[:,c])*np.fft.rfft(ir/np.linalg.norm(ir),n=N),n=N)
    mix=np.tanh(mix*drive)*.85
    print(mix.shape,'db rms',20*np.log10(np.sqrt(np.mean(mix**2))))
    with wave.open(filename,'wb') as out:
        out.setparams((2,2,rate,0,'NONE','NONE'))
        out.writeframes((mix*32767).astype('<i2').tobytes())

if __name__=='__main__':
    begin(150,48,8815)
    # Two hook phrases, a minor-key chase, a plucked bridge and a final answer.
    # D E F# A B above D4. Each number occupies one sixteenth. '-' ties a note.
    scale=[0,2,4,7,9,12,14,16,19,21]
    hook=[
    '3-5-57-6 5-3-2-3-','4--3 42-1 2-3--2-1','0-2-34-5 4-3-21-0','1--2 3-1- 3--. 23-4',
    '5-5-67-8 7-6-53-5','4--5 4-2- 3-2-1-2-','3-5-45-7 6-5-43-1','0--- .12- 3--. 12-3']
    answer=[
    '5--3 53-2 12-3 2-1-','4-4-45-4 3--2 10-1','2-3-5--6 7-5-3-2-','1--- 3-1- 2-1-0-1-',
    '2-2-37-6 5-3-2-3-','4--5 67-6 5--3 4-2-','1-3-56-7 6-5-3-1-','0--2 3-5- 7--- ....']
    chase=[
    '4--. 24-5 4-2-1-2-','4-2- 45-4 3-2-10-1','2--3 5-3- 7--6 53-2','3-1- 3-5- 61-3 2-1-',
    '4-4-27-5 4-2-1-2-','4-5-6--7 8-7-65-4','3-5-46-7 8-7-65-3','6--- 3-1- .123 45-6']
    bridge=[
    '2--. 02-3 4--- .2-1','0--. 3-5- 3--- .2-1','4-3-2--1 0-1-2-3-','1--- .... 1-2-3-5-',
    '7--. 65-3 5-3-2-0-','4--. 54-2 3-2-1-0-','1-2- 3--4 5-6- 7-8-','6--5 3-1- 3--. ....']
    prog=[[0,-3,5,7,0,-3,5,0],[0,5,0,7,0,5,7,0],[-3,5,0,7,-3,5,0,7],[0,-3,5,7,0,-3,5,0],[5,0,-3,7,0,5,7,7],[0,-3,5,7,0,-3,5,0]]
    for b in range(48):
        group,bar=divmod(b,8);t=b*16
        notes=[hook,answer,chase,hook,bridge,hook][group][bar].replace(' ','')
        if b==47: notes='5---7-5- 3-2- 10-1'.replace(' ','')
        assert len(notes)==16,(b,notes)
        root=prog[group][bar]
        mid=root-12 if root>2 else root
        triad=[mid,mid+(3 if root==-3 else 4),mid+7,mid+12]
        hush=group==4 and bar<4
        for i,ch in enumerate(notes):
            if not ch.isnumeric():continue
            n=scale[int(ch)];d=1
            while i+d<16 and notes[i+d]=='-':d+=1
            v=(1 if i%4==0 else .88 if i%2==0 else .78)*rng.uniform(.93,1.03)
            if group not in [1,4] or bar>=4:
                put(t+i,'dizi',n,.174*v,d,-.09,int(i in (0,8) and bar%2==0))
            if group not in [2,3] or i%4==0:
                put(t+i+.04,'zither',n-12 if group in (0,5) else n,.24*v,d,.30,int(i==0))
            if group in [3,5] and i%2==0:put(t+i,'strings',n-12,.085*v,d,.04)
            if group in [1,4] and d>=3:
                for s in range(1,d*2):put(t+i+s*.5,'lute',n,.112*(1-s*.072),.48,-.25)
        for i in ([0,6,10] if hush else [0,3,6,8,10,14]):
            k={0:0,3:12,6:7,8:0,10:12,14:7}[i]
            put(t+i,'bass',root-24+k,.24 if not k else .158,2.65 if not i else 1.48)
        for j,i in enumerate([0,2,3,5,6,8,10,11,13,14,15]):
            put(t+i,'lute',triad[[0,2,1,2,3,1,2,3,2,1,0][j]]-12,.157 if i%2==0 else .105,1.55,-.54)
        for i in ([2,10] if hush else [2,6,10,14]):
            for j,ch in enumerate(triad[1:]):
                put(t+i+j*.061,'chop',ch,.117,1.14,.53)
        if group in (0,2,3,5):
            for i in [0,3,6,8,12]:
                put(t+i,'strings',mid-12+(7 if i in (3,12) else 0),.126,1.5,-.24)
        if bar==0:
            put(t,'crash',0,.125);put(t,'gong',0,.034)
        for i in ([0,10] if hush else [0,6,8,14] if b%2==0 else [0,3,8,10]):
            put(t+i,'big',-2,.46 if i%8==0 else .29)
        for i in [4,12]:
            put(t+i,'tak',0,.26 if not hush else .13,1,.09)
            put(t+i+.04,'rim',0,.095,1,-.24)
        for i in ([0,6,9,14] if b%2==0 else [0,2,7,10,15]):
            put(t+i,'tom',-4 if i%4==0 else 3,.208 if i%4==0 else .141,1,-.27 if i%2==0 else .29)
        for i in range(0,16,2):
            put(t+i,'open' if i==14 or i==6 and b%2 else 'hat',0,.052 if i%4 else .035,1,.31)
        if bar in (3,7):
            for j,i in enumerate([11,12,13,14,14.5,15,15.5]):
                put(t+i,'tom' if j<5 else 'tak',5-j*2,.105+.029*j,1,.45-j*.136)
    finish('riding.wav')
