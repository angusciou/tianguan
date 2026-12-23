import numpy as np, json
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,distance_transform_edt,zoom
rng=np.random.default_rng(7);W,H=384,480
# name,x,y,terrain,culture(0w 1e 2t 3neutral),cap
R=[("日冕聖城",192,54,"holy",2,1),("霜晶原",118,66,"snow",2,0),("極光峽",270,64,"mount",3,0),("白塔修院",158,112,"snow",2,0),("朝聖古道",232,112,"plain",3,0),("寒鴉林",74,122,"forest",3,0),("蒼狼隘口",308,122,"mount",3,0),
("霧沼",56,190,"swamp",3,0),("舊王道",124,172,"plain",3,0),("天冠墟",192,206,"throne",3,0),("琥珀丘",260,172,"plain",3,0),("龍脊山",328,192,"mount",3,0),("河套",122,232,"plain",3,0),("落星原",260,234,"desert",3,0),
("銀溪谷",60,254,"forest",3,0),("奧德蘭堡",66,340,"holy",0,1),("獅吼關",126,300,"mount",3,0),("麥浪郡",62,404,"plain",0,0),("橡木林",124,374,"forest",0,0),("白崖港",130,424,"plain",3,0),
("赤砂漠",192,284,"desert",3,0),("雙月綠洲",192,352,"desert",3,0),("玉門關",256,302,"mount",3,0),("天闕京",320,342,"holy",1,1),("稻香原",328,266,"plain",3,0),("竹海",258,374,"forest",1,0),("江寧府",324,404,"plain",1,0),("東溟港",256,424,"plain",3,0)]
def noise(s,o=4):
    a=np.zeros((H,W))
    for i in range(o):
        n=rng.standard_normal((int(H/s)+3,int(W/s)+3));z=zoom(n,s,order=3)[:H,:W];a+=z*.5**i;s=max(2,s/2)
    return a
yy,xx=np.mgrid[0:H,0:W].astype(float)
wx=xx+noise(24)*5;wy=yy+noise(24)*5
D=np.stack([np.hypot(wx-r[1],wy-r[2]) for r in R]);near=D.min(0)
land=(near+noise(20)*4)<43
# inland gulf between south ports
land&=~(np.hypot((wx-192)/1.0,(wy-436)/1.4)<34)
from scipy.ndimage import label
lb,n=label(land);sz=np.bincount(lb.ravel());sz[0]=0;land=lb==sz.argmax()
lb,n=label(~land);sz=np.bincount(lb.ravel());
for i in range(1,n+1):
    if sz[i]<250: land|=lb==i
rid=np.where(land,D.argmin(0),255).astype(np.uint8)
# colours
pal=dict(plain=((126,176,62),(112,160,54),(146,192,78)),forest=((92,146,58),(80,130,52),(108,162,66)),mount=((156,142,116),(140,126,104),(174,160,132)),snow=((226,234,240),(206,218,230),(242,247,250)),desert=((232,196,124),(218,178,106),(243,212,146)),swamp=((112,136,86),(96,120,78),(130,152,98)),holy=((140,184,76),(124,168,66),(160,202,92)),throne=((150,128,132),(134,112,118),(168,146,146)))
tname=[r[3] for r in R];tname[0]="snow"
# terrain chosen with separate jitter so biomes blend past borders
D2=np.stack([np.hypot(wx+noise(9)*2.2-r[1],wy+noise(9)*2.2-r[2]) for r in R]);bi=D2.argmin(0)
img=np.zeros((H,W,3),np.uint8);n1=noise(6,3);dots=rng.random((H,W))
for i,r in enumerate(R):
    m=bi==i;a,b,c=pal[tname[i]]
    img[m]=a;img[m&(n1>.9)]=c;img[m&(n1<-.9)]=b;img[m&(dots<.03)]=b;img[m&(dots>.975)]=c
dl=distance_transform_edt(land);dw=distance_transform_edt(~land)
sand=land&(dl<3.2+noise(10)*.6);img[sand]=(240,220,160);img[land&(dl<=1)]=(204,170,112)
sea=~land;wv=noise(14)
img[sea]=(38,118,140);img[sea&(dw<26+wv*4)]=(48,140,156);img[sea&(dw<13+wv*2)]=(72,168,176);img[sea&(dw<5)]=(116,200,196);img[sea&(dw<=2)]=(226,244,234)
for k in range(260):
    x,y=rng.integers(4,W-10),rng.integers(4,H-4)
    if dw[y,x]>12: img[y,x:x+4]=(92,176,186);img[y+1,x+1:x+3]=(60,150,166)
# cliff shade below south coast
for d in(1,2):
    s=np.zeros_like(land);s[d:]=land[:-d];img[s&sea]=(150,120,84) if d==1 else (104,150,140)
im=Image.fromarray(img).convert('RGBA')
# --- decor
K=Image.open('/home/claude/assets/ken/roguelike-pack/Spritesheet/roguelikeSheet_transparent.png').convert('RGBA')
def t(c,r,w=1,h=1):
    o=Image.new('RGBA',(16*w,16*h))
    for i in range(w):
        for j in range(h):o.paste(K.crop(((c+i)*17,(r+j)*17,(c+i)*17+16,(r+j)*17+16)),(i*16,j*16))
    return o
def tint(a,c,k=.5):
    b=np.array(a).astype(float);b[...,:3]=b[...,:3]*(1-k)+np.array(c)*k;return Image.fromarray(b.astype(np.uint8))
trees=[t(13,9),t(15,9),t(13,10,1,2),t(16,10,1,2)];pine=[t(16,10,1,2),t(18,10,1,2)];autumn=[t(14,9),t(14,10,1,2),t(17,10,1,2)]
snowp=[tint(p,(236,244,250),.55) for p in pine];dead=[t(27,9,1,2)];cact=[t(22,9)];bush=[t(19,9),t(25,9)]
def bamboo():
    a=Image.new('RGBA',(14,26));d=ImageDraw.Draw(a)
    for x,h in((2,4),(6,0),(10,6)):
        d.line((x,h+3,x,25),fill=(58,110,44,255));d.line((x+1,h+3,x+1,25),fill=(122,178,70,255))
        for y in range(h+7,25,5): d.line((x,y,x+1,y),fill=(40,80,36,255))
        for q in range(3): d.line((x-2+q,h+2+q*3,x+2+q%2,h+q*3),fill=(82,146,52,255));d.point((x+3,h+4+q*3),fill=(150,200,84,255))
    return a
def mountain(w,h,snow,base=(134,116,98)):
    a=Image.new('RGBA',(w,h));p=a.load();pk=w//2+rng.integers(-2,3);j=0
    for y in range(h):
        half=(y/h)*(w/2-1)+.5;j+=rng.integers(-1,2);j=max(-1,min(1,j))
        for x in range(w):
            if abs(x-pk-j*.4)<=half*(1 if x<pk else (w-pk)/(w/2)):
                edge=abs(x-pk-j*.4)>half-1
                lit=x<pk+((y*7)%5-2)*.6
                c=tuple(int(v*(1.18 if lit else .72)) for v in base)
                if y<h*.34+((x*5)%4) and snow: c=(244,248,252) if lit else (190,206,224)
                if (x*3+y*5)%11==0: c=tuple(int(v*.88) for v in c)
                if edge or y==h-1:c=(62,48,52)
                p[x,y]=c+(255,)
    return a
def castle(kind,cap):
    # original pixel buildings
    w,h=(46,46) if cap else (30,30);a=Image.new('RGBA',(w,h));d=ImageDraw.Draw(a);O=(38,26,34,255)
    def box(x0,y0,x1,y1,c,s=None):
        d.rectangle((x0,y0,x1,y1),fill=c,outline=O)
        if s:d.rectangle((x1-max(1,(x1-x0)//4),y0+1,x1-1,y1-1),fill=s)
    def cren(x0,x1,y,c):
        for x in range(x0,x1+1,4): d.rectangle((x,y-3,x+2,y),fill=c,outline=None);d.line((x,y-3,x+2,y-3),fill=O)
    def cone(x0,x1,y,hh,c,s):
        m=(x0+x1)//2
        for i in range(hh):
            k=(i+1)/hh*(x1-x0+2)/2;d.line((m-k,y-hh+i,m+k,y-hh+i),fill=c);d.line((m+1,y-hh+i,m+k,y-hh+i),fill=s);d.point((m-k,y-hh+i),fill=O);d.point((m+k,y-hh+i),fill=O)
        d.line((x0-1,y,x1+1,y),fill=O)
    def roof(x0,x1,y,hh,c,s):  # sweeping eaves
        for i in range(hh):
            k=int((hh-i)*1.1);d.line((x0+k,y-i,x1-k,y-i),fill=c if i%2 else s)
        d.line((x0,y+1,x1,y+1),fill=O);d.point((x0-1,y),fill=O);d.point((x1+1,y),fill=O);d.point((x0-1,y-1),fill=c);d.point((x1+1,y-1),fill=c);d.point((x0-2,y-2),fill=O);d.point((x1+2,y-2),fill=O)
        k=int(hh*1.1);d.line((x0+k,y-hh,x1-k,y-hh),fill=O)
    if kind==0:
        st,sh,rf,rs=(204,204,214,255),(152,152,172,255),(70,112,190,255),(46,76,146,255)
        if cap:
            box(16,14,30,42,st,sh);cren(16,29,14,st);cone(18,28,12,11,rf,rs)
            box(2,20,12,43,st,sh);cone(2,12,19,12,rf,rs);box(34,20,44,43,st,sh);cone(34,44,19,12,rf,rs)
            box(8,30,38,44,st,None);cren(9,36,30,st);d.rectangle((19,35,27,44),fill=(70,44,34,255),outline=O);d.line((23,36,23,43),fill=O)
            for x,y in((6,26),(39,26),(22,20)): d.rectangle((x,y,x+1,y+3),fill=O)
        else:
            box(9,8,20,27,st,sh);cone(9,20,8,8,rf,rs);box(2,16,27,28,st,None);cren(3,25,16,st);d.rectangle((12,21,17,28),fill=(70,44,34,255),outline=O);d.point((14,13),fill=O)
    if kind==1:
        wl,ws,rf,rs=(240,222,190,255),(206,176,140,255),(196,62,44,255),(146,38,36,255);gd=(236,186,72,255)
        def tier(x0,x1,y0,y1):
            box(x0,y0,x1,y1,wl,None)
            for x in range(x0+3,x1-1,5): d.rectangle((x,y0+1,x+1,y1-1),fill=(160,44,40,255))
        if cap:
            d.rectangle((2,39,43,45),fill=(176,170,172,255),outline=O);d.line((3,41,42,41),fill=(140,132,138,255))
            tier(8,37,31,39);roof(3,42,30,6,rf,rs);tier(13,32,18,24);roof(8,37,17,5,rf,rs);tier(17,28,9,12);roof(13,32,8,5,rf,rs);d.rectangle((22,0,23,3),fill=gd)
            d.rectangle((20,33,25,39),fill=(60,30,30,255),outline=O);d.point((8,29),fill=gd);d.point((37,29),fill=gd)
        else:
            d.rectangle((3,26,26,29),fill=(176,170,172,255),outline=O);tier(6,23,19,26);roof(2,27,18,5,rf,rs);tier(10,19,10,13);roof(6,23,9,5,rf,rs);d.rectangle((14,1,15,4),fill=gd);d.rectangle((13,21,16,26),fill=(60,30,30,255))
    if kind==2:
        wl,ws,gd,g2=(250,246,236,255),(208,204,214,255),(240,190,66,255),(196,136,40,255)
        def dome(x0,x1,y):
            m=(x0+x1)/2;r=(x1-x0)/2;d.pieslice((x0,y-r,x1,y+r),180,360,fill=gd,outline=O);d.pieslice((m,y-r+1,x1-1,y+r-1),270,360,fill=g2);d.line((x0,y,x1,y),fill=O);d.line((m,y-r-4,m,y-r),fill=gd)
        if cap:
            for i,y in enumerate((42,39,36)): d.rectangle((1+i*3,y,44-i*3,y+3),fill=ws if i%2 else wl,outline=O)
            box(10,20,35,36,wl,None)
            for x in range(12,35,5): d.rectangle((x,22,x+1,35),fill=ws)
            dome(13,32,20);box(2,18,7,38,wl,ws);dome(1,8,18);box(38,18,43,38,wl,ws);dome(37,44,18);d.rectangle((20,28,25,36),fill=(88,58,96,255),outline=O)
        else:
            d.rectangle((2,25,27,29),fill=ws,outline=O);box(6,14,23,26,wl,None);dome(8,21,14)
            for x in(8,20): d.rectangle((x,16,x+1,25),fill=ws)
            d.rectangle((13,19,16,26),fill=(88,58,96,255),outline=O)
    if kind==3:
        wd,ws,th,t2=(196,150,100,255),(150,108,72,255),(170,120,70,255),(128,86,54,255)
        for x,y in((2,12),(15,16)):
            box(x,y,x+12,y+11,wd,ws);cone(x,x+12,y,9,(206,170,96,255),(160,122,66,255));d.rectangle((x+5,y+5,x+7,y+11),fill=O)
        for x in range(0,30,3): d.line((x,26,x,29),fill=(112,76,50,255));
        d.line((0,27,29,27),fill=(84,56,40,255))
    if kind==4:
        w,h=52,46;a=Image.new('RGBA',(w,h));d=ImageDraw.Draw(a);st,sh=(176,164,172,255),(118,104,122,255);gd=(244,200,84,255)
        for i,y in enumerate((41,37,33)): d.rectangle((1+i*4,y,50-i*4,y+4),fill=sh if i%2 else st,outline=O)
        for x,y0 in((8,14),(16,6),(33,9),(41,20)):
            d.rectangle((x,y0,x+4,34),fill=st,outline=O);d.line((x+3,y0+1,x+3,33),fill=sh)
        d.polygon([(6,14),(24,2),(26,6),(12,16)],fill=st,outline=O)
        d.rectangle((22,22,30,33),fill=(92,60,110,255),outline=O);d.rectangle((23,28,29,32),fill=(140,60,90,255))
        d.polygon([(21,19),(21,12),(23,15),(26,10),(29,15),(31,12),(31,19)],fill=gd,outline=O);d.point((26,16),fill=(200,50,60,255))
    return a
adj_y=[]
def put(s,x,y): adj_y.append((y,s,int(x-s.width/2),int(y-s.height)))
cities=[]
def far(x,y,m=17): return all(not(abs(x-r[1])<(28 if r[5] or r[3]=='throne' else 20) and -10<y-r[2]<42) for r in R)
taken=[]
for i,r in enumerate(R):
    ys,xs=np.where((rid==i)&(dl>7));idx=rng.permutation(len(ys))
    want={'forest':26,'mount':9,'snow':9,'desert':6,'swamp':11,'plain':7,'holy':8,'throne':5}[r[3]];c=0
    big=r[3]=='mount'
    for q in idx:
        x,y=xs[q],ys[q]
        if not far(x,y): continue
        if any(abs(x-a)<(13 if big else 8) and abs(y-b)<(9 if big else 6) for a,b in taken):continue
        taken.append((x,y));c+=1
        T=r[3];pick=lambda l:l[rng.integers(len(l))]
        if T=='mount': s=mountain(rng.integers(20,30),rng.integers(17,26),r[2]<150) if c<=6 else pick(pine)
        elif T=='forest': s=bamboo() if r[0]=='竹海' else pick(pine+trees) if r[2]<200 else pick(trees+(autumn if r[0]=='銀溪谷' else []))
        elif T=='snow' or i==0: s=pick(snowp)
        elif T=='desert': s=pick(cact+[t(54,19),t(55,19)]) if r[0]!='雙月綠洲' else pick(trees)
        elif T=='swamp': s=pick(dead+[t(26,9),t(54,20)])
        elif T=='throne': s=pick(dead+[t(54,21)])
        else: s=pick(trees+bush) if r[4]!=1 else pick(autumn+bush)
        put(s,x,y)
        if c>=want:break
for i,r in enumerate(R):
    k=4 if r[3]=='throne' else r[4];s=castle(k,r[5]);put(s,r[1],r[2]+s.height//2-2)
# farms
sh=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(sh)
for y,s,x,yy0 in adj_y: sd.ellipse((x+1,y-4,x+s.width+2,y+1),fill=(30,30,40,70))
im.alpha_composite(sh)
for y,s,x,y0 in sorted(adj_y,key=lambda q:q[0]): im.alpha_composite(s,(max(0,x),max(0,y0)))
im.convert('RGB').quantize(200,dither=0).save('/home/claude/game/art/map.png')
Image.fromarray(rid).save('/home/claude/game/art/rid_raw.png')
o=np.zeros((H,W,3),np.uint8);o[...,0]=rid;Image.fromarray(o).save('/home/claude/game/art/regions.png');import os;os.remove('/home/claude/game/art/rid_raw.png')
A=[set() for _ in R]
from collections import Counter
C=Counter()
for a,b in((rid[:,:-1],rid[:,1:]),(rid[:-1],rid[1:])):
    m=(a!=b)&(a!=255)&(b!=255)
    for p,q in zip(a[m],b[m]): C[tuple(sorted((int(p),int(q))))]+=1
for(p,q),c in C.items():
    if c>=9:A[p].add(q);A[q].add(p)
json.dump([dict(n=r[0],x=r[1],y=r[2],t=r[3],c=r[4],cap=r[5],adj=sorted(A[i])) for i,r in enumerate(R)],open('regions.json','w'),ensure_ascii=False)
for i,r in enumerate(R):print(i,r[0],(rid==i).sum(),[R[j][0] for j in sorted(A[i])])
im.resize((W*2,H*2),0).convert('RGB').save('/home/claude/m.png')
