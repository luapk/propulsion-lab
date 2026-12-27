/* Sammy's red sunglasses (Paul, 27 Dec: the lenses looked lo-fi; they should be reflective and bounce the light). The Meshy model is one matte painted mesh with a ragged edge to each lens.
   polish(THREE, model): wherever the paint is red the shader swaps in a smoothly curved, mirror-coated lens. Its reflections are a drawn neon street (window light, signs, wet ground) fixed in the world,
   so they slide across the glass as the glasses or the camera turn. The frame becomes gloss acetate. One extra E on an arm ("THEY LIVEE") is painted out. */
export const polish = (THREE, model) => { let n = 0;
  model.traverse(o => { if (!o.isMesh || o.userData.polished) return; o.userData.polished = true; n++;
    const src = o.material, im = src.map && src.map.image, m = new THREE.MeshPhysicalMaterial({ map: src.map, roughness: .3, metalness: 0, clearcoat: .6, clearcoatRoughness: .12, side: THREE.DoubleSide });
    if (im && im.width) { const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, x = c.getContext('2d'); x.drawImage(im, 0, 0); x.drawImage(c, W * .335, H * .212, W * .012, H * .034, W * .3235, H * .212, W * .017, H * .034);
      const t = src.map.clone(); t.image = c; t.source = new THREE.Source(c); t.anisotropy = 8; t.needsUpdate = true; m.map = t; }
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vOP; varying vec3 vON; uniform mat3 normalMatrix; float lensK = 0.; float lipK = 0.; vec3 lensN = vec3(0.);
        float bx(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) - smoothstep(b - s, b + s, v); }
        vec3 street(vec3 r) { float az = atan(r.x, r.z), y = r.y, u = fract(az / 1.5708 + .12), s = .03; /* the same street four times round, so there is always something in the glass */
          vec3 c = mix(vec3(.012, .002, .01), vec3(.20, .02, .07), exp(-abs(y - .02) * 9.)); /* the glow along the horizon */
          c += vec3(1.5, 1.42, 1.32) * bx(u, .30, .47, s) * bx(y, .13, .44, s) * (1. - .8 * bx(u, .378, .392, .008)) * (1. - .8 * bx(y, .275, .295, .01)); /* a lit window, four panes */
          c += vec3(2.0, .22, 1.1) * bx(u, .60, .628, .012) * bx(y, -.04, .5, .08); c += vec3(.15, 1.25, 1.7) * bx(u, .74, .80, .02) * bx(y, .04, .24, .03); c += vec3(1.7, .95, .2) * bx(u, .10, .20, .03) * bx(y, .02, .065, .02) * .7;
          c += (vec3(1.2, .16, .7) * bx(u, .585, .643, .02) + vec3(.1, .7, .95) * bx(u, .72, .82, .03) + vec3(.8) * bx(u, .29, .48, .03)) * bx(y, -.5, -.07, .09) * .20 * (.7 + .3 * sin(y * 46. + 3. * sin(y * 17. + u * 9.))); /* and all of it again, broken up in the wet road */
          return c; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float rd = diffuseColor.r - max(diffuseColor.g, diffuseColor.b) * 1.6; vec2 q = vec2(abs(vOP.x), vOP.y);
            lensK = smoothstep(.035, .11, rd) * step(.55, vOP.z); float f = vON.z < 0. ? -1. : 1.; float sx = vOP.x < 0. ? -1. : 1.;
            lensN = normalize(vec3((q.x - .47) * .62 * sx + sx * .06, (vOP.y + .02) * .85, 1.)) * vec3(f, f, f);
            lipK = (1. - lensK) * step(.55, vOP.z) * (1. - smoothstep(1.0, 1.12, length((q - vec2(.47, -.01)) / vec2(.385, .275)))); float rim = smoothstep(.0, 1., length((q - vec2(.47, -.01)) / vec2(.40, .29))); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.26, .002, .003), vec3(.05, .0, .001), clamp(.5 + vOP.y * 1.6, 0., 1.)) * (1. - .7 * rim * rim), lensK); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .8, lipK), .06, lensK);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (lensK > .001) { vec3 ln = normalize(normalMatrix * lensN); if (dot(ln, normalize(vViewPosition)) < 0.) ln = -ln; normal = normalize(mix(normal, ln, lensK)); }')
        .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = lensK > .001 ? normal : nonPerturbedNormal;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (lensK > .001) { vec3 V = normalize(vViewPosition); vec3 R = inverseTransformDirection(reflect(-V, normal), viewMatrix); float fr = pow(1. - clamp(dot(normal, V), 0., 1.), 4.);
            vec3 st = street(R); totalEmissiveRadiance += lensK * (st * mix(vec3(1.0, .12, .06), vec3(1.), .34 + .66 * fr) * (.55 + .6 * fr) + vec3(.045, .0, .001)); }`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= (1. - lipK) * (1. - .5 * lensK);'); };
    m.customProgramCacheKey = () => 'sammyshades'; o.material = m; });
  return n; };
