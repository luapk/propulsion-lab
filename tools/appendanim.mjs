import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [,, basePath, out, ...pairs] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await MeshoptDecoder.ready;
const base = await io.read(basePath); const root = base.getRoot(), buf = root.listBuffers()[0];
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
for (const p of pairs) { const [name, file] = p.split('=');
  const src = await io.read(file); const sa = src.getRoot().listAnimations()[0]; const anim = base.createAnimation(name), cache = new Map();
  const cp = a => { if (!cache.has(a)) cache.set(a, base.createAccessor().setType(a.getType()).setArray(a.getArray().slice()).setBuffer(buf)); return cache.get(a); };
  let miss = 0;
  for (const ch of sa.listChannels()) { const tgt = byName.get(ch.getTargetNode().getName()); if (!tgt) { miss++; continue; } const s = ch.getSampler();
    const o = s.getOutput(); let arr = o.getArray().slice();
    if (/Hips/.test(tgt.getName()) && ch.getTargetPath() === 'translation') { for (let i = 0; i < arr.length; i += 3) { arr[i] = 0; arr[i + 2] = 0; } }
    const oo = base.createAccessor().setType(o.getType()).setArray(arr).setBuffer(buf);
    const ns = base.createAnimationSampler().setInput(cp(s.getInput())).setOutput(oo).setInterpolation(s.getInterpolation());
    anim.addSampler(ns).addChannel(base.createAnimationChannel().setTargetNode(tgt).setTargetPath(ch.getTargetPath()).setSampler(ns)); }
  console.log(name, 'missing channels', miss); }
await io.write(out, base);
console.log(root.listAnimations().map(a => `${a.getName()}(${a.listSamplers()[0].getInput().getMax([])[0].toFixed(2)}s)`).join(' '));
