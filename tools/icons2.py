import re,os,colorsys
from PIL import Image,ImageDraw
N='/home/claude/assets/crawl/releases/Nov-2015/item/'
bad=open('/home/claude/assets/crawl/TILES_UNDER_UNKNOWN_LICENSE.md').read()
A='weapon/artefact/';R='weapon/ranged/';U='armour/artefact/'
T=[
'weapon/spear1 weapon/spear2 weapon/spear3 %surand_guard %surand_crystal_spear'%(A,A),
'weapon/greatsword1 weapon/double_sword weapon/triple_sword weapon/greatsword3 %surand_jihad'%A,
'weapon/scythe1 weapon/scythe2 weapon/scythe3 %sspwpn_scythe_of_curses %surand_finisher'%(A,A),
'%shand_crossbow %shand_crossbow2 %shand_crossbow3 %sarbalest3 %surand_sniper'%(R,R,R,R,A),
'weapon/bullwhip weapon/bullwhip2 weapon/bullwhip3 %surand_snakebite %surand_punk'%(A,A),
'wand/gem_wood wand/gem_bronze wand/gem_silver wand/gem_gold wand/gem_ivory',
'rod/rod00 rod/rod05 rod/rod04 staff/staff01 %sspwpn_sceptre_of_asmodeus'%A,
'weapon/rapier1 weapon/rapier2 weapon/rapier3 %surand_katana %surand_arc_blade'%(A,A),
'armour/ring_mail2 armour/ring_mail3 armour/scale_mail2 %surand_orange_crystal %surand_maxwell'%(U,U),
'armour/cloak1_leather armour/cloak2 armour/cloak3 armour/cloak4 %surand_starlight'%U,
'armour/blue_dragon_scale_mail armour/ice_dragon_armour armour/mottled_dragon_armour armour/shadow_dragon_scale_mail armour/quicksilver_dragon_scale_mail',
'armour/headgear/helmet2 armour/headgear/helmet4 armour/headgear/helmet_art1 armour/headgear/helmet_art3 %surand_eternal_torment'%U,
'armour/headgear/hat1 armour/headgear/hat2 armour/headgear/hat3 armour/headgear/cap_jester %surand_dyrovepreva'%U,
'misc/misc_lamp_inert misc/misc_lamp misc/misc_lantern misc/misc_phantom_mirror misc/misc_orb',
'armour/shields/buckler2 armour/shields/buckler3 armour/shields/buckler_spriggan armour/shields/shield_dd_scion %surand_bullseye'%U,
'armour/glove4 armour/glove3 %surand_war armour/glove5 armour/glove4#g'%U,
'armour/glove1#p armour/glove2 armour/glove2#b armour/glove1#w armour/glove5#v',
'armour/boots1_brown#s armour/boots3_stripe#s armour/boots2_jackboots#b armour/boots4_green#r %surand_assassin#g'%U,
'armour/boots1_brown#c armour/boots3_stripe#w armour/boots2_jackboots#c armour/boots4_green#v %surand_assassin#c'%U,
'RING/f0a020/0 RING/f0a020/1 RING/f0a020/2 RING/f0a020/3 RING/f0a020/4',
'RING/c070ff/0 RING/c070ff/1 RING/c070ff/2 RING/c070ff/3 RING/c070ff/4',
'amulet/stone1_pink amulet/penta_orange amulet/face2 amulet/eye_magenta amulet/artefact/urand_bloodlust',
'amulet/stone2_green amulet/celtic_yellow amulet/penta_green amulet/artefact/urand_brooch_of_shielding amulet/artefact/urand_four_winds',
'amulet/crystal_green amulet/stone1_green amulet/eye_green amulet/face1_gold amulet/artefact/urand_air']
METAL=['7a4a28','b87333','b8c0c8','e8b838','fff0c0'];hx=lambda c:tuple(int(c[i:i+2],16) for i in(0,2,4))
def ring(c,i):
    im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);m=hx(METAL[int(i)]);dk=tuple(int(x*.45) for x in m);lt=tuple(min(255,int(x*1.25)+20) for x in m);g=hx(c)
    d.ellipse((7,12,25,28),outline=dk,width=4);d.ellipse((8,13,24,27),outline=m,width=2);d.arc((8,13,24,27),190,260,fill=lt,width=1)
    r=3+int(i)//2;d.polygon([(16,13+r-1),(16-r-1,10),(16,10-r-1),(16+r+1,10)],fill=tuple(int(x*.4) for x in g));d.polygon([(16,12+r-2),(16-r,10),(16,10-r),(16+r,10)],fill=g);d.point([(15,8),(14,9),(15,9)],fill=(255,255,255));return im
# 改色：色相、飽和、亮度
C={'s':(.58,.12,1.35),'g':(.12,.75,1.35),'b':(.6,.6,1.25),'r':(.0,.75,1.2),'c':(.5,.6,1.6),'w':(.1,.1,2.0),'v':(.77,.6,1.45),'p':(.8,.45,1.3)}
def load(p):
    if p.startswith('RING/'):return ring(*p.split('/')[1:])
    f,_,t=p.partition('#');b=os.path.basename(f)+'.png'
    if re.search(r'(?<![\w-])'+re.escape(b),bad):print('UNKNOWN LICENCE',f)
    im=Image.open(N+f+'.png').convert('RGBA')
    if t:
        H,S,V=C[t];px=im.load()
        for y in range(32):
            for x in range(32):
                r,g,b,a=px[x,y]
                if a>200:
                    h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255);q=colorsys.hsv_to_rgb(H,S*min(1,.4+s),min(1,v*V));px[x,y]=(*[int(c*255) for c in q],a)
    return im
old=Image.open('/home/claude/game_v22/art/items.png').convert('RGBA');L=[load(p) for t in T for p in t.split()];assert len(L)==120 and old.width==126*32
im=Image.new('RGBA',(old.width+32*len(L),32));im.paste(old,(0,0))
for i,a in enumerate(L):
    if a.size!=(32,32):print('size',a.size,i)
    im.paste(a,(old.width+i*32,0))
im.save('/home/claude/game/art/items.png');print(im.width//32,os.path.getsize('/home/claude/game_v22/art/items.png'),os.path.getsize('/home/claude/game/art/items.png'))
o=Image.new('RGB',(5*52*4,6*62),(60,66,80));d=ImageDraw.Draw(o)
for k,a in enumerate(L):
    t=k//5;x=(t%4)*260+k%5*50;y=t//4*62;b=a.resize((48,48),0);o.paste(b,(x,y),b);k%5==0 and d.text((x+2,y+49),str(t),fill='yellow')
o.save('/tmp/new.png')
