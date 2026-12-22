// Pull a GLB's textures out to files, or put resized ones back (same names, jpeg).
// usage: node tools/texio.mjs out in.glb dir      |      node tools/texio.mjs in in.glb dir out.glb
import fs from 'fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [,, mode, inp, dir, out] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(inp), T = d.getRoot().listTextures();
if (mode === 'out') { fs.mkdirSync(dir, { recursive: true }); T.forEach((t, i) => fs.writeFileSync(`${dir}/${i}.${t.getMimeType().split('/')[1]}`, t.getImage())); console.log(T.length, 'textures'); }
else { T.forEach((t, i) => { const f = `${dir}/${i}.jpg`; if (fs.existsSync(f)) t.setImage(fs.readFileSync(f)).setMimeType('image/jpeg'); }); await io.write(out, d); console.log('ok', fs.statSync(out).size); }
