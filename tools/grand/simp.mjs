import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready; if (S.useExperimentalFeatures !== undefined) S.useExperimentalFeatures = true;
const d = process.argv[2], tgt = +process.argv[3], f = (n, T) => { const b = fs.readFileSync(d + n); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const p = f('b_pos.bin', Float32Array), n = f('b_nor.bin', Float32Array), b = f('b_br.bin', Float32Array), i = f('b_idx.bin', Uint32Array), nv = p.length / 3, A = new Float32Array(nv * 4);
for (let k = 0; k < nv; k++) { A[k * 4] = n[k * 3]; A[k * 4 + 1] = n[k * 3 + 1]; A[k * 4 + 2] = n[k * 3 + 2]; A[k * 4 + 3] = b[k]; }
const [o, e] = S.simplifyWithAttributes(i, p, 3, A, 4, [1, 1, 1, 2], null, tgt * 3, .004, []); console.log('tris', o.length / 3, 'err', e); fs.writeFileSync(d + 's_idx.bin', Buffer.from(o.buffer, o.byteOffset, o.byteLength));
