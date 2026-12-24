# 白塔配樂：自己寫的旋律，全部用程式合成，首尾相接可循環
import numpy as np,subprocess
sr=44100;L=int(sr*84);t=np.arange(L)/sr;r=np.random.default_rng(404);mix=np.zeros((2,L))
def put(ch,at,s,pan=0.):
    i=(int(at*sr)+np.arange(len(s)))%L
    np.add.at(ch[0],i,s*np.sqrt((1-pan)/2));np.add.at(ch[1],i,s*np.sqrt((1+pan)/2))
f=lambda n:440*2**((n-69)/12)
per=lambda hz:round(hz*L/sr)*sr/L # 讓週期整除，循環處不會斷
# 低鳴與風
d=sum(a*np.sin(2*np.pi*per(h)*t+p)*(1+.35*np.sin(2*np.pi*per(l)*t+p)) for h,a,l,p in((55,.30,.05,0),(55.7,.24,.036,1),(82.4,.13,.071,2),(116.5,.07,.024,3),(27.5,.25,.048,1.5)))
mix+=d*.32
N=np.fft.rfft(r.normal(size=L));q=np.fft.rfftfreq(L,1/sr)
for ch,sh in((0,0),(1,.9)):
    w=np.fft.irfft(N*np.exp(1j*((sh*np.arange(len(N)))%6.283))*np.exp(-((q-420)/260)**2),L);w/=np.abs(w).max();mix[ch]+=w*.10*(.45+.55*np.sin(2*np.pi*per(.06)*t+sh)**2)
wet=np.zeros((2,L))
# 音樂盒：走音、偶爾漏拍
def bell(n,v,dur=3.2):
    x=np.arange(int(sr*dur))/sr;h=f(n)*(1+r.normal(0,.0035));w=1+.0025*np.sin(2*np.pi*.7*x+r.random()*6)
    return v*sum(a*np.sin(2*np.pi*h*m*np.cumsum(w)/sr)*np.exp(-x*k) for m,a,k in((1,1,1.6),(2.76,.35,3.6),(5.4,.16,7),(.5,.12,1.2)))*np.minimum(1,x*900)
A=[76,None,72,77,None,71,None,69,75,None,72,None,68,None,None,None]
B=[81,None,80,76,None,77,None,71,70,None,69,None,None,64,None,None]
for bar,(m,v) in enumerate(((A,.8),(None,0),(B,.7),(A,.8),(None,0),(B,.85),(A,.6))):
    if m is None:continue
    at=bar*12.
    for i,n in enumerate(m):
        if n is None or r.random()<.06:continue
        s=bell(n+(12 if bar==5 and i%5==0 else 0),v*.17);put(wet,at+i*.72*(1+.02*i/16)+r.normal(0,.02),s,r.uniform(-.5,.5))
# 不協和的弦樂慢慢湧上來
for at,ns in((9,(57,58,64)),(24,(56,57,63)),(45,(53,54,60)),(57,(57,58,65)),(75,(56,59,62))):
    x=np.arange(int(sr*10))/sr;e=np.sin(np.pi*x/10)**2
    for n in ns:
        s=sum(np.sin(2*np.pi*f(n)*k*x*(1+c)+c*900+.004*np.sin(2*np.pi*5.2*x)*40)/k**1.6 for k in range(1,6) for c in(-.0021,.0019));put(wet,at,s*e*.018,r.uniform(-.8,.8))
# 心跳：中段漸近
for i in range(26):
    at=36+i*1.15;v=.42*np.sin(np.pi*(i+1)/27)
    for o,g in((0,1),(.27,.65)):
        x=np.arange(int(sr*.32))/sr;put(mix,at+o,v*g*np.sin(2*np.pi*(46*x+5*(1-np.exp(-x*30))))*np.exp(-x*13))
# 木門吱嘎與遠處的敲擊
for at in(16.5,51.,71.5):
    x=np.arange(int(sr*1.8))/sr;h=230+90*np.sin(2.2*x)+40*r.random();put(wet,at,.035*np.sign(np.sin(2*np.pi*np.cumsum(h)/sr))*np.sin(np.pi*x/1.8)*(r.random(len(x))>.35),r.uniform(-.9,.9))
for at in(33.,33.6,66.4):
    x=np.arange(int(sr*.5))/sr;put(wet,at,.22*np.sin(2*np.pi*92*x)*np.exp(-x*22)+.05*r.normal(size=len(x))*np.exp(-x*60),.7)
# 環狀迴響
n=int(sr*4.2);x=np.arange(n)/sr
for ch in(0,1):
    ir=np.zeros(L);ir[:n]=r.normal(size=n)*np.exp(-x*1.7);ir[:n]=np.convolve(ir[:n],np.ones(6)/6,'same');ir/=np.sqrt((ir**2).sum());mix[ch]+=wet[ch]*.75+np.fft.irfft(np.fft.rfft(wet[ch])*np.fft.rfft(ir),L)*.55
mix=np.tanh(mix/np.abs(mix).max()*1.6);mix*=.36/np.abs(mix).max()
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(sr),'-ac','2','-i','-','-b:a','80k','/home/claude/game/art/horror.mp3'],input=(mix.T*32767).astype('<i2').tobytes(),check=True)
rm=lambda a:round(float(20*np.log10(np.sqrt((a**2).mean()))),1);print('RMS dB per 12s',[rm(mix[:,i*12*sr:(i+1)*12*sr]) for i in range(7)],'seam',abs(mix[:,0]-mix[:,-1]).max().round(4))
