/* The wave as a shape (surf.js draws it, the board rides it).
   It breaks along the reef at a steady rate, so seen from beside the breaking point it hardly changes: the water runs through a standing form. So the form is built once, in that moving frame, and everything that moves is water.
     x  towards the beach      y  up      q  down the line, the way she rides (q = 0 is where the lip starts to throw; behind her, q < 0, is the tube and then the white water)
   Metres. The lip is thrown forwards from the crest and falls freely: its curve is plain ballistics, so tube width and depth follow from the height. */
export const WAVE = { H: 5.0, C: 7.4 /* the wave's speed towards the beach */, P: 6.8 /* the speed of the break along the reef */, U: 5.5 /* how hard the lip is thrown ahead of the wave */, G: 9.81, NV: 210, q0: -95, q1: 150, far: 26 /* how far ahead the wall already stands */ };
/* somewhere else? (jbay.js) */ const SPOT = globalThis.SPOT || {}, EV = SPOT.even ?? 1 /* how uneven the reef makes it */; Object.assign(WAVE, SPOT.wave);
/* A point is not one wave but several end to end, and each bit of reef runs at its own speed (Paul's J-Bay spec, 31 Dec). SPOT.sections lists them by how far along the ride they start: P how fast it peels there, and how much taller, leaner and further-throwing it is. WAVE.now is the peel right now; gx is the ground gained or lost on a steady P, which the shaders add to P * t; sec is the change of shape. With no sections none of this moves */
WAVE.now = WAVE.P; WAVE.gx = { value: 0 }; export const sec = { value: { x: 0, y: 0, z: 0 } }; const SECS = SPOT.sections || null;
export const along = d => { /* where she is on the point, d metres from the take-off */ if (!SECS) return null; let i = 0; while (i < SECS.length - 1 && d >= SECS[i + 1].at) i++; const a = SECS[Math.max(0, i - 1)], b = SECS[i], k = ss(0, 26, d - b.at), m = n => mix(a[n] || 0, b[n] || 0, i ? k : 1); return { i, name: b.name, P: mix(a.P, b.P, i ? k : 1), h: m('h'), lean: m('lean'), thr: m('thr'), end: d > SPOT.reach }; };
WAVE.along = along; WAVE.sec = sec; WAVE.runAlong = (d, dt) => { const a = along(d); if (!a) return null; WAVE.now = a.P; WAVE.gx.value += (a.P - WAVE.P) * dt; const v = sec.value; v.x = a.h; v.y = a.lean; v.z = a.thr; return a; };
const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
const bez = (p0, p1, p2, p3, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]; };
/* No wave is perfect (Paul, 28 Dec). The reef isn't even, so the wave isn't: along g, the ground it is passing over, it stands a little taller or lower, leans a little further out or back, and throws its lip further or drops it short. Small, slow, never the same mix twice. The same sums are done in the shader (bump), so the board feels what you see. */
/* and no two are the same size: swell.value is how much taller than usual this one is (-.26 a small one, .12 a big one). It is the shader's uniform too */
export const swell = { value: 0 };
export const bump = g => [swell.value + sec.value.x + EV * .045 * (.62 * Math.sin(g * .173 + 1.3) + .38 * Math.sin(g * .437 + 4.1)), sec.value.y + EV * .40 * (.60 * Math.sin(g * .211 + 2.6) + .40 * Math.sin(g * .519 + .4)), 1.5 * swell.value + sec.value.z + EV * .85 * (.58 * Math.sin(g * .149 + 5.2) + .42 * Math.sin(g * .391 + 2.2))];
export const BUMP = `uniform float swK; ${SECS ? 'uniform vec3 secK;' : 'const vec3 secK = vec3(0.);'} vec3 bump(float g){ return secK + vec3(swK + ${EV.toFixed(2)} * .045 * (.62 * sin(g * .173 + 1.3) + .38 * sin(g * .437 + 4.1)), ${EV.toFixed(2)} * .40 * (.60 * sin(g * .211 + 2.6) + .40 * sin(g * .519 + .4)), 1.5 * swK + ${EV.toFixed(2)} * .85 * (.58 * sin(g * .149 + 5.2) + .42 * sin(g * .391 + 2.2))); }`;
/* how the points are shared out across the wave, front to back: flat water, the face, the underside of the lip, its top, the back */
export const SEG = { front: 34, face: 72, under: 34, top: 30, back: 40 };
/* A slab (Teahupo'o, Paul's spec sheet, 31 Dec). Not a wall that stands up out of the sea but a step in it: the water goes off the reef into the wave, so the foot of it is well below the level of the sea, the back of it hardly rises at all, and what comes over is not a sheet but a block, half as thick as the wave is high. H is the top of the lip above the sea, slab.trough how far the foot is below it, slab.lip how thick it is where it leaves */
const SLAB = SPOT.slab || null; if (SLAB) WAVE.low = SLAB.trough;
const slab = q => { const { H, P, U, G } = WAVE, LT = SLAB.lip, Z = (H + SLAB.trough) / 10.8 /* how much bigger than the one these curves were drawn for */;
  const age = -q / P, LW = .50, ease = LW * Math.log(1 + Math.exp(age / LW)) /* the lip does not start at a line: a long way ahead of where it falls it is already leaning out, by a hand, by an arm, by a body (Paul, 1 Jan, and his photographs) */, shut = ss(SLAB.shut || 1.9, (SLAB.shut || 1.9) + 1.0, age), tail = ss(-95, -34, q), ends = ss(150, 118, q) * ss(-95, -80, q);
  /* it comes out of deep water as a plain swell and does all of its growing in the last few boat lengths */
  const W = SLAB.stand || 0 /* metres of it already stood right up ahead of her */, grow = ss(44 + W, W * .6, q), hs = mix(SLAB.shoulder || 1.5, H, grow ** 1.2) * ss(150, 105, q), steep = ss(30 + W, W * .25, q), over = ss(4 + W, -1.4, q), tr = SLAB.trough * ss(40 + W, W * .4 - 1, q), hb = H * .95 * mix(.12, 1, tail);
  /* it thickens as it goes: a sheet where it first lets go, a block two boat lengths on */ const thk = LT * (.06 + .94 * ss(-3.0, .95, age)), w00 = thk, crest = [mix(-2.6, 0, steep) * Z, hs - w00], foot = [mix(hs * 2.8 + 4, 4.7 * Z, steep ** .8), -tr], tall = crest[1] - foot[1];
  const phi = Math.PI * mix(1, 0, over * .5 + .5 * ss(15, -3, q)), k1 = mix((foot[0] - crest[0]) * .55, 5.4 * Z, steep), k2 = mix(tall * .7, 3.1 * Z, steep), P1 = [foot[0] - k1, foot[1]], P2 = [crest[0] - Math.cos(phi) * k2, crest[1] - Math.sin(phi) * k2 * .8], face = t => bez(foot, P1, P2, crest, t);
  const up = 1.05, land = (up + Math.sqrt(up ** 2 + 2 * G * (tall + .30))) / G, a1 = Math.min(ease, land);
  const lipAt = a => [crest[0] + U * a, crest[1] + up * a - G * a * a / 2], thick = a => thk * mix(1, .74, Math.min(1, a / land) ** .8), lipDir = a => { const dx = U, dy = up - G * a, l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
  const under = t => lipAt(a1 * t), top = t => { const a = a1 * (1 - t), p = lipAt(a), d = lipDir(a), e = (a1 - a) * Math.hypot(U, G * a1 * .5), w = thick(a) * (.06 + .94 * Math.min(1, e / Math.min(1.5, Math.max(.02, a1 * Math.hypot(U, G * a1 * .5)))) ** .5) /* a blunt nose: it is a block */; return [p[0] - d[1] * w, p[1] + d[0] * w]; };
  const w0 = Math.max(thick(0), .02), root = [crest[0], crest[1] + w0], tail0 = [crest[0] - mix(hs * 4.2 + 8, 30, steep), 0], back = t => bez(root, [root[0] - mix(hs * 1.1, 5, steep), root[1] + .05], [tail0[0] + mix(hs * 1.6, 14, steep), 0], tail0, t), born = ss(27, 9, q);
  const pts = [], F0 = 32, push = (p, kind, t) => pts.push([p[0], p[1], kind, t]);
  for (let i = 0; i < SEG.front; i++) { const t = i / SEG.front, e = 1 - (1 - t) ** 1.5, x = mix(F0, foot[0], e); push([x, foot[1] * ss(foot[0] + SLAB.drain, foot[0], x) ** 1.3], 0, t); }
  for (let i = 0; i < SEG.face; i++) { const t = i / SEG.face; push(face(t), 1, t); }
  const nb = SEG.under + SEG.top, bk = .34; for (let i = 0; i < SEG.under; i++) { const t = i / SEG.under, b = back(bk * (i / nb)), l = under(t); push([mix(b[0], l[0], born), mix(b[1], l[1], born)], 2, t); }
  for (let i = 0; i < SEG.top; i++) { const t = i / SEG.top, b = back(bk * ((SEG.under + i) / nb)), l = top(t); push([mix(b[0], l[0], born), mix(b[1], l[1], born)], 3, t); }
  for (let i = 0; i < SEG.back; i++) { const t = i / (SEG.back - 1), t0 = mix(bk, 0, born), u = mix(t0, 1, t ** mix(1, 1.35, born)); push(back(u), 4, t); }
  if (shut > 0) { const N = pts.length, i0 = 16, x0 = pts[i0][0], front = 9.5 + ss(-24, -70, q) * 6, bx = tail0[0]; for (let i = i0; i < N; i++) { const u = (i - i0) / (N - 1 - i0), x = mix(x0, bx, u ** .8), s = (front - x) / (front - bx), y = s <= 0 ? 0 : hb * Math.min(1, s / .14) ** .55 * (1 - ss(.14, 1, s)); pts[i][0] = mix(pts[i][0], x, shut); pts[i][1] = mix(pts[i][1], y, shut); } for (let i = 0; i < i0; i++) pts[i][1] *= 1 - shut; }
  for (const p of pts) p[1] *= ends;
  return { pts, age, shut, h: hs, steep, over, born, foot, crest, a1, land, top: root[1] /* the crest is under the block; this is the top of it */ }; };
export const section = q => { if (SLAB) return slab(q); const { H, P, U, G } = WAVE;
  const age = -q / P /* seconds since the lip let go here */, shut = ss(1.9, 3.0, age) /* the tube has shut and gone to white water */, far = ss(150, WAVE.far, q), tail = ss(-95, -34, q);
  /* height: rears up as it reaches the reef, tapers into the channel, spends itself behind */
  const h = H * mix(.10, 1, far ** 1.25) * mix(1, .93, ss(0, -9, q)) * far ** .35, hb = H * .47 * mix(.12, 1, tail);
  const steep = ss(WAVE.wall || 34, 0, q) /* 0 a rolling swell, 1 vertical */, over = ss(5.5, -1.2, q) /* the crest swings from leaning back to leaning out */;
  const crest = [mix(-2.2, 0, steep), h], foot = [mix(h * 2.6 + 3, 3.5, steep ** .8), mix(0, -.42, steep)];
  const phi = Math.PI * mix(1, 0, over * .5 + .5 * ss(1.5, -2.5, q)); /* which way the water leaves the crest */
  /* the face, foot to crest: hollowed out as it steepens, so the wall of the tube sits behind the lip */
  const k1 = mix((foot[0] - crest[0]) * .55, 3.7, steep), k2 = mix(h * .7, 2.7, steep) * mix(1, .92, ss(0, -9, q)), P1 = [foot[0] - k1, foot[1]], P2 = [crest[0] + Math.cos(phi) * -k2 * mix(-1, 1, 1) , crest[1] - Math.sin(phi) * k2 * .8];
  const face = t => bez(foot, P1, P2, crest, t);
  /* the lip */
  const land = (1.05 + Math.sqrt(1.05 ** 2 + 2 * G * (h + .30))) / G, a1 = Math.min(Math.max(0, age), land), up = 1.05;
  const lipAt = a => [crest[0] + U * a, crest[1] + up * a - G * a * a / 2], thick = a => mix(.62, .10, Math.min(1, a / land) ** .7) * mix(.5, 1, ss(-.1, .5, age));
  const lipDir = a => { const dx = U, dy = up - G * a, l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
  const under = t => lipAt(a1 * t), top = t => { /* tip back to the crest */ const a = a1 * (1 - t), p = lipAt(a), d = lipDir(a), e = (a1 - a) * Math.hypot(U, G * a1 * .5) /* metres back from the tip: the sheet is drawn out thin there, not cut off square */, w = thick(a) * (.035 + .965 * Math.min(1, e / Math.min(1.7, Math.max(.02, a1 * Math.hypot(U, G * a1 * .5)))) ** .85); return [p[0] - d[1] * w, p[1] + d[0] * w]; };
  /* the back: from the crest's own lean, down to the sea behind */
  const w0 = thick(0) * ss(4.5, -.5, q), root = [crest[0] - .0, crest[1] + w0], tail0 = [crest[0] - mix(h * 4.2 + 5, 15, steep), 0];
  const back = t => bez(root, [root[0] - mix(h * 1.1, 2.6, steep), root[1] + .02], [tail0[0] + mix(h * 1.6, 7, steep), 0], tail0, t);
  const born = ss(3.2, -.6, q); /* before there is a lip, its points lie along the top of the back */
  const pts = []; const F0 = 32, push = (p, kind, t) => pts.push([p[0], p[1], kind, t]);
  for (let i = 0; i < SEG.front; i++) { const t = i / SEG.front, e = 1 - (1 - t) ** 1.7, x = mix(F0, foot[0], e); push([x, foot[1] * ss(foot[0] + 7.5, foot[0], x)], 0, t); }
  for (let i = 0; i < SEG.face; i++) { const t = i / SEG.face; push(face(t), 1, t); }
  const nb = SEG.under + SEG.top, bk = .34; for (let i = 0; i < SEG.under; i++) { const t = i / SEG.under, b = back(bk * (i / nb)), l = under(t); push([mix(b[0], l[0], born), mix(b[1], l[1], born)], 2, t); }
  for (let i = 0; i < SEG.top; i++) { const t = i / SEG.top, b = back(bk * ((SEG.under + i) / nb)), l = top(t); push([mix(b[0], l[0], born), mix(b[1], l[1], born)], 3, t); }
  for (let i = 0; i < SEG.back; i++) { const t = i / (SEG.back - 1), t0 = mix(bk, 0, born), u = mix(t0, 1, t ** mix(1, 1.35, born)); push(back(u), 4, t); }
  /* then it all falls in: every point sinks onto a rolling heap of foam */
  if (shut > 0) { const N = pts.length, i0 = 16, x0 = pts[i0][0], front = 7.2 + ss(-24, -70, q) * 5, bx = tail0[0]; for (let i = i0; i < N; i++) { const u = (i - i0) / (N - 1 - i0), v = u ** .8, x = mix(x0, bx, v), s = (front - x) / (front - bx) /* 0 at the toe of the heap, 1 at its back */, y = s <= 0 ? 0 : hb * Math.min(1, s / .16) ** .55 * (1 - ss(.16, 1, s)) ; pts[i][0] = mix(pts[i][0], x, shut); pts[i][1] = mix(pts[i][1], y, shut); } for (let i = 0; i < i0; i++) pts[i][1] *= 1 - shut; }
  /* flat at both far ends, so it meets the open sea */
  const ends = ss(150, 118, q) * ss(-95, -80, q); for (const p of pts) p[1] *= ends;
  return { pts, age, shut, h, steep, over, born, foot, crest, a1, land }; };
/* lines of q, close together where the shape changes fast */
export const lines = () => { const o = []; let q = WAVE.q0; while (q < WAVE.q1) { o.push(q); const d = Math.abs(q + 6); q += q > -26 && q < 9 ? .24 : Math.min(q < 0 ? .8 : 3.2, .3 + (d - 14) * .05); } o.push(WAVE.q1); return o; };
export const build = () => { const Q = lines(), NU = Q.length, NV = SEG.front + SEG.face + SEG.under + SEG.top + SEG.back, S = Q.map(section), n = NU * NV, pos = new Float32Array(n * 3), aux = new Float32Array(n * 4), arc = new Float32Array(n), kind = new Float32Array(n * 2);
  for (let i = 0; i < NU; i++) { let s = 0, k; const p = S[i].pts; for (let j = 0; j < NV; j++) { k = i * NV + j; pos.set([p[j][0], p[j][1], -Q[i]], k * 3); if (j) s += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); arc[k] = s; kind[k * 2] = p[j][2]; kind[k * 2 + 1] = p[j][3]; } /* measure from the foot of the face, so the pattern doesn't slide about between lines */ const s0 = arc[i * NV + SEG.front]; for (let j = 0; j < NV; j++) arc[i * NV + j] -= s0; }
  return { Q, NU, NV, S, pos, aux, arc, kind }; };

/* light, worked out once from the shape: how much water the sun has to come through to reach each point from inside (that is the green in the lip), what stands between it and the sun, and how much open sky it sees */
export const light = (B, L) => { const { NU, NV, Q, S, pos } = B, polys = S.map(s => { const f = new Float32Array(s.pts.length * 2); s.pts.forEach((p, i) => { f[i * 2] = p[0]; f[i * 2 + 1] = p[1]; }); return f; }), top = S.map(s => Math.max(...s.pts.map(p => p[1])) + .8);
  const li = q => { let a = 0, b = NU - 1; while (b - a > 1) { const m = (a + b) >> 1; Q[m] > q ? b = m : a = m; } return a; };
  const hit = (x, y, q) => { if (q <= Q[0] || q >= Q[NU - 1]) return y < 0; const i = li(q); if (y > top[i]) return false; const f = polys[i], n = f.length; let c = 0; /* count what lies above: odd means under the surface */ for (let k = 2; k < n; k += 2) { const x0 = f[k - 2], x1 = f[k]; if ((x0 > x) !== (x1 > x)) { const yy = f[k - 1] + (f[k + 1] - f[k - 1]) * (x - x0) / (x1 - x0); if (yy > y) c++; } } return (c & 1) === 1; };
  const nrm = B.nrm, out = new Float32Array(NU * NV * 3), D = []; for (let i = 0; i < 9; i++) { const a = i * 2.39996, y = .15 + .8 * (i + .5) / 9, r = Math.sqrt(1 - y * y); D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const at = (i, j) => { const k = i * NV + j, x = pos[k * 3], y = pos[k * 3 + 1], q = Q[i], nx = nrm[k * 3], ny = nrm[k * 3 + 1], nq = -nrm[k * 3 + 2]; let th = 0, sh = 0, ao = 0; const st = .22;
    for (let s = .5; s < 30; s++) { const d = s * st * (1 + s * .05); if (hit(x - nx * .05 + L[0] * d, y - ny * .05 + L[1] * d, q - nq * .05 + L[2] * d)) th += st * (1 + s * .1); else if (s > 1) break; }
    for (let s = 0; s < 26; s++) { const d = .12 + s * .3; if (hit(x + nx * .1 + L[0] * d, y + ny * .1 + L[1] * d, q + nq * .1 + L[2] * d)) sh += .3; }
    for (const v of D) { const w = v[0] * nx + v[1] * ny + v[2] * nq, sg = w < 0 ? -1 : 1; let o = 1; for (let s = 1; s < 6; s++) { const d = s * s * .24; if (hit(x + nx * .1 + v[0] * sg * d, y + ny * .1 + Math.abs(v[1]) * d, q + nq * .1 + v[2] * sg * d)) { o = 0; break; } } ao += o; } return [th, sh, ao / D.length]; };
  const I = [], J = []; for (let i = 0; i < NU; i += 2) I.push(i); if (I.at(-1) !== NU - 1) I.push(NU - 1); for (let j = 0; j < NV; j += 2) J.push(j); if (J.at(-1) !== NV - 1) J.push(NV - 1);
  const g = I.map(i => J.map(j => at(i, j))); for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = Math.min(I.length - 2, i >> 1), b = Math.min(J.length - 2, j >> 1), u = (i - I[a]) / (I[a + 1] - I[a]), v = (j - J[b]) / (J[b + 1] - J[b]); for (let c = 0; c < 3; c++) out[(i * NV + j) * 3 + c] = (g[a][b][c] * (1 - v) + g[a][b + 1][c] * v) * (1 - u) + (g[a + 1][b][c] * (1 - v) + g[a + 1][b + 1][c] * v) * u; }
  return out; };
