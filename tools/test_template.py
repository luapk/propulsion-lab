import threading, http.server, functools, time
from playwright.sync_api import sync_playwright
ROOT="/home/claude/propulsion-lab"; NM="/home/claude/tt/node_modules/three/"; FN="/home/claude/tt/fonts/"
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a,**k:None
threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1",8807),h).serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":1280,"height":760}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
    pg.route("https://cdn.jsdelivr.net/**",lambda r:r.fulfill(path=NM+r.request.url.split("three@0.170.0/")[1],content_type="text/javascript"))
    pg.route("https://fonts.googleapis.com/**",lambda r:r.fulfill(path=FN+"fonts.css",content_type="text/css"))
    pg.route("https://fonts.gstatic.com/fs/**",lambda r:r.fulfill(path=FN+"node_modules/@fontsource/"+r.request.url.split("/fs/")[1],content_type="font/woff2"))
    pg.goto("http://127.0.0.1:8807/index.html")
    pg.wait_for_selector('#go:not([disabled])',timeout=300000); time.sleep(1)
    pg.click("#go",timeout=300000); time.sleep(16)
    print("ready",pg.evaluate("()=>[__k.DECK.ready, __k.DECK.C.toArray()]"))
