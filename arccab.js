// SICK RIDE, the close-up of the cabinet (Paul, 26 Dec). The game keeps running in its own frame, unseen; its picture is drawn on a curved tube here,
// and every surface round it is lit by that picture: each frame the bezel samples what is on the glass, for its glow and for its reflection.
export function makeCabinet({ THREE, renderer }) {
  const C = { on: false, t: 0 }, SW = 640 / 448, HW = SW / 2, HH = .5, D = 2.35, keys = new Set();
  let scene, cam, src, ctx, tex, U, stick, btns = [];
  const bulge = (x, y) => -.085 * (x / HW) ** 2 - .06 * (y / HH) ** 2;
  const LIT = `
    uniform sampler2D tG; uniform vec3 uCam; uniform float uOn;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec3 screenLight(vec3 P, vec3 N){ vec3 s = vec3(0.); for (int i = 0; i < 4; i++) for (int j = 0; j < 3; j++) { vec2 q = vec2((float(i) + .5) / 4., (float(j) + .5) / 3.); vec3 L = vec3((q - .5) * vec2(${SW.toFixed(4)}, 1.), -.03) - P; float d = dot(L, L); L /= sqrt(d);
        s += textureLod(tG, q, 6.4).rgb * max(dot(N, L), 0.) * max(-L.z * .8 + .2, 0.) / (d + .035); } return s * .052; }
    vec3 screenMirror(vec3 P, vec3 N, vec3 V, float rough){ vec3 R = reflect(-V, N); if (R.z > -.02) return vec3(0.); float t = (P.z + .03) / -R.z; vec2 q = (P.xy + R.xy * t) / vec2(${SW.toFixed(4)}, 1.) + .5; vec2 e = smoothstep(vec2(-.05 - rough * .25), vec2(.04 + rough * .1), q) * smoothstep(vec2(-.05 - rough * .25), vec2(.04 + rough * .1), 1. - q);
      return textureLod(tG, clamp(q, .01, .99), 1.2 + rough * 6. + t * 2.2).rgb * e.x * e.y; }
    vec3 shop(vec3 P, vec3 N, vec3 V, float gloss, out vec3 sp){ sp = vec3(0.); vec3 d = vec3(.022, .02, .03); vec3 lp[3]; vec3 lc[3]; lp[0] = vec3(-2.6, 1.9, 2.6); lc[0] = vec3(.42, .16, .75); lp[1] = vec3(2.9, 1.3, 2.1); lc[1] = vec3(.10, .42, .58); lp[2] = vec3(.3, 3.2, 1.6); lc[2] = vec3(.55, .42, .34);
      for (int i = 0; i < 3; i++) { vec3 L = normalize(lp[i] - P); d += lc[i] * max(dot(N, L), 0.) * .26; sp += lc[i] * pow(max(dot(N, normalize(L + V)), 0.), gloss) * .5; } return d; }`;
  const mat = ({ color = 0x111114, map = null, rough = .45, spec = 1, grain = 0, gloss = 60, glow = 0, ao = null }) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { ...U, col: { value: new THREE.Color(color) }, map: { value: map }, glow: { value: glow } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vUv; uniform vec3 col; uniform sampler2D map; uniform float glow; ${LIT}
      void main(){ vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
        ${grain ? `vec2 gp = floor((vP.xy + vP.zx * .7) * 420.); N = normalize(N + ${grain.toFixed(3)} * vec3(h2(gp) - .5, h2(gp + 7.) - .5, 0.));` : ''}
        vec3 a = ${map ? 'texture2D(map, vUv).rgb' : 'col'}; float f = pow(1. - max(dot(N, V), 0.), 5.); vec3 sp; vec3 d = shop(vP, N, V, ${gloss.toFixed(1)}, sp);
        vec3 o = a * (d + screenLight(vP, N) * uOn * 3.1 + glow) + sp * ${(.10 * spec).toFixed(3)} + screenMirror(vP, N, V, ${rough.toFixed(2)}) * uOn * (${(.05 * spec).toFixed(3)} + ${(.62 * spec).toFixed(3)} * f + ${(.17 * spec).toFixed(3)} * (1. - ${rough.toFixed(2)}));
        ${ao ? `o *= ${ao};` : ''}
        gl_FragColor = vec4(o, 1.); #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n') });
  /* a rounded rectangle whose sides bow with the tube; off = how far outside the glass, bow fades out as it gets there */
  const ring = (off, z, k, n = 56) => { const w = HW + off, h = HH + off, r = .075 + Math.max(0, off) * .55, out = []; const side = (x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const t = i / n; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } }, arc = (cx, cy, a) => { for (let i = 0; i < 14; i++) { const q = a + i / 14 * Math.PI / 2; out.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); } };
    side(-w + r, -h, w - r, -h); arc(w - r, -h + r, -Math.PI / 2); side(w, -h + r, w, h - r); arc(w - r, h - r, 0); side(w - r, h, -w + r, h); arc(-w + r, h - r, Math.PI / 2); side(-w, h - r, -w, -h + r); arc(-w + r, -h + r, Math.PI);
    return out.map(([x, y]) => { const X = x * (1 + .016 * k * (1 - (y / h) ** 2)), Y = y * (1 + .024 * k * (1 - (x / w) ** 2)); return [X, Y, z + bulge(X, Y) * k]; }); };
  const loft = (rings, m) => { const N = rings[0].length, p = [], ix = []; rings.forEach(r => r.forEach(q => p.push(...q))); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; ix.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); const M = new THREE.Mesh(g, m); scene.add(M); return M; };
  const art = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const stripes = (x, w, h, dir) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a0f5e'); g.addColorStop(.5, '#8a1a72'); g.addColorStop(1, '#ff4f5e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    ['#ff2f8e', '#ffd23f', '#22c7e8', '#160a33'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); const y = h * (.16 + i * .062), s = h * .34 * dir; x.moveTo(0, y + (dir < 0 ? 0 : 0)); x.lineTo(w, y + s); x.lineTo(w, y + s + h * .05); x.lineTo(0, y + h * .05); x.fill(); });
    x.fillStyle = 'rgba(20,6,44,.55)'; for (let j = 0; j < h / 14; j++) for (let i = 0; i < w / 14; i++) { const r = 5.6 * Math.max(0, j * 14 / h - .52) * 1.7; if (r > .3) { x.beginPath(); x.arc(i * 14 + (j % 2) * 7, j * 14, r, 0, 7); x.fill(); } } };
  const build = () => { scene = new THREE.Scene(); scene.background = new THREE.Color(0x030206); cam = new THREE.PerspectiveCamera(36, 1, .05, 20);
    src = document.createElement('canvas'); src.width = 640; src.height = 448; ctx = src.getContext('2d', { alpha: false }); tex = new THREE.CanvasTexture(src); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
    U = { tG: { value: tex }, uCam: { value: new THREE.Vector3() }, uOn: { value: 0 }, uT: { value: 0 } };
    /* the tube */
    const tg = new THREE.PlaneGeometry(SW * 1.05, 1.06, 64, 48), a = tg.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, bulge(a.getX(i), a.getY(i))); tg.computeVertexNormals();
    scene.add(new THREE.Mesh(tg, new THREE.ShaderMaterial({ toneMapped: false, uniforms: U, vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vP; varying vec3 vN; uniform float uT; ${LIT}
      void main(){ vec3 V = normalize(uCam - vP), N = normalize(vN); vec2 q = vP.xy / vec2(${SW.toFixed(4)} * 1.0, 1.) + .5; vec2 b = vP.xy / vec2(${HW.toFixed(4)}, .5);
        vec2 e = smoothstep(vec2(0.), vec2(.006), q) * smoothstep(vec2(0.), vec2(.006), 1. - q); vec3 g = texture2D(tG, clamp(q, .001, .999)).rgb, soft = textureLod(tG, clamp(q, .01, .99), 3.2).rgb;
        float m = .93 + .07 * cos(vP.x * 640. / ${SW.toFixed(4)} * 6.2832); /* the slot mask */ g = (g * 1.42 * m + soft * .24) * e.x * e.y; g *= 1. - .30 * pow(length(b * vec2(.72, .72)), 3.2);
        vec3 sp; shop(vP, N, V, 340., sp); float f = .035 + .5 * pow(1. - max(dot(N, V), 0.), 4.); vec3 R = reflect(-V, N); /* the glass: the shop's lights and its bright doorway, very faint */
        float door = smoothstep(.10, .16, R.x) * smoothstep(.34, .28, R.x) * smoothstep(-.06, .02, R.y) * smoothstep(.34, .24, R.y);
        vec3 o = vec3(.0045, .005, .0065) + g * uOn + sp * .07 + vec3(.30, .42, .62) * door * f * .42;
        gl_FragColor = vec4(o, 1.);
        #include <colorspace_fragment>
      }` })));
    /* the moulding round it: a soft lip on the glass, a deep shroud, a rounded shoulder */
    const plastic = mat({ color: 0x1b1b21, rough: .34, grain: .018, gloss: 46, spec: 1.25 });
    loft([ring(-.014, .003, 1), ring(-.006, .012, 1), ring(.006, .016, 1), ring(.016, .012, .97)], mat({ color: 0x060607, rough: .55, spec: .5 }));
    loft([ring(.014, .010, .97), ring(.024, .03, .86), ring(.04, .065, .66), ring(.056, .10, .45), ring(.067, .125, .30), ring(.074, .137, .22), ring(.082, .143, .15), ring(.092, .1445, .1), ring(.104, .1445, .05)], plastic);
    /* front plate, with the art either side */
    const z = .143, plate = mat({ color: 0x1c1c22, rough: .5, grain: .03, gloss: 34, spec: .8 }); const X1 = HW + .10, Y1 = HH + .10, box = (w, h, d, x, y, zz, m, rx = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, zz); q.rotation.x = rx; scene.add(q); return q; };
    { const s = new THREE.Shape(); s.moveTo(-2.2, -1.2); s.lineTo(2.2, -1.2); s.lineTo(2.2, 1.6); s.lineTo(-2.2, 1.6); s.closePath(); const h = new THREE.Path(); ring(.10, 0, .05).forEach(([x, y], i) => i ? h.lineTo(x, y) : h.moveTo(x, y)); h.closePath(); s.holes.push(h); const q = new THREE.Mesh(new THREE.ShapeGeometry(s), plate); q.position.z = z; scene.add(q); }
    [-1, 1].forEach(s => { const t = art(256, 1024, (x, w, h) => { stripes(x, w, h, s); x.save(); x.translate(w / 2, h * .52); x.rotate(-s * Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 150px Orbitron, Impact, sans-serif'; x.lineJoin = 'round'; x.strokeStyle = '#12062c'; x.lineWidth = 26; const T = 'SICK RIDE'; x.scale(Math.min(1, h * .86 / x.measureText(T).width), 1); x.strokeText(T, 0, 6); const g = x.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, '#fff6c8'); g.addColorStop(.5, '#ffc62e'); g.addColorStop(.52, '#ff6a3a'); g.addColorStop(1, '#ff2f8e'); x.fillStyle = g; x.fillText(T, 0, 6); x.restore(); });
      const w = .235, q = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.32), mat({ map: t, rough: .26, gloss: 90, spec: .9 })); q.position.set(s * (X1 + .035 + w / 2), .035, z + .002); scene.add(q);
      /* the cabinet's side coming forward, with its rubber edge */
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.2), mat({ color: 0x2a2038, rough: .36, gloss: 40, grain: .03 })); wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * (X1 + .34), .1, z + .6); scene.add(wall);
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 3.2, 12), mat({ color: 0xff2f8e, rough: .4, gloss: 50 })); trim.position.set(s * (X1 + .315), .1, z + .012); scene.add(trim); });
    /* the header over the screen: backlit */
    { const t = art(1536, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3a1280'); g.addColorStop(.5, '#d0246f'); g.addColorStop(1, '#0f7f9c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,210,63,.9)'; for (let i = 0; i < 26; i++) { x.save(); x.translate(w / 2, h * 1.5); x.rotate((i - 12.5) * .11); x.beginPath(); x.moveTo(-6, 0); x.lineTo(6, 0); x.lineTo(20, -w); x.lineTo(-20, -w); x.globalAlpha = .16; x.fill(); x.restore(); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 170px Orbitron, Impact, sans-serif'; x.lineJoin = 'round'; x.strokeStyle = '#17062e'; x.lineWidth = 30; x.strokeText('SICK RIDE', w / 2, h * .54); x.fillStyle = '#fff3c4'; x.fillText('SICK RIDE', w / 2, h * .54); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .25), mat({ map: t, rough: .3, glow: .85, spec: .6 })); m.position.set(0, HH + .245, z + .10); m.rotation.x = .28; scene.add(m); box(2.2, .02, .24, 0, HH + .122, z + .10, plastic); }
    /* the control deck */
    { const dk = new THREE.Group(); dk.position.set(0, -HH - .112, z); dk.rotation.x = .62; scene.add(dk); const t = art(1536, 768, (x, w, h) => { x.save(); x.translate(w, 0); x.rotate(Math.PI / 2); stripes(x, h, w, 1); x.restore(); x.fillStyle = 'rgba(12,5,28,.72)'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ff2f8e'; x.lineWidth = 8; x.strokeRect(26, 26, w - 52, h - 52); x.fillStyle = '#ffd23f'; x.font = '900 30px Orbitron, sans-serif'; x.textAlign = 'center'; x.fillText('PUNCH', w * .648, h * .272); x.fillText('KICK', w * .767, h * .272); x.fillText('JUMP', w * .887, h * .272); });
      const top = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .9).rotateX(-Math.PI / 2).translate(0, 0, .45), mat({ map: t, rough: .24, gloss: 80, spec: .9, glow: .10 })); dk.add(top); const M4 = (g, m, x, y, zz, p = dk) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, zz); p.add(q); return q; };
      const chrome = mat({ color: 0x8d92a0, rough: .12, gloss: 160, spec: 2.2 }), blk = mat({ color: 0x08080a, rough: .4 }); M4(new THREE.CylinderGeometry(.075, .078, .012, 40), blk, -.52, .006, .135);
      stick = new THREE.Group(); stick.position.set(-.52, .01, .135); dk.add(stick); M4(new THREE.SphereGeometry(.036, 24, 12, 0, 7, 0, Math.PI / 2), blk, 0, 0, 0, stick); M4(new THREE.CylinderGeometry(.0105, .0125, .15, 18), chrome, 0, .075, 0, stick); M4(new THREE.SphereGeometry(.046, 36, 24), mat({ color: 0xe01230, rough: .14, gloss: 190, spec: 1.7 }), 0, .175, 0, stick);
      [[.36, 0xffd23f, ['KeyJ', 'KeyZ']], [.635, 0xff2f8e, ['KeyK', 'KeyX']], [.91, 0x22c7e8, ['Space', 'ArrowUp', 'KeyW']]].forEach(([x, c, k]) => { x -= .02; M4(new THREE.CylinderGeometry(.062, .066, .016, 40), blk, x, .008, .125); const q = M4(new THREE.CylinderGeometry(.045, .047, .03, 40), mat({ color: c, rough: .16, gloss: 150, spec: 1.5, glow: .05 }), x, .026, .125); q.userData = { k, y: .026, d: 0 }; btns.push(q); }); }
    C.fit(); };
  C.fit = () => { if (!cam) return; const A = innerWidth / innerHeight; cam.aspect = A; const top = .585, bot = -.79, cx = .12; /* the slice of the cabinet in view, as heights on the glass; narrower windows see more of it so that the glass always fits */ let k = Math.max(1, (HW + .20) / (A * (top - bot) / 2)); const T = top * k, B = bot * k, n = .05, s = n / D; cam.near = n;
    C.proj = p => { const q = n / p; cam.projectionMatrix.makePerspective(-A * (T - B) / 2 * q, A * (T - B) / 2 * q, (T - cx) * q, (B - cx) * q, n, 20, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }; C.cy = cx; C.proj(D); };
  C.open = frame => { let g = null; try { g = frame.contentDocument && frame.contentDocument.getElementById('c'); if (g) { if (!scene) build(); ctx.drawImage(g, 0, 0, 640, 448); ctx.getImageData(0, 0, 1, 1); } } catch (e) { console.warn('cabinet: the plain screen instead', e); g = null; } if (!g) return false; C.g = g; C.t = 0; C.on = true; keys.clear(); C.fit(); return true; };
  C.close = () => { C.on = false; C.g = null; keys.clear(); };
  C.key = (code, down) => { down ? keys.add(code) : keys.delete(code); };
  C.tick = dt => { if (!C.on) return; C.t += dt; try { ctx.drawImage(C.g, 0, 0, 640, 448); } catch (e) {} tex.needsUpdate = true; U.uT.value = C.t;
    const w = Math.min(1, C.t / .5); U.uOn.value = w * (1 + .012 * Math.sin(C.t * 41) * Math.sin(C.t * 7.3)); /* the tube warms up, then the faintest flicker */
    const e = 1 - Math.min(1, C.t / 1.9), z = D + 1.15 * e * e * e; C.proj(D); /* she walks up to it */ cam.position.set(Math.sin(C.t * .31) * .006, C.cy + Math.sin(C.t * .43) * .004, z); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(true); U.uCam.value.copy(cam.position);
    const h = c => c.some(k => keys.has(k)) ? 1 : 0, r = 1 - Math.exp(-dt * 26), sx = h(['ArrowRight', 'KeyD']) - h(['ArrowLeft', 'KeyA']), sy = h(['ArrowDown', 'KeyS']) - h(['ArrowUp', 'KeyW']); stick.rotation.z += (-sx * .30 - stick.rotation.z) * r; stick.rotation.x += (sy * .26 - stick.rotation.x) * r;
    btns.forEach(b => { const u = b.userData; u.d += (h(u.k) - u.d) * r; b.position.y = u.y - u.d * .014; });
    renderer.setRenderTarget(null); const ac = renderer.autoClear; renderer.autoClear = true; renderer.render(scene, cam); renderer.autoClear = ac; };
  return C;
}
