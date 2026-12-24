import os,re,sys
from PIL import Image,ImageDraw
R='/home/claude/assets/crawl/releases/';A=R+'Ancient/Oct-5-2010/item/';N=R+'Nov-2015/item/'
T={ # 每種 5 階
'axe':'weapon/hand_axe1 weapon/hand_axe2 weapon/hand_axe2#steel weapon/artefact/urand_arga weapon/artefact/spwpn_wrath_of_trog',
'dagger':'weapon/knife weapon/dagger weapon/orcish_dagger weapon/elven_dagger weapon/artefact/urand_spriggans_knife',
'bow':'weapon/ranged/bow1 weapon/ranged/bow2 weapon/ranged/longbow weapon/ranged/crossbow2 weapon/artefact/urand_storm_bow',
'staff':'weapon/quarterstaff staff/staff00 staff/staff05 staff/staff07 weapon/artefact/spwpn_staff_of_olgreb',
'mace':'weapon/club weapon/mace1 weapon/morningstar1 weapon/eveningstar1 weapon/artefact/urand_undeadhunter',
'light':'armour/leather_armour1 armour/animal_skin1 armour/orcish_leather_armor armour/elven_leather_armor armour/swamp_dragon_armour',
'robe':'armour/robe1 armour/robe2 armour/robe3 armour/artefact/urand_folly armour/artefact/urand_augmentation',
'helm':'armour/headgear/elven_leather_helm armour/headgear/helmet1_visored armour/headgear/helmet3 armour/headgear/helmet2_etched armour/headgear/helmet4_visor',
'hat':'armour/headgear/wizard_hat1 armour/headgear/wizard_hat2 armour/artefact/urand_pondering armour/artefact/urand_alchemist armour/artefact/urand_dragonmask',
'shield':'armour/shields/buckler1 armour/shields/shield3_round armour/shields/shield2_kite armour/shields/large_shield1 armour/shields/large_shield3',
'tome':'book/parchment book/leather book/metal_blue book/purple book/glittering',
'gloves':'armour/glove1 armour/glove2 armour/glove3 armour/glove4_gauntlets armour/artefact/urand_fencer',
'boots':'armour/boots1_brown armour/boots3_stripe armour/boots2_jackboots armour/boots4_green armour/artefact/urand_assassin',
'rstr':'RING/e03a2a/0 RING/e03a2a/1 RING/e03a2a/2 RING/e03a2a/3 RING/e03a2a/4',
'rdex':'RING/35c060/0 RING/35c060/1 RING/35c060/2 RING/35c060/3 RING/35c060/4',
'rint':'RING/4a7dff/0 RING/4a7dff/1 RING/4a7dff/2 RING/4a7dff/3 RING/4a7dff/4',
'alife':'amulet/bone_gray amulet/stone2_red amulet/celtic_red amulet/ring_red amulet/crystal_red',
'amana':'amulet/cylinder_gray amulet/stone2_blue amulet/celtic_blue amulet/cameo_blue amulet/crystal_white'}
bad=open('/home/claude/assets/crawl/TILES_UNDER_UNKNOWN_LICENSE.md').read()
O=[]
METAL=['7a4a28','b87333','b8c0c8','e8b838','fff0c0']
def h(c):return tuple(int(c[i:i+2],16) for i in(0,2,4))
def ring(c,i):
    im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);m=h(METAL[int(i)]);dk=tuple(int(x*.45) for x in m);lt=tuple(min(255,int(x*1.25)+20) for x in m);g=h(c)
    d.ellipse((7,12,25,28),outline=dk,width=4);d.ellipse((8,13,24,27),outline=m,width=2);d.arc((8,13,24,27),190,260,fill=lt,width=1)
    r=3+int(i)//2;d.polygon([(16,13+r-1),(16-r-1,10),(16,10-r-1),(16+r+1,10)],fill=tuple(int(x*.4) for x in g));d.polygon([(16,12+r-2),(16-r,10),(16,10-r),(16+r,10)],fill=g);d.point([(15,8),(14,9),(15,9)],fill=(255,255,255))
    return im
def load(p):
    if p.startswith('RING/'):return ring(*p.split('/')[1:])
    f,_,t=p.partition('#');im=Image.open(f).convert('RGBA')
    if t:
        px=im.load()
        for y in range(32):
            for x in range(32):
                r,g,b,a=px[x,y]
                if a and abs(r-b)<30:px[x,y]=(min(255,int(r*.75)),min(255,int(g*1.0)),min(255,int(b*1.35)+20),a)
    return im
for k,v in T.items():
    for q in v.split():
        if q.startswith('RING/'):O.append(q);continue
        n,_,tint=q.partition('#')
        p=next((d+n+'.png' for d in(A,N) if os.path.exists(d+n+'.png')),None);b=os.path.basename(n)+'.png'
        fl='MISSING' if not p else 'UNKNOWN' if re.search(r'(?<![\w-])'+re.escape(b),bad) else ''
        if fl:print(k,n,fl)
        O.append(p+('#'+tint if tint else '') if p else p)
# 補給品：破魔箭（自己畫）、元素符石、聖水、魔力藥
def arrow():
    im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
    d.line((5,27,24,8),fill=(40,24,12),width=4);d.line((5,27,24,8),fill=(176,124,66),width=2)
    d.polygon([(28,3),(19,6),(25,12)],fill=(20,60,90));d.polygon([(27,4),(21,7),(24,10)],fill=(120,230,255));d.point([(25,6),(26,5)],fill=(255,255,255))
    for x,y in((4,22),(6,20),(8,18)):d.line((x,y,x+4,y+4),fill=(200,60,60),width=2)
    for x,y in((9,28),(11,26),(13,24)):d.line((x,y,x-4,y-4),fill=(235,235,235),width=1)
    return im
EX=['misc/runes/rune_elven','misc/misc_phial','potion/brilliant_blue']
for n in EX:
    if re.search(r'(?<![\w-])'+re.escape(n.split('/')[-1])+r'\.png',bad):print(n,'UNKNOWN')
if 'go' in sys.argv:
    s=Image.new('RGBA',(32*(24+len(O)+4),32));s.paste(Image.open('/home/claude/game_v3/art/items.png').convert('RGBA'),(0,0))
    for i,p in enumerate(O):s.paste(load(p),((24+i)*32,0))
    for i,m in enumerate([arrow()]+[load(N+n+'.png') for n in EX]):s.paste(m,((24+len(O)+i)*32,0))
    s.save('/home/claude/game/art/items.png');print(s.size,os.path.getsize('/home/claude/game/art/items.png'))
s=Image.new('RGB',(5*72+110,18*68),(50,45,40));d=ImageDraw.Draw(s)
for i,p in enumerate(O):
    if p:
        t=load(p).resize((64,64),0);s.paste(t,(110+i%5*72,i//5*68),t)
    d.text((4,i//5*68+25),list(T)[i//5],fill='white')
s.save('/home/claude/build/icons.png')
