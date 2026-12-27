// node tools/oneclip.mjs in.glb out.glb clip: the same rig with only that clip, so retarget.mjs (which reads the first) takes the right one
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [i, o, c] = process.argv.slice(2); await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const d = await io.read(i); for (const a of d.getRoot().listAnimations()) if (a.getName() !== c) a.dispose(); await io.write(o, d);
