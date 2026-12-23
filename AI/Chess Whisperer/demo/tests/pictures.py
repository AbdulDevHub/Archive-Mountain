import sys
from playwright.sync_api import sync_playwright as P
from PIL import Image
S=sys.argv[1]
def mv(g,*q):
    for s in q: g.evaluate(f"document.querySelector('#board [aria-label^=\"{s},\"]').click()")
with P() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11"]); L=[]
    for n,w,h in(("a",1280,800),("b",390,844),("c",844,390)):
        g=b.new_page(viewport={"width":w,"height":h}); g.on("pageerror",lambda e:L.append(str(e)[:300])); g.goto("http://127.0.0.1:4192/index.html?speed=2"); g.wait_for_function("!document.getElementById('new-white').disabled && window.lake",timeout=25000); g.wait_for_timeout(2000)
        if n=="a": g.screenshot(path=S+"/v_a0.png"); print("panel",g.evaluate("(p=>[p.scrollHeight,p.clientHeight])(document.querySelector('.panel'))"))
        mv(g,"e2","e4"); g.wait_for_timeout(1750 if n=="a" else 1700); g.screenshot(path=f"{S}/v_{n}.png"); g.wait_for_timeout(2300)
        if n=="a": g.click("#hint"); g.wait_for_timeout(1000); mv(g,"g1","f3"); g.wait_for_timeout(3200); g.screenshot(path=S+"/v_h.png")
        print(n,g.evaluate("(()=>{const y=s=>lake.spotOf(s);return ['a8','b8','a7','a1','b1','a2'].map(s=>y(s).map(Math.round))})()")); g.close()
    print(L); b.close()
o=Image.new("RGB",(2568,1610+400),"#777")
for f,x,y in(("a0",0,0),("a",1288,0),("h",0,806),("b",1288,806),("c",1688,806)): o.paste(Image.open(f"{S}/v_{f}.png").convert("RGB"),(x,y))
o.crop((0,0,2568,1660)).save(S+"/V.png")
