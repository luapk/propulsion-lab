/* A frame is one flat array: 33 body points (x, y, z, how sure) and then, if they were seen, the face (which way is across, which way is up, how sure: from 132) and each hand (which way the fingers point, across the knuckles
   from little finger to first, two bends for each of five fingers thumb first, how sure: from 139 and 156). Directions are as the camera sees them: x right, y down, z away. */
export const HEAD = 132, HAND = { Left: 139, Right: 156 }, SIZE = 173;
/* The motion lab's solver (Paul, 27 Dec): turns MediaPipe's 33 body points (metres, x to the image's right, y down, z away from the camera) into bone rotations for any character on the Mixamo skeleton.
   makeSolver(THREE, model) must be called before any animation has moved the model. solve(points, opts) poses it; points is a flat array of 33 x [x, y, z, visibility].
   opts: { whole: legs and hips too, neutral: a correction from neutralOf(), k: how far to go from the current pose (1 = all the way) } */
export const NAMES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
export const makeSolver = (THREE, model, fingers = null) => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), B = {}, W = {}, D = {}, dirR = {}, ID = Q();
  model.traverse(o => { const n = o.name.replace(/^mixamorig:?/, ''); if (NAMES.includes(n) || /HandMiddle4$|ToeBase$/.test(n)) B[n] = o; });
  const holder = model.parent; model.updateWorldMatrix(true, true); const rootQ = model.getWorldQuaternion(Q()).invert(), rootP = model.getWorldPosition(V());
  const at = n => B[n].getWorldPosition(V()).sub(rootP).applyQuaternion(rootQ);
  for (const n in B) { W[n] = B[n].getWorldQuaternion(Q()).premultiply(rootQ); D[n] = Q(); }
  const link = (a, b) => { if (B[a] && B[b]) dirR[a] = at(b).sub(at(a)).normalize(); };
  for (const s of ['Left', 'Right']) { link(s + 'Arm', s + 'ForeArm'); link(s + 'ForeArm', s + 'Hand'); link(s + 'Hand', s + 'HandMiddle4'); link(s + 'UpLeg', s + 'Leg'); link(s + 'Leg', s + 'Foot'); link(s + 'Foot', s + 'ToeBase'); }
  const hipsY0 = at('Hips').y, footY0 = Math.min(at('LeftFoot').y, at('RightFoot').y), legLen = hipsY0 - footY0, hipsP0 = B.Hips.position.clone();
  const basis = (x, y) => { const X = x.clone().normalize(), Z = V().crossVectors(X, y).normalize(), Y = V().crossVectors(Z, X); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
  /* at rest the palm faces down and the thumb points forwards */
  const palmR = {}; for (const s of ['Left', 'Right']) if (dirR[s + 'Hand']) palmR[s] = basis(dirR[s + 'Hand'], V().crossVectors(V(0, 0, 1), dirR[s + 'Hand']));
  const pt = (l, i) => V(l[i * 4], -l[i * 4 + 1], -l[i * 4 + 2]), vis = (l, ...ids) => Math.min(...ids.map(i => l[i * 4 + 3])), mid = (a, b) => a.clone().add(b).multiplyScalar(.5), ramp = v => Math.max(0, Math.min(1, (v - .35) / .3));
  const swing = (rest, base, dir) => { const from = rest.clone().applyQuaternion(base); return Q().setFromUnitVectors(from, dir).multiply(base); };
  const v3 = (l, i) => V(l[i], -l[i + 1], -l[i + 2]), sure = (l, i) => l.length > i ? l[i] || 0 : 0;
  const frames = l => { const ls = pt(l, 11), rs = pt(l, 12), lh = pt(l, 23), rh = pt(l, 24), hipsSeen = ramp(vis(l, 23, 24)), up = mid(ls, rs).sub(mid(lh, rh)).normalize().lerp(V(0, 1, 0), 1 - hipsSeen).normalize();
    const le = pt(l, 7), re = pt(l, 8), fwd = pt(l, 0).sub(mid(le, re)).normalize(), ex = le.clone().sub(re);
    let head = basis(ex, V().crossVectors(fwd, ex)).multiply(Q().setFromAxisAngle(V(1, 0, 0), .08)); const fk = Math.min(1, sure(l, HEAD + 6) * 1.6); if (fk > .02) head = head.slerp(basis(v3(l, HEAD), v3(l, HEAD + 3)), fk); /* the face, when it can be seen, is far steadier than nose and ears */
    return { torso: basis(ls.clone().sub(rs), up), hips: basis(lh.clone().sub(rh), up.clone().lerp(V(0, 1, 0), .5)), head, faceK: fk }; };
  /* "this is me standing straight": what the camera sees then becomes upright and facing front */
  const neutralOf = l => { const f = frames(l); return { torso: f.torso.clone().invert().toArray(), hips: f.hips.clone().invert().toArray(), head: f.head.clone().invert().toArray() }; };
  const solve = (l, { whole = false, neutral = null, k = 1 } = {}) => {
    const f = frames(l); let tilt = null; if (neutral) { tilt = Q().fromArray(neutral.torso); for (const n of ['torso', 'hips', 'head']) f[n].multiply(Q().fromArray(neutral[n])); /* the correction is made in the body's own frame */ }
    const headK = Math.max(f.faceK, ramp(vis(l, 0, 7, 8))), hips = whole ? f.hips : Q().slerp(f.torso, .12), T = f.torso, H = T.clone().slerp(f.head, headK);
    D.Hips.copy(hips); D.Spine.copy(hips).slerp(T, .34); D.Spine1.copy(hips).slerp(T, .67); D.Spine2.copy(T); D.Neck.copy(T).slerp(H, .4); D.Head.copy(H);
    for (const [s, sg, sh, el, wr, ix, pk, hp, kn, an, toe] of [['Left', 1, 11, 13, 15, 19, 17, 23, 25, 27, 31], ['Right', -1, 12, 14, 16, 20, 18, 24, 26, 28, 32]]) {
      const A = s + 'Arm', F = s + 'ForeArm', Hn = s + 'Hand'; D[s + 'Shoulder'].copy(T); const S = pt(l, sh), E = pt(l, el), R = pt(l, wr), handK = Math.min(1, sure(l, HAND[s] + 16) * 1.6), foreK = Math.max(ramp(vis(l, wr)) * Math.max(.4, ramp(vis(l, el))), handK), armK = Math.max(ramp(vis(l, el)), foreK); /* a hand in plain view says where the arm is, even with the elbow out of shot */
      const down = V(sg * .16, -1, .04).normalize().applyQuaternion(T), d1 = E.clone().sub(S).normalize(), d2 = R.clone().sub(E).normalize(); d1.lerpVectors(down, d1, armK).normalize(); d2.lerpVectors(V(sg * .05, -1, .14).normalize().applyQuaternion(T), d2, foreK).normalize();
      D[A].copy(swing(dirR[A], T, d1)); D[F].copy(swing(dirR[F], D[A], d2));
      const hi = HAND[s], hk = Math.min(1, sure(l, hi + 16) * 1.6), hd = mid(pt(l, ix), pt(l, pk)).sub(R).normalize(), ac = pt(l, ix).sub(pt(l, pk)).normalize(), seen = Math.max(hk, Math.min(foreK, ramp(vis(l, ix, pk))));
      if (hk > .02) { hd.lerp(v3(l, hi), hk).normalize(); ac.lerp(v3(l, hi + 3), hk); }
      if (fingers && fingers[s]) { const C = []; for (let q = 0; q < 5; q++) { const a = hk * sure(l, hi + 6 + q * 2), b = hk * sure(l, hi + 7 + q * 2), idle = 1 - hk; C.push(q ? [a + idle * .22, b + idle * .3, b * .62 + idle * .15] : [a * .5 + idle * .1, a * .5 + idle * .1, b + idle * .12]); } fingers[s].curl(C); }
      if (palmR[s] && seen > 0 && ac.lengthSq() > 1e-6) { if (hd.dot(d2) < -.1) hd.lerp(d2, .6).normalize(); /* wrists don't fold right back: that's a bad reading */
        const hand = basis(hd, V().crossVectors(ac.normalize(), hd)).multiply(palmR[s].clone().invert()), rel = hand.clone().multiply(D[F].clone().invert()), tw = 2 * Math.atan2(rel.x * d2.x + rel.y * d2.y + rel.z * d2.z, rel.w); let a = Math.atan2(Math.sin(tw), Math.cos(tw)); a = Math.max(-2, Math.min(2, a));
        D[F].premultiply(Q().setFromAxisAngle(d2, a * .6 * seen)); D[Hn].copy(D[F]).slerp(hand, seen); } else D[Hn].copy(D[F]);
      if (whole) { const U = s + 'UpLeg', L = s + 'Leg', Ft = s + 'Foot', HP = pt(l, hp), KN = pt(l, kn), AN = pt(l, an), TO = pt(l, toe), kK = ramp(vis(l, kn)), aK = Math.min(kK, ramp(vis(l, an))); const dn = V(sg * .05, -1, 0).normalize().applyQuaternion(hips);
        const u = KN.sub(HP).normalize(), w = AN.clone().sub(pt(l, kn)).normalize(); u.lerpVectors(dn, u, kK).normalize(); w.lerpVectors(dn, w, aK).normalize(); D[U].copy(swing(dirR[U], hips, u)); D[L].copy(swing(dirR[L], D[U], w));
        const ft = TO.sub(AN).normalize(), flat = dirR[Ft].clone().applyQuaternion(hips); ft.lerpVectors(flat, ft, Math.min(aK, ramp(vis(l, toe)))).normalize(); D[Ft].copy(swing(dirR[Ft], hips, ft)); } }
    /* world turns back to each bone's own frame, parents first */
    const list = NAMES.filter(n => B[n] && (whole || !/Leg|Foot/.test(n))); const done = {};
    const worldOf = o => { const n = o && o.name.replace(/^mixamorig:?/, ''); if (done[n]) return done[n].clone(); if (!o || o === model) return ID.clone(); return worldOf(o.parent).multiply(o.quaternion); };
    for (const n of list) { const w = D[n].clone().multiply(W[n]), p = worldOf(B[n].parent), q = p.clone().invert().multiply(w); if (k >= 1) B[n].quaternion.copy(q); else B[n].quaternion.slerp(q, k); done[n] = p.multiply(B[n].quaternion); }
    B.Hips.position.copy(hipsP0); if (whole) { model.updateWorldMatrix(true, true); const low = Math.min(at('LeftFoot').y, at('RightFoot').y) - footY0; const up = V(0, -low, 0); /* keep the lower foot on the floor */
      const pq = B.Hips.parent.getWorldQuaternion(Q()).premultiply(rootQ).invert(), sc = B.Hips.parent.getWorldScale(V()); up.applyQuaternion(pq).divide(sc); B.Hips.position.add(up); } };
  return { solve, neutralOf, bones: B, names: NAMES.filter(n => B[n]), rest: () => { for (const n of NAMES) if (B[n]) { const p = B[n].parent.getWorldQuaternion(Q()).premultiply(rootQ).invert(); } }, legLen }; };
/* frames recorded at odd moments -> an even 30 a second between t0 and t1, smoothed over about `sm` seconds; points it can't see lean on their neighbours in time */
/* a hand or face lost for a moment (up to 0.8 s) is held where it was last seen, or where it next turns up */
const bridge = raw => { if (raw[0].w.length <= 132) return raw; const R = raw.map(f => ({ t: f.t, w: Float32Array.from(f.w) })); for (const [o, m] of [[132, 6], [139, 16], [156, 16]]) for (let i = 0; i < raw.length; i++) { if (raw[i].w[o + m]) continue; let b = -1, bd = .8; for (let j = i - 1; j >= 0 && raw[i].t - raw[j].t < bd; j--) if (raw[j].w[o + m]) { b = j; bd = raw[i].t - raw[j].t; break; } for (let j = i + 1; j < raw.length && raw[j].t - raw[i].t < bd; j++) if (raw[j].w[o + m]) { b = j; break; } if (b >= 0) for (let c = 0; c <= m; c++) R[i].w[o + c] = raw[b].w[o + c]; } return R; };
export const resample = (raw, t0, t1, sm = .08, fps = 30) => { raw = bridge(raw); const n = Math.max(2, Math.round((t1 - t0) * fps)), out = [], L = raw[0].w.length, X = L > 132 ? [[132, 6], [139, 16], [156, 16]] : []; let a = 0;
  for (let i = 0; i < n; i++) { const t = t0 + i / fps, w = Math.max(sm, .001), r = new Float32Array(L), ws = new Float32Array(33), xs = X.map(() => 0); let vw = 0; while (a < raw.length && raw[a].t < t - w * 3) a++;
    for (let j = a; j < raw.length && raw[j].t <= t + w * 3; j++) { const g = Math.exp(-.5 * ((raw[j].t - t) / w) ** 2); vw += g; for (let p = 0; p < 33; p++) { const v = raw[j].w[p * 4 + 3], k = g * (.02 + v * v); ws[p] += k; for (let c = 0; c < 3; c++) r[p * 4 + c] += raw[j].w[p * 4 + c] * k; r[p * 4 + 3] += v * g; } X.forEach(([o, m], q) => { const c = raw[j].w[o + m], k = g * c * c; xs[q] += k; for (let i = 0; i < m; i++) r[o + i] += raw[j].w[o + i] * k; r[o + m] += c * g; }); }
    if (!vw) { let b = 0, bd = 1e9; raw.forEach((f, j) => { const d = Math.abs(f.t - t); if (d < bd) { bd = d; b = j; } }); out.push(Float32Array.from(raw[b].w)); continue; }
    for (let p = 0; p < 33; p++) { for (let c = 0; c < 3; c++) r[p * 4 + c] /= ws[p]; r[p * 4 + 3] /= vw; } X.forEach(([o, m], q) => { r[o + m] /= vw; if (xs[q] > 1e-9) for (let i = 0; i < m; i++) r[o + i] /= xs[q]; else r[o + m] = 0; }); out.push(r); } return out; };
/* a loop that joins: the last `s` seconds lean over to the first frames */
export const loopify = (fr, s = .5, fps = 30) => { const m = Math.min(Math.round(s * fps), fr.length >> 2), n = fr.length - m, out = fr.slice(0, n).map(f => Float32Array.from(f)); for (let i = 0; i < m; i++) { const k = .5 - .5 * Math.cos(Math.PI * (i + 1) / (m + 1)), a = fr[n + i]; for (let j = 0; j < a.length; j++) out[i][j] = a[j] * (1 - k) + out[i][j] * k; } return out; };
