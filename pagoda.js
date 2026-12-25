// THE TWIN PAGODA and the wall Rio walks up (Paul, 25 Dec). One pagoda stands at the end of the north avenue, its twin hangs from the lintel above it, and a strip of black and
// gold lacquer runs along the floor, curves up into a wall and curves again into the ceiling. Rio walks it: the strip is always the floor to her, so the city turns over instead.
// All of her movement on it is worked out in the strip's own plane: s is how far along it she is, z is across it, th is how far the world has turned (0 floor, -90 wall, -180 ceiling).
import * as THREE from 'three';
const AT = new THREE.Vector3(3.7, 0, 44), W = 25.8, XW = -5.2, R = 3.4, HZ = 3.0, PX = 5.2, PH = 11.6; /* ceiling height, wall, curve radius, half width of the strip, where the pagodas stand, how tall */
const XC = XW + R, ARC = R * Math.PI / 2, S1 = ARC, S2 = S1 + W - 2 * R, S3 = S2 + ARC, XEND = 9.5; /* 35% bigger (Paul, 25 Dec: they looked like toys), so the ceiling went up and the far posts out */
export function makePagoda(K) { /* K: scene, camera, player, state, cam, solids, loadModel(name), texURL, warmUp, W: the shared { on, up } flags, think, onStep */
  const F = K.flags, P = { built: false, shown: false, seen: false, s: 0, th: 0, thc: 0, max: S3 + 3.0, g: null, said: false, AT, W, dim: { XC, XW, R, S1, S2, S3, HZ, PX, PH } };
  /* a point on the strip: s along it -> local x, y and the turn */
  const on = s => { if (s <= 0) return [XC - s, 0, 0]; if (s < S1) { const a = s / R; return [XC - Math.sin(a) * R, R - Math.cos(a) * R, -a]; } if (s < S2) return [XW, R + s - S1, -Math.PI / 2]; if (s < S3) { const a = (s - S2) / R; return [XC - Math.cos(a) * R, W - R + Math.sin(a) * R, -Math.PI / 2 - a]; } return [XC + s - S3, W, -Math.PI]; };
  P.on = on;
  let okReady; P.ready = new Promise(r => { okReady = r; });
  P.build = async () => { if (P.built) return; P.built = true; const g = P.g = new THREE.Group(); g.position.copy(AT); g.visible = P.seen; K.scene.add(g);
    /* the lacquer: one ribbon with thickness, so its edges read from the side */
    const tx = await new THREE.TextureLoader().loadAsync(K.tex('pagoda_wall.webp')); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const path = []; for (let x = XC + 2.2; x > XC + .05; x -= .4) path.push([x, .02, 0]); for (let s = 0; s <= S3 + .001; s += s < S1 || s > S2 ? S1 / 28 : .5) path.push(on(Math.min(s, S3))); for (let x = XC + .4; x <= XEND; x += .5) path.push([x, W, -Math.PI]);
    const v = [], uv = [], ix = [], ev = [], ei = []; let L = 0; path.forEach((q, i) => { const lift = Math.min(.03, .004 + i * .004); if (i) L += Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]); const nx = -Math.sin(q[2]), ny = Math.cos(q[2]);
      for (const z of [-HZ, HZ]) { v.push(q[0] - nx * .0 + nx * lift * 0, q[1] + (q[2] === 0 ? lift * .3 : 0), z); uv.push(z < 0 ? 0 : 1, L / 10.4); ev.push(q[0], q[1], z, q[0] - nx * .22, q[1] - ny * .22, z); }
      if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); for (const o of [0, 2]) { const b = i * 4 + o; ei.push(b - 4, b - 3, b, b - 3, b + 1, b); } } });
    const geo = (p, u, x) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(x); q.computeVertexNormals(); return q; };
    okReady(); g.add(P.wall = new THREE.Mesh(geo(v, uv, ix), new THREE.MeshStandardMaterial({ map: tx, roughness: .26, metalness: .35, side: THREE.DoubleSide, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .3 })));
    const gold = new THREE.MeshStandardMaterial({ color: 0xc08a3a, metalness: .9, roughness: .35, side: THREE.DoubleSide, emissive: 0x5a3508, emissiveIntensity: .7 }); g.add(new THREE.Mesh(geo(ev, null, ei), gold));
    /* the timber frame that holds it all */
    const tm = new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: .8 }), bm = (x0, y0, z0, x1, y1, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), tm); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m); };
    bm(XW - .75, 0, -HZ - .3, XW - .23, W + .25, HZ + .3); for (const z of [-HZ - .5, HZ - .1]) { bm(XW - 1.3, W + .25, z, XEND + 1.3, W + 1.05, z + .6); bm(XEND - .1, 0, z, XEND + .6, W + .25, z + .6); } for (const x of [-3.4, 0, 3.4, 6.8]) bm(x, W + 1.05, -HZ - 1.4, x + .6, W + 1.55, HZ + 1.4);
    /* the pagoda, twice */
    const m = await K.loadModel('pagoda-model.txt'), b = new THREE.Box3().setFromObject(m), k = PH / (b.max.y - b.min.y); m.scale.multiplyScalar(k); m.position.set(-(b.min.x + b.max.x) / 2 * k + m.position.x * k * 0, -b.min.y * k, -(b.min.z + b.max.z) / 2 * k); m.updateMatrixWorld(true);
    m.traverse(o => { if (o.isMesh) { o.material.emissiveMap = o.material.map; o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveIntensity = .34; o.material.side = THREE.FrontSide; } });
    const A = new THREE.Group(); A.add(m); A.rotation.y = Math.PI; A.position.x = PX; const B = A.clone(); B.rotation.set(Math.PI, 0, 0); B.position.y = W; g.add(A, B); P.A = A; P.B = B;
    K.warmUp(g); };
  const half = 2.9; /* the pagoda's stone base */
  P.reveal = () => { P.seen = true; P.build(); P.g.visible = true; }; /* to look at only: show() is what opens it */
  P.show = () => { if (P.shown) return; P.build(); P.shown = true; P.g.visible = true; F.up = true; const X = AT.x, Z = AT.z;
    K.solids.push({ x0: X + PX - half, x1: X + PX + half, z0: Z - half, z1: Z + half }, { x0: X + XEND - .1, x1: X + XEND + .6, z0: Z - HZ - .5, z1: Z - HZ + .1 }, { x0: X + XEND - .1, x1: X + XEND + .6, z0: Z + HZ - .1, z1: Z + HZ + .5 }); };
  /* on the pavement: the strip is entered from its foot; its raised sides are solid */
  P.floor = p => { if (!P.shown || F.on) return; const x = p.x - AT.x, z = p.z - AT.z, r = .35; if (x > XC || Math.abs(z) > HZ + r || x < XW - 1.4) return;
    const x0 = P.lx === undefined ? x : P.lx, z0 = P.lz === undefined ? z : P.lz; if (x0 >= XC - .12 && Math.abs(z) < HZ - .1) { F.on = true; P.s = XC - x; P.z = z; return; } if (Math.abs(z0) >= HZ + r - .05 || Math.abs(z) > HZ - .5) p.z = AT.z + Math.sign(z || 1) * (HZ + r); else p.x = AT.x + XC; };
  P.remember = p => { P.lx = p.x - AT.x; P.lz = p.z - AT.z; };
  P.blocks = []; /* round things standing on the ceiling: { s, z, r } */
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ZA = new THREE.Vector3(0, 0, 1), YA = new THREE.Vector3(0, 1, 0);
  P.move = dt => { const st = K.state, v = st.speed * dt; P.s -= Math.sin(st.yaw) * v; P.z = THREE.MathUtils.clamp(P.z + Math.cos(st.yaw) * v, -HZ + .3, HZ - .3); P.s = Math.min(P.s, P.max);
    for (const b of P.blocks) { const ds = P.s - b.s, dz = P.z - b.z, d = Math.hypot(ds, dz); if (d < b.r && d > 1e-4) { P.s = b.s + ds / d * b.r; P.z = b.z + dz / d * b.r; } }
    if (P.s < 0) { F.on = false; K.player.position.set(AT.x + XC - P.s, 0, AT.z + P.z); K.player.rotation.set(0, st.yaw, 0); P.th = 0; P.lx = XC - P.s; P.lz = P.z; return; }
    P.put(); if (!P.said && P.s > 1.3) { P.said = true; K.think('wallwalk'); } };
  P.put = () => { const [x, y, th] = on(P.s); P.th = th; K.player.position.set(AT.x + x, y, AT.z + P.z); K.player.quaternion.copy(q1.setFromAxisAngle(ZA, th)).multiply(q2.setFromAxisAngle(YA, K.state.yaw)); };
  P.top = () => F.on && P.s > S3 - 1;
  /* the camera stays inside the curve: never through the lacquer, never inside a pagoda */
  const keep = (c, m) => { c.y = THREE.MathUtils.clamp(c.y, m, W - m); c.x = THREE.MathUtils.clamp(c.x, XW + m, XEND + 3); if (c.x < XC) { const cy = c.y < R ? R : c.y > W - R ? W - R : null; if (cy !== null) { const dx = c.x - XC, dy = c.y - cy, d = Math.hypot(dx, dy), lim = R - m; if (d > lim) { c.x = XC + dx / d * lim; c.y = cy + dy / d * lim; } } } return c; };
  const tiers = [[3.1, 0, 1.6], [4.1, 2.2, 4.9], [3.5, 4.9, 8.1], [1.6, 8.1, PH]];
  const hitBox = (o, d, h, y0, y1) => { let a = 0, b = 1; for (const [p, q, lo, hi] of [[o.x, d.x, PX - h, PX + h], [o.y, d.y, y0, y1], [o.z, d.z, -h, h]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) return 1; continue; } let u = (lo - p) / q, w = (hi - p) / q; if (u > w) [u, w] = [w, u]; a = Math.max(a, u); b = Math.min(b, w); if (a > b) return 1; } return a; };
  const up = new THREE.Vector3(), foc = new THREE.Vector3(), off = new THREE.Vector3(), cp = new THREE.Vector3(), lf = new THREE.Vector3(), prev = new THREE.Vector3(); let live = false;
  P.camera = dt => { const C = K.camera, c = K.cam; if (!P.shown || (!F.on && Math.abs(P.thc) < .004)) { if (live) { live = false; C.up.set(0, 1, 0); P.thc = 0; } return; }
    if (!live) { live = true; prev.copy(C.position); } P.thc += ((F.on ? P.th : 0) - P.thc) * (1 - Math.exp(-dt * 5)); q1.setFromAxisAngle(ZA, P.thc); up.set(0, 1, 0).applyQuaternion(q1); foc.copy(K.player.position).addScaledVector(up, 1.15); const D = Math.min(c.dist, 5.2);
    off.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)).multiplyScalar(D).applyQuaternion(q1); cp.copy(foc).add(off).sub(AT); keep(cp, .4); lf.copy(foc).sub(AT); off.copy(cp).sub(lf); let t = 1; for (const [h, a, b] of tiers) t = Math.min(t, hitBox(lf, off, h, a, b), hitBox(lf, off, h, W - b, W - a)); if (t < 1) cp.copy(lf).addScaledVector(off, Math.max(.22, t - .04)); cp.add(AT);
    prev.lerp(cp, 1 - Math.exp(-dt * 8)); C.position.copy(prev).sub(AT); keep(C.position, .3); C.position.add(AT); prev.copy(C.position); C.up.copy(up); C.lookAt(foc); };
  /* anywhere on it, for tests and for coming back from a film */
  P.goto = (s, z = 0) => { if (!P.shown) P.show(); F.on = s > 0; P.s = s; P.z = z; if (F.on) P.put(); P.thc = P.th; };
  P.world = (s, z, h = 0, out = new THREE.Vector3()) => { const [x, y, th] = on(s); return out.set(AT.x + x - Math.sin(th) * h, y + Math.cos(th) * h, AT.z + z); };
  return P; }
