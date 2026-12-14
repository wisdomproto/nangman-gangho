"""Three original looping Wuxia cues. Run in a scratch directory with NumPy,
then encode the stereo WAVs as 32 kHz 128 kb/s MP3 with gapless metadata.
Pitch numbers in the score are semitones relative to D4, time is in sixteenths.
"""
import numpy as np
import riding as band
from riding import put, tone, tvec, air, env, rate, pi
from functools import lru_cache


@lru_cache(maxsize=180)
def bow(n, ticks, bend, reed):
    duration=band.T*ticks
    t=tvec(duration+.36)
    # The erhu slides into its pitch, then vibrato develops toward the end.
    breath=air(t,45,117,87)
    drift=bend*np.exp(-t*17)+.076*np.sin(2*pi*5.45*t)*np.minimum(1,t*4)+.007*breath
    phase=np.cumsum(2*pi*tone(n)*2**(drift/12) * (1+.004*np.sin(32*t)*np.minimum(1,t*4)))/rate
    y=0
    for h in range(1,min(int(12800/tone(n)),17)):
        f=h*tone(n)
        a=(.66+1.4*np.exp(-((f-1150)/570)**2)+.42*np.exp(-((f-2930)/360)**2))/h**1.26
        y+=a*np.sin(phase*h+np.sin(h*3.44)*.68)
    y+=air(t,1900,6000,45)*.036
    if reed:
        y=np.tanh(y*1.12+.26*np.sin(phase*2+.4))
    return y*env(t,.046 if not reed else .019,.067,duration-.06)*(.86+.14*np.sin(4.2*t))


def solo(t,n,v,d,pan=0,bend=-.85,reed=False):
    y=bow(n,d,bend,reed)*v
    start=round(t*rate*band.T)%band.N
    frame=y[:,None]*np.sqrt([1-pan,1+pan])
    end=min(len(y),band.N-start)
    band.mix[start:start+end]+=frame[:end]
    if end<len(y):band.mix[:len(y)-end]+=frame[end:]


def sweep(t,notes,v=.13,step=.28,pan=-.42):
    for j,n in enumerate(notes):
        put(t+j*step,'zither',n,v*(.83+.17*j/len(notes)),2,pan+j*.058)


def theme(pattern,scale,t,mode,volume=1):
    s=pattern.replace(' ','')
    assert len(s)==16,s
    for i,c in enumerate(s):
        if not c.isdigit(): continue
        d=1
        while i+d<16 and s[i+d]=='-':d+=1
        pitch=scale[int(c)]
        v=volume*(1 if i%4==0 else .89 if d>1 else .70)
        if mode=='flute':
            put(t+i,'dizi',pitch,.165*v,d,-.08,int(d>=4))
            if i%4==0:put(t+i+.09,'zither',pitch-12,.16*v,d,.33,1)
        elif mode=='bow':
            solo(t+i,pitch,.155*v,d,.04,-2 if d>=4 else -.45)
            if i%2==0:put(t+i,'lute',pitch-12,.19*v,d,-.33)
        elif mode=='pipa':
            put(t+i,'lute',pitch,.31*v,d,.11,int(d>2))
            for j in range(1,d*2-1):
                put(t+i+j*.5,'lute',pitch,.128*v*(1-j*.041),.48,(-1)**j*.20)
        else:
            solo(t+i,pitch-12,.21*v,d,.02,-.6,True)
            put(t+i,'strings',pitch-12,.16*v,d,-.28)
            if d>=3:put(t+i+.1,'strings',pitch,.077*v,d,.33)


def field():
    # Bamboo footpath. Two long breaths across the downbeat, then a pipa reply.
    band.begin(132,32,308);bow.cache_clear()
    scale=[-3,0,2,4,7,9,12,14,16,19]
    a=['..34 6--- --54 3-2-','3--- ---2 10-- ..12','4--- 5-67 6--- 4--3','2--- ---- ..12 3-4-',
       '5--6 7--- --65 4--2','3--- 1-23 4--- -32-','1--0 1--- --23 2--0','1--- ---- ---- ....']
    b=['4--- -35- 4-31 2--3','1--- ---- ..01 2-3-','5--- --67 8--- -76-','5--- 4-3- 2--- ....',
       '..34 6--7 6-43 2---','3-21 0--- --12 34--','6--- 5-43 2--3 1-20','1--- ---- .... 0-12']
    roots=[0,-3,-5,0,2,-3,-5,0]
    for i in range(32):
        group,k=divmod(i,8);t=i*16
        root=roots[k]
        theme([a,b,b,a][group][k],scale,t,['flute','pipa','bow','flute'][group])
        # Open fifths carry across the bar. No alternating bass or afterbeat strum.
        for n,pan in [(root-12,.46),(root-5,-.46)]:
            put(t,'strings',n,.078,15,pan)
        put(t,'zither',root-12,.29,9,-.34)
        if k in (1,3,7):sweep(t+12.4,[-15,-12,-10,-8,-5,-3,0,2,4,7],.135,.29)
        else:
            for j,ch in enumerate([1,4,2,3,2,0,3,1]):
                if (j+i)%5==0:continue
                put(t+j*2.02,'zither',scale[ch]-12,.135,3,-.28 if j%2 else .31)
        if group==3 and k<7:
            for j in (0,3,6,11,14):
                put(t+j,'lute',scale[(i+j)%5],.14,2,.39)
        if i%4==0:put(t,'big',-1,.365)
        for j in ([0,6,11,14] if k%2==0 else [3,9,12]):
            put(t+j,'tom',-5 if j%3==0 else 4,.17 if j in (0,9) else .10,1,.22)
        for j in ([3,10] if k%2==0 else [2,6,13,14.5]):
            put(t+j,'rim',0,.065,1,-.34)
        if k in (3,7):
            for j in range(5):put(t+13+j*.52,'tak',3-j,.065+j*.012,1,-.28)
        if k==0:put(t,'gong',0,.023)
    band.finish('bamboo.wav',1.96)


def pass_run():
    # Pursuit in a minor pentatonic mode. Low galloping pulse, broken plucked runs.
    band.begin(160,24,806);bow.cache_clear()
    scale=[0,3,5,7,10,12,15,17,19,22]
    a=['035- 3-2- 3--5 432-','1--0 2-31 0--- .012','3-4- 5-67 5--4 32-1','2--- 3-21 0--. 1-2-',
       '5-35 7--5 4-32 3-4-','6--- 5-43 5--4 1--0','2-35 4-32 1-2- 31-2','0--- -..3 210- ....']
    for i in range(24):
        group,k=divmod(i,8);t=i*16
        root=[0,-2,-5,0,0,-2,-5,0][k]
        theme(a[k],scale,t,'flute' if group==1 else 'pipa',1.06)
        if group==2:theme(a[k],scale,t,'reed',.65)
        for j in [0,3,6,10,12]:
            put(t+j,'strings',root-12+(7 if j in [6,12] else 0),.167,1.7,-.26)
        for j in range(8):
            pitch=scale[[0,2,3,5,3,4,2,1][(j+group)%8]]
            put(t+j*2+.08,'chop',pitch-12,.19,1.68,.38)
        if k in [0,4]:sweep(t-.9,[-12,-9,-7,-5,-2,0,3,5,7],.16,.204)
        for j in ([0,6,10,13] if k%2==0 else [0,5,8,14]):
            put(t+j,'big',0,.42 if j==0 else .26)
            put(t+j,'bass',root-24,.167,2.45)
        for j in [3,7,11,14]:put(t+j,'tak',4,.186,1,.22)
        for j in ([2,3,6,9,13] if k%4!=3 else [3,6,7,10,11,12,13,14,14.5,15,15.5]):
            put(t+j,'tom',int(6-j%11),.157,1,.38 if j%2 else -.36)
        if not k%4:put(t,'crash',0,.108);put(t,'gong',0,.043)
    band.finish('pass.wav',1.70)


def boss():
    # A low war call and two opposing drums, answered high in the second passage.
    band.begin(120,24,802);bow.cache_clear()
    scale=[-5,-2,0,3,5,7,10,12,15,17]
    a=['2--- ---- 5-65 3-2-','1--- --.0 1--- 3--1','0--- -2-3 5--- --43','2--- ---- .... ..01',
       '2--- 6-57 8--- --75','6--- --53 4--3 1-3-','0--- 1--2 3--2 1-0-','2--- ---- -... ....']
    for i in range(24):
        group,k=divmod(i,8);t=i*16
        root=[0,-2,-5,0,-5,-2,-5,0][k]
        theme(a[k],scale,t,'reed',1.26)
        if group==1:
            for j,n in [(0,12),(7,10),(10,7)]:solo(t+j,n,.124,5,-.35,-1.65)
        if group==2 and k!=7:theme(a[k],scale,t,'flute',.71)
        for n in [root-24,root-17]:
            put(t,'strings',n,.203,15.8,.32 if n==root-24 else -.36)
        for j in (0,3,8,10,14):
            put(t+j,'strings',root-12,.20,1.25,.05)
            put(t+j,'lute',root-12,.20,1.8,-.32)
        if k in (0,4):put(t,'gong',0,.116);put(t,'crash',0,.124)
        if not k%2:sweep(t+5,[12,10,7,5,3,0,-2,-5,-7,-9,-12],.175,.214,.04)
        for j in ([0,3,8,10,14] if k%2==0 else [0,5,6,12]):
            put(t+j,'big',-2,.59);put(t+j+.08,'tom',-4,.29,1,-.39)
            put(t+j,'bass',root-24,.21,3)
        for j in ([2,7,9,12,15] if k%4!=3 else [5,6,7,9,10,11,12,13,13.5,14,14.5,15,15.5]):
            put(t+j,'tom',5-j%8,.22,1,.42)
            if j%3==0:put(t+j,'tak',-2,.185,1,-.27)
    band.finish('summit.wav',1.36)


if __name__=='__main__':
    field()
    pass_run()
    boss()
