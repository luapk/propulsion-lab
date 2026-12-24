/* The Captain's inventory (Paul, 23 Dec): a new trope. Rio hands Atticus the Keekeeoke keychain in the handover film; his own item card opens,
   black obsidian glass where Rio's is frosted. The boxed toy turns in wireframe, the box dissolves and leaves the keychain, the keychain starts to grow,
   the card falls away, the wireframe shivers to the music and swells until the chimp's head fills the screen. Then the film takes over: the bridge clip
   opens on Keekeeoke's real face, he sits at the piano and runs straight into the recital (video/keep_recital_v2.mp4, one file).
   ctx: { THREE, loader, loadB64, playSfx, ac, music, sting (an AudioBuffer or a promise of one), muted, onHandoff, filmPlaying } */
const css = `
#capv{position:fixed;inset:0;z-index:54;pointer-events:auto;opacity:0;transition:opacity .25s;background:radial-gradient(70% 60% at 50% 45%,rgba(6,8,12,.78),rgba(0,0,0,.9))}
#capv.on{opacity:1}
#capv.deep{background:#000}
#capv canvas{position:absolute;inset:0;width:100%;height:100%;z-index:2;filter:drop-shadow(0 0 5px rgba(63,196,230,.55))}
#capv .card{position:absolute;left:50%;top:50%;width:min(560px,92vw);height:min(760px,90vh);transform:translate(-50%,-50%) scale(.96);border-radius:22px;transition:transform .55s cubic-bezier(.55,0,.85,.4),opacity .45s;transform-origin:50% 100%}
#capv.on .card{transform:translate(-50%,-50%) scale(1)}
#capv.fall .card{transform:translate(-50%,40%) perspective(900px) rotateX(-58deg) scale(.9);opacity:0}
#capv .bg{position:absolute;inset:0;z-index:1;border-radius:22px;background:linear-gradient(160deg,rgba(18,20,26,.94),rgba(2,3,5,.97) 55%,rgba(10,10,14,.96));border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 0 60px rgba(0,0,0,.8),0 30px 80px rgba(0,0,0,.6)}
#capv .bg::before{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(120% 55% at 0 0,rgba(255,255,255,.12),transparent 60%),linear-gradient(115deg,transparent 40%,rgba(160,190,255,.06) 48%,transparent 56%)}
#capv .win{position:absolute;left:18px;right:18px;top:18px;bottom:190px;border-radius:14px;background:radial-gradient(80% 70% at 50% 45%,rgba(63,196,230,.07),transparent 70%);border:1px solid rgba(255,255,255,.06)}
#capv .fg{position:absolute;inset:0;z-index:3;pointer-events:none}
#capv .tag{position:absolute;left:18px;right:18px;bottom:16px;padding:14px 18px 12px;color:#eef3ff;font-family:Orbitron,sans-serif;animation:tagflick 3.2s steps(1) infinite}
#capv .tag::before,#capv .tag::after{content:"";position:absolute;width:18px;height:18px;border-color:#f0c870;border-style:solid}
#capv .tag::before{left:0;top:0;border-width:2px 0 0 2px}#capv .tag::after{right:0;bottom:0;border-width:0 2px 2px 0}
#capv .tag i{display:flex;justify-content:space-between;font-style:normal;font-size:9px;font-weight:500;letter-spacing:.2em;opacity:.85;border-bottom:1px solid rgba(240,200,112,.45);padding-bottom:6px;margin-bottom:8px}
#capv .tag i em{font-style:normal;color:#f0c870}
#capv .tag b{display:block;font:500 26px/1.2 "DotGothic16",sans-serif;letter-spacing:.06em}
#capv .tag strong{display:block;font-weight:900;font-size:15px;letter-spacing:.14em;margin-top:2px}
#capv .tag span{display:block;margin-top:8px;font-size:10px;font-weight:500;letter-spacing:.08em;line-height:1.5;opacity:.82;min-height:30px;transition:opacity .3s}
#capv .skip{position:absolute;right:18px;bottom:18px;z-index:4;padding:8px 12px;color:#cfe;font:500 12px Orbitron,sans-serif;letter-spacing:.08em;border:0;border-radius:10px;background:rgba(255,255,255,.08);cursor:pointer}`;

const DESC1 = 'Collectible keychain, boxed. Osaka, 300 yen. Contents: one chimpanzee, compressed.';
const DESC2 = 'Genome on a key ring. Every last twist of him. Waking.';

export const capInvKeekee = ctx => new Promise(resolve => {
  const { THREE, loader, loadB64 } = ctx;
  if (!document.getElementById('capvcss')) { const s = document.createElement('style'); s.id = 'capvcss'; s.textContent = css; document.head.appendChild(s); }
  const d = document.createElement('div'); d.id = 'capv';
  d.innerHTML = `<div class="card"><div class="bg"><div class="win"></div></div><div class="fg"><div class="tag"><i><span>CAPTAIN'S HOLD // 船長の荷物</span><em>ATTICUS · 船長</em></i><b>キキオケ</b><strong>KEEKEEOKE</strong><span id="capvd">${DESC1}</span></div></div></div><canvas></canvas><button class="skip">SKIP · Space</button>`;
  document.body.appendChild(d); d.addEventListener('pointerdown', e => e.stopPropagation());
  const cvs = d.querySelector('canvas'), card = d.querySelector('.card'), win = d.querySelector('.win');
  const r = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 1.25)); /* lighter: it ran chuggy at 2x (Paul, 23 Dec) */ r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .01, 100); cam.position.set(0, 0, 6.2);
  const hold = new THREE.Group(); sc.add(hold);
  /* the shiver: every vertex jitters a little, by an amount the music sets */
  /* and, with Paul's handover Braaam (23 Dec), a spectrum laid up the model's height: bass ripples the bottom of the keyring, the horn's highs the top,
     each band shaking its slice of vertices and lighting it up as that frequency rises */
  const U = { uAmp: { value: 0 }, uTime: { value: 0 }, uSpec: { value: new Array(16).fill(0) }, uBand: { value: 0 }, uWave: { value: 0 }, uSpike: { value: 0 } };
  const wire = (col, op) => { const m = new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); m.userData.yr = { value: new THREE.Vector2(-1, 1) };
    m.onBeforeCompile = sh => { sh.uniforms.uAmp = U.uAmp; sh.uniforms.uTime = U.uTime; sh.uniforms.uSpec = U.uSpec; sh.uniforms.uBand = U.uBand; sh.uniforms.uYR = m.userData.yr; sh.uniforms.uWave = U.uWave; sh.uniforms.uSpike = U.uSpike;
      sh.vertexShader = 'uniform float uAmp; uniform float uTime; uniform float uSpec[16]; uniform float uBand; uniform vec2 uYR; uniform float uWave; uniform float uSpike; varying float vE;\nfloat h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n float k = h3(position * 37.0); vec3 jd = vec3(h3(position.yzx * 53.0), h3(position.zxy * 71.0), k) - 0.5;\n float hy = clamp((position.y - uYR.x) / max(1e-4, uYR.y - uYR.x), 0.0, 1.0) * 15.0; int bi = int(floor(hy)); float e = mix(uSpec[bi], uSpec[min(bi + 1, 15)], hy - float(bi)); vE = e;\n transformed += jd * (uAmp * (0.6 + 0.8 * sin(uTime * 38.0 + k * 6.2831)) + e * uBand * (0.35 + 0.65 * sin(uTime * 23.0 + k * 6.2831)));\n /* the undulation: a slow wave travelling up him, bending the whole form sideways (Paul, 23 Dec: weirder) */\n float hw = (position.y - uYR.x) / max(1e-4, uYR.y - uYR.x); transformed.xz += uWave * vec2(sin(hw * 7.0 - uTime * 5.0), cos(hw * 5.0 - uTime * 3.7)) * (0.5 + 0.5 * sin(uTime * 1.3));\n /* the spikes: a few vertices at a time shoot straight out from his middle and snap back, the set changing with the clock (not along normals: the wire models carry none, and normalising nothing made every vertex NaN, which is why he vanished, 24 Dec) */\n float sp = h3(position * 91.0 + floor(uTime * 9.0)); float spike = step(0.985, sp) * uSpike * (0.4 + 0.6 * h3(position * 17.0 + floor(uTime * 9.0))); vec3 sp3 = position - vec3(0.0, (uYR.x + uYR.y) * 0.5, 0.0); transformed += sp3 / max(length(sp3), 1e-3) * spike; vE += spike * 6.0;');
      sh.fragmentShader = 'varying float vE;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.0 + vE * 1.9;'); };
    m.customProgramCacheKey = () => 'capwire2'; return m; };
  const yrOf = (m, mat) => { const b = new THREE.Box3(); m.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); } }); if (!b.isEmpty()) mat.userData.yr.value.set(b.min.y, b.max.y); };
  const boxMat = wire(0x6fd6f0, .9), keyMat = wire(0x3fc4e6, 0);
  let box = null, key = null, ready = 0;
  const take = (file, mat, fit) => loadB64(file).then(b => new Promise(ok => loader.parse(b, '', g => { const m = g.scene; m.traverse(o => { if (o.isMesh) o.material = mat; }); fit(m); hold.add(m); ok(m); }, () => ok(null)))).catch(() => null);
  Promise.all([take('box-wire-model.txt', boxMat, m => { m.scale.setScalar(1); m.position.y = -.05; yrOf(m, boxMat); }), take('keychain-wire-model.txt', keyMat, m => { m.scale.setScalar(.95); m.position.y = -.20; yrOf(m, keyMat); })]).then(([a, b]) => { box = a; key = b; ready = 1; stingGo(); });
  /* the music the bar is playing drives the shiver; a soft synthetic pulse if it can't be heard */
  let an = null, buf = null; try { if (ctx.ac && ctx.music) { if (!ctx.music.__capSrc) { ctx.music.__capSrc = ctx.ac.createMediaElementSource(ctx.music); ctx.music.__capSrc.connect(ctx.ac.destination); } an = ctx.ac.createAnalyser(); an.fftSize = 512; ctx.music.__capSrc.connect(an); buf = new Uint8Array(an.frequencyBinCount); } } catch (e) { an = null; }
  /* the Braaam plays from the moment the panel opens; its analyser takes over from the bar music's */
  let sAn = null, sBuf = null, sGain = null, sSrc = null; const BANDS = [];
  for (let i = 0; i <= 16; i++) BANDS.push(40 * Math.pow(12000 / 40, i / 16));
  const SPD = 9.6 / 4.3; /* 4.3 s from card to cut (Paul, 23 Dec: 'much quicker, more dynamic'); the Braaam's tail carries across the cut into the film */
  let stingB = null; const stingGo = () => { const b = stingB; if (!b || done || sSrc) return; const a = ctx.ac; try { a.state === 'suspended' && a.resume(); } catch (e) {}
    sSrc = a.createBufferSource(); sSrc.buffer = b; sGain = a.createGain(); sGain.gain.value = ctx.muted && ctx.muted() ? 0 : .95; sAn = a.createAnalyser(); sAn.fftSize = 2048; sAn.smoothingTimeConstant = .55; sBuf = new Uint8Array(sAn.frequencyBinCount);
    sSrc.connect(sGain).connect(a.destination); sSrc.connect(sAn); sSrc.start(); };
  if (ctx.sting && ctx.ac) Promise.resolve(ctx.sting).then(b => { stingB = b; if (ready) stingGo(); }).catch(() => {}); /* sound and picture start together, once the models are in */
  const spec = () => { if (!sAn) return false; sAn.getByteFrequencyData(sBuf); const hz = ctx.ac.sampleRate / sAn.fftSize;
    for (let i = 0; i < 16; i++) { const a0 = Math.max(1, Math.floor(BANDS[i] / hz)), a1 = Math.max(a0 + 1, Math.ceil(BANDS[i + 1] / hz)); let mx = 0, sum = 0; for (let j = a0; j < a1 && j < sBuf.length; j++) { mx = Math.max(mx, sBuf[j]); sum += sBuf[j]; }
      const v = Math.pow(Math.max(0, (mx * .6 + sum / (a1 - a0) * .4) / 255 - .18) / .82, 1.6); U.uSpec.value[i] += (v - U.uSpec.value[i]) * (v > U.uSpec.value[i] ? .6 : .18); } return true; };
  const level = t => { if (sAn) { let s = 0; for (let i = 0; i < 5; i++) s += U.uSpec.value[i]; return Math.min(1, s / 5 * 1.4); } if (an) { an.getByteFrequencyData(buf); let s = 0; for (let i = 1; i < 24; i++) s += buf[i]; const v = s / (23 * 255); if (v > .02) return Math.min(1, v * 1.6); } return .35 + .35 * Math.max(0, Math.sin(t * Math.PI * 2 * 1.75)) ** 6; };
  ctx.playSfx && ctx.playSfx('ui_open', null, 1, .8);
  requestAnimationFrame(() => { d.classList.add('on'); ctx.pause && ctx.pause(true); }); /* the game stops drawing behind the card: its last frame stays on screen */
  let t = 0, last = performance.now(), phase = 0, done = false, handed = false, lv = 0, spinY = 0, fitS = 1, wr0 = null;
  const finish = () => { if (done) return; done = true; ctx.pause && ctx.pause(false); d.style.transition = 'opacity .12s'; d.style.opacity = 0; setTimeout(() => { d.remove(); r.dispose(); try { an && ctx.music.__capSrc.disconnect(an); } catch (e) {} resolve(); }, 160); /* a hard cut onto the film, not a dissolve */ stingOut(2.2); document.removeEventListener('keydown', onKey, true); };
  const stingOut = sec => { if (!sGain) return; const a = ctx.ac, n = a.currentTime; sGain.gain.cancelScheduledValues(n); sGain.gain.setValueAtTime(sGain.gain.value, n); sGain.gain.linearRampToValueAtTime(0, n + sec); try { sSrc.stop(n + sec + .05); } catch (e) {} };
  const handoff = () => { if (handed) return; handed = true; ctx.onHandoff && ctx.onHandoff(); const t0 = performance.now(); const wait = () => { if (done) return; if ((ctx.filmPlaying && ctx.filmPlaying()) || performance.now() - t0 > 6000) finish(); else requestAnimationFrame(wait); }; wait(); };
  const onKey = e => { if (e.code === 'Space' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); t = Math.max(t, 9.6); } };
  document.addEventListener('keydown', onKey, true); d.querySelector('.skip').onclick = () => { t = Math.max(t, 9.6); };
  const E = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  const frame = now => { if (done) return; try { frameBody(now); } catch (e) { console.error('capinv', e); handoff(); setTimeout(finish, 1500); } }; /* whatever goes wrong in here, the game is never left paused behind a dead card (23 Dec) */
  const frameBody = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (ready) t += dt * SPD;
    const W = innerWidth, H = innerHeight; if (cvs.width !== Math.round(W * r.getPixelRatio())) { r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    /* centre the model in the card's window, then let it drift to the middle of the screen as the card falls */
    /* one fluid move from the card falling to the end: the anchor (his head, the pivot everything scales around) glides from the window's centre to just left of screen centre while he grows and settles */
    if (phase < 2 || !wr0) wr0 = win.getBoundingClientRect(); /* frozen once the card starts to fall, so the model doesn't ride down with it */
    const wr = wr0, m = E(4.6, 9.6, t), cx = (wr.left + wr.width / 2) * (1 - m) + W * .44 * m, cy = (wr.top + wr.height / 2) * (1 - m) + H / 2 * m;
    /* fit the boxed toy to the card's window (it is 1.9 units tall), frozen once the card starts to fall */
    if (phase < 2) { const ppu = H / (2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))); fitS = Math.min(1.2, .86 * wr.height / (1.9 * ppu)); }
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
    const boxGone = E(2.6, 3.6, t), keyIn = E(2.7, 3.5, t);
    boxMat.opacity = .9 * (1 - boxGone); keyMat.opacity = keyIn * (.42 + .53 * E(5.0, 8.0, t)); if (box) { box.visible = boxGone < 1; box.scale.setScalar(1 + boxGone * .12); }
    if (t > 3.0 && phase < 1) { phase = 1; const dd = document.getElementById('capvd'); dd.style.opacity = 0; setTimeout(() => { dd.textContent = DESC2; dd.style.opacity = .82; }, 300); ctx.playSfx && ctx.playSfx('ui_unlock', null, .9, .6); }
    if (t > 4.6 && phase < 2) { phase = 2; d.classList.add('fall'); }
    if (t > 5.4 && phase < 3) { phase = 3; d.classList.add('deep'); }
    /* growth: slow while in the card, then a long swell until the head fills the screen */
    const g0 = fitS * (1 + E(3.6, 4.6, t) * .25), grow = g0 + (8.6 - g0) * m ** 1.6;
    /* jolts: once the card has fallen the swell comes in kicks, a 14 percent jump every 0.9 beats that settles in a fifth of a second, with a small roll on each (the smooth zoom read as slow) */
    const jt = t > 4.6 ? (t - 4.6) % .9 : 1, kick = t > 4.6 ? .14 * Math.exp(-jt / .16) : 0; hold.scale.setScalar(grow * (1 + kick)); hold.rotation.z = (t > 4.6 ? .05 * Math.sin((t - 4.6) * 4.2) * Math.exp(-jt / .3) : 0);
    /* turning: steady spin in the card, slowing to settle three-quarters on, face turned to screen right, to meet the film's close-up */
    const settle = E(6.0, 9.0, t); spinY += dt * .7 * (1 - settle); hold.rotation.y = THREE.MathUtils.lerp(spinY, Math.round(spinY / (Math.PI * 2)) * Math.PI * 2 + .55, settle);
    const hasSpec = spec(); U.uBand.value = hasSpec ? (.012 + E(4.6, 9.6, t) * .02) / grow * 3 : 0;
    const target = lv = lv * .8 + level(t) * .2; U.uAmp.value = (E(5.2, 6.2, t) * .02 + E(6.2, 9.6, t) * .03) * target / grow * 3; U.uTime.value = t;
    U.uWave.value = E(4.6, 7.0, t) * .035 / grow * 3 * (1 + target); U.uSpike.value = E(5.0, 9.6, t) * (.08 + .14 * target) / grow * 3; /* after target: reading it earlier threw on the first frame and froze the whole hand-off (23 Dec) */
    keyMat.color.setRGB(.25 + target * .35, .77 + target * .2, .9 + target * .1);
    if (t >= 8.9) handoff(); /* start the film a beat early so it's playing by the end */
    r.render(sc, cam); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
});
