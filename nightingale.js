// THE NIGHTINGALE in Madame Philomel's cage (Paul, 25 Dec). Meshy rigs people and four-legged animals only, so the bird gets its own small skeleton here:
// body, head, jaw, throat, tail and two wings, weighted by position on the model (beak towards +z, about 1.9 long). The behaviour is written, not baked:
// quick head turns that snap and hold, song in phrases with a working beak and throat, breathing, tail flicks, a wing shuffle and the odd hop round on the perch.
import * as THREE from 'three';
const S = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export function rigNightingale(src) {
  let m0; src.traverse(o => { if (o.isMesh && !m0) m0 = o; }); src.updateMatrixWorld(true); const geo = m0.geometry.clone().applyMatrix4(m0.matrixWorld), P = geo.attributes.position, n = P.count;
  const B = {}, list = []; const bone = (k, x, y, z, par) => { const b = new THREE.Bone(); b.name = k; b.userData.at = new THREE.Vector3(x, y, z); if (par) { b.position.copy(b.userData.at).sub(B[par].userData.at); B[par].add(b); } else b.position.copy(b.userData.at); B[k] = b; b.userData.i = list.length; list.push(b); return b; };
  bone('root', 0, -.70, .25); bone('body', 0, -.22, .16, 'root'); bone('head', 0, .30, .40, 'body'); bone('jaw', 0, .515, .66, 'head'); bone('throat', 0, .33, .58, 'head'); bone('tail', 0, -.20, -.36, 'body'); bone('wingL', .27, .22, .26, 'body'); bone('wingR', -.27, .22, .26, 'body');
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = {};
    const leg = S(-.30, -.42, y) * S(-.12, .0, z), head = S(.16, .42, y + (z - .4) * .35) * S(.12, .34, z), tail = S(-.30, -.46, z), ax = Math.abs(x), wing = S(.20, .30, ax) * S(-.42, -.2, z) * S(.46, .30, z) * S(-.2, -.05, y) * (1 - head);
    w.root = leg; const r1 = 1 - leg; w.tail = r1 * tail; const r2 = r1 * (1 - tail); w.head = r2 * head; const r3 = r2 * (1 - head); w[x > 0 ? 'wingL' : 'wingR'] = r3 * wing; w.body = r3 * (1 - wing);
    if (w.head > 0) { const j = S(.66, .72, z) * S(.545, .525, y), t = (1 - j) * S(.30, 0, Math.hypot(x, y - .30, z - .60)) * .8; w.jaw = w.head * j; w.throat = w.head * t; w.head *= 1 - j - t; }
    Object.entries(w).filter(e => e[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([k, q], j, all) => { const T = all.reduce((s, e) => s + e[1], 0); si[i * 4 + j] = B[k].userData.i; sw[i * 4 + j] = q / T; }); }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(geo, m0.material); mesh.add(B.root); mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false; mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh); mesh.position.set(0, .71, -.25); /* origin under the feet */
  let seed = 5; const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = seed / 2147483647; return b === undefined ? u * a : a + u * (b - a); };
  const K = { t: 0, yaw: 0, pit: 0, rol: 0, ty: 0, tp: 0, tr: 0, next: .3, song: 0, songT: 1.2, phrase: 0, tail: 0, wing: 0, wingT: 3, hop: 0, hopT: 5, face: 0, faceTo: 0, look: null };
  g.userData = { B, K, tick(dt) { K.t += dt; const t = K.t;
    /* the head: a snap of about a tenth of a second, then dead still until the next */
    K.next -= dt; if (K.next < 0) { const sing = K.song > 0; K.ty = sing ? R(-.25, .25) : R(-1.15, 1.15); K.tp = sing ? R(-.5, -.28) : R(-.22, .3); K.tr = sing ? 0 : R() < .3 ? R(-.55, .55) : R(-.08, .08); if (K.look !== null && R() < .5 && !sing) { K.ty = K.look; K.tp = .05; } K.next = sing ? R(.5, 1.1) : R(.25, 1.5); }
    const s = 1 - Math.exp(-dt * 26); K.yaw += (K.ty - K.yaw) * s; K.pit += (K.tp - K.pit) * s; K.rol += (K.tr - K.rol) * s;
    /* the song: phrases of slow whistles or fast trills, with rests between */
    K.songT -= dt; if (K.songT < 0) { if (K.song > 0) { K.song = 0; K.songT = R(1.2, 2.8); K.tail = 1; } else { K.song = 1; K.phrase = R() < .5 ? R(3.2, 5) : R(11, 15); K.songT = R(1.5, 3); K.next = 0; } }
    const v = K.song ? Math.max(0, Math.sin(t * K.phrase * Math.PI)) : 0; K.v = (K.v || 0) + (v - (K.v || 0)) * (1 - Math.exp(-dt * 40)); const sg = K.sg = (K.sg || 0) + (K.song - (K.sg || 0)) * (1 - Math.exp(-dt * 8));
    K.tail *= Math.exp(-dt * 5); if (R() < dt * .35) K.tail = 1; K.wingT -= dt; if (K.wingT < 0) { K.wing = 1; K.wingT = R(3.5, 8); } K.wing = Math.max(0, K.wing - dt * 2.4);
    K.hopT -= dt; if (K.hopT < 0) { K.hop = 1; K.faceTo = R(-.7, .7); K.hopT = R(4.5, 9); } if (K.hop > 0) { K.hop = Math.max(0, K.hop - dt * 5); K.face += (K.faceTo - K.face) * Math.min(1, dt * 14); }
    const br = Math.sin(t * 5.2) * .5 + .5, hp = Math.sin(K.hop * Math.PI);
    B.root.position.y = -.70 + hp * .16; B.root.rotation.y = K.face; B.body.rotation.x = -.16 * sg - .02 * K.v + .10 * hp; B.body.scale.set(1 + .018 * br + .03 * sg * K.v, 1 + .012 * br, 1 + .012 * br + .02 * K.v * sg);
    B.head.rotation.set(K.pit - B.body.rotation.x * .5, K.yaw, K.rol, 'YXZ'); B.jaw.rotation.x = -.40 + .62 * K.v; /* the model was made with its beak open: -.4 shuts it */ B.throat.scale.setScalar(1 + .10 * sg + .20 * K.v * sg);
    B.tail.rotation.x = -.10 * sg + .30 * Math.sin(Math.min(1, K.tail) * Math.PI) * K.tail + .015 * Math.sin(t * 1.7); const wg = Math.sin(K.wing * Math.PI * 3) * K.wing; B.wingL.rotation.set(0, 0, .22 * wg); B.wingR.rotation.set(0, 0, -.22 * wg); } };
  return g; }
