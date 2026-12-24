# 白塔醫科學院的地板：[x0,x1,y0,y1,種類]，要和 world.js 的 ACR 一致
import numpy as np,cv2
from PIL import Image
RM=[(4,21,12,14,'hall'),(4,10,2,8,'dorm'),(13,21,2,8,'room'),(4,10,19,26,'lab'),(13,21,19,26,'file'),(7,8,9,11,'hall'),(16,17,9,11,'hall'),(7,8,15,18,'hall'),(16,17,15,18,'hall')]
H2,W2=1536,3072;Y,X=np.mgrid[0:H2,0:W2].astype(np.float32);u=(X-192-1440)/48;v=(Y-96)/24-1;tx=(u+v)/2;ty=(v-u)/2
r=np.random.default_rng(7);noise=lambda s,a:cv2.resize(r.random((H2//s+2,W2//s+2)).astype(np.float32),(W2,H2),interpolation=cv2.INTER_CUBIC)*a
C={'hall':((122,136,134),(96,112,112)),'dorm':((112,92,78),(98,80,68)),'room':((118,116,102),(104,102,90)),'lab':((142,156,158),(120,136,140)),'file':((100,90,78),(88,78,68))}
o=np.zeros((H2,W2,4),np.float32)
g=noise(6,.10)+noise(24,.22)+noise(90,.30)+noise(2,.08)
for x0,x1,y0,y1,k in RM:
    m=(tx>=x0-.5)&(tx<x1+.5)&(ty>=y0-.5)&(ty<y1+.5);a,b=(np.array(c,np.float32) for c in C[k])
    if k in('dorm','file'):
        s=np.floor((tx+.5)*4);ch=(np.sin(s*91.7+np.floor((ty+s*.37)*.7)*13.1)*.5+.5);col=a*ch[...,None]+b*(1-ch[...,None]);ln=(((tx+.5)*4)%1<.07)
    else:
        q=2;ch=((np.floor((tx+.5)*q)+np.floor((ty+.5)*q))%2)[...,None];col=a*ch+b*(1-ch);ln=(((tx+.5)*q)%1<.045)|(((ty+.5)*q)%1<.045)
    col=col*(.62+g[...,None]);col[ln]*=.6
    e=np.minimum.reduce([tx-x0+.5,x1+.5-tx,ty-y0+.5,y1+.5-ty]);wide=min(x1-x0,y1-y0)>1
    if wide:col*=np.clip(.55+e*.6,0,1)[...,None]
    o[m,:3]=col[m];o[m,3]=255
# 積水、拖痕（不是血）與窗外的月光
for cx,cy,s in((12.5,13.4,1.1),(6,24,.9),(18.5,6.5,.8)):
    d=np.hypot(tx-cx,(ty-cy)*1.5)+noise(30,.6)-.3;k=np.clip((s-d)*3,0,1)[...,None]*.45;o[...,:3]=o[...,:3]*(1-k)+np.array((60,86,104))*k
for cx,cy in((7,4.6),(17,4.6),(7,21.6),(17,21.6),(12,13)):
    k=((np.abs(tx-cx-(ty-cy)*.5)%1.1<.8)&(np.abs(tx-cx-(ty-cy)*.5)<1.7)&(np.abs(ty-cy)<1.3)).astype(np.float32);k=cv2.GaussianBlur(k,(0,0),5)[...,None]*.30;o[...,:3]+=np.array((90,130,170))*k
o[...,3]=cv2.GaussianBlur(o[...,3],(0,0),.8);Image.fromarray(np.clip(o,0,255).astype(np.uint8),'RGBA').save('/home/claude/game/art/g_acad.webp',quality=70,method=6)
Image.fromarray(np.clip(o,0,255).astype(np.uint8),'RGBA').resize((1024,512)).save('/home/claude/build/acad.png')
