// THE ROOFTOP BAR: a neon cocktail deck on top of the south building, 52 m above the plaza, reached by a glass elevator
// on the red wall behind the Head. Everything here lives in the main scene, in world space, so the plaza is really down there.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildGrand } from './grand.js?v=24a';
import { bottles, lightShafts, roomMirror } from './look.js?v=1';

export const FY = 26;                       // deck level: the south building is 26 m tall now, so the plaza reads from up here
export const LIFT = { x: -6.5, z: -22.2, r: 1.45 };   // shaft centre: in the alley between the two south buildings, right behind the Head
export const DECK = { x0: -4.7, x1: 16.7, z0: -33.5, z1: -21.25 };   // 4 m deeper at the back: room for punters behind the bar
export const POOL = { x0: 4.0, x1: 12.6, z0: -21.0, z1: -17.3 };   // starts at the line of black canopy legs, not inside it
/* depths (Paul, 22 Dec: she swims): a waist-deep shallow strip along the back, then a 3 m glass trench along the plaza side, hanging under the deck */
POOL.zs = -19.4; POOL.shallow = 1.05; POOL.deep = 3.0;
/* vent steam, shared with the plaza: a tall billboard turned to the camera about its upright axis, the wisps drawn by domain-warped noise (Paul, 21 Dec: the sprite puffs were fake and washed the screen out) */
export const STEAM_GEO = new THREE.PlaneGeometry(1.6, 3.4, 1, 1).translate(0, 1.7, 0);
export const STEAM_VS = `varying vec2 vUv; varying vec3 vW; #include <fog_pars_vertex>
  void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/(#include <[a-z_]+>)/g, '\n$1\n');
export const STEAM_FS = `uniform float uT, uA, uSeed; varying vec2 vUv; varying vec3 vW; #include <fog_pars_fragment>
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1)), u.x), u.y); }
  float fbm(vec2 p){ return .55 * n(p) + .3 * n(p * 2.1 + 3.7) + .15 * n(p * 4.3 - 1.9); }
  void main(){ float y = vUv.y, t = uT; vec2 p = vec2((vUv.x - .5) * (1.2 + y * 1.6), y * 2.2);
    vec2 q = vec2(fbm(p * 1.6 + vec2(uSeed, -t * .55)), fbm(p * 1.6 + vec2(uSeed + 4.1, -t * .42)));      /* domain warp: the wisps curl as they rise */
    float d = fbm(p * 2.3 + q * 1.8 + vec2(sin(t * .3 + y * 2.) * .25, -t * .8));
    float col = 1. - smoothstep(.0, .5 + y * .35, abs(vUv.x - .5) * 2. * (1.15 - y * .3));                 /* a column that widens as it climbs */
    float a = smoothstep(.3, .78, d) * col * smoothstep(0., .08, y) * (1. - smoothstep(.45, 1., y)) * uA;
    gl_FragColor = vec4(vec3(.62, .66, .74) * (.75 + .25 * d), a); #include <fog_fragment> }`.replace(/(#include <[a-z_]+>)/g, '\n$1\n');
/* where Karen may stand: the deck, and a walkway down each side of the pool out over the plaza */
export const WALK = [DECK, { x0: POOL.x0 - .95, x1: POOL.x0 - .25, z0: -22.8, z1: POOL.z1 - .1 }, { x0: POOL.x1 + .25, x1: POOL.x1 + .95, z0: -22.8, z1: POOL.z1 - .1 }];

export function buildRoof(scene, opt = {}) {
  const R = { g: new THREE.Group(), solids: [], tick: [], lights: [], cab: null, doors: {}, t: 0 };
  scene.add(R.g);
  const add = (m, p = R.g) => { p.add(m); return m; };
  R.heavy = new THREE.Group(); R.g.add(R.heavy); /* the loaded models (furniture, plants, piano, statues): drawn only when she is up here or riding the lift (Paul, 23 Dec: the plaza had slowed) */
  const rr = (a, b) => a + Math.random() * (b - a);
  const neon = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: .9, roughness: .28 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dce4, metalness: 1, roughness: .12 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x141418, metalness: .6, roughness: .35 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, metalness: 0, roughness: .04, transparent: true, opacity: .09, envMapIntensity: .7, side: THREE.DoubleSide, depthWrite: false, clearcoat: .6 });
  const solid = (x, z, w, d) => R.solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---------- deck ----------
  const dw = DECK.x1 - DECK.x0 + .6, dd = DECK.z1 - DECK.z0 + .6, dcx = (DECK.x0 + DECK.x1) / 2, dcz = (DECK.z0 + DECK.z1) / 2;
  /* the deck: polished white marble slabs (tex/marble_w_*: 16 slabs of 1.2 m per 4.8 m tile, each cut from a different part of one veined block), clear-coated so the neon and the pool shine in it.
     The maps load the first time the roof lights; until then it's plain pale stone. */
  const deckMat = new THREE.MeshPhysicalMaterial({ color: 0xc9c7c4, roughness: .18, metalness: 0, clearcoat: .8, clearcoatRoughness: .04, envMapIntensity: 1.1 }); R.deckMat = deckMat; /* glossier, and it reflects the roof's own neon environment (index.html: roofEnv) */
  R.loadMarble = () => { if (R.marbleAsked) return; R.marbleAsked = true; const tl = new THREE.TextureLoader();
    const mk = (f, srgb) => { const t = tl.load('tex/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    Object.assign(deckMat, { map: mk('marble_w_c.jpg', true), normalMap: mk('marble_w_n.jpg'), roughnessMap: mk('marble_w_r.jpg'), roughness: 1, color: new THREE.Color(.92, .92, .92) }); deckMat.normalScale.set(.35, .35); deckMat.needsUpdate = true;
    const blk = (f, srgb, rep) => { const t = mk(f, srgb); t.repeat.set(rep, rep); return t; }; /* extrude UVs are in metres: one 1024 tile per 2.2 m of counter */
    { const z = mk('zebra.jpg', true); Object.assign(R.stoolMat, { map: z, color: new THREE.Color(1, 1, 1) }); R.stoolMat.needsUpdate = true; }
    if (R.velvetMat) { const [rx, ry] = R.velvetRep, v = f => { const t = mk(f, f.endsWith('_c.jpg')); t.repeat.set(rx, ry); return t; }; Object.assign(R.velvetMat, { map: v('velvet_c.jpg'), normalMap: v('velvet_n.jpg'), roughnessMap: v('velvet_r.jpg'), color: new THREE.Color(1.25, 1.1, 1.1), roughness: 1 }); R.velvetMat.emissive = new THREE.Color(1, .3, .3); R.velvetMat.emissiveMap = R.velvetMat.map; R.velvetMat.emissiveIntensity = .22; /* a little glow so the red reads in the dark */ R.velvetMat.normalScale.set(1.1, 1.1); R.velvetMat.needsUpdate = true; }
    for (const [m, rep] of [[R.barBodyMat, .45], [R.barTopMat, .45]]) { Object.assign(m, { map: blk('marble_c.jpg', true, rep), normalMap: blk('marble_n.jpg', false, rep), roughnessMap: blk('marble_r.jpg', false, rep), roughness: m === R.barTopMat ? .5 : .7, color: new THREE.Color(1, 1, 1) }); m.normalScale.set(.4, .4); m.needsUpdate = true; } };
  const slab = (x0, x1, z0, z1) => { const geo = new THREE.BoxGeometry(x1 - x0, .3, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, P = geo.attributes.position, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + cx) / 4.8, -(P.getZ(i) + cz) / 4.8); /* world-space UVs: the slab pattern runs on across every piece of deck */
    const m = add(new THREE.Mesh(geo, [dark, dark, deckMat, dark, dark, dark])); m.position.set((x0 + x1) / 2, FY - .15, (z0 + z1) / 2); m.receiveShadow = true; return m; };
  slab(DECK.x0 - .3, DECK.x1 + .3, DECK.z0 - .3, POOL.z0 - .15); slab(DECK.x0 - .3, POOL.x0 - .15, POOL.z0 - .15, DECK.z1 + .3); slab(POOL.x1 + .15, DECK.x1 + .3, POOL.z0 - .15, DECK.z1 + .3);
  slab(POOL.x0 - 1.0, POOL.x0 - .15, DECK.z1 + .3, POOL.z1 + .1); slab(POOL.x1 + .15, POOL.x1 + 1.0, DECK.z1 + .3, POOL.z1 + .1); /* walkways out over the plaza */
  /* a carbon fascia band round the deck edge, with a thin cyan light line */
  const fascia = add(new THREE.Mesh(new THREE.BoxGeometry(dw + .1, .9, .12), dark)); fascia.position.set(dcx, FY - .6, DECK.z1 + .35);
  const edgeLine = add(new THREE.Mesh(new THREE.BoxGeometry(dw, .03, .03), neon(0x30e0ff, 2))); edgeLine.position.set(dcx, FY - .16, DECK.z1 + .42);

  // ---------- glass railings ----------
  const railRun = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6)), ang = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, cx = x0 + (x1 - x0) * (a + b) / 2, cz = z0 + (z1 - z0) * (a + b) / 2, seg = L / n;
      const p = add(new THREE.Mesh(new THREE.BoxGeometry(.02, 1.0, seg - .06), glassM)); p.position.set(cx, FY + .55, cz); p.rotation.y = ang;
      const post = add(new THREE.Mesh(new THREE.BoxGeometry(.06, 1.12, .06), steel)); post.position.set(x0 + (x1 - x0) * a, FY + .56, z0 + (z1 - z0) * a); }
    const top = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, L, 8), chrome)); top.rotation.set(Math.PI / 2, 0, 0); top.rotation.order = 'YXZ'; top.rotation.y = ang; top.position.set((x0 + x1) / 2, FY + 1.1, (z0 + z1) / 2); };
  railRun(DECK.x0 - .2, DECK.z1 + .2, POOL.x0 - 1.0, DECK.z1 + .2); railRun(POOL.x0 - 1.0, DECK.z1 + .2, POOL.x0 - 1.0, POOL.z1 + .1); railRun(POOL.x0 - 1.0, POOL.z1 + .1, POOL.x0 - .15, POOL.z1 + .1);
  railRun(POOL.x1 + .15, POOL.z1 + .1, POOL.x1 + 1.0, POOL.z1 + .1); railRun(POOL.x1 + 1.0, POOL.z1 + .1, POOL.x1 + 1.0, DECK.z1 + .2); railRun(POOL.x1 + 1.0, DECK.z1 + .2, DECK.x1 + .2, DECK.z1 + .2);
  railRun(DECK.x1 + .2, DECK.z1 + .2, DECK.x1 + .2, DECK.z0 - .2); railRun(4.8, DECK.z0 - .2, DECK.x1 + .2, DECK.z0 - .2);
  railRun(DECK.x0 - .2, DECK.z1 + .2, DECK.x0 - .2, LIFT.z + 1.15); railRun(DECK.x0 - .2, LIFT.z - 1.15, DECK.x0 - .2, DECK.z0 - .2); /* a gap for the elevator door */

  // ---------- the infinity pool, cantilevered out over the plaza ----------
  const PX0 = POOL.x0, PX1 = POOL.x1, PZ0 = POOL.z0, PZ1 = POOL.z1;
  { const ZS = POOL.zs, SH = POOL.shallow, DP = POOL.deep, U = { t: { value: 0 } }; R.waterU = U;
    /* tiles that catch the light coming through the water: a caustic net drawn in world space, brightest near the surface */
    const tileMat = (base, emis) => { const m = new THREE.MeshStandardMaterial({ color: base, roughness: .22, metalness: 0, emissive: emis, envMapIntensity: .9 });
      m.onBeforeCompile = sh => { sh.uniforms.uT = U.t; sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = 'uniform float uT; varying vec3 vWp;\nfloat cst(vec2 p, float t){ float v = 0.; for (int i = 0; i < 3; i++){ p = vec2(p.x + sin(p.y*1.7 + t*.8)*.55, p.y + cos(p.x*1.4 - t*.7)*.55); v += abs(sin(p.x*2.6) * sin(p.y*2.4)); } return v / 3.; }\n'
          + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            { vec2 q = (abs(vWp.y - ${(FY - .5).toFixed(2)}) < 4. ? vWp.xz + vec2(vWp.y * .35) : vWp.xz) * 1.25; float k = pow(cst(q, uT), 4.0) * 1.7; float g = step(.94, fract(vWp.x * 3.3)) + step(.94, fract(vWp.z * 3.3)) + step(.94, fract(vWp.y * 3.3));
              float depthK = clamp(1.0 - (${FY.toFixed(1)} - vWp.y) / 4.5, .25, 1.0); totalEmissiveRadiance += vec3(.35, .95, 1.0) * k * depthK * .55; diffuseColor.rgb *= 1.0 - min(g, 1.0) * .35; }`); };
      return m; };
    const tile = tileMat(0x1d7d92, 0x06323c), riser = tileMat(0x176a7e, 0x052b34);
    const slab = (w, h, d, x, y, z, m) => { const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); b.receiveShadow = true; return b; };
    /* the shallow strip: tiled floor waist-deep, the back wall, both short ends; a carbon underside */
    slab(PX1 - PX0, .06, ZS - PZ0, (PX0 + PX1) / 2, FY - SH - .03, (PZ0 + ZS) / 2, tile);
    slab(PX1 - PX0 + 1.0, .2, ZS - DECK.z1 + .1, (PX0 + PX1) / 2, FY - SH - .16, (DECK.z1 + ZS) / 2, dark);
    slab(PX1 - PX0, SH, .1, (PX0 + PX1) / 2, FY - SH / 2, PZ0 - .05, tile);
    for (const x of [PX0 - .05, PX1 + .05]) slab(.1, SH, ZS - PZ0, x, FY - SH / 2, (PZ0 + ZS) / 2, tile);
    /* the step down into the trench: a tiled riser with a glowing nosing so she can see the drop */
    slab(PX1 - PX0, DP - SH, .12, (PX0 + PX1) / 2, FY - SH - (DP - SH) / 2, ZS - .06, riser);
    { const n = add(new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0, .03, .05), neon(0x60f0ff, 1.6))); n.position.set((PX0 + PX1) / 2, FY - SH + .01, ZS - .02); }
    /* the trench: glass on three sides and underneath, a black steel frame, hanging over the plaza */
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xe6fbff, transparent: true, opacity: .12, roughness: .02, metalness: 0, envMapIntensity: 1.3, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
    const gw = add(new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0 + .3, DP + .07, .06), glass)); gw.position.set((PX0 + PX1) / 2, FY - DP / 2 + .03, PZ1 + .05); /* the plaza-side wall */
    for (const x of [PX0 - .05, PX1 + .05]) { const g = add(new THREE.Mesh(new THREE.BoxGeometry(.06, DP - SH, PZ1 - ZS), glass)); g.position.set(x, FY - SH - (DP - SH) / 2, (ZS + PZ1) / 2); const t = add(new THREE.Mesh(new THREE.BoxGeometry(.1, SH, PZ1 - ZS), tile)); t.position.set(x, FY - SH / 2, (ZS + PZ1) / 2); }
    const gf = add(new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0 + .1, .05, PZ1 - ZS + .1), glass)); gf.position.set((PX0 + PX1) / 2, FY - DP - .025, (ZS + PZ1) / 2); /* the glass floor: the plaza fifty-odd metres down */
    const beam = (w, h, d, x, y, z) => slab(w, h, d, x, y, z, dark);
    beam(PX1 - PX0 + .4, .14, .14, (PX0 + PX1) / 2, FY - DP - .1, PZ1 + .1); beam(PX1 - PX0 + .4, .14, .14, (PX0 + PX1) / 2, FY - DP - .1, ZS);
    for (const x of [PX0 - .1, PX1 + .1]) { beam(.14, .14, PZ1 - ZS + .3, x, FY - DP - .1, (ZS + PZ1) / 2); beam(.14, DP + .1, .14, x, FY - DP / 2, PZ1 + .1); }
    for (let x = PX0 + 2.15; x < PX1 - .5; x += 2.15) beam(.08, .1, PZ1 - ZS + .1, x, FY - DP - .08, (ZS + PZ1) / 2); /* ribs under the glass floor */
    { const strip = add(new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0 + .4, .04, .04), neon(0xff4fa2, 2))); strip.position.set((PX0 + PX1) / 2, FY - DP - .2, PZ1 + .18); }
    /* the water body seen from outside: deep teal, lighter near the surface, light rippling down through it (front faces only, so it never fogs the view from inside) */
    const volMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.FrontSide,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t; varying vec3 vW; void main(){ float d = clamp((${FY.toFixed(1)} - vW.y) / ${DP.toFixed(1)}, 0., 1.); float ray = pow(abs(sin(vW.x*1.7 + vW.z*.6 + t*.5 + sin(vW.x*.6 - t*.3)*2.)), 6.) * (1. - d);
        vec3 col = mix(vec3(.16,.72,.88), vec3(.0,.12,.18), pow(d, .8)) + vec3(.3,.8,.9) * ray * .4; gl_FragColor = vec4(col, .42 + .28 * d); }` });
    const vol = add(new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0 - .04, DP - .12, PZ1 - ZS - .04), volMat)); vol.position.set((PX0 + PX1) / 2, FY - .07 - (DP - .12) / 2, (ZS + PZ1) / 2); vol.renderOrder = 2; R.poolVol = vol;
    R.poolGlass = [gw, gf];
    const lip = add(new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0 + .3, .05, .1), neon(0x60f0ff, 2.2))); lip.position.set((PX0 + PX1) / 2, FY + .07, PZ1 + .05);
    for (const x of [PX0 - .15, PX1 + .15]) { const s = add(new THREE.Mesh(new THREE.BoxGeometry(.3, .16, PZ1 - PZ0 + .3), dark)); s.position.set(x, FY - .02, (PZ0 + PZ1) / 2); const l = add(new THREE.Mesh(new THREE.BoxGeometry(.04, .04, PZ1 - PZ0), neon(0x60f0ff, 1.8))); l.position.set(x + (x < PX0 ? .16 : -.16), FY + .07, (PZ0 + PZ1) / 2); }
    /* pool light glow and ladders */
    /* the pool is the up-light: three lamps under the water throwing cyan up onto the canopy, the rail and whoever stands at the edge */
    for (const [lx, I] of [[(PX0 + PX1) / 2, 22], [PX0 + 1.4, 11], [PX1 - 1.4, 11]]) { const pl = new THREE.PointLight(0x40e0ff, I, 8, 1.6); pl.position.set(lx, FY - .35, (PZ0 + PZ1) / 2); R.g.add(pl); R.lights.push(pl); }
    { const pl = new THREE.PointLight(0x40e0ff, 18, 9, 1.4); pl.position.set((PX0 + PX1) / 2, FY - 2.1, (POOL.zs + PZ1) / 2); R.g.add(pl); R.lights.push(pl); } /* the trench glows from inside */
    for (const lx of [5.0, 5.6, 8.5, 9.1]) { /* clear of the canopy legs at x 6.4 and 10 */ const lz = lx < 7 ? PZ0 : PZ0; const pts = [new THREE.Vector3(lx, FY - .7, lz + .15), new THREE.Vector3(lx, FY + .5, lz + .15), new THREE.Vector3(lx, FY + .65, lz - .1), new THREE.Vector3(lx, FY, lz - .35)];
      const t = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .025, 6), chrome)); }
    /* (the two floating loungers are gone: Paul, 21 Dec) */
    const loungeM = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .4, metalness: .1 });
    R.loungers = [].map(([x, z, ry]) => { const g = add(new THREE.Group()); const b = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, 1.8), loungeM); b.position.y = .04; g.add(b); const back = new THREE.Mesh(new THREE.BoxGeometry(.7, .1, .7), loungeM); back.position.set(0, .2, -.75); back.rotation.x = -.6; g.add(back);
      g.position.set(x, FY - .1, z); g.rotation.y = ry; g.userData.p = rr(0, 6); return g; });
    R.tick.push(t => { U.t.value = t; R.loungers.forEach((g, i) => { g.position.y = FY - .1 + Math.sin(t * .8 + g.userData.p) * .02; g.rotation.z = Math.sin(t * .6 + i) * .02; }); });
    /* the water itself isn't walkable */ R.solids.push({ x0: PX0 - .2, x1: PX1 + .2, z0: PZ0 - .2, z1: PZ1 + .5 }); }

  // ---------- the bar: a racetrack counter round a glowing bottle column, screens above ----------
  const BX = 2.6, BZ = -26.0, BW = 6.2, BD = 3.4;
  const rtShape = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -Math.PI / 2, 0); s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, Math.PI / 2); s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5); return s; };
  const ring2 = (w, d, r, t) => { const s = rtShape(w, d, r), h = rtShape(w - t * 2, d - t * 2, Math.max(.05, r - t)); s.holes.push(new THREE.Path(h.getPoints(48))); return s; };
  /* the counter is polished black marble with white veins (tex/marble_c/n/r, the shop's stone): the body and a slightly glossier top; the maps load with the deck's marble */
  R.barBodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1c20, roughness: .2, metalness: 0, clearcoat: .7, clearcoatRoughness: .08, envMapIntensity: .8 });
  R.barTopMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1c20, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .9 });
  { const g = add(new THREE.Group()); g.position.set(BX, FY, BZ);
    const brushed = tex(1024, 64, (x, W, H) => { x.fillStyle = '#9aa2ae'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '20,24,30'},${Math.random() * .12})`; x.fillRect(Math.random() * W, Math.random() * H, 40 + Math.random() * 300, 1); } }); brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping; brushed.repeat.set(3, 12);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(ring2(BW, BD, 1.5, .55), { depth: .96, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 4, curveSegments: 72 }), R.barBodyMat); body.rotation.x = -Math.PI / 2; g.add(body); body.castShadow = body.receiveShadow = true;
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(ring2(BW + .16, BD + .16, 1.58, .72), { depth: .04, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 4, curveSegments: 72 }), R.barTopMat); top.rotation.x = -Math.PI / 2; top.position.y = 1.0; g.add(top);
    /* cyan light under the counter lip, and the orange floor ring round it */
    const lipPts = rtShape(BW + .2, BD + .2, 1.6).getPoints(80).map(p => new THREE.Vector3(p.x, .98, -p.y)); const lipC = new THREE.CatmullRomCurve3(lipPts, true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(lipC, 240, .007, 5, true), neon(0xff4fd8, 1.25))); /* a fine line round the rim, magenta as in the films (Paul, 23 Dec): still subtle, not a tube of neon */
    /* the column and its tiers of lit bottles */
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 4.2, 32), new THREE.MeshStandardMaterial({ color: 0x23252c, metalness: .9, roughness: .3 })); col.position.y = 2.1; g.add(col);
    const TIERS = [.95, 1.35, 1.75]; R.bottles = bottles(g, TIERS); /* look.js: turned glass with spirit in it */
    TIERS.forEach((y, k) => { const shelf = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, .04, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .4, roughness: .05 })); shelf.position.y = y; g.add(shelf);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(1.05, .015, 6, 64), neon(k === 1 ? 0xff5fd0 : 0x40f4ff, 2.2)); glow.rotation.x = Math.PI / 2; glow.position.y = y - .02; g.add(glow); });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.25, .05, 8, 72), neon(0xff9a3a, 2)); halo.rotation.x = Math.PI / 2; halo.position.y = 3.15; g.add(halo);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, .22, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2c33, metalness: .9, roughness: .3, side: THREE.DoubleSide })); crown.scale.set(1, 1, .62); crown.position.y = 3.55; g.add(crown);
    const crownL = new THREE.Mesh(new THREE.TorusGeometry(3.4, .03, 6, 96), neon(0xffb060, 2.4)); crownL.rotation.x = Math.PI / 2; crownL.scale.set(1, .62, 1); crownL.position.y = 3.44; g.add(crownL);
    /* holo screens round the column */
    const scr = (title, hue, draw) => tex(512, 320, (x, W, H) => { x.fillStyle = '#060912'; x.fillRect(0, 0, W, H); x.strokeStyle = hue; x.lineWidth = 4; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = hue; x.font = '700 34px Orbitron, sans-serif'; x.fillText(title, 24, 52); draw(x, W, H, hue); });
    const screens = [
      scr('ARASHI 嵐', '#ff5fd0', (x, W, H, h) => { x.font = '20px monospace'; ['NEON SOUR ........ 14', 'STORMCUNT ........ 16', 'MANGA PINKO ...... 15', 'GRAVITY WELL ..... 13', 'DATA CHIP ........ 12', 'KEEKEE COLA ....... 6'].forEach((l, i) => { x.fillStyle = i % 2 ? '#9fe8ff' : '#ffd0f0'; x.fillText(l, 28, 100 + i * 34); }); }),
      scr('嵐 · BAR', '#40f4ff', (x, W, H, h) => { for (let i = 0; i < 9; i++) { x.strokeStyle = `hsla(${190 + i * 14},90%,60%,.85)`; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, H / 2 + 24, 26 + i * 12, i * .5, i * .5 + 4); x.stroke(); } }),
      scr('ROOFTOP 屋上', '#ffb060', (x, W, H, h) => { x.fillStyle = '#ffb060'; for (let i = 0; i < 24; i++) { const v = .3 + .7 * Math.abs(Math.sin(i * 1.7)); x.fillRect(30 + i * 19, H - 30 - v * 170, 12, v * 170); } })];
    screens.forEach((t, i) => { const a = -Math.PI / 2 + (i - 1) * 1.15; const m = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, .82, 24, 1, true, a - .42, .84), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, opacity: .92, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) })); m.position.y = 2.42; g.add(m); });
    const bl = new THREE.PointLight(0xffa860, 4.5, 6, 2); bl.position.set(0, 1.4, 0); g.add(bl); R.lights.push(bl); /* warm off the bottles, as in the films (was cyan) */
    /* stools round the outside */
    /* zebra-hide seats (tex/zebra.jpg), mapped flat from above so the stripes run across the cushion; each stool turned differently so no two match */
    const stoolM = new THREE.MeshPhysicalMaterial({ color: 0xece9e4, roughness: .6, sheen: .8, sheenColor: new THREE.Color(0xfff6ea), sheenRoughness: .5, clearcoat: .08 }); R.stoolMat = stoolM;
    const stool = () => { const s = new THREE.Group(); const sg = new THREE.LatheGeometry([[0, 0], [.17, 0], [.2, .012], [.215, .04], [.21, .065], [.18, .08], [0, .085]].map(([r, y]) => new THREE.Vector2(r, y)), 48), SP = sg.attributes.position, SU = sg.attributes.uv;
      for (let i = 0; i < SP.count; i++) SU.setXY(i, SP.getX(i) / .46 + .5, SP.getZ(i) / .46 + .5); const seat = new THREE.Mesh(sg, stoolM); seat.rotation.y = Math.random() * Math.PI * 2; seat.position.y = .74; s.add(seat);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .76, 24), chrome); pole.position.y = .39; s.add(pole); const foot = new THREE.Mesh(new THREE.TorusGeometry(.16, .012, 12, 48), chrome); foot.rotation.x = Math.PI / 2; foot.position.y = .3; s.add(foot);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .03, 48), chrome); base.position.y = .015; s.add(base); return s; };
    const path = rtShape(BW + 1.05, BD + 1.05, 2.0); const pts = path.getSpacedPoints(16); pts.forEach((p, i) => { if (i === 16) return; if (Math.abs(p.x) < .7 && -p.y < 0) return; const s = stool(); s.position.set(p.x, 0, -p.y); g.add(s); (R.stools = R.stools || []).push({ x: BX + p.x, z: BZ - p.y, s }); R.solids.push({ x0: BX + p.x - .24, x1: BX + p.x + .24, z0: BZ - p.y - .24, z1: BZ - p.y + .24 }); }); /* solid: she walks round them, not through (Paul, 21 Dec) */
    solid(BX, BZ, BW + .5, BD + .5); }

  // ---------- canopy: glass on curved steel ribs, neon along the ribs ----------
  { const z0 = DECK.z0 - .1, z1 = -22.4, xs = [-4.4, -.8, 2.8, 6.4, 10.0], H = 4.3;
    xs.forEach((x, i) => { const pts = []; for (let k = 0; k <= 20; k++) { const u = k / 20; pts.push(new THREE.Vector3(x, FY + H + .9 * Math.sin(u * Math.PI) - (u > .85 ? (u - .85) * 6 : 0), z0 + (z1 + 1.4 - z0) * u)); }
      const c = new THREE.CatmullRomCurve3(pts); add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, .09, 8), steel));
      add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, .025, 6), neon(i % 2 ? 0xff5fd0 : 0x40f4ff, 2.2))).position.y = -.1;
      const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, H + .3, 12), steel)); leg.position.set(x, FY + (H + .3) / 2 - .15, z1 + 1.15); solid(x, z1 + 1.15, .35, .35); });
    const glass = add(new THREE.Mesh(new THREE.PlaneGeometry(xs[xs.length - 1] - xs[0], z1 + 1.4 - z0, 1, 12), glassM)); glass.rotation.x = -Math.PI / 2; glass.position.set((xs[0] + xs[xs.length - 1]) / 2, FY + H + .75, (z0 + z1 + 1.4) / 2);
    const gp = glass.geometry.attributes.position; for (let i = 0; i < gp.count; i++) { const v = gp.getY(i) / (z1 + 1.4 - z0) + .5; gp.setZ(i, .9 * Math.sin((1 - v) * Math.PI) - .75); } gp.needsUpdate = true; glass.geometry.computeVertexNormals();
    const beam = add(new THREE.Mesh(new THREE.BoxGeometry(xs[xs.length - 1] - xs[0] + .3, .18, .24), steel)); beam.position.set((xs[0] + xs[xs.length - 1]) / 2, FY + H + .1, z1 + 1.15);
    const bl = add(new THREE.Mesh(new THREE.BoxGeometry(xs[xs.length - 1] - xs[0], .03, .03), neon(0x40f4ff, 2.4))); bl.position.set((xs[0] + xs[xs.length - 1]) / 2, FY + H - .02, z1 + 1.28); }

  // ---------- lounge: booths, armchairs, low tables with candles ----------
  /* the lounge furniture is your Meshy set (sofa, armchair, wicker cabana chair, stone coffee table), placed here and swapped in once furniture-model.txt loads.
     Real-world sizes: three-seat sofa 2.2 m wide, armchair 0.9 m tall, cabana chair 0.95 m tall, coffee table 0.4 m tall. Every model faces +z. */
  const FURN = { sofa: { by: 'x', v: 2.2 }, arm: { by: 'y', v: .9 }, cabana: { by: 'y', v: .95 }, table: { by: 'y', v: .4 } }; R.furn = [];
  const place = (kind, x, z, ry, size, sw, sd) => { R.furn.push({ kind, x, z, ry, size }); const c = Math.abs(Math.cos(ry)) > .5; solid(x, z, c ? sw : sd, c ? sd : sw); };
  const candleAt = (x, z, y) => { const candle = add(new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .08, 16), neon(0xffc070, 2))); candle.material = candle.material.clone(); candle.position.set(x, FY + y + .04, z); R.tick.push(t => { candle.material.color.setRGB(2 + Math.sin(t * 9 + x) * .3, 1.4 + Math.sin(t * 23 + z) * .2, .8); }); };
  const table = (x, z) => { place('table', x, z, 0, null, 1.0, 1.0); candleAt(x, z, .4); };
  place('sofa', 12.0, -33.05, 0, null, 2.2, .95); /* slid west of the grand, and its table gone: both sat inside the bigger piano (Paul, 23 Dec) */
  place('sofa', -3.4, -33.0, 0, 2.0, 2.0, .9); place('sofa', -1.1, -33.0, 0, 2.0, 2.0, .9); table(-2.3, -31.7);
  place('cabana', 14.0, -23.1, Math.PI * .9, null, 1.3, 1.1); place('cabana', 15.7, -22.5, Math.PI * 1.15, null, 1.3, 1.1); table(14.9, -24.1);
  place('arm', 7.9, -32.3, .25, null, .95, 1.05); place('arm', 10.1, -32.4, -.25, null, .95, 1.05); table(9.0, -31.3);
  R.loadFurniture = gltf => { const src = {}; gltf.scenes.forEach(sc => { src[sc.name] = sc; });
    R.furn.forEach(f => { const S = src[f.kind]; if (!S) return; const m = S.clone(true); m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
      const spec = FURN[f.kind], k = (f.size || spec.v) / (spec.by === 'x' ? sz.x : sz.y); m.scale.multiplyScalar(k); m.position.set(-ctr.x * k, -bb.min.y * k, -ctr.z * k);
      m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material) o.material.envMapIntensity = .6; } }); const g = add(new THREE.Group()); g.add(m); g.position.set(f.x, FY, f.z); g.rotation.y = f.ry; }); };
  // ---------- the gods of wind and thunder: Paul's gold Raijin and Fujin (Meshy, from his Nano 3 stills), 2.9 m tall on black plinths in the punter area behind the bar,
  // thunder on the left and wind on the right as on Sotatsu's screens, each turned a little towards the deck. The plinths stand now; the statues load the first time Karen goes up ----------
  /* Paul, 21 Dec: Raijin moves to the far end of the terrace, against the glass balustrade, looking back across the deck at the lift door; Fujin stays behind the bar */
  R.statues = { raijin: { x: 15.75, z: -26.3, ry: Math.atan2(-6.5 - 15.75, -22.2 + 26.3) }, fujin: { x: 5.9, z: -31.0, ry: -.35 } };
  { const stone = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: .25, metalness: .4 });
    for (const st of Object.values(R.statues)) { const pl = add(new THREE.Mesh(new RoundedBoxGeometry(1.7, .55, 1.5, 3, .05), stone)); pl.position.set(st.x, FY + .275, st.z); pl.castShadow = pl.receiveShadow = true;
      const trim = add(new THREE.Mesh(new THREE.BoxGeometry(1.72, .025, 1.52), neon(0xffb860, 1.8))); trim.position.set(st.x, FY + .5, st.z); solid(st.x, st.z, 1.8, 1.6); } }
  /* up-lights: a warm spot set into each plinth's front edge, raking up the gold so the gods stand out of the dark */
  for (const st of Object.values(R.statues)) { const fx = st.x + Math.sin(st.ry) * .62, fz = st.z + Math.cos(st.ry) * .62;
    const puck = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .05, 16), dark)); puck.position.set(fx, FY + .575, fz);
    const lens = add(new THREE.Mesh(new THREE.CircleGeometry(.065, 16), neon(0xffc070, 3))); lens.rotation.x = -Math.PI / 2; lens.position.set(fx, FY + .602, fz);
    for (const [ox, I] of [[-.22, 55], [.22, 55]]) { const sp = new THREE.SpotLight(0xffb04a, I, 7, .38, .75, 1.6); const px = fx + Math.cos(st.ry) * ox, pz = fz - Math.sin(st.ry) * ox;
      sp.position.set(px, FY + .62, pz); sp.target.position.set(st.x + Math.cos(st.ry) * ox * .5, FY + 2.6, st.z - Math.sin(st.ry) * ox * .5); R.g.add(sp); R.g.add(sp.target); R.lights.push(sp); } }
  /* three potted plants for the sparser patches (Meshy T2.5 + N1 from Nano 3 stills): a white bird of paradise against the right-hand rail, a monstera in the open marble past the armchairs, a red Japanese maple between the bushes on the left */
  R.plants = { strelitzia: { x: 5.2, z: -32.9, h: 2.1, ry: -1.9 }, /* moved to the velvet wall: Raijin and the piano have the east rail */ monstera: { x: 11.5, z: -27.7, h: 1.6, ry: .6 }, /* out of the recital's first shot (24 Dec) */ maple: { x: -4.1, z: -28.7, h: 1.5, ry: 1.2 } };
  for (const p of Object.values(R.plants)) solid(p.x, p.z, .75, .75);
  R.loadPlant = (name, gltf) => { const p = R.plants[name]; if (!p || p.m) return; const m = gltf.scene, bb = new THREE.Box3().setFromObject(m), k = p.h / (bb.max.y - bb.min.y), ctr = bb.getCenter(new THREE.Vector3());
    m.scale.setScalar(k); m.position.set(-ctr.x * k, -bb.min.y * k, -ctr.z * k); m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material) { o.material.side = THREE.DoubleSide; o.material.alphaTest = .4; } } });
    const g = add(new THREE.Group(), R.heavy); g.add(m); g.position.set(p.x, FY, p.z); g.rotation.y = p.ry; p.m = g; };
  /* Paul's white grand piano (Meshy), keyboard facing north, with a white bench: Keekeeoke plays it. Pulled in off the east rail (Paul, 22 Dec: it sat in the wall); its solid and the bench
     are set from the model's real footprint once it loads */
  R.piano = { x: 14.0, z: -30.9, ry: 0, len: 2.35, k: 2.35 / 1.85 }; /* a full grand, not a baby (Paul, 23 Dec: too small) */ R.piano.sol = { x0: 13.2, x1: 14.8, z0: -31.9, z1: -29.9 }; R.solids.push(R.piano.sol);
  { const bm = new THREE.MeshPhysicalMaterial({ color: 0xf4f2ee, roughness: .25, clearcoat: .9, clearcoatRoughness: .08 }), cush = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: .8 });
    const bench = add(new THREE.Group()); bench.position.set(R.piano.x, FY, R.piano.z + 1.21); bench.scale.setScalar(R.piano.k); /* the bench grows with the piano, so the seat meets the keys (Paul, 23 Dec) */ /* tucked closer to the keys with the chimp (Paul, 23 Dec: his hands stopped short) */ const top = new THREE.Mesh(new RoundedBoxGeometry(.8, .07, .36, 2, .02), bm); top.position.y = .48; bench.add(top);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(.76, .05, .32, 2, .02), cush); pad.position.y = .535; bench.add(pad);
    for (const [lx, lz] of [[-.34, -.14], [.34, -.14], [-.34, .14], [.34, .14]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.022, .016, .46, 10), bm); leg.position.set(lx, .23, lz); bench.add(leg); }
    bench.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); R.pianoBench = bench; R.pianoBench.sol = { x0: R.piano.x - .43, x1: R.piano.x + .43, z0: R.piano.z + 1.0, z1: R.piano.z + 1.41 }; R.solids.push(R.pianoBench.sol); }
  R.loadPiano = gltf => { if (R.piano.m) return; const gr = R.piano.gr = buildGrand(gltf), g = add(gr.g, R.heavy); g.position.set(R.piano.x, FY, R.piano.z); g.rotation.y = R.piano.ry; R.piano.m = g;
    /* the new grand (Paul, 24 Dec) keeps the old one's keyboard to the millimetre, so the bench, the player and the shots are all measured from the same front line as before */
    g.updateMatrixWorld(true); const wb = new THREE.Box3().setFromObject(gltf.scene), front = R.piano.z + 1.175; Object.assign(R.piano.sol, { x0: wb.min.x, x1: wb.max.x, z0: wb.min.z, z1: front - .25 }); R.piano.front = front;
    R.pianoBench.position.z = front + .3 * R.piano.k + .06; Object.assign(R.pianoBench.sol, { x0: R.piano.x - .43 * R.piano.k, x1: R.piano.x + .43 * R.piano.k, z0: front + .12 * R.piano.k + .06, z1: front + .48 * R.piano.k + .06 });
    /* Paul's Raijin throw (JR, "Ink-stained treasures") as a big rug in front of the keys, cut out of its floorboards with the fringe kept; top edge towards the piano */
    if (!R.rug) { const t = new THREE.TextureLoader().load('tex/rug_raijin.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      R.rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3 * 857 / 720), new THREE.MeshStandardMaterial({ map: t, alphaTest: .45, roughness: .96, metalness: 0, envMapIntensity: .25, polygonOffset: true, polygonOffsetFactor: -2 })));
      R.rug.rotation.x = -Math.PI / 2; R.rug.position.set(R.piano.x, FY + .006, front + .95); R.rug.receiveShadow = true; } };
  R.loadStatue = (name, gltf) => { const st = R.statues[name]; if (!st || st.m) return; const m = gltf.scene, bb = new THREE.Box3().setFromObject(m), k = 2.9 / (bb.max.y - bb.min.y), ctr = bb.getCenter(new THREE.Vector3());
    m.scale.setScalar(k); m.position.set(-ctr.x * k, -bb.min.y * k, -ctr.z * k);
    m.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const t = o.material && o.material.map; o.material = new THREE.MeshStandardMaterial({ map: t, color: 0xffe2a0, metalness: .95, roughness: .28, envMapIntensity: 1.4 }); }); /* solid polished gold */
    const g = add(new THREE.Group(), R.heavy); g.add(m); g.position.set(st.x, FY + .55, st.z); g.rotation.y = st.ry; st.m = g; };

  // ---------- plants: palms and clipped bonsai in steel planters ----------
  const leafT = tex(128, 512, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#2f6b34'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 0); x.stroke(); for (let i = 0; i < 26; i++) { const y = H - i * 19; x.fillStyle = `hsl(${120 + (i % 3) * 6},45%,${26 + (i % 4) * 4}%)`; x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W * .1, y - 20, 0, y - 34 + i); x.lineTo(W / 2, y - 8); x.fill(); x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W * .9, y - 20, W, y - 34 + i); x.lineTo(W / 2, y - 8); x.fill(); } });
  leafT.colorSpace = THREE.SRGBColorSpace; const leafM = new THREE.MeshStandardMaterial({ map: leafT, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 });
  const planter = (x, z, w = .9) => { const p = add(new THREE.Mesh(new THREE.BoxGeometry(w, .6, w), dark)); p.position.set(x, FY + .3, z); const soil = add(new THREE.Mesh(new THREE.BoxGeometry(w - .1, .02, w - .1), new THREE.MeshStandardMaterial({ color: 0x1d140e, roughness: 1 }))); soil.position.set(x, FY + .6, z); solid(x, z, w, w); };
  const palm = (x, z, h = 2.2) => { planter(x, z); const g = add(new THREE.Group()); g.position.set(x, FY + .6, z); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, h, 8), new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: .9 })); tr.position.y = h / 2; g.add(tr);
    for (let i = 0; i < 11; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.45, 1.5, 1, 6), leafM); const fp = f.geometry.attributes.position; for (let k = 0; k < fp.count; k++) { const yy = fp.getY(k) + .75; fp.setZ(k, -yy * yy * .32); } f.geometry.translate(0, .75, 0); f.geometry.computeVertexNormals();
      f.position.y = h; f.rotation.order = 'YXZ'; f.rotation.y = i / 11 * Math.PI * 2 + rr(-.2, .2); f.rotation.x = -rr(.7, 1.25); g.add(f); } R.tick.push(t => { g.rotation.z = Math.sin(t * .9 + x) * .02; }); };
  const bush = (x, z) => { planter(x, z, 1.1); const m = new THREE.MeshStandardMaterial({ color: 0x2c5a2e, roughness: .85, flatShading: true }); for (let i = 0; i < 6; i++) { const s = add(new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.28, .42), 1), m)); s.position.set(x + rr(-.3, .3), FY + .85 + rr(0, .5), z + rr(-.3, .3)); } };
  palm(-4.2, -24.6); palm(16.2, -24.6, 2.5); palm(7.2, -33.1, 2.0); bush(12.9, -33.1); palm(3.2, -33.1, 2.3); bush(-3.9, -30.6); bush(-4.2, -26.8); palm(13.4, -21.8, 1.9);

  // ---------- dark glass curtain walls on the towers that crowd the deck, so it reads as a skyline, not a marble box ----------
  { const facade = (w, h, seed) => tex(512, 1024, (x, W, H) => { x.fillStyle = '#05080e'; x.fillRect(0, 0, W, H); const cw = W / Math.round(w / 1.6), ch = H / Math.round(h / 1.4);
      for (let yy = 0; yy < H; yy += ch) for (let xx = 0; xx < W; xx += cw) { const r = Math.abs(Math.sin(xx * 12.9898 + yy * 78.233 + seed) * 43758.5453) % 1; x.fillStyle = r > .86 ? `rgba(255,${200 + (r * 40 | 0)},150,${.5 + r * .4})` : r > .8 ? 'rgba(140,200,255,.45)' : `rgba(30,50,80,${.25 + r * .3})`; x.fillRect(xx + 2, yy + 2, cw - 4, ch - 4); }
      x.strokeStyle = 'rgba(120,130,150,.5)'; x.lineWidth = 2; for (let xx = 0; xx <= W; xx += cw) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, H); x.stroke(); } for (let yy = 0; yy <= H; yy += ch * 4) { x.fillStyle = 'rgba(90,100,120,.6)'; x.fillRect(0, yy, W, 4); } });
    const fm = (w, h, seed) => new THREE.MeshStandardMaterial({ map: facade(w, h, seed), emissive: 0xffffff, emissiveMap: null, roughness: .15, metalness: .6, envMapIntensity: 1.2 });
    const panel = (w, h, seed) => { const m = fm(w, h, seed); m.emissiveMap = m.map; m.emissiveIntensity = .9; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); };
    const back = add(panel(15.2, 29, 1.3)); back.position.set(-3.0, FY + 14.5 - .3, DECK.z0 - .36);
    /* Paul, 21 Dec: the bar's back wall in deep red tufted velvet, floor to 3.6 m, diamond buttoned, with a brass cap rail and a black skirting. Textures are generated (tex/velvet_c/n/r) and load with the marble; sheen gives the pile its soft bright edge */
    { const vw = 4.8 - (DECK.x0 - .2), vh = 3.6, vx = (4.8 + DECK.x0 - .2) / 2, vz = DECK.z0 - .31;
      const vm = R.velvetMat = new THREE.MeshPhysicalMaterial({ color: 0x8a0c16, roughness: .85, metalness: 0, sheen: 1, sheenRoughness: .42, sheenColor: new THREE.Color(1, .3, .34), envMapIntensity: .55 });
      const vel = add(new THREE.Mesh(new THREE.PlaneGeometry(vw, vh), vm)); vel.position.set(vx, FY + vh / 2, vz); vel.receiveShadow = true; R.velvetRep = [vw / .85, vh / .85];
      const brass = new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: 1, roughness: .28 });
      const cap = add(new THREE.Mesh(new THREE.BoxGeometry(vw + .04, .06, .09), brass)); cap.position.set(vx, FY + vh + .03, vz + .03);
      const skirt = add(new THREE.Mesh(new THREE.BoxGeometry(vw + .04, .16, .05), new THREE.MeshStandardMaterial({ color: 0x07070a, roughness: .35, metalness: .3 }))); skirt.position.set(vx, FY + .08, vz + .02); }
    const left = add(panel(13.2, 22.2, 7.1)); left.position.set(-7.94, FY + 11.1 - .1, (DECK.z0 - .4 - 20.9) / 2); left.rotation.y = Math.PI / 2;
    const leftS = add(panel(12.2, 22.2, 3.7)); leftS.position.set(-14, FY + 11.1 - .1, -20.94); }
  // ---------- the big screen on the tower face, steam from the vents, wall lights ----------
  { const t = tex(1024, 576, () => {}); const c = t.image, x = c.getContext('2d'); R.bill = { t, x, c };
    const bb = add(new THREE.Mesh(new THREE.PlaneGeometry(10.5, 5.9), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: new THREE.Color(1.4, 1.4, 1.4) }))); bb.position.set(-2.6, FY + 10.5, DECK.z0 - .2);
    const fr = add(new THREE.Mesh(new THREE.BoxGeometry(10.9, 6.3, .15), dark)); fr.position.set(-2.6, FY + 10.5, DECK.z0 - .3);
    R.tick.push(tt => { if ((tt * 20 | 0) === R.bill.f) return; R.bill.f = tt * 20 | 0; const W = c.width, H = c.height; const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#12002a'); gr.addColorStop(.5, `hsl(${310 + Math.sin(tt * .3) * 30},80%,30%)`); gr.addColorStop(1, '#001a2a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { x.strokeStyle = `hsla(${190 + i * 10},100%,65%,${.15 + .05 * (i % 3)})`; x.lineWidth = 6; x.beginPath(); const r = ((tt * 60 + i * 40) % 600); x.arc(W * .72, H * .55, r, 0, 6.283); x.stroke(); }
      x.fillStyle = '#fff'; x.font = '900 92px Orbitron, sans-serif'; x.shadowColor = '#ff4fd8'; x.shadowBlur = 30; x.fillText('ARASHI', 60, 230); x.font = '900 120px "Hiragino Mincho ProN","Noto Serif JP",serif'; x.fillText('嵐', 470, 236); x.font = '900 92px Orbitron, sans-serif'; x.shadowBlur = 0; x.font = '500 40px Orbitron, sans-serif'; x.fillStyle = '#9fe8ff'; x.fillText('ROOFTOP BAR · 屋上バー · OPEN', 64, 340);
      x.fillStyle = 'rgba(0,0,0,.25)'; for (let y = (tt * 30) % 4; y < H; y += 4) x.fillRect(0, y, W, 2); t.needsUpdate = true; }); }
  { const sm = tex(128, 128, (x, W, H) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
    const puffs = []; for (const [vx, vz] of [[5.6, DECK.z0 + .2], [11.6, DECK.z0 + .2], [-0.4, DECK.z0 + .1]]) { const vent = add(new THREE.Mesh(new THREE.BoxGeometry(.8, .3, .5), steel)); vent.position.set(vx, FY + .15, vz);
      const m = add(new THREE.Mesh(STEAM_GEO, new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: Math.random() * 50 }, uA: { value: .26 }, uSeed: { value: Math.random() * 10 } }]), vertexShader: STEAM_VS, fragmentShader: STEAM_FS, transparent: true, depthWrite: false, fog: true })));
      m.position.set(vx, FY + .28, vz + .1); m.scale.set(1.1, 1.5, 1); m.renderOrder = 5; puffs.push(m); }
    R.steam = puffs; R.tick.push(t => puffs.forEach(m => { m.material.uniforms.uT.value = t; })); } /* index.html turns them to the camera and fades them near it, as on the plaza */
  for (const x of [-3.6, 0.2, 6.0, 9.8]) { const s = add(new THREE.Mesh(new THREE.BoxGeometry(.12, .5, .08), neon(0xffc080, 1.6))); s.position.set(x, FY + 2.2, DECK.z0 - .3); }
  /* Paul, 23 Dec: light the bar like the films: each sconce throws a soft amber pool up and down the red velvet. Painted glow cards, added on top, so there are no extra lights to slow the deck down */
  { const pool = tex(256, 512, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(255,190,110,.95)'); g.addColorStop(.25, 'rgba(255,140,60,.5)'); g.addColorStop(.6, 'rgba(200,60,30,.14)'); g.addColorStop(1, 'rgba(120,20,10,0)'); x.save(); x.scale(1, 2); x.fillStyle = g; x.fillRect(0, 0, W, H / 2); x.restore(); });
    const pm = new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(.75, .75, .75) });
    for (const x of [-3.6, 0.2]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), pm)); m.position.set(x, FY + 2.15, DECK.z0 - .3 + .012); m.renderOrder = 3; }
    for (const x of [6.0, 9.8]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.9), pm)); m.position.set(x, FY + 2.15, DECK.z0 - .3 + .012); m.renderOrder = 3; } }
  { const amb = new THREE.PointLight(0xff4fd8, 5, 14, 1.8); /* night: low colour washes, the pool and the statues carry the light */ amb.position.set(10, FY + 3.5, -27); R.g.add(amb); R.lights.push(amb); const amb2 = new THREE.PointLight(0x40c8ff, 4, 14, 1.8); amb2.position.set(-2, FY + 3.5, -27); R.g.add(amb2); R.lights.push(amb2); }

  // ---------- the glass elevator: shaft, cab, doors at street level (facing the plaza) and on the roof (facing the deck) ----------
  const E = new THREE.Group(); E.position.set(LIFT.x, 0, LIFT.z); R.g.add(E); R.E = E;
  { const H = FY + 4.2;
    /* clear, reflective glass (Paul, 23 Dec: it read as a white tube): a faint smoky tint you see straight through head-on, turning into mirror-like reflection towards the edges (Fresnel), two-pass so the far wall reads as glass too */
    const shaftGlass = side => { const m = new THREE.MeshPhysicalMaterial({ color: 0x0e161c, metalness: 0, roughness: .015, transparent: true, opacity: 1, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: .02, side, depthWrite: false, specularIntensity: 1, ior: 2, fog: false /* fog painted over the glass turned it milky and hid what it reflects */ }); /* denser than real glass, so it reflects head-on as well as at the edges */
      m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float fr = pow(1. - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0., 1.), 2.6); gl_FragColor.a = clamp(.015 + .6 * fr + .8 * max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b) - .015, 0., .78);'); };
      m.customProgramCacheKey = () => 'shaftglass' + side; return m; };
    const shaftB = new THREE.Mesh(new THREE.CylinderGeometry(LIFT.r, LIFT.r, H, 48, 1, true), shaftGlass(THREE.BackSide)); shaftB.position.y = H / 2; shaftB.renderOrder = 1; E.add(shaftB);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(LIFT.r, LIFT.r, H, 48, 1, true), shaftGlass(THREE.FrontSide)); shaft.position.y = H / 2; shaft.renderOrder = 2; E.add(shaft); R.shaftMats = [shaftB.material, shaft.material]; R.shaftMeshes = [shaftB, shaft];
    for (let y = 0; y <= H; y += 4.4) { const band = new THREE.Mesh(new THREE.TorusGeometry(LIFT.r + .02, y === 0 ? .12 : .06, 8, 64), y === 0 ? steel : chrome); band.rotation.x = Math.PI / 2; band.position.y = y + (y === 0 ? .06 : 0); E.add(band); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; if (Math.abs(Math.sin(a)) > .93) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(.05, H, .05), steel); m.position.set(Math.cos(a) * (LIFT.r + .02), H / 2, Math.sin(a) * (LIFT.r + .02)); E.add(m); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(LIFT.r + .15, LIFT.r + .15, .35, 48), dark); cap.position.y = H + .17; E.add(cap); const capL = new THREE.Mesh(new THREE.TorusGeometry(LIFT.r + .16, .03, 6, 64), neon(0x40f4ff, 2.2)); capL.rotation.x = Math.PI / 2; capL.position.y = H; E.add(capL);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(LIFT.r + .25, LIFT.r + .3, .14, 48), dark); plinth.position.y = .07; E.add(plinth); }
  /* the cab: glass drum, chrome floor and ceiling with a ring light, a handrail */
  const cab = new THREE.Group(); E.add(cab); R.cab = cab;
  { const r = LIFT.r - .14; const floor = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .16, 48), chrome); floor.position.y = .08; cab.add(floor); floor.receiveShadow = true;
    /* a round Japanese rug, wall to wall (Paul, 26 Dec): tex/rug_lift.webp, drawn by tools/rug/make.py */
    { const t = new THREE.TextureLoader().load('tex/rug_lift.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const wool = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .6, roughness: 1, metalness: 0, envMapIntensity: .5 }), edge = new THREE.MeshStandardMaterial({ color: 0x8d6526, roughness: 1 });
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(r - .012, r - .006, .014, 64), [edge, wool, edge]); rug.position.y = .167; rug.rotation.y = Math.PI / 2; rug.receiveShadow = true; cab.add(rug); }
    const ceil = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .14, 48), dark); ceil.position.y = 2.86; cab.add(ceil); const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .7, .035, 8, 64), neon(0xfff2dc, 1.5)); ring.rotation.x = Math.PI / 2; ring.position.y = 2.78; cab.add(ring);
    const cabGlass = glassM.clone(); cabGlass.fog = false; cabGlass.opacity = .05; const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.7, 48, 1, true), cabGlass); wall.position.y = 1.45; cab.add(wall);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r - .08, .02, 6, 64, Math.PI * 1.1), chrome); rail.rotation.set(Math.PI / 2, 0, Math.PI * .45); rail.position.y = 1.0; cab.add(rail);
    const cl = new THREE.PointLight(0xfff0d8, 6, 4, 2); cl.position.y = 2.4; cab.add(cl); R.lights.push(cl); }
  /* door portals: a rounded steel arch with an orange neon line inside it, two sliding glass leaves, and a holo sign above */
  const portal = (y, face, label) => { const g = new THREE.Group(); g.position.set(0, y, 0); g.rotation.y = face; E.add(g); const z = LIFT.r + .05;
    const outer = rtShape(1.75, 2.95, .45), inner = rtShape(1.25, 2.55, .35); outer.holes.push(new THREE.Path(inner.getPoints(40)));
    const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: .22, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 16 }), new THREE.MeshStandardMaterial({ color: 0x2c2e35, metalness: .95, roughness: .22 }));
    fr.position.set(0, 1.47, z - .05); g.add(fr);
    const nl = rtShape(1.36, 2.66, .38).getPoints(60).map(p => new THREE.Vector3(p.x, p.y + 1.47, z + .2)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nl, true), 160, .025, 6, true), neon(0xffa040, 2.6)));
    const leafM = new THREE.MeshPhysicalMaterial({ color: 0xc8ecff, transparent: true, opacity: .28, roughness: .04, metalness: .1, envMapIntensity: 1.6, depthWrite: false });
    const leaves = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.62, 2.5, .03), leafM); m.position.set(s * .31, 1.3, z + .08); const e = new THREE.Mesh(new THREE.BoxGeometry(.03, 2.5, .05), chrome); e.position.x = -s * .3; m.add(e); g.add(m); return m; });
    const st = tex(512, 128, (x, W, H) => { x.fillStyle = 'rgba(4,16,24,.85)'; x.fillRect(0, 0, W, H); x.strokeStyle = '#7ff4ff'; x.lineWidth = 3; x.strokeRect(4, 4, W - 8, H - 8); x.fillStyle = '#bff8ff'; x.font = '700 30px Orbitron, sans-serif'; x.fillText(label[0], 22, 54); x.font = '500 26px "DotGothic16", sans-serif'; x.fillText(label[1], 22, 98);
      x.strokeStyle = '#ff5fd0'; x.lineWidth = 6; x.beginPath(); x.arc(W - 62, H / 2, 34, 0, 6.283); x.stroke(); x.fillStyle = '#ff5fd0'; x.font = '900 40px Orbitron, sans-serif'; x.fillText(label[2], W - 78, H / 2 + 14); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .42), new THREE.MeshBasicMaterial({ map: st, transparent: true, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) })); sign.position.set(0, 3.2, z + .25); g.add(sign);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(.32, .62), new THREE.MeshBasicMaterial({ map: st, transparent: true, toneMapped: false, color: new THREE.Color(1.2, 1.2, 1.2) })); side.position.set(1.12, 1.35, z + .1); g.add(side);
    return { g, leaves, open: 0, target: 0 }; };
  R.doors.ground = portal(0, 0, ['ARASHI ▲', '嵐 · 屋上バー · 52F', '↑']);
  R.doors.roof = portal(FY, Math.PI / 2, ['STREET LEVEL ▼', '地上 · 1F', '↓']); /* opens east onto the deck */
  R.doorTick = (t, dt) => { for (const d of Object.values(R.doors)) { d.open += (d.target - d.open) * Math.min(1, dt * 4); d.leaves[0].position.x = -.31 - d.open * .6; d.leaves[1].position.x = .31 + d.open * .6; } };
  { const br = new THREE.Mesh(new THREE.BoxGeometry(1.3, .3, 2.0), dark); br.position.set(LIFT.r + .55, FY - .15, 0); E.add(br); const bt = new THREE.Mesh(new THREE.BoxGeometry(1.3, .02, 2.0), deckMat); bt.position.set(LIFT.r + .55, FY + .005, 0); E.add(bt); }
  /* the shaft is solid on the roof except through its door */
  R.solids.push({ x0: LIFT.x - LIFT.r - .1, x1: LIFT.x + LIFT.r + .1, z0: LIFT.z - LIFT.r - .1, z1: LIFT.z + LIFT.r + .1, lift: true });

  /* Arashi logo, four places: gilded across the glass leaves of both lift doors (splits as they open), a gold inlay in the marble where Karen steps out, and on the pool floor */
  R.loadLogos = () => { if (R.logosAsked) return; R.logosAsked = true; const t = new THREE.TextureLoader().load('tex/arashi_mark.png'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const gold = (o = {}) => new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .04, depthWrite: false, metalness: .85, roughness: .28, color: 0xffffff, emissive: 0xffc870, emissiveMap: t, emissiveIntensity: .12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
    const half = (D, right) => { const g = new THREE.PlaneGeometry(D / 2, D), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * .5 + (right ? .5 : 0)); return g; };
    const onDoor = (door, D, y) => door.leaves.forEach((leaf, i) => { const right = i === 1, m = new THREE.Mesh(half(D, right), gold({ side: THREE.DoubleSide })); m.position.set(right ? D / 4 - .31 : .31 - D / 4, y - 1.3, .017); m.renderOrder = 3; leaf.add(m); });
    onDoor(R.doors.ground, .9, 1.55); onDoor(R.doors.roof, .9, 1.55);
    const flat = (D, x, y, z, turn, o) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(D, D), gold(o))); m.rotation.x = -Math.PI / 2; m.rotateZ(turn); m.position.set(x, y, z); m.renderOrder = 2; return m; };
    R.logoFloor = flat(1.6, LIFT.x + LIFT.r + 1.7, FY + .004, LIFT.z, -Math.PI / 2, { metalness: 1, roughness: .22, emissiveIntensity: .06 }); /* reads upright as she walks out east */
    R.logoPool = flat(1.6, (POOL.x0 + POOL.x1) / 2, FY - POOL.deep + .004, (POOL.zs + POOL.z1) / 2, Math.PI, /* gold inlay on the trench's glass floor */ { metalness: .6, roughness: .35, emissiveIntensity: .9 }); R.logoPool.renderOrder = -1; /* drawn before the water so the water tints it instead of hiding it */ }; /* top toward the plaza: reads from the deck */
  R.loadLogos();
  /* light you can see (look.js): a wide warm haze under the crown ring, the statues' up-lights raking through it, and the sconces' fans on the velvet. Painted, no lights added */
  { const L = [{ p: [2.6, FY + 3.42, -26], len: 3.3, r0: 3.3, r1: 4.5, sz: .62, c: 0xffa860, k: .10 }, { p: [2.6, FY + 3.1, -26], len: 2.0, r0: 1.2, r1: 1.7, c: 0xffa050, k: .16 }];
    for (const st of Object.values(R.statues)) for (const ox of [-.22, .22]) { const x = st.x + Math.sin(st.ry) * .62 + Math.cos(st.ry) * ox, z = st.z + Math.cos(st.ry) * .62 - Math.sin(st.ry) * ox; L.push({ p: [x, FY + .62, z], dir: [st.x + Math.cos(st.ry) * ox * .5 - x, 1.98, st.z - Math.sin(st.ry) * ox * .5 - z], len: 4.2, r0: .05, r1: 1.0, c: 0xffb050, k: .20 }); }
    R.air = lightShafts(L); R.g.add(R.air); }
  R.mirror = roomMirror([deckMat, R.barTopMat, R.barBodyMat, chrome], { a: [DECK.x0 - .5, FY - .05, DECK.z0 - .3], b: [DECK.x1 + 6, FY + 6.5, DECK.z1 + 9], c: [2.6, FY + 1.25, -23.0] });
  R.lit = true; R.setLit = on => { if (on) R.loadMarble(); if (R.lit === on) return; R.lit = on; R.lights.forEach(l => { l.visible = on; }); };
  R.update = (dt, t) => { R.t = t; R.doorTick(t, dt); if (R.lit) R.tick.forEach(f => f(t, dt)); };
  return R;
}
