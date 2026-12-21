import threading, http.server, functools, base64, json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8940),functools.partial(H,directory='/home/claude/scratch/bake')).serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto('http://127.0.0.1:8940/bake.html'); pg.wait_for_function('window.ready',timeout=60000)
    r=pg.evaluate('()=>bake(1024)')
    open('/home/claude/scratch/bake/baked.png','wb').write(base64.b64decode(r['png'].split(',')[1])); del r['png']; print(json.dumps(r), errs[:4]); b.close()
