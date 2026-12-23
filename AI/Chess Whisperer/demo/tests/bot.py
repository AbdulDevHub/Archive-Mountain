import sys,time,random
from playwright.sync_api import sync_playwright as P
S,color,secs=sys.argv[1],sys.argv[2],int(sys.argv[3]); extra=sys.argv[4] if len(sys.argv)>4 else ""
random.seed(color+extra)
HOLD="[...document.querySelectorAll('#board button')].map(b=>b.dataset.holds).filter(h=>h.length>2).sort().join()"
with P() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11"]); g=b.new_page(viewport={"width":1000,"height":640}); L=[]
    g.on("pageerror",lambda e:L.append(str(e)[:300])); g.on("console",lambda m:m.type=="error" and L.append(m.text[:300]))
    g.goto("http://127.0.0.1:4197/index.html?speed=8"+extra); g.wait_for_function("!document.getElementById('new-white').disabled && (window.hill||location.search.includes('flat'))",timeout=25000)
    if color=="b": g.click("#new-black")
    t0=time.time(); st=dict(moves=0,bad=0,undo=0,promo=0,castle=0,hint=0); shot=0
    while time.time()-t0<secs:
        s=g.inner_text("#status")
        if "win" in s or "draw" in s: break
        if not s.startswith("Your move"): g.wait_for_timeout(60); continue
        g.wait_for_timeout(180)
        if not extra:
            a,c=g.evaluate("[hill.layout(),"+HOLD+"]")
            if a!=c:
                g.wait_for_timeout(500); a,c=g.evaluate("[hill.layout(),"+HOLD+"]")
                if a!=c: st["bad"]+=1; print("MISMATCH",set(a.split(","))^set(c.split(",")))
        r=random.random()
        if r<.05 and g.locator("#undo:enabled").count(): g.click("#undo"); st["undo"]+=1; g.wait_for_timeout(250); continue
        if r<.1: g.click("#hint"); st["hint"]+=1
        M=g.evaluate("""()=>{const B=[...document.querySelectorAll('#board button')];const own=B.filter(b=>b.classList.contains('movable'));own.sort(()=>Math.random()-.5);let best=null;
          for(const o of own){o.click();const T=B.filter(b=>b.classList.contains('target'));const cap=T.filter(b=>b.classList.contains('occupied'));const c=(cap[0]||T[Math.floor(Math.random()*T.length)]);if(c&&(!best||cap[0])){best=[B.indexOf(o),B.indexOf(c)];if(cap[0])break}if(document.querySelector('.square.selected'))o.click()}
          if(!best)return null;if(!B[best[0]].classList.contains('selected'))B[best[0]].click();const n=B[best[0]].ariaLabel;B[best[1]].click();return n}""")
        if g.locator("#promotion:not([hidden])").count(): g.click("#promotion button >> nth=%d"%random.randrange(4)); st["promo"]+=1
        st["moves"]+=1; g.wait_for_timeout(80)
    h=g.inner_text("#history"); st["castle"]=h.count("O-O"); g.wait_for_timeout(900)
    if not extra: st["same"]=g.evaluate("hill.layout()==="+HOLD); g.screenshot(path=f"{S}/bot_{color}.png")
    print(color,extra,st,g.inner_text("#status"),L[:4]); b.close()
