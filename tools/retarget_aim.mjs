// Retarget clips between two quadruped rigs with different bone names, counts and rest poses,
// by aiming each mapped target bone along the matching source bone in world space, frame by frame.
// Made for Paul's new Meshy sphinx cat (generic Bone_NNN names, rigged sitting, facing -x) taking
// the old robot cat's clips (named bones, standing, facing +z). Bones with no mapped child keep
// their rest pose relative to their parent (toes, ears, head end).
// usage: node tools/retarget_aim.mjs target.glb source.glb out.glb map.json
import fs from 'fs';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [,, tgtPath, srcPath, out, mapPath] = process.argv;
const CFG = JSON.parse(fs.readFileSync(mapPath, 'utf8')); // { map: {targetName: sourceName}, yaw: degrees (source to target frame), root: targetRootName, hips: sourceHipsName, legs: [[t...],[s...]] }
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const T = await io.read(tgtPath), S = await io.read(srcPath), tr = T.getRoot(), sr = S.getRoot(), buf = tr.listBuffers()[0] || T.createBuffer();
const parents = root => { const m = new Map(); for (const n of root.listNodes()) for (const c of n.listChildren()) m.set(c, n); return m; };
const tP = parents(tr), sP = parents(sr), tBy = new Map(tr.listNodes().map(n => [n.getName(), n])), sBy = new Map(sr.listNodes().map(n => [n.getName(), n]));
const align = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(CFG.yaw || 0));
const V = a => new THREE.Vector3(...a), Q = a => new THREE.Quaternion(...a);

// sample a source node's local TRS at time t on one animation
const tracks = anim => { const m = new Map(); for (const ch of anim.listChannels()) { const s = ch.getSampler(), n = ch.getTargetNode(); if (!m.has(n)) m.set(n, {}); m.get(n)[ch.getTargetPath()] = { t: s.getInput().getArray(), v: s.getOutput().getArray() }; } return m; };
const samp = (k, t, size) => { const ts = k.t; let i = 0; while (i < ts.length - 1 && ts[i + 1] <= t) i++; const a = Array.from(k.v.slice(i * size, i * size + size)); if (i >= ts.length - 1) return a; const b = Array.from(k.v.slice((i + 1) * size, (i + 2) * size)), u = Math.min(1, Math.max(0, (t - ts[i]) / (ts[i + 1] - ts[i] || 1)));
  if (size === 4) return Q(a).slerp(Q(b), u).toArray(); return a.map((x, j) => x + (b[j] - x) * u); };
const sLocal = (n, tk, t) => { const k = tk.get(n) || {}; const p = k.translation ? samp(k.translation, t, 3) : n.getTranslation(), r = k.rotation ? samp(k.rotation, t, 4) : n.getRotation(), s = k.scale ? samp(k.scale, t, 3) : n.getScale();
  return new THREE.Matrix4().compose(V(p), Q(r), V(s)); };
const worldOf = (n, P, local, memo) => { if (memo.has(n)) return memo.get(n); const p = P.get(n), m = p ? worldOf(p, P, local, memo).clone().multiply(local(n)) : local(n); memo.set(n, m); return m; };
const pos = m => new THREE.Vector3().setFromMatrixPosition(m), rot = m => { const q = new THREE.Quaternion(); m.decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };

// mapped target joints, parents first; for each, the mapped target child that sets its direction
const tJ = Object.keys(CFG.map).map(k => tBy.get(k)).filter(Boolean);
const depth = n => { let d = 0, p = tP.get(n); while (p) { d++; p = tP.get(p); } return d; }; tJ.sort((a, b) => depth(a) - depth(b));
const aimChild = new Map(); for (const n of tJ) { const c = (CFG.aim && CFG.aim[n.getName()]) ? tBy.get(CFG.aim[n.getName()]) : n.listChildren().find(c => CFG.map[c.getName()]); if (c) aimChild.set(n, c); }
const tRestLocal = n => new THREE.Matrix4().compose(V(n.getTranslation()), Q(n.getRotation()), V(n.getScale()));
const tRestW = new Map(); for (const n of tr.listNodes()) worldOf(n, tP, tRestLocal, tRestW);
const sRestW = new Map(); for (const n of sr.listNodes()) worldOf(n, sP, n => new THREE.Matrix4().compose(V(n.getTranslation()), Q(n.getRotation()), V(n.getScale())), sRestW);
// leg length ratio sets how high the target's hips ride
const chainLen = (names, W, by) => names.slice(1).reduce((a, nm, i) => a + pos(W.get(by.get(nm))).distanceTo(pos(W.get(by.get(names[i])))), 0);
const ratio = CFG.legs ? chainLen(CFG.legs[0], tRestW, tBy) / chainLen(CFG.legs[1], sRestW, sBy) : 1;
const tGround = Math.min(...tr.listNodes().filter(n => /Bone|toe|foot/i.test(n.getName())).map(n => pos(tRestW.get(n)).y));
const sGround = Math.min(...sr.listNodes().filter(n => /toe|foot/i.test(n.getName())).map(n => pos(sRestW.get(n)).y));
const tRoot = tBy.get(CFG.root), sHips = sBy.get(CFG.hips);
console.log('leg ratio', ratio.toFixed(3), 'grounds', tGround.toFixed(3), sGround.toFixed(3));

for (const sa of sr.listAnimations()) { const tk = tracks(sa); let tmax = 0; for (const k of tk.values()) for (const p of Object.values(k)) tmax = Math.max(tmax, p.t[p.t.length - 1]);
  const fps = 30, nF = Math.max(2, Math.round(tmax * fps) + 1), times = Array.from({ length: nF }, (_, i) => Math.min(tmax, i / fps));
  const outR = new Map(tJ.map(n => [n, new Float32Array(nF * 4)])), outT = new Float32Array(nF * 3);
  const sHips0 = pos(sRestW.get(sHips));
  times.forEach((t, f) => { const sW = new Map(); const sl = n => sLocal(n, tk, t); const SP = nm => pos(worldOf(sBy.get(nm), sP, sl, sW));
    const loc = new Map(); const tl = n => loc.has(n) ? loc.get(n) : tRestLocal(n); const tW = new Map();
    // the root: hips height from the source, scaled by leg length; sway in x/z scaled too
    { const h = SP(CFG.hips), d = h.clone().sub(sHips0).multiplyScalar(ratio).applyQuaternion(align); const w0 = pos(tRestW.get(tRoot)); const want = new THREE.Vector3(w0.x + d.x, tGround + (h.y - sGround) * ratio, w0.z + d.z);
      const pw = tP.get(tRoot) ? worldOf(tP.get(tRoot), tP, tl, tW) : new THREE.Matrix4(); const lp = want.clone().applyMatrix4(pw.clone().invert()); const m = tRestLocal(tRoot); m.setPosition(lp); loc.set(tRoot, m); outT.set(lp.toArray(), f * 3); tW.clear(); }
    for (const n of tJ) { const c = aimChild.get(n); let lq = Q(n.getRotation());
      if (c) { const pw = tP.get(n) ? worldOf(tP.get(n), tP, tl, tW) : new THREE.Matrix4(), pq = rot(pw);
        const curW = pq.clone().multiply(Q(n.getRotation())); const off = pos(worldOf(c, tP, tl, tW)).sub(pos(worldOf(n, tP, tl, tW))).normalize(); tW.clear(); /* world positions, so the aim bone needn't be a direct child */
        const dS = SP(CFG.map[c.getName()]).sub(SP(CFG.map[n.getName()])).applyQuaternion(align); if (CFG.flat && CFG.flat[n.getName()] !== undefined) dS.y *= CFG.flat[n.getName()]; if (CFG.vert && CFG.vert[n.getName()] !== undefined) { dS.x *= CFG.vert[n.getName()]; dS.z *= CFG.vert[n.getName()]; } dS.normalize(); /* vert: scale the level part, to stand a leg bone straighter */ /* flat: scale the vertical part of a spine bone's direction, to take the arch out */
        if (off.lengthSq() > 0 && dS.lengthSq() > 0) { const qa = new THREE.Quaternion().setFromUnitVectors(off, dS); lq = pq.clone().invert().multiply(qa.multiply(curW)).normalize(); } }
      const m = tRestLocal(n); m.compose(n === tRoot ? new THREE.Vector3().fromArray(outT, f * 3) : V(n.getTranslation()), lq, V(n.getScale())); loc.set(n, m); tW.clear(); outR.get(n).set(lq.toArray(), f * 4); }
    /* ground: lift or drop the whole cat so its lowest foot is on the floor this frame */
    if (CFG.ground) { const low = Math.min(...CFG.ground.map(nm => pos(worldOf(tBy.get(nm), tP, tl, tW)).y)); tW.clear(); const dy = tGround - low;
      const pw = tP.get(tRoot) ? worldOf(tP.get(tRoot), tP, tl, tW) : new THREE.Matrix4(); tW.clear(); const wp = new THREE.Vector3().fromArray(outT, f * 3).applyMatrix4(pw); wp.y += dy; const lp = wp.applyMatrix4(pw.clone().invert()); outT.set(lp.toArray(), f * 3); } });
  const anim = T.createAnimation(sa.getName()), inp = T.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buf);
  for (const n of tJ) { const o = T.createAccessor().setType('VEC4').setArray(outR.get(n)).setBuffer(buf), s = T.createAnimationSampler().setInput(inp).setOutput(o).setInterpolation('LINEAR'); anim.addSampler(s).addChannel(T.createAnimationChannel().setTargetNode(n).setTargetPath('rotation').setSampler(s)); }
  { const o = T.createAccessor().setType('VEC3').setArray(outT).setBuffer(buf), s = T.createAnimationSampler().setInput(inp).setOutput(o).setInterpolation('LINEAR'); anim.addSampler(s).addChannel(T.createAnimationChannel().setTargetNode(tRoot).setTargetPath('translation').setSampler(s)); }
  console.log(sa.getName(), nF, 'frames', tmax.toFixed(2) + 's'); }
await io.write(out, T);
