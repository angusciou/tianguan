import asyncio,subprocess,base64,io,json,sys
from PIL import Image
from playwright.async_api import async_playwright
OUT='/home/claude/game/art/';dec=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
def save(im,n,q=80): im.save(OUT+n+'.webp',quality=q,method=6,alpha_quality=88)
async def main():
    port=sys.argv[2];s=subprocess.Popen(['python3','-m','http.server',port],stdout=-3,stderr=-3);await asyncio.sleep(.6)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page();g.set_default_timeout(0);g.on('pageerror',lambda e:print('ERR',e))
        await g.goto(f'http://localhost:{port}/render.html');await g.wait_for_function('window.ok')
        S=lambda *a:g.evaluate('(a)=>sheet(...a)',list(a))
        part=sys.argv[1]
        if part=='look':
            for i in range(8): save(dec(await S('look',i,184,170,112,142,3)),f'h{i}');print('look',i,flush=True)
            for i in range(6): 
                im=dec(await S('npc',i,184,170,112,142,3));save(im,f'v{i}')
        if part=='mob':
            for i in (range(16) if len(sys.argv)<4 else map(int,sys.argv[3].split(','))):
                B=i in(3,7,11,15,23,28,32,36,40,44);
                if i==19: save(dec(await S('mob',i,600,470,300,322,5.4)),'m19',82);print('mob 19',flush=True);continue
                save(dec(await S('mob',i,*( (290,240,175,180,4) if B else (184,150,108,118,3)))),f'm{i}');print('mob',i,flush=True)
        if part=='prop':
            n=await g.evaluate('names');L=[]
            for k in n:
                w,h,ax,ay=(520,470,300,330) if k.startswith('castle') or k=='ruin' else (420,400,250,300)
                im=dec(await g.evaluate("([n,w,h,a,b])=>prop(n,w,h,a,b)",[k,w,h,ax,ay]));bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox();L.append((k,im.crop(bb),ax-bb[0],ay-bb[1]))
            L.sort(key=lambda t:-t[1].height);W=2048;x=y=H=0;M={};at=Image.new('RGBA',(W,4096))
            for k,im,ax,ay in L:
                if x+im.width+2>W:x=0;y+=H+2;H=0
                at.paste(im,(x,y));M[k]=[x,y,im.width,im.height,ax,ay];x+=im.width+2;H=max(H,im.height)
            save(at.crop((0,0,W,y+H)),'props',84);json.dump(M,open('props.json','w'));print('props',y+H,flush=True)
        await b.close()
    s.kill()
asyncio.run(main())
