/* Snowfall over the plaza (test, Paul 27 Dec: add ?snow to the address). Nothing is repainted: every lit surface gets a snow layer in its own shader.
   A picture of the square's heights is taken once from above, so snow only settles where a surface is open to the sky: caps on the benches, crates, torii and stalls, dry ground under anything with a roof.
   start({ THREE, scene, renderer, camera, skip(o), basin, glows: [[x, z, radius, '#colour', strength, squashX, squashZ]], walkers: [() => ({ x, y, z, yaw }) or null] }) returns { tick(dt, t), rescan() } */
export function start(o) {
  const { THREE, scene, renderer, camera } = o, X0 = -26, X1 = 30, Z0 = -26, Z1 = 60, TOP = 25, U = { snH: { value: null }, snL: { value: null }, snF: { value: null }, snA: { value: 1 }, snT: { value: 0 }, snB: { value: new THREE.Vector3(o.basin.x, o.basin.z, o.basin.r) } };
  /* the height picture */
  const rt = new THREE.WebGLRenderTarget(1120, 1720, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); U.snH.value = rt.texture;
  /* the colour that lanterns, signs and shopfronts throw on the snow: a small painted map, laid out like the height picture */
  { const c = document.createElement('canvas'); c.width = 560; c.height = 860; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 560, 860); g.globalCompositeOperation = 'lighter';
    for (const [x, z, R, col, a, sx = 1, sz = 1] of o.glows) { g.save(); g.translate((x - X0) * 10, (z - Z0) * 10); g.scale(sx, sz); const q = g.createRadialGradient(0, 0, 0, 0, 0, R * 10); q.addColorStop(0, col); q.addColorStop(.35, col + '70'); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-R * 10, -R * 10, R * 20, R * 20); g.restore(); }
    U.snL.value = new THREE.CanvasTexture(c); U.snL.value.colorSpace = THREE.SRGBColorSpace; }
  /* footprints: small soles stamped into a map of the square. Red is how deep, and they fill in again slowly */
  const FX = -21, FW = 42, ft = new THREE.WebGLRenderTarget(2048, 2048, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }); U.snF.value = ft.texture;
  const fs = new THREE.Scene(), fc = new THREE.OrthographicCamera(FX, FX + FW, FX + FW, FX, -1, 1); const sole = document.createElement('canvas'); sole.width = 64; sole.height = 128;
  { const g = sole.getContext('2d'); g.filter = 'blur(3px)'; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 40, 17, 27, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 95, 13, 17, 0, 0, 7); g.fill(); g.fillRect(22, 55, 20, 30); }
  const fq = new THREE.Mesh(new THREE.PlaneGeometry(.17, .36), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sole), transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false })); fs.add(fq);
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(FW, FW), new THREE.MeshBasicMaterial({ color: 0x010101, transparent: true, blending: THREE.SubtractiveBlending, depthTest: false, depthWrite: false })); fade.position.set(0, 0, 0); fade.visible = false; fs.add(fade);
  { const t = renderer.getRenderTarget(); renderer.setRenderTarget(ft); const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(cc, ca); renderer.setRenderTarget(t); }
  const draw = () => { const t = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(ft); renderer.render(fs, fc); renderer.setRenderTarget(t); renderer.autoClear = ac; };
  let steps = 0; const stamp = (x, z, yaw, side) => { steps++; fq.visible = true; fade.visible = false; fq.position.set(x + Math.cos(yaw) * side * .085, -(z - Math.sin(yaw) * side * .085), 0); fq.rotation.z = yaw + Math.PI + side * -.12; draw(); fq.visible = false; };
  const W = o.walkers.map(() => null); let fadeT = 0; const walk = dt => { o.walkers.forEach((f, i) => { const p = f(); if (!p || p.y > .3) { W[i] = null; return; } const w = W[i]; if (!w) { W[i] = { x: p.x, z: p.z, s: 1 }; return; } const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz); if (d > 3) { W[i] = null; return; } if (d > .62) { stamp(p.x, p.z, Math.atan2(dx, dz), w.s); w.x = p.x; w.z = p.z; w.s = -w.s; } });
    fadeT += dt; if (fadeT > .7) { fadeT = 0; fade.visible = true; fq.visible = false; draw(); fade.visible = false; } };
  const top = new THREE.OrthographicCamera(X0 - (X0 + X1) / 2, X1 - (X0 + X1) / 2, (Z1 - Z0) / 2, -(Z1 - Z0) / 2, .1, TOP + 2); top.position.set((X0 + X1) / 2, TOP, (Z0 + Z1) / 2); top.up.set(0, 0, -1); top.lookAt(top.position.x, 0, top.position.z); top.updateMatrixWorld();
  const hm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vY; void main(){ vec4 w = vec4(position, 1.); \n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n w = modelMatrix * w; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying float vY; void main(){ gl_FragColor = vec4(vY, 0., 0., 1.); }' });
  const lit = m => m && m.isMeshStandardMaterial && !m.transparent && !(m.transmission > 0);
  const heights = () => { const hid = []; scene.updateMatrixWorld(true); scene.traverse(q => { if (!q.visible || !(q.isMesh || q.isLine || q.isPoints || q.isSprite)) return; const m = Array.isArray(q.material) ? q.material[0] : q.material; if (!q.isMesh || q.isSkinnedMesh || !lit(m) || m.alphaTest > 0 || o.skip(q) || o.moves(q)) /* nothing that moves: a car overhead left its shape in the snow */ { q.visible = false; hid.push(q); } });
    const bg = scene.background, ov = scene.overrideMaterial, t = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; scene.background = null; scene.overrideMaterial = hm; renderer.shadowMap.autoUpdate = false; const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha();
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, top); renderer.setRenderTarget(t); renderer.setClearColor(cc, ca); scene.background = bg; scene.overrideMaterial = ov; renderer.shadowMap.autoUpdate = sh; hid.forEach(q => { q.visible = true; }); };
  const FN = `uniform sampler2D snH, snL, snF; uniform float snA, snT; uniform vec3 snB; varying vec3 vSn;
    float snHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float snN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(snHash(i), snHash(i + vec2(1., 0.)), f.x), mix(snHash(i + vec2(0., 1.)), snHash(i + vec2(1.)), f.x), f.y); }
    float snDrift(vec2 p){ return snN(p * .55) * .55 + snN(p * 1.7 + 7.) * .28 + snN(p * 5.1 + 3.) * .12 + snN(p * 19.) * .05; }
    float snOpen(vec3 p){ vec2 uv = vec2((p.x - ${X0.toFixed(1)}) / ${(X1 - X0).toFixed(1)}, 1. - (p.z - ${Z0.toFixed(1)}) / ${(Z1 - Z0).toFixed(1)}); if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 1.; float s = 0.; vec2 px = vec2(2.4 / 1120., 2.4 / 1720.);
      for (int i = 0; i < 5; i++){ vec2 d = i == 0 ? vec2(0.) : i == 1 ? vec2(1., .4) : i == 2 ? vec2(-.4, 1.) : i == 3 ? vec2(-1., -.4) : vec2(.4, -1.); s += 1. - smoothstep(.16, .42, texture2D(snH, uv + d * px).r - p.y); } return s / 5.; }
    `;
  const COVER = `
    vec3 snW = inverseTransformDirection(nonPerturbedNormal, viewMatrix); float snD = .5, snK = 0.;
    if (vSn.y < 40. && snW.y > .04) { snD = snDrift(vSn.xz); float up = smoothstep(.3, .62, snW.y + (snD - .5) * .5); snK = up * snA;
#ifdef DOUBLE_SIDED
      snK *= mix(.25, .85, smoothstep(.45, .6, snD)); /* leaves: dusted, so the maples stay red */
#endif
      if (vSn.y < .06) { float wet = smoothstep(snB.z + 1.7, snB.z + .5, distance(vSn.xz, snB.xy) + (snD - .5) * 1.6), worn = smoothstep(.60, .73, snN(vSn.xz * .23 + 11.) * .5 + snD * .3 + snN(vSn.xz * 2.6 + 5.) * .2); snK *= 1. - max(wet * .92, worn * .85); }
      snK *= snK > .001 ? snOpen(vSn) : 0.; snK = smoothstep(.1, .75, snK); }
    if (snK > .001) { float e = .06; vec2 g = vec2(snDrift(vSn.xz + vec2(e, 0.)) - snD, snDrift(vSn.xz + vec2(0., e)) - snD) / e; float ft = 0., lay = snN(vSn.xz * .16 + 4.);
      if (vSn.y < .06) { vec2 fu = vec2((vSn.x + 21.) / 42., 1. - (vSn.z + 21.) / 42.); float px = 1.2 / 2048.; if (fu.x > 0. && fu.x < 1. && fu.y > 0. && fu.y < 1.) { ft = texture2D(snF, fu).r; g -= vec2(texture2D(snF, fu + vec2(px, 0.)).r - texture2D(snF, fu - vec2(px, 0.)).r, -(texture2D(snF, fu + vec2(0., px)).r - texture2D(snF, fu - vec2(0., px)).r)) * 3.4; } }
      vec3 b = normalize(mix(snW, vec3(0., 1., 0.), .35) + vec3(-g.x, 0., -g.y) * .42); normal = normalize(mix(normal, normalize((viewMatrix * vec4(b, 0.)).xyz), snK));
      vec3 snC = mix(vec3(.30, .36, .50), vec3(.66, .70, .78), smoothstep(.22, .78, snD * .6 + lay * .4)); snC *= (1. - ft * .55) * mix(1., 1.38, smoothstep(.15, .5, vSn.y)); diffuseColor.rgb = mix(diffuseColor.rgb, snC, snK); roughnessFactor = mix(roughnessFactor, .78, snK); metalnessFactor *= 1. - snK; totalEmissiveRadiance *= 1. - snK * .95;
      vec2 lu = vec2((vSn.x + 26.) / 56., 1. - (vSn.z + 26.) / 86.); if (lu.x > 0. && lu.x < 1. && lu.y > 0. && lu.y < 1.) totalEmissiveRadiance += texture2D(snL, lu).rgb * snC * snK * (1. - ft * .5) * smoothstep(9., 2., vSn.y);
      vec2 gc = floor(vSn.xz * 90.); float gl = snHash(gc); vec3 vd = normalize(cameraPosition - vSn); totalEmissiveRadiance += vec3(.75, .85, 1.) * snK * step(.996, gl) * pow(max(0., sin(dot(vd, vec3(41., 67., 53.)) + gl * 6000.)), 24.) * .8; }`;
  const seen = new WeakSet(); let count = 0;
  const patch = m => { if (seen.has(m) || !lit(m)) return; seen.add(m); count++; const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), k0 = (() => { try { return key(); } catch (e) { return ''; } })() + prev.toString();
    m.onBeforeCompile = (s, r) => { prev.call(m, s, r); Object.assign(s.uniforms, U); if (!s.fragmentShader.includes('#include <lights_physical_fragment>')) return;
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vSn;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 sw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n sw = instanceMatrix * sw;\n#endif\n vSn = (modelMatrix * sw).xyz; }');
      s.fragmentShader = s.fragmentShader.replace('void main() {', FN + '\nvoid main() {').replace('#include <lights_physical_fragment>', COVER + '\n#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat *= 1. - snK;\n#endif\n').replace('float amt = clamp(', 'float amt = (1. - snK) * clamp('); };
    m.customProgramCacheKey = () => k0 + '|snow'; m.needsUpdate = true; };
  const rescan = () => { const c = count; scene.traverse(q => { if (!q.isMesh || q.isSkinnedMesh || o.skip(q)) return; (Array.isArray(q.material) ? q.material : [q.material]).forEach(patch); }); return count - c; };
  /* the flakes: slow, swaying, the near ones soft and large. They stop at the first roof below them */
  const N = 13000, P = new Float32Array(N * 3), S = new Float32Array(N * 2); for (let i = 0; i < N; i++) { P.set([Math.random() * 34, Math.random() * 16, Math.random() * 34], i * 3); S.set([Math.random(), Math.pow(Math.random(), 2.2)], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 2));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, cam: { value: new THREE.Vector3() }, uPx: { value: 1 } },
    vertexShader: `uniform sampler2D snH; uniform float snT, uPx; uniform vec3 cam; attribute vec2 aS; varying float vA, vB; void main(){ float sp = mix(.75, 1.5, aS.x); vec3 p = position; p.y = mod(p.y - snT * sp, 16.) + cam.y - 6.; p.x += sin(snT * .55 + aS.x * 40.) * .5 + sin(snT * 1.3 + aS.x * 90.) * .14 + snT * .28; p.z += cos(snT * .45 + aS.x * 70.) * .45 + snT * .1;
      p.x = cam.x + mod(p.x - cam.x + 17., 34.) - 17.; p.z = cam.z + mod(p.z - cam.z + 17., 34.) - 17.; vec2 uv = vec2((p.x - ${X0.toFixed(1)}) / ${(X1 - X0).toFixed(1)}, 1. - (p.z - ${Z0.toFixed(1)}) / ${(Z1 - Z0).toFixed(1)});
      float h = uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1. ? texture2D(snH, uv).r : 0.; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float d = max(.35, -v.z), sz = mix(.026, .068, aS.y); float px = sz * uPx / d; vB = smoothstep(1.8, .6, d); gl_PointSize = clamp(px * (1. + vB * 1.2), 1.2, 46.);
      vA = (p.y > h - .02 ? 1. : 0.) * smoothstep(.35, .9, d) * mix(.95, .16, vB) * smoothstep(17., 11., d) * min(1., px / 1.1 + .4); }`,
    fragmentShader: 'varying float vA, vB; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., mix(.25, .75, vB), r) * vA; if (a < .01) discard; gl_FragColor = vec4(vec3(.86, .91, 1.) * mix(1., .8, vB), a); }' });
  const flakes = new THREE.Points(g, fm); flakes.frustumCulled = false; flakes.renderOrder = 5; scene.add(flakes);
  rescan(); heights(); let next = 3, until = 45;
  return { U, flakes, rescan, heights, get count() { return count; }, get steps() { return steps; }, stamp, tick(dt) { U.snT.value += dt; walk(dt); fm.uniforms.cam.value.copy(camera.position); fm.uniforms.uPx.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); if (until > 0) { until -= dt; next -= dt; if (next < 0) { next = 3; if (rescan()) heights(); } } } };
}
