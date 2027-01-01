/* Teahupo'o (Paul, 31 Dec, from his spec sheet and photographs): a slab. The same engine told to be somewhere else, as jbay.js does it. It is a left, so nothing is mirrored */
window.SPOT = {
  id: 'teahupoo', name: "TEAHUPO'O", fish: false, half: false, pass: true, even: .30, smoke: .5,
  /* C and P put the break itself at 40 km/h. H is the top of the lip above the sea; the foot of the face is slab.trough below it, so the face is H + trough: near enough 13 m, a fifth bigger than it was (Paul, 1 Jan: "bigger and heavier"). Paul's four photographs of the green one (31 Dec) are the check for it: the lip a fifth of the whole thing, the wall ahead stood up as tall as where it breaks, almost black at the foot */
  wave: { H: 7.5, C: 9.2, P: 7.6, U: 9.2, far: 40, wall: 30, drag: .0140 }, slab: { trough: 5.5, lip: 4.7, drain: 21, shoulder: 3.9, stand: 22, shut: 2.2 },
  /* very short, and all of it the tube: the ledge, the bowl, and then the deep water of the pass, where it stops dead, well before the boats (Paul, 1 Jan). She paddles into it, nearly in already: the ski and the rope belong to Nazaré */
  reach: 142, sections: [{ name: '', at: 0, P: 7.4 }, { name: 'WEST BOWL', at: 16, P: 7.9, thr: .9 }, { name: 'THE CHANNEL', at: 114, P: 6.8, h: -.52, thr: -3.0, lean: -.3 }],
  /* the light of Paul's own photograph from the boat: pale storm cloud, grey sea, and the wave a storm green: black at the foot, bottle green up the wall, emerald where the light comes through the top */
  cloud: [.26, .62],
  light: { sun: [.52, .74, -.42], sunc: [1.70, 1.76, 1.74], hor: [.61, .64, .71], mid: [.46, .49, .57], zen: [.36, .39, .46], glow: [.30, .30, .30], band: [.74, .74, .78], cloud0: [.46, .48, .54], cloud1: [.81, .84, .91], amb: [.22, .28, .30], thru: [.10, .86, .56], mist: [.68, .70, .73], air: [.52, .55, .59], airs: [.20, .20, .20], key: 0xf0f2f2, keyI: 2.5, hemi: [0xc2cad0, 0x14443a], hemiI: 1.9, fill: 0xd2dada, fillI: .9, exp: 1.0 },
  /* how you have to stand to ride this one, from Paul's photographs (31 Dec): never upright. Thighs near level, back flat over the knees, feet wide, weight low and forward, even in the tube */
  legs: { hip: .80, arm: .935, neck: 1.12 }, feet: [.26, -.50],
  pose: {
    trim: { hip: [-.18, .45, -.16], yaw: 54, fold: 46, hf: [.34, .62, .62], hb: [-.04, .82, -.68], look: [82, 0] },
    tall: { hip: [-.16, .50, -.16], yaw: 54, fold: 40, hf: [.32, .72, .60], hb: [-.06, .88, -.66], look: [82, 0] },
    drop: { hip: [-.14, .46, -.30], yaw: 58, fold: 38, hf: [.24, .84, .60], hb: [-.18, 1.00, -.74], look: [82, -18] },
    /* green board: sat right down in it, one hand to the water, the other arm straight out from the shoulder */ bottom: { hip: [-.10, .40, -.18], yaw: 60, fold: 54, hf: [.60, .16, .44], hb: [-.22, .98, -.82], look: [72, 18] },
    /* blue sleeves: still low, both arms reaching down the line at the wall */ drive: { hip: [-.14, .47, -.18], yaw: 54, fold: 38, hf: [.58, .92, .54], hb: [.46, .66, -.06], look: [74, 12] },
    lean: { hip: [-.16, .42, -.04], yaw: 58, fold: 60, hf: [.14, .50, .74], hb: [.02, .52, -.36], look: [88, 2] },
    stall: { hip: [-.16, .43, -.42], yaw: 48, fold: 42, hf: [.18, .70, .40], hb: [.78, .60, -.52], look: [86, 2] },
    /* red shorts: thighs level, back flat, arms low in front of her */ tube: { hip: [-.22, .40, -.20], yaw: 60, fold: 58, hf: [.14, .52, .62], hb: [.16, .46, .06], look: [90, 6] },
    /* green vest: the same, with a hand on the wall behind */ touch: { hip: [-.18, .42, -.20], yaw: 40, fold: 54, hf: [.12, .60, .66], hb: [.88, .74, -.36], look: [88, 4] },
    through: { hip: [-.26, .46, -.12], yaw: 66, fold: 38, hf: [-.20, .50, .56], hb: [.24, .84, -.56], look: [98, -4] } },
  /* no reef to be seen: the shelf is under foam and shadow, and the water over it is drawn out smooth */
  sea: { deep: 'vec3(.002,.016,.014)', turq: 'vec3(.004,.098,.070)', soak: 'vec3(1.05,.26,.36)', glass: ['vec3(.002,.018,.015)', 'vec3(.006,.13,.09)'], reef: .03, chop: .16, skin: .40, haze: .0011, far: .45 },
  foam: '.05 * smoothstep(400., 60., d)',
};
