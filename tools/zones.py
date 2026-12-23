import numpy as np,json
from PIL import Image,ImageDraw
from scipy.ndimage import zoom,distance_transform_edt,label
rng=np.random.default_rng(11);TW,TH=26,30;W,H=TW*16,TH*16
src=open('map.py').read();exec(src[src.index("# --- decor"):src.index("adj_y=[]")])
pal=eval(src[src.index("pal=dict(")+4:src.index("\ntname=")]);pal['stone']=((158,150,160),(146,138,150),(172,164,172))
def noise(s,o=4):
    a=np.zeros((H,W))
    for i in range(o):
        n=rng.standard_normal((int(H/s)+3,int(W/s)+3));a+=zoom(n,s,order=3)[:H,:W]*.5**i;s=max(2,s/2)
    return a
yy,xx=np.mgrid[0:H,0:W].astype(float)
def fill(img,m,k):
    a,b,c=pal[k];n=noise(7,3);d=rng.random((H,W));img[m]=a;img[m&(n>.9)]=c;img[m&(n<-.9)]=b;img[m&(d<.03)]=b;img[m&(d>.975)]=c
def seg(x0,y0,x1,y1):
    dx,dy=x1-x0,y1-y0;t=np.clip(((xx-x0)*dx+(yy-y0)*dy)/(dx*dx+dy*dy+1e-9),0,1);return np.hypot(xx-x0-t*dx,yy-y0-t*dy)
ROAD=((206,170,112),(190,152,98),(220,186,130))
def make(name,ground,wall,inner,n,exits,style=None,patch=None,road=ROAD,plaza=0,builds=(),slots=()):
    img=np.zeros((H,W,3),np.uint8);fill(img,np.ones((H,W),bool),ground)
    if patch: fill(img,noise(40)>.55,patch)
    C=(13*16+8,15*16+8);d=np.full((H,W),1e9)
    P=[(ex*16+8,ey*16+8) for ex,ey in exits]
    for x,y in P:
        mx,my=(x+C[0])/2+rng.integers(-30,30),(y+C[1])/2+rng.integers(-30,30)
        if style: mx,my=x,(y+C[1])/2
        d=np.minimum(d,np.minimum(seg(x,y,mx,my),seg(mx,my,*C)))
    nn=noise(10)*2;rd=d+nn<13;edge=(d+nn<16)&~rd;img[edge]=(np.array(img[edge])*.8).astype(np.uint8)
    pal['road']=road;fill(img,rd,'road')
    if plaza:
        e=np.hypot((xx-C[0]),(yy-C[1])*1.15);m=e<plaza*16;fill(img,m,'stone')
        g=m&(((xx.astype(int)%16==0)|((yy.astype(int)+(xx.astype(int)//16%2)*8)%16==0)));img[g]=(128,120,134);img[(e<plaza*16)&(e>plaza*16-3)]=(104,94,112)
        rd|=m
    im=Image.fromarray(img).convert('RGBA');blk=np.zeros((TH,TW),bool);sp=[]
    for x,y,s,bw,bh in builds:   # x,y: 底部中心格
        sp.append((y*16+15,s,x*16+8-s.width//2,y*16+15-s.height));blk[y-bh+1:y+1,x-bw//2:x-bw//2+bw]=True
    keep=np.zeros((TH,TW),bool)
    for x,y,w,h in slots: keep[y-h+1:y+2,x-w//2-1:x+w//2+2]=True
    for x,y,s,bw,bh in builds: keep[y-bh:y+2,x-bw//2-1:x+bw//2+2]=True
    onroad=lambda x,y:rd[y*16:y*16+16,x*16:x*16+16].mean()>.12
    pick=lambda l:l[rng.integers(len(l))]
    cells=[(x,y) for y in range(TH) for x in range(TW)];rng.shuffle(cells)
    for x,y in cells:
        ring=min(x,y,TW-1-x,TH-1-y)
        if onroad(x,y) or keep[y,x] or blk[y,x]: continue
        if ring==0 or(ring==1 and rng.random()<.55): s=pick(wall)()
        elif ring>1 and rng.random()<n: s=pick(inner)()
        else: continue
        blk[y,x]=True;sp.append((y*16+14+rng.random(),s,int(x*16+8-s.width/2+rng.integers(-2,3)),y*16+15-s.height))
    sh=Image.new('RGBA',(W,H));q=ImageDraw.Draw(sh)
    for y,s,x,y0 in sp:q.ellipse((x+1,y-4,x+s.width+1,y+1),fill=(30,30,40,70))
    im.alpha_composite(sh)
    for y,s,x,y0 in sorted(sp,key=lambda a:a[0]):
        cx0,cy0=max(0,-x),max(0,-y0);s2=s.crop((cx0,cy0,s.width,s.height));im.alpha_composite(s2,(max(0,x),max(0,y0)))
    lb,_=label(~blk);blk|=lb!=lb[15,13]
    im.convert('RGB').quantize(160,dither=0).save(f'/home/claude/game/art/z_{name}.png')
    return [''.join('#' if v else '.' for v in r) for r in blk]
f=lambda l:[(lambda s=s:s) for s in l]
rock=[t(54,19),t(55,19),t(54,21),t(55,21)];ore=[t(54,20),t(55,20)]
mt=lambda sn=False,b=(134,116,98):(lambda:mountain(int(rng.integers(20,28)),int(rng.integers(18,26)),sn,b))
gr=f(trees);wood=f(trees+pine);O=(38,26,34,255)
def shop(k):
    a=Image.new('RGBA',(48,48));d=ImageDraw.Draw(a)
    def box(x0,y0,x1,y1,c,s=None):
        d.rectangle((x0,y0,x1,y1),fill=c,outline=O)
        if s:d.rectangle((x1-4,y0+1,x1-1,y1-1),fill=s)
    def gable(x0,x1,y,h,c,s):
        for i in range(h):
            k=i*((x1-x0)/2-3)/h;d.line((x0+k,y-i,x1-k,y-i),fill=c if i%3 else s)
        d.line([(x0,y+1),(x0,y),(x0+(x1-x0)/2-3,y-h),(x1-(x1-x0)/2+3,y-h),(x1,y),(x1,y+1),(x0,y+1)],fill=O)
    def door(x,y=46): d.rectangle((x,y-11,x+7,y),fill=(74,46,38,255),outline=O);d.point((x+5,y-5),fill=(240,190,70,255))
    if k==0: # 鍛造
        box(30,4,38,24,(120,108,116,255),(92,80,92,255));box(5,24,42,46,(142,130,138,255),(108,96,110,255));gable(1,46,24,14,(92,66,70,255),(70,48,56,255));door(9)
        d.rectangle((23,33,38,46),fill=O);d.rectangle((25,38,36,45),fill=(232,106,40,255));d.rectangle((28,41,33,45),fill=(255,214,96,255));d.line((8,30,18,30),fill=(210,210,220,255));d.line((13,27,13,33),fill=(210,210,220,255))
        for x,y in((33,1),(36,0)):d.ellipse((x,y,x+4,y+3),fill=(200,200,206,190))
    if k==1: # 藥劑
        box(6,24,41,46,(226,212,184,255),(196,178,150,255));gable(2,45,24,17,(66,142,118,255),(48,110,96,255));door(10)
        d.ellipse((24,28,38,42),fill=(150,226,190,255),outline=O);d.rectangle((29,24,33,29),fill=(190,236,220,255),outline=O);d.chord((25,29,37,41),10,170,fill=(80,190,120,255));d.point((29,35),fill=(255,)*4)
        for x in(8,14,34,39):d.rectangle((x,21,x+3,24),fill=(96,172,70,255))
    if k==2: # 附魔塔
        box(14,16,33,46,(112,88,160,255),(84,64,126,255))
        for i in range(15):
            r=(i+1)*.78;d.line((23.5-r,2+i,23.5+r,2+i),fill=(70,58,150,255) if i%3 else (96,84,186,255))
        d.line([(12,17),(23,1),(35,17),(12,17)],fill=O);door(20);d.ellipse((19,21,28,30),fill=(110,230,250,255),outline=O);d.rectangle((22,24,24,26),fill=(255,)*4)
        for x,y in((6,26),(40,20),(39,36),(8,40)):d.polygon([(x,y-4),(x+3,y),(x,y+4),(x-3,y)],fill=(240,140,250,255),outline=O)
    if k==3: # 農牧
        box(5,22,28,46,(186,74,56,255),(150,54,46,255));gable(2,31,22,14,(236,206,140,255),(204,168,104,255));d.rectangle((11,32,22,46),fill=(120,70,46,255),outline=O);d.line((11,32,22,46),fill=(240,220,180,255));d.line((22,32,11,46),fill=(240,220,180,255))
        for x in range(32,46,4):
            for y in(32,38,44):d.line((x,y,x,y-5),fill=(208,160,52,255));d.point((x+1,y-5),fill=(255,222,110,255));d.point((x-1,y-4),fill=(255,222,110,255))
        d.rectangle((31,46,46,47),fill=(120,84,56,255))
    if k==4: # 商貿
        box(5,26,42,46,(214,176,124,255),(180,140,96,255))
        for i,x in enumerate(range(2,46,6)):d.polygon([(x,26),(x+5,26),(x+4 if x<24 else x+2,14),(x+1 if x<24 else x-1,14)],fill=((226,94,70,255),(248,236,214,255))[i%2],outline=O)
        d.rectangle((8,34,39,38),fill=(150,104,68,255),outline=O)
        for i,x in enumerate((11,17,23,29,34)):d.ellipse((x,29,x+4,33),fill=[(230,80,70,255),(246,190,70,255),(120,190,80,255),(120,160,230,255),(240,150,60,255)][i],outline=O)
        d.line((23,14,23,4),fill=O);d.polygon([(24,4),(33,7),(24,10)],fill=(242,193,78,255),outline=O)
    return a
def board():
    a=Image.new('RGBA',(30,28));d=ImageDraw.Draw(a)
    for x in(4,23):d.rectangle((x,8,x+2,27),fill=(110,72,48,255),outline=O)
    d.rectangle((0,4,29,20),fill=(166,116,72,255),outline=O)
    for x,y,w in((3,7,7),(12,6,6),(20,8,6),(12,13,8)):d.rectangle((x,y,x+w,y+5),fill=(250,238,206,255));d.line((x+1,y+2,x+w-1,y+2),fill=(150,120,100,255))
    d.polygon([(0,4),(15,-2),(29,4)],fill=(196,62,44,255),outline=O);return a
def ring():
    a=Image.new('RGBA',(48,34));d=ImageDraw.Draw(a);d.ellipse((0,2,47,33),fill=(96,86,112,255),outline=O);d.ellipse((4,4,43,29),fill=(150,140,168,255),outline=O);d.ellipse((9,7,38,26),fill=(58,48,96,255),outline=O)
    for x,y in((2,15),(43,15),(22,1),(22,29)):d.rectangle((x,y,x+3,y+3),fill=(120,236,250,255),outline=O)
    return a
c0=castle(4,0)
Z={}
fence=[]
Z['hub']=make('hub','plain',gr,f(bush+trees[:2]),.05,[(0,15),(25,15),(13,29),(4,0)],style='hub',plaza=7,builds=[(13,6,c0,3,2),(8,11,board(),2,1),(18,11,shop(4),3,2)],slots=[(13,15,4,3)])
Z['forest']=make('forest','forest',wood,f(trees+pine+bush),.15,[(25,15),(6,6),(8,24)],patch='plain')
Z['mine']=make('mine','mount',[mt(True),mt()],[mt()]+f(rock+ore),.13,[(0,15),(19,6),(18,24)])
Z['desert']=make('desert','desert',[mt(False,(196,150,96))]+f(rock),f(cact+rock+[t(54,19)]),.10,[(13,0),(5,20),(21,22)],road=((246,220,160),(236,206,142),(252,230,176)))
Z['swamp']=make('swamp','swamp',f(dead+pine),f(dead+[t(26,9)]+ore),.15,[(13,29),(6,8),(20,9)],patch='forest',road=((134,118,84),(120,104,74),(148,132,96)))
for i,(g,wl,inn,rd2) in enumerate((('plain',gr,f(trees+bush),ROAD),('plain',f(autumn+trees[:1]),f(autumn+bush),((214,196,176),(198,178,160),(226,210,192))),('snow',f(snowp),f(snowp),((196,200,216),(180,184,202),(212,216,228))))):
    Z['n%d'%i]=make('n%d'%i,g,wl,inn,.04,[(13,25)],style='n',plaza=6,road=rd2,builds=[(13,7,castle(i,1),3,2)],slots=[(6,15,3,2),(20,15,2,2),(13,24,4,2),(6,8,2,2),(20,8,2,2),(6,21,2,2),(20,21,2,2)])
bs=Image.new('RGBA',(48*10,48))
for i in range(5):bs.paste(shop(i),(i*48,0))
for i in range(3):s=castle(i,0);bs.paste(s,((5+i)*48+9,18))
bs.paste(board(),(8*48+9,20));bs.paste(ring(),(9*48,14));bs.save('/home/claude/game/art/build.png')
# 道具與怪物
R='/home/claude/assets/crawl/releases/Nov-2015/'
def ic(p):
    a=Image.open(R+p+'.png').convert('RGBA');o=Image.new('RGBA',(32,32));o.paste(a,((32-a.width)//2,(32-a.height)//2));return o
herb=t(28,9).resize((32,32),0)
I=[ic('item/misc/misc_stone'),herb,ic('item/armour/animal_skin1'),ic('item/misc/misc_crystal'),ic('mon/nonliving/fulminant_prism2'),ic('item/gold/10')]+[ic('item/weapon/'+x) for x in('short_sword1','long_sword1','falchion2','double_sword2','triple_sword3')]+[ic('item/armour/'+x) for x in('leather_armour1','ring_mail1','scale_mail1','plate1','gold_dragon_armour')]+[ic('item/potion/'+x) for x in('ruby','orange','brilliant_blue','golden','effervescent')]+[ic('item/food/'+x) for x in('bread_ration','meat_ration','fruit')]
M=['animals/jackal','animals/hog','animals/killer_bee','animals/black_bear','goblin','animals/redback','animals/bat','nonliving/iron_golem','animals/scorpion','undead/skeletal_warrior','nonliving/fire_elemental','manticore','animals/giant_frog','undead/bog_body','animals/mana_viper','dragons/hydra5']
bad=open('/home/claude/assets/crawl/TILES_UNDER_UNKNOWN_LICENSE.md').read()
for m in M:assert '- '+m.split('/')[-1]+'.png' not in bad,m
def sheet(l,p):
    s=Image.new('RGBA',(32*len(l),32))
    for i,a in enumerate(l):s.paste(a,(i*32,0))
    s.save(p)
sheet(I,'/home/claude/game/art/items.png');sheet([ic('mon/'+m) for m in M],'/home/claude/game/art/mobs.png')
json.dump(Z,open('zones.json','w'))
v=Image.new('RGB',(W*4,H*2+60),(60,60,60))
for i,k in enumerate(Z):v.paste(Image.open(f'/home/claude/game/art/z_{k}.png').convert('RGB'),(i%4*W,i//4*H))
v.paste(bs,(0,H*2+6),bs);x=Image.open('/home/claude/game/art/items.png');v.paste(x,(490,H*2+4),x);x=Image.open('/home/claude/game/art/mobs.png');v.paste(x,(490,H*2+30),x);v.save('/home/claude/z.png')
