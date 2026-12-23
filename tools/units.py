from PIL import Image,ImageDraw
R='/home/claude/assets/crawl/releases/Nov-2015/';P=R+'player/'
def L(*ps,off=(0,0)):
    im=Image.new('RGBA',(32,32))
    for p in ps:
        a=Image.open((R+p[1:] if p[0]=='@' else P+p)+'.png').convert('RGBA');t=Image.new('RGBA',(32,32));t.paste(a,((32-a.width)//2,(32-a.height)//2));im.alpha_composite(t)
    return im
def horse(c,barding=None,mane=(40,28,24)):
    im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);o=(18,14,18,255)
    dk=tuple(int(v*.68) for v in c);hi=tuple(min(255,int(v*1.25)) for v in c)
    def body(col,g):
        # facing left
        for r in [(9-g,15-g,25+g,22+g)]: d.rounded_rectangle(r,3,fill=col)
        d.polygon([(8-g,18+g),(5-g,9-g),(9,6-g),(13+g,9),(14+g,17)],fill=col)
        d.polygon([(8,6-g),(2-g,11),(2-g,13+g),(6,13+g),(9+g,11)],fill=col)
        d.rectangle((8,4-g,9+g,7),fill=col)
        for x,y2 in((9,29),(12,28),(20,28),(23,29)): d.rectangle((x-g,20,x+1+g,y2+g),fill=col)
        d.polygon([(25,15-g),(28+g,17),(28+g,25+g),(26-g,24)],fill=col)
    body(o,1);body(c+(255,),0)
    d.rectangle((12,20,13,28),fill=dk);d.rectangle((20,20,21,28),fill=dk);d.rectangle((9,21,25,22),fill=dk)
    d.line((10,15,24,15),fill=hi);d.line((3,11,6,9),fill=hi)
    m=mane+(255,);d.line((10,5,14,14),fill=m,width=2);d.polygon([(26,16),(28,18),(28,25),(26,23)],fill=m)
    d.point((5,10),fill=o)
    for x in(9,12,20,23): d.rectangle((x,28,x+1,29),fill=m)
    if barding:
        b=barding+(255,);b2=tuple(int(v*.7) for v in barding)+(255,)
        d.rectangle((9,15,25,23),fill=b);d.rectangle((9,22,25,23),fill=b2)
        for x in range(9,26,4): d.rectangle((x,24,x+1,24),fill=b)
        d.polygon([(6,9),(9,7),(12,10),(12,15),(9,16)],fill=b)
    return im
def rider(h,man,dy=-5):
    im=Image.new('RGBA',(32,38));top=man.crop((0,0,32,22))
    im.alpha_composite(h,(0,6));t=Image.new('RGBA',(32,38));t.alpha_composite(top.crop((0,0,28,22)),(4,0));im.alpha_composite(h.crop((0,0,11,22)),(0,6));im.alpha_composite(t);im.alpha_composite(h.crop((0,0,12,22)),(0,6));return im
def plain(i):
    o=Image.new('RGBA',(32,38));o.alpha_composite(i,(0,6));return o
S='base/shadow'
W=['base/human_m','legs/leg_armour02','boots/middle_gray']
U={}
U['w0']=plain(L(S,'cloak/blue',*W,'body/half_plate','gloves/glove_gray','head/fhelm_gray3','hand1/long_sword_slant','hand2/shield_knight_blue'))
wk=L('cloak/blue',*W,'body/bplate_metal1','head/helm_plume','hand1/lance','hand2/shield_kite1')
U['w1']=rider(horse((150,96,58),(52,92,176)),wk)
U['w2']=plain(L(S,'cloak/blue','base/human_m','legs/pants_brown','boots/middle_brown','body/leather_stud','head/hood_green','hand1/bow'))
E0=['base/human_m','legs/pants_black','boots/middle_brown3']
U['e0']=plain(L(S,*E0,'body/dragonarm_brown','head/iron_red','hand1/glaive'))
U['e1']=rider(horse((74,60,62),(168,44,38),(20,16,20)),L(*E0,'body/dragonsc_gold','cloak/red','head/fhelm_horn_yellow','hand1/halberd'))
U['e2']=plain(L(S,*E0,'body/robe_red_gold','head/straw','hand1/great_bow'))
T=['base/human_m','legs/skirt_white','boots/middle_gold']
U['t0']=plain(L(S,'cloak/yellow',*T,'body/dragonarm_white','head/full_gold','hand1/morningstar','hand2/lshield_gold'))
g=Image.new('RGBA',(32,38));g.alpha_composite(L('@mon/griffon'),(0,6));U['t1']=g
U['t2']=plain(L('halo/halo_player',S,'base/human_f','body/robe_white','hair/fem_yellow','hand1/rod_ruby'))
U['n0']=plain(L(S,'base/human_m','legs/pants_brown','boots/short_brown2','body/leather_short','hand1/hand_axe','hand2/buckler_round'))
U['n1']=rider(horse((190,170,140)),L('base/human_m','legs/pants_brown','body/animal_skin','head/bear','hand1/club'))
U['n2']=plain(L(S,'base/human_m','legs/pants_darkgreen','body/leather_green','head/hood_ybrown','hand1/bow_two'))
H=[
 L('cloak/blue','base/human_f','legs/leg_armour03','boots/blue_gold','body/armour_blue_gold','hair/fem_yellow','head/crown_gold1','hand1/long_sword_slant2'),
 L('cloak/red','base/human_m','legs/leg_armour01','body/plate_and_cloth','hair/brown1','beard/pj','hand1/great_sword_slant'),
 L('cloak/brown','base/human_f','legs/pants_darkgreen','boots/middle_brown','body/leather_green','hair/pigtail_red','head/feather_green','hand1/great_bow'),
 L('base/human_f','body/robe_red_gold','hair/fem_black','head/crown_gold2','hand1/d_glaive'),
 L('cloak/red','base/human_m','legs/pants_black','boots/middle_brown3','body/dragonsc_gold','head/fhelm_horn_yellow','hand1/halberd'),
 L('base/human_m','body/robe_black_gold','hair/elf_black','head/cap_black1','hand1/rod_brown'),
 L('halo/halo_player','cloak/yellow','base/human_m','body/robe_white2','hair/fem_white','head/crown_gold3','hand1/great_staff'),
 L('cloak/black','base/human_m','legs/leg_armour04','body/plate_black','head/hood_red','hand1/great_mace'),
 L('halo/halo_player','base/human_f','body/dress_white','hair/fem_white','head/band_yellow','hand1/rod_moon')]
order=['w0','w1','w2','e0','e1','e2','t0','t1','t2','n0','n1','n2']
sh=Image.new('RGBA',(32*12,38))
for i,k in enumerate(order): sh.paste(U[k],(i*32,0))
hs=Image.new('RGBA',(32*9,32))
for i,h in enumerate(H): hs.paste(h,(i*32,0))
sh.save('/home/claude/game/art/units.png');hs.save('/home/claude/game/art/heroes.png')
v=Image.new('RGB',(384*3,72*3),(80,110,80));a=sh.resize((1152,114),0);v.paste(a,(0,0),a);b=hs.resize((864,96),0);v.paste(b,(0,118),b);v.save('/home/claude/u.png')
