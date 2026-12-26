import asyncio,subprocess,base64,io,json,sys
from PIL import Image
from playwright.async_api import async_playwright
dec=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
BIG={'dorm','pawn','smithy','tavern','moonhouse','lodge','chapel','tower','cabin','hut','shaft','adobe','fort','fort2','crypt','pavil'}
async def main():
    s=subprocess.Popen(['python3','-m','http.server','8377'],stdout=-3,stderr=-3);await asyncio.sleep(.6)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page();g.set_default_timeout(0);g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:print('C',m.text) if m.type=='error' else None)
        await g.goto('http://localhost:8377/r3.html');await g.wait_for_function('window.ok',timeout=20000)
        n=await g.evaluate('names');only=sys.argv[1].split(',') if len(sys.argv)>1 else None;L=[]
        for k in n:
            if only and k not in only:continue
            w,h,ax,ay=(660,640,390,490) if k in BIG else (420,400,250,300)
            im=dec(await g.evaluate("([n,w,h,a,b,s])=>propS(n,w,h,a,b,s)",[k,w,h,ax,ay,1.22 if k in BIG else 1]));bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox();L.append((k,im.crop(bb),ax-bb[0],ay-bb[1]))
        L.sort(key=lambda t:-t[1].height);W=2048;x=y=H=0;M={};at=Image.new('RGBA',(W,4096))
        for k,im,ax,ay in L:
            if x+im.width+2>W:x=0;y+=H+2;H=0
            at.paste(im,(x,y));M[k]=[x,y,im.width,im.height,ax,ay];x+=im.width+2;H=max(H,im.height)
        at=at.crop((0,0,W,y+H));json.dump(M,open('props3.json','w'));at.save('props3.png');print(len(L),at.size)
        bg=Image.new('RGBA',at.size,(90,110,80,255));bg.alpha_composite(at);bg.convert('RGB').save('look3.png');await b.close()
    s.kill()
asyncio.run(main())
