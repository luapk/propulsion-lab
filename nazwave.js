/* NAZARE (Paul, 29 Dec): the wave as a shape. It stands in for surfwave.js (see the import map in nazare.html), so surfride.js can put Rio on it without knowing the difference.
   Same frame: we move with the breaking point. x towards the beach, y up, q along the wave the way she rides (z = -q), metres, seconds.
   Not a tube: a hill. Thirty metres of it, steepest at the top, bumpy all the way down, highest at one peak and falling away along the shoulder. Behind her (q < 0) the crest has let go and an avalanche is coming down the face. */
export const WAVE = { H: 30, C: 25, P: 13, U: 6, G: 9.81, NV: 0, q0: -260, q1: 330, K: 1000, drag: .0062, big: true, lip: 1 /* how much of the thrown lip there is: none from the headland, where it only crumbles (Paul, 30 Dec) */, grow: 1 /* how much of it has stood up yet: the tow-in brings it up from nearly nothing */, gO: 0, xO: 0 /* the sea's drift past us, added up */ };
export const SEG = { front: 44, face: 130, under: 3, top: 26, back: 56 };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
export const swell = { value: 0 };
/* the crest isn't level and the face doesn't stand evenly: long, slow differences fixed to the ground it is passing over. Same sums in the shader */
export const bump = g => [swell.value + .095 * (.6 * Math.sin(g * .037 + 1.3) + .4 * Math.sin(g * .093 + 4.1)), 2.7 * (.6 * Math.sin(g * .051 + 2.6) + .4 * Math.sin(g * .121 + .4)), 0];
export const BUMP = `uniform float swK; vec3 bump(float g){ return vec3(swK + .095 * (.6 * sin(g * .037 + 1.3) + .4 * sin(g * .093 + 4.1)), 2.7 * (.6 * sin(g * .051 + 2.6) + .4 * sin(g * .121 + .4)), 0.); }`;
/* the wind has been at it for days: chop riding on the face, from forty metre rollers down to ripples. [dx, dy, length, height, phase] in the water's own coordinates (along, towards the beach) */
export const TR = [[.35, .94, 41, .95, .3], [-.62, .78, 27, .62, 1.9], [.80, .60, 17, .40, 4.2], [-.20, .98, 11.5, .19, 2.6], [.97, .24, 7.3, .115, 5.1], [-.86, .51, 4.7, .062, .9], [.55, -.83, 3.1, .034, 3.3]].map(([x, y, L, A, p]) => { const k = 2 * Math.PI / L; return [x * k, y * k, A, p, Math.sqrt(9.81 * k) * .8]; });
export const chopAt = (g, w, t) => { let y = 0; for (const [kx, ky, A, p, o] of TR) { const s = Math.sin(g * kx + w * ky + p + t * o); y += A * s; } return y; };
export const CHOP = `vec3 chopN(vec2 w){ vec3 o = vec3(0.); float p; ${TR.map(([x, y, A, p, o]) => `p = w.x * ${x.toFixed(5)} + w.y * ${y.toFixed(5)} + ${p.toFixed(2)} + t * ${o.toFixed(3)}; o += ${A.toFixed(3)} * vec3(sin(p), cos(p) * vec2(${x.toFixed(5)}, ${y.toFixed(5)}));`).join(' ')} return o; }`;
/* the hook surfride.js calls: puts the chop under her board as well as in the picture */
/* THE LIP (Paul, 30 Dec: it has to be hollow in places, a cavern, erratic). Most of this wave crumbles. Now and then a harder bit of the bottom passes under the peak and the top is thrown: the face is drawn back into a hollow and the crest goes out fourteen metres and starts to fall. Where, is fixed to the ground, so it comes to her as she rides. Same sums in the shader (THROW).
   throwA: how hard, 0 to 1. thrown: what that does to a point dn metres below the crest (behind it, less than nothing). */
export const throwA = (q, g) => hard(q, g) * WAVE.lip; /* hard: how hard it would throw there, whether or not the lip is being shown: what the ride goes by */ export const hard = (q, g = q + WAVE.gO) => { const n = .62 * Math.sin(g * .058 + .7) + .52 * Math.sin(g * .0233 + 2.1) + .16 * Math.sin(g * .171 + 1.); return ss(84, 30, q) * ss(-30, -12, q) * (.10 + .90 * ss(-.12, .70, n)) * ss(.72, 1, WAVE.grow); };
export const thrown = dn => { const l = dn >= 0 ? ss(13, 0, dn) : ss(9, 0, -dn), b = Math.exp(-(((dn - 14) / 8.5) ** 2)); return [16 * l ** 2.4 - 7 * b, 2.4 * l - 8.6 * l ** 5]; };
export const THROW = `float throwA(float q, float g){ float n = .62 * sin(g * .058 + .7) + .52 * sin(g * .0233 + 2.1) + .16 * sin(g * .171 + 1.); return smoothstep(84., 30., q) * smoothstep(-30., -12., q) * (.10 + .90 * smoothstep(-.12, .70, n)) * smoothstep(.72, 1., uG) * uL; } vec2 thrown(float dn){ float l = dn >= 0. ? smoothstep(13., 0., dn) : smoothstep(9., 0., -dn), b = (dn - 14.) / 8.5; return vec2(16. * pow(l, 2.4) - 7. * exp(-b * b), 2.4 * l - 8.6 * l * l * l * l * l); }`;
WAVE.at = (o, q, s, t, tp) => { o.y *= WAVE.grow; if (tp !== undefined) { const A = throwA(q); if (A > .001) { const [x, y] = thrown(tp - s); o.x += A * x; o.y += A * y; } } o.y += chopAt(q + WAVE.gO, o.x + WAVE.xO, t) * calm(q, o.y); };
export const calm = (q, y) => .35 + .65 * ss(0, 6, y);
/* an A-frame (Paul's photographs, 29 Dec): one high peak, falling away both ways */
export const tall = q => { const d = q + 6; return WAVE.H * (d > 0 ? .13 + .87 * Math.exp(-((d / 112) ** 1.45)) : .20 + .80 * Math.exp(-((-d / 125) ** 1.6))); };
const ends = q => ss(330, 240, q) * ss(-260, -190, q);
const steepAt = q => ss(120, 8, q) * mix(1, .55, ss(-25, -90, q)), lipAt = q => 3.6 * ss(16, -3, q) * ss(-46, -14, q);
export const PW = 1.8;
const foot = q => tall(q) * mix(2.35, 1.42, steepAt(q));
/* height anywhere, for light and shadow: the shape without its lip */
export const high = (x, q) => { if (q <= WAVE.q0 || q >= WAVE.q1) return 0; const h = tall(q) * ends(q) * WAVE.grow; if (x >= 0) { const u = x / foot(q); return u >= 1 ? 0 : h * (1 - u) ** PW; } return h * Math.exp(-((-x / 44) ** 1.25)); };
export const section = q => { const h = tall(q), F = foot(q), lp = lipAt(q), e = ends(q), pts = [], X0 = 150, XB = -170, put = (x, y, k, t) => pts.push([x, y * e, k, t]);
  const face = u => { /* u: 0 the crest, 1 the foot */ const l = ss(.17, 0, u); return [F * u + lp * l * l, h * (1 - u) ** PW - 1.4 * Math.exp(-(((u - 1) / .22) ** 2)) - lp * .22 * l * l * l]; };
  for (let i = 0; i < SEG.front; i++) { const t = i / SEG.front, k = 1 - (1 - t) ** 1.7, x = mix(X0, F, k); put(x, -1.4 * Math.exp(-(((x / F - 1) / .22) ** 2)), 0, t); }
  for (let i = 0; i < SEG.face; i++) { const t = i / SEG.face; put(...face(1 - t ** .88), 1, t); }
  const C = face(0), th = .25 + lp * .30; for (let i = 0; i < SEG.under; i++) { const t = i / SEG.under; put(C[0] + .15 * lp * t, C[1] + th * t * .5, 2, t); }
  for (let i = 0; i < SEG.top; i++) { const t = i / SEG.top; put(mix(C[0] + .15 * lp, -3.5, t), mix(C[1] + th * .5, h * Math.exp(-((3.5 / 44) ** 1.25)), t ** .8) + th * .6 * Math.sin(Math.PI * t), 3, t); }
  for (let i = 0; i < SEG.back; i++) { const t = i / (SEG.back - 1), x = mix(-3.5, XB, t ** 1.5); put(x, h * Math.exp(-((-x / 44) ** 1.25)) * (1 - ss(.8, 1, t)), 4, t); }
  return { pts, h, F, steep: steepAt(q), crest: C, foot: [F, 0], age: -q / WAVE.P, shut: 0, born: 0, a1: 0, land: 1, over: 0 }; };
export const lines = () => { const o = []; let q = WAVE.q0; while (q < WAVE.q1) { o.push(q); const d = Math.max(0, Math.abs(q - 10) - 140); q += Math.min(5, .95 + d * .03); } o.push(WAVE.q1); return o; };
export const build = () => { const Q = lines(), NU = Q.length, NV = SEG.front + SEG.face + SEG.under + SEG.top + SEG.back, S = Q.map(section), n = NU * NV, pos = new Float32Array(n * 3), aux = new Float32Array(n * 4), arc = new Float32Array(n), kind = new Float32Array(n * 2);
  for (let i = 0; i < NU; i++) { let s = 0; const p = S[i].pts; for (let j = 0; j < NV; j++) { const k = i * NV + j; pos.set([p[j][0], p[j][1], -Q[i]], k * 3); if (j) s += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); arc[k] = s; kind[k * 2] = p[j][2]; kind[k * 2 + 1] = p[j][3]; } const s0 = arc[i * NV + SEG.front]; for (let j = 0; j < NV; j++) arc[i * NV + j] -= s0; }
  return { Q, NU, NV, S, pos, aux, arc, kind }; };
export const light = () => new Float32Array(0);
