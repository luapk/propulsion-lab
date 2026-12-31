/* J-Bay (Paul, 31 Dec): Supertubes at first light. The same engine as Pipeline, told to be somewhere else. Everything the scene is different by is in here; surf.js, surfwave.js and surflight.js read it if it is there and are Hawaii if it isn't.
   flip: the wave is built as a left and shown in a mirror, so it is a right, and Rio, who rides goofy to face a left, faces this one too. */
window.SPOT = {
  id: 'jbay', name: 'J-BAY', flip: true, shore: './jbayshore.js?v=1', fish: false, smoke: .75, half: false,
  /* overhead and a half, a long wall, and quick: it has a third of a kilometre to get through */
  wave: { H: 4.3, P: 7.5, U: 5.1, far: 78 }, even: .45,
  light: { sun: [-.50, .150, -.86], sunc: [6.0, 3.25, 1.50], hor: [.76, .35, .12], mid: [.27, .28, .37], zen: [.085, .145, .27], glow: [1.25, .55, .15], band: [1.18, .50, .13], cloud0: [.27, .23, .30], cloud1: [1.45, .76, .38], amb: [.25, .27, .33], thru: [.98, .80, .84], mist: [.48, .36, .30], air: [.46, .28, .20], airs: [1.35, .66, .26], key: 0xffb878, keyI: 3.8, hemi: [0xc9b2b0, 0x3a6f60], hemiI: 1.6, fill: 0xf0cdb8, fillI: .8, exp: 1.0 },
  /* cold green water, not a lagoon: it takes the blue out as well as the red, and you don't see the bottom */
  sea: { deep: 'vec3(.007,.044,.044)', turq: 'vec3(.030,.170,.130)', soak: 'vec3(.80,.285,.44)', reef: .10, chop: .36, skin: .62, haze: .00045, far: .42, suit: 'vec3(.012,.013,.015)', stand: 4.3 },
  /* line after line: where the ones behind are [towards the beach, along] */
  sets: [[-62, -26], [-128, 18]],
  /* white all the way in to the rocks behind the break; clear ahead of it */
  foam: '.05 * smoothstep(400., 60., d) + (.50 + .26 * sin(p.x * .16 - q * .05) * sin(q * .11 + p.x * .05)) * smoothstep(24. + max(q, -10.) * .42, 44. + max(q, -10.) * .46, p.x) * smoothstep(300., 120., q) * smoothstep(-900., -500., q)',
  /* low hills across the bay, two ranges, in the glow */
  far: `{ float az = atan(-v.z, -v.x), w = smoothstep(-.75, -.2, az) * smoothstep(2.1, 1.2, az); float a = (.012 + .030 * rn(az * .31 + .2) + .006 * rn(az * 1.9)) * w, b = (.004 + .022 * rn(az * .47 + .63) + .004 * rn(az * 2.7 + .1)) * w; vec3 m = mix(c, vec3(.50,.26,.20), .42), n = mix(c, vec3(.27,.16,.17), .60); float lift = smoothstep(0., .012, v.y); c = mix(c, mix(c, m, .55 + .45 * lift), smoothstep(.0012, -.0012, v.y - a) * step(0., v.y)); c = mix(c, mix(m, n, .35 + .65 * lift), smoothstep(.0012, -.0012, v.y - b) * step(0., v.y)); }`,
};
