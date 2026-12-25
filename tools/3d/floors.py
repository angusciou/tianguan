# 室內地板：每張涵蓋 14×14 格，遊戲裡依房間大小裁切
import numpy as np,cv2
from PIL import Image
N=14;W2,H2=N*96,N*48;Y,X=np.mgrid[0:H2,0:W2].astype(np.float32);u=(X-N*48+.5)/48;v=(Y+.5)/24-1;tx=(u+v)/2+.5;ty=(v-u)/2+.5   # tx、ty 從 0 到 14
r=np.random.default_rng(11);nz=lambda s,a:cv2.resize(r.random((H2//s+2,W2//s+2)).astype(np.float32),(W2,H2),interpolation=cv2.INTER_CUBIC)*a
hs=lambda a,b=0:np.modf(np.abs(np.sin(a*127.1+b*311.7)*43758.5))[0]
def out(n,c):
    m=(tx>=-.02)&(tx<=N+.02)&(ty>=-.02)&(ty<=N+.02);o=np.zeros((H2,W2,4),np.uint8);o[...,:3]=np.clip(c,0,255);o[...,3]=m*255;Image.fromarray(o).save(f'/home/claude/game/art/fl_{n}.webp',quality=72,method=6,alpha_quality=60)
C=lambda *a:np.array(a,np.float32)
g=nz(3,.12)+nz(14,.16)+nz(70,.2)
def planks(a,b,k=3,gap=.045):
    s=np.floor(tx*k);off=hs(s)*3;q=np.floor((ty+off)/2.6);h=hs(s,q)[...,None];c=a*h+b*(1-h);fx=(tx*k)%1;fy=((ty+off)/2.6)%1;gr=np.sin((tx*k*9)+np.sin(ty*2+s)*1.5+nz(9,3))*.05
    c=c*(.74+g+gr)[...,None];e=(fx<gap*1.6)|(fy<.012);c[e]*=.45;l=(fx>gap*1.6)&(fx<gap*2.6);c[l]*=1.12;n=((fx-.5)**2*.12+(np.minimum(fy,1-fy)-.03)**2*7)<.0006;c[n]*=.4;return c
def tiles(a,b,k=1,gap=.03,chk=True,bev=1):
    i=np.floor(tx*k);j=np.floor(ty*k);h=hs(i,j)[...,None];m=((i+j)%2)[...,None] if chk else h;c=(a*m+b*(1-m))*(.86+h*.2)*(.72+g)[...,None];fx=(tx*k)%1;fy=(ty*k)%1;e=(fx<gap)|(fy<gap);c[e]*=.42;l=((fx>gap)&(fx<gap*2.4))|((fy>gap)&(fy<gap*2.4));c[l&~e]*=1+.14*bev;d=((fx>1-gap*1.4)|(fy>1-gap*1.4))&~e;c[d]*=1-.18*bev;return c
out('wood',planks(C(150,98,58),C(118,72,42)))
out('dark',planks(C(88,58,46),C(64,42,36),4))
# 不規則石板
i=np.floor(ty*1.6);ox=hs(i)*1.0;j=np.floor(tx*1.1+ox);h=hs(i,j)[...,None];c=(C(128,122,118)*h+C(98,94,94)*(1-h))*(.72+g*1.15)[...,None];fx=(tx*1.1+ox)%1;fy=(ty*1.6)%1;e=(fx<.035)|(fy<.05);c[e]*=.42;c[((fx<.07)|(fy<.1))&~e]*=1.13;out('stone',c)
c=tiles(C(214,206,190),C(168,160,156),1,.022);vn=np.abs(np.sin(tx*2.1+nz(40,7)+nz(12,2)));c[vn<.035]*=.86;out('marble',c)
# 藍色星紋地磚
c=tiles(C(58,66,112),C(42,48,88),1,.025);cx,cy=N/2,N/2;d=np.hypot(tx%2-1,ty%2-1);c[(d>.30)&(d<.345)]=C(190,160,92)*.9;a=np.arctan2(ty%2-1,tx%2-1);st=d<.12+.13*np.abs(np.cos(a*2))**5;c[st]=C(214,184,112)*.95;out('star',c)
# 泥土地
c=np.ones((H2,W2,3),np.float32)*C(92,74,58)*(.6+nz(2,.16)+nz(6,.2)+nz(22,.3)+nz(80,.3))[...,None];p=nz(4,1);c[p>.93]*=1.35;c[p<.06]*=.6;out('dirt',c)
# 焦黑的岩地
c=np.ones((H2,W2,3),np.float32)*C(70,52,50)*(.6+nz(2,.14)+nz(6,.22)+nz(24,.34)+nz(80,.3))[...,None];q=np.abs(nz(26,1)-nz(38,1));m=q<.022;c[m]=C(255,120,40)*.85;m2=(q<.05)&~m;c[m2]=c[m2]*.6+C(150,50,20)*.4;out('ash',c)
S=[Image.open(f'/home/claude/game/art/fl_{n}.webp').resize((672,336)) for n in('wood','dark','stone','marble','star','dirt','ash')];o=Image.new('RGB',(1344,336*4));[o.paste(s.convert('RGB'),((k%2)*672,k//2*336)) for k,s in enumerate(S)];o.save('fl.png')
