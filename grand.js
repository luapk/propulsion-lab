// Keekeeoke's white grand (Paul, 24 Dec): the case is Meshy's, from four matched 4K stills; the melted keys and painted interior were cut out and rebuilt (tools/grand/).
// Everything is in the piano's own metres: keyboard towards +z, key tops at y .91, natural fronts at z 1.108, exactly where the previous piano had them.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const KEYTOP = .91, KEYFRONT = 1.108, KEYBACK = .911, KEYSPAN = 1.39;
const std = o => new THREE.MeshStandardMaterial(o), phys = o => new THREE.MeshPhysicalMaterial(o);
export function buildGrand(gltf) {
  const G = new THREE.Group(), M = {
    lacquer: phys({ color: 0xcfccc5, roughness: .14, clearcoat: 1, clearcoatRoughness: .02, ior: 2.1, envMapIntensity: 1.05 }),
    brass: std({ color: 0xd8a548, metalness: 1, roughness: .2, envMapIntensity: 1.6 }), gold: std({ color: 0xc69540, metalness: .92, roughness: .36, envMapIntensity: 1.5 }),
    board: phys({ color: 0x9a5a26, roughness: .42, clearcoat: .7, clearcoatRoughness: .12 }), walnut: phys({ color: 0x3a1a0e, roughness: .35, clearcoat: .9, clearcoatRoughness: .08 }),
    steel: std({ color: 0xd6dbe2, metalness: 1, roughness: .28, envMapIntensity: 1.6 }), copper: std({ color: 0xc8713c, metalness: 1, roughness: .34, envMapIntensity: 1.6 }),
    red: std({ color: 0x8a0f16, roughness: .95 }), black: phys({ color: 0x0c0c0f, roughness: .3, clearcoat: .8, clearcoatRoughness: .08 }), feltw: std({ color: 0xe6e0d2, roughness: .95 }) };
  gltf.scene.updateMatrixWorld(true); const ms = []; gltf.scene.traverse(o => { if (o.isMesh) ms.push(o); });
  for (const o of ms) { const n = o.material.name; o.material = M[n] || M.lacquer; o.castShadow = n === 'lacquer'; o.receiveShadow = true; } G.add(gltf.scene);
  /* 88 separate keys, A0 to C8, two draw calls */
  const W = KEYSPAN / 52, L = KEYFRONT - KEYBACK, ivory = phys({ color: 0xd8d3c5, roughness: .22, clearcoat: .9, clearcoatRoughness: .05, ior: 1.8, envMapIntensity: .95 }), ebony = phys({ color: 0x08080a, roughness: .3, clearcoat: 1, clearcoatRoughness: .06 });
  const wg = new RoundedBoxGeometry(W - .0012, .03, L, 3, .0024); wg.translate(0, -.015, L / 2);
  const bl = .134, bh = .0135, bg = new RoundedBoxGeometry(.0148, bh + .012, bl, 3, .0022); bg.translate(0, (bh - .012) / 2, bl / 2);
  { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.max(0, (p.getY(i) + .004) / (bh + .004)), z = p.getZ(i); p.setX(i, p.getX(i) * (1 - .26 * u)); if (z > bl * .8) p.setZ(i, z - u * .009); } bg.computeVertexNormals(); }
  const wm = new THREE.InstancedMesh(wg, ivory, 52), bm = new THREE.InstancedMesh(bg, ebony, 36), keys = [], NAMES = 'ABCDEFG', OFF = { A: .1, C: -.12, D: .12, F: -.14, G: 0 };
  let b = 0; for (let i = 0; i < 52; i++) { const x = (i + .5) * W - KEYSPAN / 2, n = NAMES[i % 7]; keys.push({ x, m: wm, i, d: 0, t: 0, w: true }); if (n in OFF && i < 51) keys.push({ x: x + W * (.5 + OFF[n]), m: bm, i: b++, d: 0, t: 0, w: false }); }
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const set = k => { q.setFromAxisAngle(X, k.d * .052); mt.compose(v.set(k.x, KEYTOP, KEYBACK), q, one); k.m.setMatrixAt(k.i, mt); };
  keys.forEach(set); for (const m of [wm, bm]) { m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(m); }
  /* a key goes down for as long as a finger holds it, and comes back up a little slower */
  const press = (x, hold = .2, black = false) => { let best = null, bd = .03; for (const k of keys) { if (k.w === black) continue; const d = Math.abs(k.x - x); if (d < bd) { bd = d; best = k; } } if (best) best.t = hold; };
  const tick = dt => { let w = false, bk = false; for (const k of keys) { const to = k.t > 0 ? 1 : 0; k.t -= dt; if (k.d === to) continue; k.d = to ? Math.min(1, k.d + dt * 16) : Math.max(0, k.d - dt * 9); set(k); if (k.w) w = true; else bk = true; } if (w) wm.instanceMatrix.needsUpdate = true; if (bk) bm.instanceMatrix.needsUpdate = true; };
  /* the lacquer mirrors what is really around it: a cube render of the bar taken once from the piano, one face a frame so it never hitches */
  const shiny = [M.lacquer, M.brass, M.gold, M.steel, M.copper, M.black, M.walnut, M.board, ivory, ebony]; let cc = null, rt = null, face = 0, hold = 45;
  const capture = (r, scene, hide = []) => { if (face > 6) return true; if (hold-- > 0) return false; /* let the bar's own materials settle first */ if (!cc) { rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); cc = new THREE.CubeCamera(.25, 160, rt); cc.coordinateSystem = r.coordinateSystem; cc.updateCoordinateSystem(); G.updateWorldMatrix(true, false); cc.position.set(0, 1.35, 0).applyMatrix4(G.matrixWorld); cc.updateMatrixWorld(true); }
    if (face < 6) { const sa = r.shadowMap.autoUpdate, was = [G, ...hide].map(o => [o, o.visible]), prt = r.getRenderTarget(), af = r.getActiveCubeFace(), am = r.getActiveMipmapLevel();  for (const [o] of was) o.visible = false;
      r.shadowMap.autoUpdate = false; const srt = r.setRenderTarget, fc = face; r.setRenderTarget = (t, f, m) => srt.call(r, t, t === rt && f === undefined ? fc : f, m); /* mirrors and glass in the scene hand the target back without its face, which put the bar on the wrong side of the cube */ try { r.setRenderTarget(rt, face); r.clear(); r.render(scene, cc.children[face]); } finally { r.setRenderTarget = srt; r.shadowMap.autoUpdate = sa; r.setRenderTarget(prt, af, am); for (const [o, vis] of was) o.visible = vis; } face++; return false; }
    face++; /* the marble under the piano is never black: if it is, the capture failed, and the bar's standing night reflections stay on */ const px = new Uint16Array(4 * 64); try { r.readRenderTargetPixels(rt, 124, 124, 8, 8, px, 3); } catch (e) {} let lit = 0; for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > 0) lit++; if (lit < 60) return true;
    rt.texture.needsPMREMUpdate = true; for (const m of shiny) { m.envMap = rt.texture; m.needsUpdate = true; } return true; };
  return { g: G, M, keys, press, tick, capture, env: () => rt };
}
/* his hands on her keys: the clip was made for another keyboard and hovered 5 to 10 cm above it, so each upper arm is turned a little after the mixer has run, and each fall of a hand puts keys down under its fingers */
export function handsOn(root) {
  const B = {}; root.traverse(o => { if (o.isBone) B[o.name] = o; }); const H = ['Left', 'Right'].map(s => ({ arm: B[`mixamorig${s}Arm`], tip: B[`mixamorig${s}HandMiddle4`], hand: B[`mixamorig${s}Hand`], raw: null, y: null, vy: 0, wait: 0 }));
  const p = new THREE.Vector3(), a = new THREE.Vector3(), wq = new THREE.Quaternion(), rq = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0, 0);
  const turn = (h, dy) => { h.arm.getWorldPosition(a); h.tip.getWorldPosition(p); const r = a.z - p.z; if (Math.abs(r) < .05) return; const th = Math.atan2(dy, r); h.arm.parent.getWorldQuaternion(wq); rq.setFromAxisAngle(ax, th); h.arm.quaternion.premultiply(wq.clone().invert().multiply(rq).multiply(wq)); h.arm.updateWorldMatrix(false, true); };
  return { H, undo() { for (const h of H) if (h.raw) h.arm.quaternion.copy(h.raw); }, apply(dt, floorY, dy, press, toX = x => x) { root.updateMatrixWorld(true); H.forEach((h, i) => { if (!h.arm || !h.tip) return; (h.raw = h.raw || new THREE.Quaternion()).copy(h.arm.quaternion); turn(h, dy[i]); h.tip.getWorldPosition(p); if (p.y < floorY) { turn(h, floorY - p.y); h.tip.getWorldPosition(p); }
    if (press && dt > 0) { const vy = h.y === null ? 0 : (p.y - h.y) / dt; h.wait -= dt; if (h.vy < -.04 && vy > h.vy * .4 && h.wait <= 0) { h.wait = .11; const n = 1 + (Math.random() * 3 | 0); for (let j = 0; j < n; j++) press(toX(p.x) + ((Math.random() * 5 | 0) - 2) * .027, .14 + Math.random() * .18, Math.random() < .22); } h.vy = vy; h.y = p.y; } }); } };
}
