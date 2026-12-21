// Retarget one clip between two humanoid rigs with Mixamo bone names but different bone axes.
// Each bone copies the source bone's world-space turn away from its rest pose, so arm and spine
// directions carry over even when the local axes differ (Meshy rig to a Mixamo-native rig).
// Hips translation is dropped: the game seats the character itself.
// usage: node tools/retarget.mjs target.glb clip-source.glb out.glb clipname
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [,, tgtPath, srcPath, out, clipName] = process.argv;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const T = await io.read(tgtPath), S = await io.read(srcPath);
const tr = T.getRoot(), sr = S.getRoot(), buf = tr.listBuffers()[0];

const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv = a => [-a[0], -a[1], -a[2], a[3]];
const qnorm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const slerp = (a, b, t) => { let d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]; if (d < 0) { b = b.map(v => -v); d = -d; }
  if (d > .9995) return qnorm(a.map((v, i) => v + (b[i] - v) * t)); const th = Math.acos(d), s = Math.sin(th);
  return a.map((v, i) => (v * Math.sin((1 - t) * th) + b[i] * Math.sin(t * th)) / s); };

const parentMap = root => { const m = new Map(); for (const n of root.listNodes()) for (const c of n.listChildren()) m.set(c, n); return m; };
const tP = parentMap(tr), sP = parentMap(sr);
const short = n => (n.getName() || '').replace(/^mixamorig\d*:/, '');
const sByName = new Map(sr.listNodes().map(n => [short(n), n]));

// source local rotations at time t
const sa = sr.listAnimations()[0];
const sTrack = new Map();
for (const ch of sa.listChannels()) if (ch.getTargetPath() === 'rotation') { const s = ch.getSampler(); sTrack.set(ch.getTargetNode(), { t: s.getInput().getArray(), v: s.getOutput().getArray() }); }
const sample = (n, t) => { const k = sTrack.get(n); if (!k) return n.getRotation(); const ts = k.t; let i = 0; while (i < ts.length - 1 && ts[i + 1] < t) i++;
  const a = Array.from(k.v.slice(i * 4, i * 4 + 4)); if (i >= ts.length - 1) return a; const b = Array.from(k.v.slice(i * 4 + 4, i * 4 + 8)); const u = Math.min(1, Math.max(0, (t - ts[i]) / (ts[i + 1] - ts[i] || 1))); return slerp(a, b, u); };
const worldRot = (n, P, local) => { let q = local(n), p = P.get(n); while (p) { q = qmul(local(p), q); p = P.get(p); } return q; };

const hips = [...sTrack.keys()].find(n => short(n) === 'Hips');
const times = Array.from(sTrack.get(hips).t);
const tBones = tr.listNodes().filter(n => sByName.has(short(n)) && /mixamorig/.test(n.getName()));
const restT = n => n.getRotation(), restS = n => n.getRotation();
const WtR = new Map(tBones.map(n => [n, worldRot(n, tP, restT)]));
const WsR = new Map(tBones.map(n => [n, worldRot(sByName.get(short(n)), sP, restS)]));

const outVals = new Map(tBones.map(n => [n, new Float32Array(times.length * 4)]));
times.forEach((t, fi) => {
  const local = new Map();
  const tLocal = n => local.has(n) ? local.get(n) : n.getRotation();
  // walk target bones parents-first so each parent's new world rotation is known
  const depth = n => { let d = 0, p = tP.get(n); while (p) { d++; p = tP.get(p); } return d; };
  for (const n of [...tBones].sort((a, b) => depth(a) - depth(b))) {
    const sn = sByName.get(short(n));
    const Ws = worldRot(sn, sP, m => sample(m, t));
    const Wt = qmul(qmul(Ws, qinv(WsR.get(n))), WtR.get(n));
    const p = tP.get(n), Wp = p ? worldRot(p, tP, tLocal) : [0, 0, 0, 1];
    const l = qnorm(qmul(qinv(Wp), Wt)); local.set(n, l); outVals.get(n).set(l, fi * 4); }
});
const anim = T.createAnimation(clipName);
const inp = T.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buf);
for (const n of tBones) { const o = T.createAccessor().setType('VEC4').setArray(outVals.get(n)).setBuffer(buf);
  const s = T.createAnimationSampler().setInput(inp).setOutput(o).setInterpolation('LINEAR'); anim.addSampler(s).addChannel(T.createAnimationChannel().setTargetNode(n).setTargetPath('rotation').setSampler(s)); }
await io.write(out, T);
console.log(clipName, tBones.length, 'bones,', times.length, 'frames,', times[times.length - 1].toFixed(2) + 's');
