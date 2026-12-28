/* WRONG MIDNIGHT: surfaces and light (28 Dec). Everything here is painted into shaders or drawn once; it never adds, removes or hides a real light, because that freezes the game while the shaders rebuild. */
import * as THREE from 'three';
const TL = new THREE.TextureLoader();
export const KEY = { p: { value: new THREE.Vector3(0, 4, 0) }, c: { value: new THREE.Color(0, 0, 0) }, wet: { value: 0 } }; /* one soft lamp for whoever is on screen, worked out in the skin shader: it follows the nearest real source, so she is lit by the bar or the street she stands in */

const LIT = `
uniform vec3 uKeyP, uKeyC; uniform float uWet; float gCool = 0.; float gSkin = 0., gOcc = 1., gFuzz = 0.;
/* light gets into skin and comes out red: the edge of every shadow on it is warm, not black. Cloth keeps a pale nap at its outline. Creases stay dark under direct light too */
void RE_Direct_Look( const in IncidentLight inLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  IncidentLight directLight = inLight; if (gCool > 0.) { float l = dot( directLight.color, vec3(.3, .55, .15) ); directLight.color = mix( directLight.color, vec3( l * 1.12, l * .92, l * .80 ), gCool * gSkin ); directLight.color *= 1.7 / (1.7 + l); } /* and the lamps sit an arm's length from her: held back so she isn't burnt out; pool light is all cyan, and cyan on skin reads as pale: let the blood show through it */
  ReflectedLight a; a.directDiffuse = vec3(0.); a.directSpecular = vec3(0.); a.indirectDiffuse = vec3(0.); a.indirectSpecular = vec3(0.);
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, a );
  float nl = dot( geometryNormal, directLight.direction ); vec3 w = vec3(.46, .17, .10) * gSkin;
  vec3 wrap = max( clamp( (nl + w) / (1. + w), 0., 1. ) - clamp( nl, 0., 1. ), 0. );
  float back = pow( clamp( dot( geometryViewDir, -normalize( directLight.direction + geometryNormal * .35 ) ), 0., 1. ), 4. ) * gSkin * .35;
  a.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor ) * (wrap + back * vec3(1., .32, .2));
  a.directDiffuse += directLight.color * gFuzz * pow( 1. - clamp( dot( geometryNormal, geometryViewDir ), 0., 1. ), 3. ) * clamp( nl * .6 + .4, 0., 1. );
  float o = mix( 1., gOcc, .62 ); reflectedLight.directDiffuse += a.directDiffuse * mix( vec3(o), vec3( pow( o, .7 ), o, o ), gSkin ); reflectedLight.directSpecular += a.directSpecular * o;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Look
`;
const KEYFRAG = `
{ vec3 kp = (viewMatrix * vec4( uKeyP, 1. )).xyz + vViewPosition; float kd = length( kp ); IncidentLight kl; kl.direction = kp / kd; kl.color = uKeyC / (1. + kd * kd * .12); kl.visible = true;
  RE_Direct( kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
`;
/* Rio: her own colour, normal and shine/crease pictures (tools/look/rio_maps.py) and the skin shader */
export function rioLook(m, { set = 'rio', normal = true, cool = 0, wet = KEY.wet } = {}) {
  const get = (f, srgb) => TL.loadAsync('tex/' + f + '?v=1').then(t => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  return Promise.all([get(set + '_c.webp', true), normal ? get(set + '_n.webp') : m.normalMap, get(set + '_o.webp')]).then(([c, n, o]) => {
    const old = m.map; m.map = c; m.normalMap = n; m.normalScale.set(1, 1); m.roughnessMap = o; m.aoMap = o; m.aoMapIntensity = 1; m.roughness = 1; m.metalness = 0; m.metalnessMap = null; m.envMapIntensity = .9;
    const prev = m.onBeforeCompile; m.customProgramCacheKey = () => 'rioLook' + cool;
    m.onBeforeCompile = (s, r) => { prev && prev.call(m, s, r); s.uniforms.uKeyP = KEY.p; s.uniforms.uKeyC = KEY.c; s.uniforms.uWet = wet;
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LIT)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          gSkin = smoothstep(.35, .75, texelRoughness.b); gOcc = texelRoughness.r; gFuzz = smoothstep(.72, .9, texelRoughness.g) * .05; gCool = ${cool.toFixed(2)};
          roughnessFactor = mix( roughnessFactor, roughnessFactor * mix(.62, .5, gSkin), uWet ); diffuseColor.rgb *= 1. - uWet * .16 * (1. - gSkin);`)
        .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + KEYFRAG); };
    m.needsUpdate = true; old && old.dispose(); return m; });
}

/* every other person on the plaza and in the bar: the same soft lamp, warm skin and pale cloth edge, with skin picked out by its colour because they have no maps of their own */
export function folkLook(m) {
  if (m.userData.look || m.transparent || !m.isMeshStandardMaterial || m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || !m.map) return false;
  m.userData.look = true; m.customProgramCacheKey = () => 'folkLook';
  m.onBeforeCompile = s => { s.uniforms.uKeyP = KEY.p; s.uniforms.uKeyC = KEY.c; s.uniforms.uWet = KEY.wet;
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LIT)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 q = diffuseColor.rgb; gSkin = smoothstep(.03, .12, q.r - q.b) * smoothstep(.0, .05, q.r - q.g) * smoothstep(.10, .25, q.g) * (1. - smoothstep(.32, .5, q.r - q.g)); gFuzz = (1. - gSkin) * .035 * smoothstep(.4, .7, roughnessFactor); }`)
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + KEYFRAG); };
  m.needsUpdate = true; return true; }

/* ---------- where things meet the ground: everything within half a metre of the floor is drawn once from underneath, blurred, and laid back down as a soft dark stain ---------- */
const QUAD = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); return g; })();
export function contactShadows(renderer, scene, { x, z, w, d, y, lift = .02, res = 1024, k = .8, skip = () => false }) {
  const W = res, H = Math.round(res * d / w), rt = () => new THREE.WebGLRenderTarget(W, H, { depthBuffer: true, type: THREE.UnsignedByteType }), A = rt(), B = rt();
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, .001, .6); cam.position.set(x, y - .005, z); cam.up.set(0, 0, 1); cam.lookAt(x, y + 1, z); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); cam.layers.set(9);
  const over = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { y0: { value: y } }, vertexShader: '#include <common>\nvarying float vH; uniform float y0;\nvoid main(){\n#include <begin_vertex>\n vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n q = modelMatrix * q; vH = q.y - y0; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying float vH; uniform float y0; void main(){ gl_FragColor = vec4(vec3(exp(-max(vH, 0.) * 5.)), 1.); }' });
  const list = [], b = new THREE.Box3(); scene.updateMatrixWorld(true);
  const walk = o => { if (!o.visible || skip(o)) return; if (o.isMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && !(Array.isArray(o.material) ? o.material[0] : o.material).transparent && !(o.material && o.material.isShaderMaterial)) { if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); b.copy(o.boundingBox).applyMatrix4(o.matrixWorld); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); }
      if (b.min.y < y + .5 && b.max.y > y + .06 && b.max.x > x - w / 2 && b.min.x < x + w / 2 && b.max.z > z - d / 2 && b.min.z < z + d / 2) list.push(o); } for (const c of o.children) walk(c); };
  walk(scene); list.forEach(o => o.layers.enable(9));
  const was = { rt: renderer.getRenderTarget(), bg: scene.background, sh: renderer.shadowMap.autoUpdate, ov: scene.overrideMaterial, c: renderer.getClearColor(new THREE.Color()), a: renderer.getClearAlpha(), au: renderer.autoClear };
  scene.background = null; scene.overrideMaterial = over; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 1); renderer.autoClear = true; renderer.setRenderTarget(A); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = was.ov; list.forEach(o => o.layers.disable(9));
  const bl = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, s: { value: new THREE.Vector2() }, c: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 s; uniform float c; void main(){ vec3 o = vec3(0.); float w = 0.; for (int i = -12; i <= 12; i++) { float f = float(i) / 12., g = exp(-f * f * 3.); vec3 q = vec3(texture2D(t, v + s * f * .28).r, texture2D(t, v + s * f).g, texture2D(t, v + s * f).b); o += q * g; w += g; } gl_FragColor = vec4(o / w, 1.); }' }), qs = new THREE.Scene(), qm = new THREE.Mesh(QUAD, bl); qm.frustumCulled = false; qs.add(qm);
  const go = (from, to, sx, sy) => { bl.uniforms.t.value = from.texture; bl.uniforms.s.value.set(sx, sy); renderer.setRenderTarget(to); renderer.render(qs, cam9); }, cam9 = new THREE.Camera(), R = .62; go(A, B, R / w, 0); go(B, A, 0, R / d); go(A, B, R / w * .6, 0); go(B, A, 0, R / d * .6);
  renderer.setRenderTarget(was.rt); scene.background = was.bg; renderer.shadowMap.autoUpdate = was.sh; renderer.setClearColor(was.c, was.a); renderer.autoClear = was.au; B.dispose(); bl.dispose(); over.dispose();
  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { t: { value: A.texture }, vp: { value: vp }, k: { value: k } },
    vertexShader: 'varying vec2 v; uniform mat4 vp; void main(){ vec4 q = modelMatrix * vec4(position, 1.); v = (vp * q).xy * .5 + .5; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float k; void main(){ vec3 q = texture2D(t, v).rgb; vec2 e = smoothstep(0., .03, v) * smoothstep(0., .03, 1. - v); gl_FragColor = vec4(0., 0., 0., (1. - (1. - q.r * .75) * (1. - q.g * .55)) * k * e.x * e.y); }' }));
  m.position.set(x, y + lift, z); m.renderOrder = -4; m.userData.n = list.length; m.userData.list = list; scene.add(m); return m; }
/* and one soft patch under each person's feet, which moves with them */
export function footShadows(scene, N = 24) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; varying float a; void main(){ v = uv * 2. - 1.; a = instanceMatrix[3][3]; mat4 q = instanceMatrix; q[3][3] = 1.; gl_Position = projectionMatrix * viewMatrix * q * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; varying float a; void main(){ float r = length(v); gl_FragColor = vec4(0., 0., 0., pow(max(1. - r, 0.), 1.7) * .72 * a); }' }), N);
  m.frustumCulled = false; m.renderOrder = -3; m.count = 0; scene.add(m); const M = new THREE.Matrix4(); let n = 0;
  return { m, begin() { n = 0; }, add(x, y, z, s, a) { if (n >= N || a < .02) return; M.makeScale(s, 1, s); M.setPosition(x, y, z); M.elements[15] = a; m.setMatrixAt(n++, M); }, end() { m.count = n; m.instanceMatrix.needsUpdate = true; } }; }

/* ---------- light you can see: soft cones of lit rain and haze under real lamps, all in one mesh. Bright in the middle of the cone, gone at its edges, and gone when the camera is inside it ---------- */
export const AIR = { t: { value: 0 }, k: { value: 1 } };
export function lightShafts(list, { rain = 0 } = {}) { const P = [], C = [], U = [], I = []; const a = new THREE.Vector3(), up = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3(), N = [], S = 28; let o = 0;
  for (const { p, dir = [0, -1, 0], len, r0 = .12, r1, c, k = 1, sx = 1, sz = 1 } of list) { a.set(...dir).normalize(); s.set(Math.abs(a.y) > .9 ? 1 : 0, Math.abs(a.y) > .9 ? 0 : 1, 0).cross(a).normalize(); up.crossVectors(a, s); const col = new THREE.Color(c).multiplyScalar(k);
    for (let j = 0; j <= 6; j++) for (let i = 0; i <= S; i++) { const t = j / 6, r = r0 + (r1 - r0) * t, an = i / S * 6.28319; q.set(0, 0, 0).addScaledVector(s, Math.cos(an)).addScaledVector(up, Math.sin(an)); P.push(p[0] + a.x * len * t + q.x * r * sx, p[1] + a.y * len * t + q.y * r, p[2] + a.z * len * t + q.z * r * sz); N.push(q.x / sx, q.y, q.z / sz); C.push(col.r, col.g, col.b); U.push(an, t); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < S; i++) { const v = o + j * (S + 1) + i; I.push(v, v + 1, v + S + 1, v + 1, v + S + 2, v + S + 1); } o += 7 * (S + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: AIR.t, uK: { value: 1 }, uRain: { value: rain } },
    vertexShader: 'attribute vec3 color; varying vec3 c, n, w; varying vec2 u; void main(){ c = color; n = normal; u = uv; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 c, n, w; varying vec2 u; uniform float uT, uK, uRain; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec3 v = cameraPosition - w; float d = length(v); float f = min(1., abs(dot(normalize(n), v / d))); f = f * f * f * (1.6 - .6 * f); float t = clamp(u.y, 0., 1.); /* past 1 at the rim the power below went bad and left black specks, plain to see on snow */
        float a = f * pow(1. - t, 1.35) * smoothstep(0., .05, t) * smoothstep(.4, 2.6, d); vec2 p = vec2(w.x + w.z, w.y);
        a *= .62 + .55 * ns(p * vec2(1.3, .9) + vec2(uT * .13, -uT * .1)) + uRain * .7 * smoothstep(.62, 1., ns(vec2(u.x * 58., t * 7. - uT * 7.)));
        gl_FragColor = vec4(c * a * uK, 1.); }` })); m.frustumCulled = false; m.renderOrder = 6; return m; }

/* ---------- surfaces ---------- */
const WPV = s => { s.vertexShader = 'varying vec3 vLk, vLn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 lq = vec4(transformed, 1.); vec3 ln = normal;
  #ifdef USE_INSTANCING
    lq = instanceMatrix * lq; ln = mat3(instanceMatrix) * ln;
  #endif
  vLk = (modelMatrix * lq).xyz; vLn = normalize(mat3(modelMatrix) * ln); }`); };
const NOISE = `varying vec3 vLk, vLn; float lh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ln2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + 1.), f.x), f.y); } float lf(vec2 p){ return .5 * ln2(p) + .28 * ln2(p * 2.1 + 3.1) + .14 * ln2(p * 4.3 + 7.7) + .08 * ln2(p * 8.9); }\n`;
/* stone that has stood in the rain: cast panels with dark joints, water running down from the lip, soaked and shiny at the foot, a little moss where it stays wet */
export function wetStone(m) { m.customProgramCacheKey = () => 'wetStone'; m.onBeforeCompile = s => { WPV(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + 'float lkWet = 0.;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float sd = step(abs(vLn.y), .5), al = abs(vLn.x) > abs(vLn.z) ? vLk.z : vLk.x; vec2 p = vec2(al, vLk.y); float n = lf(p * vec2(2.2, 3.)), run = ln2(vec2(al * 7., vLk.y * .5 + 2.)) * ln2(vec2(al * 19., vLk.y * .9)); 
          float foot = smoothstep(.42, .02, vLk.y + (n - .5) * .35) * sd; lkWet = clamp(foot + smoothstep(.22, .5, run) * sd * .9, 0., 1.);
          float jx = abs(fract(al / 1.15) - .5) * 1.15, joint = sd * smoothstep(.016, .004, .575 - jx), edge = sd * smoothstep(.05, .012, .575 - jx);
          diffuseColor.rgb *= (.62 + .75 * n) * mix(1., .38, lkWet) * (1. - joint * .85) * (1. - edge * .25);
          float ms = smoothstep(.45, .75, lf(p * 5. + 11.)) * clamp(foot * 1.1 + joint + edge * .4, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .06, .018), ms * .75); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .16, lkWet * .85);'); }; m.needsUpdate = true; }
/* leaves: dark where they crowd at the stem, lit through from behind, each one its own shade */
export function leafLook(m, { base = 0, through = [.5, .9, .2], k = .55, tint = null } = {}) { m.customProgramCacheKey = () => 'leaf' + base + k + (tint || ''); const T3 = v => `vec3(${v.map(q => q.toFixed(3)).join(',')})`;
  m.onBeforeCompile = s => { WPV(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Direct_Leaf( const in IncidentLight L, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial material, inout ReflectedLight r ) { RE_Direct_Physical( L, gp, gn, gv, gc, material, r ); r.directDiffuse += L.color * BRDF_Lambert( material.diffuseColor ) * ${T3(through)} * (${k.toFixed(2)} * clamp( -dot( gn, L.direction ) * .8 + .2, 0., 1. ) + .5 * pow( clamp( dot( gv, -L.direction ), 0., 1. ), 5. )); }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Leaf`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float n = ln2(vLk.xz * 5.3 + vLk.y * 3.1), n2 = ln2(vLk.xz * 1.1 + 9.); ${base ? 'diffuseColor.rgb *= mix(.16, 1.15, smoothstep(.02, .75, vMapUv.y));' : ''} diffuseColor.rgb *= .62 + .55 * n + .25 * n2;
          ${tint ? `float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), sat = (hi - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(hi, .001); float gr = (1. - smoothstep(.25, .6, sat)) * smoothstep(.05, .14, hi) * smoothstep(${base ? '0.' : '1.7'}, ${base ? '.1' : '2.4'}, vLk.y); diffuseColor.rgb = mix(diffuseColor.rgb, hi * ${T3(tint)}, gr * .85);` : ''} }`); }; m.needsUpdate = true; }

/* ---------- the bar ---------- */
/* one picture of the bar taken from its own floor, reflected in the marble, the counter and the chrome. The reflection is worked out against the room's real walls, so the ring and the sign land where they should instead of floating at infinity */
export function roomMirror(mats, box) { const U = { uRmA: { value: new THREE.Vector3(...box.a) }, uRmB: { value: new THREE.Vector3(...box.b) }, uRmC: { value: new THREE.Vector3(...box.c) }, uRmOn: { value: 0 } };
  for (const m of mats) { m.customProgramCacheKey = () => 'roomMirror'; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); WPV(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLk, vLn; uniform vec3 uRmA, uRmB, uRmC; uniform float uRmOn;')
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', `if (uRmOn > .5) { vec3 a = (uRmB - vLk) / reflectVec, b = (uRmA - vLk) / reflectVec, f = max(a, b); float t = max(min(min(f.x, f.y), f.z), 0.); reflectVec = normalize(mix(reflectVec, vLk + reflectVec * t - uRmC, .999)); }
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );`).replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * (uRmOn > .5 ? .45 : 1.);')); }; m.needsUpdate = true; }
  let rt = null, job = null; const live = () => U.uRmOn.value > 0;
  return { U, get on() { return live(); }, get busy() { return !!job; },
    /* one face of the cube a frame, so stepping out of the lift never stutters */
    start(scene, hide = []) { const t = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.15, 160, t); cc.position.set(...box.c); cc.updateMatrixWorld(true); job = { t, cc, hide, scene, i: 0 }; },
    step(renderer) { if (!job) return; const { t, cc, hide, scene } = job; if (cc.coordinateSystem !== renderer.coordinateSystem) { cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem(); cc.updateMatrixWorld(true); }
      const v = hide.map(o => o.visible), sh = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget(), wf = renderer.getActiveCubeFace(), wm = renderer.getActiveMipmapLevel(), on = U.uRmOn.value; hide.forEach(o => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; U.uRmOn.value = 0; t.texture.generateMipmaps = job.i === 5;
      try { renderer.setRenderTarget(t, job.i); renderer.clear(); renderer.render(scene, cc.children[job.i]); } finally { renderer.setRenderTarget(was, wf, wm); hide.forEach((o, i) => { o.visible = v[i]; }); renderer.shadowMap.autoUpdate = sh; U.uRmOn.value = on; }
      if (++job.i < 6) return; t.texture.needsPMREMUpdate = true; job = null; const old = rt; rt = t; U.uRmOn.value = 1; mats.forEach(m => { m.envMap = t.texture; m.needsUpdate = true; }); if (old) setTimeout(() => old.dispose(), 500); } }; }
/* real bottles: a whisky square-shoulder, a tall gin, a squat rum and a long-necked liqueur. Thick glass at the edges, spirit up to a level, a paper label, lit from the shelf below and the column behind */
const BOT = [[[0, 0], [.036, 0], [.039, .006], [.039, .15], [.035, .168], [.016, .184], [.0135, .19], [.0135, .232], [.0165, .234], [.0165, .262], [0, .264]], [[0, 0], [.030, 0], [.033, .008], [.032, .19], [.026, .215], [.013, .238], [.012, .286], [.015, .288], [.015, .312], [0, .314]], [[0, 0], [.044, 0], [.050, .012], [.051, .08], [.044, .115], [.022, .145], [.015, .16], [.0145, .195], [.018, .197], [.018, .222], [0, .224]], [[0, 0], [.032, 0], [.036, .012], [.040, .06], [.034, .12], [.018, .165], [.0115, .20], [.011, .30], [.0145, .302], [.0145, .322], [0, .324]]];
export function bottles(g, tiers) { const geos = BOT.map(p => { const q = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 14); q.setAttribute('hh', new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, (_, i) => q.attributes.position.getY(i) / p[p.length - 1][1]), 1)); return q; });
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.FrontSide, uniforms: { uT: AIR.t }, vertexShader: 'attribute float hh; attribute vec4 spec; varying vec3 c, n, w; varying float h, seed, lev; varying vec3 lp; void main(){ c = instanceColor; h = hh; seed = spec.x; lev = spec.y; lp = position; vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.); w = q.xyz; n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 c, n, w; varying float h, seed, lev; varying vec3 lp; uniform float uT; void main(){ vec3 v = normalize(cameraPosition - w), N = normalize(n); float nv = max(dot(N, v), 0.), fr = pow(1. - nv, 3.); float cap = step(.86, h), liq = (1. - smoothstep(lev - .006, lev + .006, h)) * (1. - cap);
        vec3 deep = pow(c, vec3(1.7)); float under = exp(-h * 2.6), core = pow(nv, 1.6); /* light enters through the base and the back and gathers in the middle of the spirit */
        vec3 col = mix(vec3(.05, .055, .06), deep * (.35 + 2.3 * under + 1.15 * core), liq); float a = mix(.22, .93, liq);
        col += c * .5 * exp(-pow((h - lev) * 90., 2.)) * (1. - cap); /* the bright line where the spirit stops */
        float an = atan(lp.x, lp.z) + seed * 6.28; an = abs(mod(an + 3.1416, 6.2832) - 3.1416); float lab = step(an, 1.25) * step(.16, h) * step(h, .16 + .2 + seed * .12) * step(.25, fract(seed * 7.)); vec3 paper = mix(vec3(.62, .56, .44), fract(seed * 13.) > .6 ? vec3(.05, .05, .06) : vec3(.6, .57, .5), .8); float ink = step(.5, fract(h * 46.)) * step(an, .7) * step(.24, h) * step(h, .30);
        paper = mix(paper, fract(seed * 13.) > .6 ? vec3(.8, .6, .25) : vec3(.12, .06, .04), ink * .8); col = mix(col, paper * (.22 + .6 * under + .25 * nv), lab); a = max(a, lab);
        vec3 r = reflect(-v, N); float hl = smoothstep(.86, .97, r.y * .5 + .5) * 1.2 + smoothstep(.975, .995, abs(sin(atan(r.x, r.z) * 2. + 1.))) * .9 * (1. - cap); /* the ring above, and tall slivers of the screens */
        col = mix(col, vec3(.10, .08, .05) + c * .1, cap); col += vec3(1., .74, .5) * hl * (.12 + fr * 1.6) + mix(vec3(1., .5, .85), vec3(.4, .9, 1.), step(.5, fract(seed * 3.))) * fr * .35; a = clamp(max(a, fr * .9 + hl * .25), 0., 1.); if (cap > .5) a = 1.;
        gl_FragColor = vec4(col, a); }` });
  const out = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), HUE = [[.075, .85, .5], [.10, .9, .55], [.04, .9, .42], [.55, .55, .7], [.92, .8, .55], [.32, .7, .42], [.13, .3, .85], [.98, .85, .4]]; let R = 7; const rnd = () => (R = (R * 16807) % 2147483647) / 2147483647;
  const by = BOT.map(() => []); tiers.forEach((y, k) => { const N = 30; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + k * .3 + (rnd() - .5) * .06, rad = (i % 2 ? .88 : .64) + (rnd() - .5) * .03; by[(i * 7 + k * 3 + (rnd() * 2 | 0)) % 4].push([a, rad, y, .92 + rnd() * .22, HUE[(i / 2 + k * 3 + rnd() * 2 | 0) % HUE.length], rnd(), .35 + rnd() * .42]); } });
  by.forEach((L, j) => { const geo = geos[j]; const spec = new Float32Array(L.length * 4), im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([a, rad, y, s, hue, sd, lv], i) => { M.compose(new THREE.Vector3(Math.cos(a) * rad, y + .02, Math.sin(a) * rad), Q.setFromAxisAngle(E, -a + Math.PI / 2 + (sd - .5)), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); im.setColorAt(i, C.setHSL(...hue)); spec.set([sd, lv, 0, 0], i * 4); }); geo.setAttribute('spec', new THREE.InstancedBufferAttribute(spec, 4)); im.renderOrder = 1; g.add(im); out.push(im); });
  return out; }

/* the bouncer (Paul, 28 Dec: "a deeper black with more reflection on his armour and his suit"): black lacquer over gunmetal plates, matt black webbing between them, his white stencils and barcodes kept. The plates take the plaza's own reflection */
export function armourLook(s, { env = null, city = 1.0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: s.roughnessMap, metalnessMap: s.metalnessMap, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .09, side: s.side, envMap: env, envMapIntensity: city });
  m.name = s.name; m.userData.armour = true; m.customProgramCacheKey = () => 'armourLook';
  m.onBeforeCompile = q => { q.uniforms.uKeyP = KEY.p; q.uniforms.uKeyC = KEY.c; q.uniforms.uWet = KEY.wet;
    q.fragmentShader = q.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\nuniform vec3 uKeyP, uKeyC; uniform float uWet; float gCloth = 0., gInk = 0.;\nfloat bx( float x, float a, float b, float s ) { return smoothstep( a - s, a + s, x ) * smoothstep( b + s, b - s, x ); }\nvec3 street( vec3 d, float s ) { float az = atan( d.x, d.z ); vec3 c = vec3(.020, .024, .040) * (.7 + .6 * d.y); c += vec3(.62, .70, .86) * bx( d.y, .52, .86, .05 + s ) * (.55 + .45 * cos( az * 2. + .6 )) * .85; c += vec3(1., .50, .18) * .80 * bx( az, .55, 1.0, .03 + s * .5 ) * bx( d.y, -.10, .46, .05 + s ); c += vec3(.22, .58, .85) * .70 * bx( az, -1.55, -1.25, .03 + s * .5 ) * bx( d.y, -.30, .50, .05 + s ); c += vec3(1., .20, .50) * .40 * bx( az, 2.0, 2.3, .03 + s * .5 ) * bx( d.y, -.05, .30, .05 + s ); c += vec3(.30, .26, .30) * .5 * bx( d.y, -.62, -.34, .08 + s ); return c; }')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 c = diffuseColor.rgb; float l = dot( c, vec3(.3, .55, .15) ); gCloth = smoothstep(.50, .60, texelRoughness.g); gInk = smoothstep(.16, .34, l) * (1. - gCloth);
          vec3 plate = vec3(.0050, .0056, .0070) + c * smoothstep(.006, .09, l) * .42; diffuseColor.rgb = mix( mix( plate, c * .16, gCloth ), c * 1.5, gInk );
          roughnessFactor = mix( mix( .20 + (texelRoughness.g - .4) * .9, .30, gInk ), .82, gCloth ); roughnessFactor = clamp( roughnessFactor * (1. - .25 * uWet), .07, 1. ); }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix( .55, 0., max( gCloth, gInk ) );')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= 1. - gCloth * .96; material.specularColor = mix( material.specularColor, max( material.specularColor, vec3(.11, .12, .14) ), 1. - max( gCloth, gInk ) );')
      /* the lit street as polished plates would show it: a long soft sky light over the shoulders, the lift's amber, a cyan and a pink sign, a glow off the wet floor. The city picture alone is nearly all night, and left him a hole in the screen */
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + KEYFRAG + `
        { vec3 vw = inverseTransformDirection( reflect( -geometryViewDir, geometryClearcoatNormal ), viewMatrix ), pw = inverseTransformDirection( reflect( -geometryViewDir, geometryNormal ), viewMatrix ); float nv = clamp( dot( geometryNormal, geometryViewDir ), 0., 1. ), F = .10 + .90 * pow( 1. - nv, 4. ), on = 1. - gCloth;
          reflectedLight.indirectSpecular += on * ( street( pw, .10 + roughnessFactor * .5 ) * (.16 + .30 * F) + street( vw, .015 ) * F * .85 ) * mix( 1., .3, gInk ); reflectedLight.indirectDiffuse += diffuseColor.rgb * ( gCloth * .12 + gInk * .16 ); }`)
      /* black stays black whatever is round him: the walls by the lift are lit bright orange when it opens and the sky goes pale at dawn, and polished plates took all of that and looked like glass (Paul, 28 Dec). What they mirror is held well under what they are lit by */
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined( RE_IndirectSpecular )
        radiance /= 1. + dot( radiance, vec3(.3, .55, .15) ) * 2.6; iblIrradiance /= 1. + dot( iblIrradiance, vec3(.3, .55, .15) ) * 3.;
        #ifdef USE_CLEARCOAT
        clearcoatRadiance /= 1. + dot( clearcoatRadiance, vec3(.3, .55, .15) ) * 1.6;
        #endif
        #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 e = reflectedLight.indirectSpecular; float l = dot( e, vec3(.3, .55, .15) ); reflectedLight.indirectSpecular = e / (1. + l * 7.) * 1.05; e = clearcoatSpecularIndirect; l = dot( e, vec3(.3, .55, .15) ); clearcoatSpecularIndirect = e / (1. + l * 11.) * .75;
          reflectedLight.indirectDiffuse *= mix( .35, 1., max( gInk, gCloth ) ); e = reflectedLight.directSpecular; l = dot( e, vec3(.3, .55, .15) ); reflectedLight.directSpecular = e / (1. + l * .5); }`); };
  return m; }
