import sys
from urllib.parse import quote
from playwright.sync_api import sync_playwright as P
S,part=sys.argv[1:]; HOLD="[...document.querySelectorAll('#board button')].map(b=>b.dataset.holds).filter(h=>h.length>2).sort().join()"
def mv(g,*q):
    for s in q: g.evaluate(f"document.querySelector('#board [aria-label^=\"{s},\"]').click()")
with P() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11"]); L=[]
    def go(fen=""):
        g=b.new_page(viewport={"width":1000,"height":640}); g.set_default_timeout(6000); g.on("pageerror",lambda e:L.append(str(e)[:300])); g.goto("http://127.0.0.1:4197/index.html?speed=1.5"+("&fen="+quote(fen) if fen else "")); g.wait_for_function("!document.getElementById('new-white').disabled && window.hill",timeout=25000); g.wait_for_timeout(2300); return g
    same=lambda g:g.evaluate("hill.layout()==="+HOLD)
    if part=="1":
        g=go(); g.click("#hint"); g.wait_for_timeout(1200); mv(g,"e2","e4"); g.wait_for_selector("#tags span:not(.note-tag)",state="attached"); g.wait_for_timeout(250); g.click("#hint"); g.wait_for_timeout(200); g.click("#hint"); g.click("#hint"); g.wait_for_timeout(3500); print("hint off while thinking:",g.inner_text("#history").split(),g.inner_text("#status"),same(g))
        mv(g,"d2","d4"); g.wait_for_selector("#tags span:not(.note-tag)",state="attached"); g.wait_for_timeout(300); g.evaluate("document.getElementById('scene').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_timeout(3000)
        print("3D lost while thinking:",g.inner_text("#history").split(),g.inner_text("#status"),"flat now",g.evaluate("!document.body.classList.contains('hill')")); mv(g,"g1","f3"); g.wait_for_timeout(2500); print("still playable:",g.inner_text("#history").split()[-2:]); g.close()
    elif part=="2":
        g=go("8/P6k/8/8/8/8/8/K7 w - - 0 1"); mv(g,"a7","a8"); g.wait_for_timeout(200); g.mouse.click(300,60); g.wait_for_timeout(200); print("tap outside cancels:",g.locator("#promotion").is_hidden())
        mv(g,"a7","a8"); g.click("#promotion button >> nth=0"); g.wait_for_timeout(120); g.click("#new-white"); g.wait_for_timeout(2500); print("new game mid-promotion:",same(g),g.evaluate("hill.count()")); g.close()
        g=go("6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1"); mv(g,"e1","e8"); g.wait_for_timeout(100); g.click("#new-white"); g.wait_for_timeout(2500); print("new game mid-mate:",same(g),"kings standing",g.evaluate("hill.fallen()")); g.close()
    else: # in the middle of a battle
        FEN="4k3/pp3p2/8/3n4/4P3/8/PPP2PPP/4K3 w - - 0 1"; calm=lambda g:g.evaluate("!document.body.classList.contains('fight')")
        def fight(g): mv(g,"e4","d5"); g.wait_for_function("hill.fighting()"); g.wait_for_timeout(350)
        g=go(FEN); fight(g);  g.evaluate("document.getElementById('new-black').click()"); g.wait_for_timeout(2600); print("new game mid-battle:",same(g),g.evaluate("hill.count()"),calm(g)); g.close()
        g=go(FEN); fight(g); g.keyboard.press("Escape"); g.wait_for_timeout(100); print("skipped by key:",not g.evaluate("hill.fighting()"),same(g)); g.wait_for_function("document.getElementById('status').textContent.startsWith('Your')"); g.evaluate("document.getElementById('undo').click()"); g.wait_for_timeout(1500); print("undone:",same(g),g.evaluate("hill.count()")); g.close()
        g=go(FEN); a,c=[g.evaluate(f"hill.spotOf('{q}')") for q in("e4","d5")]; g.mouse.move(*a); g.mouse.down(); g.mouse.move(*c,steps=6); g.mouse.up(); g.wait_for_function("hill.fighting()"); g.wait_for_timeout(300); g.mouse.click(500,250); g.wait_for_timeout(150); print("dragged, skipped by click:",not g.evaluate("hill.fighting()"),same(g)); g.close()
        g=go(FEN); fight(g); g.evaluate("document.getElementById('scene').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_timeout(3500); print("3D lost mid-battle:",g.inner_text("#status"),calm(g),"flat",g.evaluate("!document.body.classList.contains('hill')")); g.screenshot(path=S+"/flat.png",full_page=True); g.close()
        FAR="4k3/3r4/8/8/8/8/8/3QK3 w - - 0 1"
        for how in ("carry","approach"): # a new game before the battle has really begun
            g=go(FAR); a,c=[g.evaluate(f"hill.spotOf('{q}')") for q in("d1","d7")]
            if how=="carry": g.mouse.move(*a); g.mouse.down(); g.mouse.move(*c,steps=6); g.mouse.up(); g.wait_for_timeout(40)
            else: mv(g,"d1","d7"); g.wait_for_timeout(200)
            g.evaluate("document.getElementById('new-white').click()"); g.wait_for_timeout(1800); print("new game during",how+":",same(g),g.evaluate("hill.count()"),calm(g)); g.close()
        # the model takes something, and you undo while it fights
        g=go("4k3/8/8/2p1p3/8/8/3P4/4K2R w K - 0 1"); g.select_option("#battles","full"); mv(g,"d2","d4"); g.wait_for_function("hill.fighting() || document.getElementById('status').textContent.startsWith('Your')",timeout=9000); g.wait_for_timeout(300); f=g.evaluate("hill.fighting()"); g.evaluate("document.getElementById('undo').click()"); g.wait_for_timeout(2500); print("undo during its battle:",f,same(g),g.evaluate("hill.count()"),calm(g)); g.close()
    print(L); b.close()
