# Checks the audio packs in a browser: every clip comes back byte-identical and decodes, nothing 404s,
# and the start screen, crate, Sammy, hologram shooter and stage 2 all load their audio from the packs.
#
#   python3 tools/test_audiopacks.py SITE_DIR [label]
#
# SITE_DIR is the folder to serve. To test what the artifact will hold, serve a copy without the packed
# originals (only audio/packs/, the four music files and the .mp4 feeds), so any loader that still asks
# for a loose clip shows up as a 404. Needs node_modules/three from `npm i three@0.170.0` in the repo.
import sys, os, json, time, hashlib, threading, http.server, functools
from playwright.sync_api import sync_playwright

SITE = os.path.abspath(sys.argv[1]); LABEL = sys.argv[2] if len(sys.argv) > 2 else 'test'
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NM = os.path.join(REPO, 'node_modules/three/')
PORT = 8800 + (abs(hash(SITE)) % 90)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()

reqs, bad, errs = [], [], []
def wait_for(pg, js, secs, step=1.0):
    t = time.time()
    while time.time() - t < secs:
        if pg.evaluate(js): return True
        time.sleep(step)
    return False

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
                           args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 1280, 'height': 760})
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type in ('error', 'warning') and 'audio' in m.text.lower() and errs.append(m.type + ': ' + m.text))
    pg.on('console', lambda m: m.type == 'error' and 'audio' not in m.text.lower() and errs.append('error: ' + m.text))
    pg.on('request', lambda r: '/audio/' in r.url and reqs.append(r.url.split(f':{PORT}/')[1]))
    pg.on('response', lambda r: r.status >= 400 and bad.append(f'{r.status} {r.url}'))
    pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(path=NM + r.request.url.split('three@0.170.0/')[1], content_type='text/javascript'))
    pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    pg.route('https://fonts.gstatic.com/**', lambda r: r.fulfill(body=b'', content_type='font/woff2'))

    t0 = time.time()
    pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='commit')
    pg.wait_for_selector('#go:not([disabled])', timeout=600000)
    print(f'[{LABEL}] start screen ready in {time.time() - t0:.0f}s')
    pg.evaluate("() => document.getElementById('go').click()")  # a Playwright click times out while SwiftShader is busy

    # start-up voices and sound effects: the game decodes them into voiceBuf once audio unlocks
    ok = wait_for(pg, "() => window.__k && Object.keys(__k.voiceBuf).length >= 168", 240)
    nvb = pg.evaluate("() => window.__k ? Object.keys(__k.voiceBuf).length : -1")
    print(f'[{LABEL}] start-up clips decoded by the game: {nvb}', 'OK' if ok else 'TIMED OUT')

    # Karen's thoughts: ask her to think one and check that it plays
    time.sleep(5)
    kar = pg.evaluate("""async () => { const k = __k; for (let i = 0; i < 40 && Object.keys(k.karBuf).length === 0; i++) { k.karenThink('start', { pri: 2 }); await new Promise(r => setTimeout(r, 500)); }
        return Object.keys(k.karBuf).length; }""")
    print(f"[{LABEL}] Karen's thought buffers decoded: {kar}")

    # the crate (Karen's record reviews), the salaryman, the hologram shooter, then stage 2
    pg.evaluate("() => __k.flipOpen()"); time.sleep(6); pg.evaluate("() => __k.flipClose()")
    pg.evaluate("() => __k.openGallery()"); time.sleep(20)
    gal = pg.evaluate("() => !!document.querySelector('#gal.on')")
    pg.evaluate("() => __k.closeGallery()"); time.sleep(2)
    try:
        pg.evaluate("() => __k.boardStorm()"); time.sleep(40)
        storm = pg.evaluate("() => !!(__k.STORM && __k.STORM.mod)")
    except Exception as e:
        storm = 'error: ' + str(e)[:200]
    print(f'[{LABEL}] gallery opened: {gal}; stage 2 module loaded: {storm}')

    # every packed clip, through the same reader the game uses: exact bytes and a clean decode
    ix_path = os.path.join(SITE, 'audio/packs/index.json')
    if os.path.exists(ix_path):
        ix = json.load(open(ix_path))
        res = pg.evaluate("""async urls => { const out = {}, ctx = new OfflineAudioContext(1, 1, 44100);
            const one = async u => { try { const ab = await globalThis.plAudio(u);
                const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', ab))].map(x => x.toString(16).padStart(2, '0')).join('');
                const buf = await ctx.decodeAudioData(ab.slice(0)); out[u] = [h, buf.duration]; } catch (e) { out[u] = ['ERR ' + e, 0]; } };
            for (let i = 0; i < urls.length; i += 30) await Promise.all(urls.slice(i, i + 30).map(one));
            return out; }""", list(ix['clips'].keys()))
        mism = [u for u, (h, d) in res.items() if h != hashlib.sha256(open(os.path.join(REPO, u), 'rb').read()).hexdigest()]
        nodec = [u for u, (h, d) in res.items() if not d > 0]
        print(f'[{LABEL}] packed clips checked in the browser: {len(res)}; byte mismatches: {len(mism)}; failed decodes: {len(nodec)}')
        for u in (mism + nodec)[:20]: print('   ', u, res[u])

    loose = sorted({u.split('?')[0] for u in reqs if u.endswith('.mp3') and not u.startswith('audio/packs/')})
    packs = [u for u in reqs if u.startswith('audio/packs/')]
    print(f'[{LABEL}] audio requests: {len(reqs)} in total; pack requests: {len(packs)} ({", ".join(sorted(set(p.split("/")[-1] for p in packs)))})')
    print(f'[{LABEL}] loose mp3 requests: {len(loose)}', loose if len(loose) < 12 else loose[:12] + ['...'])
    print(f'[{LABEL}] HTTP errors: {len(bad)}', bad[:10])
    print(f'[{LABEL}] console errors: {len(errs)}')
    for e in errs[:25]: print('   ', e[:300])
    b.close()
