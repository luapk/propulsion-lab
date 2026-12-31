/* Teahupo'o (Paul, 31 Dec, from his spec sheet and photographs): a slab. The same engine told to be somewhere else, as jbay.js does it. It is a left, so nothing is mirrored */
window.SPOT = {
  id: 'teahupoo', name: "TEAHUPO'O", fish: false, half: false, pass: true, even: .30, smoke: .5,
  /* C and P put the break itself at 40 km/h. H is the top of the lip above the sea; the foot of the face is slab.trough below it, so the face is H + trough: near enough 11 m, thirty five feet. Paul's four photographs of the green one (31 Dec) are the check for it: the lip a fifth of the whole thing, the wall ahead stood up as tall as where it breaks, almost black at the foot */
  wave: { H: 6.2, C: 9.2, P: 7.6, U: 8.4, far: 40, wall: 30, drag: .0140, tow: { t: 2.4, run: 15 } }, slab: { trough: 4.6, lip: 3.9, drain: 21, shoulder: 3.3, stand: 22, shut: 2.2 },
  /* short: the ledge, the bowl where the reef sticks out and it doubles up, and then the deep water of the pass, where it stops */
  reach: 165, sections: [{ name: '', at: 0, P: 7.0 }, { name: 'WEST BOWL', at: 62, P: 7.6, thr: .8 }, { name: 'THE CHANNEL', at: 112, P: 6.6, h: -.46, thr: -3.0, lean: -.3 }],
  /* the light of Paul's own photograph from the boat: pale storm cloud, grey sea, and the wave a storm green: black at the foot, bottle green up the wall, emerald where the light comes through the top */
  cloud: [.26, .62],
  light: { sun: [.52, .74, -.42], sunc: [1.70, 1.76, 1.74], hor: [.61, .64, .71], mid: [.46, .49, .57], zen: [.36, .39, .46], glow: [.30, .30, .30], band: [.74, .74, .78], cloud0: [.46, .48, .54], cloud1: [.81, .84, .91], amb: [.22, .28, .30], thru: [.10, .86, .56], mist: [.68, .70, .73], air: [.52, .55, .59], airs: [.20, .20, .20], key: 0xf0f2f2, keyI: 2.5, hemi: [0xc2cad0, 0x14443a], hemiI: 1.9, fill: 0xd2dada, fillI: .9, exp: 1.0 },
  /* no reef to be seen: the shelf is under foam and shadow, and the water over it is drawn out smooth */
  sea: { deep: 'vec3(.002,.016,.014)', turq: 'vec3(.004,.098,.070)', soak: 'vec3(1.05,.26,.36)', glass: ['vec3(.002,.018,.015)', 'vec3(.006,.13,.09)'], reef: .03, chop: .16, skin: .40, haze: .0011, far: .45 },
  foam: '.05 * smoothstep(400., 60., d)',
};
