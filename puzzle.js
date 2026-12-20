// STAGE 3: build the Manko Arashi. StormCunt's parts float in a pink hologram, in zero gravity; place them in 3D to assemble the ship, then activate her.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const getAudio = u => globalThis.plAudio ? globalThis.plAudio(u) : fetch(u).then(r => { if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return r.arrayBuffer(); }); // the plaza's pack reader (tools/packaudio.mjs)

// the seven parts, cut from StormCunt by region (model space: long axis x, spine towards -x)
const PARTS = [
  { id: 'A', name: 'REAR TINE ARRAY', jp: '後部トライン', step: 4, test: (x, y) => x >= .70 },
  { id: 'B', name: 'POWER MODULE HOUSING', jp: '動力モジュール', step: 0, test: (x, y) => x >= .07 && x < .70 },
  { id: 'C', name: 'UPPER CRYO-ORB', jp: '上部冷凍球', step: 1, test: (x, y) => Math.hypot(x - .27, y - .285) < .16 },
  { id: 'D', name: 'LOWER CRYO-ORB', jp: '下部冷凍球', step: 1, test: (x, y) => Math.hypot(x - .265, y + .307) < .16 },
  { id: 'E', name: 'CORE CONDUIT', jp: '中核導管', step: 2, test: (x, y) => x >= -.27 && x < .07 },
  { id: 'F', name: 'FORWARD SPINE', jp: '前部脊柱', step: 4, test: (x, y) => x >= -.74 && x < -.27 },
  { id: 'G', name: 'FORWARD STABILISER', jp: '前部安定翼', step: 3, test: (x, y) => x < -.74 } ];
const STEPS = ['', 'Attach C & D to the power module', 'Connect E, the core conduit', 'Fit G, the forward stabiliser', 'Install A & F to complete'];
const CSS = `body.pz-on>*:not(#pz):not(canvas):not(script):not(style){visibility:hidden!important}
#pz{position:fixed;inset:0;z-index:61;pointer-events:none;font-family:Orbitron,sans-serif;color:#ffe6f3;display:none}#pz.on{display:block}
#pz .tl{position:absolute;left:28px;top:24px}#pz .tl b{display:block;font-size:13px;font-weight:800;letter-spacing:.3em;color:#ff9fd0}#pz .tl span{display:block;font:400 12px DotGothic16;letter-spacing:.32em;opacity:.75;margin-top:5px}
#pz .esc{position:absolute;left:50%;top:18px;transform:translateX(-50%);font-size:10px;letter-spacing:.2em;opacity:.7}#pz .esc kbd{font:900 9px Orbitron;padding:3px 7px;border-radius:6px;background:#fff;color:#2a0a1c;margin-right:6px}
#pz .sheet{position:absolute;right:24px;top:24px;width:300px;padding:14px 16px;border-radius:14px;background:linear-gradient(160deg,#ff8fc81f,#ff4fa20f),#1c0714b0;border:1px solid #ff8fc855;backdrop-filter:blur(10px)}
#pz .sheet h4{margin:0 0 8px;font-size:10px;letter-spacing:.3em;color:#ff9fd0;display:flex;justify-content:space-between}#pz .sheet ol{margin:0;padding:0;list-style:none}
#pz .sheet li{display:flex;gap:10px;align-items:flex-start;font-size:10px;letter-spacing:.06em;line-height:1.45;padding:6px 0;border-top:1px dashed #ff8fc833;opacity:.55}#pz .sheet li.now{opacity:1}#pz .sheet li.done{opacity:.5;text-decoration:line-through}
#pz .sheet li i{flex:0 0 18px;height:18px;border-radius:50%;border:1px solid #ff8fc8;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:9px}#pz .sheet li.done i{background:#ff4fa2;border-color:#ff4fa2}
#pz .parts{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}#pz .parts span{font-size:9px;letter-spacing:.12em;padding:3px 7px;border-radius:6px;border:1px solid #ff8fc855}#pz .parts span.ok{background:#ff4fa255;border-color:#ff4fa2}
#pz .tag{position:absolute;transform:translate(-50%,-140%);padding:6px 10px;border-radius:8px;background:#2a0a1ccc;border:1px solid #ff8fc8;font-size:10px;letter-spacing:.14em;white-space:nowrap;display:none}#pz .tag u{display:block;text-decoration:none;font:400 10px DotGothic16;opacity:.8;margin-top:2px}
#pz .help{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;gap:16px;font-size:9px;letter-spacing:.18em;opacity:.8;white-space:nowrap}#pz .help kbd{font:900 9px Orbitron;padding:3px 7px;border-radius:6px;background:#ffffff22;border:1px solid #ffffff44;margin-right:5px}
#pz .toast{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);padding:9px 16px;border-radius:999px;background:#2a0a1cd0;border:1px solid #ff8fc8;font-size:11px;letter-spacing:.12em;opacity:0;transition:opacity .3s;white-space:nowrap}#pz .toast.on{opacity:1}
#pz .kk{position:absolute;left:28px;top:96px;display:flex;gap:12px;align-items:center;padding:10px;border-radius:14px;background:#2a0a1cc8;border:1px solid #ff8fc866;max-width:420px;opacity:0;transform:translateY(-6px);transition:opacity .35s,transform .35s;pointer-events:none}#pz .kk.on{opacity:1;transform:none}
#pz .kk .fd{position:relative;flex:0 0 132px;height:99px;border-radius:9px;overflow:hidden;border:1px solid #ff8fc888;background:#000}#pz .kk video{width:100%;height:100%;object-fit:cover;filter:contrast(1.15) sepia(.35) hue-rotate(285deg) saturate(1.6)}#pz .kk .fd::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0007 0 1px,transparent 1px 3px)}
#pz .kk b{display:block;font-size:12px;letter-spacing:.2em;color:#ff8fc8}#pz .kk i{display:block;font-style:normal;font-size:9px;letter-spacing:.18em;opacity:.6;margin:2px 0 6px}#pz .kk p{margin:0;font-size:13px;line-height:1.35}
#pz .act{position:absolute;left:50%;bottom:90px;transform:translateX(-50%);padding:16px 30px;border-radius:999px;border:1px solid #ff8fc8;color:#fff;font:900 15px Orbitron;letter-spacing:.26em;background:linear-gradient(90deg,#ff2a8a66,#ff8fc844);box-shadow:0 0 30px #ff2a8a88;cursor:pointer;display:none;pointer-events:auto}#pz .act span{font:500 12px DotGothic16;margin-left:10px;opacity:.85}
#pz .big{position:absolute;left:50%;top:20%;transform:translateX(-50%);text-align:center;display:none;text-shadow:2px 0 #ff2a8a,-2px 0 #9ff4ff;white-space:nowrap}#pz .big b{font-size:32px;font-weight:900;letter-spacing:.2em}#pz .big span{display:block;font:400 16px DotGothic16;letter-spacing:.5em;margin-top:6px}
#pz .fade{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .5s}#pz .fade.blk{background:#000}#pz .fade.on{opacity:1}
#pz .card{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,#ff7fbf,#ff2a8a 40%,#2a0418 85%);display:none;align-items:center;justify-content:center;flex-direction:column;color:#fff;text-shadow:0 0 30px #fff}#pz .card.on{display:flex}#pz .card b{font-size:46px;font-weight:900;letter-spacing:.24em}#pz .card span{font:400 22px DotGothic16;letter-spacing:.6em;margin-top:14px}`;

export function createPuzzle(host) {
  const { renderer } = host; const P = { on: false, mode: 'off', t: 0 };
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'pz';
  d.innerHTML = `<div class="tl"><b>STAGE 3 · BUILD THE MANKO ARASHI</b><span>マンコ嵐 · 組立 · 無重力</span></div><div class="esc"><kbd>ESC</kbd>ABORT · 中止</div>
    <div class="sheet"><h4><span>ASSEMBLY STEPS</span><span>組立手順</span></h4><ol>${STEPS.slice(1).map((s, i) => `<li data-s="${i + 1}"><i>${i + 1}</i><span>${s}</span></li>`).join('')}</ol><div class="parts">${PARTS.map(p => `<span data-p="${p.id}">${p.id}</span>`).join('')}</div></div>
    <div class="tag"></div><div class="toast"></div><div class="kk"><div class="fd"><video src="audio/keekee_feed.mp4" muted playsinline loop></video></div><div><b>KEEKEEOKE</b><i>組立係 · BUILDER</i><p></p></div></div><button class="act">ACTIVATE MANKO ARASHI ▶<span>起動 · E</span></button><div class="big"><b></b><span></span></div>
    <div class="help"><span><kbd>DRAG</kbd>MOVE PART</span><span><kbd>WHEEL</kbd>ZOOM</span><span><kbd>A D</kbd>TURN 90°</span><span><kbd>RIGHT-DRAG</kbd>ORBIT</span></div>
    <div class="card"><b>MANGA PINKO</b><span>マンガピンコ次元 · DIMENSION</span></div><div class="fade"></div>`;
  document.body.appendChild(d); const q = s => d.querySelector(s);
  const KKL = { 1: 'Orbs first. Both cryo-orbs onto the power module. Gently.', 2: 'Lovely. Now the core conduit, right through the middle.', 3: 'The little stabiliser goes on the nose. Mind the claws.', 4: 'Last bits. Tines at the back, spine at the front.' };
  const kk = (m, ms = 4200) => { const k = q('.kk'), v = k.querySelector('video'); k.querySelector('p').textContent = m; k.classList.add('on'); v.currentTime = 0; v.play().catch(() => {}); clearTimeout(kk.t); kk.t = setTimeout(() => { k.classList.remove('on'); v.pause(); }, ms); };
  const toast = (m, ms = 2600) => { const t = q('.toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); };
  const big = (en, jp, ms) => { const b = q('.big'); b.querySelector('b').textContent = en; b.querySelector('span').textContent = jp; b.style.display = 'block'; clearTimeout(big.t); if (ms) big.t = setTimeout(() => b.style.display = 'none', ms); };
  const fade = (on, blk) => { const f = q('.fade'); f.classList.toggle('blk', !!blk); f.classList.toggle('on', on); };
  // ---------- sound ----------
  const AC = () => host.ac && host.ac(); let pad = null;
  const tone = (f, t0, dur, type = 'sine', v = .06, f2) => { const ac = AC(); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05); };
  const sPick = () => { tone(660, 0, .12, 'triangle', .05, 990); }, sDrop = () => tone(500, 0, .14, 'triangle', .04, 330);
  const click = (t0, dur, f, v) => { const ac = AC(); if (!ac) return; const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + t0; s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2.5; g.gain.value = v; s.connect(bp).connect(g).connect(ac.destination); s.start(t); };
  let chime = null; const chimeLoad = () => { const ac = AC(); if (!ac || chime) return; chime = 'loading'; getAudio('audio/sfx_ui_unlock.mp3').then(b => ac.decodeAudioData(b)).then(b => { chime = b; }).catch(() => { chime = null; }); };
  const sChime = () => { const ac = AC(); if (!ac || !chime || chime === 'loading') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = chime; g.gain.value = .8; s.connect(g).connect(ac.destination); s.start(); };
  const sLock = () => { sChime(); click(0, .05, 3800, .5); tone(120, 0, .28, 'sine', .22, 55); click(.07, .09, 1400, .45); tone(90, .07, .35, 'triangle', .12, 48); click(.16, .04, 5200, .3); }, sMag = () => { tone(1320, 0, .09, 'sine', .035, 1760); click(0, .02, 6000, .12); };
  const sSnap = () => { tone(784, 0, .5, 'sine', .07); tone(1175, .08, .6, 'sine', .06); tone(1568, .16, .8, 'sine', .04); }, sNo = () => { tone(180, 0, .22, 'square', .03, 140); };
  const sTurn = () => tone(420, 0, .08, 'sine', .03, 520);
  const padStart = () => { const ac = AC(); if (!ac || pad) return; const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination); g.gain.linearRampToValueAtTime(.05, ac.currentTime + 3); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; lp.connect(g);
    const os = [110, 164.8, 220.5, 277.2, 329.6].map((f, i) => { const o = ac.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = (i - 2) * 5; const og = ac.createGain(); og.gain.value = .22; o.connect(og).connect(lp); o.start(); return o; });
    const lfo = ac.createOscillator(); lfo.frequency.value = .08; const lg = ac.createGain(); lg.gain.value = 500; lfo.connect(lg).connect(lp.frequency); lfo.start(); pad = { g, os: os.concat([lfo]) }; };
  const padStop = () => { if (!pad) return; const ac = AC(); pad.g.gain.setTargetAtTime(0, ac.currentTime, .4); const p = pad; setTimeout(() => p.os.forEach(o => { try { o.stop(); } catch (e) {} }), 2500); pad = null; };
  const riser = () => { const ac = AC(); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(1400, t + 5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + 4.5); g.gain.linearRampToValueAtTime(0, t + 5.3); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(6000, t + 5); o.connect(lp).connect(g).connect(ac.destination); o.start(t); o.stop(t + 5.4); };
  // ---------- scene ----------
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .05, 300); scene.fog = new THREE.FogExp2(0x1a0614, .028);
  const U = { t: { value: 0 }, act: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t, act; varying vec3 vP; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d = vP; float c = n(d*3.+t*.02)*.5 + n(d*7.-t*.03)*.3 + n(d*15.)*.2; vec3 col = mix(vec3(.05,.01,.04), vec3(.42,.06,.26), smoothstep(.35,.8,c)); col += vec3(.9,.3,.6)*pow(max(0., 1.-abs(d.y+.1)*3.), 3.)*.25;
        float s = step(.9975, h(floor(d*700.))); col += s*vec3(1.,.8,.95); col = mix(col, vec3(1.,.55,.8), act*.6); gl_FragColor = vec4(col,1.); }` })));
  scene.add(new THREE.HemisphereLight(0xffb3dd, 0x2a0a20, 1.4)); const kl = new THREE.DirectionalLight(0xffe0f0, 2.2); kl.position.set(4, 8, 6); scene.add(kl); const rl = new THREE.DirectionalLight(0x9fe8ff, 1.2); rl.position.set(-6, 2, -6); scene.add(rl);
  const CTR = new THREE.Vector3(0, 2.3, 0);
  // the projector: a floating disc that throws the hologram up
  const pink = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  { const metal = new THREE.MeshStandardMaterial({ color: 0x2a1622, metalness: .85, roughness: .3 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, .18, 64), metal); disc.position.set(0, .3, 0); scene.add(disc);
    [1.45, 1.1, .7].forEach((r, i) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .02, 6, 96), pink(new THREE.Color(2.4, .5, 1.4))); ring.rotation.x = Math.PI / 2; ring.position.y = .4 + i * .01; scene.add(ring); });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 1.3, 3.4, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float t, act; varying vec2 vUv; void main(){ float s = .5+.5*sin(vUv.y*80. - t*4.); float a = (1.-vUv.y)*.0 + vUv.y*.0 + (1.-vUv.y)*.14*(.6+.4*s) ; gl_FragColor = vec4(vec3(1.,.35,.7)*(a*(1.+act*3.)), 1.); }' }));
    cone.position.set(0, 2.1, 0); scene.add(cone); }
  // zero-g dust and drifting bolts
  const dust = (() => { const N = 1400, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(Math.random() - .5) * 30, Math.random() * 12 - 3, (Math.random() - .5) * 30], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xff9fd0, size: .05, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(m); return m; })();
  const junk = []; { const jm = new THREE.MeshStandardMaterial({ color: 0xffb3d6, metalness: .6, roughness: .35 }); const gs = [new THREE.CylinderGeometry(.03, .03, .22, 8), new THREE.BoxGeometry(.12, .04, .3), new THREE.TorusGeometry(.07, .02, 6, 16), new THREE.OctahedronGeometry(.08)];
    for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(gs[i % 4], jm); const a = Math.random() * 6.28, r = 3 + Math.random() * 6; m.position.set(Math.cos(a) * r, Math.random() * 5, Math.sin(a) * r); m.userData.v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.6); scene.add(m); junk.push(m); } }
  // ---------- the parts ----------
  const holoMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: U.t, hi: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 w = modelMatrix*vec4(position,1.); vY = w.y; vN = normalize(normalMatrix*normal); vec4 mv = viewMatrix*w; vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float t, hi; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(1.-abs(dot(vN, vV)), 2.2); float s = .55+.45*step(.5, fract(vY*22. - t*1.5)); vec3 c = vec3(1.,.32,.68)*(.1 + f*1.25)*s*(1.+hi*1.4); gl_FragColor = vec4(c, 1.); }' });
  const solidMat = new THREE.MeshPhysicalMaterial({ color: 0xff8cc6, metalness: .35, roughness: .28, clearcoat: 1, clearcoatRoughness: .15, emissive: 0x6a0c38, emissiveIntensity: .55, sheen: .5, sheenColor: new THREE.Color(0xffd0e8) });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xff7fc0, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ghostMat = new THREE.LineBasicMaterial({ color: 0xff4fa2, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const asm = new THREE.Group(); asm.position.copy(CTR); scene.add(asm);
  /* where the held part goes: a cyan phantom of it in the slot, corner brackets that close in as it nears, crosshair axes and a dashed guide beam */
  const IU = { t: U.t, k: { value: 1 }, col: { value: new THREE.Color(.35, 1.4, 1.8) } };
  const ind = new THREE.Group(); ind.visible = false; scene.add(ind);
  const indMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: IU,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 w = modelMatrix*vec4(position,1.); vY = w.y; vN = normalize(normalMatrix*normal); vec4 mv = viewMatrix*w; vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float t, k; uniform vec3 col; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(1.-abs(dot(vN, vV)), 1.8); float band = smoothstep(.9, 1., fract(vY*3. - t*1.2)); gl_FragColor = vec4(col*(.06 + f*.7 + band*.5)*k, 1.); }' }));
  const indEdge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(.5, 1.6, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const brMat = new THREE.LineBasicMaterial({ color: new THREE.Color(.9, 2, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const indBr = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x40e8ff, transparent: true, opacity: .92, depthWrite: false, toneMapped: false })), /* normal blending keeps the colour readable against the pink glow */ indAx = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(.4, 1.2, 1.5), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  ind.add(indMesh, indEdge, indBr, indAx);
  const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), new THREE.LineDashedMaterial({ color: new THREE.Color(.5, 1.6, 2), dashSize: .14, gapSize: .1, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); beam.visible = false; scene.add(beam);
  const bracketGeo = h => { const L = Math.min(h.x, h.y, h.z) * .55 + .08, pts = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const c = new THREE.Vector3(sx * h.x, sy * h.y, sz * h.z);
      pts.push(c, c.clone().add(new THREE.Vector3(-sx * L, 0, 0)), c, c.clone().add(new THREE.Vector3(0, -sy * L, 0)), c, c.clone().add(new THREE.Vector3(0, 0, -sz * L))); }
    const th = .035, bars = []; for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[i + 1], len = a.distanceTo(b) + th, g = new THREE.BoxGeometry(th, th, len), m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0.001)); m.setPosition(a.clone().add(b).multiplyScalar(.5)); g.applyMatrix4(m); bars.push(g); } return mergeGeometries(bars); };
  const axesGeo = h => { const m = Math.max(h.x, h.y, h.z) * 1.35; return new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-m, 0, 0), new THREE.Vector3(m, 0, 0), new THREE.Vector3(0, -m, 0), new THREE.Vector3(0, m, 0), new THREE.Vector3(0, 0, -m), new THREE.Vector3(0, 0, m)]); };
  const indFor = p => { if (ind.userData.p === p) return; ind.userData.p = p; indMesh.geometry = p.mesh.geometry; indEdge.geometry = p.edges.geometry; indBr.geometry = p.brGeo; indAx.geometry = p.axGeo; };
  /* lock flourish: sparks thrown off the seam */
  const SPN = 160, spPos = new Float32Array(SPN * 3), spVel = new Float32Array(SPN * 3), spLife = new Float32Array(SPN); const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: .09, color: new THREE.Color(2.4, 1.6, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sparks.frustumCulled = false; scene.add(sparks); let spI = 0;
  const sparkBurst = (pos, r) => { for (let i = 0; i < 60; i++) { const j = spI++ % SPN, d = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize(); spPos.set([pos.x + d.x * r * .6, pos.y + d.y * r * .6, pos.z + d.z * r * .6], j * 3); const sp = 1.5 + Math.random() * 4; spVel.set([d.x * sp, d.y * sp, d.z * sp], j * 3); spLife[j] = .5 + Math.random() * .5; } }; let K = 1; const parts = [];
  const buildParts = async () => { const buf = await host.loadB64('ship-model.txt'); const g = await new Promise((res, rej) => host.loader.parse(buf, '', res, rej)); let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; });
    src.updateMatrixWorld(true); const geo = src.geometry.clone().applyMatrix4(src.matrixWorld), pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index ? geo.index.array : null, triCount = idx ? idx.length / 3 : pos.count / 3;
    geo.computeBoundingBox(); const bb = geo.boundingBox, size = bb.getSize(new THREE.Vector3()); K = 6.4 / size.x;
    const bucket = PARTS.map(() => []); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < triCount; t++) { const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2; a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3; let k = PARTS.findIndex((p, j) => (j === 2 || j === 3) && p.test(cx, cy)); if (k < 0) k = PARTS.findIndex((p, j) => j !== 2 && j !== 3 && p.test(cx, cy)); if (k < 0) k = 1; bucket[k].push(i0, i1, i2); }
    PARTS.forEach((p, k) => { const tri = bucket[k], n = tri.length, ps = new Float32Array(n * 3), ns = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ps.set([pos.getX(tri[i]) * K, pos.getY(tri[i]) * K, pos.getZ(tri[i]) * K], i * 3); if (nor) ns.set([nor.getX(tri[i]), nor.getY(tri[i]), nor.getZ(tri[i])], i * 3); }
      let pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(ps, 3)); if (nor) pg.setAttribute('normal', new THREE.BufferAttribute(ns, 3)); else pg.computeVertexNormals(); pg = mergeVertices(pg, 1e-4); pg.computeBoundingBox();
      const ctr = pg.boundingBox.getCenter(new THREE.Vector3()); pg.translate(-ctr.x, -ctr.y, -ctr.z); pg.computeBoundingSphere();
      const grp = new THREE.Group(), wob = new THREE.Group(); grp.add(wob); const mesh = new THREE.Mesh(pg, holoMat()); wob.add(mesh); const edges = new THREE.LineSegments(new THREE.EdgesGeometry(pg, 32), edgeMat); wob.add(edges); mesh.userData.part = k; const pick = new THREE.Mesh(new THREE.SphereGeometry(Math.max(.45, pg.boundingSphere.radius * .7), 12, 8), new THREE.MeshBasicMaterial({ visible: false })); pick.userData.part = k; wob.add(pick); /* crescents are mostly air: grab them by a sphere */
      const ghost = new THREE.LineSegments(edges.geometry, ghostMat.clone()); ghost.position.copy(ctr); asm.add(ghost); scene.add(grp);
      const hb = pg.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5).addScalar(.06); parts.push({ ...p, k, grp, wob, mesh, pick, edges, ghost, brGeo: bracketGeo(hb), axGeo: axesGeo(hb), slot: ctr.clone(), r: pg.boundingSphere.radius, placed: false, q: new THREE.Quaternion(), qT: new THREE.Quaternion(), home: new THREE.Vector3(), seed: Math.random() * 10 }); }); };
  // the crew: Keekeeoke at the console, the Captain behind him
  const crew = []; const loadChar = async (file, x, y, z, ry, ht, clipName, parent = scene) => { try { const buf = await host.loadB64(file); const g = await new Promise((res, rej) => host.loader.parse(buf, '', res, rej)); const m = g.scene, bb = new THREE.Box3().setFromObject(m), k = ht / (bb.max.y - bb.min.y); m.scale.setScalar(k);
      m.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); const grp = new THREE.Group(); grp.add(m); grp.position.set(x, y, z); grp.rotation.y = ry; parent.add(grp); const mixer = new THREE.AnimationMixer(m), acts = {}; g.animations.forEach(c => acts[c.name] = mixer.clipAction(c));
      const a = acts[clipName] || Object.values(acts)[0]; if (a) a.play(); crew.push({ grp, mixer, acts, cur: a }); return crew[crew.length - 1]; } catch (e) { console.warn('pz char', file, e); } };
  const station = new THREE.Group(); station.position.set(-3.0, -.4, 2.0); station.rotation.y = Math.atan2(3.0, -2.0); scene.add(station);
  { const metal = new THREE.MeshStandardMaterial({ color: 0x2a1622, metalness: .85, roughness: .3 }); const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, .16, 48), metal); station.add(plat);
    const pr = new THREE.Mesh(new THREE.TorusGeometry(2, .025, 6, 96), pink(new THREE.Color(2.2, .5, 1.3))); pr.rotation.x = Math.PI / 2; pr.position.y = .09; station.add(pr);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, .08, .6), metal); desk.position.set(0, .92, .75); station.add(desk); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .5), pink(new THREE.Color(1.4, .4, .9))); scr.position.set(0, 1.25, 1.02); scr.rotation.x = -.5; station.add(scr);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(.6, .1, .55), metal); seat.position.set(0, .5, -.05); station.add(seat); const back = new THREE.Mesh(new THREE.BoxGeometry(.6, .8, .08), metal); back.position.set(0, .95, -.32); station.add(back); }
  // ---------- post ----------
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .75, .55, .7); composer.addPass(bloom); composer.addPass(new OutputPass());
  // ---------- camera orbit ----------
  const C = { yaw: -.22, pitch: .27, dist: 9.8, tYaw: -.22, tPitch: .27, tDist: 9.8 };
  const camUpdate = dt => { C.yaw += (C.tYaw - C.yaw) * Math.min(1, dt * 6); C.pitch += (C.tPitch - C.pitch) * Math.min(1, dt * 6); C.dist += (C.tDist - C.dist) * Math.min(1, dt * 6);
    cam.position.set(CTR.x + Math.sin(C.yaw) * Math.cos(C.pitch) * C.dist, CTR.y + Math.sin(C.pitch) * C.dist, CTR.z + Math.cos(C.yaw) * Math.cos(C.pitch) * C.dist); cam.lookAt(CTR.x, CTR.y - .6, CTR.z); };
  // ---------- state ----------
  let step = 1, held = null, hover = null, idle = 0; const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), grabOff = new THREE.Vector3(), tmp = new THREE.Vector3();
  const slotWorld = p => tmp.copy(p.slot).add(asm.position), allowed = p => p.step === step || (p.step === 0);
  const refreshSheet = () => { d.querySelectorAll('.sheet li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('done', s < step); li.classList.toggle('now', s === step); }); parts.forEach(p => d.querySelector(`.parts span[data-p="${p.id}"]`).classList.toggle('ok', p.placed)); };
  const placePart = (p, instant) => { p.placed = true; p.solid = p.solid || solidMat.clone(); p.mesh.material = p.solid; p.edges.material = ghostMat; p.edges.visible = false; if (held === p) held = null; p.drag = null; p.lockT = instant ? 9 : 0; if (!instant) { ind.userData.lock = p; ind.userData.lockT = 0; } p.ghost.visible = false; p.qT.identity(); p.snapT = instant ? 1 : 0; p.from = p.grp.position.clone(); p.fromQ = p.q.clone(); if (!instant) { sSnap(); sLock(); burst(slotWorld(p).clone()); setTimeout(() => { sparkBurst(slotWorld(p).clone(), p.r); C.tDist += .25; }, 260); }
    const left = parts.filter(x => x.step === step && !x.placed).length; if (!left && step < 5) { step++; if (step <= 4) { toast(`STEP ${step} · ${STEPS[step]}`, 3200); kk(KKL[step] || STEPS[step]); } } refreshSheet();
    if (parts.every(x => x.placed)) { P.mode = 'ready'; setTimeout(() => { q('.act').style.display = 'block'; big('ASSEMBLY COMPLETE', '組立完了', 3000); }, 900); const kk = crew[0]; if (kk && kk.acts.superlove) { kk.cur.fadeOut(.4); kk.acts.superlove.reset().fadeIn(.4).play(); kk.cur = kk.acts.superlove; } } };
  const rings = []; const burst = pos => { for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.4, .03, 6, 64), pink(new THREE.Color(2.6, .7, 1.6))); r.position.copy(pos); r.lookAt(cam.position); r.userData.t = -i * .12; scene.add(r); rings.push(r); } };
  const reset = () => { step = 1; held = null; parts.forEach((p, i) => { p.placed = false; p.mesh.material = holoMat(); p.edges.material = edgeMat; p.edges.visible = true; p.ghost.visible = true; p.snapT = undefined;
      if (p.step === 0) { p.grp.position.copy(slotWorld(p)); p.q.identity(); p.qT.identity(); placePart(p, true); return; }
      const a = [0, 0, -2.3, -1.4, 2.0, 2.9, 1.2][i], r = 3.9 + (i % 2) * .6; p.home.set(Math.sin(a) * r, 1.4 + (i % 3) * 1.1, Math.cos(a) * r * .75 - .4); p.grp.position.copy(p.home);
      const e = new THREE.Euler(0, Math.PI / 2 * (1 + (i % 3)), 0); p.q.setFromEuler(e); p.qT.copy(p.q); /* turned about the vertical only: A and D put it right */ }); refreshSheet(); q('.act').style.display = 'none'; };
  // ---------- input ----------
  const setPtr = e => { const b = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ptr, cam); };
  const pickPart = () => { const hits = ray.intersectObjects(parts.filter(p => !p.placed).map(p => p.pick), false); return hits.length ? parts[hits[0].object.userData.part] : null; };
  let orbiting = null;
  const pd = e => { if (!P.on || P.mode !== 'build') return; if (e.target.closest && e.target.closest('#pz .act')) return; setPtr(e); idle = 0;
    if (e.button === 2 || e.button === 1) { orbiting = { x: e.clientX, y: e.clientY }; return; }
    const p = pickPart(); if (!p) { orbiting = { x: e.clientX, y: e.clientY }; return; } held = p; sPick(); grabOff.set(0, 0, 0); const n = new THREE.Vector3(); cam.getWorldDirection(n); plane.setFromNormalAndCoplanarPoint(n, slotWorld(p)); if (ray.ray.intersectPlane(plane, hit)) p.drag = hit.clone(); }; /* the part travels on a screen-facing plane through its own slot, so lining it up on screen lines it up in 3D */
  const pm = e => { if (!P.on) return; setPtr(e); if (orbiting) { C.tYaw -= (e.clientX - orbiting.x) * .006; C.tPitch = THREE.MathUtils.clamp(C.tPitch + (e.clientY - orbiting.y) * .004, -.2, 1.1); orbiting = { x: e.clientX, y: e.clientY }; return; }
    if (held) { const n = new THREE.Vector3(); cam.getWorldDirection(n); plane.setFromNormalAndCoplanarPoint(n, slotWorld(held)); if (ray.ray.intersectPlane(plane, hit)) held.drag = hit.clone().add(grabOff); } else hover = pickPart(); };
  const pu = () => { orbiting = null; if (!held) return; const p = held; held = null; p.drag = null; if (!trySnap(p, true)) sDrop(); };
  const wheel = e => { if (!P.on || P.mode === 'off') return; e.preventDefault(); C.tDist = THREE.MathUtils.clamp(C.tDist + Math.sign(e.deltaY) * .6, 5, 14); };
  const turn = (axis, s) => { const p = held || hover; if (!p || p.placed) return; const qq = new THREE.Quaternion().setFromAxisAngle(axis, s * Math.PI / 2); p.qT.premultiply(qq); sTurn(); idle = 0; };
  const kd = e => { if (!P.on) return; const k = e.key.toLowerCase(); if (k === 'escape') { end(false); e.stopPropagation(); return; } if (P.mode === 'ready' && (k === 'e' || k === 'enter')) { activate(); return; } if (P.mode !== 'build') return;
    const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    if (k === 'a' || k === 'q') turn(up, -1); if (k === 'd' || k === 'e') turn(up, 1); };
  addEventListener('pointerdown', pd, true); addEventListener('pointermove', pm, true); addEventListener('pointerup', pu, true); addEventListener('keydown', kd, true); addEventListener('wheel', wheel, { passive: false, capture: true }); addEventListener('contextmenu', e => { if (P.on) e.preventDefault(); }, true);
  q('.act').addEventListener('click', () => activate());
  const trySnap = (p, released) => { const dist = p.grp.position.distanceTo(slotWorld(p)), ang = p.q.angleTo(new THREE.Quaternion()), near = dist < Math.max(.7, p.r * .35);
    if (!near) return false; if (ang > .4) { if (released) { toast(`${p.id} · turn it to match the outline (A or D)`); sNo(); } return false; }
    if (!allowed(p)) { if (released) { toast(`Not yet · step ${step}: ${STEPS[step]}`); sNo(); p.drag = null; p.back = true; } return false; } placePart(p); return true; };
  // ---------- activation ----------
  const activate = () => { if (P.mode !== 'ready') return; P.mode = 'activate'; P.t = 0; q('.act').style.display = 'none'; q('.big').style.display = 'none'; riser(); host.onActivate && host.onActivate(); };
  const end = (won) => { if (!P.on) return; P.on = false; P.mode = 'off'; padStop(); d.classList.remove('on'); document.body.classList.remove('pz-on'); q('.card').classList.remove('on'); fade(false); window.__pzOn = false; host.onEnd && host.onEnd(won); };
  const init = (async () => { await buildParts(); await Promise.all([loadChar('chimp-2-model.txt', 0, .5, -.05, 0, 1.25, 'sit', station), loadChar('corsair-model.txt', .55, .08, -1.25, -.12, 1.85, 'listen', station)]); P.ready = true; })();
  const start = async () => { if (P.on) return; P.on = true; chimeLoad(); window.__pzOn = true; document.body.classList.add('pz-on'); d.classList.add('on'); fade(true, true); await init; reset(); P.mode = 'build'; P.t = 0; idle = 0; padStart(); setTimeout(() => fade(false), 250);
    setTimeout(() => { big('MANKO ARASHI', 'マンコ嵐 · 組立', 3200); }, 700); setTimeout(() => { toast(`STEP 1 · ${STEPS[1]}`, 4200); kk(KKL[1], 5200); }, 4200); };
  // ---------- tick ----------
  const size = () => { const w = innerWidth, h = innerHeight; if (cam.aspect !== w / h) { cam.aspect = w / h; cam.updateProjectionMatrix(); } if (composer._w !== w || composer._h !== h) { composer.setSize(w, h); composer._w = w; composer._h = h; } };
  const tagEl = q('.tag');
  const tick = dt => { if (!P.on) return; size(); P.t += dt; U.t.value += dt; idle += dt; crew.forEach(c => c.mixer.update(dt)); camUpdate(dt);
    dust.rotation.y += dt * .01; dust.position.y = Math.sin(P.t * .2) * .2; junk.forEach(m => { m.position.addScaledVector(m.userData.v, dt * .3); m.rotation.x += dt * .4; m.rotation.y += dt * .3; if (m.position.length() > 12) m.userData.v.negate(); });
    parts.forEach(p => { p.q.slerp(p.qT, Math.min(1, dt * 10)); p.grp.quaternion.copy(p.q);
      if (p.placed) { if (p.snapT !== undefined && p.snapT < 1) { p.snapT = Math.min(1, p.snapT + dt * 2.6); const x = p.snapT - 1, e = 1 + 2.70158 * x * x * x + 1.70158 * x * x; p.grp.position.lerpVectors(p.from, slotWorld(p), e); p.q.slerpQuaternions(p.fromQ, new THREE.Quaternion(), Math.min(1, e)); } else p.grp.position.copy(slotWorld(p)); p.wob.position.set(0, 0, 0); p.wob.rotation.set(0, 0, 0);
        if (p.lockT < 1.2) { p.lockT += dt; const t = p.lockT, hit = Math.max(0, t - .3); const punch = t > .3 ? 1 + .1 * Math.exp(-hit * 9) * Math.cos(hit * 34) : 1; p.wob.scale.setScalar(punch); if (p.solid) { p.solid.emissiveIntensity = .55 + 5 * Math.exp(-hit * 6) * (t > .3 ? 1 : 0); p.solid.emissive.setRGB(.42 + .58 * Math.exp(-hit * 5), .05 + .9 * Math.exp(-hit * 5), .22 + .7 * Math.exp(-hit * 5)); } p.edges.visible = t > .3 && t < .9; if (p.edges.visible) { p.edges.material = edgeMat; } } else p.wob.scale.setScalar(1); return; }
      if (p === held && p.drag) { const sw = slotWorld(p), dd = p.drag.distanceTo(sw), rr0 = Math.max(.7, p.r * .35) * 2.6, ang = p.q.angleTo(new THREE.Quaternion()), ok = allowed(p);
        const pull = ok ? THREE.MathUtils.clamp(1 - dd / rr0, 0, 1) : 0; if (pull > 0 && !p.mag) { p.mag = true; sMag(); } if (pull === 0) p.mag = false;
        const target = p.drag.clone().lerp(sw, pull * pull * .85); p.grp.position.lerp(target, Math.min(1, dt * 14)); if (pull > .35 && ang < .9) p.qT.slerp(new THREE.Quaternion(), Math.min(1, dt * 4 * pull)); } else if (p !== held) { if (p.back) { p.grp.position.lerp(p.home, Math.min(1, dt * 1.5)); if (p.grp.position.distanceTo(p.home) < .1) p.back = false; } }
      p.wob.position.y = Math.sin(P.t * .9 + p.seed) * .08; p.wob.rotation.set(Math.sin(P.t * .5 + p.seed) * .05, 0, Math.cos(P.t * .4 + p.seed) * .05);
      const hi = (p === held ? 1 : p === hover ? .6 : 0) + (p.step === step && idle > 20 ? .5 + .5 * Math.sin(P.t * 5) : 0); p.mesh.material.uniforms.hi.value = hi;
      p.ghost.material.opacity = p.step === step ? .32 + .18 * Math.sin(P.t * 3) : .08;
      if (p === held) trySnap(p, false); });
    { const hp = held && !held.placed && P.mode === 'build' ? held : null, lk = ind.userData.lock;
      if (hp) { indFor(hp); const sw = slotWorld(hp), dd = hp.grp.position.distanceTo(sw), ok = allowed(hp), ang = hp.q.angleTo(new THREE.Quaternion()), near = THREE.MathUtils.clamp(1 - dd / 6, 0, 1);
        ind.visible = true; ind.position.copy(sw); ind.quaternion.identity(); ind.scale.setScalar(1);
        IU.col.value.setRGB(ok ? (ang > .4 ? 1.2 : .05) : 1.2, ok ? (ang > .4 ? .6 : .95) : .08, ok ? (ang > .4 ? .05 : 1.25) : .08); indBr.material.color.copy(IU.col.value); indEdge.material.color.copy(IU.col.value);
        IU.k.value = (.7 + .3 * Math.sin(P.t * 6)) * (ok ? 1 : .45); indBr.scale.setScalar(1 + (1 - near) * .6 + .04 * Math.sin(P.t * 8)); indAx.material.opacity = .25 + near * .5; indEdge.material.opacity = .5 + near * .5;
        beam.visible = true; const bp = beam.geometry.attributes.position; bp.setXYZ(0, hp.grp.position.x, hp.grp.position.y, hp.grp.position.z); bp.setXYZ(1, sw.x, sw.y, sw.z); bp.needsUpdate = true; beam.computeLineDistances(); beam.material.dashOffset = -P.t * .8; beam.material.color.copy(IU.col.value); beam.material.opacity = ok ? .85 : .3; }
      else if (lk && ind.userData.lockT < .6) { ind.userData.lockT += dt; const t = ind.userData.lockT; beam.visible = false; ind.visible = true; indFor(lk); IU.col.value.setRGB(2.4, 2.4, 2.4); indBr.material.color.setRGB(2, 2, 2); indBr.scale.setScalar(Math.max(.82, 1 - t * 1.2)); IU.k.value = Math.max(0, 1 - t / .6) * 1.6; indEdge.material.opacity = Math.max(0, 1 - t / .6); indAx.material.opacity = Math.max(0, .6 - t); }
      else { ind.visible = false; beam.visible = false; ind.userData.lock = null; } }
    for (let j = 0; j < SPN; j++) { if (spLife[j] <= 0) { spPos[j * 3 + 1] = -999; continue; } spLife[j] -= dt; spVel[j * 3] *= .96; spVel[j * 3 + 1] *= .96; spVel[j * 3 + 2] *= .96; spPos[j * 3] += spVel[j * 3] * dt; spPos[j * 3 + 1] += spVel[j * 3 + 1] * dt; spPos[j * 3 + 2] += spVel[j * 3 + 2] * dt; } spGeo.attributes.position.needsUpdate = true;
    rings.forEach((r, i) => { r.userData.t += dt; const t = Math.max(0, r.userData.t); r.scale.setScalar(1 + t * 5); r.material.opacity = Math.max(0, 1 - t * 1.6); if (t > .7) { scene.remove(r); rings.splice(i, 1); } });
    // tag on the part under the pointer
    const tp = held || hover; if (tp && !tp.placed && P.mode === 'build') { tmp.copy(tp.grp.position).project(cam); tagEl.style.display = 'block'; tagEl.style.left = ((tmp.x * .5 + .5) * innerWidth) + 'px'; tagEl.style.top = ((-tmp.y * .5 + .5) * innerHeight) + 'px'; const tAng = tp.q.angleTo(new THREE.Quaternion()), hint = tp !== held ? '' : !allowed(tp) ? ' · 後で LATER' : tAng > .4 ? ' · TURN TO MATCH 回転' : ' · ALIGNED 整列'; tagEl.innerHTML = `PART ${tp.id} · ${tp.name}<u>${tp.jp}${hint}</u>`; } else tagEl.style.display = 'none';
    if (P.mode === 'ready') asm.rotation.y += dt * .25;
    if (P.mode === 'activate') { const t = P.t; U.act.value = Math.min(1, t / 4); asm.rotation.y += dt * (0.4 + t * 1.4); asm.position.y = CTR.y + Math.min(t, 4) * .15; bloom.strength = .75 + t * .5;
      const gl = t > 2 && t < 4.6 ? Math.floor(t * 16) % 3 : 0; parts.forEach(p => { p.mesh.visible = gl !== 2; p.edges.visible = gl > 0; p.edges.material = edgeMat; });
      if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) burst(asm.position.clone()); C.tDist = Math.max(5.5, 9.2 - t);
      if (t > 4.6 && !P.flashed) { P.flashed = true; fade(true); }
      if (t > 5.4 && !P.card) { P.card = true; q('.card').classList.add('on'); fade(false); }
      if (t > 9) end(true); }
    composer.render(dt); };
  return { kk, start, tick, end, init, get on() { return P.on; }, P, parts, reset, cam, asm, get step() { return step; } };
}
