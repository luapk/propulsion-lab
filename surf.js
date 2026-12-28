/* THE SURF (Paul, 28 Dec): a heavy left at Pipeline, behind the Hawaii poster. Stage one is the wave with nobody on it.
   surfwave.js is its shape. Here: the water's look, the spray, the sky and the beach, and a camera to walk round it with.
   We sit still beside the breaking point and the sea runs through: water comes in from the beach side, is drawn up the face and thrown over. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createUnder } from './surfunder.js?v=2';
import { createShore } from './surfshore.js?v=1';
import { WAVE, SEG, build, light, section } from './surfwave.js?v=2';

const SUN = new THREE.Vector3(-.50, .47, -.73).normalize(); /* behind the wave and down the line: it comes through the lip */
const COMMON = `
uniform float t; uniform sampler2D tN, tF; uniform vec3 sun; uniform vec3 eye; uniform vec3 rid; /* where the rider is: the skin of the water lies smooth under her board, and she shades it */
const float C = ${WAVE.C.toFixed(2)}, P = ${WAVE.P.toFixed(2)};
const vec3 SUNC = vec3(1.0, .86, .66) * 5.2;
float sat(float x){ return clamp(x, 0., 1.); }
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/* wind chop: a few crossing trains, in the water's own coordinates, so the wave and the open sea join */
vec3 chop(vec2 w){ vec3 o = vec3(0.); float k; vec2 d; float a, p;
  #define TR(DX,DY,K,A,S) d = vec2(DX,DY); k = K; a = A; p = dot(w, d) * k + t * S; o += vec3(sin(p) * a, cos(p) * a * k * d);
  TR(.94,.34,.34,.075,1.5) TR(.80,-.60,.62,.042,2.1) TR(.31,.95,.95,.028,2.7) TR(-.7,.71,1.55,.016,3.4) TR(.99,-.12,2.3,.011,4.1) return o; }
vec3 skyCol(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(vec3(.40,.58,.74), vec3(.075,.235,.56), pow(sat(y * 1.5), .6)); c = mix(c, vec3(.022,.095,.33), sat(y * 1.2 - .25));
  float s = max(dot(d, sun), 0.); c += vec3(1., .66, .36) * (pow(s, 7.) * .20 + pow(s, 60.) * .75); c = mix(c, vec3(.74,.66,.56), exp(-y * 11.) * .38); return c; }
float clouds(vec3 d){ if (d.y < .015) return 0.; vec2 u = d.xz / (d.y + .10); u = u * .055 + vec2(t * .0012, 0.); float n = texture2D(tF, u * .32).g * .0 + texture2D(tN, u * .21).b * .62 + texture2D(tN, u * .57 + .3).b * .27 + texture2D(tN, u * 1.9).b * .13; return smoothstep(.50, .74, n) * smoothstep(.015, .10, d.y) * (1. - smoothstep(.5, .95, d.y)); }
vec3 sky(vec3 d){ vec3 c = skyCol(d); float k = clouds(d); float s = max(dot(d, sun), 0.); vec3 cl = mix(vec3(.44,.51,.62), vec3(1.05,.90,.72), .35 + .65 * pow(s, 3.)); return mix(c, cl, k * .85); }
/* everything far off sinks into salt haze */
vec3 haze(vec3 c, float dist, vec3 dir){ float k = 1. - exp(-dist * .0013); return mix(c, skyCol(normalize(vec3(dir.x, .03, dir.z))), k); }
`;
const WATER = `
varying vec3 vP, vN, vT; varying vec4 vA; varying vec4 vB; varying vec2 vW; varying float vTh;
float ggx(float nh, float a){ float d = nh * nh * (a * a - 1.) + 1.; return a * a / (3.1416 * d * d); }
vec3 reef(vec2 w){ float n = texture2D(tN, w * .017).b * .6 + texture2D(tN, w * .061 + .4).b * .4; vec3 sand = vec3(.36,.33,.22), rock = vec3(.035,.045,.03); float k = smoothstep(.42, .58, n); vec3 c = mix(rock, sand, k) * (.75 + .5 * texture2D(tN, w * .23).b);
  float ca = texture2D(tF, w * .085 + t * .013).r * texture2D(tF, w * .071 - t * .017 + .37).r; return c * (1. + 2.2 * smoothstep(.18, .75, ca)); }
float fb3(vec2 u){ return texture2D(tN, u).b * .55 + texture2D(tN, u * 2.3 + .3).b * .30 + texture2D(tN, u * 5.1 + .7).b * .15; }
float heap(vec2 u){ return (fb3(u * vec2(.045, .055)) - .42) * 2.6 + (fb3(u * .13 + t * .03) - .45) * .9; }
void main(){
  float shut = vB.x, foamK = vB.y, lipE = vB.z, edge = vB.w, thick = vTh, shade = vA.x, ao = vA.y, arc = vA.z, kind = vA.w;
  vec3 V = normalize(eye - vP); float dist = length(eye - vP); vec3 N0 = normalize(vN); if (dot(N0, V) < 0. && kind > 1.5 && kind < 3.5) N0 = -N0;
  vec3 T = normalize(vT - N0 * dot(vT, N0)), Q = cross(N0, T); /* T up the face with the flow, Q along the wave */
  vec2 w = vW; /* the water's own coordinates: x along the wave, y with the flow */
  float face = sat(kind) * (1. - step(3.5, kind)) , lod = exp(-dist * .012);
  /* ripples. On the face they are pulled out into long lines by the water being drawn up it */
  /* two scales, mixed as pictures: scaling the coordinates themselves smears them, because they run on for ever */
  vec3 n1 = mix(texture2D(tN, w * .115).rgb, texture2D(tN, w * vec2(.115, .0345)).rgb, face), n2 = mix(texture2D(tN, w * .37 + vec2(.3, t * .03)).rgb, texture2D(tN, w * vec2(.37, .111) + vec2(.3, t * .03)).rgb, face), n3 = texture2D(tN, w * vec2(1.25, .8) * .034 + .1).rgb;
  vec2 dn = (n1.rg - .5) * 1.5 * mix(.42, .30, face) + (n2.rg - .5) * 1.0 * .30 * lod + (n3.rg - .5) * .34; dn *= mix(1., .35, shut) * mix(1., .75, sat(foamK));
  dn.y *= mix(1., .55, face);
  vec3 N = normalize(N0 + Q * dn.x + T * dn.y); float nv = max(dot(N, V), .03);
  /* ---- foam ---- */
  float l1 = mix(texture2D(tF, w * .092 + dn * .03).r, texture2D(tF, w * vec2(.092, .0386) + dn * .03).r, face), l2 = mix(texture2D(tF, w * .31 + .2).r, texture2D(tF, w * vec2(.31, .155) + .2).r, face), g1 = texture2D(tF, w * .21 + vec2(0., -t * .10 * shut)).g, g2 = texture2D(tF, w * .57 + vec2(t * .07, t * .05) * shut).g, big = texture2D(tN, w * .021 + .5).b;
  float cover = sat(foamK + (big - .5) * .55 * (1. - shut) * step(.02, foamK));
  float lace = smoothstep(1.0 - cover, 1.18 - cover, l1 * .74 + l2 * .26 + .04), solid = smoothstep(.62, 1.0, foamK) ; float bub = texture2D(tF, w * .9).b;
  float foam = sat(lace * (.35 + .65 * smoothstep(.1, .75, cover)) + solid); foam = mix(foam, 1., smoothstep(.55, .95, shut));
  /* ---- the sheet tears towards the tip ---- */
  if (lipE > 0.) { float r = texture2D(tF, vec2(w.x * .16, w.y * .035)).r * .6 + texture2D(tF, vec2(w.x * .42, w.y * .07) + .3).r * .4; float tear = smoothstep(.70, 1.02, lipE); if (r < tear * .92) discard; foam = max(foam, smoothstep(.30, .95, lipE + (r - .5) * .7) * .85); }
  /* ---- light ---- */
  vec3 through = exp(-shade * vec3(.95, .20, .24)) ; float direct = exp(-shade * 1.5); { vec3 rv = rid + vec3(0., .35, 0.) - vP; float al = dot(rv, sun); vec3 sd = rv - sun * al; direct *= 1. - .75 * smoothstep(.75, .15, length(sd)) * step(0., al) * smoothstep(9., 1., al); ao *= 1. - .55 * smoothstep(1.1, .1, length(rid - vP)); } vec3 sunAt = SUNC * mix(vec3(direct), through, .55) * smoothstep(-.2, .15, dot(N0, sun) + .2);
  vec3 skyAmb = vec3(.20,.33,.50) * (.35 + .65 * sat(N0.y * .5 + .5)) * mix(.16, 1., ao);
  /* ---- water: what comes back out of it ---- */
  float ph = pow(sat(dot(-V, sun) * .5 + .5), 3.); /* looking towards the sun through the wave, it lights up */
  vec3 trans = exp(-thick * vec3(1.25, .245, .33)) * SUNC * (.05 + .62 * ph) * smoothstep(-.6, .3, -dot(N0, sun) + .45) * smoothstep(.93, .35, N0.y); /* only a wall of water lights up: looked down into, it is dark */
  vec3 deep = vec3(.004,.050,.072), turq = vec3(.018,.27,.27); float streak = .82 + .36 * n3.b + .16 * (n1.b - .5);
  vec3 body = deep * 1.5 + turq * (skyAmb * .55 + sunAt * .055 * sat(dot(N0, sun) + .35)) * streak + trans * vec3(.42, .98, .80) * .33 * streak;
  /* shallow over the reef in front, seen where we look down into it */
  float flat0 = 1. - smoothstep(0., 1., kind); { vec3 rd = refract(-V, N, 1. / 1.33); float dep = 2.3, l = dep / max(-rd.y, .12); vec2 rw = vec2(w.x + -rd.z * l, w.y - rd.x * l); vec3 rf = reef(rw) * exp(-(l + dep) * vec3(.42, .075, .10)) * (vec3(.30,.38,.46) * ao + SUNC * .17 * direct); float sh = flat0 * smoothstep(60., 14., vP.x) * smoothstep(-.3, -8., arc); body = mix(body, rf + turq * .16 * (skyAmb + sunAt * .1), sh * .80 * sat(-rd.y * 1.35)); }
  /* ---- mirror ---- */
  vec3 R = reflect(-V, N); float up = smoothstep(-.12, .10, R.y); vec3 refl = mix(vec3(.012,.085,.10) + trans * .12, sky(vec3(R.x, abs(R.y), R.z)), up); refl *= mix(.10, 1., smoothstep(.1, .95, ao)); refl += vec3(.02,.17,.15) * (1. - ao) * through.g; /* inside the tube the water mirrors its own green ceiling */
  float F = .02 + .98 * pow(1. - nv, 5.); F *= mix(1., .62, sat(dist * .01)); vec3 col = mix(body, refl, F);
  vec3 Hh = normalize(V + sun); float rough = mix(.085, .16, sat(dist * .012)); col += SUNC * direct * ggx(max(dot(N, Hh), 0.), rough) * F * .30 * smoothstep(0., .1, dot(N0, sun));
  { vec2 sp = floor(w * 9.); float gl = step(.9965, h1(sp + floor(t * 7.))) * pow(max(dot(N, Hh), 0.), 60.) * lod; col += SUNC * gl * 3. * direct; } /* single facets catching it */
  /* ---- foam in that light ---- */
  if (foam > .003) { float hgt = g1 * .6 + g2 * .4; vec3 Nf = N0; if (shut > .01 || solid > 0.) { float e = .02; vec2 fw = w * .21 + vec2(0., -t * .10 * shut); float gx = texture2D(tF, fw + vec2(e * .3, 0.)).g - g1, gy = texture2D(tF, fw + vec2(0., e * .3)).g - g1; vec2 hu = vec2(-vP.z + P * t * .55, arc - t * 3.2); float e2 = .5, h0 = heap(hu), hx = heap(hu + vec2(e2, 0.)) - h0, hy = heap(hu + vec2(0., e2)) - h0; hgt = mix(hgt, sat(hgt * .45 + h0 * .32 + .12), shut); Nf = normalize(N0 - (Q * gx + T * gy) * 1.9 * max(shut, solid * .6) - (Q * hx + T * hy) / e2 * 1.5 * shut); }
    float wrap = sat(dot(Nf, sun) * .72 + .28); wrap *= wrap; vec3 fc = vec3(.90,.94,.96) * (sunAt * .185 * wrap + skyAmb * .80 * (.55 + .45 * Nf.y) + vec3(.004,.03,.035)); fc *= mix(1., .22 + 1.05 * hgt, max(shut, solid)); fc += trans * .10 * (1. - shut); fc = mix(fc, fc * vec3(.80,.96,1.), 1. - wrap); fc *= .9 + .2 * bub;
    col = mix(col, fc, foam * mix(.88, 1., shut)); }
  col = haze(col, dist, -V); if (!(col.r + col.g + col.b < 1e4)) col = vec3(.02,.15,.2); gl_FragColor = vec4(min(col, vec3(24.)), 1.);
}`;

export const createSurf = async ({ renderer: R, asset = u => u, quality = 1 }) => {
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .08, 6000), TL = new THREE.TextureLoader(), tex = async u => { const t = await TL.loadAsync(asset('tex/' + u)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
  const [tN, tF] = await Promise.all([tex('surf_n.webp'), tex('surf_foam.webp')]);
  const U = { t: { value: 0 }, tN: { value: tN }, tF: { value: tF }, sun: { value: SUN }, eye: { value: cam.position }, rid: { value: new THREE.Vector3(0, -999, 0) } };
  /* ---------- the wave ---------- */
  const B = build(), { NU, NV, pos } = B, n = NU * NV, geo = new THREE.BufferGeometry(), idx = new Uint32Array((NU - 1) * (NV - 1) * 6); { let k = 0; for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV - 1; j++) { const a = i * NV + j, b = a + NV; idx.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6; } }
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.computeVertexNormals(); { const N = geo.attributes.normal; let s = 0; for (let i = 0; i < 40; i++) s += N.getY(((NU / 2) | 0) * NV + 2); if (s < 0) { for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } } }
  B.nrm = geo.attributes.normal.array; const t0 = performance.now(), LI = light(B, [SUN.x, SUN.y, -SUN.z]); B.ms = performance.now() - t0;
  const tan = new Float32Array(n * 3), A = new Float32Array(n * 4), D = new Float32Array(n * 4), TH = new Float32Array(n), ss = THREE.MathUtils.smoothstep;
  for (let i = 0; i < NU; i++) { const s = B.S[i], q = B.Q[i]; for (let j = 0; j < NV; j++) { const k = i * NV + j, a = i * NV + Math.max(0, j - 1), b = i * NV + Math.min(NV - 1, j + 1), kd = B.kind[k * 2], u = B.kind[k * 2 + 1], x = pos[k * 3], y = pos[k * 3 + 1];
    for (let c = 0; c < 3; c++) tan[k * 3 + c] = pos[b * 3 + c] - pos[a * 3 + c]; const l = Math.hypot(tan[k * 3], tan[k * 3 + 1]) || 1; tan[k * 3] /= l; tan[k * 3 + 1] /= l; tan[k * 3 + 2] = 0;
    TH[k] = LI[k * 3]; const fr = kd === 0 ? ss(x, 8, 20) : kd === 4 ? ss(-x, 6, 14) : 0; A.set([LI[k * 3 + 1], LI[k * 3 + 2], B.arc[k] * (1 - fr) + (3.5 - x) * fr, kd === 0 ? 0 : kd === 4 ? 4 : Math.min(kd, 3) === 1 ? ss(u, 0, .16) : kd], k * 4);
    /* foam: old lace on the flats and drawn up the face; white where the lip has landed; streaks down the back */
    const wake = ss(-q, 7.5, 12) * ss(x, 2.5, 5) * (1 - ss(x, 9 + ss(-q, 10, 40) * 14, 13 + ss(-q, 10, 40) * 16)); let f = kd === 0 ? .20 + .80 * wake : kd === 1 ? .15 + .10 * ss(q, 20, -2) + .16 * (1 - u) * ss(-q, -6, 8) + .5 * ss(-q, 13, 19) : kd === 4 ? .10 + .55 * ss(-q, -1, 14) * (1 - .55 * u) : .10; f *= ss(140 - Math.abs(q), 0, 40); f = Math.max(f, s.shut * 1.1);
    const age = Math.max(0, s.age), along = kd === 2 ? u : kd === 3 ? 1 - u : 0, lip = s.born > .02 && (kd === 2 || kd === 3) ? s.born * (.16 + .84 * along * Math.min(1, .35 + age / s.land)) * (1 - s.shut) : 0; if (kd === 3) f = Math.max(f, s.born * (.34 + .52 * along)); /* outside, the lip is a white curtain; inside it stays green */ if (kd === 4) f = Math.max(f, .5 * s.born * (1 - ss(u, 0, .2)));
    D.set([s.shut, f, lip * (.55 + .45 * Math.min(1, along * 1.4)), 0], k * 4); } }
  geo.setAttribute('tan', new THREE.BufferAttribute(tan, 3)); geo.setAttribute('aA', new THREE.BufferAttribute(A, 4)); geo.setAttribute('aB', new THREE.BufferAttribute(D, 4)); geo.setAttribute('aT', new THREE.BufferAttribute(TH, 1));
  const VOUT = 'varying vec3 vP, vN, vT; varying vec4 vA; varying vec4 vB; varying vec2 vW; varying float vTh;\n';
  const wave = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: COMMON + VOUT + `attribute vec3 tan; attribute vec4 aA, aB; attribute float aT;
    float fbm(vec2 u){ return texture2D(tN, u).b * .55 + texture2D(tN, u * 2.3 + .3).b * .30 + texture2D(tN, u * 5.1 + .7).b * .15; }
    void main(){ vec3 p = position, n = normal; float q = -p.z, shut = aB.x; vec2 ww = vec2(q + P * t, p.x + C * t); vec3 c = chop(vec2(ww.y, ww.x)); float calm = smoothstep(.9, 3., distance(p, rid)); c.x *= calm; float flatK = 1. - smoothstep(.15, 1.6, p.y) * .75; p.y += c.x * flatK * (1. - shut * .5) * (1. - step(1.5, aA.w) * step(aA.w, 3.5)); n = normalize(n + vec3(-c.y, 0., c.z) * flatK * .8);
      vW = vec2(q + P * t, aA.z + C * t);
      if (shut > .001) { /* the heap boils: big slow lobes, smaller ones on top, all rolling forwards */ float ar = aA.z; vec2 u = vec2(q + P * t * .55, ar - t * 3.2) ; float h = fbm(u * vec2(.045, .055)) - .42, h2 = fbm(u * .13 + t * .03) - .45, m = smoothstep(.0, .8, p.y) ; p += n * (h * 2.6 + h2 * .9) * shut * m; }
      else { float lp = aB.z; if (lp > 0.) { /* the sheet flutters */ p += n * (texture2D(tN, vW * vec2(.09, .03)).b - .5) * .10 * lp; } p += n * (texture2D(tN, vW * vec2(.040, .013)).b - .5) * .34 * calm * step(.5, aA.w) * step(aA.w, 1.5) * smoothstep(.3, 1.5, p.y); }
      vP = p; vN = n; vT = tan; vA = aA; vB = aB; vTh = aT; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: COMMON + WATER })); wave.frustumCulled = false; S.add(wave);
  /* ---------- the open sea round it ---------- */
  const X0 = 32, X1 = B.S.map(s => s.pts.at(-1)[0]); { const g = new THREE.PlaneGeometry(1, 1, 220, 220).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * (Math.abs(v) * 2) ** 3.2 * 2600; p.setXYZ(i, f(p.getX(i)) + 0, 0, f(p.getZ(i)) - 20); }
    const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: COMMON + VOUT + `void main(){ vec3 p = position; float q = -p.z; vec3 c = chop(vec2(p.x + C * t, q + P * t)); float d = length(p.xz - eye.xz), k = exp(-d * .006); p.y += c.x * k - .03; /* the next waves of the set, marching in behind */ float bx = p.x + 95.; float sw = exp(-pow(bx / 13., 2.)) * 2.6 + exp(-pow((bx + 105.) / 15., 2.)) * 2.2; sw *= smoothstep(-260., -60., q) * smoothstep(330., 90., q); p.y += sw; vec3 n = normalize(vec3(-c.y * k + 2. * bx / 169. * exp(-pow(bx / 13., 2.)) * 2.6 * smoothstep(-260., -60., q) * smoothstep(330., 90., q), 1., c.z * k));
      vP = p; vN = n; vT = vec3(-1., 0., 0.); vW = vec2(q + P * t, 3.5 - p.x + C * t); vA = vec4(0., 1., -20., p.x < -5. ? 4. : 0.); vB = vec4(0., .10 * smoothstep(400., 60., d), 0., 1.); vTh = 6. - sw; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: COMMON + WATER.replace('void main(){', `void main(){ if (vP.z > ${(-WAVE.q1 + .5).toFixed(1)} && vP.z < ${(-WAVE.q0 - .5).toFixed(1)} && vP.x < 31.6 && vP.x > -14.6) discard;`) })); sea.frustumCulled = false; S.add(sea); }
  /* ---------- sky, and the North Shore behind us ---------- */
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }', fragmentShader: COMMON + `varying vec3 d;
    float rn(float x){ return texture2D(tN, vec2(x, .37)).b; }
    void main(){ vec3 v = normalize(d), c = sky(v); float s = dot(v, sun); c += SUNC * 9. * smoothstep(.99985, .99995, s) + vec3(1., .8, .55) * pow(max(s, 0.), 420.) * 2.4;
      gl_FragColor = vec4(c, 1.); }` })); dome.frustumCulled = false; dome.renderOrder = -10; S.add(dome);
  createShore({ S, U, COMMON, sun: SUN });
  /* ---------- spray. Every drop is a function of the clock, so there is nothing to simulate and nothing to stutter ---------- */
  const spray = (() => { const K = []; let sd = 77; const r = (a = 0, b = 1) => { sd = sd * 16807 % 2147483647; return a + sd / 2147483647 * (b - a); }, add = (p, v, life, s0, s1, al, kind, g) => K.push([p, v, life, s0, s1, al, kind, g]);
    const tip = q => { const s = section(q), a = s.a1; return [s.crest[0] + WAVE.U * a, s.crest[1] + 1.05 * a - WAVE.G * a * a / 2 + .1, s]; };
    /* the trades blow straight up the face and lift a veil off the crest */ for (let i = 0; i < 1100; i++) { const q = r(-15, 5), s = section(q), f = i < 700; add([s.crest[0] + r(-.6, Math.max(.2, s.a1 * 3)), s.crest[1] + .25, -q], [r(-10, -5.5), r(1.2, 4.2), WAVE.P * r(.5, .85)], r(.7, 1.9), f ? r(.10, .4) : r(.03, .06), f ? r(1.4, 3.6) : .03, f ? r(.05, .15) : .8, f ? 0 : 1, f ? .6 : 4); }
    /* the edge of the lip comes apart as it falls */ for (let i = 0; i < 4200; i++) { const q = r(-9.6, -.4), [x, y, s] = tip(q); add([x + r(-.2, .2), y + r(-.1, .2), -q], [WAVE.U * .4 + r(-1.5, 2), r(-.5, 3) - s.a1 * 3, WAVE.P * r(.5, 1)], r(.25, .7), r(.007, .026), r(.005, .016), .85, 1, 9.8); }
    /* where it lands: straight back up, white, twice the height of a man */ for (let i = 0; i < 5200; i++) { const e = r() ** 1.7, q = -8.4 - e * 17, s = section(Math.max(q, -15.5)), x = s.crest[0] + WAVE.U * s.land, big = i < 1300; add([x + r(-.7, .9), .05, -q], [r(-1.5, 5.5), r(2.5, 9.5) * (1 - e * .45), WAVE.P * r(.35, .8)], big ? r(.8, 1.9) : r(.6, 1.7), big ? r(.2, .6) : r(.012, .045), big ? r(.9, 2.3) : r(.01, .03), big ? r(.10, .30) : .9, big ? 0 : 1, big ? 7 : 9.8); }
    /* the white water behind throws its own */ for (let i = 0; i < 2200; i++) { const q = r(-86, -17), big = i < 1000, k = THREE.MathUtils.smoothstep(q, -95, -34); add([r(-4, 8), r(.8, 2.4) * (.3 + .7 * k), -q], [r(-1, 4), r(1, 5.5) * (.4 + .6 * k), WAVE.P * r(.3, .7)], r(.6, 1.5), big ? r(.3, .7) : r(.015, .045), big ? r(1, 2.6) : .02, big ? r(.05, .16) * k : .85 * k, big ? 0 : 1, 8); }
    /* the tube breathes out */ for (let i = 0; i < 320; i++) add([r(.4, 3.2), r(1, 3.4), r(14, 17)], [r(-.6, .6), r(-.3, .6), -r(3, 8)], r(.7, 1.6), r(.2, .5), r(1, 2.2), r(.03, .08), 0, .3);
    const g = new THREE.InstancedBufferGeometry(), m = K.length, a = new Float32Array(m * 4), b = new Float32Array(m * 4), c = new Float32Array(m * 4), e = new Float32Array(m * 2); K.forEach(([p, v, life, s0, s1, al, kind, gr], i) => { a.set([...p, life], i * 4); b.set([...v, gr], i * 4); c.set([s0, s1, al, kind], i * 4); e.set([r(), r()], i * 2); });
    g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 4)); g.setAttribute('e', new THREE.InstancedBufferAttribute(e, 2)); g.instanceCount = m;
    const M = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: COMMON + `attribute vec4 a, b, c; attribute vec2 e; varying vec2 u; varying float al, k, hz; varying vec3 lc; varying vec2 sd;
      void main(){ float life = a.w, n = t / life + e.x, ag = fract(n) * life, x = ag / life, c0 = floor(n), r0 = h1(vec2(c0, e.y)), r1 = h1(vec2(e.y, c0 + 3.)), r2 = h1(vec2(c0 * .7, e.x)); vec3 v = b.xyz * (.75 + .5 * r0) + (vec3(r1, r2, r0) - .5) * 1.4, p = a.xyz + (vec3(r2, r0, r1) - .5) * vec3(.5, .2, 1.) + v * ag; p.y -= .5 * b.w * ag * ag; float under = smoothstep(-.35, .1, p.y);
        float s = mix(c.x, c.y, c.w > .5 ? x : pow(x, .6)) * (.7 + .6 * r1); k = c.w; al = c.z * under * smoothstep(0., .08, x) * (c.w > .5 ? 1. - x * x : pow(1. - x, 1.4)); vec4 q = viewMatrix * vec4(p, 1.); vec2 o = position.xy; if (k > .5) { /* drops stretch along their own fall */ vec3 vv = (viewMatrix * vec4(v - vec3(0., b.w * ag, 0.), 0.)).xyz; vec2 dv = vv.xy; float l = length(dv); dv = l > .01 ? dv / l : vec2(0., 1.); o = dv * o.y * (1. + min(l * .10, 1.6)) + vec2(dv.y, -dv.x) * o.x; } else { float an = e.y * 6.28 + x * (e.x - .5) * 2.; o = mat2(cos(an), sin(an), -sin(an), cos(an)) * o; }
        if (k > .5) s *= smoothstep(.1, 4., -q.z); q.xy += o * s; if (q.z > -.6) al *= smoothstep(-.12, -.6, q.z); u = position.xy; sd = e; vec3 V = normalize(eye - p); float ph = pow(max(dot(-V, sun), 0.), 5.); lc = vec3(.24,.33,.44) + SUNC * (.055 + .16 * ph); hz = length(eye - p); gl_Position = projectionMatrix * q; }`,
      fragmentShader: COMMON + `varying vec2 u; varying float al, k, hz; varying vec3 lc; varying vec2 sd; void main(){ float d = dot(u, u); if (d > 1.) discard; float a; vec3 c = lc; if (k > .5) { a = al * smoothstep(1., .35, d); c *= 1.05; } else { float n = texture2D(tF, u * .11 + sd).g * .55 + texture2D(tF, u * .27 + sd.yx).g * .45; a = al * smoothstep(1., .0, d) * smoothstep(.18, .85, n + (1. - d) * .28) * 1.6; c *= .45 + .95 * n; } a = min(a, 1.); if (a < .003) discard; gl_FragColor = vec4(c * a, a); }` })); M.frustumCulled = false; M.renderOrder = 5; S.add(M); return M; })();
  const under = createUnder({ S, U, COMMON, wave, geo, dome });
  /* ---------- picture ---------- */
  const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .22, .7, 1.1); comp.addPass(new RenderPass(S, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); /* a print: deeper shadows, cleaner whites, warm at the top and teal at the bottom */ const print = new ShaderPass({ uniforms: { tDiffuse: { value: null }, wet: { value: 0 }, t: U.t }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float wet, t; varying vec2 u; void main(){ vec2 k = u; if (wet > 0.) k += wet * .0022 * vec2(sin(u.y * 34. + t * 2.6) + .6 * sin(u.y * 71. - t * 3.7), cos(u.x * 29. + t * 2.1)); vec3 c = texture2D(tDiffuse, k).rgb; if (wet > 0.) { vec2 o = (u - .5) * .0045 * wet; c.r = texture2D(tDiffuse, k + o).r; c.b = texture2D(tDiffuse, k - o).b; } c = clamp((c - .035) * 1.13, 0., 1.); float l = dot(c, vec3(.3,.59,.11)); c = mix(c, c * c * (3. - 2. * c), .42); c = mix(vec3(l), c, 1.10); c *= mix(vec3(.96,1.,1.03), vec3(1.03,1.,.965), l); vec2 v = u - .5; c *= 1. - dot(v, v) * .30; gl_FragColor = vec4(c, 1.); }' }); comp.addPass(print);
  /* ---------- a camera to walk round it with ---------- */
  const VIEWS = [['FROM THE CHANNEL', [15, 2.1, -20], [1.5, 2.2, 2]], ['INSIDE THE TUBE', [1.7, 1.45, 8.4], [2.4, 1.75, -10]], ['ON THE SHOULDER', [5.5, 3.6, -13], [1.6, 2.2, 4]], ['BEHIND HER', [2.6, 2.4, 5.2], [1.9, 1.5, -9]], ['FROM THE BEACH', [62, 5, -8], [0, 2, 0]], ['OVERHEAD', [20, 24, -16], [0, 0, 2]]];
  const O = { on: false, view: 0, tgt: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10, drag: null, slow: 1 }, look = i => { O.view = (i + VIEWS.length) % VIEWS.length; const [, p, t] = VIEWS[O.view], a = new THREE.Vector3(...p), b = new THREE.Vector3(...t); O.tgt.copy(b); const d = a.sub(b); O.dist = d.length(); O.yaw = Math.atan2(d.x, d.z); O.pitch = Math.asin(d.y / O.dist); cam.fov = O.view === 1 ? 74 : O.view === 3 ? 62 : 50; cam.updateProjectionMatrix(); };
  const place = () => { const c = Math.cos(O.pitch); cam.position.set(O.tgt.x + Math.sin(O.yaw) * c * O.dist, Math.max(.35, O.tgt.y + Math.sin(O.pitch) * O.dist), O.tgt.z + Math.cos(O.yaw) * c * O.dist); cam.lookAt(O.tgt); if (O.view === 1 || O.view === 3) { cam.position.y += Math.sin(U.t.value * 1.7) * .03; cam.rotation.z += Math.sin(U.t.value * .9) * .012; } };
  look(0); const size = (w, h, pr) => { comp.setPixelRatio(pr); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const dive = on => { under.set(on); print.uniforms.wet.value = on ? 1 : 0; }; /* build its shaders before it is wanted */ const warm = () => { dive(true); cam.position.set(-2, -1.2, 3); cam.lookAt(2, .5, 4); cam.updateMatrixWorld(); R.setRenderTarget(comp.renderTarget1); R.render(S, cam); R.setRenderTarget(null); dive(false); };
  return { S, under, dive, warm, cam, U, B, O, VIEWS, wave, spray, look, size, bloom, tick: dt => { U.t.value += dt * O.slow; place(); }, render: dt => { const tm = R.toneMapping, ex = R.toneMappingExposure; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .98; comp.render(dt); R.toneMapping = tm; R.toneMappingExposure = ex; } };
};
