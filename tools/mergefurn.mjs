import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition, prune, dedup } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const names = ['sofa', 'arm', 'cabana', 'table'];
const out = await io.read('furn/sofa_s.glb'); out.getRoot().listScenes()[0].setName('sofa');
for (const n of names.slice(1)) { const d = await io.read(`furn/${n}_s.glb`); d.getRoot().listScenes()[0].setName(n); mergeDocuments(out, d); }
await out.transform(unpartition(), dedup(), prune());
console.log(out.getRoot().listScenes().map(s => s.getName()));
await io.write('furn/furniture.glb', out);
