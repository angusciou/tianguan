import numpy as np,cv2,json,re
src=open('/home/claude/build/zones.py').read()
# 重跑原本的產生器，只取道路與廣場遮罩（亂數順序不變，碰撞資料因此一致）
src=src[:src.index("bs=Image.new('RGBA',(48*10,48))")].replace("open('map.py')","open('/home/claude/build/map.py')")
src=src.replace("im=Image.fromarray(img).convert('RGBA');blk=","MASK[name]=(rd.copy(),(np.hypot((xx-C[0]),(yy-C[1])*1.15)<plaza*16) if plaza else np.zeros((H,W),bool),(noise2(40)>.5));im=Image.fromarray(img).convert('RGBA');blk=").replace("im.convert('RGB').quantize(160,dither=0).save(","0 and (")
MASK={}
def noise2(s): return np.zeros((480,416))
src=src.replace("noise2(40)>.5","np.zeros((H,W))>1")
exec(src)
old=json.load(open('/home/claude/build/zones.json'));print('collision same:',{k:Z[k]==old[k] for k in Z})
K=48;TW,TH=26,30;W,H=TW*K,TH*K;rg=np.random.default_rng(3)
def fbm(s,o=5):
    a=np.zeros((H,W),np.float32)
    for i in range(o):
        n=rg.standard_normal((int(H/s)+4,int(W/s)+4)).astype(np.float32);a+=cv2.resize(n,(W+int(3*s),H+int(3*s)),interpolation=cv2.INTER_CUBIC)[:H,:W]*.55**i;s=max(1.5,s/2)
    return (a-a.mean())/a.std()
def strokes(n,l,wd):
    a=np.zeros((H,W),np.float32)
    xs=rg.integers(0,W,n);ys=rg.integers(0,H,n);an=rg.normal(-2.0,.5,n);L=rg.uniform(l*.5,l,n);v=rg.uniform(-1,1,n)
    for x,y,t,q,c in zip(xs,ys,an,L,v): cv2.line(a,(int(x),int(y)),(int(x+np.cos(t)*q),int(y+np.sin(t)*q)),float(c),wd,cv2.LINE_AA)
    return a
def col(c,f): return np.array(c,np.float32)[None,None]*f[...,None]
def light(h,k): # 高度場受光（光從右側來）
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3);return np.clip(1-(gx*.8-gy*.6)*k,.45,1.7)
def grass(c,c2):
    f=fbm(90,6);s=strokes(60000,9,1);b=fbm(6,3);t=np.clip(f*.35+.5,0,1)[...,None]
    return (col(c,1+s*.32+b*.09)*(1-t)+col(c2,1+s*.32+b*.09)*t)*light(b*.5+s*.6,.06)[...,None]
def rough(c,c2,k=.12,sc=60):
    f=fbm(sc,7);b=fbm(5,4);t=np.clip(f*.35+.5,0,1)[...,None];return (col(c,1+b*.1)*(1-t)+col(c2,1+b*.1)*t)*light(b+f*1.2,k)[...,None]
def paving(c,cell=24,run=2,rot=False,k=.9):
    yy,xx=np.mgrid[0:H,0:W];r=yy//cell;x2=xx+(r%2)*cell*run//2;q=x2//(cell*run);j=rg.random((H//cell+2,W//(cell*run)+3)).astype(np.float32);v=j[r,q]
    ex=np.minimum(x2%(cell*run),cell*run-1-x2%(cell*run));ey=np.minimum(yy%cell,cell-1-yy%cell);e=np.minimum(ex,ey).astype(np.float32);h=np.clip(e/3.5,0,1)
    b=fbm(5,4);tone=.8+v*.34+b*.055;return col(c,tone)*light(h*3+b*.4,.1)[...,None]*(np.clip(e/1.8,0,1)*.62+.38)[...,None]
def cobble(c,n=5200):
    p=np.stack([rg.uniform(0,W,n),rg.uniform(0,H,n)],1).astype(np.float32);from scipy.spatial import cKDTree
    yy,xx=np.mgrid[0:H,0:W];q=np.stack([xx.ravel(),yy.ravel()],1);d,i=cKDTree(p).query(q,k=2,workers=-1);e=(d[:,1]-d[:,0]).reshape(H,W).astype(np.float32);v=rg.random(n).astype(np.float32)[i[:,0]].reshape(H,W);h=np.clip(e/7,0,1)**.6;b=fbm(5,3)
    return col(c,.74+v*.42+b*.05)*light(h*4,.09)[...,None]*(np.clip(e/3,0,1)*.62+.38)[...,None]
def up(m,bl=5): 
    a=cv2.resize(m.astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR);a=cv2.GaussianBlur(a,(0,0),bl);n=fbm(7,3);return np.clip((a-.5+n*.09)*7+.5,0,1)[...,None]
G1=lambda:grass((40,66,24),(60,84,34))
def compose(name,base,road,plz):
    rd,pz,_=MASK[name];g=base();r=up(rd);edge=np.clip(1-np.abs(r-.5)*2,0,1);g=g*(1-r)+road()*r;g*=1-edge*.35
    if pz.any():
        p=up(pz,3);pv=plz();e=np.clip(1-np.abs(p-.5)*2,0,1);g=g*(1-p)+pv*p;g*=1-e*.5
        # 廣場外圈石緣
        dd=cv2.distanceTransform(cv2.resize(pz.astype(np.uint8),(W,H),interpolation=cv2.INTER_NEAREST),cv2.DIST_L2,5);rim=((dd>5)&(dd<17)).astype(np.float32);rim=cv2.GaussianBlur(rim,(0,0),1)[...,None];g=g*(1-rim)+g*.62*rim
    g*=(1+fbm(260,3)*.07)[...,None];g=np.clip(g,0,255)
    # 往外多畫兩格並淡出，讓相鄰地區自然融合；再由俯視轉 45 度
    M=2*K;e=cv2.copyMakeBorder(g.astype(np.float32),M,M,M,M,cv2.BORDER_REFLECT_101);hh,ww=e.shape[:2];yy,xx=np.mgrid[0:hh,0:ww].astype(np.float32)
    d=np.maximum(np.maximum(M-xx,xx-(ww-1-M)),np.maximum(M-yy,yy-(hh-1-M)));nz=cv2.copyMakeBorder(fbm(34,4),M,M,M,M,cv2.BORDER_REFLECT_101)
    al=np.where(d<=0,1,np.clip(1.05-d/M*1.25+nz*.2*np.clip(d/12,0,1),0,1)*np.clip((M-d)/14,0,1)).astype(np.float32)
    OW,OH=(TW+TH+8)*48,(TW+TH+8)*24;A=np.float32([[1,-1,(TH+4)*48],[.5,.5,0]]);f=np.dstack([cv2.GaussianBlur(e,(0,0),.55),al*255]);o=cv2.warpAffine(f,A,(OW,OH),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))
    Image.fromarray(o.astype(np.uint8),'RGBA').save(f'/home/claude/game/art/g_{name}.webp',quality=68,method=6);return o[...,:3]
dirt=lambda:rough((104,80,54),(128,100,68),.1,40)
def lava():
    b=rough((44,38,40),(68,56,54),.1,70);f=fbm(95,6);z=np.clip(fbm(210,3)*1.3+.1,0,1);c=np.clip(1-np.abs(f)/.05,0,1)*z;h=np.clip(1-np.abs(f)/.3,0,1)*z
    return b*(1-.45*h[...,None])+np.array([90,26,4],np.float32)*h[...,None]*.9+np.array([255,128,28],np.float32)*c[...,None]
R={}
import sys
if 'city' in sys.argv:
    for k in '012': MASK['c'+k]=MASK['n'+k]
    compose('c0',lambda:paving((112,78,92),12,2,k=.6),lambda:cobble((146,138,124)),lambda:paving((130,92,92),16,2))
    compose('c1',lambda:paving((122,72,58),16,2),lambda:cobble((140,128,108)),lambda:paving((150,112,66),24,1))
    compose('c2',lambda:paving((172,166,170),24,1),lambda:cobble((132,136,150)),lambda:paving((196,186,160),32,1))
    g=paving((112,74,46),8,9);import types
    MASK['home']=MASK['c0'];z=np.zeros_like(MASK['c0'][0]);MASK['home']=(z,np.zeros_like(MASK['c0'][1]),0);compose('home',lambda:g,dirt,None)
    im=Image.open('/home/claude/game/art/g_home.webp');a=np.array(im);H2,W2=a.shape[:2];Y,X=np.mgrid[0:H2,0:W2];u=(X-192-1440)/48.;v=(Y-96)/24.;tx=(u+v)/2;ty=(v-u)/2;ok=(tx>=8)&(tx<18)&(ty>=9)&(ty<19);a[...,3]=np.where(ok,255,0);Image.fromarray(a).save('/home/claude/game/art/g_home.webp',quality=72,method=6);sys.exit()
if 'moon' in sys.argv:
    MG=lambda:grass((40,62,58),(66,84,86))
    MASK['moon']=MASK['n0'];z0=(np.zeros_like(MASK['forest'][0]),np.zeros_like(MASK['forest'][1]),0);MASK['wmoon']=z0
    o=compose('moon',MG,lambda:cobble((132,138,152)),lambda:paving((160,166,186),24,2));compose('wmoon',MG,dirt,None);Image.fromarray(o.astype(np.uint8)).resize((1024,512)).save('gm.png');sys.exit()
if 'pk' in sys.argv:
    def isle():
        sand=rough((172,146,98),(198,172,120),.035,90);gr=grass((64,82,34),(92,104,48));f=np.clip(fbm(150,5)*1.1+.25,0,1)[...,None];f=f*f*(3-2*f)
        yy,xx=np.mgrid[0:H,0:W];g=sand*(1-f)+gr*f;return g*(1-.22*(np.abs(f-.5)<.18))
    MASK['wpk']=(np.zeros_like(MASK['forest'][0]),np.zeros_like(MASK['forest'][1]),0);o=compose('wpk',isle,dirt,None);Image.fromarray(o.astype(np.uint8)).resize((1024,512)).save('gp.png');sys.exit()
if 'hell' in sys.argv:
    def hell():
        b=rough((58,34,32),(92,48,40),.1,70);f=fbm(80,6);z=np.clip(fbm(190,3)*1.4+.45,0,1);c=np.clip(1-np.abs(f)/.045,0,1)*z;h=np.clip(1-np.abs(f)/.34,0,1)*z
        return b*(1-.5*h[...,None])+np.array([120,24,6],np.float32)*h[...,None]*.85+np.array([255,120,30],np.float32)*c[...,None]
    MASK['whell']=(np.zeros_like(MASK['forest'][0]),np.zeros_like(MASK['forest'][1]),0);o=compose('whell',hell,dirt,None);Image.fromarray(o.astype(np.uint8)).resize((1024,512)).save('gh.png');sys.exit()
if 'cave' in sys.argv:
    MASK['wcave']=(np.zeros_like(MASK['forest'][0]),np.zeros_like(MASK['forest'][1]),0);o=compose('wcave',lava,dirt,None);Image.fromarray(o.astype(np.uint8)).resize((1024,512)).save('gc.png');sys.exit()
R['hub']=compose('hub',G1,lambda:cobble((128,116,98)),lambda:paving((150,142,128),24,2))
R['forest']=compose('forest',lambda:grass((30,52,20),(46,66,28)),dirt,None)
R['mine']=compose('mine',lambda:rough((74,68,62),(98,88,76),.075),dirt,None)
R['desert']=compose('desert',lambda:rough((158,122,74),(184,146,92),.03,110),lambda:rough((186,152,104),(202,170,120),.05,60),None)
R['swamp']=compose('swamp',lambda:grass((38,42,24),(56,50,32)),lambda:rough((66,54,38),(82,68,46),.12,40),None)
R['n0']=compose('n0',G1,lambda:cobble((124,112,94)),lambda:paving((138,120,104),24,2))
R['n1']=compose('n1',lambda:grass((52,68,26),(88,84,36)),lambda:paving((128,116,104),16,2),lambda:paving((132,74,60),16,3))
R['n2']=compose('n2',lambda:rough((186,196,212),(222,230,240),.022,80),lambda:cobble((136,140,152)),lambda:paving((186,184,190),32,1))
if 'high' in sys.argv:
    Z0=lambda:(np.zeros_like(MASK['forest'][0]),np.zeros_like(MASK['forest'][1]),0)
    def crack(b,c1,c2,w=.05,sc=95):
        f=fbm(sc,6);z=np.clip(fbm(210,3)*1.3+.1,0,1);c=np.clip(1-np.abs(f)/w,0,1)*z;h=np.clip(1-np.abs(f)/.28,0,1)*z
        return b*(1-.4*h[...,None])+np.array(c1,np.float32)*h[...,None]*.8+np.array(c2,np.float32)*c[...,None]
    def pool(b,c,lim=.75):
        f=fbm(150,5);p=np.clip((f-lim)*6,0,1)[...,None];w=np.array(c,np.float32)*(1+fbm(12,3)*.07)[...,None];e=np.clip(1-np.abs(p-.5)*2,0,1);return (b*(1-p)+w*p)*(1+e*.3)
    J={'wcanyon':lambda:rough((104,62,58),(142,92,72),.16,80),
       'wlake':lambda:pool(crack(rough((58,84,96),(92,122,130),.1,70),(20,60,70),(120,220,230),.03,120),(26,92,116),.6),
       'wtomb':lambda:paving((92,88,102),30,2,k=.8)*np.clip(1+fbm(120,5)*.16,.6,1.3)[...,None],
       'wridge':lambda:crack(rough((62,42,38),(94,62,50),.18,55),(110,30,4),(255,140,40),.045,80),
       'wsky':lambda:paving((168,176,206),36,1,k=.7)*np.clip(1+fbm(150,5)*.07,.8,1.2)[...,None]*(1-np.clip(fbm(130,5)*.5-.1,0,.55)[...,None])+np.array((214,224,244),np.float32)*np.clip(fbm(130,5)*.5-.1,0,.55)[...,None]*0+np.array((196,206,232),np.float32)*np.clip(fbm(160,5)*.4-.05,0,.4)[...,None]*.55}
    ims=[]
    for k,f in J.items():
        if len(sys.argv)>2 and k not in sys.argv: continue
        MASK[k]=Z0();o=compose(k,f,dirt,None);ims.append(Image.fromarray(o.astype(np.uint8)).resize((1024,512)));print(k,flush=True)
    c=Image.new('RGB',(2048,1536))
    for i,m in enumerate(ims):c.paste(m,(i%2*1024,i//2*512))
    c.save('ghigh.png');sys.exit()
for n in('wforest','wplain','wautumn','wrock','wdesert','wswamp','wsnow'): MASK[n]=(np.zeros_like(MASK['forest'][0]),np.zeros_like(MASK['forest'][1]),0)
R['wforest']=compose('wforest',lambda:grass((30,52,20),(48,70,28)),dirt,None)
R['wplain']=compose('wplain',lambda:grass((48,74,26),(78,92,40)),dirt,None)
R['wautumn']=compose('wautumn',lambda:grass((62,66,26),(98,82,38)),dirt,None)
R['wrock']=compose('wrock',lambda:rough((74,68,60),(100,92,78),.075),dirt,None)
R['wdesert']=compose('wdesert',lambda:rough((160,124,76),(186,150,96),.03,110),dirt,None)
R['wswamp']=compose('wswamp',lambda:grass((38,42,24),(58,52,34)),dirt,None)
R['wsnow']=compose('wsnow',lambda:rough((184,194,210),(220,228,238),.022,80),dirt,None)
v=np.vstack([np.hstack([cv2.resize(R[k],(896,448)) for k in r]) for r in(['hub','forest'],['mine','desert'],['swamp','n0'],['n1','n2'])]);Image.fromarray(v.astype(np.uint8)).save('g.png')
