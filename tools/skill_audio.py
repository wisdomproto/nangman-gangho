"""Original Gangho sound design. Run with Python, numpy and ffmpeg.
One 1.5 s slot per art in codex order, split into release and contact.
Generate deterministic, mono, gapless samples for low memory mobile playback.
"""
from pathlib import Path
import numpy as np
import subprocess
import tempfile
import wave

SR = 32000
DT = 1 / SR
TAU = np.pi * 2
rng = np.random.default_rng(860367)
# Movement, impact material, playback pitch and weight of each technique.
score = [
    ('blade','steel',.96,1), ('rain','steel',1.05,1.32), ('beam','light',1.18,1.26),
    ('sun','fire',.95,1.55), ('dragon','blast',.88,1.8), ('water','wave',1.04,1),
    ('wind','wood',1.01,1), ('rush','wave',1.22,1), ('ward','gong',.76,1), ('heal','bell',1,1),
    ('flash','steel',1.16,.86), ('crystal','ice',1.10,1), ('blade','steel',1.31,.75),
    ('wind','wood',1.28,.72), ('punch','wood',1.21,.73), ('petal','bell',1.23,.86),
    ('rush','wood',1.11,.82), ('punch','stone',.93,1.12),
    ('blade','steel',1.13,.97), ('wind','wave',.99,.87), ('claw','steel',1.34,.76),
    ('petal','bell',1.39,.79), ('flash','wave',1.38,.88), ('rush','stone',.82,1.04),
    ('cross','steel',1.08,1.05), ('water','wave',.92,.95), ('beam','light',1.42,.8),
    ('crystal','ice',.84,1.07), ('wind','wave',1.13,1), ('ward','gong',.98,1.14),
    ('rain','steel',1.34,1), ('void','dark',.99,1.20), ('thunder','spark',1.14,1.03),
    ('rain','light',1.45,1.07), ('rush','wood',1.24,1), ('punch','stone',.77,1.28),
    ('stars','bell',1.06,1.06), ('sun','fire',1.2,1.18), ('tiger','stone',1.07,1.36),
    ('petal','dark',1.09,.97), ('cyclone','wave',.96,1.21), ('ward','blast',.66,1.67),
    ('thunder','spark',.93,1.34), ('crystal','ice',.69,1.32), ('fall','blast',.76,1.72),
    ('sun','fire',.81,1.4), ('flash','steel',.91,1), ('ward','gong',.6,1.42),
    ('stars','steel',.87,1.38), ('phoenix','fire',1.04,1.6), ('punch','blast',.7,1.83),
    ('twins','blast',.81,1.98),
    # Shared wind-up, basic attack, escape, boss warnings, UI and player injury.
    ('charge','light',1.04,1), ('blade','wood',1.49,.68), ('rush','wood',1.43,.81),
    ('thunder','blast',.85,1.37), ('heal','bell',1.28,1), ('punch','stone',1.13,.9),
    ('ringing','bell',1,1), ('inward','dark',.84,1),
    ('kindling','fire',.97,1), ('resonance','gong',1.02,1),
    # New techniques follow the reserved slots 52–61.
    ('flash','spark',1.27,.94), ('thunder','spark',.73,1.54)
]
assert len(score)==64

def phase(t,f0,f1,decay):
    return TAU*(f1*t+(f0-f1)*decay*(1-np.exp(-t/decay)))

def filtered(n,f,spread):
    # A Gaussian in log frequency keeps air, metallic and body layers distinct.
    spec=np.fft.rfft(rng.normal(0,1,n))
    hz=np.maximum(1,np.fft.rfftfreq(n,DT))
    spec*=np.exp(-.5*(np.log2(hz/f)/spread)**2)
    x=np.fft.irfft(spec,n)
    return x/(np.std(x)+1e-8)

def dragon_voice(t):
    # Two vibrating pitches and moving vocal resonances for the jaw opening,
    # with a rough undertone as the dragon passes the target. Local noise
    # never changes the random stream used to generate the other 63 slots.
    noise=np.random.default_rng(481)
    def drift(hz):
        knots=np.arange(0,t[-1]+2/hz,1/hz)
        return np.interp(t,knots,noise.normal(0,1,len(knots)))
    jaw=np.interp(t,[0,.058,.19,.31,.64,.89],[0,.51,1,.95,.1,0])
    pitch=53+53*jaw+7*np.sin(TAU*11*t)+6*drift(64)
    low=TAU*DT*np.cumsum(pitch)
    air=drift(1970)
    mix=.4*np.sin(.5*low)+.29*np.sin(low)
    for ratio,weight in [(1,.86),(1.473,.43)]:
        cycle=ratio*low+.072*air+.32*np.sin(TAU*32*t)
        # The partials sweep through the throat instead of sliding together.
        for n in range(1,23):
            hz=n*ratio*pitch
            level=.45*np.exp(-.5*((hz-(302+193*jaw))/147)**2)
            level+=.25*np.exp(-.5*((hz-(700+351*jaw))/185)**2)
            level+=.098*np.exp(-.5*((hz-1640)/320)**2)
            mix+=weight*level*np.sin(n*cycle+.4*np.sin(.5*low))
    env=(1-np.exp(-t*54))*(.59+.41*jaw)*np.exp(-np.maximum(0,t-.32)*4)
    return env*(.77+.16*np.sin(124*t)+.08*drift(19))*np.tanh(1.45*mix)

def make(index,contact):
    gesture,material,p,weight=score[index]
    out=np.zeros(round(SR*(.54 if contact else .90)))
    def layer(start,life,level,fn):
        a=round(start*SR)
        x=np.arange(min(len(out)-a,round(life*SR)))*DT
        if len(x)<2:return
        # Smooth boundaries for a click-free start, including very short grains.
        env=np.minimum(1,x/.0011)*np.minimum(1,(x[-1]-x)/.009)
        out[a:a+len(x)]+=level*env*fn(x)
    def air(at,d,g,hi,lo,spread=.59,apex=.32):
        def mix(t):
            u=t/d
            env=(np.minimum(1,u/apex)**1.4)*np.exp(-np.maximum(u-apex,0)*5)
            # Crossfade overlapping noise bands as the cutting edge passes by.
            return env*sum(filtered(len(t),hi**(1-k)*lo**k*p,spread)*
                       np.exp(-.5*((u-k)/.21)**2) for k in np.linspace(0,1,5))
        layer(at,d,g,mix)
    def tone(at,f,tail,g,decay=.12,slide=.0):
        layer(at,decay*5,g,lambda t:np.exp(-t/decay)*np.sin(phase(t,f*p,tail*p,slide or .044)))
    def bell(at,f,g,life=.18):
        for r,v,h in [(1,.64,1),(2.014,.27,.84),(2.73,.23,.53),(4.11,.12,.34)]:
            tone(at,f*r*1.014,f*r,g*v,life*h,.008)
    def crack(at,g,d=.085):
        air(at,d,g,4200,1030,.93,.024)
        tone(at,710,157,g*.72,.025,.008)
    def thump(at,g,deep=1):
        tone(at,242/deep,54/deep,g,.086*deep,.027)
        tone(at,631,119/deep,g*.50,.071*deep,.012)
        air(at,.26*deep,g*.56,629,82,.82,.048)
    def sparkle(at,g,start,pitch,n):
        for j in range(n):
            f=start*2**([0,7,12,16,19,24][j%6]/12)
            bell(at+j*pitch,f,g/(1+.29*j),.105)
    def rake(at,d,g):
        for j in range(round(d*87)):
            u=rng.random()
            air(at+u*d,.013+u*.03,g*(1-u)**.65,3500,2600,.83,.05)
    def roar(at,d,g):
        def head(t):
            a=phase(t,181,52,.28)+1.3*np.sin(115*t)+4*np.sin(23*t)
            return np.exp(-2.6*t/d)*(1-np.exp(-49*t))*sum(np.sin(i*a)/i**.58 for i in range(1,10))
        layer(at,d,g,head)
        air(at,d,g*1.23,924,154,.95,.17)
    def blade(at,d,g):
        air(at,d,g,3500,313,.55,.21)
        air(at,.8*d,.74*g,950,122,.68,.22)
        tone(at+.02,2109,733,.29*g,.039,.047)
    if contact:
        crack(.001,.42 if material in ('steel','stone','wood','blast') else .235)
        if material=='steel':
            thump(.004,.48)
            bell(.006,1540,.4,.076);bell(.021,2300,.19,.069);air(.01,.115,.19,4500,1290)
        elif material=='wood':
            thump(.002,.77);tone(.002,441,300,.55,.044,.025)
            air(.003,.12,.35,842,343,.32,.09)
        elif material in ('light','ice','bell'):
            thump(.002,.35)
            if material=='ice':
                for j in range(9):
                    bell(.002+j*.011,940+rng.random()*2140,.26/(1+.16*j),.064)
                rake(.003,.16,.17)
            elif material=='light':
                tone(.005,2400,620,.42,.05,.032);air(.01,.18,.26,2706,930)
            else:sparkle(.004,.49,879,.035,3)
        elif material in ('wave','gong','dark'):
            thump(.002,.81,1.26)
            air(.012,.35,.23,1000,190,.38,.14)
            if material=='gong':bell(.01,455,.83,.31);bell(.012,622,.37,.18)
            if material=='dark':roar(.01,.26,.21);tone(.002,110,40,.42,.11)
        elif material=='spark':
            thump(.01,.59);rake(.001,.10,.31)
            for j in range(4):
                air(.002+j*.018,.039,.39,5240,820,.88,.13)
                tone(.01+j*.015,1204+200*j,200,.18,.014,.013)
        else:
            thump(.002,.94,1.25)
            air(.01,.5,.51,790,99,1.01,.085);rake(.02,.33,.26)
            if material in ('stone','blast'):
                for j in range(5):
                    thump(.023+j*.056,.35/(1+j*.48),.53+j*.12)
            if material=='blast':roar(.004,.48,.34)
    elif gesture in ('blade','flash','claw','cross','rain'):
        n={'claw':3,'cross':2,'rain':4}.get(gesture,1)
        for j in range(n):
            blade(.002+j*(.057 if gesture=='rain' else .086),.20+j*.02,.51/(1+.29*j))
        if gesture=='flash':tone(.002,2420,253,.34,.091,.052)
        if gesture in ('cross','rain','blade'):bell(.036,1174,.28,.113)
    elif gesture in ('wind','rush','punch','cyclone','water'):
        d={'rush':.24,'wind':.35,'punch':.17,'cyclone':.78,'water':.57}[gesture]
        air(.001,d,.49,1519,117,.79,.23);air(.011,d,.33,3393,450,.46,.26)
        if gesture=='punch':tone(.014,324,89,.36,.072)
        if gesture=='cyclone':
            for j in range(4):air(.042+j*.15,.27,.38,2435,431,.29,.4)
        if gesture=='water':
            for j in range(10):
                f=rng.uniform(450,1160)
                tone(.03+j*.023,.53*f,f,.15,.038,.016)
    elif gesture in ('heal','petal','stars','ward','crystal'):
        air(.001,.48,.28,555,2474,.7,.23)
        sparkle(.01,.54,{'heal':587,'petal':784,'stars':880,'ward':293,'crystal':988}[gesture],.055,5)
        if gesture=='stars':blade(.01,.42,.36);blade(.26,.37,.24)
        if gesture=='crystal':rake(.002,.23,.3);blade(.003,.25,.31)
        if gesture=='ward':bell(.004,391,.56,.31);thump(.011,.38)
        if gesture=='petal':blade(.002,.16,.3)
    elif gesture in ('sun','thunder','fall'):
        if gesture=='fall':
            air(.001,.47,.6,2920,105,.53,.68)
            tone(.01,1310,139,.24,.25,.18);rake(.124,.25,.16)
        elif gesture=='thunder':
            for j in range(3):crack(.008+j*.037,.43)
            rake(.004,.32,.32);air(.027,.53,.48,1910,104,.96,.13)
        else:
            air(.001,.68,.48,1250,160,.94,.22);rake(.045,.48,.24)
            roar(.002,.52,.17);tone(.03,450,76,.29,.17)
    elif gesture=='ringing':
        air(.008,.295,.38,550,3240,.32,.68)
        for j,note in enumerate([734,1100,1470]):
            bell(.01+j*.058,note,.31,.086)
    elif gesture=='inward':
        air(.002,.35,.52,1845,175,.63,.66)
        layer(.003,.34,.29,lambda t:np.sin(phase(t,40,190,.23)+.77*np.sin(91*t))*t*3)
        tone(.085,438,75,.31,.17,.16)
    elif gesture=='kindling':
        rake(.005,.285,.34)
        air(.001,.34,.37,318,1180,.83,.69)
        air(.027,.28,.18,1404,4312,.37,.8)
    elif gesture=='resonance':
        bell(.002,294,.38,.148);bell(.067,440,.27,.122)
        air(.004,.387,.33,664,153,.82,.46)
        layer(.001,.337,.16,lambda t:np.sin(phase(t,123,438,.29)+np.sin(67*t))*t*3)
    elif gesture in ('charge','beam'):
        if gesture=='charge':
            # A rising intake, scaled to the actual preparation time by the client.
            air(.001,.42,.39,227,2830,.55,.68)
            for f in [292,435,589]:
                layer(.002,.34,.12,lambda t:np.sin(TAU*f*(.57*t+1.13*t*t))*np.minimum(1,t*9))
        else:
            air(.001,.31,.45,2900,275,.36,.16)
            tone(.006,1943,371,.27,.13,.065)
            bell(.029,1478,.19,.125)
    else:
        if gesture=='void':
            air(.002,.79,.54,226,1195,.78,.34);roar(.067,.74,.28)
            tone(.013,235,48,.44,.33,.2);bell(.021,139,.29,.37)
        elif gesture=='phoenix':
            air(.002,.71,.5,2270,146,.59,.31)
            sparkle(.006,.43,587,.048,6);tone(.032,450,2250,.22,.26,.27)
        else:
            roar(.002,.78,.43);thump(.007,.45)
            if gesture!='tiger':air(.012,.71,.36,2040,213,.59,.34)
            if gesture=='twins':sparkle(.05,.47,784,.045,4);roar(.154,.57,.26)
    if gesture=='dragon' and not contact:
        out*=.5
        layer(.009,.88,1.08,dragon_voice)
    # Short early reflections add depth without a persistent wash under later casts.
    dry=out.copy()
    for delay,g in [(.042,.145),(.071,.091),(.106,.063),(.167,.041)]:
        n=round(SR*delay)
        out[n:]+=g*dry[:-n]
    out*=np.minimum(1,np.arange(len(out))[::-1]/(.051*SR))
    out=np.tanh(out*1.12)
    power=np.sqrt(np.mean(out[:int(.24*SR)]**2))
    return out*min(.90/np.max(np.abs(out)),.225*weight**.48/power)

def render(path):
    data=np.zeros((len(score),int(SR*1.5)))
    for i in range(len(score)):
        for hit,at in [(False,.014),(True,.94)]:
            a=make(i,hit)
            data[i,round(at*SR):round(at*SR)+len(a)]=a
    with tempfile.TemporaryDirectory() as temp:
        raw=Path(temp)/'skills.wav'
        with wave.open(str(raw),'wb') as wav:
            wav.setparams((1,2,SR,0,'NONE',''))
            wav.writeframes((data*32766).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(raw),'-c:a','libmp3lame','-b:a','128k',str(path)],check=True)

if __name__=='__main__':
    render(Path(__file__).resolve().parents[1]/'skills.mp3')
