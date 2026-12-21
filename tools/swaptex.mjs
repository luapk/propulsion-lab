// Replace a GLB's base-colour texture with an image file, optionally setting metalness and roughness.
// usage: node tools/swaptex.mjs in.glb image.(jpg|png|webp) out.glb [metalness] [roughness]
import fs from 'fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [,, inp, img, out, metal, rough] = process.argv;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const d = await io.read(inp), mime = img.endsWith('.png') ? 'image/png' : img.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
for (const m of d.getRoot().listMaterials()) { const t = m.getBaseColorTexture(); if (t) { t.setImage(fs.readFileSync(img)).setMimeType(mime); } if (metal !== undefined) m.setMetallicFactor(+metal); if (rough !== undefined) m.setRoughnessFactor(+rough); }
await io.write(out, d); console.log('ok');
