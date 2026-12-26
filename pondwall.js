/* The pond's wall (Paul, 26 Dec: 'it lets the plaza down... more ornate'). Same circle, same size: inner radius B.r, outer about B.r + .63, seat at .56.
   Brass seigaiha waves over black stone, Paul's pick of three; the marble lotus and the Meshy dragons are in git history (commit 'Pond: three wall designs to audition'). No lights are added. */
export function makePondWall({ THREE, B, onyxMats }) {
  const V2 = (a, b) => new THREE.Vector2(a, b), R0 = B.r, R1 = B.r + .63;
  /* the wall is lit from its own foot by a warm glow at ground level, with no visible strip (an outer ring is what Paul disliked): worked out in the material, not a light in the scene, so nothing gets slower and the light count never changes */
  const lit = (m, k = 1) => { m.onBeforeCompile = sh => { sh.uniforms.uC = { value: new THREE.Vector3(B.x, 0, B.z) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 fw = vec4(transformed, 1.); \n#ifdef USE_INSTANCING\n fw = instanceMatrix * fw;\n#endif\n vFW = (modelMatrix * fw).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW; uniform vec3 uC;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 o = vFW.xz - uC.xz; float rr = length(o); vec3 lp = vec3(uC.xz + o / max(rr, .01) * ${(R1 + .46).toFixed(3)}, .02).xzy; vec3 L = lp - vFW; float dd = length(L); L = normalize((viewMatrix * vec4(L, 0.)).xyz); vec3 Vv = normalize(vViewPosition), Hh = normalize(L + Vv);
          float nl = max(0., dot(normal, L)), at = 1. / (1. + dd * dd * 9.), sp = pow(max(0., dot(normal, Hh)), 26.); vec3 warm = vec3(1., .62, .3) * ${(2.1 * k).toFixed(2)};
          totalEmissiveRadiance += warm * at * (diffuseColor.rgb * nl * mix(1., .75, metalnessFactor) + mix(vec3(.05), diffuseColor.rgb, metalnessFactor) * sp * 2.2 * step(0., nl)) * smoothstep(${(R0 + .02).toFixed(3)}, ${(R0 + .2).toFixed(3)}, rr); }`); }; m.customProgramCacheKey = () => 'pondlit' + k; return m; };
  const keep = m => { onyxMats.push(m); return m; };
  const lathe = (pts, mat, seg = 128) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => V2(...p)), seg), mat); m.castShadow = m.receiveShadow = true; return m; }; /* profiles run up the outside, over the top and down the inside: the other way round the wall is inside out */
  const ring = (r, y, t, mat, sq = .55) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 180), mat); m.rotation.x = Math.PI / 2; m.scale.z = sq; m.position.y = y; m.receiveShadow = true; return m; };
  const brass = () => keep(new THREE.MeshStandardMaterial({ color: 0xc9974a, metalness: 1, roughness: .28, envMapIntensity: 1.8 }));
  const canvasT = (c, srgb, ru = 1, rv = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ru, rv); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const put = (W, H, f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); f(im.data); x.putImageData(im, 0, 0); return c; };
  /* height field (metres) to a tangent-space normal map, wrapping round, clamped top and bottom */
  const normalOf = (h, W, H, dx, dy) => put(W, H, d => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, gx = (h[y * W + (x + 1) % W] - h[y * W + (x + W - 1) % W]) / (2 * dx), gy = (h[Math.max(0, y - 1) * W + x] - h[Math.min(H - 1, y + 1) * W + x]) / (2 * dy), l = Math.hypot(gx, gy, 1); d[i * 4] = (-gx / l * .5 + .5) * 255; d[i * 4 + 1] = (-gy / l * .5 + .5) * 255; d[i * 4 + 2] = (1 / l * .5 + .5) * 255; d[i * 4 + 3] = 255; } });
  const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* a band of brass inlay for the seat: waves of a Greek-key kind, square and calm */
  const coping = (g, stone, metal) => { g.add(lathe([[R1 + .005, .46], [R1 + .05, .475], [R1 + .062, .5], [R1 + .055, .535], [R1 + .03, .556], [R1 - .02, .562], [R0 + .05, .562], [R0 + .012, .55], [R0, .52], [R0, .2]], stone, 180)); g.add(ring(R1 - .075, .562, .011, metal, .5), ring(R0 + .1, .562, .011, metal, .5), ring(R1 + .064, .505, .012, metal, 1)); };

  const STYLES = {
    /* seigaiha, the overlapping sea waves, five deep: each wave a dome of black stone with three raised brass bands */
    wave: g => { const N = 40, per = Math.PI * 2 * R1 / N, R = per / 2, H0 = .44, W = 384, H = Math.round(W * H0 / per), rise = R * .5, h = new Float32Array(W * H), br = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const px = x / W * per, py = (1 - y / H) * H0; let hit = 0; for (let j = -2; j < 9 && !hit; j++) { const cy = j * rise, off = (j & 1) ? R : 0; for (let k = -1; k < 3; k++) { const d = Math.hypot(px - (k * per + off), py - cy) / R; if (d > 1 || py < cy - .001) continue;
        const band = (a, b) => sst(a - .022, a + .012, d) * (1 - sst(b - .012, b + .022, d)), m = Math.max(band(.86, .985), band(.6, .7), band(.34, .43), d < .16 ? 1 - sst(.1, .15, d) : 0); h[y * W + x] = .012 * Math.sqrt(1 - d * d * .8) + .007 * m + .002; br[y * W + x] = m; hit = 1; break; } } }
      const nrm = normalOf(h, W, H, per / W, H0 / H), alb = put(W, H, d => { for (let i = 0; i < W * H; i++) { const m = br[i], n = .9 + .1 * Math.sin(i * 12.9898) * Math.sin(i * .37); d[i * 4] = (14 + (222 - 14) * m) * n; d[i * 4 + 1] = (17 + (170 - 17) * m) * n; d[i * 4 + 2] = (22 + (92 - 22) * m) * n; d[i * 4 + 3] = 255; } }), mr = put(W, H, d => { for (let i = 0; i < W * H; i++) { d[i * 4] = 255; d[i * 4 + 1] = (.16 + .14 * br[i]) * 255; d[i * 4 + 2] = br[i] * 255; d[i * 4 + 3] = 255; } });
      const mat = keep(new THREE.MeshStandardMaterial({ map: canvasT(alb, true), normalMap: canvasT(nrm), roughnessMap: canvasT(mr), metalnessMap: canvasT(mr), roughness: 1, metalness: 1, envMapIntensity: 1.9 })); lit(mat, 1.35);
      const sx = N * 14, sy = 30, geo = new THREE.CylinderGeometry(R1, R1, H0, sx, sy, true), P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) { const u = U.getX(i) * N, v = U.getY(i), hx = Math.min(W - 1, ((u % 1) * W) | 0), hy = Math.min(H - 1, ((1 - v) * H) | 0), q = 1 + h[hy * W + hx] / R1; P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); U.setX(i, u); }
      const wall = new THREE.Mesh(geo, mat); wall.position.y = H0 / 2 + .03; wall.castShadow = wall.receiveShadow = true; g.add(wall);
      const stone = keep(new THREE.MeshPhysicalMaterial({ color: 0x14171c, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 2.2 })), metal = brass(); coping(g, stone, metal);
      g.add(lathe([[R1 + .13, 0], [R1 + .13, .035], [R1 + .105, .06], [R1, .065]], stone, 180), ring(R1 + .118, .05, .012, metal, 1)); return metal; } };
  return style => { const g = new THREE.Group(); g.position.set(B.x, 0, B.z); STYLES[style](g); return g; };
}
