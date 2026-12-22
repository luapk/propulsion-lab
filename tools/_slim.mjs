import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, quantize, weld, dedup, prune } from '@gltf-transform/functions'; import { MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
for (const f of process.argv.slice(2)) { const d = await io.read(f); const m=d.getRoot().listMeshes()[0].listPrimitives()[0]; console.log(f,'verts',m.getAttribute('POSITION').getCount(), 'attrs', m.listSemantics().join(','));
  await d.transform(dedup(), prune(), weld(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const out=f.replace('_s.glb','_m.glb'); await io.write(out, d); console.log(out, fs.statSync(out).size); }
