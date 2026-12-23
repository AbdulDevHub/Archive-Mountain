import sys
from urllib.parse import quote
from playwright.sync_api import sync_playwright as P
from PIL import Image
S=sys.argv[1]; HOLD="[...document.querySelectorAll('#board button')].map(b=>b.dataset.holds).filter(h=>h.length>2).sort().join()"
def mv(g,*q):
    for s in q: g.evaluate(f"document.querySelector('#board [aria-label^=\"{s},\"]').click()")
with P() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11"]); L=[]
    def go(fen,extra=""):
        g=b.new_page(viewport={"width":1100,"height":700}); g.on("pageerror",lambda e:L.append(str(e)[:300])); g.on("console",lambda m:m.type=="error" and L.append(m.text[:200])); g.goto("http://127.0.0.1:4192/index.html?speed=2&fen="+quote(fen)+extra); g.wait_for_function("!document.getElementById('new-white').disabled && window.lake",timeout=25000); g.set_default_timeout(4000); g.wait_for_timeout(1700); return g
    same=lambda g:g.evaluate("lake.layout()==="+HOLD)
    g=go("8/P6k/8/8/8/8/8/K7 w - - 0 1"); mv(g,"a7","a8"); g.wait_for_timeout(200); g.screenshot(path=S+"/r1.png"); g.keyboard.press("Escape"); print("cancel",g.locator("#promotion").is_hidden(),same(g))
    a,c=[g.evaluate(f"lake.spotOf('{s}')") for s in("a7","a8")]; g.mouse.move(*a); g.mouse.down(); g.mouse.move(*c,steps=5); g.mouse.up(); g.wait_for_timeout(200); g.keyboard.press("Escape"); g.wait_for_timeout(300); print("drag cancel",g.locator("#promotion").is_hidden(),same(g))
    print("state",g.evaluate("[document.querySelector(\".selected\")?.ariaLabel,document.getElementById(\"promotion\").hidden,document.getElementById(\"status\").textContent]")); mv(g,"a7","a8"); g.click("#promotion button >> nth=0"); g.wait_for_timeout(3500); print("promoted",same(g),"a8wq" in g.evaluate("lake.layout()")); g.click("#undo"); g.wait_for_timeout(1500); print("undone",same(g),g.evaluate("lake.layout()")); g.close()
    g=go("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1"); mv(g,"e5","d6"); g.wait_for_timeout(1500); print("en passant",same(g),g.evaluate("lake.layout()")); g.wait_for_timeout(1500)
    g.click("#undo"); g.wait_for_timeout(1300); print("undone",same(g),g.evaluate("lake.layout()"))
    for k in ("Tab",)*6: g.keyboard.press(k)
    g.evaluate("document.querySelector('#board [tabindex=\"0\"]').focus()"); [g.keyboard.press("ArrowDown") for _ in range(3)]; g.wait_for_timeout(300); g.screenshot(path=S+"/r2.png"); print("focus",g.evaluate("document.activeElement.ariaLabel")); g.close()
    g=go("6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1"); mv(g,"e1","e8"); g.wait_for_timeout(2600); g.screenshot(path=S+"/r3.png"); print(g.inner_text("#status")); g.click("#new-black"); g.wait_for_timeout(3200); print("new game",same(g)); g.screenshot(path=S+"/r4.png"); g.close(); print(L); b.close()
o=Image.new("RGB",(2208,1408),"#777")
for i in range(4): o.paste(Image.open(f"{S}/r{i+1}.png").convert("RGB"),((i%2)*1108,(i//2)*708))
o.save(S+"/rare.png")
