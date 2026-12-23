import sys,io
from urllib.parse import quote
from playwright.sync_api import sync_playwright as P
from PIL import Image
# One capture per kind of piece, filmed as a row of pictures each: rook, queen, pawn, king, then checkmate
S=sys.argv[1]; HOLD="[...document.querySelectorAll('#board button')].map(b=>b.dataset.holds).filter(h=>h.length>2).sort().join()"
CASES=[("r","4k3/pp3p2/8/3n4/8/8/PPP2PPP/3RK3 w - - 0 1","d1","d5",4.4),("q","4k3/pp3p2/8/3n4/8/5Q2/PPP2PPP/4K3 w - - 0 1","f3","d5",4.8),("p","4k3/pp3p2/8/3n4/4P3/8/PPP2PPP/4K3 w - - 0 1","e4","d5",4),("k","4k3/pp3p2/8/8/8/8/3n1PPP/4K3 w - - 0 1","e1","d2",4.2),("mate","6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1","d1","d8",6.4)]
def mv(g,*q):
    for s in q: g.evaluate(f"document.querySelector('#board [aria-label^=\"{s},\"]').click()")
with P() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11"]); L=[]; rows=[]
    for n,fen,a,c,secs in CASES:
        if len(sys.argv)>2 and n not in sys.argv[2]: continue
        g=b.new_page(viewport={"width":960,"height":560}); g.on("pageerror",lambda e:L.append(str(e)[:300])); g.goto("http://127.0.0.1:4197/index.html?speed=1&fen="+quote(fen)); g.wait_for_function("!document.getElementById('new-white').disabled && window.hill",timeout=25000); g.wait_for_timeout(900)
        t0=g.evaluate("performance.now()"); mv(g,a,c); F=[]
        while (t:=(g.evaluate("performance.now()")-t0)/1000)<secs: F.append((t,g.screenshot(type="jpeg",quality=75)))
        row=Image.new("RGB",(8*320,187))
        for i in range(8): row.paste(Image.open(io.BytesIO(min(F,key=lambda f:abs(f[0]-(.5+i*(secs-.6)/7)))[1])).resize((320,187)),(i*320,0))
        rows.append(row); g.wait_for_timeout(300); print(n,len(F),"frames",g.inner_text("#status"),"fallen",g.evaluate("hill.fallen()")); g.close()
    print(L); b.close()
o=Image.new("RGB",(2560,190*len(rows)))
for i,r in enumerate(rows): o.paste(r,(0,i*190))
o.save(S+"/battles.png")
