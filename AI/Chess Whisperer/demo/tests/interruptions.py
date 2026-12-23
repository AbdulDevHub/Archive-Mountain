import sys
from urllib.parse import quote
from playwright.sync_api import sync_playwright as P
S,part=sys.argv[1:]; HOLD="[...document.querySelectorAll('#board button')].map(b=>b.dataset.holds).filter(h=>h.length>2).sort().join()"
def mv(g,*q):
    for s in q: g.evaluate(f"document.querySelector('#board [aria-label^=\"{s},\"]').click()")
with P() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11"]); L=[]
    def go(fen=""):
        g=b.new_page(viewport={"width":1000,"height":640}); g.set_default_timeout(6000); g.on("pageerror",lambda e:L.append(str(e)[:300])); g.goto("http://127.0.0.1:4192/index.html?speed=1.5"+("&fen="+quote(fen) if fen else "")); g.wait_for_function("!document.getElementById('new-white').disabled && window.lake",timeout=25000); g.wait_for_timeout(2300); return g
    same=lambda g:g.evaluate("lake.layout()==="+HOLD)
    if part=="1":
        g=go(); g.click("#hint"); g.wait_for_timeout(1200); mv(g,"e2","e4"); g.wait_for_selector("#tags span:not(.note-tag)",state="attached"); g.wait_for_timeout(250); g.click("#hint"); g.wait_for_timeout(200); g.click("#hint"); g.click("#hint"); g.wait_for_timeout(3500); print("hint off while thinking:",g.inner_text("#history").split(),g.inner_text("#status"),same(g))
        mv(g,"d2","d4"); g.wait_for_selector("#tags span:not(.note-tag)",state="attached"); g.wait_for_timeout(300); g.evaluate("document.getElementById('scene').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_timeout(3000)
        print("3D lost while thinking:",g.inner_text("#history").split(),g.inner_text("#status"),"flat now",g.evaluate("!document.body.classList.contains('lake')")); mv(g,"g1","f3"); g.wait_for_timeout(2500); print("still playable:",g.inner_text("#history").split()[-2:]); g.close()
    else:
        g=go("8/P6k/8/8/8/8/8/K7 w - - 0 1"); mv(g,"a7","a8"); g.wait_for_timeout(200); g.mouse.click(300,60); g.wait_for_timeout(200); print("tap outside cancels:",g.locator("#promotion").is_hidden())
        mv(g,"a7","a8"); g.click("#promotion button >> nth=0"); g.wait_for_timeout(120); g.click("#new-white"); g.wait_for_timeout(2500); print("new game mid-promotion:",same(g),g.evaluate("lake.count()")); g.close()
        g=go("6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1"); mv(g,"e1","e8"); g.wait_for_timeout(100); g.click("#new-white"); g.wait_for_timeout(2500); print("new game mid-mate:",same(g),"kings standing",g.evaluate("lake.fallen()")); g.close()
    print(L); b.close()
