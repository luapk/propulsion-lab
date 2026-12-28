// STORM RUN: stage 2. Board StormCunt, meet the crew on the bridge, then fly her out through the asteroid storm.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const getAudio = u => globalThis.plAudio ? globalThis.plAudio(u) : fetch(u).then(r => { if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return r.arrayBuffer(); }); // the plaza's pack reader (tools/packaudio.mjs)

const LEN = 60, RANGE = 420;
let seed = 11; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + R() * (b - a);
const CREW = { comms: { name: 'GORLIN', jp: '通信士 · COMMS', col: '#9fe8ff' }, psy: { name: 'PSYSQUATCH', jp: '砲手 · GUNNER', col: '#ffb347' }, gravity: { name: 'GRAVITY', jp: '操縦士 · PILOT', col: '#ff5f8a' } };
const LINES = { g0: ['comms', 'Welcome aboard StormCunt, Captain. Everyone strapped in? Set us a course and let’s go.'], g1: ['comms', 'She’s all yours, Captain. Arrows to steer. Keep her nose in the gaps.'],
  p1: ['psy', 'Microdots! Big ugly microdots! Hit the fire button and turn them to dust!'], c1: ['gravity', 'Hull’s holding. Keep clearing the dots and build speed. Hit optimum velocity and we phase right through the continuum.'],
  g2: ['comms', 'That’s optimum velocity. She’s half here, half not. Don’t think about it, just fly.'], p2: ['psy', 'Big one dead ahead! Thread the needle, Captain!'],
  c2: ['gravity', 'We’re taking hits, Captain. Stay sharp.'], g3: ['comms', 'We’re clear! Bloody beautiful flying, Captain.'],
  h1: ['gravity', 'Nobody speak to me for one hour.'], h2: ['psy', 'Is it over? I’ve had my eyes shut since the blue one.'], h3: ['comms', 'Right. Who else met God? Just me?'], h4: ['atticus', 'Well. I’ve had worse Tuesdays.'] }; /* h: back on the bridge, voice only (Paul’s picks, 27 Dec) */
const NOISE = `vec3 h3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453)*2.-1.; }
 float n3(vec3 p){ vec3 i=floor(p), f=fract(p), u=f*f*(3.-2.*f); return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
  mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
 float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }`;
const CSS = `body.storm-on>*:not(#storm):not(canvas):not(script):not(style){visibility:hidden!important}
#storm{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:Orbitron,sans-serif;color:#e6f6ff;display:none}#storm.on{display:block}
#storm .vig{position:absolute;inset:0;box-shadow:inset 0 0 160px 40px #000a;transition:box-shadow .2s}#storm .vig.hit{box-shadow:inset 0 0 200px 80px #ff1d4a88}
#storm .tl{position:absolute;left:28px;top:24px}#storm .tl b{display:block;font-size:13px;font-weight:800;letter-spacing:.3em}#storm .tl span{display:block;font:400 12px DotGothic16;letter-spacing:.32em;opacity:.7;margin-top:5px}
#storm .tr{position:absolute;right:28px;top:24px;text-align:right}#storm .tr i{display:block;font-style:normal;font-size:9px;letter-spacing:.3em;opacity:.7}#storm .tr b{display:block;font-size:30px;font-weight:900;letter-spacing:.06em;margin-top:2px}#storm .tr span{font:400 11px DotGothic16;letter-spacing:.3em;opacity:.7}
#storm .com{position:absolute;left:28px;top:86px;width:330px;display:flex;gap:12px;align-items:flex-start;opacity:0;transform:translateX(-16px);transition:opacity .25s,transform .3s}#storm .com.on{opacity:1;transform:none}
#storm .com .fd{position:relative;flex:0 0 132px;height:96px;border:1px solid #9fe8ff66;border-radius:10px;overflow:hidden;background:#06121a}
#storm .com .fd video,#storm .com .fd img{width:100%;height:100%;object-fit:cover;filter:contrast(1.15) brightness(.95)}#storm .com .fd::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0007 0 1px,transparent 1px 3px);animation:scomfl .12s steps(2) infinite}
@keyframes scomfl{50%{opacity:.7}}#storm .com .tx{padding-top:2px}#storm .com .tx b{display:block;font-size:12px;font-weight:900;letter-spacing:.24em}#storm .com .tx i{display:block;font-style:normal;font:400 10px DotGothic16;letter-spacing:.24em;opacity:.7;margin:3px 0 7px}#storm .com .tx p{margin:0;font:500 11px/1.5 Orbitron;letter-spacing:.03em}
#storm .hull{position:absolute;left:28px;bottom:34px;width:220px}#storm .hull i,#storm .kills i,#storm .opt i{display:flex;justify-content:space-between;font-style:normal;font-size:9px;letter-spacing:.26em;opacity:.8;margin-bottom:7px}
#storm .bar{height:6px;border-radius:3px;background:#ffffff1c;overflow:hidden}#storm .bar div{height:100%;width:100%;background:linear-gradient(90deg,#2af6ff,#9fe8ff);box-shadow:0 0 12px #2af6ff;transition:width .2s}
#storm .opt{position:absolute;left:28px;bottom:84px;width:220px}#storm .opt .bar div{background:linear-gradient(90deg,#ff2a6d,#ffb3c9);box-shadow:0 0 12px #ff2a6d}
#storm .kills{position:absolute;right:28px;bottom:26px;text-align:right}#storm .kills i{justify-content:flex-end!important}#storm .tal{display:flex;gap:16px;align-items:center;justify-content:flex-end}#storm .tal div{display:flex;align-items:center;gap:8px}#storm .tal u{display:block;width:56px;height:56px}#storm .tal b{font-size:26px;font-weight:900;min-width:1.2em;text-align:left}
#storm .rest{position:absolute;left:0;right:0;bottom:7%;display:flex;flex-direction:column;align-items:center;opacity:0;transition:opacity .6s;visibility:hidden}#storm .rest.on{opacity:1;visibility:visible}#storm .rest .tal{gap:min(6vw,72px);margin-bottom:26px}#storm .rest .tal div{gap:14px}#storm .rest .tal u{width:112px;height:112px}#storm .rest .tal b{font-size:46px;line-height:1}#storm .rest .tal b small{display:block;font:500 11px Orbitron,DotGothic16,sans-serif;letter-spacing:.24em;opacity:.75;margin-top:8px;white-space:nowrap}
#storm .rest .go{display:flex;gap:14px}#storm .rest button{pointer-events:auto;cursor:pointer;padding:13px 24px;border-radius:999px;border:1px solid #ffffff4a;background:#0a0f18b8;color:#fff;font:900 13px Orbitron,sans-serif;letter-spacing:.2em}#storm .rest button:hover{background:#ffffff26}#storm .rest button span{font:500 11px DotGothic16,sans-serif;letter-spacing:.08em;opacity:.75;margin-left:8px}
#storm .schem{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.96);width:min(980px,86vw);padding:12px;border-radius:20px;background:#070c14e6;border:1px solid #9fe8ff55;opacity:0;visibility:hidden;transition:opacity .3s,transform .3s;z-index:3}#storm .schem.on{opacity:1;visibility:visible;transform:translate(-50%,-50%);pointer-events:auto}#storm .schem .sv2{position:relative;border-radius:12px;overflow:hidden;background:#000}#storm .schem video{display:block;width:100%}#storm .schem .sv2::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0000 0 2px,#0007 2px 3px)}#storm .schem p{display:flex;justify-content:space-between;margin:9px 4px 0;font:500 10px Orbitron,DotGothic16,sans-serif;letter-spacing:.18em}
body.storm-rest canvas{cursor:default!important}body.storm-rest #storm .esc{display:none}
#storm .spd{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:420px;text-align:center}#storm .spd svg{width:420px;height:70px;overflow:visible}
#storm .spd b{position:absolute;left:0;right:0;top:26px;font-size:26px;font-weight:900;letter-spacing:.08em}#storm .spd span{position:absolute;left:0;right:0;top:56px;font-size:9px;letter-spacing:.3em;opacity:.75}
#storm .big{position:absolute;left:50%;top:18%;transform:translateX(-50%);text-align:center;display:none;text-shadow:2px 0 #ff2a6d,-2px 0 #2af6ff;white-space:nowrap}#storm .big b{font-size:30px;font-weight:900;letter-spacing:.2em}#storm .big span{display:block;font:400 15px DotGothic16;letter-spacing:.5em;margin-top:6px}
#storm .lock{position:absolute;transform:translate(-50%,-50%);border:2px solid #2af6ff;filter:drop-shadow(0 0 6px #2af6ff);clip-path:polygon(0 0,32% 0,32% 3px,3px 3px,3px 32%,0 32%,0 0,100% 0,100% 32%,calc(100% - 3px) 32%,calc(100% - 3px) 3px,68% 3px,68% 0,100% 0,100% 100%,68% 100%,68% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 68%,100% 68%,100% 100%,0 100%,0 68%,3px 68%,3px calc(100% - 3px),32% calc(100% - 3px),32% 100%,0 100%)}
#storm .lock.threat{border-color:#ffb347;filter:drop-shadow(0 0 6px #ffb347);opacity:.85}#storm .lock.hot{border-color:#ff2a6d;filter:drop-shadow(0 0 8px #ff2a6d);opacity:1;animation:slockp .35s ease-in-out infinite alternate}@keyframes slockp{to{transform:translate(-50%,-50%) scale(.86)}}#storm .lt{position:absolute;font-size:9px;letter-spacing:.2em;color:#9fe8ff;white-space:nowrap}
body.storm-on canvas{cursor:none}#storm .ret{position:absolute;width:46px;height:46px;transform:translate(-50%,-50%)}#storm .ret::before{content:"";position:absolute;left:50%;top:50%;transform:translate(-50%,-30%);border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:15px solid #2af6ff;filter:drop-shadow(0 0 6px #2af6ff)}#storm .ret::after{content:"";position:absolute;inset:0;border:1px solid #2af6ff88;border-radius:50%}
#storm .gap{position:absolute;transform:translate(-50%,-50%);border:2px dashed #ff2a6d;border-radius:50%;display:none;box-shadow:0 0 20px #ff2a6d66}
#storm .keys{position:absolute;left:50%;top:62%;transform:translateX(-50%);display:flex;gap:18px;font-size:10px;letter-spacing:.22em;opacity:0;transition:opacity .4s}#storm .keys.on{opacity:.9}#storm .keys kbd{font:900 10px Orbitron;padding:4px 8px;border-radius:6px;background:#ffffff22;border:1px solid #ffffff55;margin-right:6px}
#storm .esc{position:absolute;left:50%;top:18px;transform:translateX(-50%);font-size:10px;letter-spacing:.2em;opacity:.65}#storm .esc kbd{font:900 9px Orbitron;padding:3px 7px;border-radius:6px;background:#fff;color:#0a0816;margin-right:6px}
#storm .fade{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s}#storm .fade.blk{background:#000}#storm .fade.on{opacity:1}
@keyframes psyhue{0%{color:#ff4fd8}25%{color:#ffd400}50%{color:#2af6ff}75%{color:#7cff3a}100%{color:#ff4fd8}}@keyframes psyrot{to{filter:hue-rotate(360deg)}}
#storm .tr b,#storm .tl b{animation:psyhue 9s linear infinite}#storm .spd svg,#storm .opt .bar{animation:psyrot 7s linear infinite}
#storm .bridge{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);text-align:center;display:none}#storm .bridge b{display:block;font-size:22px;font-weight:900;letter-spacing:.3em}#storm .bridge span{font:400 13px DotGothic16;letter-spacing:.4em;opacity:.8}`;

export function createStorm(host) {
  const { renderer } = host; const S = { on: false, mode: 'off', t: 0, ready: false };
  const W = () => innerWidth, H = () => innerHeight;
  // ---------- DOM ----------
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'storm';
  d.innerHTML = `<div class="vig"></div><div class="esc"><kbd>ESC</kbd>ABORT · 中止</div><div class="tl"><b>STAGE 2 · CALIBRATE THE SHIP</b><span>船体調整 · ストームカント号</span></div>
    <div class="tr"><i>CONTINUUM EXIT IN</i><b class="dist">6.00 KM</b><span class="tmr">01:00 · 残り</span></div>
    <div class="com"><div class="fd"><video data-w="comms" src="audio/pilot_feed.mp4" muted playsinline loop preload="auto"></video><video data-w="gravity" src="audio/gravity_feed.mp4" muted playsinline loop preload="auto"></video><video data-w="psy" src="audio/psy_feed.mp4" muted playsinline loop preload="auto"></video><img alt=""></div><div class="tx"><b></b><i></i><p></p></div></div>
    <div class="opt"><i><span>OPTIMUM · 最適</span><span class="optp">0%</span></i><div class="bar"><div class="optb" style="width:0"></div></div></div>
    <div class="hull"><i><span>HULL · 船体</span><span class="hullp">100%</span></i><div class="bar"><div class="hullb"></div></div></div>
    <div class="kills"><i><span>MICRODOTS · 撃破</span><span></span></i><div class="tal"><div><u data-d="0"></u><b>0</b></div><div><u data-d="1"></u><b>0</b></div><div><u data-d="2"></u><b>0</b></div></div></div>
    <div class="spd"><svg viewBox="0 0 420 70"><path d="M20 66 A420 420 0 0 1 400 66" fill="none" stroke="#ffffff22" stroke-width="5"/><path class="arc" d="M20 66 A420 420 0 0 1 400 66" fill="none" stroke="#2af6ff" stroke-width="5" stroke-dasharray="400" stroke-dashoffset="400" style="filter:drop-shadow(0 0 6px #2af6ff)"/></svg><b class="sv">0.00 c</b><span>VELOCITY · 速度</span></div>
    <div class="big"><b></b><span></span></div><div class="locks"></div><div class="gap"></div><div class="ret"></div>
    <div class="keys"><span><kbd>← → ↑ ↓</kbd>STEER</span><span><kbd>MOUSE</kbd>AIM</span><span><kbd>CLICK / SPACE</kbd>FIRE</span></div>
    <div class="bridge"><b>STORMCUNT</b><span>ブリッジ · BRIDGE</span></div>
    <div class="rest"><div class="tal"><div><u data-d="0"></u><b><em style="font-style:normal">0</em><small>GOLD · 金</small></b></div><div><u data-d="1"></u><b><em style="font-style:normal">0</em><small>BLUE · 青</small></b></div><div><u data-d="2"></u><b><em style="font-style:normal">0</em><small>BLACK · 黒</small></b></div></div>
      <div class="go"><button class="vs">VIEW SCHEMATIC<span>設計図 · S</span></button><button class="bk">BACK TO THE STREET ▶<span>街へ · SPACE</span></button></div></div>
    <div class="schem"><div class="sv2"><video playsinline preload="none" src="audio/schematic.mp4"></video></div><p><span>SC:3K · SCHEMATIC FEED</span><b>ESC · 戻る</b></p></div>
    <div class="fade"></div>`;
  document.body.appendChild(d); const q = s => d.querySelector(s);
  const hudEls = ['.tl', '.tr', '.opt', '.hull', '.kills', '.spd', '.ret', '.locks'].map(q);
  const hudShow = v => hudEls.forEach(e => e.style.visibility = v ? 'visible' : 'hidden');
  const big = (en, jp, ms) => { const b = q('.big'); b.querySelector('b').textContent = en; b.querySelector('span').textContent = jp; b.style.display = 'block'; clearTimeout(big.t); if (ms) big.t = setTimeout(() => b.style.display = 'none', ms); };
  const fade = (on, black) => { const f = q('.fade'); f.classList.toggle('blk', !!black); f.classList.toggle('on', on); };
  // ---------- audio ----------
  const AC = () => host.ac && host.ac(); const vo = {}; let voSrc = null; const portraits = {};
  const loadVo = () => Object.keys(LINES).forEach(k => { if (vo[k]) return; vo[k] = 1; getAudio(`audio/storm_${k}.mp3`).catch(() => null).then(a => { if (a && AC()) AC().decodeAudioData(a).then(b => vo[k] = b).catch(() => {}); }).catch(() => {}); });
  const say = (k) => { const [who, txt] = LINES[k], c = CREW[who], com = q('.com'); com.querySelector('b').textContent = c.name; com.querySelector('b').style.color = c.col; com.querySelector('i').textContent = c.jp;
    const img = com.querySelector('img'); let hit = false; com.querySelectorAll('video').forEach(v => { const me = v.dataset.w === who; hit = hit || me; v.style.display = me ? 'block' : 'none'; if (me) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); }); img.style.display = hit ? 'none' : 'block'; if (!hit) img.src = portraits[who] || '';
    com.classList.add('on'); const p = com.querySelector('p'); p.textContent = ''; let i = 0; const b = vo[k] instanceof AudioBuffer ? vo[k] : null, dur = b ? b.duration : 3;
    clearInterval(say.iv); say.iv = setInterval(() => { i++; p.textContent = txt.slice(0, Math.ceil(txt.length * i / (dur * 30))); if (p.textContent.length >= txt.length) clearInterval(say.iv); }, 33);
    try { voSrc && voSrc.stop(); } catch (e) {} voSrc = null; const ac = AC(); if (b && ac) { const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 1; s.buffer = b; s.connect(g).connect(ac.destination); s.start(); voSrc = s; }
    clearTimeout(say.to); say.to = setTimeout(() => { com.classList.remove('on'); com.querySelectorAll('video').forEach(v => v.pause()); }, (dur + 1.6) * 1000); return dur; };
  const SND = { eng: null };
  const noiseBuf = (sec, brown) => { const ac = AC(), b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), x = b.getChannelData(0); let l = 0; for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; x[i] = l * 3.5; } else x[i] = w; } return b; };
  const sndStart = () => { const ac = AC(); if (!ac || SND.eng) return; const out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); out.gain.linearRampToValueAtTime(1, ac.currentTime + 1.5);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; const eg = ac.createGain(); eg.gain.value = .05; lp.connect(eg).connect(out);
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(); o1.type = o2.type = 'sawtooth'; o1.frequency.value = 52; o2.frequency.value = 78.5; o1.connect(lp); o2.connect(lp); o1.start(); o2.start();
    const bed = ac.createBufferSource(); bed.buffer = noiseBuf(4, true); bed.loop = true; const bl = ac.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 700; const bg = ac.createGain(); bg.gain.value = .22; bed.connect(bl).connect(bg).connect(out); bed.start();
    const wind = ac.createBufferSource(); wind.buffer = noiseBuf(3, false); wind.loop = true; const wb = ac.createBiquadFilter(); wb.type = 'bandpass'; wb.frequency.value = 900; wb.Q.value = .6; const wg = ac.createGain(); wg.gain.value = .025; wind.connect(wb).connect(wg).connect(out); wind.start();
    SND.eng = { out, o1, o2, lp, wb, wg, nodes: [o1, o2, bed, wind] }; };
  const sndStop = () => { const e = SND.eng; if (!e) return; const ac = AC(); e.out.gain.setTargetAtTime(0, ac.currentTime, .3); setTimeout(() => e.nodes.forEach(n => { try { n.stop(); } catch (x) {} }), 1500); SND.eng = null; };
  const SFX = {}, SFXN = ['cannon1', 'cannon2', 'cannon3', 'cannon4', 'boom1', 'boom2', 'blast1', 'blast2', 'pass1', 'pass2', 'swell', 'turn1', 'turn2', 'ui_open', 'ui_unlock', 'scan'];
  const sfxLoad = () => { const ac = AC(); if (!ac || SFX.loading) return; SFX.loading = true; SFXN.forEach(n => getAudio('audio/sfx_' + n + '.mp3').then(b => ac.decodeAudioData(b)).then(buf => { SFX[n] = buf; }).catch(() => {})); };
  const live = []; const sfx = (n, vol = 1, rate = 1, max = 99) => { const ac = AC(), buf = SFX[n]; if (!ac || !buf) return null; const same = live.filter(l => l.n === n && l.end > ac.currentTime); if (same.length >= max) { try { same[0].s.stop(); } catch (e) {} }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); if (sfx.pan && ac.createStereoPanner) { const pn = ac.createStereoPanner(); pn.pan.value = sfx.pan; g.connect(pn); pn.connect(ac.destination); sfx.pan = 0; } else g.connect(ac.destination); s.start(); const l = { n, s, g, end: ac.currentTime + buf.duration / rate }; live.push(l); s.onended = () => { const i = live.indexOf(l); if (i >= 0) live.splice(i, 1); }; return l; };
  const pick = a => a[(Math.random() * a.length) | 0];
  const zap = () => { if (SFX.cannon1) { sfx(pick(['cannon1', 'cannon2', 'cannon3', 'cannon4']), .32, rr(.94, 1.08), 3); return; } const ac = AC(); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'square'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(260, t + .09); g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.0005, t + .1); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .12); };
  const boom = (v = 1, low = 900, len = .7) => { const ac = AC(); if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noiseBuf(len + .1, false); f.type = 'lowpass'; f.frequency.setValueAtTime(low, t); f.frequency.exponentialRampToValueAtTime(80, t + len); g.gain.setValueAtTime(.32 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(ac.destination); s.start(t); };
  const thunder = () => { const ac = AC(); if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noiseBuf(3.2, true); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + 3); s.connect(f).connect(g).connect(ac.destination); s.start(t); };
  // ---------- shared bits ----------
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const U = { t: { value: 0 }, flash: { value: 0 }, boost: { value: 0 }, off: { value: 0 }, clear: { value: 0 } };
  const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: NOISE + `uniform float t, flash, clear; varying vec3 vP; void main(){ vec3 d = vP; float c = fbm(d*3.+vec3(0.,0.,t*.05)); float c2 = fbm(d*7.-vec3(t*.03,0.,0.));
      /* the psychedelic continuum: domain-warped colour that keeps sliding round the wheel */ float w = fbm(d*2.2 + vec3(c*1.6, c2*1.3, t*.04)); vec3 hue = .5 + .5*cos(6.2832*(vec3(0.,.33,.67) + w*1.3 + d.y*.25 + t*.025));
      vec3 base = hue * (.04 + .11*smoothstep(-.2,.7,w + d.y*.3)); base += (.5 + .5*cos(6.2832*(vec3(.6,.1,.35) + c2*2. - t*.03))) * .07 * smoothstep(.15,.6,c2);
      base += vec3(1.,.55,1.)*flash*smoothstep(.0,.8,c+.4)*smoothstep(-.2,.7,d.y)*1.;
      vec3 night = mix(vec3(.02,.045,.1), vec3(.1,.2,.38), smoothstep(-.2,.5,d.y)); float stars = step(.9985, fract(sin(dot(floor(d*900.), vec3(12.9898,78.233,45.164)))*43758.5453)) * smoothstep(-.1,.3,d.y);
      vec3 md = normalize(vec3(.25,.32,-1.)); float mo = max(0., dot(d, md)); night += vec3(.95,.97,1.)*smoothstep(.9994,.9997,mo)*3. + vec3(.35,.45,.7)*pow(mo, 60.)*.8 + stars*1.4;
      night += vec3(.08,.1,.16)*smoothstep(.3,.8,c2)*smoothstep(.4,-.2,d.y); base = mix(base, night, clear); gl_FragColor = vec4(base,1.); }` });
  // ---------- flight scene ----------
  const F = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(64, 1, .1, 900) }; F.scene.fog = new THREE.FogExp2(0x070b16, .0085);
  F.scene.add(new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), skyMat()));
  const tunnel = (rad, a, spd) => { const g = new THREE.CylinderGeometry(rad, rad, 900, 64, 1, true); g.rotateX(Math.PI / 2); F.scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: U,
      vertexShader: 'varying vec3 vW; varying float vZ; void main(){ vW = position; vec4 mv = modelViewMatrix*vec4(position,1.); vZ = -mv.z; gl_Position = projectionMatrix*mv; }',
      fragmentShader: NOISE + `uniform float t, flash, boost, off, clear; varying vec3 vW; varying float vZ; void main(){ float ang = atan(vW.y, vW.x); vec3 p = vec3(cos(ang)*2.2, sin(ang)*2.2, vW.z*.018 - off*.018*${spd.toFixed(2)});
        float c = fbm(p) + .35*fbm(p*2.7+3.); float dens = smoothstep(-.05,.55,c); vec3 hue = .5 + .5*cos(6.2832*(vec3(0.,.33,.67) + c*1.4 + p.z*.35 + t*.04)); vec3 col = hue * mix(.03, .22, smoothstep(.2,.9,c));
        float side = smoothstep(-1.,1.,sin(ang+.6)); col += vec3(1.,.55,1.)*flash*dens*pow(side,3.)*.9; col += hue*.12*boost;
        float fade = smoothstep(4.,40.,vZ) * (1.-smoothstep(260.,520.,vZ)); gl_FragColor = vec4(col, dens*${a.toFixed(2)}*fade*(1.-clear)); }` }))); };
  tunnel(70, .95, .9); tunnel(46, .7, 1.1); tunnel(28, .45, 1.3);
  F.hemi = new THREE.HemisphereLight(0xb48cff, 0x14081c, 1.0); F.scene.add(F.hemi); const rim = new THREE.DirectionalLight(0xff9ae6, 3.0); rim.position.set(10, 25, -60); F.scene.add(rim);
  const key = new THREE.DirectionalLight(0xf0e0ff, 2.0); key.position.set(-30, 40, 20); F.scene.add(key); const bolt = new THREE.DirectionalLight(0xffb0ff, 0); bolt.position.set(40, 60, -80); F.scene.add(bolt);
  // rocks
  /* microdots (Paul, 27 Dec, from his macro photo): stubby cut plugs of gelatine, a rough waxy skin that catches the light, ends sliced a little crooked. Six shapes in three colours: blue, black and gold/light brown */
  const DOT_COL = [[.617, .9, .17], [.03, .25, .012], [.082, .72, .17], [.608, .85, .11], [.06, .2, .017], [.088, .62, .25]];
  const dotTex = (() => { /* the pitted skin, tiled, as one bump map with a matching gloss map: small crowded lumps with pinholes between them */ const N = 512, H = new Float32Array(N * N), hs = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
    const cell = (u, v, n, k) => { const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let d = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = (xi + i + n) % n, cy = (yi + j + n) % n, dx = xi + i + hs(cx, cy, k) - x, dy = yi + j + hs(cx, cy, k + 1) - y; d = Math.min(d, dx * dx + dy * dy); } return Math.sqrt(d); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; H[y * N + x] = (1 - cell(u, v, 11, 1)) * .3 + (1 - cell(u, v, 34, 5)) * .4 + (1 - cell(u, v, 79, 9)) * .3; }
    const mk = f => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const q = Math.max(0, Math.min(255, f(H[i]) * 255)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = q; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    return { bump: mk(h => (h - .3) * 1.7), rough: mk(h => .95 - (h - .3) * 1.1) }; })();
  const rockGeos = DOT_COL.map((hc, k) => { const h = [1.5, 1.75, 1.3, 1.85, 1.45, 1.6][k], bulge = [.05, .09, .03, .07, .1, .04][k], bev = .13, pts = [], ph = k * 7.3; let i;
    for (i = 0; i < 7; i++) pts.push(new THREE.Vector2((1 - bev) * i / 7, -h / 2)); for (i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(1 - bev + Math.cos(a) * bev, -h / 2 + bev + Math.sin(a) * bev)); }
    for (i = 1; i < 10; i++) pts.push(new THREE.Vector2(1, -h / 2 + bev + (h - 2 * bev) * i / 10)); for (i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(1 - bev + Math.cos(a) * bev, h / 2 - bev + Math.sin(a) * bev)); } for (i = 6; i >= 0; i--) pts.push(new THREE.Vector2((1 - bev) * i / 7, h / 2));
    const g = new THREE.LatheGeometry(pts, 44), p = g.attributes.position, nm = g.attributes.normal, uv = g.attributes.uv, cols = new Float32Array(p.count * 3), c = new THREE.Color(), v = new THREE.Vector3();
    /* slices: the two cut ends lean, and a knife has taken a flat or two off the side */ const cuts = [[.2, 1, .1, .82], [-.14, -1, .16, .84], [1, .12, .3, .9], [-.55, .3, .85, .93], [.35, -.8, -.7, [1.02, 1.12, .96, 1.2, 1.04, 1.1][k]]].map(([x, y, z, d], j) => { const n = new THREE.Vector3(x + Math.sin(ph + j) * .16, y, z + Math.cos(ph * 1.3 + j) * .16).normalize(); return { n, d: j < 2 ? h / 2 * .97 : d }; });
    for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const cap = Math.abs(nm.getY(i)) > .75, an = Math.atan2(v.z, v.x);
      if (cap) uv.setXY(i, v.x * .34 + .5 + k * .17, v.z * .34 + .5); else uv.setXY(i, uv.getX(i) * 2, v.y * .34 + k * .23);
      const r = 1 + bulge * (1 - Math.pow(v.y / (h / 2), 2)) + Math.sin(an * 2 + ph) * .04 + Math.sin(an * 3 - ph + v.y * 2) * .025; v.x *= r; v.z *= r; for (const q of cuts) { const o = v.dot(q.n) - q.d; if (o > 0) v.addScaledVector(q.n, -o * .92); }
      const lump = Math.sin(v.x * 9 + ph) * Math.sin(v.y * 8 - ph) * Math.sin(v.z * 9 + 1) * .018; v.multiplyScalar(1 + lump); p.setXYZ(i, v.x, v.y, v.z);
      const w = .5 + .5 * Math.sin(v.x * 3.1 + ph) * Math.sin(v.z * 2.7 + v.y * 2.3); c.setHSL(hc[0] + (w - .5) * .02, hc[1], hc[2] * (.82 + w * .36)); cols.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals(); { const n2 = g.attributes.normal, row = pts.length, last = 44 * row; for (i = 0; i < row; i++) { v.set(n2.getX(i) + n2.getX(last + i), n2.getY(i) + n2.getY(last + i), n2.getZ(i) + n2.getZ(last + i)).normalize(); n2.setXYZ(i, v.x, v.y, v.z); n2.setXYZ(last + i, v.x, v.y, v.z); } } /* no seam down the side */ return g; });
  const rockMats = DOT_COL.map((hc, k) => { const m = new THREE.MeshStandardMaterial({ roughness: .7, roughnessMap: dotTex.rough, bumpMap: dotTex.bump, bumpScale: 3.6, metalness: 0, vertexColors: true, emissive: new THREE.Color().setHSL(hc[0], hc[1], hc[2] * .8), emissiveIntensity: .16 });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{ float fr = pow(1. - max(0., dot(normalize(vViewPosition), normal)), 3.); outgoingLight += fr * vec3(.62,.5,.85) * ' + (k % 3 === 1 ? '.16' : '.07') + '; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'dot' + (k % 3 === 1 ? 1 : 0); return m; }); /* a thin rim of the continuum's light keeps the black ones readable against the dark */
  const PER = 70, rockSets = rockGeos.map((g, k) => { const m = new THREE.InstancedMesh(g, rockMats[k], PER); m.count = 0; m.frustumCulled = false; F.scene.add(m); return m; });
  const rocks = []; const dmy = new THREE.Object3D();
  const spawnRock = (o = {}) => { if (rocks.length >= PER * 6 - 2) return null; const a = rr(0, 6.283), lane = R() < (o.lane ?? .35), rad = lane ? rr(0, 6) : Math.pow(R(), .7) * 26 + 3;
    const r = Object.assign({ k: (R() * 6) | 0, x: lane ? rr(-7, 7) : Math.cos(a) * rad, y: lane ? rr(-4, 4) : Math.sin(a) * rad * .7, z: -RANGE + rr(0, 40), s: lane ? rr(.7, 2.6) : Math.pow(R(), 2.2) * 5.5 + .6, rx: rr(0, 6), ry: rr(0, 6), sp: rr(-.6, .6), hp: 1, vx: rr(-.6, .6), vy: rr(-.4, .4) }, o);
    r.hp = r.hp || (r.s > 4.2 ? 2 : 1); /* one shot for most rocks, two for the biggest */ rocks.push(r); return r; };
  // gaussian data field: splats scrolled in the shader
  const splatMat = (op, scroll) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { op: { value: op }, boost: U.boost, off: U.off, sc: { value: scroll ? 1 : 0 } },
    vertexShader: `attribute float sz; attribute vec3 color; varying vec3 vC; varying float vF; uniform float boost, off, sc; void main(){ vC = color; vec3 p = position; if (sc > .5) p.z = mod(p.z + off, ${RANGE.toFixed(1)}) - ${RANGE.toFixed(1)} + 8.; vec4 mv = modelViewMatrix*vec4(p,1.); vF = smoothstep(260.,30.,-mv.z)*smoothstep(1.5,8.,-mv.z); gl_PointSize = sz*(300./-mv.z)*(1.+boost*.6); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: 'uniform float op; varying vec3 vC; varying float vF; void main(){ vec2 d = gl_PointCoord-.5; float g = exp(-dot(d,d)*18.); gl_FragColor = vec4(vC*g*op*vF, 1.); }' });
  const splatGeo = (N, fill, size) => { const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), c = new THREE.Color(); for (let i = 0; i < N; i++) { fill(i, pos, c); col.set([c.r, c.g, c.b], i * 3); sz[i] = size * rr(.5, 1.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); return g; };
  const addPts = (g, m) => { const p = new THREE.Points(g, m); p.frustumCulled = false; F.scene.add(p); return p; };
  addPts(splatGeo(9000, (i, p, c) => { p.set([Math.round(rr(-14, 14)) * 3, Math.round(rr(-8, 8)) * 3, rr(-RANGE, 0)], i * 3); c.setHSL(R(), .9, .58); }, .5), splatMat(.55, true));
  addPts(splatGeo(14000, (i, p, c) => { const a = rr(0, 6.283), rad = rr(6, 34); p.set([Math.cos(a) * rad, Math.sin(a) * rad * .75, rr(-RANGE, 0)], i * 3); c.setHSL(R(), .85, rr(.4, .7)); }, .8), splatMat(.22, true));
  // scan shells around locked rocks
  const shellGeo = splatGeo(260, (i, p, c) => { const v = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(1.15); p.set([v.x, v.y, v.z], i * 3); c.setHSL(.52, 1, .6); }, .35);
  const shells = [0, 1, 2].map(() => { const p = addPts(shellGeo, splatMat(.9, false)); p.visible = false; return p; });
  // rain / speed streaks
  const rainMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { off: U.off, boost: U.boost },
    vertexShader: `attribute float aEnd; uniform float off, boost; varying float vA; varying float vH; void main(){ vec3 p = position; vH = fract(position.x*.031 + position.y*.017 + position.z*.004); p.z = mod(p.z + off*1.4, 170.) - 160.; p.z += aEnd*(2.5 + boost*10.); p.y -= aEnd*.3; vA = aEnd; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: 'uniform float boost; varying float vA; varying float vH; void main(){ vec3 h = .55 + .45*cos(6.2832*(vec3(0.,.33,.67) + vH)); gl_FragColor = vec4(mix(h, vec3(1.), .25 + boost*.3)*(.32+boost*.3)*(1.-vA*.6), 1.); }' });
  { const N = 2600, pos = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = rr(-30, 30), y = rr(-18, 18), z = rr(-160, 10); pos.set([x, y, z, x + .02, y, z], i * 6); e.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1)); const l = new THREE.LineSegments(g, rainMat); l.frustumCulled = false; F.scene.add(l); }
  // storm puffs
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 40; i++) { const x = 128 + rr(-60, 60), y = 128 + rr(-40, 40), r = rr(30, 80), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
    const tex = new THREE.CanvasTexture(c); F.puffs = []; for (let i = 0; i < 80; i++) { const a = rr(0, 6.283), rad = rr(10, 40); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(.16, .19, .26), transparent: true, opacity: .5, depthWrite: false, rotation: rr(0, 6) }));
      sp.position.set(Math.cos(a) * rad, Math.sin(a) * rad * .7, rr(-RANGE, 0)); sp.scale.setScalar(rr(18, 42)); sp.userData.a = a; F.scene.add(sp); F.puffs.push(sp); } }
  // lightning bolt
  const boltLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(3.4, 1.6, 3.8), toneMapped: false, fog: false })); boltLine.visible = false; F.scene.add(boltLine);
  const newBolt = () => { const pts = []; let p = new THREE.Vector3(rr(-120, 120), 80, rr(-280, -180)); pts.push(p.clone()); for (let i = 0; i < 24; i++) { p = p.clone().add(new THREE.Vector3(rr(-6, 6), -rr(4, 7), rr(-3, 3))); pts.push(p.clone()); } boltLine.geometry.dispose(); boltLine.geometry = new THREE.BufferGeometry().setFromPoints(pts); };
  // the ship
  F.cam.position.set(0, 2.1, 7.6);
  const ship = new THREE.Group(); F.scene.add(ship); const shipPiv = new THREE.Group(); ship.add(shipPiv);
  const spot = new THREE.SpotLight(0xd8ecff, 900, 160, .32, .6, 1.6); spot.position.set(0, .3, -2); ship.add(spot); ship.add(spot.target); spot.target.position.set(0, -.5, -40);
  const flares = []; [[-.55, .05, 2.6], [.55, .05, 2.6], [0, .35, 2.7]].forEach(([x, y, z]) => { [[.36, 0xcfe2ff], [.2, 0xffffff]].forEach(([s, col]) => /* small, near-white engine glints: the old big blue halos washed over the hull */ { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.setScalar(s); sp.userData.s = s; ship.add(sp); flares.push(sp); }); });
  const eng = new THREE.PointLight(0xe6eeff, 7, 8, 2); eng.position.set(0, 0, 3); ship.add(eng);
  let shipMeshes = [], shipWire = null;
  /* white contrails off the wingtips: a ribbon each, laid in the wing plane so a barrel roll twists them, drifting back with the storm and fading out */
  const TR = { N: 56, tips: [new THREE.Vector3(-1.7, .02, 1.2), new THREE.Vector3(1.7, .02, 1.2)], init: false, list: [] };
  { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(.94,.96,1.), vA); }' });
    TR.tips.forEach(() => { const N = TR.N, g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(N * 2), 1));
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; F.scene.add(m);
      TR.list.push({ m, p: Array.from({ length: N }, () => new THREE.Vector3()), sd: Array.from({ length: N }, () => new THREE.Vector3(1, 0, 0)), k: new Float32Array(N) }); }); }
  const trTmp = new THREE.Vector3(), trSide = new THREE.Vector3();
  const trailTick = (dt, speed, k) => { ship.updateMatrixWorld(true); trSide.set(1, 0, 0).transformDirection(ship.matrixWorld); TR.acc = (TR.acc || 0) + dt; const steps = Math.min(4, Math.floor(TR.acc * 60)); TR.acc -= steps / 60; const drift = speed / 60 * .03; /* short and lifting a touch, so it stays in the chase camera's view instead of streaming under it */ /* sampled at a fixed 60 a second, so the trail is the same length at any frame rate */
    TR.list.forEach((T, j) => { trTmp.copy(TR.tips[j]).applyMatrix4(ship.matrixWorld); const N = TR.N;
      if (!TR.init) for (let i = 0; i < N; i++) { T.p[i].copy(trTmp); T.p[i].z += i * .3; T.sd[i].copy(trSide); T.k[i] = 0; }
      for (let s2 = 0; s2 < steps; s2++) for (let i = N - 1; i > 0; i--) { T.p[i].copy(T.p[i - 1]); T.p[i].z += drift; T.p[i].y += .011; T.sd[i].copy(T.sd[i - 1]); T.k[i] = T.k[i - 1]; } T.p[0].copy(trTmp); T.sd[0].copy(trSide); T.k[0] = k;
      const pa = T.m.geometry.attributes.position, aa = T.m.geometry.attributes.aA;
      for (let i = 0; i < N; i++) { const u = i / (N - 1), w = .03 + u * .13, P = T.p[i], D = T.sd[i]; pa.setXYZ(i * 2, P.x - D.x * w, P.y - D.y * w, P.z - D.z * w); pa.setXYZ(i * 2 + 1, P.x + D.x * w, P.y + D.y * w, P.z + D.z * w);
        const a = Math.pow(1 - u, 1.6) * Math.min(1, i / 3) * T.k[i]; aa.setX(i * 2, a); aa.setX(i * 2 + 1, a); }
      pa.needsUpdate = true; aa.needsUpdate = true; T.m.visible = true; }); TR.init = true; };
  const trailHide = () => { TR.list.forEach(T => T.m.visible = false); TR.init = false; };
  // bolts and blasts
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .6, 1.7), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const boltGeo = new THREE.CylinderGeometry(.07, .07, 3.4, 6); boltGeo.rotateX(Math.PI / 2); const shots = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(boltGeo, boltMat); m.visible = false; F.scene.add(m); shots.push({ m, on: false, v: new THREE.Vector3(), life: 0 }); }
  const blastGeo = splatGeo(160, (i, p, c) => { const v = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(rr(.2, 1)); p.set([v.x, v.y, v.z], i * 3); c.setHSL(R(), 1, rr(.55, .72)); }, .8);
  const blasts = []; for (let i = 0; i < 10; i++) { const mat = splatMat(1.4, false); mat.uniforms.k = { value: 0 }; mat.vertexShader = mat.vertexShader.replace('vec3 p = position;', 'vec3 p = position * k;'); mat.vertexShader = 'uniform float k;\n' + mat.vertexShader;
    const p = addPts(blastGeo, mat); p.visible = false; const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff7ae0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.visible = false; F.scene.add(fl);
    const li = new THREE.PointLight(0xc070ff, 0, 40, 1.8); F.scene.add(li); blasts.push({ p, fl, li, t: 9, s: 1 }); }
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.strokeStyle = '#fff'; for (let i = 0; i < 6; i++) { g.globalAlpha = [.08, .2, .5, 1, .5, .15][i]; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 104 + i * 3, 0, 6.283); g.stroke(); } return new THREE.CanvasTexture(c); })();
  const rings = []; for (let i = 0; i < 8; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: new THREE.Color(1.6, 1.1, .7), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.visible = false; F.scene.add(m); rings.push({ m, t: 9, s: 1 }); }
  const shatter = r => { blast(r.x, r.y, r.z, r.s * 1.25, true); const near = Math.max(.35, Math.min(1, 60 / Math.max(20, -r.z))); if (r.s > 2.4) sfx(pick(['blast1', 'blast2']), .55 * near, rr(.95, 1.05), 2); else sfx(pick(['boom1', 'boom2']), .6 * near, rr(.92, 1.1), 3); const g = rings.find(g => g.t > .6) || rings[0]; g.t = 0; g.s = r.s; g.m.position.set(r.x, r.y, r.z); g.m.visible = true;
    const n = 6 + Math.round(r.s * 2); for (let k = 0; k < n; k++) { const a = rr(0, 6.283), e = rr(-1, 1), sp = rr(5, 14) * (.6 + r.s * .25); const d = spawnRock({ x: r.x, y: r.y, z: r.z, s: r.s * rr(.14, .32), lane: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .8 + e, hp: 1 }); if (!d) break; d.debris = true; d.vz = rr(-8, 14); d.life = rr(.7, 1.3); d.sp = rr(-1.5, 1.5); }
    G.shake = Math.max(G.shake || 0, .12 + r.s * .04); };
  const blast = (x, y, z, s, quiet) => { const b = blasts.find(b => b.t > 1.2) || blasts[0]; b.t = 0; b.s = s; b.p.position.set(x, y, z); b.fl.position.set(x, y, z); b.li.position.set(x, y, z + 2); b.p.visible = b.fl.visible = true; if (quiet) return; if (SFX.blast1) sfx(s > 1 ? pick(['blast1', 'blast2']) : pick(['boom1', 'boom2']), s > 1 ? .8 : .35, rr(.9, 1.05), 3); else boom(Math.min(1.4, .5 + s * .2)); };
  // post
  F.composer = new EffectComposer(renderer); F.composer.addPass(new RenderPass(F.scene, F.cam)); F.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .85, .55, .72); F.composer.addPass(F.bloom);
  const fx = new ShaderPass({ uniforms: { tDiffuse: { value: null }, boost: U.boost, t: U.t, hit: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float boost, t, hit; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 c = vec2(.5,.47), d = vUv - c; float r = length(d); vec3 acc = vec3(0.);
        for (int i = 0; i < 8; i++){ float k = float(i)/7.; vec2 uv = vUv - d * k * (.004 + boost*.07*smoothstep(.22,.75,r)) * r * 2.; float ca = (.0015 + boost*.006 + hit*.01) * r * 2.; acc += vec3(texture2D(tDiffuse, uv + d*ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d*ca).b); }
        vec3 col = acc/8.; col *= 1. - smoothstep(.45, .95, r) * .55; col += (h(vUv*vec2(1311.,977.)+t) - .5) * .035;
        if (boost > .5) { float band = step(.975, h(vec2(floor(vUv.y*160.), floor(t*30.)))); col += band * vec3(.0,.35,.45) * .5; }
        col += vec3(.5,0.,.1) * hit * smoothstep(.3,.9,r); gl_FragColor = vec4(col, 1.); }` });
  F.composer.addPass(fx); F.composer.addPass(new OutputPass());
  // ---------- bridge scene ----------
  const B = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(42, 1, .05, 200), crew: [] };
  { const sc = B.scene; sc.fog = new THREE.Fog(0x05070d, 8, 30); sc.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), skyMat()));
    sc.add(new THREE.HemisphereLight(0x5a70a0, 0x0a0b12, 1.7)); [[0, 1.15], [-2.6, -.55], [0, -1.35], [2.6, -.55]].forEach(([x, z]) => { const sl = new THREE.SpotLight(0xffe2c4, 26, 7, .5, .6, 1.4); sl.position.set(x, 4.6, z + .3); sl.target.position.set(x, .8, z); sc.add(sl, sl.target); }); const kl = new THREE.DirectionalLight(0x9fb8e8, 1.2); kl.position.set(-4, 8, 6); sc.add(kl); B.kl = kl;
    const metal = new THREE.MeshStandardMaterial({ color: 0x1a1d24, metalness: .8, roughness: .35 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0e13, metalness: .6, roughness: .5 });
    // floor with a lit grid
    const fc = document.createElement('canvas'); fc.width = fc.height = 1024; const fg = fc.getContext('2d'); fg.fillStyle = '#0d1016'; fg.fillRect(0, 0, 1024, 1024); fg.strokeStyle = 'rgba(80,200,255,.25)'; fg.lineWidth = 2;
    for (let r = 60; r < 512; r += 56) { fg.beginPath(); fg.arc(512, 512, r, 0, 7); fg.stroke(); } for (let a = 0; a < 24; a++) { fg.beginPath(); fg.moveTo(512, 512); fg.lineTo(512 + Math.cos(a / 24 * 6.283) * 512, 512 + Math.sin(a / 24 * 6.283) * 512); fg.stroke(); }
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ map: ft, emissiveMap: ft, emissive: 0xffffff, emissiveIntensity: .6, metalness: .7, roughness: .4 })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    // hull ribs and the forward canopy, open to the storm
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const rib = new THREE.Mesh(new THREE.TorusGeometry(7, .035, 6, 40, Math.PI * .55), metal); rib.rotation.set(0, a, Math.PI / 2); rib.position.y = 0; sc.add(rib); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7, .035, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1, 1.4), toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = .02; sc.add(ring);
    // captain's dais
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, .4, 48), metal); dais.position.set(0, .2, 1.1); sc.add(dais);
    const dring = new THREE.Mesh(new THREE.TorusGeometry(1.3, .03, 6, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .5, 1.4), toneMapped: false })); dring.rotation.x = Math.PI / 2; dring.position.set(0, .41, 1.1); sc.add(dring);
    const chair = (x, z, ry, h) => { const g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = ry; const seat = new THREE.Mesh(new THREE.BoxGeometry(.62, .12, .58), dark); seat.position.y = .45; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(.62, .9, .1), dark); back.position.set(0, .95, .3); back.rotation.x = -.12; g.add(back); [-1, 1].forEach(s => { const arm = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, .5), metal); arm.position.set(s * .33, .68, .02); g.add(arm); });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, .45, 12), metal); post.position.y = .22; g.add(post); sc.add(g); return g; };
    chair(0, 1.15, 0, .4);
    // crew stations facing the canopy
    B.dna = [];
    B.stations = [[-2.6, -1.1, .55], [0, -1.9, 0], [2.6, -1.1, -.55]].map(([x, z, ry]) => { chair(x, z + .55, ry, 0);
      const cons = new THREE.Group(); cons.position.set(x, 0, z); cons.rotation.y = ry; const deskG = new THREE.Mesh(new THREE.BoxGeometry(1.3, .08, .5), metal); deskG.position.set(0, .8, -.25); cons.add(deskG);
      const si = B.dna.length, sc2 = document.createElement('canvas'); sc2.width = 768; sc2.height = 384; const st2 = new THREE.CanvasTexture(sc2); st2.colorSpace = THREE.SRGBColorSpace; st2.anisotropy = 4;
      B.dna.push({ c: sc2, g: sc2.getContext('2d'), tex: st2, rgb: [[255, 52, 64], [48, 255, 120], [56, 130, 255]][si], seq: Array.from({ length: 64 }, () => 'ACGT'[(Math.random() * 4) | 0]).join(''), spin: [1, -1.2, .85][si], ph: si * 2.1 }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({ map: st2, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) })); scr.position.set(0, 1.15, -.45); scr.rotation.x = -.35; cons.add(scr);
      const pl = new THREE.PointLight([0xff3440, 0x30ff78, 0x3882ff][B.dna.length - 1], 6, 3, 2); pl.position.set(0, 1.2, -.1); cons.add(pl); (B.pls ||= []).push(pl); sc.add(cons); return { x, z: z + .55, ry }; });
    // neural links: glowing arcs from the captain to each station
    B.links = B.stations.map(s => { const a = new THREE.Vector3(0, 2.2, 1.15), b = new THREE.Vector3(s.x, 1.55, s.z), m = a.clone().add(b).multiplyScalar(.5); m.y += 1.4;
      const curve = new THREE.QuadraticBezierCurve3(a, m, b), N = 220, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) { const fast = Math.random() < .25; ph.set([Math.random(), fast ? rr(.55, 1.1) : rr(.06, .3), rr(-1, 1) * .05, rr(-1, 1) * .05], i * 4); const c = new THREE.Color(); Math.random() < .18 ? c.setRGB(.5, 1.6, 2.2) : c.setRGB(2.2, rr(.5, .9), rr(.25, .6)); col.set([c.r, c.g, c.b], i * 3); sz[i] = fast ? rr(.05, .09) : rr(.02, .06); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
      const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { kk: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float sz; attribute vec3 color; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = sz*900./-mv.z; gl_Position = projectionMatrix*mv; }',
        fragmentShader: 'uniform float kk; varying vec3 vC; void main(){ vec2 d = gl_PointCoord-.5; float k = exp(-dot(d,d)*22.); gl_FragColor = vec4(vC*k*kk, 1.); }' })); pts.frustumCulled = false; sc.add(pts);
      const core = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineBasicMaterial({ color: new THREE.Color(.5, .14, .08), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sc.add(core); B.cores = (B.cores || []).concat(core);
      return { curve, pts, ph, N }; });
    B.composer = new EffectComposer(renderer); B.composer.addPass(new RenderPass(sc, B.cam)); B.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), .7, .5, .8)); B.composer.addPass(new OutputPass()); }
  // ---------- nav screen: the Captain sets the course before launch ----------
  const DEST = [{ en: 'CLEAR SKY', jp: '晴天', sub: 'STRAIGHT THROUGH THE CONTINUUM', col: [42, 246, 255], at: [.24, .42] },
    { en: 'THE OLD MOON', jp: '古い月', sub: 'OUT PAST THE MICRODOT FIELD', col: [255, 190, 90], at: [.52, .26] },
    { en: 'MANGA PINKO', jp: 'マンガピンコ', sub: 'LOCKED · NEEDS THE MANKO ARASHI', col: [255, 79, 216], at: [.8, .38], locked: true }];
  const NAV = { on: false, done: false, sel: 0, hov: -1, t: 0, goT: 0, deny: 0, stars: Array.from({ length: 140 }, () => [Math.random(), Math.random() * .62, Math.random()]) };
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; NAV.c = c; NAV.g = c.getContext('2d'); NAV.tex = new THREE.CanvasTexture(c); NAV.tex.colorSpace = THREE.SRGBColorSpace; NAV.tex.anisotropy = 4;
    NAV.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.25), new THREE.MeshBasicMaterial({ map: NAV.tex, toneMapped: false, transparent: true, opacity: .96, color: new THREE.Color(1.25, 1.25, 1.25), side: THREE.DoubleSide, depthWrite: false }));
    NAV.mesh.position.set(0, 2.42, -1.2); NAV.mesh.rotation.x = .1; B.scene.add(NAV.mesh);
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.56, 1.31)), new THREE.LineBasicMaterial({ color: new THREE.Color(.4, 1.6, 2), toneMapped: false })); fr.position.copy(NAV.mesh.position); fr.rotation.copy(NAV.mesh.rotation); B.scene.add(fr); NAV.fr = fr; }
  const navDraw = t => { const { g, c } = NAV, W = c.width, H = c.height, rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(2,8,16,.86)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(42,246,255,.07)'; g.lineWidth = 1; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    NAV.stars.forEach(([x, y, b]) => { g.fillStyle = `rgba(220,240,255,${.25 + b * .6 * (.7 + .3 * Math.sin(t * 2 + b * 9))})`; g.fillRect(x * W, 40 + y * H, 1.5 + b * 1.5, 1.5 + b * 1.5); });
    g.font = '700 22px Orbitron, monospace'; g.fillStyle = '#eaffff'; g.fillText('SET COURSE', 30, 44); g.font = '18px DotGothic16, monospace'; g.fillStyle = 'rgba(234,255,255,.7)'; g.fillText('航路設定 · CAPTAIN', 210, 43);
    g.textAlign = 'right'; g.font = '600 15px monospace'; g.fillStyle = 'rgba(42,246,255,.8)'; g.fillText(NAV.done ? 'COURSE LOCKED' : NAV.on ? 'AWAITING CAPTAIN' : 'PLOTTING…', W - 30, 42); g.textAlign = 'left';
    const home = [.1 * W, .62 * H]; g.fillStyle = '#fff'; g.beginPath(); g.arc(home[0], home[1], 6, 0, 7); g.fill(); g.font = '600 13px monospace'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText('STORMCUNT', home[0] - 34, home[1] + 24);
    const pick = NAV.hov >= 0 ? NAV.hov : NAV.sel;
    DEST.forEach((dd, i) => { const on = i === pick && (NAV.on || NAV.done), x = dd.at[0] * W, y = dd.at[1] * H + 40, a = dd.locked ? .35 : 1;
      g.setLineDash(dd.locked ? [4, 8] : [10, 6]); g.lineDashOffset = -t * 30; g.strokeStyle = rgba(dd.col, (on ? .95 : .3) * a); g.lineWidth = on ? 3 : 1.5; g.beginPath(); g.moveTo(home[0], home[1]); g.quadraticCurveTo((home[0] + x) / 2, Math.min(home[1], y) - 70, x, y); g.stroke(); g.setLineDash([]);
      const r = 10 + (on ? 4 + Math.sin(t * 6) * 2 : 0); g.strokeStyle = rgba(dd.col, a); g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fillStyle = rgba(dd.col, .9 * a); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
      // card
      const cw = 300, cx = 30 + i * (cw + 17), cy = H - 150, ch = 112; g.fillStyle = on ? rgba(dd.col, .16) : 'rgba(255,255,255,.04)'; g.fillRect(cx, cy, cw, ch); g.strokeStyle = rgba(dd.col, on ? 1 : .35 * (dd.locked ? .7 : 1)); g.lineWidth = on ? 3 : 1.5; g.strokeRect(cx, cy, cw, ch);
      g.fillStyle = rgba(dd.col, a); g.font = '700 14px monospace'; g.fillText('0' + (i + 1), cx + 14, cy + 26); g.font = '800 25px Orbitron, monospace'; g.fillStyle = dd.locked ? 'rgba(255,255,255,.4)' : '#fff'; g.fillText(dd.en, cx + 14, cy + 60);
      g.font = '17px DotGothic16, monospace'; g.fillStyle = rgba(dd.col, .85 * a + .1); g.fillText(dd.jp, cx + 200 - (dd.jp.length > 3 ? 46 : 0), cy + 27); g.font = '12px monospace'; g.fillStyle = 'rgba(255,255,255,' + (.65 * a + .1) + ')'; g.fillText(dd.sub, cx + 14, cy + 90);
      if (dd.locked && NAV.deny > 0 && i === pick) { g.fillStyle = `rgba(255,60,90,${Math.min(1, NAV.deny * 2)})`; g.font = '800 20px Orbitron, monospace'; g.fillText('ACCESS DENIED', cx + 40, cy - 14); } });
    if (NAV.on && !NAV.done) { g.textAlign = 'center'; g.font = '600 14px monospace'; g.fillStyle = `rgba(234,255,255,${.55 + .45 * Math.sin(t * 4)})`; g.fillText(window.__padOn ? 'STICK  CHOOSE     ✕  ENGAGE' : '←  →  CHOOSE     CLICK / ENTER  ENGAGE', W / 2, H - 14); g.textAlign = 'left'; }
    if (NAV.done) { const dd = DEST[NAV.sel]; g.textAlign = 'center'; g.font = '800 30px Orbitron, monospace'; g.fillStyle = rgba(dd.col, .6 + .4 * Math.sin(t * 14)); g.fillText('ENGAGING · ' + dd.en, W / 2, 104); g.textAlign = 'left'; }
    g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = (t * 40) % 3; y < H; y += 3) g.fillRect(0, y, W, 1); NAV.tex.needsUpdate = true; };
  const navCam = new THREE.Vector3(.12, 2.62, 1.05), navLook = new THREE.Vector3(0, 2.4, -1.2);
  const navBegin = () => { NAV.on = true; NAV.sel = 0; NAV.hov = -1; q('.ret').style.visibility = 'visible'; sfx('ui_open', .6); q('.bridge span').textContent = '航路設定 · SET COURSE'; };
  const navMove = d => { NAV.hov = -1; NAV.sel = (NAV.sel + d + DEST.length) % DEST.length; sfx('scan', .35, 1.4); };
  const navEngage = () => { if (!NAV.on || NAV.done) return; const dd = DEST[NAV.sel]; if (dd.locked) { NAV.deny = 1.2; sfx('scan', .5, .6); return; }
    NAV.done = true; NAV.goT = S.t + 1.8; sfx('ui_unlock', .7); q('.ret').style.visibility = 'hidden'; G.dest = NAV.sel; q('.tl b').textContent = 'STAGE 2 · COURSE: ' + dd.en; q('.tl span').textContent = '航路 · ' + dd.jp + ' · ストームカント号'; };
  const navHover = () => { M.ray.setFromCamera(M.ndc, B.cam); const h = M.ray.intersectObject(NAV.mesh, false)[0]; if (!h || !h.uv) { NAV.hov = -1; return -1; } const i = Math.max(0, Math.min(2, Math.floor((h.uv.x * 1024 - 30) / 317))); if (i !== NAV.hov && NAV.hov !== -2) { if (i !== NAV.sel) sfx('scan', .25, 1.6); NAV.sel = i; } NAV.hov = i; return i; };
  // ---------- loading ----------
  const loadGlb = async f => { const buf = await host.loadB64(f); return await new Promise((res, rej) => host.loader.parse(buf, '', res, rej)); };
  const seat = async (file, x, z, ry, y, ht, who) => { try { const g = await loadGlb(file), m = g.scene, bb = new THREE.Box3().setFromObject(m), k = ht / (bb.max.y - bb.min.y); m.scale.setScalar(k);
      m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'if (!(dot(outgoingLight, outgoingLight) < 400.)) outgoingLight = vec3(.05);\n#include <opaque_fragment>'); }; /* a few broken normals on the pilot gave NaN pixels, which the bloom spread over the whole picture in close-up */ } }); const grp = new THREE.Group(); grp.add(m); grp.position.set(x, y, z); grp.rotation.y = ry; B.scene.add(grp);
      const mixer = new THREE.AnimationMixer(m), clip = g.animations.find(a => a.name === 'sit') || g.animations.find(a => a.name === 'sitidle') || g.animations[0]; if (clip) { const a = mixer.clipAction(clip); a.play(); a.time = Math.random() * clip.duration; }
      const bones = {}; m.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; }); B.crew.push({ grp, mixer, who, m, bones, clips: g.animations, act: clip ? mixer.existingAction(clip) : null }); } catch (e) { console.warn('storm crew', file, e); } };
  const init = (async () => {
    try { const g = await loadGlb('ship-model.txt'), m = g.scene, bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = 6.4 / Math.max(sz.x, sz.y, sz.z);
      m.scale.setScalar(k); m.position.copy(c).multiplyScalar(-k); shipPiv.add(m); shipPiv.rotation.y = Math.PI / 2;
      { ship.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ship.matrixWorld).invert(), wb = new THREE.Box3(); m.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); wb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
        if (isFinite(wb.max.x)) { const x = Math.max(1.05, Math.max(-wb.min.x, wb.max.x) * .94), y = wb.min.y + (wb.max.y - wb.min.y) * .4, z = wb.min.z + (wb.max.z - wb.min.z) * .72; TR.tips[0].set(-x, y, z); TR.tips[1].set(x, y, z); } }
      m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.setHex(0x0c0e12); o.material.emissiveIntensity = .2; } o.material.transparent = true; o.userData.op = o.material.opacity; shipMeshes.push(o);
        o.material.onBeforeCompile = sh => { sh.uniforms.band = { value: 0 }; o.userData.sh = sh; sh.fragmentShader = 'uniform float band;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (band > .5 && mod(gl_FragCoord.y, 9.) < 4.5) discard;'); }; } });
      const wm = new THREE.LineBasicMaterial({ color: 0x3fd0ff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(shipPiv.matrixWorld).invert(); shipWire = new THREE.Group();
      m.traverse(o => { if (!o.isMesh) return; const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 40), wm); e.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); shipWire.add(e); }); shipWire.visible = false; shipPiv.add(shipWire);
    } catch (e) { console.warn('storm ship', e); }
    const [st0, st1, st2] = B.stations;
    await Promise.all([seat('corsair-model.txt', 0, 1.15, Math.PI, .4, 1.85, 'atticus'), seat('crew-pilot-2-model.txt', st1.x, st1.z, st1.ry + Math.PI, 0, 1.85, 'gravity'), seat('crew-antler-2-model.txt', st0.x, st0.z, st0.ry + Math.PI, 0, 1.9, 'psy'), seat('crew-sentinel-2-model.txt', st2.x, st2.z, st2.ry + Math.PI, 0, 1.95, 'comms')]);
    // portraits for the comms panel, shot on the bridge
    const rt = new THREE.WebGLRenderTarget(264, 192); rt.texture.colorSpace = THREE.SRGBColorSpace; const pc = new THREE.PerspectiveCamera(30, 264 / 192, .05, 30), cv = document.createElement('canvas'); cv.width = 264; cv.height = 192; const cx = cv.getContext('2d'), px = new Uint8Array(264 * 192 * 4);
    const studio = new THREE.Scene(); studio.background = new THREE.Color(0x08131c); studio.add(new THREE.HemisphereLight(0x9fc8ff, 0x101018, 1.6)); const sk = new THREE.DirectionalLight(0xffffff, 2.6); sk.position.set(1, 2, 3); studio.add(sk); const sr = new THREE.DirectionalLight(0x2af6ff, 2); sr.position.set(-3, 1, -2); studio.add(sr);
    B.crew.forEach(c => { if (c.who === 'atticus') return; const par = c.grp.parent, pos = c.grp.position.clone(), rot = c.grp.rotation.y; studio.add(c.grp); c.grp.position.set(0, 0, 0); c.grp.rotation.y = 0; c.mixer.update(.01); c.grp.updateMatrixWorld(true);
      let hb = null; c.m.traverse(o => { if (!hb && o.isBone && /head/i.test(o.name)) hb = o; }); const head = hb ? hb.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .08, 0)) : new THREE.Vector3(0, 1.2, 0); pc.position.set(head.x + .22, head.y + .04, head.z + .95); pc.lookAt(head);
      renderer.setRenderTarget(rt); renderer.render(studio, pc); par.add(c.grp); c.grp.position.copy(pos); c.grp.rotation.y = rot; renderer.readRenderTargetPixels(rt, 0, 0, 264, 192, px); renderer.setRenderTarget(null); const img = cx.createImageData(264, 192);
      for (let y = 0; y < 192; y++) img.data.set(px.subarray((191 - y) * 264 * 4, (192 - y) * 264 * 4), y * 264 * 4); cx.putImageData(img, 0, 0); portraits[c.who] = cv.toDataURL('image/jpeg', .85); });
    rt.dispose(); S.ready = true; })();
  // ---------- input ----------
  const M = { x: innerWidth / 2, y: innerHeight * .45, ndc: new THREE.Vector2(0, .1), down: false, ray: new THREE.Raycaster() };
  addEventListener('pointermove', e => { if (!S.on) return; M.x = e.clientX; M.y = e.clientY; M.moved = performance.now(); const rt = q('.ret'); if (rt) { rt.style.left = M.x + 'px'; rt.style.top = M.y + 'px'; } M.ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); }, true);
  addEventListener('pointerdown', e => { if (!S.on) return; if (S.mode === 'bridge' && NAV.on && e.button === 0) { if (navHover() >= 0) navEngage(); e.stopPropagation(); return; } if (S.mode === 'fly' && e.button === 0) { M.down = true; e.stopPropagation(); } }, true); addEventListener('pointerup', () => { M.down = false; }, true);
  const keys = new Set(); const kd = e => { if (!S.on) return; const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (HOME.rest) { if (k === 'escape' || k === ' ' || k === 'enter' || k === 's') e.preventDefault(); if (SC2.on) { if (k === 'escape' || k === ' ' || k === 'enter' || k === 's') schem(false); } else if (k === 's') schem(true); else if (k === ' ' || k === 'enter' || k === 'escape') restGo(); return; } if (k === 'escape') { end(S.mode === 'cine'); return; } if (S.mode === 'bridge' && NAV.on) { if (k === 'arrowleft' || k === 'a') navMove(-1); else if (k === 'arrowright' || k === 'd') navMove(1); else if (k === 'enter' || k === ' ' || k === 'e') navEngage(); return; } keys.add(k); };
  const ku = e => keys.delete(e.key.toLowerCase()); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  // ---------- state ----------
  const G = {}; const reset = (t0 = 0) => { Object.assign(G, { t: t0, x: 0, y: 0, vx: 0, vy: 0, hull: 100, kills: G.kills || 0, opt: t0 > 40 ? 1 : 0, optT: 0, optDone: t0 > 40, fireCd: 0, gun: 0, spawn: 0, said: new Set(t0 > 0 ? ['g1', 'p1', 'c1'].concat(t0 > 40 ? ['g2'] : []) : []), shake: 0, hitT: 9, flash: 0, nextBolt: rr(3, 6), wall: null, dead: 0, cleared: false });
    rocks.length = 0; for (let i = 0; i < 90; i++) { const r = spawnRock({ lane: .15 }); if (r) r.z = rr(-RANGE, -60); } shots.forEach(s => { s.on = false; s.m.visible = false; }); };
  const end = (won) => { if (!S.on) return; restOff(); S.on = false; S.mode = 'off'; keys.clear(); sndStop(); try { voSrc && voSrc.stop(); } catch (e) {} cineReset(); if (B.cam.fov !== 42) { B.cam.fov = 42; B.cam.updateProjectionMatrix(); } q('.big').style.display = 'none'; d.classList.remove('on'); fade(false); window.__stormOn = false; document.body.classList.remove('storm-on'); host.onEnd && host.onEnd(won); };
  const start = async () => { if (S.on) return; S.on = true; sfxLoad(); window.__stormOn = true; document.body.classList.add('storm-on'); d.classList.add('on'); fade(true, true); hudShow(false); q('.com').classList.remove('on'); loadVo(); sndStart(); await init;
    G.kills = 0; tally.fill(0); tallyShow(); reset(0); S.mode = 'bridge'; S.t = 0; Object.assign(NAV, { on: false, done: false, sel: 0, hov: -1, deny: 0, cz: 0 }); q('.bridge span').textContent = 'ブリッジ · BRIDGE'; q('.tl b').textContent = 'STAGE 2 · CALIBRATE THE SHIP'; q('.tl span').textContent = '船体調整 · ストームカント号'; q('.bridge').style.display = 'block'; setTimeout(() => fade(false), 200); setTimeout(() => say('g0'), 1600); };
  // ---------- sizing ----------
  const size = (cam, comp) => { const w = W(), h = H(); if (cam.aspect !== w / h) { cam.aspect = w / h; cam.updateProjectionMatrix(); } if (comp._w !== w || comp._h !== h) { comp.setSize(w, h); comp._w = w; comp._h = h; } };
  // ---------- bridge tick ----------
  const BRIDGE_LEN = 9;
  /* a double helix drawn fresh each frame: two phosphate backbones with a real major/minor groove offset, base pairs as two-tone rungs, depth-sorted with size and brightness falling off behind */
  const dnaDraw = (d, t) => { const { g, c, rgb } = d, W = c.width, H = c.height, [r, gg, b] = rgb, col = (a, k = 1) => `rgba(${Math.min(255, r * k) | 0},${Math.min(255, gg * k) | 0},${Math.min(255, b * k) | 0},${a})`;
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#020408'; g.fillRect(0, 0, W, H);
    g.strokeStyle = col(.08); g.lineWidth = 1; for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const N = 180, cy = H * .5, R = H * .28, x0 = W * .04, x1 = W * .96, tw = 3.1 * 6.283 / 180 / 2.2, /* about three full turns across the screen */ rot = t * 1.4 * d.spin + d.ph, items = [], pairCol = { A: [1, .55], T: [.55, 1], C: [1.25, .7], G: [.7, 1.25] };
    for (let i = 0; i < N; i++) { const x = x0 + (x1 - x0) * i / (N - 1), a = i * tw * 2.2 + rot, aB = a + 2.2; /* 2.2 rad apart: the major and minor grooves */
      const yA = cy + Math.sin(a) * R, zA = Math.cos(a), yB = cy + Math.sin(aB) * R, zB = Math.cos(aB);
      if (i) { const pa = d.prev; items.push({ z: (zA + pa.zA) / 2 - .02, k: 3, x, y: yA, px: pa.x, py: pa.yA }, { z: (zB + pa.zB) / 2 - .02, k: 3, x, y: yB, px: pa.x, py: pa.yB }); } d.prev = { x, yA, yB, zA, zB };
      if (i % 2 === 0) items.push({ z: zA, k: 0, x, y: yA, i }, { z: zB, k: 1, x, y: yB, i }); if (i % 4 === 2) items.push({ z: (zA + zB) / 2 - .01, k: 2, x, yA, yB, zA, zB, base: d.seq[((i >> 2) + ((t * 2) | 0)) % d.seq.length] }); }
    items.sort((p, q) => p.z - q.z); g.globalCompositeOperation = 'lighter';
    for (const it of items) { const dep = (it.z + 1) / 2, a = .18 + dep * .82;
      if (it.k === 3) { g.lineWidth = 1.5 + dep * 3.5; g.strokeStyle = col(a * .9, .9 + dep * .5); g.beginPath(); g.moveTo(it.px, it.py); g.lineTo(it.x, it.y); g.stroke(); continue; }
      if (it.k === 2) { const pc = pairCol[it.base], ym = (it.yA + it.yB) / 2; g.lineWidth = 2 + dep * 3; g.strokeStyle = col(a * .75, pc[0]); g.beginPath(); g.moveTo(it.x, it.yA); g.lineTo(it.x, ym); g.stroke(); g.strokeStyle = col(a * .75, pc[1]); g.beginPath(); g.moveTo(it.x, ym); g.lineTo(it.x, it.yB); g.stroke();
        g.fillStyle = col(a * .9, 1.6); g.beginPath(); g.arc(it.x, ym, 1.4 + dep * 1.6, 0, 6.283); g.fill(); continue; }
      const rad = 1.6 + dep * 3.4; const gr = g.createRadialGradient(it.x - rad * .35, it.y - rad * .35, 0, it.x, it.y, rad * 1.7); gr.addColorStop(0, col(a, 2.4)); gr.addColorStop(.45, col(a, 1.1)); gr.addColorStop(1, col(0)); g.fillStyle = gr; g.beginPath(); g.arc(it.x, it.y, rad * 1.7, 0, 6.283); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    /* readouts */ g.font = '600 15px monospace'; g.fillStyle = col(.95, 1.3); g.fillText('GENOME LINK · ' + ['PSY', 'GRV', 'GRL'][B.dna.indexOf(d)] + '-' + (7 + B.dna.indexOf(d)) + 'Q', 18, 28);
    g.font = '13px monospace'; g.fillStyle = col(.7); const off = (t * 9) | 0; g.fillText((d.seq + d.seq).slice(off % 64, off % 64 + 46).split('').join(' '), 18, H - 20);
    const sync = 92 + Math.sin(t * .7 + d.ph) * 4 + (B.dna.indexOf(d)); g.fillStyle = col(.95, 1.3); g.font = '600 15px monospace'; g.fillText('SYNC ' + sync.toFixed(1) + '%', W - 150, 28); g.fillStyle = col(.25); g.fillRect(W - 150, 36, 130, 5); g.fillStyle = col(.95, 1.2); g.fillRect(W - 150, 36, 130 * sync / 100, 5);
    g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = (t * 40) % 3; y < H; y += 3) g.fillRect(0, y, W, 1); /* scanlines */
    d.tex.needsUpdate = true; };
  const lp = new THREE.Vector3();
  const bridgeTick = dt => { S.t += dt; U.t.value += dt; if (B.dna) B.dna.forEach(d => dnaDraw(d, S.t)); B.crew.forEach(c => c.mixer.update(dt)); size(B.cam, B.composer);
    B.links.forEach(L => { const pa = L.pts.geometry.attributes.position; for (let i = 0; i < L.N; i++) { const o = i * 4; L.ph[o] = (L.ph[o] + L.ph[o + 1] * dt) % 1; L.curve.getPoint(L.ph[o], lp); const w = Math.sin(L.ph[o] * 9 + U.t.value * 3 + i) * .5 + .5; pa.setXYZ(i, lp.x + L.ph[o + 2] * w, lp.y + L.ph[o + 3] * w, lp.z + L.ph[o + 2] * (1 - w)); } pa.needsUpdate = true; });
    const u = Math.min(1, S.t / BRIDGE_LEN), e = u * u * (3 - 2 * u), a = -2.6 + e * 2.45, rad = 6.2 - e * 3.3; B.cam.position.set(Math.sin(a) * rad, 3.8 - e * .9, 1.2 + Math.cos(a) * rad); lp.set(0, 1.1 + e * .3, -.4 - e * 4.5);
    NAV.cz = Math.min(1, Math.max(0, (NAV.cz || 0) + (NAV.on ? dt : -dt) / 1.3)); const zc = NAV.cz * NAV.cz * (3 - 2 * NAV.cz); if (zc > 0) { B.cam.position.lerp(navCam, zc); lp.lerp(navLook, zc); } B.cam.lookAt(lp);
    B.links.forEach(L => L.pts.material.uniforms.kk.value = 1 - zc); q('.bridge').style.opacity = String(1 - zc);
    U.flash.value = Math.max(0, U.flash.value - dt * 3); if (Math.random() < dt * .25) U.flash.value = 1;
    B.composer.render(dt);
    navDraw(S.t); NAV.deny = Math.max(0, NAV.deny - dt); if (S.t > BRIDGE_LEN - .4 && !NAV.on) navBegin(); if (NAV.on && !NAV.done && M.moved && performance.now() - M.moved < 120) navHover();
    if (NAV.done && S.t > NAV.goT - .5 && !S.launch) { S.launch = true; fade(true); if (SFX.pass1) sfx('pass1', .9); else boom(1.2, 1600, 1.4); }
    if (NAV.done && S.t > NAV.goT) { S.launch = false; q('.bridge').style.display = 'none'; S.mode = 'fly'; hudShow(true); fade(false); q('.keys').classList.add('on'); setTimeout(() => q('.keys').classList.remove('on'), 5000); } };
  // ---------- flight tick ----------
  const v3 = new THREE.Vector3(), toScr = p => { v3.copy(p).project(F.cam); return [(v3.x * .5 + .5) * W(), (-v3.y * .5 + .5) * H(), v3.z]; };
  const lockEls = []; const lockEl = i => { if (!lockEls[i]) { const b = document.createElement('div'); b.className = 'lock'; const t = document.createElement('div'); t.className = 'lt'; q('.locks').append(b, t); lockEls[i] = [b, t]; } return lockEls[i]; };
  const flyTick = dt => { G.t += dt; U.t.value += dt; size(F.cam, F.composer);
    const optOn = G.optT > 0, speed = (58 + G.t * .55) * (optOn ? 1.65 : 1); U.off.value += speed * dt; U.boost.value += ((optOn ? 1 : 0) - U.boost.value) * Math.min(1, dt * 4);
    // steering
    let ix = 0, iy = 0; if (keys.has('arrowleft') || keys.has('a')) ix -= 1; if (keys.has('arrowright') || keys.has('d')) ix += 1; if (keys.has('arrowup') || keys.has('w')) iy += 1; if (keys.has('arrowdown') || keys.has('s')) iy -= 1;
    const vx0 = G.vx, dvx = ix * 24 - G.vx, dvy = iy * 16 - G.vy, acc = (ix && Math.sign(ix) !== Math.sign(G.vx) ? 95 : 62) * dt; G.vx += THREE.MathUtils.clamp(dvx * Math.min(1, dt * 6), -acc, acc); G.vy += THREE.MathUtils.clamp(dvy * Math.min(1, dt * 6), -acc * .75, acc * .75); G.x = THREE.MathUtils.clamp(G.x + G.vx * dt, -8, 8); G.y = THREE.MathUtils.clamp(G.y + G.vy * dt, -4.5, 4.5);
    ship.position.set(G.x, G.y, 0); G.bank = G.bank || 0; G.bankV = G.bankV || 0; G.yaw = G.yaw || 0; G.pit = G.pit || 0; { const k = 34, c = 2 * Math.sqrt(k), h = Math.min(dt, 1 / 30); G.bankV += ((-G.vx * .05) - G.bank) * k * h - G.bankV * c * h; G.bank += G.bankV * h; }
    G.yaw += (-G.vx * .045 - G.yaw) * Math.min(1, dt * 4); G.pit += (G.vy * .03 - G.pit) * Math.min(1, dt * 4); /* a full 360 roll along her length on hard turns: snapping across from flat out one way to the other, or holding a turn until she is at full lateral speed. Cut from the airy swoosh Paul sent, not the old flat bank */
    G.rollCd = (G.rollCd || 0) - dt; G.wCd = (G.wCd || 0) - dt; G.holdT = ix && ix === G.lastIx ? (G.holdT || 0) + dt : 0; if (!ix || ix !== G.lastIx) G.rolledHold = false;
    G.vxMax = Math.max(Math.abs(vx0), (G.vxMax || 0) - dt * 30); /* lateral speed she just had, so a quick tap across still counts */
    const snap = ix && ix !== G.lastIx && (Math.sign(vx0) === -ix || !vx0) && G.vxMax > 12 && Math.sign(G.lastVx || 0) === -ix, flat = ix && !G.rolledHold && G.holdT > .45 && Math.abs(G.vx) > 20.5;
    if ((snap || flat) && G.rollCd <= 0 && !G.rollT) { G.rollT = 1e-4; G.rollDir = -ix; G.rollCd = 1.7; G.rolledHold = true; G.wCd = .6; sfx.pan = ix * .5; sfx('turn1', 1.15, rr(.96, 1.04), 2); }
    else if (ix && ix !== G.lastIx && G.wCd <= 0) { G.wCd = .45; sfx.pan = ix * .5; sfx('turn2', .55 + Math.min(1, Math.abs(G.vx - ix * 24) / 40) * .45, rr(.94, 1.06), 2); }
    let rollA = 0; if (G.rollT) { G.rollT += dt / .78; if (G.rollT >= 1) G.rollT = 0; else { const u = G.rollT; rollA = G.rollDir * Math.PI * 2 * u * u * u * (u * (u * 6 - 15) + 10); } }
    ship.rotation.set(G.pit - .06, G.yaw, G.bank + rollA + Math.sin(G.t * 1.3) * .03); G.lastIx = ix; if (Math.abs(vx0) > 6) G.lastVx = vx0; G.roll = Math.abs(G.bankV);
    trailTick(dt, speed, .5 + Math.min(1, Math.abs(G.vx) / 24) * .3 + (G.rollT ? .2 : 0)); /* banks hard into turns and shows her flank */
    flares.forEach(f => f.scale.setScalar(f.userData.s * (1 + U.boost.value * .5) * (.9 + Math.random() * .2)));
    // script: who speaks when
    const cue = (k, t) => { if (G.t >= t && !G.said.has(k)) { G.said.add(k); say(k); } };
    cue('g1', 1.2); cue('p1', 9); cue('c1', 21);
    // optimum velocity
    G.opt = Math.min(1, G.opt + dt * .012); if (!G.optDone && (G.opt >= 1 || G.t > 41)) { G.optDone = true; G.optT = 9.5; G.opt = 1; say('g2'); sfx('swell', .7); big('OPTIMUM VELOCITY', '最適速度', 9500); }
    if (optOn) { G.optT -= dt; G.opt = Math.max(0, G.optT / 9.5); }
    // glitch the hull between solid, hologram and wire while at optimum
    if (shipWire) { let mode = 0; if (optOn) { G.gl = (G.gl || 0) - dt; if (G.gl <= 0) { G.gl = rr(.05, .28); G.glm = (R() * 3) | 0; } mode = G.glm; }
      shipWire.visible = mode > 0; shipMeshes.forEach(o => { o.visible = mode < 2; o.material.opacity = mode === 1 ? .5 : 1; if (o.userData.sh) o.userData.sh.uniforms.band.value = mode === 1 ? 1 : 0; }); }
    // spawning
    const ramp = Math.min(1, G.t / 46), dens = G.t > 48 ? 4 : 1.4 + ramp * 9; G.spawn += dt * dens * (speed / 60); while (G.spawn > 1) { G.spawn -= 1; spawnRock({ lane: .06 + ramp * .24 }); } /* a handful of rocks at first, then it builds */
    if (G.t > 48.5 && !G.wall) { G.wall = { gx: rr(-4.5, 4.5), gy: rr(-2.5, 2.5), z: -RANGE }; cue('p2', 48.5); for (let i = 0; i < 110; i++) { const a = rr(0, 6.283), rad = 4.2 + Math.pow(R(), .8) * 26; spawnRock({ x: G.wall.gx + Math.cos(a) * rad, y: G.wall.gy + Math.sin(a) * rad * .8, z: -RANGE - rr(0, 8), s: rr(2.4, 5), lane: 0, vx: 0, vy: 0, hp: 2, wall: true }); } }
    // rocks: move, collide, draw
    rockSets.forEach(s => s.count = 0); G.hitT += dt; const sx = G.x, sy = G.y;
    for (let i = rocks.length - 1; i >= 0; i--) { const r = rocks[i]; r.z += speed * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      if (r.vz) r.z += r.vz * dt; if (r.z > 12 || (r.life !== undefined && (r.life -= dt) < 0)) { rocks.splice(i, 1); continue; }
      if (r.debris) { const set = rockSets[r.k]; if (set.count < PER) { dmy.position.set(r.x, r.y, r.z); dmy.rotation.set(r.rx + G.t * r.sp * 6, r.ry + G.t * r.sp * 5, 0); dmy.scale.setScalar(r.s * Math.min(1, r.life * 1.5)); dmy.updateMatrix(); set.setMatrixAt(set.count++, dmy.matrix); } continue; }
      if (r.z > -4 && r.z < 4) { const dd = Math.hypot(r.x - sx, (r.y - sy) * 1.6, r.z * .8); if (dd < r.s * .95 + 1.2) { const phase = optOn && !r.wall && r.s < 3; if (!phase && G.hitT > .35) { G.hitT = 0; G.hull -= r.wall ? 34 : 12 + r.s * 2; G.shake = .6; blast(r.x, r.y, r.z, r.s * .7); q('.vig').classList.add('hit'); setTimeout(() => q('.vig').classList.remove('hit'), 220); if (!G.said.has('c2')) { G.said.add('c2'); say('c2'); } rocks.splice(i, 1); continue; } } }
      const set = rockSets[r.k]; if (set.count < PER) { dmy.position.set(r.x, r.y, r.z); dmy.rotation.set(r.rx + G.t * r.sp, r.ry + G.t * r.sp * .7, 0); dmy.scale.setScalar(r.s); dmy.updateMatrix(); set.setMatrixAt(set.count++, dmy.matrix); } }
    rockSets.forEach(s => s.instanceMatrix.needsUpdate = true);
    // locks: rocks nearest the reticle ahead of the ship
    const ax = M.x, ay = M.y;
    const cand = rocks.filter(r => { if (r.debris || r.wall || r.z > -14 || r.z < -150) return false; const tt = -r.z / speed; return Math.abs(r.x + r.vx * tt - G.x) < r.s * .95 + 1.6 && Math.abs(r.y + r.vy * tt - G.y) < r.s * .8 + 1.1; }).map(r => { const [x, y, z] = toScr(v3.set(r.x, r.y, r.z)); return { r, x, y, z, dd: Math.hypot(x - ax, y - ay) }; }).filter(c => c.z < 1).sort((a, b) => b.r.z - a.r.z).slice(0, 3); /* threats only, nearest first */
    const aimed = cand.filter(c => c.dd < Math.max(70, c.r.s * 900 / -c.r.z)).sort((a, b) => a.dd - b.dd)[0] || (performance.now() - (M.moved || 0) > 2500 ? cand[0] : null);
    for (let i = 0; i < 3; i++) { const [b, t] = lockEl(i), c = cand[i]; if (!c) { b.style.display = t.style.display = 'none'; shells[i].visible = false; continue; } const s = Math.max(30, Math.min(110, c.r.s * 800 / -c.r.z));
      b.style.display = t.style.display = 'block'; b.className = 'lock threat' + (c === aimed ? ' hot' : ''); Object.assign(b.style, { left: c.x + 'px', top: c.y + 'px', width: s + 'px', height: s + 'px' }); Object.assign(t.style, { left: (c.x + s / 2 + 8) + 'px', top: (c.y - s / 2 - 4) + 'px' }); t.textContent = (-c.r.z).toFixed(0) + 'M';
      shells[i].visible = true; shells[i].position.set(c.r.x, c.r.y, c.r.z); shells[i].scale.setScalar(c.r.s); }
    // fire
    G.fireCd -= dt; if ((keys.has(' ') || keys.has('j') || keys.has('enter') || M.down) && G.fireCd <= 0) { G.fireCd = .1; const s = shots.find(s => !s.on); if (s) { G.gun ^= 1; s.on = true; s.life = 1.4; s.m.visible = true; s.m.position.set(G.x + (G.gun ? .7 : -.7), G.y + .1, -2.6);
      let tgt; if (aimed) { const tt = Math.max(.05, (-aimed.r.z) / (240 + speed)); tgt = v3.set(aimed.r.x + aimed.r.vx * tt, aimed.r.y + aimed.r.vy * tt, aimed.r.z + speed * tt); } else { M.ray.setFromCamera(M.ndc, F.cam); tgt = v3.copy(M.ray.ray.origin).addScaledVector(M.ray.ray.direction, 200); } s.v.subVectors(tgt, s.m.position).normalize().multiplyScalar(240); s.m.lookAt(s.m.position.clone().add(s.v)); zap(); } }
    shots.forEach(s => { if (!s.on) return; s.life -= dt; s.m.position.addScaledVector(s.v, dt); if (s.life <= 0 || s.m.position.z < -300) { s.on = false; s.m.visible = false; return; }
      for (let i = rocks.length - 1; i >= 0; i--) { const r = rocks[i]; if (r.debris || Math.abs(r.z - s.m.position.z) > r.s + 3) continue; if (s.m.position.distanceTo(v3.set(r.x, r.y, r.z)) < r.s + 1.1) { s.on = false; s.m.visible = false; r.hp--; if (r.hp <= 0) { rocks.splice(i, 1); shatter(r); G.kills++; tallyHit(r.k); G.opt = Math.min(1, G.opt + .05); } else { r.s *= .9; blast(r.x, r.y, r.z, .5); } break; } } });
    rings.forEach(g => { if (g.t > .6) { g.m.visible = false; return; } g.t += dt; g.m.position.z += speed * dt; g.m.scale.setScalar(g.s * (2 + g.t * 26)); g.m.material.opacity = 1 - g.t / .6; });
    blasts.forEach(b => { if (b.t > 1.2) { b.p.visible = b.fl.visible = false; b.li.intensity = 0; return; } b.t += dt; b.p.position.z += speed * dt; b.fl.position.z = b.li.position.z = b.p.position.z; b.p.material.uniforms.k.value = b.s * (1 + b.t * 3.5); b.p.material.uniforms.op.value = 1.4 * (1 - b.t / 1.2); b.fl.scale.setScalar(b.s * 7 * Math.max(0, 1 - b.t * 1.6)); b.fl.material.color.setRGB(1, .55 + .45 * Math.max(0, 1 - b.t * 4), .25 + .75 * Math.max(0, 1 - b.t * 6)); b.li.intensity = 600 * Math.max(0, 1 - b.t * 2); });
    // lightning
    G.nextBolt -= dt; if (G.nextBolt <= 0) { G.nextBolt = G.t > 25 && G.t < 48 ? rr(2, 5) : rr(4, 9); G.flash = 1; newBolt(); boltLine.visible = true; setTimeout(thunder, rr(200, 900)); }
    G.flash = Math.max(0, G.flash - dt * (G.flash > .6 ? 2 : 4)); U.flash.value = G.flash * (G.flash > .5 || Math.random() > .3 ? 1 : .2); bolt.intensity = U.flash.value * 4.5; boltLine.visible = G.flash > .35;
    F.puffs.forEach(p => { p.position.z += speed * dt * .9; if (p.position.z > 20) p.position.z -= RANGE; const lit = U.flash.value * Math.pow(Math.max(0, Math.cos(p.userData.a - .7)), 4) * .7; p.material.color.setHSL((p.userData.a * .16 + G.t * .03) % 1, .75, .22 + lit * .5); });
    F.scene.fog.color.setHSL((G.t * .02 + .75) % 1, .55, .06); F.hemi.color.setHSL((G.t * .02 + .8) % 1, .6, .7); /* the continuum's haze drifts round the wheel */
    // camera: chase behind and slightly above, lagging the ship, shaking on hits
    G.shake = Math.max(0, G.shake - dt * 1.5); const sk = G.shake * G.shake, cf = F.cam;
    cf.fov += ((optOn ? 76 : 64) - cf.fov) * Math.min(1, dt * 2); cf.updateProjectionMatrix();
    cf.position.x += (G.x * .55 - cf.position.x) * Math.min(1, dt * 3); cf.position.y += (G.y * .55 + 3.1 - cf.position.y) * Math.min(1, dt * 3); cf.position.z = 7.6;
    cf.lookAt(G.x * .35, G.y * .4 + 2.2, -30); /* ship sits low so its path ahead stays visible */ cf.rotation.z += -G.vx * .006 + (Math.random() - .5) * sk * .08; cf.position.x += (Math.random() - .5) * sk * .5; cf.position.y += (Math.random() - .5) * sk * .5;
    fx.uniforms.hit.value = Math.max(0, 1 - G.hitT * 3);
    // gap marker for the wall
    const gapEl = q('.gap'); if (G.wall) G.wall.z += speed * dt; if (G.wall && !G.wall.passed) { if (G.wall.z > -2) G.wall.passed = true; const [gx, gy, gz] = toScr(v3.set(G.wall.gx, G.wall.gy, G.wall.z)); if (gz < 1) { const s = Math.max(40, 4.2 * 2 * 700 / Math.max(6, -G.wall.z)); Object.assign(gapEl.style, { display: 'block', left: gx + 'px', top: gy + 'px', width: s + 'px', height: s + 'px' }); } } else gapEl.style.display = 'none';
    // engine sound follows speed
    if (SND.eng) { const ac = AC(); SND.eng.o1.frequency.setTargetAtTime(48 + speed * .12, ac.currentTime, .2); SND.eng.o2.frequency.setTargetAtTime(72 + speed * .18, ac.currentTime, .2); SND.eng.wg.gain.setTargetAtTime(.02 + U.boost.value * .05 + Math.min(.3, (G.roll || 0) * .2), ac.currentTime, .1); /* air rushes over the hull as she rolls */ }
    // HUD
    const pct = Math.max(0, Math.round(G.hull)); q('.hullp').textContent = pct + '%'; q('.hullb').style.width = pct + '%'; q('.optp').textContent = Math.round(G.opt * 100) + '%'; q('.optb').style.width = (G.opt * 100) + '%';
    const c = speed / 85; q('.sv').textContent = c.toFixed(2) + ' c'; const arc = q('.arc'); arc.style.strokeDashoffset = 400 - Math.min(400, c * 260); arc.style.stroke = optOn ? '#ff2a6d' : '#2af6ff';
    q('.dist').textContent = Math.max(0, 6 * (1 - Math.min(G.t, LEN) / LEN)).toFixed(2) + ' KM'; q('.tmr').textContent = '00:' + String(Math.max(0, Math.ceil(LEN - G.t))).padStart(2, '0') + ' · 残り';
    F.composer.render(dt); dotsDraw(q('.kills'), dt);
    // outcomes
    if (G.hull <= 0) { S.mode = 'dead'; S.t = 0; big('SIGNAL LOST', '信号途絶', 2600); fade(true, true); if (SFX.blast2) { sfx('blast2', 1, .8); sfx('blast1', .8, .7); } else boom(1.6, 600, 1.5); }
    else if (!G.cleared && ((G.wall && G.wall.passed && G.wall.z > 14 && G.t > 52) || G.t > LEN + 3)) { G.cleared = true; S.mode = 'cine'; S.t = 0; fade(true); hudShow(false); playCine(); } };
  const deadTick = dt => { S.t += dt; if (S.t > 2.4) { const t0 = G.t > 48 ? 46 : G.t > 24 ? 24 : 0; reset(t0); S.mode = 'fly'; fade(false); q('.big').style.display = 'none'; } };
  /* the ending (Paul, 27 Dec): no film any more. The escape is played live in the very world she has just flown through, so it always matches, then we are back on the bridge and each of the crew lets go in turn */
  const CINE_LEN = 5.2, HOME_READY = true, HOME = { on: false, t: 0, i: -1, list: [] };
  const RELIEF = [{ who: 'gravity', k: 'h1' }, { who: 'psy', k: 'h2' }, { who: 'comms', k: 'h3' }, { who: 'atticus', k: 'h4' }];
  const homeLook = on => { /* the bridge at rest: course screen and link lines away, console lights down to a tint, and the key light rides with the lens so every face reads. Nothing is added or hidden that would recompile the scene */ NAV.mesh.visible = NAV.fr.visible = !on; B.cores.forEach(o => { o.visible = !on; }); B.pls.forEach(l => { l.intensity = on ? 1.1 : 6; }); B.kl.intensity = on ? 2.6 : 1.2; B.kl.color.setHex(on ? 0xffe9d2 : 0x9fb8e8); if (!on) B.kl.position.set(-4, 8, 6); };
  const cineReset = () => { homeLook(false); B.crew.forEach(c => { unbend(c); c.base = null; if (c.act) c.act.timeScale = 1; }); U.clear.value = 0; U.flash.value = 0; F.scene.fog.density = .0085; F.bloom.strength = .85; F.puffs.forEach(p => { p.material.opacity = .5; }); boltLine.visible = false; HOME.on = false; if (shipWire) { shipWire.visible = false; shipMeshes.forEach(o => { o.visible = true; o.material.opacity = 1; if (o.userData.sh) o.userData.sh.uniforms.band.value = 0; }); } };
  const playCine = () => { HOME.on = false; q('.gap').style.display = 'none'; q('.locks').querySelectorAll('div').forEach(e => { e.style.display = 'none'; }); shells.forEach(m => { m.visible = false; }); shots.forEach(x => { x.on = false; x.m.visible = false; }); S.live = false;
    setTimeout(() => { if (S.mode !== 'cine') return; S.live = true; S.t = 0; fade(false); sndStop(); say('g3'); if (!HOME_READY) setTimeout(() => { if (S.mode === 'cine') big('STORMCUNT CALIBRATED', '船体調整完了', 2000); }, 2900); setTimeout(() => { if (S.mode === 'cine') sfx('pass2', 1); }, 2300); }, 380); };
  /* the shots on the bridge: who, where the lens sits off the face (across, up, forward), and for how long */
  const POSE = { gravity: .4, psy: 9.7, comms: 9.8, atticus: 9.2 }; /* where in each one's sitting loop they are upright, just before it sinks */
  const LEAD = { gravity: .5, psy: .4, comms: .45, atticus: .6 }, TAIL = { gravity: .7, psy: .5, comms: .9, atticus: .9 }; /* the beat before each line and after it */
  const homeBegin = () => { HOME.on = true; HOME.leave = HOME.rest = false; HOME.idle = 0; sndStart(); if (SND.eng) { const g = SND.eng.out.gain, ac = AC(); g.cancelScheduledValues(ac.currentTime); g.setValueAtTime(0, ac.currentTime); g.linearRampToValueAtTime(.4, ac.currentTime + 1.2); } /* the ship idling, low */ B.crew.forEach(c => { if (c.act) { c.act.time = POSE[c.who]; c.act.timeScale = .3; } }); HOME.t = 0; HOME.i = -1; q('.com').classList.remove('on'); const D = k => vo[k] instanceof AudioBuffer ? vo[k].duration : 2.4; let t = 0; HOME.list = [{ wide: 1, a: 0, b: t += 2.6 }]; RELIEF.forEach(r => { const d = LEAD[r.who] + D(r.k) + TAIL[r.who]; HOME.list.push({ ...r, a: t, b: t += d }); }); HOME.list.push({ out: 1, a: t, b: t += 4.2 }); HOME.len = t;
    homeLook(true); B.links.forEach(L => { L.pts.material.uniforms.kk.value = 0; }); q('.bridge').style.display = 'none';
    };
  const hq = new THREE.Quaternion(), he = new THREE.Euler(), hv = new THREE.Vector3(), hc = new THREE.Vector3(), hw = new THREE.Vector3(), ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const bend = (c, name, x, y = 0, z = 0) => { const b = c.bones[name]; if (b) b.quaternion.multiply(hq.setFromEuler(he.set(x, y, z))); };
  /* relief, laid over each one's own sitting pose: a breath in, then everything drops */
  const letGo = (c, t) => { const inn = ss(.0, .5, t) * (1 - ss(.55, 1.2, t)), out = ss(.55, 1.4, t), s = Math.sin(t * 1.5) * .02;
    bend(c, 'Spine1', -.1 * inn + .07 * out + s); bend(c, 'Spine2', -.1 * inn + .06 * out);
    if (c.who === 'gravity') { bend(c, 'Neck', -.12 * inn - .14 * out); bend(c, 'Head', -.16 * out, Math.sin(t * 1.1) * .16 * out); }
    else if (c.who === 'psy') { bend(c, 'Neck', .1 * out); bend(c, 'Head', .16 * out, Math.sin(t * 5) * .2 * out * (1 - ss(1.6, 2.6, t)), .08 * Math.sin(t * 2.2) * out); }
    else { bend(c, 'Neck', -.06 * inn + .12 * out); bend(c, 'Head', .1 * out, .22 * Math.sin(t * .9) * out, .1 * out); } };
  const LAID = ['Spine1', 'Spine2', 'Neck', 'Head'], unbend = c => { if (c.base) LAID.forEach(n => { if (c.bones[n]) c.bones[n].quaternion.copy(c.base[n]); }); }, keepBase = c => { c.base ||= Object.fromEntries(LAID.map(n => [n, new THREE.Quaternion()])); LAID.forEach(n => { if (c.bones[n]) c.base[n].copy(c.bones[n].quaternion); }); }; /* the mixer skips joints whose value hasn't changed, so what we lay on top has to come off before each frame or it adds up */
  const homeTick = dt => { HOME.t += dt; if (HOME.list.length && !HOME.leave) HOME.t = Math.min(HOME.t, HOME.len - 1.1); /* the last shot holds until the player has read the tally and moves on */ const t = HOME.t, L = HOME.list; let i = L.findIndex(x => t < x.b); if (i < 0) i = L.length - 1; const x = L[i], u = t - x.a, k = u / (x.b - x.a), cam = B.cam; U.t.value += dt; U.clear.value = 1; U.flash.value = 0;
    if (i !== HOME.i) { HOME.i = i; B.crew.forEach(c => { if (c.act && c.who === x.who) { c.act.time = POSE[c.who]; c.act.timeScale = .75; } }); if (x.k) { HOME.sayT = x.a + LEAD[x.who]; } if (x.out) big('STORMCUNT CALIBRATED', '船体調整完了', 3400); }
    if (HOME.sayT && t >= HOME.sayT) { HOME.sayT = 0; if (vo[x.k] instanceof AudioBuffer) homeSay(x.k); }
    if (B.dna) B.dna.forEach(d => dnaDraw(d, S.t)); B.crew.forEach(c => { unbend(c); c.mixer.update(dt); keepBase(c); const sh = L.find(q => q.who === c.who); letGo(c, x.who === c.who ? u : x.wide ? t * .5 : sh ? Math.max(0, t - sh.a) : 0); });
    size(cam, B.composer); let fov = 42;
    if (x.wide) { cam.position.set(-1.5 + k * .9, 2.5 - k * .15, -6.2 + k * .5); hv.set(0, 1.25, .2); }
    else if (x.out) { const e = k * k * (3 - 2 * k); cam.position.set(.5 - e * .4, 2.75 + e * .25, 4.6 + e * .9); hv.set(0, 1.9 + e * .4, -4); }
    else { const c = B.crew.find(q => q.who === x.who); if (c) { c.grp.updateMatrixWorld(true); (c.bones.Head || c.grp).getWorldPosition(hc); const f = c.grp.rotation.y, A = HSHOT[x.who]; const fx = Math.sin(f), fz = Math.cos(f); if (!HOME.at || HOME.atI !== i) { HOME.at = hc.clone(); HOME.atI = i; } HOME.at.lerp(hc, Math.min(1, dt * 2));
      const d = A[2] - k * .14; cam.position.set(HOME.at.x + fx * d + fz * A[0], HOME.at.y + A[1], HOME.at.z + fz * d - fx * A[0]); hv.copy(HOME.at); hv.y += A[3]; fov = A[4]; } }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.lookAt(hv); if (!x.out) { const g = x.who === 'gravity'; B.kl.intensity = g ? .75 : 2.6; B.pls[1].intensity = g || x.wide ? .28 : 1.1; hw.set(1.6, 1.7, 1.2).applyQuaternion(cam.quaternion); B.kl.position.copy(hw.multiplyScalar(4)); } B.composer.render(dt); if (x.out) { HOME.idle += dt; if (!HOME.rest && !HOME.leave && u > 2.2) restOn(); if (HOME.rest) { dotsDraw(q('.rest'), dt); if (HOME.idle > 60 && !SC2.on) restGo(); } }
    if (t > HOME.len - .6 && !HOME.out) { HOME.out = true; fade(true, true); } if (t > HOME.len) end(true); };
  const HSHOT = { gravity: [-.8, .06, 1.05, .0, 34], psy: [-.4, .02, 1.62, .06, 36], comms: [-.2, .3, 1.25, .0, 34], atticus: [.4, .0, 1.6, .0, 34] };
  const homeSay = k => { const ac = AC(); try { voSrc && voSrc.stop(); } catch (e) {} const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = vo[k]; s.connect(g).connect(ac.destination); s.start(); voSrc = s; }; /* voice only: we are looking straight at them, so no comms panel */
  const cineTick = dt => { S.t += dt; if (!S.live) return; if (HOME.on) return homeTick(dt); cineFrame(Math.min(S.t, 5), dt); if (S.t > CINE_LEN - .45 && !S.cut) { S.cut = true; fade(true); } if (S.t > CINE_LEN) { S.cut = false; HOME.out = false; if (!HOME_READY && !HOME.test) { end(true); return; } homeBegin(); fade(false); } };
  const tick = dt => { if (!S.on) return; if (S.mode === 'bridge') bridgeTick(dt); else if (S.mode === 'fly') flyTick(dt); else if (S.mode === 'dead') { deadTick(dt); F.composer.render(dt); } else if (S.mode === 'cine') cineTick(dt); if (S.mode !== 'fly') trailHide(); };
  /* ---------- the tally (Paul, 28 Dec): how many gold, blue and black microdots she has shot. The dots themselves turn beside their numbers, in the corner while flying and across the bridge at the end. They are the real ones, drawn over the finished frame in a little scene of their own, so the flight's shaders are never touched ---------- */
  const tally = [0, 0, 0], ORDER = [2, 0, 1] /* gold, blue, black: which of the three colours of DOT_COL */, slotOf = k => ORDER.indexOf(k % 3), TS = new THREE.Scene(), TC = new THREE.PerspectiveCamera(24, 1, .1, 20); TC.position.z = 6.6;
  { const a = new THREE.DirectionalLight(0xfff2e0, 3.4), b = new THREE.DirectionalLight(0x9fd0ff, 2.6); a.position.set(-2, 3, 4); b.position.set(3, -1, -2.5); TS.add(a, b, new THREE.HemisphereLight(0xffffff, 0x443355, 1.5)); }
  const tdots = ORDER.map((c, i) => { const m = new THREE.Mesh(rockGeos[c], rockMats[c].clone()); m.material.emissiveIntensity = .3; if (c === 1) m.material.color.setRGB(.9, 1.15, 2); /* black needs the light to show it's there */ const g = new THREE.Group(); g.add(m); g.visible = false; TS.add(g); return { g, m, pop: 0, a: i * 2.1 }; });
  const tallyShow = () => ['.kills', '.rest'].forEach(sel => q(sel).querySelectorAll('.tal > div').forEach((e, i) => { (e.querySelector('em') || e.querySelector('b')).textContent = tally[i]; }));
  const tallyHit = k => { const i = slotOf(k); tally[i]++; tdots[i].pop = 1; tallyShow(); };
  const dotsDraw = (el, dt) => { const ac = renderer.autoClear, tm = renderer.toneMapping; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.setScissorTest(true); const h = H();
    el.querySelectorAll('u').forEach((u, i) => { const D = tdots[i], b = u.getBoundingClientRect(); D.pop = Math.max(0, D.pop - dt * 2.4); D.a += dt * (.8 + D.pop * 9); D.g.rotation.set(.45 + Math.sin(D.a * .37) * .25, D.a, .3); D.g.scale.setScalar(.92 + D.pop * D.pop * .3); if (!b.width) return; tdots.forEach(o => { o.g.visible = o === D; });
      const p = b.width * .16; renderer.setViewport(b.left - p, h - b.bottom - p, b.width + p * 2, b.height + p * 2); renderer.setScissor(b.left - p, h - b.bottom - p, b.width + p * 2, b.height + p * 2); renderer.clearDepth(); renderer.render(TS, TC); });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W(), h); renderer.autoClear = ac; renderer.toneMapping = tm; };
  /* the bridge at rest: the tally, the schematic (it used to be offered on the Captain's gun run), and the way out */
  const SC2 = { on: false }, schem = on => { if (SC2.on === on) return; SC2.on = on; q('.schem').classList.toggle('on', on); const v = q('.schem video'); HOME.idle = 0; if (SFX.ui_open) sfx('ui_open', .7, on ? 1 : .8); if (on) { try { v.currentTime = 0; v.play().catch(() => {}); } catch (e) {} v.onended = () => schem(false); } else try { v.pause(); } catch (e) {} };
  const restOn = () => { HOME.rest = true; tallyShow(); q('.rest').classList.add('on'); document.body.classList.add('storm-rest'); }, restOff = () => { HOME.rest = false; schem(false); q('.rest').classList.remove('on'); document.body.classList.remove('storm-rest'); }, restGo = () => { if (!HOME.rest) return; restOff(); HOME.leave = true; };
  q('.rest .vs').addEventListener('click', e => { e.stopPropagation(); e.currentTarget.blur(); schem(true); }); q('.rest .bk').addEventListener('click', e => { e.stopPropagation(); restGo(); }); q('.schem').addEventListener('click', e => { e.stopPropagation(); schem(false); });
  // ---------- the escape, live: StormCunt bursts out of the continuum into clear sky ----------
  const cineBlue = new THREE.Color(.017, .053, .136);
  const cineFrame = (t, dt = 1 / 30) => { size(F.cam, F.composer); U.t.value = 30 + t; const u = t / 5; U.off.value = 3000 + t * 140; U.boost.value = t < 2.6 ? 1 : Math.max(0, 1 - (t - 2.6) * 1.2);
    rockSets.forEach(s => s.count = 0); seed = 99; for (let i = 0; i < 90; i++) { const a = rr(0, 6.283), rad = rr(5, 30), z = ((rr(-RANGE, 0) + t * 140) % RANGE + RANGE) % RANGE - RANGE + 8, s = rr(.6, 4.5), set = rockSets[i % 6];
      if (t > 2.8 && z > -200) continue; dmy.position.set(Math.cos(a) * rad, Math.sin(a) * rad * .7, z); dmy.rotation.set(i + t * .3, i * 2, 0); dmy.scale.setScalar(s * (t > 2.4 ? Math.max(0, 1 - (t - 2.4) * .6) : 1)); dmy.updateMatrix(); set.setMatrixAt(set.count++, dmy.matrix); } rockSets.forEach(s => s.instanceMatrix.needsUpdate = true);
    // the clouds part: fog thins and the sky lifts towards a cold moonlit blue
    const open = THREE.MathUtils.smoothstep(t, 2.4, 4.2); U.clear.value = open; F.bloom.strength = .85 + Math.max(0, 1 - Math.abs(t - 2.65) * 5) * 2.2; F.scene.fog.density = .0085 * (1 - open * .9); F.scene.fog.color.setHSL((G.t * .02 + .75) % 1, .55, .06).lerp(cineBlue, open); U.flash.value = (t > .6 && t < .9) || (t > 1.7 && t < 1.85) ? 1 : open * .35;
    bolt.intensity = U.flash.value * 4.5; boltLine.visible = U.flash.value > .9; if (t > .6 && t < .62) { seed = 5; newBolt(); }
    // ship: sweeps past the camera, then streaks off towards the vanishing point
    const sx = Math.sin(u * 2.2) * 2.4 - 1, sy = .3 + Math.sin(u * 3) * .5, sz = t < 2.6 ? 10 - t * 6 : -5.6 - Math.pow(t - 2.6, 2.2) * 18; ship.position.set(sx, sy, sz); ship.rotation.set(-.05, .25 - u * .5, Math.sin(u * 4) * .35 - .2);
    const gl = t > 1.2 && t < 3.6 ? (Math.floor(t * 18) % 5) : 0; if (shipWire) { shipWire.visible = gl === 1 || gl === 3; shipMeshes.forEach(o => { o.visible = gl !== 3; if (o.userData.sh) o.userData.sh.uniforms.band.value = gl === 1 ? 1 : 0; }); }
    flares.forEach(f => f.scale.setScalar(f.userData.s * (1.4 + (t > 2.6 ? (t - 2.6) * 2 : 0))));
    const cf = F.cam; cf.fov = 58 + Math.max(0, 2.6 - t) * 6; cf.updateProjectionMatrix(); cf.position.set(3.4 - u * 2.6, 1.2 + u * .6, 9 - u * 2); cf.lookAt(t < 2.6 ? ship.position : new THREE.Vector3(sx * .4, sy * .4 + .3, -60)); cf.rotation.z += Math.sin(t * 3) * .02;
    F.puffs.forEach(p => { p.position.z = ((p.position.z + 140 * dt + RANGE) % RANGE) - RANGE + 20; p.material.opacity = .5 * (1 - open); }); rainMat.uniforms.boost.value = U.boost.value;
    fx.uniforms.hit.value = 0; F.composer.render(dt); };
  return { say, B, F, HOME, tally, tallyHit, playCine, start, tick, end, get on() { return S.on; }, init, cineFrame, reset, G, S, NAV, TR };
}
