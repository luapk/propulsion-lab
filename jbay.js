/* J-Bay (Paul, 31 Dec): Supertubes at first light. The same engine as Pipeline, told to be somewhere else. Everything the scene is different by is in here; surf.js, surfwave.js and surflight.js read it if it is there and are Hawaii if it isn't.
   flip: the wave is built as a left and shown in a mirror, so it is a right, and Rio, who rides goofy to face a left, faces this one too. */
window.SPOT = {
  id: 'jbay', name: 'J-BAY', flip: true, shore: './jbayshore.js?v=2', fish: false, smoke: .75, half: false,
  /* overhead and a half, a long wall, and quick: it has a third of a kilometre to get through */
  /* Paul's spec sheet, 31 Dec. The crest comes in at C and the break runs along it at P, so the angle it peels at is atan(C / P): 36 degrees here, where Pipeline is 47, and the break itself covers the ground at 40 km/h. The lip is thrown less far than Pipeline's for its height (a rounder, narrower tube: about 1 to 1.1), and the wall is already standing up most of the length of a football pitch ahead of her */
  wave: { H: 4.1, C: 6.6, P: 9.0, U: 4.6, far: 100, wall: 92, drag: .0142 }, even: .45,
  /* the sections, by metres from the take-off */ reach: 880,
  sections: [
    { name: 'BONEYARDS', at: 0, P: 7.0, h: .03, thr: .30, lean: .15 },
    { name: 'SUPERTUBES', at: 60, P: 9.2 },
    { name: 'IMPOSSIBLES', at: 400, P: 11.2, h: -.03, thr: .35, lean: .20 },
    { name: 'TUBES', at: 520, P: 8.6, h: -.10, thr: .30 },
    { name: 'THE POINT', at: 640, P: 7.8, h: -.26, thr: -1.70, lean: -.25 }],
  light: { sun: [-.50, .150, -.86], sunc: [6.0, 3.25, 1.50], hor: [.76, .35, .12], mid: [.27, .28, .37], zen: [.085, .145, .27], glow: [1.25, .55, .15], band: [1.18, .50, .13], cloud0: [.27, .23, .30], cloud1: [1.45, .76, .38], amb: [.25, .27, .33], thru: [.98, .80, .84], mist: [.48, .36, .30], air: [.46, .28, .20], airs: [1.35, .66, .26], key: 0xffb878, keyI: 3.8, hemi: [0xc9b2b0, 0x3a6f60], hemiI: 1.6, fill: 0xf0cdb8, fillI: .8, exp: 1.0 },
  /* cold green water, not a lagoon: it takes the blue out as well as the red, and you don't see the bottom */
  sea: { deep: 'vec3(.007,.044,.044)', turq: 'vec3(.030,.170,.130)', soak: 'vec3(.80,.285,.44)', reef: .10, chop: .36, skin: .62, haze: .00045, far: .42, suit: 'vec3(.012,.013,.015)', stand: 4.3 },
  /* cutbacks here go all the way round */ cutback: 1, keep: true, dolphins: true,
  /* her stance. The chest was turned a long way past the hips; they go together now, and the arms open out from the shoulders instead of crossing her */
  legs: { hip: .80, arm: .935, neck: 1.12 }, feet: [.20, -.52],
  pose: {
    /* Paul's black and white photo: stood right up in it as if waiting for a bus, arms down, back heel up */ easy: { hip: [.0, 1.02, -.02], yaw: 38, fold: 2, hf: [.14, .74, .28], hb: [.10, .74, -.36], look: [88, 0] },
    float: { hip: [-.12, .56, -.18], yaw: 50, fold: 38, hf: [.20, .74, .58], hb: [.12, 1.06, -.68], look: [84, -10] },
    bottom: { hip: [-.05, .52, -.17], yaw: 58, fold: 62, hf: [.62, .30, .56], hb: [.14, 1.00, -.82], look: [66, 24] },
    trim: { hip: [-.12, .60, -.17], yaw: 46, fold: 34, hf: [.14, .72, .56], hb: [.26, .76, -.58], look: [80, -4] },
    tall: { hip: [-.10, .69, -.15], yaw: 46, fold: 24, hf: [.12, .82, .54], hb: [.28, .84, -.56], look: [80, -4] },
    stall: { hip: [.00, .52, -.30], yaw: 24, fold: 58, hf: [.42, .44, .22], hb: [.86, .72, -.46], look: [84, 0] },
    lean: { hip: [-.10, .53, -.04], yaw: 54, fold: 50, hf: [.12, .60, .66], hb: [.26, .72, -.50], look: [88, 0] },
    /* Paul's J-Bay photos, 31 Dec. In the tube: hips back, chest over the knees, leading hand out in front, the other hanging by the thigh */ tube: { hip: [-.20, .50, -.24], yaw: 58, fold: 50, hf: [.22, .74, .56], hb: [-.06, .44, -.12], look: [88, 4] },
    /* standing up in it: feet wide, arms wide, one hand high on the wall behind */ touch: { hip: [-.01, .56, -.22], yaw: 26, fold: 50, hf: [.22, .66, .66], hb: [.90, .78, -.42], look: [88, 2] },
    drive: { hip: [.02, .62, -.12], yaw: 60, fold: 30, hf: [.30, .88, .46], hb: [.16, .84, -.62], look: [70, 18] },
    wind: { hip: [0, .52, -.18], yaw: 48, fold: 36, hf: [.36, .84, .48], hb: [.26, .92, -.72], look: [80, 4] },
    /* the top of the cutback: hung right off the inside, knees at right angles, leading hand down to the water, the other flung back over the spray */ slash: { hip: [-.52, .42, -.14], yaw: 66, fold: 22, hf: [-.86, .16, .22], hb: [.10, 1.16, -.86], look: [126, -20] },
    /* halfway round: sat in it, a hand at the front knee, the back arm straight up */ carve: { hip: [-.42, .44, -.06], yaw: 56, fold: 34, hf: [.04, .60, .38], hb: [-.62, 1.58, -.34], look: [120, -16] },
    /* coming off the end of it: folded over the front knee, back leg long, the back hand reaching for the tail */ through: { hip: [-.16, .53, .04], yaw: 50, fold: 54, hf: [-.02, .50, .42], hb: [.20, .62, -.80], look: [112, -14] } },
  /* line after line: where the ones behind are [towards the beach, along] */
  sets: [[-96, 62], [-194, 116]] /* fifteen seconds apart at the speed it comes in. The front one has peeled furthest, and each one behind is further back up the point (Paul, 31 Dec) */,
  /* white all the way in to the rocks behind the break; clear ahead of it */
  foam: '.05 * smoothstep(400., 60., d) + (.50 + .26 * sin((p.x - land.x) * .16 - q * .05) * sin(q * .11 + (p.x - land.x) * .05)) * smoothstep(24. + max(q, -10.) * .42, 44. + max(q, -10.) * .46, p.x - land.x) * smoothstep(300., 120., q) * smoothstep(-900., -500., q)',
  /* low hills across the bay, two ranges, in the glow */
  far: `{ float az = atan(-v.z, -v.x), w = smoothstep(-.75, -.2, az) * smoothstep(2.1, 1.2, az); float a = (.012 + .030 * rn(az * .31 + .2) + .006 * rn(az * 1.9)) * w, b = (.004 + .022 * rn(az * .47 + .63) + .004 * rn(az * 2.7 + .1)) * w; vec3 m = mix(c, vec3(.50,.26,.20), .42), n = mix(c, vec3(.27,.16,.17), .60); float lift = smoothstep(0., .012, v.y); c = mix(c, mix(c, m, .55 + .45 * lift), smoothstep(.0012, -.0012, v.y - a) * step(0., v.y)); c = mix(c, mix(m, n, .35 + .65 * lift), smoothstep(.0012, -.0012, v.y - b) * step(0., v.y)); }`,
};
