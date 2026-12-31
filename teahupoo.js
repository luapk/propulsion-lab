/* Teahupo'o (Paul, 31 Dec, from his spec sheet and photographs): a slab. The same engine told to be somewhere else, as jbay.js does it. It is a left, so nothing is mirrored */
window.SPOT = {
  id: 'teahupoo', name: "TEAHUPO'O", fish: false, half: false, pass: true, even: .30, smoke: .5,
  /* C and P put the break itself at 40 km/h. H is the top of the lip above the sea; the foot of the face is slab.trough below it, so the face is H + trough: 9.2 m, thirty feet, and six or seven of her crouching */
  wave: { H: 5.0, C: 8.6, P: 7.0, U: 8.0, far: 40, wall: 30, drag: .0140, tow: { t: 2.4, run: 15 } }, slab: { trough: 4.2, lip: 3.2, drain: 21, shoulder: 2.9, shut: 2.2 },
  /* short: the ledge, the bowl where the reef sticks out and it doubles up, and then the deep water of the pass, where it stops */
  reach: 165, sections: [{ name: '', at: 0, P: 7.0 }, { name: 'WEST BOWL', at: 62, P: 7.6, thr: .8 }, { name: 'THE CHANNEL', at: 112, P: 6.6, h: -.46, thr: -3.0, lean: -.3 }],
  /* the light of Paul's own photograph from the boat: slate cloud, slate sea, and the one bright thing is the teal where the light comes through the wave */
  cloud: [.26, .62],
  light: { sun: [.52, .74, -.42], sunc: [1.75, 1.80, 1.86], hor: [.52, .58, .67], mid: [.34, .41, .53], zen: [.24, .30, .42], glow: [.34, .34, .34], band: [.60, .64, .70], cloud0: [.27, .32, .42], cloud1: [.80, .84, .90], amb: [.22, .29, .37], thru: [.17, .80, .84], mist: [.60, .65, .72], air: [.42, .49, .59], airs: [.22, .22, .22], key: 0xeef2f8, keyI: 2.5, hemi: [0xb4c2d6, 0x1c4a56], hemiI: 1.9, fill: 0xc8d6e4, fillI: .9, exp: 1.0 },
  /* no reef to be seen: the shelf is under foam and shadow, and the water over it is drawn out smooth */
  sea: { deep: 'vec3(.003,.022,.033)', turq: 'vec3(.008,.110,.132)', soak: 'vec3(1.0,.28,.27)', glass: ['vec3(.003,.024,.034)', 'vec3(.012,.13,.16)'], reef: .04, chop: .16, skin: .40, haze: .0012, far: .45 },
  foam: '.05 * smoothstep(400., 60., d)',
};
