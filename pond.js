/* The pond reflection (Paul, 23 Dec). Rio leans over the plaza pond and sees the player through their webcam, mirrored in rippling water.
   A scan sweeps the picture while one still goes to /api/roast (Claude writes a roast from what it sees, with tags for the scan),
   a recorded opener plays, then /api/say voices the roast in Rio's voice (ElevenLabs v4). The camera stops when it ends.
   If the server can't be reached, has no keys or takes too long, a recorded fallback line plays instead.
   pondLook(ctx) -> Promise<'done' | 'declined' | 'denied'>
   ctx: { ac, muted: () => bool, api: base URL or '', sample: image URL to use instead of a camera, audio: folder for the recorded lines } */

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uRes, uTexRes; uniform float uT, uFace, uRain, uScan;
uniform vec4 uDrops[6]; uniform vec4 uLeaves[3];
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
/* rain: each cell of two grids drops one ring now and then */
float rain(vec2 p, float t){ float h = 0.;
  for (int L = 0; L < 2; L++) { float sc = L == 0 ? 7. : 12.; vec2 g = p * sc + float(L) * 17.3; vec2 id = floor(g);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = id + vec2(i, j); vec2 r = h2(c);
      float per = 1.3 + r.x * 1.7, ph = fract(t / per + r.y), age = ph * per; vec2 ctr = c + .15 + .7 * h2(c + 9.1);
      float d = length(g - ctr), ring = d - age * .9; float env = exp(-ring * ring * 60.) * pow(1. - ph, 2.2);
      h += sin(ring * 34.) * env * (L == 0 ? 1. : .6); } }
  return h * .0009 * uRain; }
float height(vec2 p){ float t = uT; float h = 0.;
  h += .0042 * sin(dot(p, vec2(1., .35)) * 4.2 + t * .9) + .003 * sin(dot(p, vec2(-.45, 1.)) * 6.3 - t * 1.2) + .0009 * sin(dot(p, vec2(.8, -.6)) * 17. + t * 2.1);
  h += (noise(p * 5. + vec2(t * .25, -t * .18)) - .5) * .0022;
  for (int k = 0; k < 6; k++) { vec4 D = uDrops[k]; float age = t - D.z; if (age < 0. || D.w <= 0.) continue;
    float d = length(p - D.xy), ring = d - age * .28; float env = exp(-ring * ring * 22.) * exp(-age * .55) * smoothstep(0., .06, age);
    h += D.w * .8 * sin(ring * 40.) * env * (.6 + .4 / (1. + d * 6.)); }
  /* the leaves push the surface down a little */
  for (int k = 0; k < 3; k++) { vec4 L = uLeaves[k]; h -= .004 * exp(-pow(length(p - L.xy) / (L.w * 1.4), 2.)); }
  return h + rain(p, t); }
vec3 tex(vec2 uv){ return texture(uTex, clamp(uv, .001, .999)).rgb; }
float leafSD(vec2 q, float s){ q /= s; q.y += .15; float w = .42 * (1. - q.y * q.y) * smoothstep(-1.05, -.7, q.y);
  return max(abs(q.x) - max(w, 0.), abs(q.y) - 1.) * s; }
void main(){
  float ar = uRes.x / uRes.y; vec2 p = (vUv - .5) * vec2(ar, 1.);
  float e = 1.2 / uRes.y; float hc = height(p);
  vec2 gr = vec2(height(p + vec2(e, 0)) - hc, height(p + vec2(0, e)) - hc) / e;
  vec3 n = normalize(vec3(-gr * .9, 1.));
  /* cover-fit the camera, mirrored, a touch zoomed so the ripples never pull its edge in */
  float ta = uTexRes.x / uTexRes.y; vec2 tuv = vUv - .5; if (ar > ta) tuv.y *= ta / ar; else tuv.x *= ar / ta; tuv = tuv / 1.07 + .5; tuv.x = 1. - tuv.x;
  vec2 off = n.xy * .045; float sp = .0022 + length(gr) * .002;
  vec3 v = tex(tuv + off) * .4 + (tex(tuv + off + vec2(sp, 0)) + tex(tuv + off - vec2(sp, 0)) + tex(tuv + off + vec2(0, sp)) + tex(tuv + off - vec2(0, sp))) * .15;
  v.r = mix(v.r, tex(tuv + off * 1.25).r, .5); v.b = mix(v.b, tex(tuv + off * .8).b, .5);
  /* the water: a reflection is darker and cooler than the thing itself, and the shadows sink into the pond */
  float lum = dot(v, vec3(.299, .587, .114));
  vec3 refl = pow(v, vec3(1.4)) * vec3(.62, .8, .88) * .95; refl = mix(vec3(pow(lum, 1.4)) * vec3(.55, .78, .9), refl, .62);
  vec3 deep = mix(vec3(.006, .022, .032), vec3(.03, .012, .05), smoothstep(-.5, .5, p.x + p.y * .4));
  float cau = pow(abs(sin(noise(p * 9. + uT * .3) * 6.283 + noise(p * 15. - uT * .4) * 3.)), 14.);
  deep += vec3(.02, .09, .09) * cau * .55;
  vec3 col = mix(deep, deep * .4 + refl, uFace);
  /* the night sky and the towers lie on the surface too, strongest where the surface tilts */
  float sky = .5 + .5 * (n.x * 6. + vUv.y * .6); col += vec3(.035, .04, .085) * sky * (1.2 - lum) + vec3(.02, .05, .07) * smoothstep(.02, .12, length(gr) * .03);
  /* specks of pollen and dust floating on the top */
  for (int k = 0; k < 2; k++) { vec2 g = (p + vec2(uT * .006, uT * .004) * float(k + 1)) * (60. + float(k) * 50.); vec2 id = floor(g); vec2 r = h2(id); float d = length(fract(g) - .5 - (r - .5) * .6);
    col += vec3(.7, .8, .75) * smoothstep(.06, .0, d) * step(.93, r.x) * .25; }
  /* the plaza's lights caught on the ripples: magenta from the signs, teal from the basin, the warm lanterns */
  float g1 = pow(max(dot(n, normalize(vec3(.32, .55, 1.))), 0.), 900.), g2 = pow(max(dot(n, normalize(vec3(-.5, -.2, 1.))), 0.), 1400.), g3 = pow(max(dot(n, normalize(vec3(.05, -.6, 1.))), 0.), 1200.);
  col += vec3(1., .25, .8) * g1 * .9 + vec3(.2, 1., .9) * g2 * .8 + vec3(1., .7, .35) * g3 * .6;
  col += vec3(.05, .07, .12) * pow(1. - n.z, .5) * .6;
  /* floating maple leaves */
  for (int k = 0; k < 3; k++) { vec4 L = uLeaves[k]; vec2 q = p - L.xy; float c = cos(L.z), s = sin(L.z); q = mat2(c, -s, s, c) * q;
    float d = leafSD(q, L.w); float sh = leafSD(q + vec2(.006, -.01), L.w);
    col *= 1. - .45 * smoothstep(.012, 0., sh);
    float vein = smoothstep(.003, 0., abs(q.x)) * .35; vec3 lc = mix(vec3(.42, .05, .03), vec3(.75, .2, .05), smoothstep(-L.w, L.w, q.y)) * (1. - vein);
    lc += vec3(1., .3, .7) * g1 * .3; col = mix(col, lc * .55, smoothstep(.0015, -.0015, d)); }
  /* the basin's edge in the corners: black onyx, a wet lip and the white LED ring */
  float eR = length(p / vec2(ar * .6, .66)); float st = smoothstep(.995, 1.005, eR);
  vec3 stone = vec3(.018, .018, .022) * (.7 + .6 * noise(p * 40.)) + vec3(.6, .25, .7) * .03 * noise(p * 4. + 3.);
  col = mix(col, stone, st); col += vec3(.75, .9, 1.) * exp(-pow((eR - 1.012) * 140., 2.)) * .9; col += vec3(.3, .5, .8) * exp(-abs(eR - 1.012) * 40.) * .12;
  col *= 1. - smoothstep(.97, 1., eR) * (1. - st) * .5;
  /* the scan: a thin bright band rolling down, a faint lattice behind it */
  if (uScan > 0. && uScan < 1.) { float y = 1. - uScan * 1.15 + .05; float b = exp(-pow((vUv.y - y) * 90., 2.)); float trail = smoothstep(y, y + .18, vUv.y) * (1. - smoothstep(y + .18, y + .4, vUv.y));
    float grid = max(smoothstep(.92, 1., fract(vUv.x * 48.)), smoothstep(.92, 1., fract(vUv.y * 27.)));
    col += vec3(.35, .95, 1.) * (b * .55 + grid * trail * .06) * (1. - st); }
  col *= 1. - .35 * pow(length(vUv - .5) * 1.25, 2.5);
  col += (h1(vUv * uRes + fract(uT * 60.) * 91.) - .5) * .018;
  o = vec4(pow(col, vec3(.95)), 1.); }`;
const VS = `#version 300 es
in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

export const POND_SETUPS = ['watched', 'myself', 'notmine', 'walls', 'mirror', 'breathing'];
const SETUP_TEXT = { watched: "Do you ever get the feeling you're being watched by a…", myself: "Huh. I'm not looking myself today.", notmine: "Hold on. That's not my reflection. That's…",
  walls: "Oh. So you're the one who keeps walking me into walls.", mirror: 'Mirror, mirror, in the pond, who\u2019s the fairest of… oh. Oh no.', breathing: 'I knew someone was back there. I could hear the breathing.' };
const OPEN = { watched: true, notmine: true };
const FALLBACK = { blur: '…blur. Honestly. Wipe your camera, or stop moving.', cloudy: "The water's gone all cloudy. Probably for the best, for both of us.",
  late: "It's the middle of the night where you are. Go to bed. I'll still be stuck here in the morning." };

const CSS = `
#pondv{position:fixed;inset:0;z-index:56;background:#000;opacity:0;transition:opacity .5s;font-family:Orbitron,sans-serif;color:#e8f4ff}
#pondv.on{opacity:1}
#pondv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#pondv .ask{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(10,30,40,.5),rgba(0,0,0,.92))}
#pondv .card{width:min(460px,86vw);padding:26px 28px 22px;background:linear-gradient(160deg,rgba(20,22,30,.94),rgba(6,7,10,.96));border:1px solid rgba(255,255,255,.1);border-radius:6px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
#pondv h2{margin:0 0 4px;font-size:15px;letter-spacing:.22em}
#pondv .jp{font-family:DotGothic16,sans-serif;font-size:12px;opacity:.6;letter-spacing:.2em;margin-bottom:16px}
#pondv p{font:400 13px/1.55 system-ui,sans-serif;opacity:.86;margin:0 0 12px}
#pondv p.small{font-size:11.5px;opacity:.6;margin-bottom:18px}
#pondv .row{display:flex;gap:10px;flex-wrap:wrap}
#pondv button{font:600 11px Orbitron,sans-serif;letter-spacing:.14em;color:#dff;background:rgba(8,14,22,.72);border:1px solid rgba(120,220,255,.35);padding:10px 16px;border-radius:3px;cursor:pointer}
#pondv button:hover,#pondv button:focus{border-color:#7ef;outline:none}
#pondv button.go{background:rgba(40,120,140,.35)}
#pondv .skip{position:absolute;right:22px;top:20px;font:600 10px Orbitron,sans-serif;letter-spacing:.16em;opacity:.55;z-index:2}`;

const E = x => x * x * (3 - 2 * x), cl = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const pondLook = (ctx = {}) => new Promise(resolve => {
  const api = ctx.api ?? (/vercel\.app$|^localhost$/.test(location.hostname) ? '' : 'https://propulsion-lab-six.vercel.app');
  const AUD = ctx.audio || 'audio/';
  let ac = ctx.ac; if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  const muted = () => (ctx.muted ? ctx.muted() : false);
  if (!document.getElementById('pondcss')) { const st = document.createElement('style'); st.id = 'pondcss'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.id = 'pondv';
  root.innerHTML = `<canvas class="gl"></canvas><canvas class="ov"></canvas>
    <div class="ask"><div class="card"><h2>LOOK IN</h2><div class="jp">覗く · 水面</div>
      <p>Rio wants a look at whoever's been steering her. Your camera shows you in the water for a few seconds, then she says what she thinks.</p>
      <p class="small">One still picture is sent to Claude (Anthropic) to work out what she says, and her voice comes from ElevenLabs. The game keeps nothing, and the camera switches off when she's done.</p>
      <div class="row"><button class="go">LOOK IN</button><button class="no">NOT NOW</button></div></div></div>
    <button class="skip" style="display:none">SKIP · ESC</button>`;
  document.body.appendChild(root); requestAnimationFrame(() => root.classList.add('on'));
  const glC = root.querySelector('canvas.gl'), ovC = root.querySelector('canvas.ov'), ov = ovC.getContext('2d');
  const gl = glC.getContext('webgl2', { antialias: false, preserveDrawingBuffer: !!ctx.keepFrames });
  let W = 0, H = 0, DPR = 1;
  const resize = () => { DPR = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; for (const c of [glC, ovC]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); } };
  resize(); addEventListener('resize', resize);

  let stream = null, video = null, img = null, src = null, srcW = 1, srcH = 1, live = false, ended = false, raf = 0, t0 = 0;
  const stopCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (video) video.srcObject = null; };
  const finish = async why => { if (ended) return; ended = true; stopCam(); root.classList.remove('on'); removeEventListener('keydown', onKey, true); removeEventListener('resize', resize);
    await sleep(520); cancelAnimationFrame(raf); root.remove(); resolve(why); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (live) S.skip = true; else finish('declined'); } else if (live || root.querySelector('.ask')) e.stopPropagation(); };
  addEventListener('keydown', onKey, true);
  root.querySelector('.no').onclick = () => finish('declined');
  root.querySelector('.skip').onclick = () => { S.skip = true; };
  root.querySelector('.go').focus();

  /* ---------- GL ---------- */
  let prog, U = {}, texO;
  const initGL = () => {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uTex', 'uRes', 'uTexRes', 'uT', 'uFace', 'uRain', 'uScan', 'uDrops', 'uLeaves'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); texO = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texO);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); };
  const upload = () => { gl.bindTexture(gl.TEXTURE_2D, texO); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };

  /* ---------- the sequence's state ---------- */
  const S = { setup: ctx.setup || POND_SETUPS[Math.floor(Math.random() * POND_SETUPS.length)], tags: null, caps: [], scanEnd: 4.9, skip: false, out: -1, fail: null };
  const DROPS = [[0, 0, .9, .016], [.08, .05, 2.2, .006], [-.5, .22, 6.9, .009], [.55, -.28, 9.6, .007], [-.2, -.3, 11.4, .006], [.3, .3, 13.2, .005], ];
  const drops = new Float32Array(24), leaves = new Float32Array(12);
  const clock = () => (ctx.clock ? ctx.clock() : performance.now() / 1000) - t0;

  /* where a point of the camera picture (0..1 from its top left) lands on screen, after the mirror and the cover fit */
  const toScreen = (ix, iy) => { const ar = W / H, ta = srcW / srcH, sx = ar > ta ? 1 : ar / ta, sy = ar > ta ? ta / ar : 1;
    return [(.5 - ix) * 1.07 / sx + .5, (iy - .5) * 1.07 / sy + .5, 1.07 / sx, 1.07 / sy]; };

  const render = t => {
    if (video && live && stream && video.readyState >= 2) upload();
    const ar = W / H;
    DROPS.forEach((d, i) => drops.set([d[0] * ar * .5, d[1], d[2], d[3]], i * 4));
    [[-.62, .2, .4, .055, .012], [.48, -.33, 2.2, .045, -.01], [.66, .36, 4.1, .04, .008]].forEach((l, i) => leaves.set([l[0] * ar * .5 + Math.sin(t * .13 + i) * .03 + t * l[4], l[1] + Math.cos(t * .11 + i * 2) * .02, l[2] + Math.sin(t * .2 + i) * .25, l[3]], i * 4));
    gl.viewport(0, 0, glC.width, glC.height);
    gl.uniform1i(U.uTex, 0); gl.uniform2f(U.uRes, glC.width, glC.height); gl.uniform2f(U.uTexRes, srcW, srcH);
    const fadeOut = S.out > 0 ? 1 - cl(S.out, S.out + .8, t) : 1;
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uFace, E(cl(.7, 2.4, t)) * fadeOut); gl.uniform1f(U.uRain, 1); gl.uniform1f(U.uScan, cl(1.7, S.scanEnd, t));
    gl.uniform4fv(U.uDrops, drops); gl.uniform4fv(U.uLeaves, leaves);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    drawOverlay(t);
  };
  const drawOverlay = t => {
    const w = ovC.width, h = ovC.height, s = DPR; ov.clearRect(0, 0, w, h);
    const scanA = cl(1.5, 1.9, t) * (1 - cl(S.scanEnd + .1, S.scanEnd + .7, t));
    if (scanA > 0) {
      ov.save(); ov.globalAlpha = scanA; ov.strokeStyle = 'rgba(140,240,255,.85)'; ov.lineWidth = 1.5 * s; ov.textBaseline = 'top';
      const m = 34 * s, L = 26 * s; [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, a, b]) => { ov.beginPath(); ov.moveTo(x, y + L * b); ov.lineTo(x, y); ov.lineTo(x + L * a, y); ov.stroke(); });
      ov.font = `600 ${11 * s}px Orbitron, sans-serif`; ov.fillStyle = 'rgba(170,245,255,.9)';
      const pct = S.tags ? 100 : Math.min(99, Math.round(cl(1.7, S.scanEnd, t) * 100));
      ov.fillText('REFLECTION // 反射 · ' + (S.tags ? 'SUBJECT ASSESSED' : 'ANALYSING ' + String(pct).padStart(2, ' ') + '%'), m + 8 * s, h - m - 18 * s);
      let col = 0;
      (S.tags || []).forEach((g, i) => { const tt = S.tagsAt + i * .35, a = cl(tt, tt + .25, t); if (a <= 0) return; ov.globalAlpha = scanA * a;
        let tx, ty;
        if (g.box) { const [cx, cy, kx, ky] = toScreen(g.box[0] + g.box[2] / 2, g.box[1] + g.box[3] / 2); const bw = g.box[2] * kx * w, bh = g.box[3] * ky * h, X = cx * w, Y = cy * h;
          const k = 12 * s * (1 - a), c = 10 * s, x0 = X - bw / 2 - k, y0 = Y - bh / 2 - k, x1 = X + bw / 2 + k, y1 = Y + bh / 2 + k; ov.strokeStyle = 'rgba(140,240,255,.8)'; ov.lineWidth = 1.2 * s;
          [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, p, q]) => { ov.beginPath(); ov.moveTo(x, y + c * q); ov.lineTo(x, y); ov.lineTo(x + c * p, y); ov.stroke(); });
          tx = x1 + 8 * s; ty = Math.max(m, y0); }
        else { tx = m + 8 * s; ty = h * .3 + col++ * 44 * s; }
        ov.font = `500 ${9 * s}px Orbitron, sans-serif`; const kw = ov.measureText(g.k).width; ov.font = `700 ${12 * s}px Orbitron, sans-serif`; const vw = ov.measureText(g.v).width;
        const pw = Math.max(kw, vw) + 16 * s; if (tx + pw > w - m) tx = Math.max(m, tx - pw - (g.box ? 16 * s + (g.box[2] * toScreen(0, 0)[2] * w) : 0));
        ty = Math.min(ty, h - m - 70 * s);
        ov.fillStyle = 'rgba(4,10,16,.62)'; ov.fillRect(tx, ty, pw, 34 * s); ov.fillStyle = 'rgba(140,240,255,.9)'; ov.fillRect(tx, ty, 2 * s, 34 * s);
        ov.font = `500 ${9 * s}px Orbitron, sans-serif`; ov.fillStyle = 'rgba(150,230,255,.75)'; ov.fillText(g.k, tx + 9 * s, ty + 5 * s);
        const n = Math.floor(g.v.length * cl(tt + .1, tt + .6, t)); ov.font = `700 ${12 * s}px Orbitron, sans-serif`; ov.fillStyle = '#eaffff'; ov.fillText(g.v.slice(0, n), tx + 9 * s, ty + 17 * s); });
      ov.restore();
    }
    S.caps.forEach(c => { const a = cl(c.t0, c.t0 + .2, t) * (c.t1 ? 1 - cl(c.t1 - .25, c.t1, t) : 1); if (a <= 0) return;
      ov.save(); ov.globalAlpha = a; ov.textAlign = 'center'; ov.textBaseline = 'alphabetic';
      const fs = Math.max(15, Math.min(22, W / 52)) * s; ov.font = `500 ${fs}px system-ui, sans-serif`;
      const words = c.text.split(' '), lines = [], maxW = Math.min(w * .78, 900 * s); let cur = '';
      words.forEach(wd => { const tryL = cur ? cur + ' ' + wd : wd; if (ov.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = tryL; }); if (cur) lines.push(cur);
      const lh = fs * 1.35, bw = Math.max(...lines.map(l => ov.measureText(l).width)) + 44 * s, bh = lines.length * lh + 34 * s, y0 = h - 64 * s - bh;
      ov.fillStyle = 'rgba(0,0,0,.55)'; ov.fillRect(w / 2 - bw / 2, y0, bw, bh);
      ov.font = `700 ${10 * s}px Orbitron, sans-serif`; ov.fillStyle = '#ff5fd2'; ov.fillText('RIO', w / 2, y0 + 16 * s);
      ov.font = `500 ${fs}px system-ui, sans-serif`; ov.fillStyle = '#fff'; lines.forEach((l, i) => ov.fillText(l, w / 2, y0 + 22 * s + (i + 1) * lh - lh * .25)); ov.restore(); });
    const fade = Math.max(1 - cl(0, .6, t), S.out > 0 ? cl(S.out + .3, S.out + 1, t) : 0); if (fade > 0) { ov.fillStyle = `rgba(0,0,0,${fade})`; ov.fillRect(0, 0, w, h); }
  };
  const loop = () => { if (ended) return; render(clock()); raf = requestAnimationFrame(loop); };

  /* ---------- sound ---------- */
  const decode = async url => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const a = await r.arrayBuffer(); return await new Promise((ok, no) => ac.decodeAudioData(a, ok, no)); };
  let cur = null;
  const play = buf => new Promise(r => { if (!ac || !buf) return r(0); if (ac.state === 'suspended') ac.resume();
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = muted() ? 0 : .95; s.connect(g).connect(ac.destination); s.onended = () => r(1); cur = s; s.start(); });
  const capFor = (text, t, dur) => { const c = { text, t0: t, t1: t + dur }; S.caps.push(c); return c; };

  /* ---------- the look ---------- */
  const grab = () => { const c = document.createElement('canvas'), k = Math.min(1, 640 / srcW); c.width = Math.round(srcW * k); c.height = Math.round(srcH * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); };
  const hhmm = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const post = async (path, body, ms) => { const r = await fetch(api + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw new Error(path + ' ' + r.status); return r; };

  const run = async () => {
    live = true; root.querySelector('.skip').style.display = ''; t0 = (ctx.clock ? ctx.clock() : performance.now() / 1000); loop();
    const setupBuf = decode(AUD + 'pond_' + S.setup + '.mp3').catch(() => null);
    const fbKey = OPEN[S.setup] ? 'blur' : (new Date().getHours() < 5 ? 'late' : 'cloudy');
    const fbBuf = decode(AUD + 'pond_fb_' + fbKey + '.mp3').catch(() => null);
    const waitT = async T => { while (!S.skip && !ended && clock() < T) await sleep(30); };
    /* the still is taken once the face has come up through the water */
    await waitT(1.5); if (S.skip) return wrap();
    let roastP = null;
    if (ctx.offline) roastP = Promise.reject(new Error('offline'));
    else { const still = grab(); roastP = post('/api/roast', { img: still, setup: S.setup, time: hhmm() }, 10000).then(r => r.json()).then(j => { if (!j.ok) throw new Error('declined'); return j; }); }
    let roast = null, voice = null;
    const voiceP = roastP.then(j => { roast = j; S.tags = j.tags || []; S.tagsAt = Math.max(clock(), 2.3); S.scanEnd = Math.max(S.scanEnd, S.tagsAt + S.tags.length * .35 + 1.2);
      return post('/api/say', { text: j.line, tok: j.tok, exp: j.exp }, 9000).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no))); })
      .then(b => { voice = b; }).catch(e => { S.fail = e.message; console.warn('pond:', e.message); });
    /* the opener, during the scan */
    await waitT(4.6); if (S.skip) return wrap();
    const sb = await setupBuf; const st = clock();
    capFor(SETUP_TEXT[S.setup], st, sb ? sb.duration + .3 : 2.6); await (sb ? play(sb) : sleep(2600)); if (S.skip) return wrap();
    /* then the roast: wait up to four seconds more for it */
    const deadline = clock() + (OPEN[S.setup] ? 2.2 : 4);
    while (!voice && !S.fail && clock() < deadline && !S.skip) await sleep(40);
    if (S.skip) return wrap();
    if (!OPEN[S.setup]) await sleep(200);
    const tl = clock();
    const said = roast && roast.line ? roast.line.replace(/\[[^\]]*\]\s*/g, '').trim() : '';
    if (voice) { capFor(said, tl, voice.duration + .4); await play(voice); }
    else if (said) { const d = Math.min(7, 1.2 + said.split(' ').length * .32); capFor(said, tl, d); await sleep(d * 1000); }
    else { const fb = await fbBuf; capFor(FALLBACK[fbKey], tl, fb ? fb.duration + .4 : 4); await (fb ? play(fb) : sleep(4000)); }
    await waitT(clock() + 1.1);
    return wrap();
  };
  const wrap = async () => { if (cur) { try { cur.stop(); } catch (e) {} } S.out = clock(); stopCam(); await sleep(1000); finish('done'); };

  root.querySelector('.go').onclick = async () => {
    root.querySelector('.ask').remove();
    try { initGL(); } catch (e) { console.warn('pond gl', e); return finish('denied'); }
    try {
      if (ctx.sample) { img = new Image(); img.crossOrigin = 'anonymous'; img.src = ctx.sample; await img.decode(); src = img; srcW = img.naturalWidth; srcH = img.naturalHeight; upload(); }
      else { stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false });
        video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream; await video.play();
        src = video; srcW = video.videoWidth || 1280; srcH = video.videoHeight || 720; }
    } catch (e) { console.warn('pond camera', e && e.name); return finish('denied'); }
    run();
  };
  if (ctx.autostart) root.querySelector('.go').click();
});

/* is the live roast switched on? (true when the server has both keys) */
export const pondStatus = async (api = '') => { try { const r = await fetch(api + '/api/roast', { signal: AbortSignal.timeout(5000) }); return (await r.json()).keys; } catch (e) { return null; } };
