/* Controller support (Paul, 25 Dec): play it on the TV with a PlayStation pad.
   Nothing here runs until a pad is used. The first button or stick on the pad turns pad mode on: the on-screen prompts change to the pad's
   buttons. A real key or a real mouse move turns it off again and every prompt goes back to how it was.
   It works by pressing the game's own keys and moving its own pointer, so the keyboard and mouse game is untouched.
   K: ctx() the screen we are on, stick, cam, orbit(d) swings the camera itself round Rio, stormMode(), keypad(which) the keys on screen, slipReady(), panel(id, open), cheat(), puzzleReady() */
export function makePad(K) {
  const P = { on: false, seen: false, ps: true, cur: { x: innerWidth / 2, y: innerHeight / 2 }, sel: 0, last: '', down: new Map() };
  const B = { x: 0, o: 1, sq: 2, tri: 3, l1: 4, r1: 5, l2: 6, r2: 7, share: 8, opt: 9, l3: 10, r3: 11, up: 12, dn: 13, lt: 14, rt: 15 };
  const LOOK = P.look = { yaw: 1.75, pitch: .85 }; P.vx = P.vy = P.wm = P.ha = 0; /* camera speed at full tilt, radians a second (was 2.9 and 1.5) */
  const $ = s => document.querySelector(s);
  /* ---- pressing keys and moving the pointer ---- */
  const CODE = { ' ': 'Space', escape: 'Escape', enter: 'Enter', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', shift: 'ShiftLeft' };
  const NAME = { escape: 'Escape', enter: 'Enter', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', shift: 'Shift' };
  const send = (type, k) => document.body.dispatchEvent(new KeyboardEvent(type, { key: NAME[k] || k, code: CODE[k] || (/^[a-z]$/.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : ''), bubbles: true, cancelable: true }));
  const tap = k => { send('keydown', k); send('keyup', k); };
  const hold = (k, v) => { if (v && !P.down.has(k)) { P.down.set(k, 1); send('keydown', k); } else if (!v && P.down.has(k)) { P.down.delete(k); send('keyup', k); } };
  const ptr = (type, button = 0) => { document.body.dispatchEvent(new PointerEvent(type, { clientX: P.cur.x, clientY: P.cur.y, button, pointerId: 77, bubbles: true, cancelable: true })); };
  let lifted = null, orb = false; const release = () => { for (const k of [...P.down.keys()]) hold(k, false); if (lifted || orb) ptr('pointerup'); lifted = null; orb = false; K.stick.id = null; K.stick.x = K.stick.y = 0; P.vx = P.vy = P.wm = 0; P.run = false; };
  /* ---- the ring that shows where the pad is pointing ---- */
  const css = document.createElement('style'); css.textContent = `#padring{position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:2.5px solid #ffe14d;box-shadow:0 0 14px #ffe14d99,inset 0 0 10px #ffe14d55;z-index:9998;pointer-events:none;display:none}
#padring.dot{width:20px;height:20px;margin:-10px 0 0 -10px}
body.pad{cursor:none}body.pad .padsel{outline:3px solid #ffe14d!important;outline-offset:2px;box-shadow:0 0 18px #ffe14d88!important}
body.pad #keys .k[data-k=r],body.pad #keys .k[data-k=m],body.pad #keys .k[data-k=n],body.pad #keys .k[data-k=h],body.pad #keys .k[data-k=g]{display:none}
#padnote{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:9999;padding:11px 20px;border-radius:999px;background:#0b0b14e6;color:#ffe14d;font:600 14px/1.3 Orbitron,system-ui,sans-serif;letter-spacing:.08em;opacity:0;transition:opacity .3s;pointer-events:none;text-align:center}#padnote.on{opacity:1}`; document.head.appendChild(css);
  const ring = document.createElement('div'); ring.id = 'padring'; const note = document.createElement('div'); note.id = 'padnote'; document.body.append(ring, note);
  const say = (t, ms = 3200) => { note.textContent = t; note.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => note.classList.remove('on'), ms); };
  const ringAt = (x, y, dot) => { ring.style.display = 'block'; ring.className = dot ? 'dot' : ''; ring.style.transform = `translate(${x}px,${y}px)`; };
  /* ---- prompts ---- */
  const G = () => P.ps ? { x: '✕', o: '○', sq: '□', tri: '△', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', opt: 'OPTIONS', share: 'SHARE', r3: 'R3' } : { x: 'A', o: 'B', sq: 'X', tri: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', opt: 'MENU', share: 'VIEW', r3: 'R3' };
  const label = (el, t) => { const g = G(), k = t.trim().toUpperCase(), inn = s => el.closest(s);
    if (inn('#keys')) return { WASD: 'L STICK', SHIFT: 'FULL TILT', J: g.sq, K: g.tri, L: g.o, 1: '↑', 2: '→', 3: '↓', 4: '←', 5: g.l1, 6: g.r1, E: g.x, C: g.share, I: g.opt, O: g.r3, DRAG: 'R STICK' }[k];
    if (inn('#swimhelp') || inn('#pickp') || el.classList.contains('lz')) return { 'W A S D': 'L STICK', SHIFT: 'FULL TILT', Q: g.l2, SPACE: g.r2, E: g.x }[k];
    if (inn('#sprayui')) return { 'HOLD CLICK': g.r2, SHIFT: g.l2, '1-5': g.l1 + ' ' + g.r1, '← →': 'D-PAD', F: g.tri, Z: g.sq, X: g.share, ESC: g.o }[k];
    if (inn('#storm')) return { '← → ↑ ↓': 'L STICK', MOUSE: 'R STICK', 'CLICK / SPACE': g.r2, ESC: g.opt }[k];
    if (inn('#pz')) return { DRAG: 'L STICK + ' + g.x, WHEEL: g.l2 + ' ' + g.r2, 'A D': g.l1 + ' ' + g.r1, 'RIGHT-DRAG': 'R STICK', ESC: g.opt }[k];
    if (inn('#arckeys')) return { 'A D': 'D-PAD', SPACE: g.x, J: g.sq, K: g.tri, S: '↓', ESC: g.opt }[k]; if (inn('#arcx')) return g.opt; if (inn('#opts') || inn('#talko')) return null; if (inn('#cineskip')) return g.o;
    return { E: g.x, ESC: g.o, SPACE: g.x, V: g.l2, I: g.opt, C: g.share, O: g.r3, '← →': 'D-PAD', CLICK: g.x, N: null }[k]; };
  /* prompts that are plain sentences rather than keys */
  const TXT = [['#galmsg i', /Arrow keys to run/g, () => 'Left stick to run'], ['#kosub', /Press R to/g, () => `Press ${G().x} to`], ['.galhint', /Move: arrows or WASD.*Leave: Esc/g, () => `Move: left stick · Aim: right stick · Fire: ${G().r2} · Leave: ${G().opt}`], ['#galsch b', /^ESC/g, () => G().o], ['#schv b,#schv span', /\bESC\b/g, () => G().o],
    ['#vkp .hint', /TYPE OR TAP · ESC TO STEP AWAY/g, () => `D-PAD AND ${G().x} · ${G().o} TO STEP AWAY`], ['#ppk span', /TYPE OR CLICK THE KEYS/g, () => `D-PAD AND ${G().x}`], ['#ppk span', /# DIALS · \* CLEARS · ESC HANGS UP/g, () => `${G().tri} DIALS · ${G().sq} CLEARS · ${G().o} HANGS UP`],
    ['#pz .toast', /\(A or D\)/g, () => `(${G().l1} or ${G().r1})`], ['#pz .act span', /· E$/g, () => '· ' + G().x], ['#invinfo span,#invvd', /Press V /g, () => `Press ${G().l2} `], ['#invvo', /^(OPEN THE BOX|CLOSE)/g, () => G().sq + '  $1'], ['button.skip', /SKIP · ESC/g, () => 'SKIP · ' + G().o]];
  const was = new Map(); let lastLab = 0;
  const swap = (el, to) => { if (to == null || el.textContent === to) return; was.set(el, { from: el.textContent, to }); el.textContent = to; };
  const relabel = () => { lastLab = performance.now(); for (const [el] of was) if (!el.isConnected) was.delete(el);
    document.querySelectorAll('kbd').forEach(el => { const w = was.get(el); if (w && w.to === el.textContent) return; swap(el, label(el, el.textContent)); });
    for (const [s, re, f] of TXT) document.querySelectorAll(s).forEach(el => { if (el.childElementCount) return; const w = was.get(el), t = el.textContent; if (w && w.to === t) return; re.lastIndex = 0; if (re.test(t)) { re.lastIndex = 0; swap(el, t.replace(re, f())); } }); };
  const unlabel = () => { for (const [el, w] of was) if (el.isConnected && el.textContent === w.to) el.textContent = w.from; was.clear(); };
  const setOn = v => { if (P.on === v) return; P.on = v; window.__padOn = v; document.body.classList.toggle('pad', v); if (v) { P.x0 = null; relabel(); if (!P.seen) { P.seen = true; say('CONTROLLER ON'); } } else { release(); ring.style.display = 'none'; clearSel(); unlabel(); } };
  /* ---- choosing from a list of buttons on the page ---- */
  let selEl = null; const clearSel = () => { if (selEl) selEl.classList.remove('padsel'); selEl = null; };
  const list = (q, dx, dy, cols = 1) => { const L = [...document.querySelectorAll(q)].filter(b => !b.disabled && b.offsetParent !== null); if (!L.length) { clearSel(); return null; } let i = L.indexOf(selEl); if (i < 0) i = 0; else { const d = dx + dy * cols; if (d) i = (i + d + L.length) % L.length; } if (L[i] !== selEl) { clearSel(); selEl = L[i]; selEl.classList.add('padsel'); if (selEl.onmouseenter) selEl.onmouseenter(); } return selEl; };
  /* ---- the 3D keypads: the pad walks from key to key ---- */
  let kv = '5'; const keypad = (w, dx, dy) => { const L = K.keypad(w); if (!L.length) return null; let c = L.find(q => q.v === kv) || L[0];
    if (dx || dy) { let best = null, bs = 1e9; for (const q of L) { if (q === c) continue; const x = q.x - c.x, y = q.y - c.y, along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (along < 6 || off > along * .8) continue; const s = along + off * 2; if (s < bs) { bs = s; best = q; } } if (best) c = best; } kv = c.v; ringAt(c.x, c.y); return c; };
  /* ---- one frame ---- */
  const prev = [], rep = {}; let t0 = 0, dirWas = { x: 0, y: 0 }, fireT = 0, looping = false;
  const dz = (x, y) => { const l = Math.hypot(x, y), k = l < .16 ? 0 : Math.min(1, (l - .16) / .78) / l; return [x * k, y * k]; };
  const find = () => { try { return [...navigator.getGamepads()].find(g => g && g.connected && g.mapping === 'standard') || [...navigator.getGamepads()].find(g => g && g.connected && g.buttons.length > 9); } catch (e) { return null; } };
  const frame = ts => { requestAnimationFrame(frame); const now = ts || performance.now(), dt = Math.max(0, Math.min(.05, (now - t0) / 1000)); t0 = now; const g = find(); if (!g) { if (P.on) setOn(false); return; } step(g, now, dt); };
  const step = (g, now, dt) => { const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)), hit = {}; for (const n in B) { const v = b(B[n]); hit[n] = v && !prev[B[n]]; prev[B[n]] = v; }
    const [lx, ly] = dz(g.axes[0] || 0, g.axes[1] || 0), [rx, ry] = dz(g.axes[2] || 0, g.axes[3] || 0);
    if (!P.on) { if (!Object.values(hit).some(Boolean) && Math.hypot(lx, ly) < .5 && Math.hypot(rx, ry) < .5) return; P.ps = !/xbox|045e|xinput|microsoft/i.test(g.id); setOn(true); }
    if (now - lastLab > 250) relabel();
    const c = K.ctx(); if (c !== P.last) { release(); clearSel(); ring.style.display = 'none'; P.last = c; kv = '5'; if (c === 'run' || c === 'storm' || c === 'puzzle' || c === 'spray') P.cur = { x: innerWidth / 2, y: innerHeight * .45 }; }
    /* d-pad or left stick as a menu direction, repeating while held */
    const sx = Math.abs(lx) > .6 && Math.abs(lx) > Math.abs(ly) ? Math.sign(lx) : 0, sy = Math.abs(ly) > .6 && !sx ? Math.sign(ly) : 0;
    const dirs = (dx, dy) => { const o = { x: 0, y: 0 }; if (dx !== dirWas.x || dy !== dirWas.y) { o.x = dx; o.y = dy; rep.at = now + 380; rep.n = 0; } else if ((dx || dy) && ++rep.n > 8 && now > rep.at) { o.x = dx; o.y = dy; rep.at = now + 130; } dirWas = { x: dx, y: dy }; return o; };
    const dpx = (b(B.rt) ? 1 : 0) - (b(B.lt) ? 1 : 0), dpy = (b(B.dn) ? 1 : 0) - (b(B.up) ? 1 : 0);
    const menu = () => dirs(dpx || sx, dpy || sy), aim = s => { P.cur.x = Math.max(4, Math.min(innerWidth - 4, P.cur.x + rx * Math.abs(rx) ** .6 * s * dt)); P.cur.y = Math.max(4, Math.min(innerHeight - 4, P.cur.y + ry * Math.abs(ry) ** .6 * s * dt)); if (rx || ry) ptr('pointermove'); };
    /* the sticks are eased, not raw (Paul, 25 Dec: 'jerky, a bit quick, erratic'): a slower top speed, a gentle start for small pushes, a sideways push that doesn't also
       tip the camera, and the camera swings round her with the stick instead of cutting across to catch up. Running has a margin, so near full tilt she doesn't flick between a walk and a run */
    /* her heading: a real stick wobbles a few degrees all the time, where the keys give eight clean directions. So a push within 6 degrees of one of those eight counts as exactly it (the rest is stretched to
       fill the gap, nothing jumps), and the direction and the push are eased apart from each other, so swinging from left to right turns her round in an arc */
    const walk = () => { const m = Math.hypot(lx, ly); P.run = m > (P.run ? .72 : .93); const want = !m ? 0 : P.run ? 1 : Math.min(m, .9);
      if (m) { const Q = Math.PI / 4, G6 = .105, a0 = Math.atan2(ly, lx), n = Math.round(a0 / Q) * Q, d0 = a0 - n, a = n + Math.sign(d0) * Math.max(0, Math.abs(d0) - G6) * (Q / 2) / (Q / 2 - G6); let d = a - P.ha; d = Math.atan2(Math.sin(d), Math.cos(d)); P.ha += P.wm < .08 || Math.abs(d) > 2.6 ? d : d * (1 - Math.exp(-dt / (P.run ? .075 : .055))); }
      P.wm += (want - P.wm) * (1 - Math.exp(-dt / .05)); if (!m && P.wm < .05) P.wm = 0; const k = P.run ? Math.max(P.wm, .925) : Math.min(P.wm, .9); K.stick.x = Math.cos(P.ha) * k; K.stick.y = Math.sin(P.ha) * k; if (!k) K.stick.x = K.stick.y = 0; };
    const look = () => { const ax = Math.abs(rx), ay = Math.abs(ry), cx = ax < ay * .35 ? 0 : rx, cy = ay < ax * .35 ? 0 : ry, tx = -cx * Math.abs(cx) ** .8 * LOOK.yaw, ty = cy * Math.abs(cy) ** .8 * LOOK.pitch;
      P.vx += (tx - P.vx) * (1 - Math.exp(-dt / (Math.abs(tx) > Math.abs(P.vx) ? .13 : .08))); P.vy += (ty - P.vy) * (1 - Math.exp(-dt / (Math.abs(ty) > Math.abs(P.vy) ? .13 : .08))); if (!tx && Math.abs(P.vx) < .004) P.vx = 0; if (!ty && Math.abs(P.vy) < .004) P.vy = 0;
      const dy = P.vx * dt, p0 = K.cam.pitch; if (dy) { K.cam.yaw += dy; K.orbit(dy); } if (P.vy) K.cam.pitch = Math.max(.05, Math.min(1.1, p0 + P.vy * dt)); };
    if (c === 'gate') { if (hit.x || hit.opt) { const go = $('#go'), ua = navigator.userActivation; if (go && !go.disabled) { if (ua && !ua.hasBeenActive) say('ONE CLICK WITH THE MOUSE TO START · THEN PUT YOUR FEET UP', 6000); else go.click(); } } return; }
    if (c === 'none') return;
    if (c === 'film') { if (hit.o || hit.opt) tap('escape'); return; }
    if (c === 'space') { if (hit.x || hit.o) tap(' '); return; }
    if (c === 'pond') { if (hit.o) tap('escape'); else if (hit.x) { const q = $('.ask .go') || $('button.go:not(#go)'); if (q && q.offsetParent !== null) q.click(); } return; }
    if (c === 'spray') { /* the can: left stick points it (the right one too, slower), R2 or X sprays */ const steady = b(B.l2), s = innerWidth * .5 * (window.__spraySp || 1) * (steady ? .3 : 1), f = s * .4, px = lx * Math.abs(lx) ** .7 * s + rx * f, py = ly * Math.abs(ly) ** .7 * s + ry * f, ease = (v, t) => v + (t - v) * (1 - Math.exp(-dt / (Math.abs(t) < Math.abs(v) ? .012 : .04))); /* it stops when the stick does: no gliding on */ P.sx = ease(P.sx || 0, px); P.sy = ease(P.sy || 0, py); if (!px && Math.abs(P.sx) < 6) P.sx = 0; if (!py && Math.abs(P.sy) < 6) P.sy = 0;
      P.cur.x = Math.max(4, Math.min(innerWidth - 4, P.cur.x + P.sx * dt)); P.cur.y = Math.max(4, Math.min(innerHeight - 4, P.cur.y + P.sy * dt)); ptr('pointermove');
      const on = b(B.r2) || b(B.x); if (on && !lifted) { lifted = true; ptr('pointerdown'); } else if (!on && lifted) { lifted = null; ptr('pointerup'); }
      const m = dirs(dpx, dpy); if (m.x) tap(m.x > 0 ? 'arrowright' : 'arrowleft'); if (hit.l1) tap('q'); if (hit.r1) tap('w'); if (hit.tri) tap('f'); if (hit.sq) tap('z'); if (hit.share) tap('x'); if (hit.o || hit.opt) tap('escape'); return; }
    if (c === 'talk') { if (hit.x) tap(' '); else if (hit.o) tap('escape'); return; }
    if (c === 'pick') { const m = menu(), el = list('#talko button', 0, m.y || m.x); if (hit.x && el) el.click(); return; }
    if (c === 'card') { if (hit.sq) { const v = $('#invvo'); if (v && v.offsetParent !== null) { v.click(); return; } } if (hit.x || hit.o) tap('escape'); return; }
    if (c === 'flip') { const m = menu(); if (m.x || m.y) tap(m.x + m.y > 0 ? 'arrowright' : 'arrowleft'); if (hit.x && K.slipReady()) tap('e'); if (hit.o) tap('escape'); return; }
    if (c === 'rec') { const m = menu(); if (m.x) tap(m.x > 0 ? 'arrowright' : 'arrowleft'); if (hit.x) tap('enter'); if (hit.o) tap('escape'); return; }
    if (c === 'arcade') { hold('arrowleft', dpx < 0 || lx < -.4); hold('arrowright', dpx > 0 || lx > .4); hold('arrowdown', dpy > 0 || ly > .55); hold('arrowup', dpy < 0 || ly < -.6); hold(' ', b(B.x)); hold('j', b(B.sq) || b(B.r1)); hold('k', b(B.tri) || b(B.o)); if (hit.share) tap('c'); if (hit.opt) tap('escape'); return; }
    if (c === 'phone' || c === 'vend') { if (hit.opt && c === 'phone') { K.panel('invp', !K.panelOpen('invp')); clearSel(); } if (c === 'phone' && K.panelOpen('invp') && document.querySelector('#invgrid .slot.full')) { ring.style.display = 'none'; const m = menu(), el = list('#invgrid .slot.full', m.x, m.y, 4); if (hit.x && el) el.click(); if (hit.o) { K.panel('invp', false); clearSel(); } return; }
      const m = menu(), k = keypad(c, m.x, m.y); if (hit.x && k) tap(k.v); if (hit.sq) tap('*'); if (hit.tri) tap('#'); if (hit.o) tap('escape'); return; }
    if (c === 'run') { hold('a', dpx < 0 || lx < -.35); hold('d', dpx > 0 || lx > .35); hold('w', dpy < 0 || ly < -.35); hold('s', dpy > 0 || ly > .35); aim(innerWidth * .85); if (b(B.r2) || b(B.x)) { if (now > fireT) { fireT = now + 170; tap(' '); } } else fireT = 0; if (hit.opt) tap('escape'); return; }
    if (c === 'clear') { if (hit.x) tap('b'); if (hit.tri) { const s = $('#galsch'); if (s && s.offsetParent !== null) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } if (hit.opt) tap('escape'); return; }
    if (c === 'storm') { const m = K.stormMode(); if (m === 'fly') { hold('arrowleft', dpx < 0 || lx < -.35); hold('arrowright', dpx > 0 || lx > .35); hold('arrowup', dpy < 0 || ly < -.35); hold('arrowdown', dpy > 0 || ly > .35); hold(' ', b(B.r2) || b(B.x)); aim(innerWidth * .9); } else { release(); if (m === 'bridge') { const q = menu(); if (q.x) tap(q.x > 0 ? 'arrowright' : 'arrowleft'); if (hit.x) tap('enter'); } else if (m === 'cine' && hit.o) tap('escape'); } if (hit.opt) tap('escape'); return; }
    if (c === 'puzzle') { if (K.puzzleReady()) { ring.style.display = 'none'; if (hit.x) tap('e'); if (hit.opt) tap('escape'); return; } const s = innerWidth * .55; P.cur.x = Math.max(4, Math.min(innerWidth - 4, P.cur.x + lx * s * dt)); P.cur.y = Math.max(4, Math.min(innerHeight - 4, P.cur.y + ly * s * dt)); ringAt(P.cur.x, P.cur.y, true);
      if (hit.x && !orb) { lifted = true; ptr('pointerdown'); } else if (lifted && !b(B.x)) { lifted = null; ptr('pointerup'); }
      if (!lifted && (rx || ry)) { const keep = { ...P.cur }; P.orb = orb ? P.orb : { x: innerWidth / 2, y: innerHeight / 2 }; if (!orb) { P.cur = { ...P.orb }; ptr('pointerdown', 2); orb = true; } P.orb.x -= rx * 420 * dt; P.orb.y += ry * 420 * dt; P.cur = { ...P.orb }; ptr('pointermove'); P.cur = keep; } else { if (orb) { orb = false; ptr('pointerup', 2); } if (lx || ly) ptr('pointermove'); }
      if (hit.l1) tap('a'); if (hit.r1) tap('d'); const z = (b(B.r2) ? -1 : 0) + (b(B.l2) ? 1 : 0); if (z && now > (P.zt || 0)) { P.zt = now + 90; document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: z * 100, bubbles: true, cancelable: true })); } if (hit.opt) tap('escape'); return; }
    if (c === 'open') { if (hit.x || hit.o || hit.opt) tap(' '); return; }
    if (c === 'down') { if (hit.x) tap('r'); return; }
    /* on foot, in the water, or being the cat */
    walk(); look();
    if (c === 'swim') { hold(' ', b(B.r2)); hold('q', b(B.l2)); if (hit.x) tap('e'); return; }
    if (hit.opt && b(B.l1) && b(B.r1)) { K.cheat(); return; } /* TEST CHEAT: hold L1 and R1, press OPTIONS: every item */
    if (hit.r3) { K.panel('setp', !K.panelOpen('setp')); K.panel('invp', false); clearSel(); }
    if (K.panelOpen('setp') && c !== 'quiz') { const m = dirs(dpx, dpy), el = list('#mtog,#mvol,#rtog,#gtog', 0, m.y); if (el && el.id === 'mvol' && m.x) { el.value = +el.value + m.x * 5; el.dispatchEvent(new Event('input', { bubbles: true })); } else if (el && el.id !== 'mvol' && (hit.x || m.x)) el.click(); if (hit.o || hit.opt) { K.panel('setp', false); clearSel(); } return; }
    if (hit.share) tap('c'); if (hit.opt) { K.panel('invp', !K.panelOpen('invp')); clearSel(); }
    if (c === 'quiz') { const m = dirs(dpx, dpy), el = list('#opts button', m.x, m.y, innerWidth > 640 ? 2 : 1); if (hit.x && el) el.click(); return; }
    if (K.panelOpen('invp') && document.querySelector('#invgrid .slot.full')) { const m = dirs(dpx, dpy), el = list('#invgrid .slot.full', m.x, m.y, 4); if (hit.x && el) { K.panel('invp', false); clearSel(); el.click(); return; } if (hit.o) { K.panel('invp', false); clearSel(); return; } }
    else { dirs(dpx, dpy); if (hit.up) tap('1'); if (hit.rt) tap('2'); if (hit.dn) tap('3'); if (hit.lt) tap('4'); if (hit.x) tap('e'); if (hit.o) tap('l'); }
    if (hit.l1) tap('5'); if (hit.r1) tap('6'); if (hit.sq) tap('j'); if (hit.tri) tap('k'); if (hit.l2) tap('v'); };
  const begin = () => { if (looping) return; looping = true; t0 = performance.now(); requestAnimationFrame(frame); };
  addEventListener('gamepadconnected', begin); try { if ([...navigator.getGamepads()].some(Boolean)) begin(); } catch (e) {}
  /* the real keyboard or mouse takes over at once */
  addEventListener('keydown', e => { if (e.isTrusted && P.on) setOn(false); }, true);
  addEventListener('pointermove', e => { if (!e.isTrusted || !P.on) return; if (!P.x0) P.x0 = [e.clientX, e.clientY]; else if (Math.hypot(e.clientX - P.x0[0], e.clientY - P.x0[1]) > 14) setOn(false); }, true);
  P.name = (key, b) => P.on ? G()[b] : key; /* for prompts the game writes itself */
  P.begin = begin; P.release = release; return P;
}
