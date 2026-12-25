/* node tools/slimchar.mjs in.glb out.glb ratio texSize : simplify, webp textures, meshopt. Keeps skins and clips. */
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, weld, dedup, prune, simplify, textureCompress, resample } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer'; import fs from 'fs';
let sharp; try { sharp = (await import('sharp')).default; } catch (e) { console.log('no sharp'); }
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [, , a, b, ratio, size] = process.argv; const d = await io.read(a);
const tri = () => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0); const t0 = tri();
await d.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: .004 }), resample(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+size, +size], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(b, d); console.log(b, t0, '->', tri(), 'triangles', (fs.statSync(b).size / 1e6).toFixed(2), 'MB', d.getRoot().listTextures().map(t => t.getName() + ':' + t.getSize()).join(' '));
